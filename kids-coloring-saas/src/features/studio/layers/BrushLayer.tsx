import React, { useMemo } from 'react';
import type { BrushStroke, Point } from '../types';

interface BrushLayerProps {
  strokes: BrushStroke[];
  activeStroke: BrushStroke | null;
  activePathRef?: React.RefObject<SVGPathElement | null>;
}

export function buildSmoothSvgPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${(p.y + 0.1).toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = ((points[i].x + points[i + 1].x) / 2).toFixed(1);
    const midY = ((points[i].y + points[i + 1].y) / 2).toFixed(1);
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}, ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

const StaticStrokes = React.memo<{ strokes: BrushStroke[] }>(({ strokes }) => (
  <>
    {strokes.map((stroke) => {
      const d = buildSmoothSvgPath(stroke.points);
      if (!d) return null;
      return (
        <path
          key={stroke.id}
          d={d}
          fill="none"
          stroke={stroke.color}
          strokeWidth={stroke.size}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={stroke.opacity ?? 1}
        />
      );
    })}
  </>
));

export const BrushLayer: React.FC<BrushLayerProps> = ({
  strokes,
  activeStroke,
  activePathRef,
}) => {
  const activeD = useMemo(
    () => (activeStroke ? buildSmoothSvgPath(activeStroke.points) : ''),
    [activeStroke]
  );

  return (
    <g className="brush-layer" style={{ pointerEvents: 'none' }}>
      <StaticStrokes strokes={strokes} />
      <path
        ref={activePathRef}
        d={activeD}
        fill="none"
        stroke={activeStroke?.color ?? 'transparent'}
        strokeWidth={activeStroke?.size ?? 12}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={activeStroke?.opacity ?? 1}
      />
    </g>
  );
};