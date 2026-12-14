import React, { createContext, useContext, useEffect, useState } from 'react';
import { colorJoyApi, setAccessToken } from '../api/client';
import { COLORING_BOOKS, type BookCategory, type ColoringBook } from '../data/mockCatalog';
import { DEMO_CAT_PAGE } from '../features/studio/cat';
import type { ColoringPageData } from '../features/studio/types';

export interface ParentUser {
  id: string;
  email: string;
  name: string;
  role: 'PARENT' | 'ADMIN';
  subscriptionStatus: 'NONE' | 'ACTIVE' | 'TRIALING';
  plan: 'MONTHLY' | 'YEARLY' | null;
}

interface AppContextValue {
  user: ParentUser | null;
  books: ColoringBook[];
  backendConnected: boolean;
  favorites: string[];
  recentPageIds: string[];
  loginParent: (email: string, password: string, isRegister?: boolean) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  loginDemoParent: (email: string, subscribed?: boolean) => void;
  logout: () => Promise<void>;
  subscribePlan: (plan: 'MONTHLY' | 'YEARLY') => Promise<void>;
  cancelSubscription: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  toggleFavorite: (bookId: string) => void;
  recordRecentPage: (pageId: string) => void;
  canAccessPage: (pageId: string) => boolean;
  findPageById: (pageId: string) => { page: ColoringPageData; bookId: string; isFreeSample: boolean } | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<ParentUser | null>(null);
  const [books, setBooks] = useState<ColoringBook[]>(COLORING_BOOKS);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  const [favorites, setFavorites] = useState<string[]>(() => {
    const raw = localStorage.getItem('colorjoy_favorites');
    return raw ? JSON.parse(raw) : ['book-baby-pets'];
  });

  const [recentPageIds, setRecentPageIds] = useState<string[]>(() => {
    const raw = localStorage.getItem('colorjoy_recent_pages');
    return raw ? JSON.parse(raw) : ['demo-cute-cat'];
  });

  const refreshCatalog = async () => {
    try {
      const apiBooks = await colorJoyApi.getPublishedBooks();
      setBackendConnected(true);
      if (apiBooks.length > 0) {
        const merged: ColoringBook[] = apiBooks.map((ab) => {
          const localMatch = COLORING_BOOKS.find((b) => b.id === ab.id);
          return {
            id: ab.id,
            title: ab.title,
            category: (ab.category as BookCategory) || 'Baby Animals',
            ageRange: ab.ageRange,
            description: ab.description,
            coverBg: localMatch?.coverBg || 'from-purple-200 via-pink-100 to-amber-100',
            coverEmoji: localMatch?.coverEmoji || '🎨',
            pages: ab.pages.map((p) => {
              const localPage = localMatch?.pages.find((lp) => lp.id === p.id);
              return {
                id: p.id,
                title: p.title,
                isFreeSample: p.isFreeSample,
                data: localPage?.data || { ...DEMO_CAT_PAGE, id: p.id, title: p.title },
              };
            }),
          };
        });
        setBooks(merged);
      }
    } catch {
      setBackendConnected(false);
    }
  };

  // Restore session via HttpOnly refresh cookie + load catalog on startup
  useEffect(() => {
    refreshCatalog();
    colorJoyApi
      .refreshSession()
      .then((res) => {
        setAccessToken(res.accessToken);
        setUser({
          id: res.userId,
          email: res.email,
          name: res.email.split('@')[0],
          role: res.role,
          subscriptionStatus: res.subscribed ? 'ACTIVE' : 'NONE',
          plan: res.subscribed ? 'YEARLY' : null,
        });
      })
      .catch(() => {
        // Not logged in yet
      });
  }, []);

  const loginParent = async (email: string, password: string, isRegister = false) => {
    const res = isRegister
      ? await colorJoyApi.register(email, password)
      : await colorJoyApi.login(email, password);

    setAccessToken(res.accessToken);
    setUser({
      id: res.userId,
      email: res.email,
      name: res.email.split('@')[0],
      role: res.role,
      subscriptionStatus: res.subscribed ? 'ACTIVE' : 'NONE',
      plan: res.subscribed ? 'YEARLY' : null,
    });
  };

  const loginWithGoogle = async (credential: string) => {
    const res = await colorJoyApi.googleLogin(credential);
    setAccessToken(res.accessToken);
    setUser({
      id: res.userId,
      email: res.email,
      name: res.email.split('@')[0],
      role: res.role,
      subscriptionStatus: res.subscribed ? 'ACTIVE' : 'NONE',
      plan: res.subscribed ? 'YEARLY' : null,
    });
  };

  const loginDemoParent = (email: string, subscribed = false) => {
    setUser({
      id: 'demo-parent-1',
      email,
      name: email.split('@')[0] || 'Parent',
      role: email.includes('admin') ? 'ADMIN' : 'PARENT',
      subscriptionStatus: subscribed ? 'ACTIVE' : 'NONE',
      plan: subscribed ? 'YEARLY' : null,
    });
  };

  const logout = async () => {
    try {
      await colorJoyApi.logout();
    } catch {
      // Ignore if offline
    }
    setAccessToken(null);
    setUser(null);
  };

  const subscribePlan = async (plan: 'MONTHLY' | 'YEARLY') => {
    if (backendConnected && user) {
      await colorJoyApi.simulateSubscription(plan, true);
    }
    setUser((prev) =>
      prev
        ? { ...prev, subscriptionStatus: 'ACTIVE', plan }
        : {
            id: 'demo-parent-1',
            email: 'parent@example.com',
            name: 'Parent',
            role: 'PARENT',
            subscriptionStatus: 'ACTIVE',
            plan,
          }
    );
  };

  const cancelSubscription = async () => {
    if (backendConnected && user) {
      await colorJoyApi.simulateSubscription('MONTHLY', false);
    }
    setUser((prev) => (prev ? { ...prev, subscriptionStatus: 'NONE', plan: null } : null));
  };

  const toggleFavorite = (bookId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId];
      localStorage.setItem('colorjoy_favorites', JSON.stringify(next));
      return next;
    });
  };

  const recordRecentPage = (pageId: string) => {
    setRecentPageIds((prev) => {
      const next = [pageId, ...prev.filter((id) => id !== pageId)].slice(0, 8);
      localStorage.setItem('colorjoy_recent_pages', JSON.stringify(next));
      return next;
    });
  };

  const findPageById = (pageId: string) => {
    for (const book of books) {
      const found = book.pages.find((p) => p.id === pageId);
      if (found) {
        return { page: found.data, bookId: book.id, isFreeSample: found.isFreeSample };
      }
    }
    return null;
  };

  const canAccessPage = (pageId: string) => {
    const info = findPageById(pageId);
    if (!info) return false;
    if (info.isFreeSample) return true;
    return user?.subscriptionStatus === 'ACTIVE' || user?.subscriptionStatus === 'TRIALING';
  };

  return (
    <AppContext.Provider
      value={{
        user,
        books,
        backendConnected,
        favorites,
        recentPageIds,
        loginParent,
        loginWithGoogle,
        loginDemoParent,
        logout,
        subscribePlan,
        cancelSubscription,
        refreshCatalog,
        toggleFavorite,
        recordRecentPage,
        canAccessPage,
        findPageById,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}