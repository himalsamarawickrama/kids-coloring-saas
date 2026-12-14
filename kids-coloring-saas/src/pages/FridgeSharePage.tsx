import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Sparkles } from 'lucide-react';
import { COLORING_BOOKS } from '../data/mockCatalog';
import type { StudioSnapshot } from '../features/studio/types';
import {
  decodeFridgePayload,
  loadFridgeReaction,
  loadSharePayload,
  saveFridgeReaction,
  saveSharePayload,
  type FridgeSharePayload,
} from '../features/fridge/shareStorage';

const STICKERS = [
  'So proud of you! 🌟',
  'Amazing colors! 🎨',
  'I love it! 💖',
] as const;

const SharedArtwork: React.FC<{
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

    context.fillStyle = '#fffaf4';
    context.fillRect(0, 0, width, height);
    page.regions.forEach((region) => {
      context.fillStyle = snapshot.fills[region.id] || '#ffffff';
      context.fill(new Path2D(region.d));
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

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto aspect-square w-full max-w-xl rounded-[2rem] bg-[#fffaf4] shadow-inner"
      aria-label="Shared child's colored artwork"
    />
  );
};

export const FridgeSharePage: React.FC = () => {
  const { shareId = '' } = useParams();
  const [payload, setPayload] = useState<FridgeSharePayload | null>(null);
  const [heartCount, setHeartCount] = useState(0);
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
  const [heartPop, setHeartPop] = useState(false);

  useEffect(() => {
    const match = window.location.hash.match(/^#data=(.+)$/);
    const fromHash = match ? decodeFridgePayload(decodeURIComponent(match[1])) : null;
    const loaded = fromHash || loadSharePayload(shareId);
    setPayload(loaded);

    if (!loaded) return;
    const storedReaction = loadFridgeReaction(loaded.shareId);
    setHeartCount(storedReaction?.heartCount ?? loaded.heartCount ?? 0);
    setSelectedSticker(storedReaction?.sticker ?? loaded.sticker ?? null);
  }, [shareId]);

  const persistReaction = (nextHearts: number, sticker: string | null) => {
    if (!payload) return;
    saveFridgeReaction({
      shareId: payload.shareId,
      heartCount: nextHearts,
      sticker,
      updatedAt: new Date().toISOString(),
    });

    const updatedPayload = {
      ...payload,
      heartCount: nextHearts,
      sticker,
    };
    saveSharePayload(updatedPayload);
  };

  const sendHeart = () => {
    const next = heartCount + 1;
    setHeartCount(next);
    persistReaction(next, selectedSticker);
    setHeartPop(false);
    window.requestAnimationFrame(() => setHeartPop(true));
  };

  const chooseSticker = (sticker: string) => {
    setSelectedSticker(sticker);
    persistReaction(heartCount, sticker);
  };

  if (!payload) {
    return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-pink-100 via-orange-50 to-sky-100 p-6 text-center">
      <div className="max-w-md rounded-[2rem] bg-white p-8 shadow-xl">
        <div className="text-5xl">🖼️</div>
        <h1 className="mt-4 text-2xl font-black text-slate-900">This artwork link has expired</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ask the family member who shared it to send the link again.
        </p>
      </div>
    </div>
    );
  }

  const page = COLORING_BOOKS.flatMap((book) => book.pages).find((item) => item.id === payload.pageId)?.data;

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-100 via-orange-50 to-sky-100 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-white/90 px-5 text-sm font-extrabold text-purple-700 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Color Joy
        </Link>

        <section className="mt-5 rounded-[2.5rem] border-4 border-white bg-white/90 p-5 text-center shadow-xl md:p-8">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-pink-100 px-4 py-2 text-sm font-black text-pink-700">
            <Sparkles className="h-4 w-4" />
            Special artwork for family
          </div>
          <h1 className="mt-4 text-3xl font-black text-slate-900 md:text-4xl">
            {payload.nickname}&apos;s Fridge Masterpiece
          </h1>
          <p className="mt-1 text-sm font-bold text-slate-500">{payload.title}</p>

          <div className="mt-6 rounded-[2rem] border-2 border-dashed border-pink-200 bg-[#fffaf4] p-3 md:p-5">
            {page ? (
              <SharedArtwork page={page} snapshot={payload.snapshot} />
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-[2rem] bg-white text-7xl">
                🎨
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={sendHeart}
            className={`mx-auto mt-6 flex h-20 w-full max-w-sm items-center justify-center gap-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-xl font-black text-white shadow-lg ring-4 ring-pink-200 transition active:scale-95 ${
              heartPop ? 'animate-bounce' : ''
            }`}
          >
            <Heart className="h-7 w-7 fill-white" />
            ❤️ Send Love
          </button>

          {heartCount > 0 && (
            <p className="mt-4 text-sm font-black text-pink-700">
              ❤️ {heartCount} heart{heartCount === 1 ? '' : 's'} sent
            </p>
          )}

          <div className="mt-6">
            <p className="text-sm font-black text-slate-700">Choose a cheer sticker</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {STICKERS.map((sticker) => (
                <button
                  key={sticker}
                  type="button"
                  onClick={() => chooseSticker(sticker)}
                  className={`h-12 rounded-2xl px-3 text-xs font-extrabold transition ${
                    selectedSticker === sticker
                      ? 'bg-purple-600 text-white ring-4 ring-purple-200'
                      : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
                  }`}
                >
                  {sticker}
                </button>
              ))}
            </div>
          </div>

          {selectedSticker && (
            <div className="mx-auto mt-5 max-w-sm rounded-2xl bg-amber-100 px-4 py-3 text-sm font-black text-amber-900">
              {selectedSticker}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
