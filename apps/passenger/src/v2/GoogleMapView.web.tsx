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
        filter: 'drop-shadow(0 2px 5px rgba(16,16,16,.14))',
      }}
    >
      <svg width="20" height="24" viewBox="0 0 24 28" fill="none">
        <path
          d="M12 2C7.03 2 3 6.03 3 11C3 17.2 12 25.5 12 25.5C12 25.5 21 17.2 21 11C21 6.03 16.97 2 12 2Z"
          fill="rgba(255,255,255,0.94)"
          stroke="#101010"
          strokeWidth="1.6"
        />
        <circle cx="12" cy="11" r="2.8" fill="none" stroke="#101010" strokeWidth="1.5" />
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
            marginBottom: 5,
            background: 'rgba(255,255,255,.92)',
            backdropFilter: 'blur(10px)',
            color: '#101010',
            font: "400 11px/1.2 'Inter', sans-serif",
            padding: '4px 10px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 10px rgba(16,16,16,.10)',
            border: '1px solid rgba(16,16,16,.08)',
            maxWidth: 168,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </div>
      ) : null}
      <svg
        width="20"
        height="24"
        viewBox="0 0 24 28"
        fill="none"
        style={{ filter: 'drop-shadow(0 2px 5px rgba(16,16,16,.14))' }}
      >
        <path
          d="M12 2C7.03 2 3 6.03 3 11C3 17.2 12 25.5 12 25.5C12 25.5 21 17.2 21 11C21 6.03 16.97 2 12 2Z"
          fill="rgba(255,255,255,0.94)"
          stroke="#101010"
          strokeWidth="1.6"
        />
        <rect
          x="9.5"
          y="8.5"
          width="5"
          height="5"
          rx="1"
          fill="none"
          stroke="#101010"
          strokeWidth="1.5"
        />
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
  pickupSet,
  dropoff,
  sheetHeight,
  showRadar,
  dimmed,
  mapRef,
  routeLine,
}: {
  mode: V2MapProps['mode'];
  user: LngLat | null;
  pickup: LngLat;
  pickupSet: boolean;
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
    const key = `${mode}|${pickupSet}|${pickup.lat}|${pickup.lng}|${dropoff?.lat ?? ''}|${dropoff?.lng ?? ''}|${user?.lat ?? ''}|${user?.lng ?? ''}|${Math.round(sheetHeight / 24)}|${routeLine?.length ?? 0}`;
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
      if (pickupSet) {
        map.panTo(latLng(pickup));
        map.setZoom(16.2);
      } else {
        if (user) {
          map.panTo(latLng(user));
        }
        map.setZoom(Math.max(map.getZoom() ?? 11, 15));
      }
      return;
    }
    if (pickupSet && dropoff) {
      map.fitBounds(
        {
          south: Math.min(pickup.lat, dropoff.lat),
          north: Math.max(pickup.lat, dropoff.lat),
          west: Math.min(pickup.lng, dropoff.lng),
          east: Math.max(pickup.lng, dropoff.lng),
        },
        { top: 88, bottom: Math.max(64, sheetHeight + 40), left: 56, right: 72 },
      );
      return;
    }
    const focus = pickupSet ? pickup : user;
    if (!focus) {
      map.panTo(latLng(pickup));
      map.setZoom(11);
      return;
    }
    map.panTo({ lat: focus.lat - 0.00028, lng: focus.lng });
    map.setZoom(15.85);
  }, [map, mode, pickup, pickupSet, dropoff, user, sheetHeight, showRadar, dimmed, routeLine]);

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

  const walk = showWalk && user && pickupSet ? straightLine(user, pickup) : [];
  const userPoint = showRadar ? pickup : user;
  const showUser = Boolean(userPoint) && (!(mode === 'trip' && showRoute) || showRadar);

  return (
    <View style={StyleSheet.absoluteFill}>
      <View testID={booted ? 'v2-map-ready' : 'v2-map'} style={StyleSheet.absoluteFill}>
        <GoogleMap
          mapId={mapId}
          defaultCenter={latLng(pickup)}
          defaultZoom={pickupSet ? 15.6 : 11}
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
            pickupSet={pickupSet}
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
          ) : showUser && userPoint ? (
            <AdvancedMarker
              position={latLng(userPoint)}
              anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
              clickable={false}
            >
              <Puck />
            </AdvancedMarker>
          ) : null}
          {mode !== 'pickup' && pickupSet ? (
            <AdvancedMarker
              position={latLng(pickup)}
              anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM}
              clickable={false}
              zIndex={3}
            >
              <OriginPin />
            </AdvancedMarker>
          ) : null}
          {dropoff ? (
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
                strokeOpacity={0.85}
                strokeWeight={4}
              />
              <Polyline
                path={visibleRoute.map((pair) => ({ lat: pair[1], lng: pair[0] }))}
                strokeColor="#101010"
                strokeOpacity={0.88}
                strokeWeight={1.8}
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
