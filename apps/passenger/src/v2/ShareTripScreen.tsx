import {
  createDropSupabase,
  loadSharedTrip,
  readPublicSupabase,
  type SharedTripView,
} from '@drop/api-client';
import { tripStatusLabel, type TripStatus } from '@drop/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontStyle } from './chrome';
import { v2Color, v2Space } from './tokens';

function statusLabel(status: string | undefined): string {
  if (
    status === 'assigned' ||
    status === 'arrived' ||
    status === 'in_progress' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return tripStatusLabel(status as TripStatus);
  }
  return 'Trip update';
}

export function ShareTripScreen({ token }: { token: string }) {
  const [view, setView] = useState<SharedTripView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const config = readPublicSupabase({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  });
  const missingKeys = !config;

  useEffect(() => {
    if (!config) {
      return undefined;
    }
    const client = createDropSupabase(config);
    let active = true;
    const load = () => {
      void loadSharedTrip(client, token)
        .then((next) => {
          if (!active) {
            return;
          }
          if (!next.ok) {
            setError('This share link is no longer available.');
            setView(null);
            return;
          }
          setError(null);
          setView(next);
        })
        .catch(() => {
          if (active) {
            setError('This share link is no longer available.');
          }
        });
    };
    load();
    const poll = setInterval(load, 5_000);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [config, token]);

  return (
    <View style={styles.page} testID="v2-screen-share">
      <Text style={fontStyle('caption', 'semibold', v2Color.accent)}>DROP trip share</Text>
      <Text style={fontStyle('title', 'semibold')}>Live trip status</Text>
      <Text style={styles.lead}>
        Read-only view for friends and family. Phone numbers, PIN, fare, and passenger identity stay
        hidden.
      </Text>
      {missingKeys ? (
        <Text style={styles.error}>This share link needs the live DROP app.</Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {view?.ok ? (
        <>
          <Text style={fontStyle('headline', 'semibold')}>{statusLabel(view.status)}</Text>
          <Text style={styles.lead}>
            {view.riderName} · {view.colour} keke · {view.plate}
          </Text>
          <Text style={styles.lead}>Going to {view.dropoffLabel}</Text>
          <Text style={styles.lead}>
            {view.location
              ? `Rider location updated ${view.location.recordedAt}`
              : 'Waiting for the rider location.'}
          </Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: v2Color.bg,
    paddingHorizontal: v2Space.lg,
    paddingTop: 48,
  },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 8 },
  error: { ...fontStyle('body', 'medium', v2Color.danger), marginTop: 16 },
});
