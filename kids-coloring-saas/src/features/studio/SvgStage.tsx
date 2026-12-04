import type { BrushStroke, ColoringPageData, ToolType } from './types';
import React, { useMemo, useRef, useState } from 'react';
import { BrushLayer } from './layers/BrushLayer';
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
  const hitCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const [activeStroke, setActiveStroke] = useState<BrushStroke | null>(null);

  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureLockRef = useRef<'none' | 'drawing' | 'pinching'>('none');
  const lastPinchRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);

  const compiledRegions = useMemo(() => {
    return [...page.regions].reverse().map((r) => ({
      id: r.id,
      path: new Path2D(r.d),
    }));
  }, [page.regions]);

  const hitTestRegion = (svgX: number, svgY: number): string | null => {
    if (!hitCanvasRef.current) {
      hitCanvasRef.current = document.createElement('canvas');
    }
    const ctx = hitCanvasRef.current.getContext('2d');
    if (!ctx) return null;

    for (const item of compiledRegions) {
      if (ctx.isPointInPath(item.path, svgX, svgY)) {
        return item.id;
      }
    }
    return null;
  };

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    return {
      x: normX * page.viewBox.width,
      y: normY * page.viewBox.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2) {
      gestureLockRef.current = 'pinching';
      setActiveStroke(null);
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      lastPinchRef.current = {
        dist,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      return;
    }

    if (gestureLockRef.current !== 'none') return;

    const svgPt = clientToSvgCoords(e.clientX, e.clientY);
    const hitRegionId = hitTestRegion(svgPt.x, svgPt.y);

    if (activeTool === 'fill') {
      if (hitRegionId) {
        onFillRegion(hitRegionId);
      }
      return;
    }

    gestureLockRef.current = 'drawing';
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.6;
    setActiveStroke({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      regionId: hitRegionId,
      color: activeColor,
      baseWidth: brushSize,
      isEraser: activeTool === 'eraser',
      points: [{ x: svgPt.x, y: svgPt.y, pressure }],
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (gestureLockRef.current === 'pinching' && pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      if (lastPinchRef.current && lastPinchRef.current.dist > 0) {
        const scaleFactor = dist / lastPinchRef.current.dist;
        const dx = midX - lastPinchRef.current.midX;
        const dy = midY - lastPinchRef.current.midY;

        setTransform((prev) => ({
          scale: Math.min(4, Math.max(0.85, prev.scale * scaleFactor)),
          x: prev.x + dx,
          y: prev.y + dy,
        }));
      }
      lastPinchRef.current = { dist, midX, midY };
      return;
    }

    if (gestureLockRef.current === 'drawing' && activeStroke) {
      const svgPt = clientToSvgCoords(e.clientX, e.clientY);
      const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.6;
      setActiveStroke((prev) =>
        prev
          ? {
              ...prev,
              points: [...prev.points, { x: svgPt.x, y: svgPt.y, pressure }],
            }
          : null
      );
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);

    if (gestureLockRef.current === 'drawing' && activeStroke) {
      onCommitStroke(activeStroke);
      setActiveStroke(null);
    }

    if (pointersRef.current.size === 0) {
      gestureLockRef.current = 'none';
      lastPinchRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setTransform((prev) => ({
      ...prev,
      scale: Math.min(4, Math.max(0.85, prev.scale * factor)),
    }));
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-slate-900"
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onWheel={handleWheel}
    >
      {transform.scale !== 1 && (
        <button
          type="button"
          onClick={() => setTransform({ scale: 1, x: 0, y: 0 })}
          className="absolute top-3 right-3 z-20 rounded-full bg-slate-800/90 px-3 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur"
        >
          Reset Zoom ({Math.round(transform.scale * 100)}%)
        </button>
      )}

      <div
        ref={containerRef}
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          transformOrigin: 'center center',
        }}
        className="relative aspect-square h-[min(76vh,86vw)] w-[min(76vh,86vw)] rounded-3xl bg-white shadow-2xl"
      >
        <svg
          viewBox={`0 0 ${page.viewBox.width} ${page.viewBox.height}`}
          className="pointer-events-none absolute inset-0 h-full w-full rounded-3xl"
        >
          <FillLayer regions={page.regions} fills={fills} />
        </svg>

        <BrushLayer
          width={page.viewBox.width}
          height={page.viewBox.height}
          regions={page.regions}
          strokes={strokes}
          activeStroke={activeStroke}
        />

        <svg
          viewBox={`0 0 ${page.viewBox.width} ${page.viewBox.height}`}
          className="pointer-events-none absolute inset-0 h-full w-full rounded-3xl"
        >
          <OutlineLayer outlines={page.outlines} />
        </svg>
      </div>
    </div>
  );
};
