function locationSearch(): string {
  const search = (globalThis as { location?: { search?: string } }).location?.search;
  return typeof search === 'string' ? search : '';
}

/** True for the isolated Design v2 demo query flags. */
export function isDesignV2(): boolean {
  const query = new URLSearchParams(locationSearch());
  return query.get('prototype') === 'v2' || query.get('demo') === 'v2';
}
