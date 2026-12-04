/**
 * Light greyscale OpenFreeMap style for the v2 prototype.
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

function width(stops: number[]): unknown {
  return ['interpolate', ['exponential', 1.25], ['zoom'], ...stops];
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
    },
    paint: {
      'text-color': '#6F6A63',
      'text-halo-color': '#F7F4EE',
      'text-halo-width': 1.3,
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
      { id: 'land', type: 'background', paint: { 'background-color': '#EFEDE8' } },
      {
        id: 'landcover',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landcover',
        filter: ['match', ['get', 'class'], ['grass', 'wood', 'scrub'], true, false],
        paint: { 'fill-color': '#E4E9DE', 'fill-opacity': 0.85 },
      },
      {
        id: 'residential',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landuse',
        filter: ['all', polygonGeom, ['==', ['get', 'class'], 'residential']],
        paint: { 'fill-color': '#F7F5F1', 'fill-opacity': 0.9 },
      },
      {
        id: 'park',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'park',
        filter: polygonGeom,
        paint: { 'fill-color': '#E3EADF' },
      },
      {
        id: 'water',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'water',
        filter: polygonGeom,
        paint: { 'fill-color': '#D5DEE8' },
      },
      {
        id: 'waterway',
        type: 'line',
        source: SOURCE,
        'source-layer': 'waterway',
        filter: lineGeom,
        paint: { 'line-color': '#D5DEE8', 'line-width': 1.2 },
      },
      ...road(
        'service',
        ['service', 'path', 'track'],
        15,
        null,
        '#E3DFD6',
        [],
        [15, 0.4, 17, 1.2, 19, 3],
      ),
      ...road(
        'minor',
        ['minor'],
        13,
        '#FBFBF8',
        '#E7E3DB',
        [13, 1.2, 16, 4, 18, 8],
        [13, 0.6, 16, 2.2, 18, 5],
      ),
      ...road(
        'tertiary',
        ['tertiary'],
        12,
        '#FFFFFF',
        '#F4F1EB',
        [12, 1.6, 15, 6, 18, 14],
        [12, 0.8, 15, 3.4, 18, 9],
      ),
      ...road(
        'secondary',
        ['secondary'],
        11,
        '#FFFFFF',
        '#FBFBF8',
        [11, 2, 14, 7, 17, 16],
        [11, 1, 14, 4, 17, 10],
      ),
      ...road(
        'primary',
        ['primary', 'trunk'],
        8,
        '#FFFFFF',
        '#FFFFFF',
        [8, 1.4, 12, 5, 15, 12, 18, 22],
        [8, 0.7, 12, 2.6, 15, 7, 18, 14],
      ),
      ...road(
        'motorway',
        ['motorway'],
        6,
        '#FFFFFF',
        '#E4DDD2',
        [6, 1.2, 11, 4, 15, 12, 18, 20],
        [6, 0.6, 11, 2.2, 15, 7, 18, 12],
      ),
      {
        id: 'building',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'building',
        minzoom: 15,
        paint: { 'fill-color': '#F4F1EB', 'fill-outline-color': '#DDD8CF' },
      },
      {
        id: 'housenumber',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'housenumber',
        minzoom: 17,
        layout: {
          'text-field': ['get', 'housenumber'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 9,
        },
        paint: { 'text-color': '#A39E94', 'text-halo-color': '#F7F4EE', 'text-halo-width': 1 },
      },
      {
        id: 'poi-dot',
        type: 'circle',
        source: SOURCE,
        'source-layer': 'poi',
        minzoom: 15,
        filter: ['all', pointGeom, ['<=', ['coalesce', ['get', 'rank'], 1], 25]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 15, 1.6, 18, 3],
          'circle-color': [
            'match',
            ['get', 'class'],
            'food',
            '#C4896A',
            'shop',
            '#8E88A8',
            '#B7B0A4',
          ],
          'circle-stroke-width': 1,
          'circle-stroke-color': '#F7F4EE',
        },
      },
      {
        id: 'poi-label',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'poi',
        minzoom: 16,
        filter: ['all', pointGeom, ['has', 'name']],
        layout: {
          'text-field': placeName,
          'text-font': ['Noto Sans Regular'],
          'text-size': 10,
          'text-offset': [0, 0.85],
          'text-anchor': 'top',
          'text-max-width': 7,
          'text-optional': true,
        },
        paint: {
          'text-color': '#8A8175',
          'text-halo-color': '#F7F4EE',
          'text-halo-width': 1.15,
        },
      },
      roadLabel('label-motorway', ['motorway', 'trunk', 'primary'], 13, 11),
      roadLabel('label-secondary', ['secondary'], 14, 11),
      roadLabel('label-tertiary', ['tertiary'], 15, 10),
      roadLabel('label-minor', ['minor'], 16, 10),
      {
        id: 'label-suburb',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'place',
        minzoom: 12,
        maxzoom: 16,
        filter: ['==', ['get', 'class'], 'suburb'],
        layout: {
          'text-field': placeName,
          'text-font': ['Noto Sans Regular'],
          'text-size': 13,
        },
        paint: {
          'text-color': '#5E5A54',
          'text-halo-color': '#F7F4EE',
          'text-halo-width': 1.3,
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
          'text-halo-color': '#F7F4EE',
          'text-halo-width': 1.4,
        },
      },
    ],
  };
}
