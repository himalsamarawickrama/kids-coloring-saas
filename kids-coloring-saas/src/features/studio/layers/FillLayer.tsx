import React from 'react';
import type { SvgRegion } from '../types';

interface FillLayerProps {
  regions: SvgRegion[];
  fills: Record<string, string>;
}

export const FillLayer: React.FC<FillLayerProps> = ({ regions, fills }) => {
  return (
    <g id="layer-fills">
      {regions.map((region) => (
        <path
          key={region.id}
          d={region.d}
          data-region={region.id}
          fill={fills[region.id] || '#FFFFFF'}
          stroke="none"
        />
      ))}
    </g>
  );
};