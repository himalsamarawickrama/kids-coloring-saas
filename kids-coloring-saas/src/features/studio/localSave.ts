import { del, get, keys, set } from 'idb-keyval';
import type { StudioSnapshot } from './types';

const keyFor = (pageId: string) => `coloring-studio-v1:${pageId}`;

export async function loadLocalArtwork(pageId: string): Promise<StudioSnapshot | null> {
  try {
    return (await get<StudioSnapshot>(keyFor(pageId))) ?? null;
  } catch {
    return null;
  }
}

export async function saveLocalArtwork(pageId: string, snapshot: StudioSnapshot): Promise<void> {
  try {
    await set(keyFor(pageId), snapshot);
  } catch (err) {
    console.warn('IndexedDB save failed:', err);
  }
}

export async function deleteLocalArtwork(pageId: string): Promise<void> {
  try {
    await del(keyFor(pageId));
  } catch (error: unknown) {
    console.warn('IndexedDB artwork deletion failed:', error);
  }
}

export async function listLocalArtworks(): Promise<
  Array<{ pageId: string; snapshot: StudioSnapshot }>
> {
  const allKeys = await keys();
  const pageKeys = allKeys
    .filter((key): key is string => typeof key === 'string' && key.startsWith('coloring-studio-v1:'))
    .sort();

  const artworks = await Promise.all(
    pageKeys.map(async (key) => {
      const snapshot = await get<StudioSnapshot>(key);
      return snapshot
        ? { pageId: key.replace('coloring-studio-v1:', ''), snapshot }
        : null;
    }),
  );

  return artworks.filter(
    (artwork): artwork is { pageId: string; snapshot: StudioSnapshot } => Boolean(artwork),
  );
}
