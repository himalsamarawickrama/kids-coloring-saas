import type { StudioSnapshot } from '../studio/types';

export interface FridgeSharePayload {
  version: 1;
  shareId: string;
  pageId: string;
  title: string;
  nickname: string;
  snapshot: StudioSnapshot;
  heartCount?: number;
  sticker?: string | null;
}

export interface FridgeReaction {
  shareId: string;
  heartCount: number;
  sticker: string | null;
  updatedAt: string;
}

const SHARES_KEY = 'colorjoy_fridge_shares_v1';
const REACTIONS_KEY = 'colorjoy_fridge_reactions_v1';
const SHARE_IDS_KEY = 'colorjoy_fridge_share_ids_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function createShareId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `fridge-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateShareId(pageId: string): string {
  const ids = readJson<Record<string, string>>(SHARE_IDS_KEY, {});
  if (ids[pageId]) return ids[pageId];
  const shareId = createShareId();
  ids[pageId] = shareId;
  localStorage.setItem(SHARE_IDS_KEY, JSON.stringify(ids));
  return shareId;
}

export function encodeFridgePayload(payload: FridgeSharePayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeFridgePayload(encoded: string): FridgeSharePayload | null {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as FridgeSharePayload;
    if (parsed.version !== 1 || !parsed.pageId || !parsed.snapshot) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSharePayload(payload: FridgeSharePayload): void {
  const shares = readJson<Record<string, FridgeSharePayload>>(SHARES_KEY, {});
  shares[payload.shareId] = payload;
  localStorage.setItem(SHARES_KEY, JSON.stringify(shares));
}

export function loadSharePayload(shareId: string): FridgeSharePayload | null {
  const shares = readJson<Record<string, FridgeSharePayload>>(SHARES_KEY, {});
  return shares[shareId] || null;
}

export function saveFridgeReaction(reaction: FridgeReaction): void {
  const reactions = readJson<Record<string, FridgeReaction>>(REACTIONS_KEY, {});
  reactions[reaction.shareId] = reaction;
  localStorage.setItem(REACTIONS_KEY, JSON.stringify(reactions));
}

export function loadFridgeReaction(shareId: string): FridgeReaction | null {
  const reactions = readJson<Record<string, FridgeReaction>>(REACTIONS_KEY, {});
  return reactions[shareId] || null;
}

export function loadAllFridgeReactions(): Record<string, FridgeReaction> {
  return readJson<Record<string, FridgeReaction>>(REACTIONS_KEY, {});
}
