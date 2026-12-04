import { get, set } from 'idb-keyval';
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
