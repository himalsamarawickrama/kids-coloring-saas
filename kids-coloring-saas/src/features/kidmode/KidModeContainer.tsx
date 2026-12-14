import type { ColoringPageData } from '../studio/types';
import React, { useEffect, useRef, useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { ColoringStudio } from '../studio/ColoringStudio';
import { PinPadModal } from './PinPadModal';
import { setKidModePersisted, verifyParentPin } from './pinStorage';

interface KidModeContainerProps {
  pages: ColoringPageData[];
  initialPageId?: string;
  onExitKidMode: () => void;
}

export const KidModeContainer: React.FC<KidModeContainerProps> = ({
  pages,
  initialPageId,
  onExitKidMode,
}) => {
  const [currentPageId, setCurrentPageId] = useState<string>(
    initialPageId || pages[0]?.id || ''
  );
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);

  const activePage = pages.find((p) => p.id === currentPageId) || pages[0];

  useEffect(() => {
    setKidModePersisted(true);

    const elem = document.documentElement;
    if (elem.requestFullscreen && !document.fullscreenElement) {
      elem.requestFullscreen().catch(() => {});
    }

    window.history.pushState({ kidModeLocked: true }, '');
    const handlePopState = () => {
      window.history.pushState({ kidModeLocked: true }, '');
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const startHold = () => {
    const start = Date.now();
    const duration = 1200;
    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        stopHold();
        setShowUnlockModal(true);
      }
    }, 30);
  };

  const stopHold = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  const handleVerifyExit = async (pin: string) => {
    const ok = await verifyParentPin(pin);
    if (ok) {
      setKidModePersisted(false);
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      onExitKidMode();
    }
    return ok;
  };

  if (!activePage) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950">
      <ColoringStudio
        key={activePage.id}
        page={activePage}
        headerSlot={
          <div className="flex items-center gap-3">
            {pages.length > 1 && (
              <div className="flex items-center gap-1.5 rounded-full bg-slate-800 px-2 py-1">
                <Sparkles className="h-4 w-4 text-amber-300" />
                {pages.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setCurrentPageId(p.id)}
                    className={`h-12 w-12 rounded-full text-xs font-extrabold transition ${
                      p.id === activePage.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onPointerDown={startHold}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              className="relative flex h-12 items-center gap-1.5 overflow-hidden rounded-full border border-slate-700 bg-slate-800 px-3.5 text-xs font-bold text-slate-200 select-none"
            >
              <span
                style={{ width: `${holdProgress}%` }}
                className="pointer-events-none absolute inset-y-0 left-0 bg-purple-600/50 transition-none"
              />
              <Lock className="relative z-10 h-4 w-4 text-purple-300" />
              <span className="relative z-10">Hold to Exit</span>
            </button>
          </div>
        }
      />

      {showUnlockModal && (
        <PinPadModal
          mode="unlock"
          onSuccess={handleVerifyExit}
          onClose={() => setShowUnlockModal(false)}
        />
      )}
    </div>
  );
};
