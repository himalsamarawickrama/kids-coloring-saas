import React from 'react';

interface OutlineLayerProps {
  outlines: string[];
}

export const OutlineLayer: React.FC<OutlineLayerProps> = ({ outlines }) => {
  return (
    <g id="layer-outlines" className="pointer-events-none">
      {outlines.map((d, index) => (
        <path
          key={index}
          d={d}
          fill="none"
          stroke="#1E1E24"
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
};