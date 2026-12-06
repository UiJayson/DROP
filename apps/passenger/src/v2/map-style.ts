/**
 * Light greyscale OpenFreeMap style for the v2 prototype.
 * Tuned to the ZEOVA boards: white roads with grey casing on a warm land,
 * street names from zoom 15, muted POI dots, faint buildings.
 * Production rideMapStyle() is not modified.
 */
const SOURCE = 'openmaptiles';

type Layer = {
  id: string;
  type: string;
  source?: string;
  'source-layer'?: string;
  filter?: unknown;
  minzoom?: number;
  maxzoom?: number;
  layout?: Record<string, unknown>;
  paint?: Record<string, unknown>;
};

export type V2MapStyle = {
  version: 8;
  name: string;
  glyphs: string;
  sources: Record<string, { type: string; url?: string; attribution?: string }>;
  layers: Layer[];
};

const lineGeom = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const polygonGeom = ['match', ['geometry-type'], ['MultiPolygon', 'Polygon'], true, false];
const pointGeom = ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false];
const placeName = ['coalesce', ['get', 'name_en'], ['get', 'name']];

const LAND = '#F4EFE0';
const ROAD = '#FFFFFF';
const ROAD_CASING = '#C6C6C1';
const MINOR = '#FAFAF8';
const MINOR_CASING = '#E6E6E2';
const WATER = '#B9C8D8';
const PARK = '#E0E8D8';
const BUILDING = '#ECECEA';
const BUILDING_EDGE = 'rgba(200, 200, 194, 0.3)';
const LABEL = '#4F4F4A';
const LABEL_HALO = '#F2F2F0';

function width(stops: number[]): unknown {
  return ['interpolate', ['exponential', 1.35], ['zoom'], ...stops];
}

function roadFilter(classes: string[]): unknown {
  return ['all', lineGeom, ['match', ['get', 'class'], classes, true, false]];
}

function road(
  id: string,
  classes: string[],
  minzoom: number,
  casing: string | null,
  fill: string,
  casingStops: number[],
  fillStops: number[],
): Layer[] {
  const filter = roadFilter(classes);
  const layers: Layer[] = [];
  if (casing) {
    layers.push({
      id: `${id}-casing`,
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      minzoom,
      filter,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': casing, 'line-width': width(casingStops) },
    });
  }
  layers.push({
    id,
    type: 'line',
    source: SOURCE,
    'source-layer': 'transportation',
    minzoom,
    filter,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': fill, 'line-width': width(fillStops) },
  });
  return layers;
}

function roadLabel(id: string, classes: string[], minzoom: number, size: number): Layer {
  return {
    id,
    type: 'symbol',
    source: SOURCE,
    'source-layer': 'transportation_name',
    minzoom,
    filter: ['match', ['get', 'class'], classes, true, false],
    layout: {
      'text-field': placeName,
      'text-font': ['Noto Sans Regular'],
      'symbol-placement': 'line',
      'text-size': size,
      'text-max-angle': 30,
      'text-letter-spacing': 0.02,
      'symbol-spacing': 150,
      'text-padding': 0.6,
    },
    paint: {
      'text-color': LABEL,
      'text-halo-color': LABEL_HALO,
      'text-halo-width': 1.6,
    },
  };
}

