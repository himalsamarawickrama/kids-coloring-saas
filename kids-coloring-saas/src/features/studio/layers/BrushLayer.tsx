import type { BrushStroke, SvgRegion } from '../types';
import React, { useEffect, useRef } from 'react';
import { buildRegionClipPath } from '../clipUtils';

interface BrushLayerProps {
  width: number;
  height: number;
  regions: SvgRegion[];
  strokes: BrushStroke[];
  activeStroke: BrushStroke | null;
}

function drawSingleStroke(
  ctx: CanvasRenderingContext2D,
  regions: SvgRegion[],
  stroke: BrushStroke
) {
  if (stroke.points.length === 0) return;

  ctx.save();
  const { path, fillRule } = buildRegionClipPath(regions, stroke.regionId);
  ctx.clip(path, fillRule);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = stroke.isEraser ? 'destination-out' : 'source-over';
  ctx.strokeStyle = stroke.isEraser ? 'rgba(0,0,0,1)' : stroke.color;
  ctx.fillStyle = stroke.isEraser ? 'rgba(0,0,0,1)' : stroke.color;

  const pts = stroke.points;
  if (pts.length === 1) {
    const r = (stroke.baseWidth * (pts[0].pressure || 0.5)) / 2;
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(2, r), 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const pressure = (p0.pressure + p1.pressure) / 2 || 0.5;
      ctx.lineWidth = Math.max(3, stroke.baseWidth * (0.5 + pressure * 0.8));
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export const BrushLayer: React.FC<BrushLayerProps> = ({
  width,
  height,
  regions,
  strokes,
  activeStroke,
}) => {
  const committedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const snapshotCacheRef = useRef(new Map<number, ImageData>());
  const prevStrokesRef = useRef<BrushStroke[]>([]);

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

  useEffect(() => {
    const canvas = committedCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prev = prevStrokesRef.current;
    const isAppend =
      strokes.length === prev.length + 1 &&
      prev.every((s, idx) => s.id === strokes[idx]?.id);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (isAppend) {
      drawSingleStroke(ctx, regions, strokes[strokes.length - 1]);
      if (strokes.length % 10 === 0) {
        snapshotCacheRef.current.set(
          strokes.length,
          ctx.getImageData(0, 0, canvas.width, canvas.height)
        );
      }
    } else {
      let startIdx = 0;
      ctx.clearRect(0, 0, width, height);

      for (let k = strokes.length; k >= 10; k--) {
        const snap = snapshotCacheRef.current.get(k);
        if (snap && prev[k - 1]?.id === strokes[k - 1]?.id) {
          ctx.putImageData(snap, 0, 0);
          startIdx = k;
          break;
        }
      }

      for (const key of snapshotCacheRef.current.keys()) {
        if (key > strokes.length) snapshotCacheRef.current.delete(key);
      }

      for (let i = startIdx; i < strokes.length; i++) {
        drawSingleStroke(ctx, regions, strokes[i]);
      }
    }

    ctx.restore();
    prevStrokesRef.current = strokes;
  }, [strokes, regions, width, height, dpr]);

  useEffect(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (activeStroke) {
      drawSingleStroke(ctx, regions, activeStroke);
    }
    ctx.restore();
  }, [activeStroke, regions, width, height, dpr]);

  return (
    <>
      <canvas
        ref={committedCanvasRef}
        width={width * dpr}
        height={height * dpr}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <canvas
        ref={liveCanvasRef}
        width={width * dpr}
        height={height * dpr}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </>
  );
};
