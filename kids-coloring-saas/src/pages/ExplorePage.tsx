import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Lock, Search, Sparkles } from 'lucide-react';
import { type BookCategory } from '../data/mockCatalog';
import { useAppStore } from '../context/AppContext';

const CATEGORIES: Array<'All' | BookCategory> = [
  'All',
  'Baby Animals',
  'Fantasy',
  'Dinosaurs',
  'Nature',
];

export const ExplorePage: React.FC = () => {
  const [selectedCat, setSelectedCat] = useState<'All' | BookCategory>('All');
  const [query, setQuery] = useState('');
  const { user, books, favorites, toggleFavorite } = useAppStore();

  const isSubscribed =
    user?.subscriptionStatus === 'ACTIVE' || user?.subscriptionStatus === 'TRIALING';

  const filteredBooks = books.filter((b) => {
    const matchesCat = selectedCat === 'All' || b.category === selectedCat;
    const matchesQuery =
      b.title.toLowerCase().includes(query.toLowerCase()) ||
      b.description.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Explore Coloring Books</h1>
          <p className="mt-1 text-sm text-slate-600">
            Every book includes a free instant-play sample page—no login required.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute top-3.5 left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dinosaurs, kittens..."
            className="h-11 w-full rounded-2xl border border-purple-200 bg-white pr-4 pl-10 text-sm font-medium outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`h-11 rounded-full px-5 text-sm font-extrabold transition ${
              selectedCat === cat
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-purple-100/70'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Book Cards */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filteredBooks.map((book) => {
          const isFav = favorites.includes(book.id);
          return (
            <div key={book.id} className="rounded-3xl bg-white p-6 shadow-xs">
              <div className="flex items-start gap-5">
                <div
                  className={`flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${book.coverBg} text-5xl`}
                >
                  {book.coverEmoji}
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-sky-100 px-3 py-0.5 text-xs font-extrabold text-sky-800">
                      {book.category} • {book.ageRange}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(book.id)}
                      aria-label="Favorite book"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-pink-500 hover:bg-pink-100"
                    >
                      <Heart className={`h-5 w-5 ${isFav ? 'fill-pink-500' : ''}`} />
                    </button>
                  </div>

                  <h2 className="mt-2 text-xl font-black text-slate-900">{book.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{book.description}</p>
                </div>
              </div>

              {/* Pages List */}
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Pages in this book ({book.pages.length})
                </p>
                {book.pages.map((p) => {
                  const unlocked = p.isFreeSample || isSubscribed;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800">{p.title}</span>
                        {p.isFreeSample && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                            FREE SAMPLE
                          </span>
                        )}
                      </div>

                      {unlocked ? (
                        <Link
                          to={`/studio/${p.id}`}
                          className="flex items-center gap-1 rounded-xl bg-purple-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-purple-700"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Color</span>
                        </Link>
                      ) : (
                        <Link
                          to="/pricing"
                          className="flex items-center gap-1 rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-200"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Unlock</span>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
