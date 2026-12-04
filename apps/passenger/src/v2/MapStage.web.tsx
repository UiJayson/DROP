import { AttributionControl, Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { V2MapHandle, V2MapProps } from './MapStage.types';
import { kekeMarkerSvg } from './chrome';
import { v2MapStyle } from './map-style';
import { drivingRoute, straightLine, type LngLat } from './route';

let workerReady = false;

/**
 * Sample nearby kekes. Bias north/east so they sit in the visible map strip
 * above the bottom sheet on home. Demo markers only.
 */
const kekes = [
  { id: 'keke-a', dLat: 0.0016, dLng: -0.0011, rot: 18 },
  { id: 'keke-b', dLat: 0.0022, dLng: 0.0009, rot: 140 },
  { id: 'keke-c', dLat: 0.0007, dLng: -0.002, rot: -30 },
  { id: 'keke-d', dLat: 0.0028, dLng: -0.0002, rot: 75 },
  { id: 'keke-e', dLat: 0.0011, dLng: 0.0018, rot: -110 },
  { id: 'keke-f', dLat: 0.0032, dLng: 0.0014, rot: 200 },
  { id: 'keke-g', dLat: 0.0004, dLng: 0.0026, rot: 45 },
  { id: 'keke-h', dLat: 0.002, dLng: -0.0024, rot: -160 },
];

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
  root.innerHTML = html;
  return root;
}

/** Red square origin with a white play mark, matching ZEOVA. */
function originNode(): HTMLDivElement {
  return element(
    `<div style="width:16px;height:16px;border-radius:3px;background:#E23A2F;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(17,17,17,.28);display:flex;align-items:center;justify-content:center">
      <div style="width:0;height:0;border-left:5px solid #fff;border-top:3.5px solid transparent;border-bottom:3.5px solid transparent;margin-left:1px"></div>
    </div>`,
    'Pickup',
  );
}

function destNode(label: string | null): HTMLDivElement {
  const chip = label
    ? `<div style="margin-bottom:7px;background:#fff;color:#111;font:600 11px/1.2 system-ui,sans-serif;padding:6px 11px;border-radius:14px;white-space:nowrap;box-shadow:0 4px 14px rgba(17,17,17,.16);border:1px solid rgba(17,17,17,.06);max-width:168px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(label)} ›</div>`
    : '';
  return element(
    `<div style="display:flex;flex-direction:column;align-items:center">${chip}<div style="width:14px;height:14px;border-radius:3px;background:#111;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(17,17,17,.28)"></div></div>`,
    label ? `Destination ${label}` : 'Destination',
  );
}

/** White disc, dark core, soft halo — ZEOVA pickup puck. */
function puckNode(): HTMLDivElement {
  return element(
    `<div style="width:22px;height:22px;border-radius:11px;background:#fff;border:2px solid #fff;box-shadow:0 0 0 10px rgba(80,122,196,.18), 0 2px 6px rgba(17,17,17,.16);display:flex;align-items:center;justify-content:center">
      <div style="width:8px;height:8px;border-radius:4px;background:#111"></div>
    </div>`,
    'You are here',
  );
}

function kekeNode(rot: number): HTMLDivElement {
  const root = element(kekeMarkerSvg(), 'Demo keke nearby');
  root.style.transform = `rotate(${rot}deg)`;
  root.style.width = '22px';
  root.style.height = '28px';
  root.style.opacity = '0.95';
  const svg = root.querySelector('svg');
  if (svg) {
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '28');
  }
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
  target.addSource(id, { type: 'geojson', data });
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
  onCenter,
  onRoute,
  mapRef,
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
  const onCenterRef = useRef(onCenter);
  const onRouteRef = useRef(onRoute);
  const fitted = useRef('');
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
    onCenterRef.current = onCenter;
    onRouteRef.current = onRoute;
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
    // Blue puck belongs on browse/pickup/finding. On a routed trip it fights the markers.
    if (modeRef.current === 'trip' && showRouteRef.current) {
      drop('user');
    } else {
      upsert(target, 'user', here, puckNode, 'center');
    }

    const anchor = modeRef.current === 'pickup' ? from : here;
    if (showKekesRef.current) {
      for (const keke of kekes) {
        upsert(
          target,
          keke.id,
          { lat: anchor.lat + keke.dLat, lng: anchor.lng + keke.dLng },
          () => kekeNode(keke.rot),
          'center',
        );
      }
    } else {
      for (const keke of kekes) {
        drop(keke.id);
      }
    }

    if (modeRef.current === 'pickup') {
      drop('origin');
    } else if (modeRef.current === 'trip' || showRouteRef.current) {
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
    drawLine(target, 'v2-walk', walk, {
      'line-color': '#111111',
      'line-width': 2.2,
      'line-dasharray': [1.2, 1.5],
      'line-opacity': 0.9,
    });
  }

  /** Sheet + the right-hand locate column + dest chip must stay clear of the route. */
  function padding() {
    return {
      top: 96,
      bottom: Math.max(56, sheetRef.current + 36),
      left: 64,
      right: 78,
    };
  }

  function fit(target: MapLibreMap, immediate = false) {
    const from = pickupRef.current;
    const to = dropoffRef.current;
    const pad = padding();
    const duration = immediate ? 0 : 480;
    if (modeRef.current === 'trip' && to) {
      const bounds: [[number, number], [number, number]] = [
        [Math.min(from.lng, to.lng), Math.min(from.lat, to.lat)],
        [Math.max(from.lng, to.lng), Math.max(from.lat, to.lat)],
      ];
      const cam = target.cameraForBounds(bounds, { padding: pad, maxZoom: 16 });
      // Long Festac→Alaba spans wash the map out. Keep street-readable zoom.
      if (!cam || cam.zoom == null || cam.zoom < 14.5) {
        target.easeTo({
          center: [from.lng + (to.lng - from.lng) * 0.28, from.lat + (to.lat - from.lat) * 0.28],
          zoom: 15.1,
          duration,
        });
      } else {
        target.easeTo({
          center: cam.center,
          zoom: Math.min(15.9, Math.max(14.6, cam.zoom)),
          bearing: cam.bearing ?? 0,
          duration,
        });
      }
      return;
    }
    if (modeRef.current === 'pickup') {
      target.easeTo({
        center: [from.lng, from.lat],
        zoom: 16.2,
        duration,
      });
      return;
    }
    target.easeTo({
      center: [userRef.current.lng, userRef.current.lat],
      zoom: 15.7,
      duration,
    });
  }

  const anchor = `${mode}|${pickup.lat.toFixed(5)}|${pickup.lng.toFixed(5)}|${dropoff?.lat ?? ''}|${dropoff?.lng ?? ''}|${dropoffLabel ?? ''}|${user.lat.toFixed(4)}|${user.lng.toFixed(4)}|${showWalk}|${showRoute}|${showKekes}|${Math.round(sheetHeight / 24)}`;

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
    void drivingRoute(pickup, dropoff).then((result) => {
      if (!live || !map.current) {
        return;
      }
      drawLine(
        map.current,
        'v2-route-casing',
        result.line,
        {
          'line-color': '#FFFFFF',
          'line-width': 8,
          'line-opacity': 1,
        },
        'v2-route',
      );
      drawLine(map.current, 'v2-route', result.line, {
        'line-color': '#111111',
        'line-width': 4.2,
        'line-opacity': 1,
      });
      ensureRouteOrder(map.current);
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
      {idle ? <View testID="v2-map-idle" style={styles.idle} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
