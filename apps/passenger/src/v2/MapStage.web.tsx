import { AttributionControl, Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { V2MapHandle, V2MapProps } from './MapStage.types';
import { kekeMarkerSvg } from './chrome';
import { v2MapStyle } from './map-style';
import { drivingRoute, straightLine, type LngLat } from './route';

let workerReady = false;

type KekeSpot = { id: string; dLat: number; dLng: number; rot: number };

/**
 * Home: fleet scattered across the strip above the sheet, ZEOVA-style —
 * spread ~150–350m out in mixed directions so they read as separate kekes
 * on nearby streets, not one bunched cluster.
 * Finding: scattered 160–240m out so they never sit on the radar/origin.
 */
const homeKekes: KekeSpot[] = [
  { id: 'keke-a', dLat: 0.0009, dLng: -0.0014, rot: 18 },
  { id: 'keke-b', dLat: 0.001, dLng: 0.0011, rot: 140 },
  { id: 'keke-c', dLat: 0.0002, dLng: -0.0019, rot: -30 },
  { id: 'keke-d', dLat: 0.001, dLng: -0.0002, rot: 75 },
  { id: 'keke-e', dLat: 0.0005, dLng: 0.0011, rot: -110 },
  { id: 'keke-f', dLat: -0.0006, dLng: -0.0009, rot: 200 },
  { id: 'keke-g', dLat: -0.0004, dLng: 0.0008, rot: 45 },
  { id: 'keke-h', dLat: 0.0007, dLng: -0.0022, rot: -160 },
];

/** ~160–240m offsets so icons sit outside the radar wash and apart from each other. */
const findingKekes: KekeSpot[] = [
  { id: 'keke-a', dLat: 0.00195, dLng: -0.00175, rot: 18 },
  { id: 'keke-b', dLat: 0.00225, dLng: 0.00085, rot: 140 },
  { id: 'keke-c', dLat: 0.00115, dLng: -0.00225, rot: -30 },
  { id: 'keke-d', dLat: 0.00165, dLng: 0.00215, rot: 75 },
  { id: 'keke-e', dLat: -0.00105, dLng: 0.00205, rot: -110 },
  { id: 'keke-f', dLat: 0.00055, dLng: 0.00235, rot: 200 },
  { id: 'keke-g', dLat: -0.00095, dLng: -0.00195, rot: 45 },
  { id: 'keke-h', dLat: 0.00215, dLng: -0.00055, rot: -160 },
];

const allKekeIds = homeKekes.map((keke) => keke.id);

let radarCssReady = false;

function ensureRadarCss() {
  if (radarCssReady || typeof document === 'undefined') {
    return;
  }
  const style = document.createElement('style');
  style.textContent = `@keyframes v2RadarPulse {
    0% { transform: scale(0.55); opacity: 0.55; }
    55% { transform: scale(1.35); opacity: 0.14; }
    100% { transform: scale(1.55); opacity: 0; }
  }`;
  document.head.appendChild(style);
  radarCssReady = true;
}

function fillHost(node: HTMLElement) {
  node.style.position = 'absolute';
  node.style.inset = '0';
  node.style.width = '100%';
  node.style.height = '100%';
}

function ensureWorker() {
  if (workerReady || typeof document === 'undefined') {
    return;
  }
  setWorkerUrl(new URL('maplibre-gl-worker.js', document.baseURI).href);
  workerReady = true;
}

function element(html: string, label: string): HTMLDivElement {
  const root = document.createElement('div');
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', label);
  // Shrink-wrap so MapLibre's anchor matches the visible glyph (block roots
  // otherwise expand and the route looks offset from the marker).
  root.style.display = 'block';
  root.style.width = 'fit-content';
  root.style.height = 'fit-content';
  root.style.lineHeight = '0';
  root.style.pointerEvents = 'none';
  root.innerHTML = html;
  return root;
}

/** Ink origin disc with a white centre dot and a restrained blue halo. */
function originNode(): HTMLDivElement {
  const root = element(
    `<div style="width:28px;height:28px;border-radius:50%;background:rgba(92,103,112,.22);display:flex;align-items:center;justify-content:center">
      <div style="width:17px;height:17px;border-radius:50%;background:#212529;box-shadow:0 2px 8px rgba(33,37,41,.35);display:flex;align-items:center;justify-content:center">
        <div style="width:6px;height:6px;border-radius:50%;background:#fff"></div>
      </div>
    </div>`,
    'Pickup',
  );
  root.style.width = '28px';
  root.style.height = '28px';
  return root;
}

function destNode(label: string | null): HTMLDivElement {
  const chip = label
    ? `<div style="margin-bottom:7px;background:#fff;color:#111;font:600 11px/1.2 'BricolageGrotesque_600SemiBold','Bricolage Grotesque',sans-serif;padding:6px 11px;border-radius:14px;white-space:nowrap;box-shadow:0 4px 14px rgba(17,17,17,.16);border:1px solid rgba(17,17,17,.06);max-width:168px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(label)} ›</div>`
    : '';
  return element(
    `<div style="display:flex;flex-direction:column;align-items:center;width:max-content">${chip}<div style="width:18px;height:18px;border-radius:5px;background:#111;box-shadow:0 2px 8px rgba(17,17,17,.35);display:flex;align-items:center;justify-content:center"><div style="width:7px;height:7px;border-radius:2px;background:#fff"></div></div></div>`,
    label ? `Destination ${label}` : 'Destination',
  );
}

/** White disc, dark core, soft halo — ZEOVA pickup puck. */
function puckNode(): HTMLDivElement {
  const root = element(
    `<div style="width:22px;height:22px;border-radius:11px;background:#fff;border:2px solid #fff;box-shadow:0 0 0 10px rgba(80,122,196,.18), 0 2px 6px rgba(17,17,17,.16);display:flex;align-items:center;justify-content:center;box-sizing:border-box">
      <div style="width:8px;height:8px;border-radius:4px;background:#111"></div>
    </div>`,
    'You are here',
  );
  root.style.width = '22px';
  root.style.height = '22px';
  return root;
}

function kekeNode(rot: number): HTMLDivElement {
  const root = element(kekeMarkerSvg(), 'Demo keke nearby');
  root.style.transform = `rotate(${rot}deg)`;
  root.style.width = '26px';
  root.style.height = '34px';
  root.style.opacity = '1';
  root.style.filter = 'drop-shadow(0 1px 2px rgba(17,17,17,.28))';
  const svg = root.querySelector('svg');
  if (svg) {
    svg.setAttribute('width', '26');
    svg.setAttribute('height', '34');
  }
  return root;
}

/**
 * Restrained blue radar: a filled wash with a defined rim, an inner disc,
 * and one expanding pulse ring. The origin marker is remounted after the
 * radar, so it stays readable on top.
 */
function radarNode(): HTMLDivElement {
  ensureRadarCss();
  const root = element(
    `<div style="position:relative;width:220px;height:220px;pointer-events:none">
      <div style="position:absolute;inset:0;border-radius:110px;background:rgba(29,78,216,.22);border:2px solid rgba(29,78,216,.55);box-sizing:border-box"></div>
      <div style="position:absolute;inset:48px;border-radius:62px;background:rgba(29,78,216,.16);border:1.5px solid rgba(29,78,216,.4);box-sizing:border-box"></div>
      <div style="position:absolute;inset:0;border-radius:110px;border:10px solid rgba(29,78,216,.28);box-sizing:border-box;animation:v2RadarPulse 1.8s ease-out infinite"></div>
    </div>`,
    'Finding riders nearby',
  );
  root.style.width = '220px';
  root.style.height = '220px';
  return root;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function lineData(coordinates: [number, number][]) {
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'LineString' as const, coordinates },
  };
}

