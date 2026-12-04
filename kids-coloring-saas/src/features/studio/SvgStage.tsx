import React, { useCallback, useRef, useState } from 'react';
import type { BrushStroke, Point, ToolType } from './types';
import { BrushLayer, buildSmoothSvgPath } from './layers/BrushLayer';
import { FillLayer } from './layers/FillLayer';
import { OutlineLayer } from './layers/OutlineLayer';

interface SvgStageProps {
  svgContent: string;
  viewBox?: string;
  tool: ToolType;
  color: string;
  brushSize: number;
  fills: Record<string, string>;
  strokes: BrushStroke[];
  onFillRegion: (regionId: string, color: string) => void;
  onAddStroke: (stroke: BrushStroke) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export const SvgStage: React.FC<SvgStageProps> = ({
  svgContent,
  viewBox = '0 0 800 600',
  tool,
  color,
  brushSize,
  fills,
  strokes,
  onFillRegion,
  onAddStroke,
  svgRef: externalRef,
}) => {
  const internalRef = useRef<SVGSVGElement | null>(null);
  const svgRef = externalRef || internalRef;
  const activePathRef = useRef<SVGPathElement | null>(null);

  const isDrawingRef = useRef(false);
  const livePointsRef = useRef<Point[]>([]);
  const activeMetaRef = useRef<{ id: string; color: string; size: number; opacity: number } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const [activeStrokePreview, setActiveStrokePreview] = useState<BrushStroke | null>(null);

  const toSvgPoint = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    },
    [svgRef]
  );

  const flushPathToDom = useCallback(() => {
    rafIdRef.current = null;
    const pathEl = activePathRef.current;
    const meta = activeMetaRef.current;
    if (!pathEl || !meta) return;
    pathEl.setAttribute('d', buildSmoothSvgPath(livePointsRef.current));
    pathEl.setAttribute('stroke', meta.color);
    pathEl.setAttribute('stroke-width', String(meta.size));
    pathEl.setAttribute('opacity', String(meta.opacity));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    if (tool === 'fill') {
      const target = e.target as Element | null;
      const regionEl = target?.closest('[data-region-id]') || target;
      const regionId =
        regionEl?.getAttribute('data-region-id') ||
        regionEl?.id ||
        null;
      if (regionId) {
        onFillRegion(regionId, color);
      }
      return;
    }

    const pt = toSvgPoint(e.clientX, e.clientY);
    if (!pt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on older Safari versions
    }

    const strokeColor = tool === 'eraser' ? '#FFFFFF' : color;
    const strokeOpacity = tool === 'marker' ? 0.45 : 1;
    const meta = {
      id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      color: strokeColor,
      size: brushSize,
      opacity: strokeOpacity,
    };

    isDrawingRef.current = true;
    livePointsRef.current = [pt];
    activeMetaRef.current = meta;

    setActiveStrokePreview({
      ...meta,
      points: [pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();

    // Use coalesced events on iOS/iPadOS/modern browsers for ultra-smooth curves
    const nativeEvt = e.nativeEvent as PointerEvent;
    const events =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];

    for (const ev of events) {
      const pt = toSvgPoint(ev.clientX, ev.clientY);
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
      onAddStroke({
        ...meta,
        points,
      });
    }
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-white shadow-inner select-none"
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
    >
      <svg
        ref={svgRef}
        viewBox={viewBox}
        className="h-full w-full max-h-[75vh] touch-none select-none"
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
      >
        <rect x="0" y="0" width="100%" height="100%" fill="#FFFFFF" />
        <FillLayer svgContent={svgContent} fills={fills} />
        <BrushLayer
          strokes={strokes}
          activeStroke={activeStrokePreview}
          activePathRef={activePathRef}
        />
        <OutlineLayer svgContent={svgContent} />
      </svg>
    </div>
  );
};