function locationSearch(): string {
  const search = (globalThis as { location?: { search?: string } }).location?.search;
  return typeof search === 'string' ? search : '';
}

/** True only for the design preview. The default route never sets this. */
export function isDesignV2(): boolean {
  return new URLSearchParams(locationSearch()).get('prototype') === 'v2';
}