export function v2MapStyle(): V2MapStyle {
  return {
    version: 8,
    name: 'DROP v2 light',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      [SOURCE]: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution: '© OpenFreeMap © OpenStreetMap',
      },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': LAND } },
      {
        id: 'landcover',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landcover',
        filter: ['match', ['get', 'class'], ['grass', 'wood', 'scrub'], true, false],
        paint: { 'fill-color': PARK, 'fill-opacity': 0.9 },
      },
      {
        id: 'residential',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landuse',
        filter: ['all', polygonGeom, ['==', ['get', 'class'], 'residential']],
        paint: { 'fill-color': '#F7F7F5', 'fill-opacity': 0.95 },
      },
      {
        id: 'commercial',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landuse',
        filter: [
          'all',
          polygonGeom,
          ['match', ['get', 'class'], ['commercial', 'industrial', 'retail'], true, false],
        ],
        paint: { 'fill-color': '#EFEFEA', 'fill-opacity': 0.7 },
      },
      {
        id: 'park',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'park',
        filter: polygonGeom,
        paint: { 'fill-color': PARK },
      },
      {
        id: 'water',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'water',
        filter: polygonGeom,
        paint: { 'fill-color': WATER },
      },
      {
        id: 'waterway',
        type: 'line',
        source: SOURCE,
        'source-layer': 'waterway',
        filter: lineGeom,
        paint: { 'line-color': WATER, 'line-width': 1.4 },
      },
      ...road('path', ['path', 'track'], 14, null, '#E4E4DF', [], [14, 0.6, 17, 1.4, 19, 2.6]),
      ...road(
        'service',
        ['service'],
        13,
        MINOR_CASING,
        MINOR,
        [13, 1.6, 15, 3.8, 17, 7.5, 19, 12],
        [13, 0.8, 15, 2.2, 17, 4.8, 19, 8],
      ),
      ...road(
        'minor',
        ['minor'],
        11,
        ROAD_CASING,
        ROAD,
        [11, 2, 13, 4.2, 15, 8.5, 17, 15, 19, 22],
        [11, 1.1, 13, 2.6, 15, 5.5, 17, 10, 19, 15],
      ),
      ...road(
        'tertiary',
        ['tertiary'],
        10,
        ROAD_CASING,
        ROAD,
        [10, 2.4, 12, 5.2, 14, 10, 16, 16, 18, 24],
        [10, 1.3, 12, 3.2, 14, 6.5, 16, 11, 18, 16],
      ),
      ...road(
        'secondary',
        ['secondary'],
        9,
        ROAD_CASING,
        ROAD,
        [9, 2.6, 11, 5.8, 13, 11, 15, 17, 18, 26],
        [9, 1.4, 11, 3.6, 13, 7.2, 15, 11.5, 18, 18],
      ),
      ...road(
        'primary',
        ['primary', 'trunk'],
        8,
        ROAD_CASING,
        ROAD,
        [8, 2, 11, 6, 13, 12, 15, 18, 18, 28],
        [8, 1.1, 11, 3.6, 13, 8, 15, 12.5, 18, 20],
      ),
      ...road(
        'motorway',
        ['motorway'],
        6,
        '#B8B8B2',
        '#F7F3EA',
        [6, 1.8, 10, 5.5, 14, 15, 17, 24],
        [6, 0.9, 10, 3, 14, 9, 17, 16],
      ),
      {
        id: 'building',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'building',
        minzoom: 13.5,
        paint: {
          'fill-color': BUILDING,
          'fill-opacity': 0.55,
          'fill-outline-color': BUILDING_EDGE,
        },
      },
      {
        id: 'poi-dot',
        type: 'circle',
        source: SOURCE,
        'source-layer': 'poi',
        minzoom: 12.5,
        filter: [
          'all',
          pointGeom,
          [
            'match',
            ['get', 'class'],
            [
              'shop',
              'grocery',
              'supermarket',
              'mall',
              'marketplace',
              'food',
              'restaurant',
              'cafe',
              'fast_food',
              'bank',
              'atm',
              'school',
              'college',
              'university',
              'bus',
              'bus_stop',
              'railway',
              'station',
              'park',
              'hospital',
              'pharmacy',
              'place_of_worship',
              'fuel',
              'lodging',
            ],
            true,
            false,
          ],
        ],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 2, 15, 3, 17, 4.2],
          'circle-color': [
            'match',
            ['get', 'class'],
            ['food', 'restaurant', 'cafe', 'fast_food'],
            '#D96C2C',
            ['shop', 'grocery', 'supermarket', 'mall', 'marketplace'],
            '#C79A2B',
            ['bank', 'atm'],
            '#4E9A51',
            ['school', 'college', 'university'],
            '#7B5EA7',
            ['bus', 'bus_stop', 'railway', 'station'],
            '#3B7DD8',
            ['hospital', 'pharmacy'],
            '#C24B4B',
            ['lodging'],
            '#7B5EA7',
            ['park'],
            '#4E9A51',
            '#A8A29A',
          ],
          'circle-stroke-width': 1.3,
          'circle-stroke-color': '#FFFFFF',
        },
      },
      {
        id: 'poi-label',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'poi',
        minzoom: 14,
        filter: [
          'all',
          pointGeom,
          ['has', 'name'],
          [
            'match',
            ['get', 'class'],
            [
              'shop',
              'grocery',
              'supermarket',
              'mall',
              'marketplace',
              'food',
              'restaurant',
              'cafe',
              'fast_food',
              'bank',
              'atm',
              'school',
              'college',
              'university',
              'bus',
              'bus_stop',
              'railway',
              'station',
              'park',
              'hospital',
              'pharmacy',
              'place_of_worship',
              'fuel',
              'lodging',
            ],
            true,
            false,
          ],
        ],
        layout: {
          'text-field': placeName,
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'text-offset': [0, 0.9],
          'text-anchor': 'top',
          'text-max-width': 8,
          'text-optional': true,
          'text-padding': 2,
        },
        paint: {
          'text-color': [
            'match',
            ['get', 'class'],
            ['food', 'restaurant', 'cafe', 'fast_food'],
            '#C25E22',
            ['shop', 'grocery', 'supermarket', 'mall', 'marketplace'],
            '#B08824',
            ['bank', 'atm'],
            '#418A45',
            ['school', 'college', 'university'],
            '#6E5399',
            ['bus', 'bus_stop', 'railway', 'station'],
            '#3370C4',
            ['hospital', 'pharmacy'],
            '#B03E3E',
            ['lodging'],
            '#6E5399',
            ['park'],
            '#418A45',
            '#6E6860',
          ],
          'text-halo-color': LABEL_HALO,
          'text-halo-width': 1.3,
        },
      },
      roadLabel('label-motorway', ['motorway', 'trunk'], 11, 10.5),
      roadLabel('label-primary', ['primary'], 12, 10.5),
      roadLabel('label-secondary', ['secondary'], 13, 10),
      roadLabel('label-tertiary', ['tertiary'], 13.5, 9.5),
      roadLabel('label-minor', ['minor'], 14.5, 9),
      roadLabel('label-service', ['service'], 15, 8.5),
      {
        id: 'label-suburb',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'place',
        minzoom: 12,
        maxzoom: 17.5,
        filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter'], true, false],
        layout: {
          'text-field': placeName,
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.06,
        },
        paint: {
          'text-color': '#6A6660',
          'text-halo-color': LABEL_HALO,
          'text-halo-width': 1.4,
        },
      },
      {
        id: 'label-city',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'place',
        minzoom: 6,
        maxzoom: 13,
        filter: ['match', ['get', 'class'], ['city', 'town'], true, false],
        layout: {
          'text-field': placeName,
          'text-font': ['Noto Sans Regular'],
          'text-size': 14,
        },
        paint: {
          'text-color': '#4E4A44',
          'text-halo-color': LABEL_HALO,
          'text-halo-width': 1.5,
        },
      },
    ],
  };
}
