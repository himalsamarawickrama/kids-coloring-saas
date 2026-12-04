import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Sparkles } from 'lucide-react';
import { colorJoyApi } from '../api/client';
import { useAppStore } from '../context/AppContext';
import { KidModeContainer } from '../features/kidmode/KidModeContainer';
import { PinPadModal } from '../features/kidmode/PinPadModal';
import { hasParentPin, isKidModePersisted, saveParentPin } from '../features/kidmode/pinStorage';
import { ColoringStudio } from '../features/studio/ColoringStudio';
import type { ColoringPageData } from '../features/studio/types';

export const StudioPage: React.FC = () => {
  const { pageId = 'demo-cute-cat' } = useParams();
  const navigate = useNavigate();
  const { books, findPageById, canAccessPage, recordRecentPage } = useAppStore();

  const [kidMode, setKidMode] = useState<boolean>(() => isKidModePersisted());
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [remotePageData, setRemotePageData] = useState<ColoringPageData | null>(null);

  const info = findPageById(pageId);
  const allowed = canAccessPage(pageId);

  useEffect(() => {
    setRemotePageData(null);
    if (info && allowed) {
      recordRecentPage(pageId);
      colorJoyApi
        .getPageSvgData(pageId)
        .then((data) => {
          if (data && typeof data === 'object' && 'regions' in data) {
            setRemotePageData(data as ColoringPageData);
          }
        })
        .catch(() => {
          // Fallback to built-in demo vector data
        });
    }
  }, [pageId, allowed]);

  if (!info) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-slate-950 p-6 text-white">
        <p className="text-lg font-bold">Coloring page not found.</p>
        <Link to="/explore" className="mt-4 rounded-full bg-purple-600 px-6 py-3 text-sm font-extrabold">
          Back to Explore
        </Link>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-gradient-to-b from-purple-100 to-pink-100 p-6 text-center text-slate-900">
        <div className="max-w-md rounded-[2rem] bg-white p-8 shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-black">Grown-Up Unlock Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            You finished the free sample! Subscribe for $5.99/month or $39.99/year to unlock all coloring books and printable PDFs.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/pricing"
              className="rounded-2xl bg-purple-600 py-3.5 text-sm font-extrabold text-white shadow hover:bg-purple-700"
            >
              See Family Plans
            </Link>
            <Link
              to="/explore"
              className="rounded-2xl bg-slate-100 py-3 text-xs font-extrabold text-slate-700"
            >
              Back to Free Samples
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activePage = remotePageData || info.page;
  const book = books.find((b) => b.id === info.bookId);
  const accessibleBookPages = (book?.pages || [])
    .filter((p) => canAccessPage(p.id))
    .map((p) => (p.id === activePage.id ? activePage : p.data));

  const handleStartKidMode = () => {
    if (hasParentPin()) {
      setKidMode(true);
    } else {
      setShowPinSetup(true);
    }
  };

  if (kidMode) {
    return (
      <KidModeContainer
        pages={accessibleBookPages.length ? accessibleBookPages : [activePage]}
        initialPageId={activePage.id}
        onExitKidMode={() => setKidMode(false)}
      />
    );
  }

  return (
    <>
      <ColoringStudio
        page={activePage}
        headerSlot={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleStartKidMode}
              className="flex h-10 items-center gap-1.5 rounded-full bg-purple-600 px-4 text-xs font-extrabold text-white shadow transition hover:bg-purple-500"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kid Mode</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="flex h-10 items-center gap-1 rounded-full bg-slate-800 px-3.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Exit</span>
            </button>
          </div>
        }
      />

      {showPinSetup && (
        <PinPadModal
          mode="setup"
          onSuccess={async (pin) => {
            await saveParentPin(pin);
            setShowPinSetup(false);
            setKidMode(true);
            return true;
          }}
          onClose={() => setShowPinSetup(false)}
        />
      )}
    </>
  );
};