import React, { useEffect, useRef } from 'react';
import { buildRegionClipPath } from '../clipUtils';
import type { BrushStroke, StrokePoint, SvgRegion } from '../types';

interface BrushLayerProps {
  width: number;
  height: number;
  regions: SvgRegion[];
  strokes: BrushStroke[];
  activeStrokeRef: React.MutableRefObject<BrushStroke | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export function drawSmoothCanvasStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  color: string,
  baseWidth: number,
  isEraser: boolean
) {
  if (points.length === 0) return;

  ctx.save();
  ctx.globalAlpha = 1.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
  ctx.strokeStyle = isEraser ? '#000000' : color;
  ctx.fillStyle = isEraser ? '#000000' : color;

  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, baseWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.lineWidth = baseWidth;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }

  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

export function renderAllStrokesToCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  regions: SvgRegion[],
  strokes: BrushStroke[],
  activeStroke: BrushStroke | null
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const targetW = Math.round(width * dpr);
  const targetH = Math.round(height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;

  for (const stroke of allStrokes) {
    if (!stroke.points.length) continue;
    ctx.save();
    const clip = buildRegionClipPath(regions, stroke.regionId);
    ctx.clip(clip.path, clip.fillRule);
    drawSmoothCanvasStroke(ctx, stroke.points, stroke.color, stroke.baseWidth, stroke.isEraser);
    ctx.restore();
  }

  ctx.restore();
}

export const BrushLayer: React.FC<BrushLayerProps> = ({
  width,
  height,
  regions,
  strokes,
  activeStrokeRef,
  canvasRef,
}) => {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const ref = canvasRef || internalRef;

  useEffect(() => {
    if (!ref.current) return;
    renderAllStrokesToCanvas(ref.current, width, height, regions, strokes, activeStrokeRef.current);
  }, [width, height, regions, strokes, activeStrokeRef, ref]);

  return (
    <foreignObject x={0} y={0} width={width} height={height} style={{ pointerEvents: 'none' }}>
      <canvas
        ref={ref}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: 1,
          pointerEvents: 'none',
        }}
      />
    </foreignObject>
  );
};