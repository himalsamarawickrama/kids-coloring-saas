import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { BrushStroke, ColoringPageData, StrokePoint, SvgRegion, ToolType } from './types';
import { BrushLayer, buildSmoothSvgPath } from './layers/BrushLayer';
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

function buildClipPathD(regions: SvgRegion[], region: SvgRegion): string {
  let d = region.d;
  if (region.subtractIds?.length) {
    for (const subId of region.subtractIds) {
      const sub = regions.find((r) => r.id === subId);
      if (sub) {
        d += ` ${sub.d}`;
      }
    }
  }
  return d;
}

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
  const activePathRef = useRef<SVGPathElement | null>(null);
  const activeCorePathRef = useRef<SVGPathElement | null>(null);

  const isDrawingRef = useRef(false);
  const livePointsRef = useRef<StrokePoint[]>([]);
  const activeMetaRef = useRef<{
    id: string;
    regionId: string | null;
    color: string;
    baseWidth: number;
    isEraser: boolean;
  } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const [activeStrokePreview, setActiveStrokePreview] = useState<BrushStroke | null>(null);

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

  const regions = page?.regions ?? [];
  const outlines = page?.outlines ?? [];
  const vbWidth = page?.viewBox?.width || 800;
  const vbHeight = page?.viewBox?.height || 600;
  const viewBoxStr = `0 0 ${vbWidth} ${vbHeight}`;

  const toSvgPoint = useCallback((clientX: number, clientY: number, pressure = 0.5): StrokePoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y, pressure };
  }, []);

  const flushPathToDom = useCallback(() => {
    rafIdRef.current = null;
    const pathEl = activePathRef.current;
    const coreEl = activeCorePathRef.current;
    const meta = activeMetaRef.current;
    if (!pathEl || !meta) return;

    const d = buildSmoothSvgPath(livePointsRef.current);
    const strokeColor = meta.isEraser ? '#FFFFFF' : meta.color;

    pathEl.setAttribute('d', d);
    pathEl.setAttribute('stroke', strokeColor);
    pathEl.setAttribute('stroke-width', String(meta.baseWidth));

    if (coreEl) {
      coreEl.setAttribute('d', d);
      coreEl.setAttribute('stroke', strokeColor);
      coreEl.setAttribute('stroke-width', String(Math.max(2, meta.baseWidth * 0.62)));
    }
  }, []);

  const cancelActiveStroke = useCallback(() => {
    isDrawingRef.current = false;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (activePathRef.current) activePathRef.current.setAttribute('d', '');
    if (activeCorePathRef.current) activeCorePathRef.current.setAttribute('d', '');
    activeMetaRef.current = null;
    livePointsRef.current = [];
    setActiveStrokePreview(null);
  }, []);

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
      const meta = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        regionId,
        color: isEraser ? '#FFFFFF' : activeColor,
        baseWidth: brushSize,
        isEraser,
      };

      isDrawingRef.current = true;
      livePointsRef.current = [pt];
      activeMetaRef.current = meta;

      setActiveStrokePreview({
        ...meta,
        points: [pt],
      });
    },
    [activeColor, activeTool, brushSize, onFillRegion, toSvgPoint]
  );

  const appendPointAt = useCallback(
    (clientX: number, clientY: number, pressure = 0.5) => {
      if (!isDrawingRef.current) return;
      const pt = toSvgPoint(clientX, clientY, pressure);
      if (!pt) return;
      const prev = livePointsRef.current[livePointsRef.current.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.0) {
        livePointsRef.current.push(pt);
        if (rafIdRef.current === null) {
          rafIdRef.current = requestAnimationFrame(flushPathToDom);
        }
      }
    },
    [flushPathToDom, toSvgPoint]
  );

  const finishDraw = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const meta = activeMetaRef.current;
    const points = [...livePointsRef.current];

    if (activePathRef.current) activePathRef.current.setAttribute('d', '');
    if (activeCorePathRef.current) activeCorePathRef.current.setAttribute('d', '');
    activeMetaRef.current = null;
    livePointsRef.current = [];
    setActiveStrokePreview(null);

    if (meta && points.length > 0) {
      onCommitStroke({
        ...meta,
        points,
      });
    }
  }, [onCommitStroke]);

  // Native non-passive touch listeners on the stage container (100% reliable on iPhone Safari)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      // Ignore taps on the zoom control buttons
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

  const allRegionsD = regions.map((r) => r.d).join(' ');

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
          className="h-full w-full max-h-[78vh] rounded-3xl bg-[#FDFBF7] shadow-lg touch-none select-none"
          style={{ touchAction: 'none' }}
        >
          <defs>
            {/* Realistic Wax Crayon / Colored Pencil Edge Grain Filter */}
            <filter id="crayon-texture" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.65"
                numOctaves="3"
                seed="4"
                result="grain"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="grain"
                scale="3.2"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>

            {/* Subtle Cold-Press Drawing Paper Texture */}
            <filter id="paper-grain" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.8"
                numOctaves="2"
                seed="2"
                result="paperNoise"
              />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.04 0"
              />
            </filter>

            <clipPath id="clip-all-regions" clipRule="nonzero">
              <path d={allRegionsD} />
            </clipPath>
            {regions.map((region) => (
              <clipPath
                key={region.id}
                id={`clip-region-${region.id}`}
                clipRule={region.subtractIds?.length ? 'evenodd' : 'nonzero'}
              >
                <path d={buildClipPathD(regions, region)} />
              </clipPath>
            ))}
          </defs>

          {/* Warm Drawing Paper Base */}
          <rect x="0" y="0" width={vbWidth} height={vbHeight} fill="#FDFBF7" />

          <FillLayer regions={regions} fills={fills} />
          <BrushLayer
            strokes={strokes}
            activeStroke={activeStrokePreview}
            activePathRef={activePathRef}
            activeCorePathRef={activeCorePathRef}
          />
          <OutlineLayer outlines={outlines} />

          {/* Subtle Paper Grain Overlay */}
          <rect
            x="0"
            y="0"
            width={vbWidth}
            height={vbHeight}
            fill="#8B7E6A"
            filter="url(#paper-grain)"
            style={{ pointerEvents: 'none' }}
          />
        </svg>
      </div>
    </div>
  );
};