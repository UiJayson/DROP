import { AttributionControl, Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { V2MapHandle, V2MapProps } from './MapStage.types';
import { GoogleMapView } from './GoogleMapView.web';
import { readGoogleMapsBrowserKey } from './google-maps-config';
import { v2MapStyle } from './map-style';
import { drivingRoute, straightLine, type LngLat } from './route';

let workerReady = false;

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

/** Slim, minimal outlined map pin for pickup. */
function originNode(): HTMLDivElement {
  const root = element(
    `<div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 2px 5px rgba(16,16,16,.14))">
      <svg width="20" height="24" viewBox="0 0 24 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C7.03 2 3 6.03 3 11C3 17.2 12 25.5 12 25.5C12 25.5 21 17.2 21 11C21 6.03 16.97 2 12 2Z" fill="rgba(255,255,255,0.94)" stroke="#101010" stroke-width="1.6"/>
        <circle cx="12" cy="11" r="2.8" fill="none" stroke="#101010" stroke-width="1.5"/>
      </svg>
    </div>`,
    'Pickup',
  );
  root.style.width = '20px';
  root.style.height = '24px';
  return root;
}

function destNode(label: string | null): HTMLDivElement {
  const chip = label
    ? `<div style="margin-bottom:5px;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);color:#101010;font:400 11px/1.2 'Inter_400Regular','Inter',sans-serif;padding:4px 10px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 10px rgba(16,16,16,.10);border:1px solid rgba(16,16,16,.08);max-width:168px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(label)}</div>`
    : '';
  return element(
    `<div style="display:flex;flex-direction:column;align-items:center;width:max-content">${chip}<svg width="20" height="24" viewBox="0 0 24 28" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 5px rgba(16,16,16,.14))"><path d="M12 2C7.03 2 3 6.03 3 11C3 17.2 12 25.5 12 25.5C12 25.5 21 17.2 21 11C21 6.03 16.97 2 12 2Z" fill="rgba(255,255,255,0.94)" stroke="#101010" stroke-width="1.6"/><rect x="9.5" y="8.5" width="5" height="5" rx="1" fill="none" stroke="#101010" stroke-width="1.5"/></svg></div>`,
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

export function MapStage(props: V2MapProps) {
  if (readGoogleMapsBrowserKey()) {
    return <GoogleMapView {...props} />;
  }
  return <MapLibreStage {...props} />;
}

function MapLibreStage({
  mode,
  user,
  pickup,
  pickupSet = true,
  dropoff,
  dropoffLabel,
  sheetHeight,
  showWalk,
  showRoute,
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
  const pickupSetRef = useRef(pickupSet);
  const dropoffRef = useRef(dropoff);
  const dropoffLabelRef = useRef(dropoffLabel);
  const userRef = useRef<LngLat | null>(user);
  const sheetRef = useRef(sheetHeight);
  const showWalkRef = useRef(showWalk);
  const showRouteRef = useRef(showRoute);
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
    pickupSetRef.current = pickupSet;
    dropoffRef.current = dropoff;
    dropoffLabelRef.current = dropoffLabel;
    userRef.current = user;
    sheetRef.current = sheetHeight;
    showWalkRef.current = showWalk;
    showRouteRef.current = showRoute;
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
        zoom: pickupSet ? 15.6 : 11.2,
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
    const chosen = pickupSetRef.current;
    // Finding: puck + radar on pickup. Origin is remounted last so it stays on top.
    if (showRadarRef.current) {
      upsert(target, 'user', from, puckNode, 'center');
      upsert(target, 'radar', from, radarNode, 'center');
    } else {
      drop('radar');
      if (!here || (modeRef.current === 'trip' && showRouteRef.current)) {
        drop('user');
      } else {
        upsert(target, 'user', here, puckNode, 'center');
      }
    }

    if (modeRef.current === 'pickup' || !chosen) {
      drop('origin');
    } else if (modeRef.current === 'trip' || showRouteRef.current) {
      // Remount when finding so the origin sits above the puck added above.
      if (showRadarRef.current) {
        drop('origin');
      }
      upsert(target, 'origin', from, originNode, 'bottom');
    } else {
      upsert(target, 'origin', from, originNode, 'bottom');
    }

    const nextDestKey = to ? `${to.lat.toFixed(5)}:${to.lng.toFixed(5)}:${label ?? ''}` : '';
    if (!to) {
      drop('dest');
      destKey.current = '';
    } else if (destKey.current !== nextDestKey) {
      drop('dest');
      destKey.current = nextDestKey;
      upsert(target, 'dest', to, () => destNode(label), 'bottom');
    } else {
      upsert(target, 'dest', to, () => destNode(label), 'bottom');
    }

    const walk = showWalkRef.current && here && chosen ? straightLine(here, from) : [];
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
      if (pickupSetRef.current) {
        target.easeTo({
          center: [from.lng, from.lat],
          zoom: 16.2,
          padding: { top: 80, bottom: Math.max(48, sheetRef.current + 24), left: 24, right: 56 },
          duration,
        });
      } else {
        // Nothing chosen yet: keep the camera where the rider put it, just close enough to drag.
        const here = userRef.current;
        target.easeTo({
          center: here ? [here.lng, here.lat] : target.getCenter(),
          zoom: Math.max(target.getZoom(), 15),
          padding: { top: 80, bottom: Math.max(48, sheetRef.current + 24), left: 24, right: 56 },
          duration,
        });
      }
      return;
    }
    if (pickupSetRef.current && to) {
      fitLine(
        target,
        [
          [from.lng, from.lat],
          [to.lng, to.lat],
        ],
        immediate,
      );
      return;
    }
    const focus = pickupSetRef.current ? from : userRef.current;
    if (!focus) {
      // No pickup and no location request: show the city, nothing imposed.
      target.easeTo({
        center: [from.lng, from.lat],
        zoom: 11.2,
        padding: { top: 24, bottom: Math.max(120, sheetRef.current + 8), left: 24, right: 56 },
        duration,
      });
      return;
    }
    // Bias slightly south so the point sits in the strip above the sheet.
    target.easeTo({
      center: [focus.lng, focus.lat - 0.00028],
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

  const anchor = `${mode}|${pickupSet}|${pickup.lat.toFixed(5)}|${pickup.lng.toFixed(5)}|${dropoff?.lat ?? ''}|${dropoff?.lng ?? ''}|${dropoffLabel ?? ''}|${user?.lat.toFixed(4) ?? ''}|${user?.lng.toFixed(4) ?? ''}|${showWalk}|${showRoute}|${showRadar}|${Math.round(sheetHeight / 24)}`;

  useEffect(() => {
    const target = map.current;
    if (!target || !ready.current) {
      return undefined;
    }
    sync(target);
    if (fitted.current !== anchor) {
      const modeChanged = !fitted.current.startsWith(`${mode}|`);
      const destChanged = fitted.current.split('|')[4] !== String(dropoff?.lat ?? '');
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
          'line-width': 4,
          'line-opacity': 0.85,
        },
        'v2-route',
      );
      drawLine(
        map.current,
        'v2-route',
        line,
        {
          'line-color': '#101010',
          'line-gradient': [
            'interpolate',
            ['linear'],
            ['line-progress'],
            0,
            '#4A5568',
            0.5,
            '#2D3748',
            1,
            '#101010',
          ],
          'line-width': 1.8,
          'line-opacity': 0.88,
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
