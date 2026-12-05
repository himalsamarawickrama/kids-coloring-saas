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
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activePathRef = useRef<SVGPathElement | null>(null);
  const activeGroupRef = useRef<SVGGElement | null>(null);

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
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    const regionId = findRegionIdAtPoint(e.clientX, e.clientY, e.target);

    if (activeTool === 'fill') {
      if (regionId) {
        onFillRegion(regionId);
      }
      return;
    }

    const pt = toSvgPoint(e.clientX, e.clientY, e.pressure || 0.5);
    if (!pt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on older iOS Safari versions
    }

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

    if (activeGroupRef.current) {
      activeGroupRef.current.setAttribute(
        'clip-path',
        regionId ? `url(#clip-region-${regionId})` : 'url(#clip-all-regions)'
      );
    }

    setActiveStrokePreview({
      ...meta,
      points: [pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingRef.current) return;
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
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.2) {
        livePointsRef.current.push(pt);
      }
    }

    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(flushPathToDom);
    }
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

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

  const allRegionsD = regions.map((r) => r.d).join(' ');

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-slate-100 p-2 sm:p-4 select-none"
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
    >
      <svg
        ref={svgRef}
        viewBox={viewBoxStr}
        className="h-full w-full max-h-[78vh] rounded-3xl bg-white shadow-lg touch-none select-none"
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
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
          activeGroupRef={activeGroupRef}
        />
        <OutlineLayer outlines={outlines} />
      </svg>
    </div>
  );
};