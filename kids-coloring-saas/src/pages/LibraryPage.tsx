import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, FileDown, Heart, Share2, Sparkles } from 'lucide-react';
import { COLORING_BOOKS } from '../data/mockCatalog';
import { useAppStore } from '../context/AppContext';
import { listLocalArtworks } from '../features/studio/localSave';
import type { StudioSnapshot } from '../features/studio/types';
import { getChildProfile } from '../features/personalization/childProfile';
import {
  encodeFridgePayload,
  getOrCreateShareId,
  loadAllFridgeReactions,
  saveSharePayload,
  type FridgeReaction,
  type FridgeSharePayload,
} from '../features/fridge/shareStorage';

const ArtworkThumbnail: React.FC<{
  page: {
    viewBox: { width: number; height: number };
    regions: Array<{ id: string; d: string }>;
    outlines: string[];
  };
  snapshot: StudioSnapshot;
}> = ({ page, snapshot }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = page.viewBox?.width || 800;
    const height = page.viewBox?.height || 800;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    page.regions.forEach((region) => {
      const path = new Path2D(region.d);
      context.fillStyle = snapshot.fills[region.id] || '#ffffff';
      context.fill(path);
    });

    snapshot.strokes.forEach((stroke) => {
      if (stroke.points.length === 0) return;
      context.beginPath();
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.strokeStyle = stroke.isEraser ? '#ffffff' : stroke.color;
      context.lineWidth = stroke.baseWidth;
      stroke.points.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.stroke();
    });

    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#111827';
    context.lineWidth = 7;
    page.outlines.forEach((outline) => context.stroke(new Path2D(outline)));
  }, [page, snapshot]);

  return <canvas ref={canvasRef} className="h-52 w-full rounded-2xl bg-white" />;
};

