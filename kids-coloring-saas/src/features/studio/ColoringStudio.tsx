import type { ColoringPageData, StudioSnapshot, ToolType } from './types';
import React, { useEffect, useReducer, useState } from 'react';
import { ColorPalette } from './ColorPalette';
import { createInitialHistory, historyReducer } from './history';
import { loadLocalArtwork, saveLocalArtwork } from './localSave';
import { SvgStage } from './SvgStage';
import { Toolbar } from './Toolbar';

interface ColoringStudioProps {
  page: ColoringPageData;
  headerSlot?: React.ReactNode;
  onSave?: (snapshot: StudioSnapshot) => void;
}

export const ColoringStudio: React.FC<ColoringStudioProps> = ({
  page,
  headerSlot,
  onSave,
}) => {
  const [history, dispatch] = useReducer(historyReducer, undefined, createInitialHistory);
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [activeColor, setActiveColor] = useState<string>('#FF595E');
  const [brushSize, setBrushSize] = useState<number>(26);
  const [isLoaded, setIsLoaded] = useState(false);

  const [undoRedoOverride, setUndoRedoOverride] = useState<typeof history | null>(null);
  const currentHistory = undoRedoOverride ?? history;

  useEffect(() => {
    let active = true;
    loadLocalArtwork(page.id).then((saved) => {
      if (!active) return;
      if (saved) {
        dispatch({ type: 'LOAD', payload: saved });
      }
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [page.id]);

  useEffect(() => {
    if (!isLoaded) return;
    const timer = setTimeout(() => {
      saveLocalArtwork(page.id, currentHistory.present);
      onSave?.(currentHistory.present);
    }, 500);
    return () => clearTimeout(timer);
  }, [currentHistory.present, isLoaded, page.id, onSave]);

  const dispatchAction = (action: Parameters<typeof dispatch>[0]) => {
    if (undoRedoOverride) {
      dispatch({ type: 'LOAD', payload: undoRedoOverride.present });
      setUndoRedoOverride(null);
    }
    dispatch(action);
  };

  const triggerUndo = () => {
    if (currentHistory.past.length === 0) return;
    const prev = currentHistory.past[currentHistory.past.length - 1];
    setUndoRedoOverride({
      past: currentHistory.past.slice(0, -1),
      present: prev,
      future: [currentHistory.present, ...currentHistory.future],
    });
  };

  const triggerRedo = () => {
    if (currentHistory.future.length === 0) return;
    const next = currentHistory.future[0];
    setUndoRedoOverride({
      past: [...currentHistory.past, currentHistory.present],
      present: next,
      future: currentHistory.future.slice(1),
    });
  };

  return (
    <div className="flex h-dvh w-full flex-col bg-slate-950 select-none">
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2 text-white">
        <h1 className="text-base font-extrabold tracking-tight text-amber-300">
          {page.title}
        </h1>
        {headerSlot}
      </header>

      <main className="relative flex-1 overflow-hidden">
        <SvgStage
          page={page}
          fills={currentHistory.present.fills}
          strokes={currentHistory.present.strokes}
          activeTool={activeTool}
          activeColor={activeColor}
          brushSize={brushSize}
          onFillRegion={(regionId) =>
            dispatchAction({ type: 'FILL_REGION', regionId, color: activeColor })
          }
          onCommitStroke={(stroke) => dispatchAction({ type: 'ADD_STROKE', stroke })}
        />
      </main>

      <footer className="border-t border-slate-800 bg-slate-900 pb-safe">
        <ColorPalette
          colors={currentHistory.present.palette}
          selectedColor={activeColor}
          disabled={activeTool === 'eraser'}
          onSelectColor={(hex) => {
            setActiveColor(hex);
            if (activeTool === 'eraser') setActiveTool('brush');
          }}
        />
        <Toolbar
          activeTool={activeTool}
          brushSize={brushSize}
          canUndo={currentHistory.past.length > 0}
          canRedo={currentHistory.future.length > 0}
          onSelectTool={setActiveTool}
          onSelectBrushSize={setBrushSize}
          onUndo={triggerUndo}
          onRedo={triggerRedo}
          onReset={() => dispatchAction({ type: 'RESET' })}
        />
      </footer>
    </div>
  );
};
