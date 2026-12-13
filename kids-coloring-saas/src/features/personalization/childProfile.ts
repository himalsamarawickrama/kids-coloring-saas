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

export function getChildProfile(): ChildStoryProfile {
  try {
    const raw = localStorage.getItem(CHILD_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      nickname: (parsed.nickname || DEFAULT_PROFILE.nickname).trim().slice(0, 20),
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
    nickname: input.nickname.trim().slice(0, 20) || DEFAULT_PROFILE.nickname,
    favoriteColor: input.favoriteColor.trim().slice(0, 20) || DEFAULT_PROFILE.favoriteColor,
    favoriteAnimal: input.favoriteAnimal.trim().slice(0, 20) || DEFAULT_PROFILE.favoriteAnimal,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(CHILD_PROFILE_KEY, JSON.stringify(clean));
  return clean;
}

export function deleteAllChildData(): void {
  localStorage.removeItem(CHILD_PROFILE_KEY);
  localStorage.removeItem('colorjoy_guest_v1');
  // Purge any saved local artworks to honor COPPA one-click child data deletion
  Object.keys(localStorage)
    .filter((k) => k.startsWith('colorjoy_art_') || k.startsWith('colorjoy_'))
    .forEach((k) => localStorage.removeItem(k));
}

export function personalizeStoryText(template: string, profile = getChildProfile()): string {
  return template
    .replace(/\{name\}/gi, profile.nickname)
    .replace(/\{color\}/gi, profile.favoriteColor.toLowerCase())
    .replace(/\{Color\}/g, profile.favoriteColor)
    .replace(/\{pet\}/gi, profile.favoriteAnimal.toLowerCase())
    .replace(/\{Pet\}/g, profile.favoriteAnimal);
}
