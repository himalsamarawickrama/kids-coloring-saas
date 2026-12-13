const GUEST_STATE_KEY = 'colorjoy_guest_v1';

export interface GuestState {
  lastAnimationDate: string | null;
  animationsUsedToday: number;
  completedPageIds: string[];
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_STATE_KEY);
    if (!raw) return { lastAnimationDate: todayKey(), animationsUsedToday: 0, completedPageIds: [] };
    const parsed: GuestState = JSON.parse(raw);
    if (parsed.lastAnimationDate !== todayKey()) {
      return { ...parsed, lastAnimationDate: todayKey(), animationsUsedToday: 0 };
    }
    return parsed;
  } catch {
    return { lastAnimationDate: todayKey(), animationsUsedToday: 0, completedPageIds: [] };
  }
}

export function canTriggerFreeAnimation(isPaidUser: boolean): boolean {
  if (isPaidUser) return true;
  return getGuestState().animationsUsedToday < 1;
}

export function recordAnimationUsed(pageId: string): GuestState {
  const current = getGuestState();
  const next: GuestState = {
    lastAnimationDate: todayKey(),
    animationsUsedToday: current.animationsUsedToday + 1,
    completedPageIds: Array.from(new Set([...current.completedPageIds, pageId])),
  };
  localStorage.setItem(GUEST_STATE_KEY, JSON.stringify(next));
  return next;
}
