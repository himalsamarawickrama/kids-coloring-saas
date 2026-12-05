import React, { useMemo } from 'react';
import type { BrushStroke, StrokePoint } from '../types';

interface BrushLayerProps {
  strokes: BrushStroke[];
  activeStroke: BrushStroke | null;
  activePathRef?: React.RefObject<SVGPathElement | null>;
  activeCorePathRef?: React.RefObject<SVGPathElement | null>;
}

export function buildSmoothSvgPath(points: StrokePoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.2).toFixed(1)} ${(p.y + 0.2).toFixed(1)}`;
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

function getClipUrl(regionId: string | null): string {
  return regionId ? `url(#clip-region-${regionId})` : 'url(#clip-all-regions)';
}

const StaticStrokes = React.memo<{ strokes: BrushStroke[] }>(({ strokes }) => (
  <>
    {strokes.map((stroke) => {
      const d = buildSmoothSvgPath(stroke.points);
      if (!d) return null;

      if (stroke.isEraser) {
        return (
          <g key={stroke.id} clipPath={getClipUrl(stroke.regionId)}>
            <path
              d={d}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={stroke.baseWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      }

      return (
        <g
          key={stroke.id}
          clipPath={getClipUrl(stroke.regionId)}
          style={{ mixBlendMode: 'multiply' }}
        >
          {/* Outer textured crayon/wax edge */}
          <path
            d={d}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.baseWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.78}
            filter="url(#crayon-texture)"
          />
          {/* Inner soft pigment core */}
          <path
            d={d}
            fill="none"
            stroke={stroke.color}
            strokeWidth={Math.max(2, stroke.baseWidth * 0.62)}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.42}
          />
        </g>
      );
    })}
  </>
));

export const BrushLayer: React.FC<BrushLayerProps> = ({
  strokes,
  activeStroke,
  activePathRef,
  activeCorePathRef,
}) => {
  const activeD = useMemo(
    () => (activeStroke ? buildSmoothSvgPath(activeStroke.points) : ''),
    [activeStroke]
  );

  const isEraser = activeStroke?.isEraser ?? false;
  const strokeColor = activeStroke ? (isEraser ? '#FFFFFF' : activeStroke.color) : 'transparent';
  const strokeWidth = activeStroke?.baseWidth ?? 12;

  return (
    <g id="layer-brush" style={{ pointerEvents: 'none' }}>
      <StaticStrokes strokes={strokes} />
      <g style={{ mixBlendMode: isEraser ? 'normal' : 'multiply' }}>
        <path
          ref={activePathRef}
          d={activeD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isEraser ? 1 : 0.78}
          filter={isEraser ? undefined : 'url(#crayon-texture)'}
        />
        <path
          ref={activeCorePathRef}
          d={activeD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={Math.max(2, strokeWidth * 0.62)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isEraser ? 0 : 0.42}
        />
      </g>
    </g>
  );
};