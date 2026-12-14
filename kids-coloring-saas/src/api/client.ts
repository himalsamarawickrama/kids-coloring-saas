const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'https://kids-coloring-saas.onrender.com').replace(/\/+$/, '') + '/api';

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export interface ApiAuthResponse {
  accessToken: string;
  userId: string;
  email: string;
  role: 'PARENT' | 'ADMIN';
  subscribed: boolean;
  subscriptionStatus?: 'NONE' | 'ACTIVE' | 'TRIALING' | 'CANCELED';
  plan?: 'MONTHLY' | 'YEARLY' | null;
}

export interface ApiUserProfile {
  userId: string;
  email: string;
  role: 'PARENT' | 'ADMIN';
  subscriptionStatus: 'NONE' | 'ACTIVE' | 'TRIALING' | 'CANCELED';
  plan: 'MONTHLY' | 'YEARLY' | null;
}

export interface ApiBookDto {
  id: string;
  title: string;
  category: string;
  ageRange: string;
  description: string;
  pages: Array<{
    id: string;
    title: string;
    sortOrder: number;
    isFreeSample: boolean;
  }>;
}

export interface PaddleCheckoutPayload {
  mode: 'paddle';
  environment: 'sandbox' | 'production';
  priceId: string;
  customerEmail: string;
  customData: { userId: string; plan: string };
  successUrl: string;
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      setAccessToken(null);
      return null;
    }
    const data: ApiAuthResponse = await res.json();
    setAccessToken(data.accessToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && retryOn401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(errText || `HTTP ${res.status}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const colorJoyApi = {
  // Auth
  register: (email: string, password: string) =>
    apiFetch<ApiAuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false),

  googleLogin: (credential: string) =>
    apiFetch<ApiAuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }, false),

  login: (email: string, password: string) =>
    apiFetch<ApiAuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false),

  refreshSession: () =>
    apiFetch<ApiAuthResponse>('/auth/refresh', { method: 'POST' }, false),

  getUserProfile: () =>
    apiFetch<ApiUserProfile>('/auth/me', { method: 'GET' }),

  logout: () =>
    apiFetch<void>('/auth/logout', { method: 'POST' }, false),

  // Catalog & Assets
  getPublishedBooks: () =>
    apiFetch<ApiBookDto[]>('/catalog/books', { method: 'GET' }),

  getPageSvgData: (pageId: string) =>
    apiFetch<unknown>(`/pages/${pageId}/data`, { method: 'GET' }),

  getPrintablePdfUrl: (bookId: string) =>
    apiFetch<{ url: string }>(`/books/${bookId}/printable-pdf`, { method: 'GET' }),

  // Cloud Artwork Sync
  saveArtworkSnapshot: (pageId: string, snapshotJson: string) =>
    apiFetch(`/projects/${pageId}`, {
      method: 'PUT',
      body: JSON.stringify({ snapshotJson }),
    }),

  // Billing (Paddle)
  createBillingPortal: () =>
    apiFetch<{ url: string }>('/billing/portal', {
      method: 'POST',
    }),

  createCheckout: (plan: 'MONTHLY' | 'YEARLY') =>
    apiFetch<PaddleCheckoutPayload>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),

  // Admin Content Pipeline
  adminListBooks: () =>
    apiFetch<ApiBookDto[]>('/admin/books', { method: 'GET' }),

  adminCreateBook: (payload: {
    title: string;
    category: string;
    ageRange: string;
    description: string;
  }) =>
    apiFetch<{ id: string; title: string }>('/admin/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminIngestSvgPage: (
    bookId: string,
    payload: { title: string; sortOrder: number; isFreeSample: boolean; rawSvg: string }
  ) =>
    apiFetch<{ id: string; title: string }>(`/admin/books/${bookId}/pages/ingest-svg`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminPublishBook: (bookId: string, published: boolean) =>
    apiFetch(`/admin/books/${bookId}/publish?published=${published}`, {
      method: 'PATCH',
    }),
};
