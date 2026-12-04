import React from 'react';

interface ColorPaletteProps {
  colors: string[];
  selectedColor: string;
  disabled: boolean;
  onSelectColor: (color: string) => void;
}

export const ColorPalette: React.FC<ColorPaletteProps> = ({
  colors,
  selectedColor,
  disabled,
  onSelectColor,
}) => {
  return (
    <div className="flex items-center gap-2.5 overflow-x-auto px-3 py-2">
      {colors.map((hex) => {
        const isSelected = !disabled && selectedColor === hex;
        return (
          <button
            key={hex}
            type="button"
            onClick={() => onSelectColor(hex)}
            aria-label={`Select color ${hex}`}
            style={{ backgroundColor: hex }}
            className={`h-11 w-11 shrink-0 rounded-full border-2 transition-transform ${
              isSelected
                ? 'scale-115 border-white ring-4 ring-amber-400'
                : 'border-slate-600 hover:scale-105'
            }`}
          />
        );
      })}
    </div>
  );
};