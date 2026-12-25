const KEY = 'drop.activity.ratings';

export function loadRatings(): Record<string, number> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export function saveRating(tripId: string, stars: number): Record<string, number> {
  const next = { ...loadRatings(), [tripId]: stars };
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode can throw. The screen keeps the in-memory rating.
  }
  return next;
}

export function ratingError(stars: number): string | null {
  if (stars < 1 || stars > 5) return 'Choose a star rating from 1 to 5.';
  return null;
}
