import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Printer, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import { COLORING_BOOKS } from '../data/mockCatalog';

export const HomePage: React.FC = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Guest-First Hero Section */}
      <section className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-pink-200/80 via-purple-200/70 to-sky-200/80 p-8 shadow-sm md:p-14">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-1.5 text-xs font-extrabold text-purple-700 shadow-xs">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>100% Ad-Free • Stay-Inside-The-Lines Magic</span>
            </div>

            <h1 className="text-4xl font-black leading-tight tracking-tight text-slate-900 md:text-6xl">
              Coloring that turns into a story
            </h1>

            <p className="mt-4 text-lg leading-relaxed text-slate-700">
              Color a character with little fingers, tap the magic sparkle button, and watch your child&apos;s own colors come alive on stage—built for ages 3–8.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/studio/demo-cute-cat"
                className="flex h-16 items-center gap-2 rounded-full bg-purple-600 px-8 text-base font-black text-white shadow-lg transition hover:bg-purple-700 active:scale-95"
              >
                <Sparkles className="h-5 w-5" />
                <span>Color now, no signup</span>
              </Link>

              <Link
                to="/explore"
                className="flex h-14 items-center rounded-full bg-white px-7 text-base font-extrabold text-slate-800 shadow-sm transition hover:bg-slate-50"
              >
                Browse Books
              </Link>
            </div>

            <p className="mt-4 text-xs font-bold text-slate-600">
              Zero signup, zero child data collected, instant play in your browser.
            </p>
          </div>

          {/* Interactive Reveal Preview Card */}
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white/95 p-6 text-center shadow-xl">
            <div className="relative flex h-52 w-52 items-center justify-center rounded-3xl bg-gradient-to-tr from-amber-100 via-pink-100 to-sky-100 text-8xl shadow-inner">
              <span>🐱</span>
              <span className="absolute bottom-3 right-3 rounded-full bg-purple-600 px-3 py-1 text-xs font-black text-white shadow">
                ✨ Bring to life
              </span>
            </div>
            <span className="mt-4 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              GUEST INSTANT-PLAY • NO ACCOUNT NEEDED
            </span>
            <h2 className="mt-2 text-xl font-black text-slate-900">Playful Kitten</h2>
            <p className="mt-1 text-xs text-slate-500">
              Color 2 spots and tap ✨🎬 to turn your drawing into a 6-second keepsake video!
            </p>
            <Link
              to="/studio/demo-cute-cat"
              className="mt-4 flex h-14 w-full items-center justify-center rounded-2xl bg-amber-300 text-sm font-black text-slate-900 transition hover:bg-amber-400"
            >
              Color Now — No Signup →
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mt-16">
        <h2 className="text-center text-2xl font-black text-slate-900 md:text-3xl">
          Designed for Little Fingers &amp; Peace of Mind
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl bg-white p-6 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
              <Wand2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold">Never Spills Outside Lines</h3>
            <p className="mt-2 text-sm text-slate-600">
              Toddlers can swipe freely with their fingers—our smart clipping keeps every brushstroke neatly inside the black outlines.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold">PIN-Locked Kid Mode</h3>
            <p className="mt-2 text-sm text-slate-600">
              Hand over your iPad or phone worry-free. Kid Mode locks the screen to coloring—exiting requires your 4-digit Parent PIN.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
              <Printer className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold">Digital + Printable PDFs</h3>
            <p className="mt-2 text-sm text-slate-600">
              Color on the go in the browser, or download crisp high-resolution PDF coloring books for crayons at the kitchen table.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Books */}
      <section className="mt-16">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-black text-slate-900">Featured Coloring Books</h2>
          <Link to="/explore" className="text-sm font-extrabold text-purple-600 hover:underline">
            View All Books →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {COLORING_BOOKS.map((book) => (
            <div
              key={book.id}
              className="flex flex-col justify-between rounded-3xl bg-white p-5 shadow-xs transition hover:-translate-y-1 hover:shadow-md"
            >
              <div>
                <div
                  className={`flex h-40 items-center justify-center rounded-2xl bg-gradient-to-br ${book.coverBg} text-6xl`}
                >
                  {book.coverEmoji}
                </div>
                <span className="mt-3 inline-block rounded-full bg-purple-100 px-3 py-0.5 text-xs font-bold text-purple-700">
                  {book.category}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">{book.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{book.description}</p>
              </div>

              <Link
                to={`/studio/${book.pages[0].id}`}
                className="mt-4 block rounded-2xl bg-sky-100 py-3 text-center text-xs font-extrabold text-sky-900 transition hover:bg-sky-200"
              >
                Play Free Sample
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Pricing Preview */}
      <section className="mt-16 rounded-[2.5rem] bg-white p-8 text-center shadow-xs md:p-12">
        <h2 className="text-2xl font-black text-slate-900 md:text-3xl">
          Honest, Parent-Friendly Pricing
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Start with a 7-day free trial. Cancel or pause anytime in two clicks.
        </p>

        <div className="mx-auto mt-8 grid max-w-3xl gap-6 md:grid-cols-2">
          <div className="relative rounded-3xl border-2 border-purple-500 bg-purple-50/40 p-6 text-left">
            <span className="absolute -top-3 right-6 rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-slate-900">
              FOUNDING PARENT • SAVE 50%
            </span>
            <span className="text-xs font-extrabold uppercase text-purple-600">Yearly</span>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-black text-slate-900">$29.99</span>
              <span className="text-sm font-bold text-slate-500">/ year ($2.49/mo)</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-purple-600" /> Unlimited &ldquo;Bring it to life&rdquo; videos
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-purple-600" /> Full library + weekly Friday drops
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-purple-600" /> Printable PDFs + PIN-locked Kid Mode
              </li>
            </ul>
            <Link
              to="/pricing"
              className="mt-6 block rounded-2xl bg-purple-600 py-3.5 text-center text-sm font-extrabold text-white shadow hover:bg-purple-700"
            >
              Start 7-Day Free Trial
            </Link>
          </div>

          <div className="rounded-3xl border-2 border-slate-100 p-6 text-left">
            <span className="text-xs font-extrabold uppercase text-slate-400">Monthly</span>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-black text-slate-900">$4.99</span>
              <span className="text-sm font-bold text-slate-500">/ month</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Unlimited interactive books
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Printable high-res PDFs
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> PIN-locked Kid Mode
              </li>
            </ul>
            <Link
              to="/pricing"
              className="mt-6 block rounded-2xl bg-slate-100 py-3.5 text-center text-sm font-extrabold text-slate-800 hover:bg-slate-200"
            >
              Choose Monthly
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
