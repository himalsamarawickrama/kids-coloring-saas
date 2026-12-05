import React, { useCallback, useRef, useState } from 'react';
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

  const isDrawingRef = useRef(false);
  const activeDrawPointerIdRef = useRef<number | null>(null);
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

  // Touch-only Pinch-to-Zoom & Pan tracking
  const touchPointersRef = useRef>(new Map());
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
    const meta = activeMetaRef.current;
    if (!pathEl || !meta) return;
    pathEl.setAttribute('d', buildSmoothSvgPath(livePointsRef.current));
    pathEl.setAttribute('stroke', meta.isEraser ? '#FFFFFF' : meta.color);
    pathEl.setAttribute('stroke-width', String(meta.baseWidth));
  }, []);

  const cancelActiveStroke = useCallback(() => {
    isDrawingRef.current = false;
    activeDrawPointerIdRef.current = null;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (activePathRef.current) {
      activePathRef.current.setAttribute('d', '');
    }
    activeMetaRef.current = null;
    livePointsRef.current = [];
    setActiveStrokePreview(null);
  }, []);

  const findRegionIdAtPoint = (clientX: number, clientY: number, fallbackTarget: EventTarget | null): string | null => {
    const targetEl = fallbackTarget as Element | null;
    const directAttr = targetEl?.closest('[data-region]')?.getAttribute('data-region');
    if (directAttr) return directAttr;

    const elements = document.elementsFromPoint(clientX, clientY);
    for (const el of elements) {
      const regionAttr = el.getAttribute('data-region');
      if (regionAttr) return regionAttr;
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }

    // Track multi-touch only for touch pointers
    if (e.pointerType === 'touch') {
      touchPointersRef.current.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });

      if (touchPointersRef.current.size === 2) {
        cancelActiveStroke();
        isPinchingRef.current = true;
        const pts = Array.from(touchPointersRef.current.values());
        const dist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY) || 1;
        pinchStartRef.current = {
          distance: dist,
          midX: (pts[0].clientX + pts[1].clientX) / 2,
          midY: (pts[0].clientY + pts[1].clientY) / 2,
          scale: transformRef.current.scale,
          x: transformRef.current.x,
          y: transformRef.current.y,
        };
        return;
      }

      if (isPinchingRef.current || touchPointersRef.current.size > 2) {
        return;
      }
    }

    const regionId = findRegionIdAtPoint(e.clientX, e.clientY, e.target);

    if (activeTool === 'fill') {
      if (regionId) {
        onFillRegion(regionId);
      }
      return;
    }

    const pt = toSvgPoint(e.clientX, e.clientY, e.pressure || 0.5);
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
    activeDrawPointerIdRef.current = e.pointerId;
    livePointsRef.current = [pt];
    activeMetaRef.current = meta;

    setActiveStrokePreview({
      ...meta,
      points: [pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    }

    if (isPinchingRef.current && touchPointersRef.current.size >= 2 && pinchStartRef.current) {
      e.preventDefault();
      const pts = Array.from(touchPointersRef.current.values());
      const dist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY) || 1;
      const midX = (pts[0].clientX + pts[1].clientX) / 2;
      const midY = (pts[0].clientY + pts[1].clientY) / 2;

      const start = pinchStartRef.current;
      updateTransform({
        scale: start.scale * (dist / start.distance),
        x: start.x + (midX - start.midX),
        y: start.y + (midY - start.midY),
      });
      return;
    }

    if (!isDrawingRef.current || activeDrawPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    const nativeEvt = e.nativeEvent as PointerEvent;
    const events =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];

    for (const ev of events) {
      const pt = toSvgPoint(ev.clientX, ev.clientY, ev.pressure || 0.5);
      if (!pt) continue;
      const prev = livePointsRef.current[livePointsRef.current.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.0) {
        livePointsRef.current.push(pt);
      }
    }

    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(flushPathToDom);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') {
      touchPointersRef.current.delete(e.pointerId);
      if (touchPointersRef.current.size === 0) {
        isPinchingRef.current = false;
        pinchStartRef.current = null;
      }
    }

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (!isDrawingRef.current || activeDrawPointerIdRef.current !== e.pointerId) return;

    isDrawingRef.current = false;
    activeDrawPointerIdRef.current = null;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const meta = activeMetaRef.current;
    const points = [...livePointsRef.current];

    if (activePathRef.current) {
      activePathRef.current.setAttribute('d', '');
    }
    activeMetaRef.current = null;
    livePointsRef.current = [];
    setActiveStrokePreview(null);

    if (meta && points.length > 0) {
      onCommitStroke({
        ...meta,
        points,
      });
    }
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
    touchPointersRef.current.clear();
    isPinchingRef.current = false;
    updateTransform({ scale: 1, x: 0, y: 0 });
  };

  const allRegionsD = regions.map((r) => r.d).join(' ');

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-slate-100 p-2 sm:p-4 select-none"
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
    >
      {/* Floating Zoom Controls */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 shadow-md border border-slate-200 backdrop-blur">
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
          className="h-full w-full max-h-[78vh] rounded-3xl bg-white shadow-lg touch-none select-none"
          style={{ touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <defs>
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

          <rect x="0" y="0" width={vbWidth} height={vbHeight} fill="#FFFFFF" />
          <FillLayer regions={regions} fills={fills} />
          <BrushLayer
            strokes={strokes}
            activeStroke={activeStrokePreview}
            activePathRef={activePathRef}
          />
          <OutlineLayer outlines={outlines} />
        </svg>
      </div>
    </div>
  );
};