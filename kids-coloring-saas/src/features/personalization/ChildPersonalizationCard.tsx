import React, { useState } from 'react';
import { ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import {
  deleteAllChildData,
  getChildProfile,
  saveChildProfile,
} from './childProfile';

export const ChildPersonalizationCard: React.FC = () => {
  const initial = getChildProfile();
  const [nickname, setNickname] = useState(initial.nickname);
  const [favoriteColor, setFavoriteColor] = useState(initial.favoriteColor);
  const [favoriteAnimal, setFavoriteAnimal] = useState(initial.favoriteAnimal);
  const [savedBanner, setSavedBanner] = useState(false);
  const [deletedBanner, setDeletedBanner] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveChildProfile({ nickname, favoriteColor, favoriteAnimal });
    setNickname(saved.nickname);
    setSavedBanner(true);
    setDeletedBanner(false);
    setDeleteError(null);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteAllChildData();
      const reset = getChildProfile();
      setNickname(reset.nickname);
      setFavoriteColor(reset.favoriteColor);
      setFavoriteAnimal(reset.favoriteAnimal);
      setDeletedBanner(true);
    } catch (error: unknown) {
      setDeleteError(
        error instanceof Error ? error.message : 'Unable to delete all saved child data.',
      );
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-purple-100 bg-purple-50/60 p-5">
      <div className="flex items-center gap-2 text-purple-700">
        <Sparkles className="h-5 w-5" />
        <h2 className="text-sm font-black">Starring Story Personalization (COPPA-Safe)</h2>
      </div>
      <p className="mt-1 text-xs text-slate-600">
        Stored locally on this device only—no full names, photos, or child emails are ever sent to servers.
      </p>

      <form onSubmit={handleSave} className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-extrabold text-slate-700">Child Nickname</label>
          <input
            type="text"
            maxLength={12}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="e.g. Mia"
            className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold outline-none focus:border-purple-500"
          />
        </div>
        <div>
          <label className="block text-[11px] font-extrabold text-slate-700">Favorite Color</label>
          <input
            type="text"
            maxLength={20}
            value={favoriteColor}
            onChange={(e) => setFavoriteColor(e.target.value)}
            placeholder="e.g. Purple"
            className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold outline-none focus:border-purple-500"
          />
        </div>
        <div>
          <label className="block text-[11px] font-extrabold text-slate-700">Favorite Animal</label>
          <input
            type="text"
            maxLength={20}
            value={favoriteAnimal}
            onChange={(e) => setFavoriteAnimal(e.target.value)}
            placeholder="e.g. Bunny"
            className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold outline-none focus:border-purple-500"
          />
        </div>

        <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-purple-700"
          >
            Save Story Profile
          </button>

          <button
            type="button"
            onClick={() => void handleDelete()}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-extrabold text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete My Child&apos;s Data</span>
          </button>
        </div>
      </form>

      {savedBanner && (
        <p className="mt-3 text-xs font-extrabold text-emerald-700">
          Saved! Stories now star {nickname} and their {favoriteColor.toLowerCase()} {favoriteAnimal.toLowerCase()}.
        </p>
      )}
      {deletedBanner && (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
          <ShieldAlert className="h-4 w-4" />
          <span>All local child profile preferences and cached drawings have been wiped.</span>
        </p>
      )}
      {deleteError && (
        <p role="alert" className="mt-3 text-xs font-extrabold text-rose-700">
          Could not finish deleting saved child data: {deleteError}
        </p>
      )}
    </div>
  );
};
