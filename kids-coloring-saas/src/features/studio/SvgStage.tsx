import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { BrushStroke, ColoringPageData, StrokePoint, ToolType } from './types';
import { BrushLayer, renderAllStrokesToCanvas } from './layers/BrushLayer';
import { FillLayer } from './layers/FillLayer';
import { OutlineLayer } from './layers/OutlineLayer';

interface SvgStageProps {
  page: ColoringPageData;
  fills: Record<string, string>;
  strokes: BrushStroke[];
  activeTool: ToolType;
  activeColor: string;
  brushSize: number;
  onFillRegion: (regionId: string) => void;
  onCommitStroke: (stroke: BrushStroke) => void;
}

interface TransformState {
  scale: number;
  x: number;
  y: number;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4.5;

export const SvgStage: React.FC<SvgStageProps> = ({
  page,
  fills,
  strokes,
  activeTool,
  activeColor,
  brushSize,
  onFillRegion,
  onCommitStroke,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<BrushStroke | null>(null);
  const rafIdRef = useRef<number | null>(null);

  // Two-finger pinch-to-zoom & pan state
  const isPinchingRef = useRef(false);
  const pinchStartRef = useRef<{
    distance: number;
    midX: number;
    midY: number;
    scale: number;
    x: number;
    y: number;
  } | null>(null);

  const [transform, setTransform] = useState<TransformState>({ scale: 1, x: 0, y: 0 });
  const transformRef = useRef<TransformState>({ scale: 1, x: 0, y: 0 });

  const regions = page?.regions ?? [];
  const outlines = page?.outlines ?? [];
  const vbWidth = page?.viewBox?.width || 800;
  const vbHeight = page?.viewBox?.height || 600;
  const viewBoxStr = `0 0 ${vbWidth} ${vbHeight}`;

  const updateTransform = useCallback((next: TransformState) => {
    const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next.scale));
    let nextX = next.x;
    let nextY = next.y;

    if (clampedScale <= 1.01) {
      nextX = 0;
      nextY = 0;
    } else if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const maxOffsetX = (rect.width * (clampedScale - 1)) / 2;
      const maxOffsetY = (rect.height * (clampedScale - 1)) / 2;
      nextX = Math.min(maxOffsetX, Math.max(-maxOffsetX, nextX));
      nextY = Math.min(maxOffsetY, Math.max(-maxOffsetY, nextY));
    }

    const finalState = {
      scale: clampedScale <= 1.01 ? 1 : clampedScale,
      x: nextX,
      y: nextY,
    };
    transformRef.current = finalState;
    setTransform(finalState);
  }, []);

  // Browser-native CTM inverse matrix mapping (exact on Desktop Mouse, Windows DPI scaling, & iOS Pinch-Zoom)
  const toSvgPoint = useCallback(
    (clientX: number, clientY: number, pressure = 0.5): StrokePoint | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const ctm = svg.getScreenCTM();
      if (ctm) {
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const transformed = pt.matrixTransform(ctm.inverse());
        return { x: transformed.x, y: transformed.y, pressure };
      }

      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const uniformScale = Math.min(rect.width / vbWidth, rect.height / vbHeight);
      const offsetX = (rect.width - vbWidth * uniformScale) / 2;
      const offsetY = (rect.height - vbHeight * uniformScale) / 2;
      return {
        x: (clientX - rect.left - offsetX) / uniformScale,
        y: (clientY - rect.top - offsetY) / uniformScale,
        pressure,
      };
    },
    [vbWidth, vbHeight]
  );

  const flushCanvas = useCallback(() => {
    rafIdRef.current = null;
    if (!canvasRef.current) return;
    renderAllStrokesToCanvas(
      canvasRef.current,
      vbWidth,
      vbHeight,
      regions,
      strokes,
      activeStrokeRef.current
    );
  }, [vbWidth, vbHeight, regions, strokes]);

  const cancelActiveStroke = useCallback(() => {
    isDrawingRef.current = false;
    activeStrokeRef.current = null;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (canvasRef.current) {
      renderAllStrokesToCanvas(canvasRef.current, vbWidth, vbHeight, regions, strokes, null);
    }
  }, [vbWidth, vbHeight, regions, strokes]);

  const findRegionIdAtPoint = (clientX: number, clientY: number): string | null => {
    const elements = document.elementsFromPoint(clientX, clientY);
    for (const el of elements) {
      const regionAttr = el.getAttribute('data-region');
      if (regionAttr) return regionAttr;
    }
    return null;
  };

  const beginDrawAt = useCallback(
    (clientX: number, clientY: number, pressure = 0.5) => {
      const regionId = findRegionIdAtPoint(clientX, clientY);

      if (activeTool === 'fill') {
        if (regionId) {
          onFillRegion(regionId);
        }
        return;
      }

      const pt = toSvgPoint(clientX, clientY, pressure);
      if (!pt) return;

      const isEraser = activeTool === 'eraser';
      isDrawingRef.current = true;
      activeStrokeRef.current = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        regionId,
        color: isEraser ? '#FFFFFF' : activeColor,
        baseWidth: brushSize,
        isEraser,
        points: [pt],
      };

      // Render first dot immediately without waiting for next frame
      if (canvasRef.current) {
        renderAllStrokesToCanvas(
          canvasRef.current,
          vbWidth,
          vbHeight,
          regions,
          strokes,
          activeStrokeRef.current
        );
      }
    },
    [activeColor, activeTool, brushSize, onFillRegion, regions, strokes, toSvgPoint, vbHeight, vbWidth]
  );

  const appendPointAt = useCallback(
    (clientX: number, clientY: number, pressure = 0.5) => {
      if (!isDrawingRef.current || !activeStrokeRef.current) return;
      const pt = toSvgPoint(clientX, clientY, pressure);
      if (!pt) return;

      const pts = activeStrokeRef.current.points;
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.8) {
        pts.push(pt);
        if (rafIdRef.current === null) {
          rafIdRef.current = requestAnimationFrame(flushCanvas);
        }
      }
    },
    [flushCanvas, toSvgPoint]
  );

  const finishDraw = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;

    if (completed && completed.points.length > 0) {
      onCommitStroke({
        ...completed,
        points: [...completed.points],
      });
    }
  }, [onCommitStroke]);

  // Native non-passive touch listeners for iPhone Safari
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest('[data-zoom-controls]')) return;
      e.preventDefault();

      if (e.touches.length >= 2) {
        cancelActiveStroke();
        isPinchingRef.current = true;
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        pinchStartRef.current = {
          distance: dist,
          midX: (t0.clientX + t1.clientX) / 2,
          midY: (t0.clientY + t1.clientY) / 2,
          scale: transformRef.current.scale,
          x: transformRef.current.x,
          y: transformRef.current.y,
        };
        return;
      }

      if (e.touches.length === 1 && !isPinchingRef.current) {
        const t = e.touches[0];
        beginDrawAt(t.clientX, t.clientY, (t as unknown as { force?: number }).force || 0.5);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest('[data-zoom-controls]')) return;
      e.preventDefault();

      if (e.touches.length >= 2 && pinchStartRef.current) {
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        const start = pinchStartRef.current;

        updateTransform({
          scale: start.scale * (dist / start.distance),
          x: start.x + (midX - start.midX),
          y: start.y + (midY - start.midY),
        });
        return;
      }

      if (e.touches.length === 1 && isDrawingRef.current) {
        const t = e.touches[0];
        appendPointAt(t.clientX, t.clientY, (t as unknown as { force?: number }).force || 0.5);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        isPinchingRef.current = false;
        pinchStartRef.current = null;
        finishDraw();
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: false });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: false });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [appendPointAt, beginDrawAt, cancelActiveStroke, finishDraw, updateTransform]);

  // Desktop Mouse handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement)?.closest('[data-zoom-controls]')) return;
    beginDrawAt(e.clientX, e.clientY, 0.5);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current) return;
    appendPointAt(e.clientX, e.clientY, 0.5);
  };

  const handleMouseUp = () => {
    finishDraw();
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    updateTransform({
      scale: transformRef.current.scale * factor,
      x: transformRef.current.x,
      y: transformRef.current.y,
    });
  };

  const zoomBy = (factor: number) => {
    updateTransform({
      scale: transformRef.current.scale * factor,
      x: transformRef.current.x,
      y: transformRef.current.y,
    });
  };

  const resetZoom = () => {
    isPinchingRef.current = false;
    pinchStartRef.current = null;
    updateTransform({ scale: 1, x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-slate-100 p-2 sm:p-4 select-none cursor-crosshair"
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
    >
      {/* Floating Zoom Controls */}
      <div
        data-zoom-controls="true"
        className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 shadow-md border border-slate-200 backdrop-blur"
      >
        <button
          type="button"
          onClick={() => zoomBy(0.8)}
          disabled={transform.scale <= MIN_SCALE}
          aria-label="Zoom out"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-35 font-bold text-lg"
        >
          −
        </button>
        <button
          type="button"
          onClick={resetZoom}
          aria-label="Reset zoom"
          className="min-w-[3.2rem] px-1.5 text-center text-xs font-semibold text-slate-700 hover:text-indigo-600"
        >
          {Math.round(transform.scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1.25)}
          disabled={transform.scale >= MAX_SCALE}
          aria-label="Zoom in"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-35 font-bold text-lg"
        >
          +
        </button>
      </div>

      <div
        className="flex h-full w-full items-center justify-center will-change-transform"
        style={{
          transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
          transformOrigin: 'center center',
        }}
      >
        <svg
          ref={svgRef}
          viewBox={viewBoxStr}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full max-h-[78vh] rounded-3xl bg-white shadow-lg touch-none select-none"
          style={{ touchAction: 'none' }}
        >
          <rect x="0" y="0" width={vbWidth} height={vbHeight} fill="#FFFFFF" />
          <FillLayer regions={regions} fills={fills} />
          <BrushLayer
            width={vbWidth}
            height={vbHeight}
            regions={regions}
            strokes={strokes}
            activeStrokeRef={activeStrokeRef}
            canvasRef={canvasRef}
          />
          <OutlineLayer outlines={outlines} />
        </svg>
      </div>
    </div>
  );
};