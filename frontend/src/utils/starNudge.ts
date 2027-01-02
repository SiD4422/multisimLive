export const STAR_NUDGE_STORAGE_KEY = 'nodesim-star-nudge-dismissed-v1';

export function isStarNudgeDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(STAR_NUDGE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function persistStarNudgeDismissal(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STAR_NUDGE_STORAGE_KEY, '1');
  } catch {
    // Ignore private-mode / sandboxed storage errors
  }
}
