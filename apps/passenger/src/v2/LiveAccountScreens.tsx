import {
  REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  callUrl,
  formatNaira,
  normalizePersonName,
  readSupportPhone,
  type ReportCategory,
} from '@drop/shared';
import {
  listMyReports,
  listMyTrips,
  loadNotificationState,
  saveNotificationPreferences,
  saveProfileName,
  submitTripReport,
  type PassengerHistoryTrip,
  type PassengerReport,
} from '@drop/api-client';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAccount } from '../account';
import { useBooking } from '../booking';
import type { V2Api } from './api';
import { PrimaryButton, TabBar, fontStyle } from './chrome';
import { v2Color, v2Radius, v2Size, v2Space } from './tokens';

function supportPhone(): string | null {
  return readSupportPhone(process.env.EXPO_PUBLIC_DROP_SUPPORT_PHONE);
}

export function LiveTripsScreen({ dispatch, bottom }: V2Api) {
  const account = useAccount();
  const [trips, setTrips] = useState<PassengerHistoryTrip[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const signedOut = !account?.client;

  useEffect(() => {
    if (!account?.client) {
      return undefined;
    }
    let active = true;
    void listMyTrips(account.client)
      .then((rows) => {
        if (active) {
          setTrips(rows);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load trips.');
        }
      });
    return () => {
      active = false;
    };
  }, [account?.client]);

  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-trips">
      <Text style={fontStyle('title', 'semibold')}>Trips</Text>
      <Text style={styles.lead}>Your completed and cancelled DROP rides.</Text>
      {signedOut ? <Text style={styles.error}>Sign in to see your trips.</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {trips == null && !error && !signedOut ? (
        <Text style={styles.lead}>Loading your trips…</Text>
      ) : null}
      {trips?.length === 0 ? <Text style={styles.lead}>No trips on this account yet.</Text> : null}
      <ScrollView>
        {(trips ?? []).map((trip) => (
          <View key={trip.tripId} style={styles.tripRow} testID={`v2-trip-${trip.tripId}`}>
            <View style={styles.grow}>
              <Text style={fontStyle('body', 'semibold')}>{trip.dropoffLabel}</Text>
              <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                {trip.riderName} · {trip.plate} · {trip.status}
                {trip.alreadyRated ? ' · Rated' : ''}
              </Text>
            </View>
            <Text style={fontStyle('body', 'semibold')}>{formatNaira(trip.fareKobo)}</Text>
          </View>
        ))}
      </ScrollView>
      <TabBar tab="trips" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
    </View>
  );
}

export function LiveAccountScreen({ dispatch, bottom }: V2Api) {
  const account = useAccount();
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-account">
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={fontStyle('title', 'semibold')}>
            {(account?.fullName ?? 'D').slice(0, 1)}
          </Text>
        </View>
        <View>
          <Text style={fontStyle('title', 'semibold')}>{account?.fullName ?? 'Your account'}</Text>
          <Text style={fontStyle('body', 'regular', v2Color.textSecondary)}>
            {account?.phoneMask ?? ''}
          </Text>
        </View>
      </View>
      <Text style={styles.demo}>Signed in to DROP. Demo records are not shown here.</Text>
      <Pressable
        accessibilityRole="button"
        testID="v2-edit-profile"
        onPress={() => dispatch({ type: 'openEditProfile' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Edit profile</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-open-trips"
        onPress={() => dispatch({ type: 'tab', tab: 'trips' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Trip history</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-open-safety"
        onPress={() => dispatch({ type: 'openSafety' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Safety</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-open-notifications"
        onPress={() => dispatch({ type: 'openNotifications' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Notifications</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-rider"
        onPress={() => dispatch({ type: 'openRider' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Rider app is separate</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-sign-out"
        onPress={() => dispatch({ type: 'signOut' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium', v2Color.danger)}>Sign out</Text>
      </Pressable>
      <View style={styles.grow} />
      <TabBar tab="account" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
    </View>
  );
}

export function LiveEditProfileScreen({ dispatch, bottom }: V2Api) {
  const account = useAccount();
  const [name, setName] = useState(account?.fullName ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-edit-profile">
      <Text style={fontStyle('title', 'semibold')}>Edit profile</Text>
      <Text style={styles.lead}>Riders see this name. Your phone number stays on the account.</Text>
      <TextInput
        accessibilityLabel="Full name"
        testID="v2-profile-name"
        value={name}
        onChangeText={setName}
        style={styles.field}
      />
      {message ? <Text style={styles.lead}>{message}</Text> : null}
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Save name"
          testID="v2-save-profile"
          loading={busy}
          onPress={() => {
            const cleaned = normalizePersonName(name);
            if (!cleaned || !account?.client || !account.userId) {
              setMessage('Enter the name riders should use.');
              return;
            }
            setBusy(true);
            void saveProfileName(account.client, account.userId, cleaned)
              .then(() => {
                account.refreshName?.(cleaned);
                setMessage('Name saved.');
                dispatch({ type: 'tab', tab: 'account' });
              })
              .catch((error: unknown) => {
                setMessage(error instanceof Error ? error.message : 'Could not save your name.');
              })
              .finally(() => setBusy(false));
          }}
        />
      </View>
    </View>
  );
}

export function LiveSafetyScreen({ dispatch, bottom, tripId }: V2Api) {
  const booking = useBooking();
  const account = useAccount();
  const [reports, setReports] = useState<PassengerReport[] | null>(null);
  const phone = supportPhone();
  const liveTripId = tripId ?? booking.trip?.tripId ?? null;

  useEffect(() => {
    if (!account?.client) {
      return;
    }
    void listMyReports(account.client)
      .then(setReports)
      .catch(() => setReports([]));
  }, [account?.client]);

  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-safety">
      <Text style={fontStyle('title', 'semibold')}>Safety</Text>
      <Text style={styles.lead}>
        Call, share, and report stay tied to a live trip. DROP does not place a fake call.
      </Text>
      {phone ? (
        <Pressable
          accessibilityRole="button"
          testID="v2-call-support"
          onPress={() => {
            const url = callUrl(phone);
            if (url) {
              void Linking.openURL(url);
            }
          }}
          style={styles.link}
        >
          <Text style={fontStyle('body', 'medium')}>Call DROP support</Text>
        </Pressable>
      ) : (
        <Text style={styles.lead} testID="v2-support-unavailable">
          A DROP support phone number is not configured on this build.
        </Text>
      )}
      {liveTripId ? (
        <Pressable
          accessibilityRole="button"
          testID="v2-report-trip"
          onPress={() => dispatch({ type: 'openReport' })}
          style={styles.link}
        >
          <Text style={fontStyle('body', 'medium')}>Report this trip</Text>
        </Pressable>
      ) : (
        <Text style={styles.lead}>Start or finish a trip to file a trip report.</Text>
      )}
      <Text style={[fontStyle('label', 'semibold'), { marginTop: 16 }]}>Your reports</Text>
      {reports == null ? <Text style={styles.lead}>Loading reports…</Text> : null}
      {reports?.length === 0 ? <Text style={styles.lead}>No reports yet.</Text> : null}
      {(reports ?? []).map((report) => (
        <View key={report.id} style={styles.tripRow}>
          <View style={styles.grow}>
            <Text style={fontStyle('body', 'semibold')}>{report.category}</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
              {report.status}
              {report.details ? ` · ${report.details}` : ''}
            </Text>
          </View>
        </View>
      ))}
      <View style={{ height: bottom }} />
    </View>
  );
}

export function LiveNotificationsScreen({ bottom }: V2Api) {
  const account = useAccount();
  const [tripUpdates, setTripUpdates] = useState(true);
  const [safetyAlerts, setSafetyAlerts] = useState(true);
  const [deviceCount, setDeviceCount] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!account?.client) {
      return;
    }
    void loadNotificationState(account.client)
      .then((state) => {
        setTripUpdates(state.tripUpdates);
        setSafetyAlerts(state.safetyAlerts);
        setDeviceCount(state.devices.length);
      })
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : 'Could not load notifications.');
      });
  }, [account?.client]);

  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-notifications">
      <Text style={fontStyle('title', 'semibold')}>Notifications</Text>
      <Text style={styles.lead}>
        Preferences are saved on your account. Push delivery is not configured, so DROP does not
        claim that a notification was sent.
      </Text>
      <Text style={styles.lead} testID="v2-push-status">
        {deviceCount > 0
          ? `${deviceCount} device token${deviceCount === 1 ? '' : 's'} stored. Delivery still depends on push credentials.`
          : 'No push token is stored. This browser or build has not registered a device.'}
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="v2-pref-trips"
        onPress={() => setTripUpdates((value) => !value)}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Trip updates: {tripUpdates ? 'On' : 'Off'}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-pref-safety"
        onPress={() => setSafetyAlerts((value) => !value)}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>
          Safety alerts: {safetyAlerts ? 'On' : 'Off'}
        </Text>
      </Pressable>
      {message ? <Text style={styles.lead}>{message}</Text> : null}
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Save preferences"
          testID="v2-save-notifications"
          onPress={() => {
            if (!account?.client) {
              setMessage('Sign in to save notification preferences.');
              return;
            }
            void saveNotificationPreferences(account.client, tripUpdates, safetyAlerts)
              .then(() => setMessage('Preferences saved. Push delivery is still not configured.'))
              .catch((error: unknown) => {
                setMessage(error instanceof Error ? error.message : 'Could not save preferences.');
              });
          }}
        />
      </View>
    </View>
  );
}

export function LiveReportScreen({ dispatch, bottom, tripId }: V2Api) {
  const booking = useBooking();
  const account = useAccount();
  const liveTripId = tripId ?? booking.trip?.tripId ?? null;
  const [category, setCategory] = useState<ReportCategory>('safety');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-report">
      <Text style={fontStyle('title', 'semibold')}>Report a trip</Text>
      <Text style={styles.lead}>
        Reports go to DROP operations. This does not call the rider or the police.
      </Text>
      {!liveTripId ? (
        <Text style={styles.lead}>There is no live trip to attach this report to.</Text>
      ) : null}
      <View style={styles.chips}>
        {REPORT_CATEGORIES.map((item) => {
          const on = category === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              testID={`v2-report-${item}`}
              onPress={() => setCategory(item)}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={fontStyle('label', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                {REPORT_CATEGORY_LABELS[item]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel="Report details"
        testID="v2-report-details"
        value={details}
        onChangeText={setDetails}
        placeholder="What happened?"
        placeholderTextColor={v2Color.textTertiary}
        multiline
        style={[styles.field, { height: 120, paddingTop: 12 }]}
      />
      {message ? <Text style={styles.lead}>{message}</Text> : null}
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Submit report"
          testID="v2-submit-report"
          loading={busy}
          onPress={() => {
            if (!account?.client || !liveTripId) {
              setMessage('A signed-in live trip is required.');
              return;
            }
            setBusy(true);
            void submitTripReport(account.client, liveTripId, category, details)
              .then(() => {
                setMessage('Report submitted.');
                dispatch({ type: 'openSafety' });
              })
              .catch((error: unknown) => {
                setMessage(error instanceof Error ? error.message : 'Could not submit the report.');
              })
              .finally(() => setBusy(false));
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: v2Color.bg,
    paddingHorizontal: v2Space.lg,
    paddingTop: 8,
  },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 8, marginBottom: 12 },
  demo: { ...fontStyle('caption', 'regular', v2Color.textTertiary), marginBottom: 12 },
  error: { ...fontStyle('body', 'medium', v2Color.danger), marginBottom: 12 },
  grow: { flex: 1 },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
    gap: 12,
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
  },
  field: {
    minHeight: v2Size.input,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    paddingHorizontal: 14,
    ...fontStyle('body', 'regular'),
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    height: v2Size.chip,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    borderWidth: 1.5,
    borderColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Color.bg,
  },
  chipOn: {
    height: v2Size.chip,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
