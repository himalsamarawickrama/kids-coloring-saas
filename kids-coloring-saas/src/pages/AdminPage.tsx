import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileCode2, FolderPlus, Globe, Layers, ShieldAlert } from 'lucide-react';
import { colorJoyApi, type ApiBookDto } from '../api/client';
import { useAppStore } from '../context/AppContext';

export const AdminPage: React.FC = () => {
  const { user, refreshCatalog } = useAppStore();
  const [adminBooks, setAdminBooks] = useState<ApiBookDto[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>('');

  const [bookTitle, setBookTitle] = useState('');
  const [category, setCategory] = useState('Baby Animals');
  const [ageRange, setAgeRange] = useState('Ages 3–6');
  const [description, setDescription] = useState('Friendly vector outlines designed for toddlers.');

  const [pageTitle, setPageTitle] = useState('');
  const [isFreeSample, setIsFreeSample] = useState(true);
  const [rawSvg, setRawSvg] = useState(
    `<svg viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">\n  <path id="star-body" data-label="Happy Star" d="M400 120 L470 310 L670 310 L510 430 L570 620 L400 500 L230 620 L290 430 L130 310 L330 310 Z" />\n  <circle cx="365" cy="360" r="10" data-role="outline" />\n</svg>`
  );

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAdminBooks = async () => {
    try {
      const list = await colorJoyApi.adminListBooks();
      setAdminBooks(list);
      if (list.length > 0 && !selectedBookId) {
        setSelectedBookId(list[0].id);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load books');
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAdminBooks();
    }
  }, [user?.role]);

  if (user?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-[2rem] bg-white p-8 shadow-sm">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-2xl font-black text-slate-900">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with a parent account that has been granted the <code>ADMIN</code> role in PostgreSQL.
          </p>
          <Link
            to="/account"
            className="mt-6 block w-full rounded-2xl bg-purple-600 py-3.5 text-sm font-extrabold text-white hover:bg-purple-700"
          >
            Go to Parent Login
          </Link>
        </div>
      </div>
    );
  }

  const parsedPathCount = (rawSvg.match(/<path\b/gi) || []).length;

  const handleSvgFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawSvg(reader.result);
        if (!pageTitle) setPageTitle(file.name.replace(/\.svg$/i, ''));
      }
    };
    reader.readAsText(file);
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await colorJoyApi.adminCreateBook({
        title: bookTitle.trim(),
        category,
        ageRange,
        description,
      });
      setBookTitle('');
      setSelectedBookId(created.id);
      await loadAdminBooks();
      setStatusMsg(`Created draft book "${created.title}" (${created.id}).`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create book');
    } finally {
      setBusy(false);
    }
  };

  const handleIngestSvg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookId || !pageTitle.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const page = await colorJoyApi.adminIngestSvgPage(selectedBookId, {
        title: pageTitle.trim(),
        sortOrder: 1,
        isFreeSample,
        rawSvg,
      });
      await refreshCatalog();
      setStatusMsg(
        `Saved "${page.title}" (${page.id}) to PostgreSQL! Open /studio/${page.id} to color it.`
      );
      setPageTitle('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'SVG ingestion failed');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublish = async (bookId: string, publish: boolean) => {
    try {
      await colorJoyApi.adminPublishBook(bookId, publish);
      await loadAdminBooks();
      await refreshCatalog();
      setStatusMsg(`Updated publish status for ${bookId}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Publish update failed');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div>
        <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-700">
          LIVE POSTGRESQL CONTENT PIPELINE
        </span>
        <h1 className="mt-2 text-3xl font-black text-slate-900">Admin Book & SVG Studio</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload .SVG files; closed <code>&lt;path&gt;</code> elements are sanitized and stored as fillable regions.
        </p>
      </div>

      {statusMsg && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-800">
          {errorMsg}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* 1. Create Book */}
        <form onSubmit={handleCreateBook} className="rounded-3xl bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <FolderPlus className="h-5 w-5 text-purple-600" />
            <h2>1. Create Coloring Book</h2>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700">Book Title</label>
              <input
                type="text"
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="e.g., Ocean Friends"
                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold text-slate-700">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-purple-500"
                >
                  <option>Baby Animals</option>
                  <option>Fantasy</option>
                  <option>Dinosaurs</option>
                  <option>Nature</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700">Age Range</label>
                <input
                  type="text"
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-2xl bg-sky-500 py-3 text-xs font-extrabold text-white hover:bg-sky-600 disabled:opacity-50"
            >
              Create Book in Database
            </button>
          </div>
        </form>

        {/* 2. Ingest SVG Page */}
        <form onSubmit={handleIngestSvg} className="rounded-3xl bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <FileCode2 className="h-5 w-5 text-pink-500" />
              <h2>2. Upload & Ingest SVG Page</h2>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
              <Layers className="h-3.5 w-3.5" /> {parsedPathCount} Path(s)
            </span>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700">Target Coloring Book</label>
              <select
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-purple-500"
              >
                {adminBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-extrabold text-slate-700">Page Title</label>
                <input
                  type="text"
                  required
                  value={pageTitle}
                  onChange={(e) => setPageTitle(e.target.value)}
                  placeholder="Happy Star"
                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700">Choose .SVG File</label>
                <input
                  type="file"
                  accept=".svg,image/svg+xml"
                  onChange={handleSvgFileUpload}
                  className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-xl file:border-0 file:bg-purple-100 file:px-3 file:py-2 file:font-bold file:text-purple-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700">Raw SVG Markup</label>
              <textarea
                rows={4}
                value={rawSvg}
                onChange={(e) => setRawSvg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-mono text-xs outline-none focus:border-purple-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={isFreeSample}
                onChange={(e) => setIsFreeSample(e.target.checked)}
                className="h-4 w-4 rounded accent-purple-600"
              />
              <span>Mark as Free Instant-Play Sample</span>
            </label>

            <button
              type="submit"
              disabled={busy || !selectedBookId}
              className="w-full rounded-2xl bg-purple-600 py-3.5 text-xs font-extrabold text-white shadow hover:bg-purple-700 disabled:opacity-50"
            >
              {busy ? 'Ingesting...' : 'Sanitize, Extract Regions & Save'}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Publish / Unpublish Books */}
      <div className="mt-8 rounded-3xl bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Globe className="h-5 w-5 text-emerald-600" />
          <h2>3. Manage Catalog Visibility</h2>
        </div>
        <div className="mt-4 divide-y divide-slate-100">
          {adminBooks.map((b) => (
            <div key={b.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-extrabold text-slate-900">{b.title}</p>
                <p className="text-xs text-slate-500">{b.category} • {b.id}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePublish(b.id, true)}
                  className="rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-200"
                >
                  Publish
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePublish(b.id, false)}
                  className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-200"
                >
                  Unpublish
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};