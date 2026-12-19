import { describe, expect, it } from 'vitest';

import { ikejaTestPickup } from './matching';
import {
  FESTAC_INACTIVE_MESSAGE,
  canonicalPickup,
  configuredZones,
  festacServiceZone,
  filterCanonicalPlaces,
  ikejaServiceZone,
  pointInZone,
  primaryActiveZone,
  tripZoneProblem,
  zoneProblem,
} from './zones';

describe('service zones', () => {
  it('keeps Ikeja as the primary active zone and Festac inactive', () => {
    expect(primaryActiveZone().id).toBe(ikejaServiceZone.id);
    expect(ikejaServiceZone.active).toBe(true);
    expect(festacServiceZone.active).toBe(false);
    expect(configuredZones.filter((zone) => zone.active && zone.type === 'service')).toHaveLength(
      1,
    );
  });

  it('accepts Ikeja pickup and drop-off and rejects Festac while it is inactive', () => {
    expect(pointInZone(ikejaTestPickup, ikejaServiceZone)).toBe(true);
    expect(tripZoneProblem(canonicalPickup, { lat: 6.616, lng: 3.351 })).toBeNull();
    expect(zoneProblem({ lat: 6.465153, lng: 3.279827 }, 'pickup')).toBe(FESTAC_INACTIVE_MESSAGE);
    expect(tripZoneProblem(canonicalPickup, { lat: 6.55, lng: 3.4 })).toMatch(/outside/);
  });

  it('blocks the sample restricted block and lists Ikeja recents', () => {
    expect(zoneProblem({ lat: 6.595, lng: 3.365 }, 'drop-off')).toMatch(/restricted/);
    expect(filterCanonicalPlaces('').map((place) => place.id)).toEqual([
      'ikeja-mall',
      'computer-village',
    ]);
  });

  it('treats rectangle edges as inside the zone', () => {
    expect(pointInZone({ lat: 6.58, lng: 3.32 }, ikejaServiceZone)).toBe(true);
    expect(pointInZone({ lat: 6.63, lng: 3.38 }, ikejaServiceZone)).toBe(true);
    expect(pointInZone({ lat: 6.5799, lng: 3.32 }, ikejaServiceZone)).toBe(false);
  });
});