export const LibraryPage: React.FC = () => {
  const { user, favorites, recentPageIds, findPageById } = useAppStore();
  const isSubscribed = user?.subscriptionStatus === 'ACTIVE';
  const [artworks, setArtworks] = useState<Array<{ pageId: string; snapshot: StudioSnapshot }>>([]);
  const [reactions, setReactions] = useState<Record<string, FridgeReaction>>({});
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  useEffect(() => {
    listLocalArtworks().then(setArtworks).catch(() => setArtworks([]));
    setReactions(loadAllFridgeReactions());
  }, []);

  const favoriteBooks = COLORING_BOOKS.filter((b) => favorites.includes(b.id));

  const shareArtwork = async (pageId: string, title: string, snapshot: StudioSnapshot) => {
    const shareId = getOrCreateShareId(pageId);
    const payload: FridgeSharePayload = {
      version: 1,
      shareId,
      pageId,
      title,
      nickname: getChildProfile().nickname,
      snapshot,
      heartCount: reactions[shareId]?.heartCount || 0,
      sticker: reactions[shareId]?.sticker || null,
    };
    saveSharePayload(payload);
    const url = `${window.location.origin}/fridge/${shareId}#data=${encodeFridgePayload(payload)}`;
    const shareData = {
      title: `${payload.nickname}'s artwork`,
      text: `A colorful masterpiece from ${payload.nickname}!`,
      url,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus('Share link ready!');
      } else {
        await navigator.clipboard.writeText(url);
        setShareStatus('Share link copied!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setShareStatus('Share link copied!');
      } catch {
        setShareStatus('Could not copy automatically. Please copy the address bar link.');
      }
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">My Library</h1>
          <p className="mt-1 text-sm text-slate-600">
            Saved locally on this device so your child never loses a masterpiece.
          </p>
        </div>

        {!isSubscribed && (
          <Link
            to="/pricing"
            className="rounded-full bg-purple-600 px-6 py-3 text-sm font-extrabold text-white shadow hover:bg-purple-700"
          >
            Unlock Full Library ($5.99/mo)
          </Link>
        )}
      </div>

      {shareStatus && (
        <div className="mt-6 rounded-2xl bg-pink-50 px-4 py-3 text-center text-sm font-extrabold text-pink-700">
          {shareStatus}
        </div>
      )}

      <section className="mt-8">
        <div className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
          <span className="text-2xl" aria-hidden="true">🧲</span>
          <h2>My Fridge Gallery</h2>
        </div>

        {artworks.length === 0 ? (
          <div className="mt-4 rounded-[2rem] border-2 border-dashed border-pink-200 bg-white p-8 text-center">
            <p className="text-4xl" aria-hidden="true">🎨</p>
            <p className="mt-3 text-sm font-bold text-slate-600">
              Your first masterpiece will appear here after you save in the coloring studio.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {artworks.map(({ pageId, snapshot }) => {
              const info = findPageById(pageId);
              const catalogPage = COLORING_BOOKS.flatMap((book) => book.pages).find((page) => page.id === pageId)?.data;
              const page = info?.page || catalogPage;
              if (!page) return null;

              const shareId = getOrCreateShareId(pageId);
              const reaction = reactions[shareId];
              const child = getChildProfile();

              return (
                <article key={pageId} className="rounded-[2rem] border-2 border-pink-100 bg-white p-5 shadow-sm">
                  <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                    <ArtworkThumbnail page={page} snapshot={snapshot} />
                  </div>
                  <h3 className="mt-4 text-lg font-black text-slate-900">{page.title}</h3>
                  <p className="mt-1 text-sm font-bold text-purple-600">Made by {child.nickname}</p>

                  {(reaction?.heartCount || 0) > 0 && (
                    <div className="mt-3 rounded-2xl bg-pink-50 px-3 py-2 text-xs font-extrabold text-pink-700">
                      <span aria-hidden="true">❤️</span>{' '}
                      {reaction.heartCount} heart{reaction.heartCount === 1 ? '' : 's'} from Grandma/Grandpa
                      {reaction.sticker ? ` • ${reaction.sticker}` : ''}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void shareArtwork(pageId, page.title, snapshot)}
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-pink-500 text-sm font-extrabold text-white shadow-sm hover:bg-pink-600"
                  >
                    <Share2 className="h-4 w-4" />
                    Share with Grandma ❤️
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Opened */}
      <section className="mt-8">
        <div className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
          <Clock className="h-5 w-5 text-sky-500" />
          <h2>Continue Coloring</h2>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recentPageIds.map((pid) => {
            const info = findPageById(pid);
            if (!info) return null;
            return (
              <Link
                key={pid}
                to={`/studio/${pid}`}
                className="flex items-center justify-between rounded-3xl bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div>
                  <span className="text-xs font-bold text-purple-600">Saved in Browser</span>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900">
                    {info.page.title}
                  </h3>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-300 text-slate-900">
                  <Sparkles className="h-5 w-5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Favorite Books & Printable PDFs */}
      <section className="mt-12">
        <div className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
          <Heart className="h-5 w-5 text-pink-500" />
          <h2>Favorite Books</h2>
        </div>

        {favoriteBooks.length === 0 ? (
          <p className="mt-4 rounded-3xl bg-white p-6 text-sm text-slate-500">
            No favorites yet—tap the heart icon on any book in Explore!
          </p>
        ) : (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {favoriteBooks.map((book) => (
              <div key={book.id} className="rounded-3xl bg-white p-5 shadow-xs">
                <div
                  className={`flex h-32 items-center justify-center rounded-2xl bg-gradient-to-br ${book.coverBg} text-5xl`}
                >
                  {book.coverEmoji}
                </div>
                <h3 className="mt-3 text-lg font-extrabold text-slate-900">{book.title}</h3>
                <div className="mt-4 flex gap-2">
                  <Link
                    to={`/studio/${book.pages[0].id}`}
                    className="flex-1 rounded-2xl bg-purple-600 py-3 text-center text-xs font-extrabold text-white hover:bg-purple-700"
                  >
                    Open Studio
                  </Link>
                  {isSubscribed ? (
                    <button
                      type="button"
                      onClick={() => alert(`Downloading ${book.title} Printable PDF...`)}
                      className="flex items-center gap-1 rounded-2xl bg-sky-100 px-4 py-3 text-xs font-extrabold text-sky-900 hover:bg-sky-200"
                    >
                      <FileDown className="h-4 w-4" />
                      <span>PDF</span>
                    </button>
                  ) : (
                    <Link
                      to="/pricing"
                      className="flex items-center gap-1 rounded-2xl bg-slate-100 px-4 py-3 text-xs font-extrabold text-slate-600"
                    >
                      <FileDown className="h-4 w-4" />
                      <span>PDF</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
