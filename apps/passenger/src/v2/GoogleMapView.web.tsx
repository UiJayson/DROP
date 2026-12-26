import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  Map as GoogleMap,
  Polyline,
  useMap,
} from '@vis.gl/react-google-maps';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { V2MapHandle, V2MapProps } from './MapStage.types';
import { dropGoogleMapStyles } from './google-map-style';
import {
  googleMapsMapIdOrDemo,
  readGoogleMapsBrowserKey,
  readGoogleMapsMapId,
} from './google-maps-config';
import { drivingRoute, straightLine, type LngLat } from './route';
import { v2Accent } from './tokens';

function latLng(point: LngLat): { lat: number; lng: number } {
  return { lat: point.lat, lng: point.lng };
}

function OriginPin() {
  return (
    <div
      aria-label="Pickup"
      role="img"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        filter: 'drop-shadow(0 4px 8px rgba(16,16,16,.24))',
      }}
    >
      <svg width="28" height="34" viewBox="0 0 24 28" fill="none">
        <path
          d="M12 1.5C6.75 1.5 2.5 5.75 2.5 11C2.5 17.6 12 26.5 12 26.5C12 26.5 21.5 17.6 21.5 11C21.5 5.75 17.25 1.5 12 1.5Z"
          fill="#101010"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <circle cx="12" cy="11" r="3.5" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function DestPin({ label }: { label: string | null }) {
  return (
    <div
      aria-label={label ? `Destination ${label}` : 'Destination'}
      role="img"
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
    >
      {label ? (
        <div
          style={{
            marginBottom: 6,
            background: 'rgba(255,255,255,.92)',
            backdropFilter: 'blur(10px)',
            color: '#101010',
            font: "500 11px/1.2 'Inter', sans-serif",
            padding: '5px 11px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(16,16,16,.14)',
            border: '1px solid rgba(16,16,16,.08)',
            maxWidth: 172,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </div>
      ) : null}
      <svg
        width="26"
        height="32"
        viewBox="0 0 24 28"
        fill="none"
        style={{ filter: 'drop-shadow(0 3px 6px rgba(16,16,16,.22))' }}
      >
        <path
          d="M12 1.5C6.75 1.5 2.5 5.75 2.5 11C2.5 17.6 12 26.5 12 26.5C12 26.5 21.5 17.6 21.5 11C21.5 5.75 17.25 1.5 12 1.5Z"
          fill="#101010"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <rect x="9" y="8" width="6" height="6" rx="1.5" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function Puck() {
  return (
    <div
      aria-label="You are here"
      role="img"
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        background: '#fff',
        boxShadow: '0 0 0 10px rgba(92,103,112,.18), 0 2px 6px rgba(33,37,41,.16)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div style={{ width: 8, height: 8, borderRadius: 4, background: '#212529' }} />
    </div>
  );
}

function Radar() {
  return (
    <div
      aria-label="Finding riders nearby"
      role="img"
      style={{ position: 'relative', width: 220, height: 220, pointerEvents: 'none' }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 110,
          background: 'rgba(92,103,112,.18)',
          border: '2px solid rgba(92,103,112,.45)',
          boxSizing: 'border-box',
        }}
      />
    </div>
  );
}

function CameraAndHandle({
  mode,
  user,
  pickup,
  dropoff,
  sheetHeight,
  showRadar,
  dimmed,
  mapRef,
  routeLine,
}: {
  mode: V2MapProps['mode'];
  user: LngLat;
  pickup: LngLat;
  dropoff: LngLat | null;
  sheetHeight: number;
  showRadar: boolean;
  dimmed: boolean;
  mapRef: V2MapProps['mapRef'];
  routeLine: [number, number][] | null;
}) {
  const map = useMap();
  const fitted = useRef('');

  useEffect(() => {
    if (!map) {
      return undefined;
    }
    const handle: V2MapHandle = {
      zoomBy: (delta) => {
        const zoom = map.getZoom() ?? 15.6;
        map.setZoom(Math.min(18, Math.max(12, zoom + delta)));
      },
      locate: (point) => {
        map.panTo(latLng(point));
        map.setZoom(Math.max(map.getZoom() ?? 15.6, 15.6));
      },
      panBy: (x, y) => {
        map.panBy(x, y);
      },
    };
    mapRef.current = handle;
    return () => {
      mapRef.current = null;
    };
  }, [map, mapRef]);

  useEffect(() => {
    if (!map) {
      return;
    }
    const key = `${mode}|${pickup.lat}|${pickup.lng}|${dropoff?.lat ?? ''}|${dropoff?.lng ?? ''}|${user.lat}|${user.lng}|${Math.round(sheetHeight / 24)}|${routeLine?.length ?? 0}`;
    if (fitted.current === key) {
      return;
    }
    if (mode === 'pickup' && fitted.current.startsWith('pickup|')) {
      fitted.current = key;
      return;
    }
    fitted.current = key;
    if (mode === 'trip' && dropoff) {
      const line = routeLine ?? [
        [pickup.lng, pickup.lat],
        [dropoff.lng, dropoff.lat],
      ];
      const lats = line.map((pair) => pair[1]);
      const lngs = line.map((pair) => pair[0]);
      map.fitBounds(
        {
          south: Math.min(...lats),
          north: Math.max(...lats),
          west: Math.min(...lngs),
          east: Math.max(...lngs),
        },
        {
          top: showRadar ? 48 : dimmed ? 72 : 88,
          bottom: Math.max(64, sheetHeight + 40),
          left: 56,
          right: 72,
        },
      );
      return;
    }
    if (mode === 'pickup') {
      map.panTo(latLng(pickup));
      map.setZoom(16.2);
      return;
    }
    map.panTo({ lat: user.lat - 0.00028, lng: user.lng });
    map.setZoom(15.85);
  }, [map, mode, pickup, dropoff, user, sheetHeight, showRadar, dimmed, routeLine]);

  return null;
}

function PickupDrag({
  mode,
  onCenter,
}: {
  mode: V2MapProps['mode'];
  onCenter: (point: LngLat) => void;
}) {
  const map = useMap();
  const onCenterRef = useRef(onCenter);

  useEffect(() => {
    onCenterRef.current = onCenter;
  }, [onCenter]);

  useEffect(() => {
    if (!map) {
      return undefined;
    }
    const listener = map.addListener('dragend', () => {
      if (mode !== 'pickup') {
        return;
      }
      const center = map.getCenter();
      if (!center) {
        return;
      }
      onCenterRef.current({ lat: center.lat(), lng: center.lng() });
    });
    return () => {
      listener.remove();
    };
  }, [map, mode]);

  return null;
}

export function GoogleMapView({
  mode,
  user,
  pickup,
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
  const apiKey = readGoogleMapsBrowserKey();
  const configuredMapId = readGoogleMapsMapId();
  const mapId = googleMapsMapIdOrDemo(configuredMapId);
  const [booted, setBooted] = useState(false);
  const [idle, setIdle] = useState(false);
  const [routeLine, setRouteLine] = useState<[number, number][] | null>(null);

  useEffect(() => {
    if (!showRoute || !dropoff) {
      onRoute('none');
      return undefined;
    }
    let live = true;
    void drivingRoute(pickup, dropoff, requestRoadRoute).then((result) => {
      if (!live) {
        return;
      }
      setRouteLine(result.line);
      onRoute(result.kind);
    });
    return () => {
      live = false;
    };
  }, [showRoute, dropoff, pickup, onRoute, requestRoadRoute]);

  const visibleRoute = showRoute && dropoff ? routeLine : null;

  if (!apiKey) {
    return (
      <View style={styles.failed} testID="v2-map-failed">
        <View />
      </View>
    );
  }

  const walk = showWalk ? straightLine(user, pickup) : [];
  const showUser = !(mode === 'trip' && showRoute) || showRadar;
  const userPoint = showRadar ? pickup : user;

  return (
    <View style={StyleSheet.absoluteFill}>
      <View testID={booted ? 'v2-map-ready' : 'v2-map'} style={StyleSheet.absoluteFill}>
        <GoogleMap
          mapId={mapId}
          defaultCenter={latLng(pickup)}
          defaultZoom={15.6}
          disableDefaultUI
          gestureHandling="greedy"
          clickableIcons={false}
          styles={configuredMapId ? undefined : dropGoogleMapStyles}
          style={{ width: '100%', height: '100%' }}
          onTilesLoaded={() => setBooted(true)}
          onIdle={() => setIdle(true)}
        >
          <CameraAndHandle
            mode={mode}
            user={user}
            pickup={pickup}
            dropoff={dropoff}
            sheetHeight={sheetHeight}
            showRadar={showRadar}
            dimmed={dimmed}
            mapRef={mapRef}
            routeLine={visibleRoute}
          />
          <PickupDrag mode={mode} onCenter={onCenter} />
          {showRadar ? (
            <>
              <AdvancedMarker
                position={latLng(pickup)}
                anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
                clickable={false}
              >
                <Puck />
              </AdvancedMarker>
              <AdvancedMarker
                position={latLng(pickup)}
                anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
                clickable={false}
                zIndex={1}
              >
                <Radar />
              </AdvancedMarker>
            </>
          ) : showUser ? (
            <AdvancedMarker
              position={latLng(userPoint)}
              anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
              clickable={false}
            >
              <Puck />
            </AdvancedMarker>
          ) : null}
          {mode !== 'pickup' && (mode === 'trip' || showRoute) ? (
            <AdvancedMarker
              position={latLng(pickup)}
              anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
              clickable={false}
              zIndex={3}
            >
              <OriginPin />
            </AdvancedMarker>
          ) : null}
          {dropoff && showRoute ? (
            <AdvancedMarker
              position={latLng(dropoff)}
              anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM}
              clickable={false}
            >
              <DestPin label={dropoffLabel} />
            </AdvancedMarker>
          ) : null}
          {walk.length >= 2 ? (
            <Polyline
              path={walk.map((pair) => ({ lat: pair[1], lng: pair[0] }))}
              strokeColor="#212529"
              strokeOpacity={0.9}
              strokeWeight={2.2}
            />
          ) : null}
          {visibleRoute && visibleRoute.length >= 2 ? (
            <>
              <Polyline
                path={visibleRoute.map((pair) => ({ lat: pair[1], lng: pair[0] }))}
                strokeColor="#FFFFFF"
                strokeOpacity={1}
                strokeWeight={8}
              />
              <Polyline
                path={visibleRoute.map((pair) => ({ lat: pair[1], lng: pair[0] }))}
                strokeColor={v2Accent.accent}
                strokeOpacity={1}
                strokeWeight={4.2}
              />
            </>
          ) : null}
        </GoogleMap>
      </View>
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
    backgroundColor: '#F8F9FA',
  },
  idle: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
