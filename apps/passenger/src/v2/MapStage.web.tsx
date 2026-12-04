import { AttributionControl, Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { V2MapHandle, V2MapProps } from './MapStage.types';
import { kekeMarkerSvg } from './chrome';
import { v2MapStyle } from './map-style';
import { drivingRoute, straightLine, type LngLat } from './route';

let workerReady = false;

const kekes = [
  { id: 'keke-a', dLat: 0.0024, dLng: 0.0016, rot: 18 },
  { id: 'keke-b', dLat: -0.0017, dLng: 0.0026, rot: 140 },
  { id: 'keke-c', dLat: 0.0011, dLng: -0.0021, rot: -30 },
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

function originNode(): HTMLDivElement {
  return element(
    '<div style="width:16px;height:16px;border-radius:8px;background:#E23A2F;border:3px solid #fff;box-shadow:0 2px 6px rgba(17,17,17,.25)"></div>',
    'Pickup',
  );
}

function destNode(): HTMLDivElement {
  return element(
    '<div style="width:16px;height:16px;border-radius:5px;background:#111;border:3px solid #fff;box-shadow:0 2px 6px rgba(17,17,17,.25)"></div>',
    'Destination',
  );
}

function puckNode(): HTMLDivElement {
  return element(
    '<div style="width:22px;height:22px;border-radius:11px;background:#fff;border:2px solid #111;box-shadow:0 0 0 10px rgba(80,122,196,.18), 0 2px 6px rgba(17,17,17,.18);display:flex;align-items:center;justify-content:center"><div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-bottom:8px solid #111"></div></div>',
    'You are here',
  );
}

function kekeNode(rot: number): HTMLDivElement {
  const root = element(kekeMarkerSvg(), 'Keke nearby');
  root.style.transform = `rotate(${rot}deg)`;
  return root;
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
  target.addLayer({
    id,
    type: 'line',
    source: id,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint,
  });
}

export function MapStage({
  mode,
  user,
  pickup,
  dropoff,
  sheetHeight,
  showWalk,
  showRoute,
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
  const userRef = useRef(user);
  const sheetRef = useRef(sheetHeight);
  const showWalkRef = useRef(showWalk);
  const showRouteRef = useRef(showRoute);
  const onCenterRef = useRef(onCenter);
  const onRouteRef = useRef(onRoute);
  const fitted = useRef('');
  const [failed, setFailed] = useState(false);
  const [booted, setBooted] = useState(false);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
    pickupRef.current = pickup;
    dropoffRef.current = dropoff;
    userRef.current = user;
    sheetRef.current = sheetHeight;
    showWalkRef.current = showWalk;
    showRouteRef.current = showRoute;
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
        zoom: 14.6,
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
    created.addControl(new AttributionControl({ compact: true }), 'top-right');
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
        const zoom = Math.min(18, Math.max(11, created.getZoom() + delta));
        created.easeTo({ zoom, duration: 240 });
      },
      locate: (point) => {
        created.easeTo({
          center: [point.lng, point.lat],
          zoom: Math.max(created.getZoom(), 15),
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
    upsert(target, 'user', here, puckNode, 'center');
    for (const keke of kekes) {
      upsert(
        target,
        keke.id,
        { lat: here.lat + keke.dLat, lng: here.lng + keke.dLng },
        () => kekeNode(keke.rot),
        'center',
      );
    }
    if (modeRef.current === 'pickup') {
      drop('origin');
    } else {
      upsert(target, 'origin', from, originNode, 'center');
    }
    if (to) {
      upsert(target, 'dest', to, destNode, 'center');
    } else {
      drop('dest');
    }
    const walk = showWalkRef.current ? straightLine(here, from) : [];
    drawLine(target, 'v2-walk', walk, {
      'line-color': '#111111',
      'line-width': 2,
      'line-dasharray': [1.2, 1.5],
      'line-opacity': 0.8,
    });
  }

  function padding() {
    return { top: 72, bottom: Math.max(24, sheetRef.current + 16), left: 36, right: 56 };
  }

  function fit(target: MapLibreMap, immediate = false) {
    const from = pickupRef.current;
    const to = dropoffRef.current;
    const pad = padding();
    if (modeRef.current === 'trip' && to) {
      target.fitBounds(
        [
          [Math.min(from.lng, to.lng), Math.min(from.lat, to.lat)],
          [Math.max(from.lng, to.lng), Math.max(from.lat, to.lat)],
        ],
        { padding: pad, maxZoom: 15.2, duration: immediate ? 0 : 500 },
      );
      return;
    }
    if (modeRef.current === 'pickup') {
      target.easeTo({
        center: [from.lng, from.lat],
        zoom: 16,
        duration: immediate ? 0 : 400,
      });
      return;
    }
    target.easeTo({
      center: [userRef.current.lng, userRef.current.lat],
      zoom: 14.8,
      duration: immediate ? 0 : 400,
    });
  }

  const anchor = `${mode}|${pickup.lat.toFixed(5)}|${pickup.lng.toFixed(5)}|${dropoff?.lat ?? ''}|${dropoff?.lng ?? ''}|${user.lat.toFixed(4)}|${user.lng.toFixed(4)}|${showWalk}|${showRoute}|${Math.round(sheetHeight / 24)}`;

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
      drawLine(target, 'v2-route', [], {
        'line-color': '#111111',
        'line-width': 4,
      });
      onRoute('none');
      return undefined;
    }
    let live = true;
    void drivingRoute(pickup, dropoff).then((result) => {
      if (!live || !map.current) {
        return;
      }
      drawLine(map.current, 'v2-route', result.line, {
        'line-color': '#111111',
        'line-width': 4.5,
        'line-opacity': 0.95,
      });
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
    backgroundColor: '#EFEDE8',
  },
  idle: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
