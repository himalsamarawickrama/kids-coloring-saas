import React from 'react';
import { Brush, Eraser, PaintBucket, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import type { ToolType } from './types';

interface ToolbarProps {
  activeTool: ToolType;
  brushSize: number;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectBrushSize: (size: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  brushSize,
  canUndo,
  canRedo,
  onSelectTool,
  onSelectBrushSize,
  onUndo,
  onRedo,
  onReset,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-800 px-3 py-2.5 text-white">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectTool('brush')}
          className={`flex h-12 items-center gap-1.5 rounded-2xl px-4 font-bold transition ${
            activeTool === 'brush'
              ? 'bg-sky-500 text-white shadow-lg'
              : 'bg-slate-700 text-slate-200'
          }`}
        >
          <Brush className="h-5 w-5" />
          <span className="text-sm">Brush</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('fill')}
          className={`flex h-12 items-center gap-1.5 rounded-2xl px-4 font-bold transition ${
            activeTool === 'fill'
              ? 'bg-pink-500 text-white shadow-lg'
              : 'bg-slate-700 text-slate-200'
          }`}
        >
          <PaintBucket className="h-5 w-5" />
          <span className="text-sm">Tap Fill</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('eraser')}
          className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${
            activeTool === 'eraser'
              ? 'bg-amber-500 text-slate-950 shadow-lg'
              : 'bg-slate-700 text-slate-200'
          }`}
          aria-label="Eraser"
        >
          <Eraser className="h-5 w-5" />
        </button>
      </div>

      {activeTool !== 'fill' && (
        <div className="flex items-center gap-2 rounded-2xl bg-slate-700/70 px-2.5 py-1.5">
          {[14, 26, 42].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onSelectBrushSize(size)}
              aria-label={`Brush size ${size}`}
              className={`flex h-12 w-12 items-center justify-center rounded-full ${
                brushSize === size ? 'bg-slate-500' : ''
              }`}
            >
              <span
                style={{ width: size / 2.2, height: size / 2.2 }}
                className="rounded-full bg-white"
              />
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className="flex h-12 items-center gap-1.5 rounded-2xl bg-amber-400 px-4 font-extrabold text-slate-950 shadow transition active:scale-95 disabled:opacity-35"
        >
          <Undo2 className="h-6 w-6" />
          <span>Undo</span>
        </button>

        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="Redo"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-700 text-slate-200 transition active:scale-95 disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label="Clear page"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-700 text-rose-300 transition active:scale-95"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};