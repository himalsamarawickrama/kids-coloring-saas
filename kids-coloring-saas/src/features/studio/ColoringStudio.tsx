import type { ColoringPageData, StudioSnapshot, ToolType } from './types';
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAppStore } from '../../context/AppContext';
import { canTriggerFreeAnimation, recordAnimationUsed } from '../guest/guestSession';
import { BringToLifeModal } from '../reveal/BringToLifeModal';
import { ColorPalette } from './ColorPalette';
import { createInitialHistory, historyReducer } from './history';
import { deleteLocalArtwork, loadLocalArtwork, saveLocalArtwork } from './localSave';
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
  const { user } = useAppStore();
  const stageContainerRef = useRef<HTMLElement | null>(null);
  const [history, dispatch] = useReducer(historyReducer, undefined, createInitialHistory);
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [activeColor, setActiveColor] = useState<string>('#FF595E');
  const [brushSize, setBrushSize] = useState<number>(26);
  const [isLoaded, setIsLoaded] = useState(false);

  const [showRevealModal, setShowRevealModal] = useState(false);
  const [activeSvgEl, setActiveSvgEl] = useState<SVGSVGElement | null>(null);
  const [showParentKeyPrompt, setShowParentKeyPrompt] = useState(false);

  const [undoRedoOverride, setUndoRedoOverride] = useState<typeof history | null>(null);
  const currentHistory = undoRedoOverride ?? history;

  const coloredActionsCount =
    Object.keys(currentHistory.present.fills).length + currentHistory.present.strokes.length;
  const hasArtwork =
    Object.keys(currentHistory.present.fills).length > 0 ||
    currentHistory.present.strokes.length > 0;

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
      if (hasArtwork) {
        saveLocalArtwork(page.id, currentHistory.present);
        onSave?.(currentHistory.present);
      } else {
        deleteLocalArtwork(page.id);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [currentHistory.present, hasArtwork, isLoaded, page.id, onSave]);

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

  const handleBringToLife = () => {
    const isPaid =
      user?.subscriptionStatus === 'ACTIVE' || user?.subscriptionStatus === 'TRIALING';
    if (!canTriggerFreeAnimation(isPaid)) {
      setShowParentKeyPrompt(true);
      return;
    }
    const svgEl = stageContainerRef.current?.querySelector('svg') ?? null;
    if (!svgEl) return;
    recordAnimationUsed(page.id);
    setActiveSvgEl(svgEl);
    setShowRevealModal(true);
  };

  return (
    <div className="flex h-dvh w-full flex-col bg-slate-950 select-none">
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2 text-white">
        <h1 className="text-base font-extrabold tracking-tight text-amber-300">
          {page.title}
        </h1>
        {headerSlot}
      </header>

      <main ref={stageContainerRef} className="relative flex-1 overflow-hidden">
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

        {coloredActionsCount >= 2 && (
          <button
            type="button"
            onClick={handleBringToLife}
            aria-label="Bring my drawing to life"
            className="absolute bottom-5 right-5 z-20 flex h-20 w-20 animate-bounce items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-3xl text-white shadow-2xl ring-4 ring-amber-200 transition active:scale-95"
          >
            ✨🎬
          </button>
        )}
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

      {showRevealModal && (
        <BringToLifeModal
          coloredSvgElement={activeSvgEl}
          pageTitle={page.title}
          onClose={() => setShowRevealModal(false)}
        />
      )}

      {showParentKeyPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-5xl">
              🦁
            </div>
            <h2 className="mt-4 text-xl font-black text-slate-900">
              Ask a grown-up for the key!
            </h2>
            <p className="mt-2 text-xs text-slate-600">
              You used today&apos;s free magic movie! A grown-up can unlock unlimited movies.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                to="/account"
                className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-purple-600 text-sm font-black text-white shadow hover:bg-purple-700"
              >
                <Lock className="h-4 w-4" />
                Grown-Up Zone
              </Link>
              <button
                type="button"
                onClick={() => setShowParentKeyPrompt(false)}
                className="h-12 rounded-2xl bg-slate-100 text-xs font-extrabold text-slate-700"
              >
                Keep Coloring
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
