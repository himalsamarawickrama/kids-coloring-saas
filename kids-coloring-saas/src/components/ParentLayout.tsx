import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  BookOpenCheck,
  Compass,
  CreditCard,
  Menu,
  Palette,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAppStore } from '../context/AppContext';
import { StorybookModal } from '../features/stories/StorybookModal';

export const ParentLayout: React.FC = () => {
  const { user, books } = useAppStore();
  const navigate = useNavigate();
  const [isStorybookOpen, setIsStorybookOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const samplePageId = books[0]?.pages[0]?.id || 'page-dino-1';
  const isProUser =
    user?.subscriptionStatus === 'ACTIVE' ||
    user?.subscriptionStatus === 'TRIALING' ||
    user?.role === 'ADMIN';

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
      isActive
        ? 'bg-purple-600 text-white shadow-xs'
        : 'text-slate-600 hover:bg-purple-50 hover:text-purple-700'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-purple-50/60 via-white to-sky-50/40 text-slate-800">
      <header className="sticky top-0 z-30 border-b border-purple-100/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-sm">
              <Palette className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-slate-900">ColorJoy</span>
              <span className="hidden sm:inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                Ages 3–8
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/explore" className={navClass}>
              <Compass className="h-3.5 w-3.5" />
              <span>Explore</span>
            </NavLink>
            <NavLink to="/library" className={navClass}>
              <BookOpen className="h-3.5 w-3.5" />
              <span>My Library</span>
            </NavLink>
            <NavLink to="/pricing" className={navClass}>
              <CreditCard className="h-3.5 w-3.5" />
              <span>Pricing</span>
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass}>
                <Shield className="h-3.5 w-3.5" />
                <span>Admin</span>
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsStorybookOpen(true)}
              className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95 active:scale-95 cursor-pointer lg:flex"
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              <span>Storybooks</span>
            </button>

            <Link
              to={`/studio/${samplePageId}?kid=1`}
              className="hidden items-center gap-1.5 rounded-full bg-amber-300 px-4 py-2 text-xs font-black text-slate-900 shadow-xs transition hover:bg-amber-400 lg:flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Try Free Sample</span>
            </Link>

            <Link
              to="/account"
              className="hidden items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-extrabold text-purple-700 transition hover:bg-purple-100 lg:flex"
            >
              <User className="h-3.5 w-3.5" />
              <span>{user ? user.email.split('@')[0] : 'Parent Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-purple-700 hover:bg-purple-200 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="border-t border-purple-100 bg-white px-4 py-3 shadow-lg lg:hidden"
          >
            <div className="mx-auto grid max-w-6xl gap-2">
              <NavLink
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-extrabold ${
                    isActive ? 'bg-purple-600 text-white' : 'bg-purple-50 text-slate-800'
                  }`
                }
              >
                <Compass className="h-5 w-5" />
                Explore
              </NavLink>
              <NavLink
                to="/library"
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-extrabold ${
                    isActive ? 'bg-purple-600 text-white' : 'bg-purple-50 text-slate-800'
                  }`
                }
              >
                <BookOpen className="h-5 w-5" />
                Library
              </NavLink>
              <NavLink
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-extrabold ${
                    isActive ? 'bg-purple-600 text-white' : 'bg-purple-50 text-slate-800'
                  }`
                }
              >
                <CreditCard className="h-5 w-5" />
                Pricing
              </NavLink>
              <NavLink
                to="/account"
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-extrabold ${
                    isActive ? 'bg-purple-600 text-white' : 'bg-purple-50 text-slate-800'
                  }`
                }
              >
                <User className="h-5 w-5" />
                {user ? user.email.split('@')[0] : 'Parent Sign In'}
              </NavLink>
              {user?.role === 'ADMIN' && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-extrabold ${
                      isActive ? 'bg-purple-600 text-white' : 'bg-purple-50 text-slate-800'
                    }`
                  }
                >
                  <Shield className="h-5 w-5" />
                  Admin
                </NavLink>
              )}
              <Link
                to={`/studio/${samplePageId}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-xl bg-amber-100 px-4 text-sm font-extrabold text-slate-900"
              >
                <Sparkles className="h-5 w-5" />
                Try Free Sample
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsStorybookOpen(true);
                }}
                className="flex min-h-12 items-center gap-3 rounded-xl bg-purple-50 px-4 text-left text-sm font-extrabold text-slate-800"
              >
                <BookOpenCheck className="h-5 w-5" />
                Storybooks
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-slate-200/80 bg-white/80 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row">
          <div className="font-bold text-slate-700">
            © 2026 Color Joy Studio • Safe, Ad-Free Coloring for Kids
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-5 font-bold">
            <button
              type="button"
              onClick={() => setIsStorybookOpen(true)}
              className="hover:text-purple-600 cursor-pointer"
            >
              Storybooks
            </button>
            <Link to="/pricing" className="hover:text-purple-600">Pricing</Link>
            <Link to="/terms" className="hover:text-purple-600">Terms of Service</Link>
            <Link to="/privacy" className="hover:text-purple-600">Privacy Policy</Link>
            <Link to="/refund-policy" className="hover:text-purple-600">Refund Policy</Link>
          </nav>
        </div>
      </footer>

      <StorybookModal
        isOpen={isStorybookOpen}
        isProUser={isProUser}
        onClose={() => setIsStorybookOpen(false)}
        onColorScene={(pageSlug) => {
          const targetId = pageSlug === 'demo-cute-cat' ? samplePageId : pageSlug;
          navigate(`/studio/${targetId}?kid=1`);
        }}
        onRequestUpgrade={() => {
          setIsStorybookOpen(false);
          navigate('/pricing');
        }}
      />
    </div>
  );
};