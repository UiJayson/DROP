import { canonicalPlaceById, type Place } from '@drop/shared';

const extra = new Map<string, Place>();

/** Session-only Places results. Names are not persisted. */
export function rememberPlace(place: Place): void {
  extra.set(place.id, place);
}

export function catalogPlaceById(id: string): Place | undefined {
  return extra.get(id) ?? canonicalPlaceById(id);
}

export function rememberedPlaces(): readonly Place[] {
  return [...extra.values()];
}

export function isGooglePlaceId(id: string): boolean {
  return id.startsWith('g:');
}
