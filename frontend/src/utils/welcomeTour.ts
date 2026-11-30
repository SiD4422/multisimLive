export const OPEN_WELCOME_TOUR_EVENT = 'open-welcome-tour';

export function openWelcomeTour(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_WELCOME_TOUR_EVENT));
  }
}

export function shouldShowTourOnMount(search?: string): boolean {
  const query =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : null;
  if (query === null) return false;
  const params = new URLSearchParams(query);
  const isEmbed = params.get('embed') === 'true';
  const noTour = params.get('notour') === '1';
  const forceTour = params.get('tour') === '1';
  return forceTour && !isEmbed && !noTour;
}