function drawLine(
  target: MapLibreMap,
  id: string,
  coordinates: [number, number][],
  paint: Record<string, unknown>,
  beforeId?: string,
  lineMetrics = false,
) {
  const data = lineData(coordinates);
  const existing = target.getSource(id) as { setData?: (value: unknown) => void } | undefined;
  if (existing?.setData) {
    existing.setData(data);
    return;
  }
  if (coordinates.length < 2) {
    return;
  }
  target.addSource(id, { type: 'geojson', data, lineMetrics });
  target.addLayer(
    {
      id,
      type: 'line',
      source: id,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint,
    },
    beforeId && target.getLayer(beforeId) ? beforeId : undefined,
  );
}

function ensureRouteOrder(target: MapLibreMap) {
  if (target.getLayer('v2-route-casing') && target.getLayer('v2-route')) {
    target.moveLayer('v2-route-casing');
    target.moveLayer('v2-route');
  }
}

function clearLine(target: MapLibreMap, id: string) {
  if (target.getLayer(id)) {
    target.removeLayer(id);
  }
  if (target.getSource(id)) {
    target.removeSource(id);
  }
}

export function MapStage({
  mode,
  user,
  pickup,
  dropoff,
  dropoffLabel,
  sheetHeight,
  showWalk,
  showRoute,
  showKekes,
  showRadar,
  dimmed,
  onCenter,
  onRoute,
  mapRef,
  requestRoadRoute,
}: V2MapProps) {
  const host = useRef<HTMLElement | null>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new globalThis.Map<string, Marker>());
  const ready = useRef(false);
  const modeRef = useRef(mode);
  const pickupRef = useRef(pickup);
  const dropoffRef = useRef(dropoff);
  const dropoffLabelRef = useRef(dropoffLabel);
  const userRef = useRef(user);
  const sheetRef = useRef(sheetHeight);
  const showWalkRef = useRef(showWalk);
  const showRouteRef = useRef(showRoute);
  const showKekesRef = useRef(showKekes);
  const showRadarRef = useRef(showRadar);
  const dimmedRef = useRef(dimmed);
  const onCenterRef = useRef(onCenter);
  const onRouteRef = useRef(onRoute);
  const requestRoadRouteRef = useRef(requestRoadRoute);
  const fitted = useRef('');
  const routeLineRef = useRef<[number, number][] | null>(null);
  const destKey = useRef('');
  const [failed, setFailed] = useState(false);
  const [booted, setBooted] = useState(false);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
    pickupRef.current = pickup;
    dropoffRef.current = dropoff;
    dropoffLabelRef.current = dropoffLabel;
    userRef.current = user;
    sheetRef.current = sheetHeight;
    showWalkRef.current = showWalk;
    showRouteRef.current = showRoute;
    showKekesRef.current = showKekes;
    showRadarRef.current = showRadar;
    dimmedRef.current = dimmed;
    onCenterRef.current = onCenter;
    onRouteRef.current = onRoute;
    requestRoadRouteRef.current = requestRoadRoute;
  });

  useEffect(() => {
    const node = host.current;
    if (!node) {
      queueMicrotask(() => setFailed(true));
      return undefined;
    }
    ensureWorker();
    fillHost(node);
    let created: MapLibreMap;
    try {
      created = new MapLibreMap({
        container: node,
        style: v2MapStyle() as never,
        center: [pickup.lng, pickup.lat],
        zoom: 15.6,
        pitch: 0,
        maxPitch: 0,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: false,
        fadeDuration: 0,
        canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return undefined;
    }
    map.current = created;
    // Keep the compact credit off the control column.
    created.addControl(new AttributionControl({ compact: true }), 'bottom-left');
    const markerMap = markers.current;
    const timer = setTimeout(() => {
      if (!ready.current) {
        setFailed(true);
      }
    }, 12_000);
    created.on('load', () => {
      ready.current = true;
      clearTimeout(timer);
      setBooted(true);
    });
    created.on('idle', () => setIdle(true));
    created.on('error', (event) => {
      const message = event.error instanceof Error ? event.error.message : '';
      if (/WebGL|Failed to initialize/i.test(message)) {
        setFailed(true);
      }
    });
    created.on('moveend', (event) => {
      if (!event.originalEvent || modeRef.current !== 'pickup') {
        return;
      }
      const center = created.getCenter();
      onCenterRef.current({ lng: center.lng, lat: center.lat });
    });

    const handle: V2MapHandle = {
      zoomBy: (delta) => {
        const zoom = Math.min(18, Math.max(12, created.getZoom() + delta));
        created.easeTo({ zoom, duration: 240 });
      },
      locate: (point) => {
        if (modeRef.current === 'browse') {
          created.easeTo({
            center: [point.lng, point.lat - 0.00028],
            zoom: Math.max(created.getZoom(), 15.85),
            padding: {
              top: 24,
              bottom: Math.max(240, sheetRef.current + 8),
              left: 24,
              right: 56,
            },
            duration: 500,
          });
          return;
        }
        created.easeTo({
          center: [point.lng, point.lat],
          zoom: Math.max(created.getZoom(), 15.6),
          duration: 500,
        });
      },
      panBy: (x, y) => {
        created.panBy([x, y], { duration: 300 });
      },
    };
    mapRef.current = handle;

    return () => {
      clearTimeout(timer);
      mapRef.current = null;
      for (const marker of markerMap.values()) {
        marker.remove();
      }
      markerMap.clear();
      created.remove();
      map.current = null;
      ready.current = false;
    };
    // The map is created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function upsert(
    target: MapLibreMap,
    id: string,
    point: LngLat,
    make: () => HTMLElement,
    markerAnchor: 'center' | 'bottom',
  ) {
    const existing = markers.current.get(id);
    if (existing) {
      existing.setLngLat([point.lng, point.lat]);
      return;
    }
    const marker = new Marker({ element: make(), anchor: markerAnchor })
      .setLngLat([point.lng, point.lat])
      .addTo(target);
    markers.current.set(id, marker);
  }

  function drop(id: string) {
    const marker = markers.current.get(id);
    if (!marker) {
      return;
    }
    marker.remove();
    markers.current.delete(id);
  }

  function sync(target: MapLibreMap) {
    const here = userRef.current;
    const from = pickupRef.current;
    const to = dropoffRef.current;
    const label = dropoffLabelRef.current;
    // Finding: puck + radar on pickup. Origin is remounted last so it stays on top.
    if (showRadarRef.current) {
      upsert(target, 'user', from, puckNode, 'center');
      upsert(target, 'radar', from, radarNode, 'center');
    } else {
      drop('radar');
      if (modeRef.current === 'trip' && showRouteRef.current) {
        drop('user');
      } else {
        upsert(target, 'user', here, puckNode, 'center');
      }
    }

    const anchor = modeRef.current === 'pickup' || showRadarRef.current ? from : here;
    const spots = showRadarRef.current ? findingKekes : homeKekes;
    if (showKekesRef.current) {
      for (const keke of spots) {
        upsert(
          target,
          keke.id,
          { lat: anchor.lat + keke.dLat, lng: anchor.lng + keke.dLng },
          () => kekeNode(keke.rot),
          'center',
        );
      }
    } else {
      for (const id of allKekeIds) {
        drop(id);
      }
    }

    if (modeRef.current === 'pickup') {
      drop('origin');
    } else if (modeRef.current === 'trip' || showRouteRef.current) {
      // Remount when finding so the red origin sits above the puck added above.
      if (showRadarRef.current) {
        drop('origin');
      }
      upsert(target, 'origin', from, originNode, 'center');
    } else {
      drop('origin');
    }

    const nextDestKey = to ? `${to.lat.toFixed(5)}:${to.lng.toFixed(5)}:${label ?? ''}` : '';
    if (!to || !showRouteRef.current) {
      drop('dest');
      destKey.current = '';
    } else if (destKey.current !== nextDestKey) {
      drop('dest');
      destKey.current = nextDestKey;
      upsert(target, 'dest', to, () => destNode(label), 'bottom');
    } else {
      upsert(target, 'dest', to, () => destNode(label), 'bottom');
    }

    const walk = showWalkRef.current ? straightLine(here, from) : [];
    if (walk.length < 2) {
      clearLine(target, 'v2-walk');
    } else {
      drawLine(target, 'v2-walk', walk, {
        'line-color': '#111111',
        'line-width': 2.2,
        'line-dasharray': [1.2, 1.5],
        'line-opacity': 0.9,
      });
    }
  }

  /** Sheet + the right-hand locate column + dest chip must stay clear of the route. */
  function padding() {
    // Finding: heavy bottom pad so the route+radar sit high, cutting empty south.
    if (showRadarRef.current) {
      return {
        top: 48,
        bottom: Math.max(140, sheetRef.current + 48),
        left: 40,
        right: 56,
      };
    }
    if (dimmedRef.current) {
      // Schedule: keep the full route and both markers clear of the sheet.
      return {
        top: 72,
        bottom: Math.max(96, sheetRef.current + 72),
        left: 56,
        right: 72,
      };
    }
    return {
      top: 88,
      bottom: Math.max(64, sheetRef.current + 40),
      left: 56,
      right: 72,
    };
  }

  function fitLine(target: MapLibreMap, line: [number, number][], immediate = false) {
    const lngs = line.map((pair) => pair[0]);
    const lats = line.map((pair) => pair[1]);
    let minLat = Math.min(...lats);
    let maxLat = Math.max(...lats);
    // Finding: frame the city side. Keep the route's southern edge (small
    // margin only) and extend the bounds well north, so the tall viewport
    // fills with Festac blocks above the expressway instead of spilling
    // into the empty land south of it.
    if (showRadarRef.current && maxLat > minLat) {
      const span = maxLat - minLat;
      minLat = minLat - span * 0.02;
      // Tall enough that height, not width, sets the zoom: the bounds then
      // fill the padded box and no southern spill shows below the route.
      maxLat = maxLat + span * 1.15;
    }
    const pad = padding();
    // Browse easeTo leaves persistent camera padding on the transform;
    // clear it so fitBounds padding is the only inset applied.
    target.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    target.fitBounds(
      [
        [Math.min(...lngs), minLat],
        [Math.max(...lngs), maxLat],
      ],
      {
        padding: pad,
        // Finding: shift the frame down so the route's southern edge sits
        // just above the sheet and the spill lands on the city side.
        offset: showRadarRef.current ? [0, 72] : [0, 0],
        maxZoom: showRadarRef.current ? 17.1 : dimmedRef.current ? 15.7 : 15.9,
        duration: immediate ? 0 : 500,
      },
    );
  }

  function fit(target: MapLibreMap, immediate = false) {
    const from = pickupRef.current;
    const to = dropoffRef.current;
    const duration = immediate ? 0 : 480;
    if (modeRef.current === 'trip' && to) {
      // Prefer the fetched road line: its southern loop can run well below
      // both endpoints, and a two-point fit would push it under the sheet.
      fitLine(
        target,
        routeLineRef.current ?? [
          [from.lng, from.lat],
          [to.lng, to.lat],
        ],
        immediate,
      );
      return;
    }
    if (modeRef.current === 'pickup') {
      target.easeTo({
        center: [from.lng, from.lat],
        zoom: 16.2,
        padding: { top: 80, bottom: Math.max(48, sheetRef.current + 24), left: 24, right: 56 },
        duration,
      });
      return;
    }
    // Bias slightly south so the rider puck and the scattered kekes sit in
    // the strip above the sheet; a touch wider than street zoom so the
    // fleet reads spread out like the reference.
    target.easeTo({
      center: [userRef.current.lng, userRef.current.lat - 0.00028],
      zoom: 15.85,
      padding: {
        top: 24,
        bottom: Math.max(240, sheetRef.current + 8),
        left: 24,
        right: 56,
      },
      duration,
    });
  }

  const anchor = `${mode}|${pickup.lat.toFixed(5)}|${pickup.lng.toFixed(5)}|${dropoff?.lat ?? ''}|${dropoff?.lng ?? ''}|${dropoffLabel ?? ''}|${user.lat.toFixed(4)}|${user.lng.toFixed(4)}|${showWalk}|${showRoute}|${showKekes}|${showRadar}|${Math.round(sheetHeight / 24)}`;

  useEffect(() => {
    const target = map.current;
    if (!target || !ready.current) {
      return undefined;
    }
    sync(target);
    if (fitted.current !== anchor) {
      const modeChanged = !fitted.current.startsWith(`${mode}|`);
      const destChanged = fitted.current.split('|')[3] !== String(dropoff?.lat ?? '');
      if (mode === 'pickup' && fitted.current.startsWith('pickup|') && !modeChanged) {
        // The rider is dragging the map under a fixed bubble. Don't fight them.
      } else if (modeChanged || destChanged || mode !== 'pickup') {
        fit(target);
      }
      fitted.current = anchor;
    }

    if (!showRoute || !dropoff) {
      clearLine(target, 'v2-route-casing');
      clearLine(target, 'v2-route');
      onRoute('none');
      return undefined;
    }
    let live = true;
    void drivingRoute(pickup, dropoff, requestRoadRouteRef.current).then((result) => {
      // Sheet-height jitter re-runs this effect and would drop the result;
      // only drop it when the destination actually changed.
      const current = dropoffRef.current;
      if (!map.current || !current || current.lat !== dropoff.lat || current.lng !== dropoff.lng) {
        return;
      }
      void live;
      const line = result.line;
      routeLineRef.current = line;
      drawLine(
        map.current,
        'v2-route-casing',
        line,
        {
          'line-color': '#FFFFFF',
          'line-width': 8,
          'line-opacity': 1,
        },
        'v2-route',
      );
      drawLine(
        map.current,
        'v2-route',
        line,
        {
          'line-color': '#111111',
          // Fade from the origin red at pickup to ink black, matching the
          // marker so the stroke reads as starting on it.
          'line-gradient': [
            'interpolate',
            ['linear'],
            ['line-progress'],
            0,
            '#5C6770',
            0.45,
            '#495057',
            1,
            '#212529',
          ],
          'line-width': 4.2,
          'line-opacity': 1,
        },
        undefined,
        true,
      );
      ensureRouteOrder(map.current);
      fitLine(map.current, line, dimmedRef.current);
      onRoute(result.kind);
    });
    return () => {
      live = false;
    };
    // sync and fit close over the latest refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, booted]);

  if (failed) {
    return (
      <View style={styles.failed} testID="v2-map-failed">
        <View />
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <View
        ref={host as never}
        testID={booted ? 'v2-map-ready' : 'v2-map'}
        style={StyleSheet.absoluteFill}
        onLayout={() => {
          const node = host.current;
          if (node) {
            fillHost(node);
          }
          map.current?.resize();
        }}
      />
      {dimmed ? <View pointerEvents="none" style={styles.scrim} /> : null}
      {idle ? <View testID="v2-map-idle" style={styles.idle} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 17, 17, 0.45)',
  },
  failed: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#F2F2F0',
  },
  idle: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
