function locationSearch(): string {
  const search = (globalThis as { location?: { search?: string } }).location?.search;
  return typeof search === 'string' ? search : '';
}

function params(): URLSearchParams {
  return new URLSearchParams(locationSearch());
}

/** Isolated Design v2 demo. Never talks to live accounts. */
export function isIsolatedV2Demo(): boolean {
  const query = params();
  return query.get('prototype') === 'v2' || query.get('demo') === 'v2';
}

/** Previous localStorage Demo PWA. Kept for rollback and GitHub Pages fallback. */
export function isLegacyDemo(): boolean {
  return params().get('demo') === 'legacy';
}

/** Live v1 booking journey. Kept until the unified route is approved. */
export function isLegacyPassenger(): boolean {
  const query = params();
  return query.get('legacy') === '1' || query.get('v1') === '1';
}

export function isFlowPrototype(): boolean {
  return params().get('preview') === 'prototype';
}

export function passengerSupabaseConfigured(): boolean {
  return Boolean(
    process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}

export function passengerShareToken(): string | null {
  const token = params().get('share');
  return token && /^[0-9a-f]{32,64}$/.test(token) ? token : null;
}
