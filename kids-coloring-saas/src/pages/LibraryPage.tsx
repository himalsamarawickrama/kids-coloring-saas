import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, FileDown, Heart, Sparkles } from 'lucide-react';
import { COLORING_BOOKS } from '../data/mockCatalog';
import { useAppStore } from '../context/AppContext';

export const LibraryPage: React.FC = () => {
  const { user, favorites, recentPageIds, findPageById } = useAppStore();
  const isSubscribed = user?.subscriptionStatus === 'ACTIVE';

  const favoriteBooks = COLORING_BOOKS.filter((b) => favorites.includes(b.id));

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
