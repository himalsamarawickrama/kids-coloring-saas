import { del, keys } from 'idb-keyval';

export interface ChildStoryProfile {
  nickname: string;
  favoriteColor: string;
  favoriteAnimal: string;
  updatedAt: string;
}

const CHILD_PROFILE_KEY = 'colorjoy_child_profile_v1';

const DEFAULT_PROFILE: ChildStoryProfile = {
  nickname: 'Little Artist',
  favoriteColor: 'Rainbow',
  favoriteAnimal: 'Puppy',
  updatedAt: new Date().toISOString(),
};

function sanitizeNickname(nickname: string): string {
  return nickname.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || DEFAULT_PROFILE.nickname;
}

export function getChildProfile(): ChildStoryProfile {
  try {
    const raw = localStorage.getItem(CHILD_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      nickname: sanitizeNickname(parsed.nickname || DEFAULT_PROFILE.nickname),
      favoriteColor: (parsed.favoriteColor || DEFAULT_PROFILE.favoriteColor).trim().slice(0, 20),
      favoriteAnimal: (parsed.favoriteAnimal || DEFAULT_PROFILE.favoriteAnimal).trim().slice(0, 20),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveChildProfile(input: {
  nickname: string;
  favoriteColor: string;
  favoriteAnimal: string;
}): ChildStoryProfile {
  const clean: ChildStoryProfile = {
    nickname: sanitizeNickname(input.nickname),
    favoriteColor: input.favoriteColor.trim().slice(0, 20) || DEFAULT_PROFILE.favoriteColor,
    favoriteAnimal: input.favoriteAnimal.trim().slice(0, 20) || DEFAULT_PROFILE.favoriteAnimal,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(CHILD_PROFILE_KEY, JSON.stringify(clean));
  return clean;
}

export async function deleteAllChildData(): Promise<void> {
  const failures: string[] = [];
  try {
    localStorage.removeItem(CHILD_PROFILE_KEY);
    localStorage.removeItem('colorjoy_guest_v1');
    Object.keys(localStorage)
      .filter((k) => k.startsWith('colorjoy_art_') || k.startsWith('colorjoy_'))
      .forEach((k) => localStorage.removeItem(k));
  } catch (error: unknown) {
    failures.push(error instanceof Error ? error.message : String(error));
  }

  try {
    const artworkKeys = (await keys()).filter(
      (key): key is string => typeof key === 'string' && key.startsWith('coloring-studio-v1:'),
    );
    await Promise.all(artworkKeys.map((key) => del(key)));
  } catch (error: unknown) {
    failures.push(error instanceof Error ? error.message : String(error));
  }

  if (failures.length > 0) {
    throw new Error(`Unable to completely delete child data: ${failures.join('; ')}`);
  }
}

export function personalizeStoryText(template: string, profile = getChildProfile()): string {
  return template
    .replace(/\{name\}/gi, profile.nickname)
    .replace(/\{color\}/gi, profile.favoriteColor.toLowerCase())
    .replace(/\{Color\}/g, profile.favoriteColor)
    .replace(/\{pet\}/gi, profile.favoriteAnimal.toLowerCase())
    .replace(/\{Pet\}/g, profile.favoriteAnimal);
}
