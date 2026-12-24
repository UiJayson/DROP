import {
  REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  passengerProfile,
  type ReportCategory,
} from '@drop/shared';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { V2Api } from '../v2/api';
import { PrimaryButton, TabBar, fontStyle } from '../v2/chrome';
import { DEMO_NOTE, fareLabel } from '../v2/flow';
import { v2Color, v2Radius, v2Size, v2Space } from '../v2/tokens';
import { mockNotifications } from './mock/data';

export function WebAccountScreen({ state, dispatch, bottom }: V2Api) {
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-account">
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={fontStyle('title', 'semibold')}>{passengerProfile.name.slice(0, 1)}</Text>
        </View>
        <View>
          <Text style={fontStyle('title', 'semibold')}>{passengerProfile.name}</Text>
          <Text style={fontStyle('body', 'regular', v2Color.textSecondary)}>
            {passengerProfile.phoneMasked}
          </Text>
        </View>
      </View>
      <Text style={styles.demo}>{DEMO_NOTE}</Text>
      <AccountLink
        label="Trip history"
        testID="v2-open-trips"
        onPress={() => dispatch({ type: 'tab', tab: 'trips' })}
      />
      <AccountLink
        label="Edit profile"
        testID="v2-edit-profile"
        onPress={() => dispatch({ type: 'openEditProfile' })}
      />
      <AccountLink
        label="Safety"
        testID="v2-open-safety"
        onPress={() => dispatch({ type: 'openSafety' })}
      />
      <AccountLink
        label="Notifications"
        testID="v2-open-notifications"
        onPress={() => dispatch({ type: 'openNotifications' })}
      />
      <AccountLink
        label="Reset demo"
        testID="v2-sign-out"
        onPress={() => dispatch({ type: 'hydrate', patch: { route: 'home', stack: [] } })}
      />
      <View style={styles.grow} />
      <TabBar tab="account" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
    </View>
  );
}

function AccountLink({
  label,
  testID,
  onPress,
}: {
  label: string;
  testID: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" testID={testID} onPress={onPress} style={styles.link}>
      <Text style={fontStyle('body', 'medium')}>{label}</Text>
    </Pressable>
  );
}

export function WebSafetyScreen({ dispatch, bottom }: V2Api) {
  return (
    <ScrollView
      pointerEvents="auto"
      style={styles.page}
      contentContainerStyle={{ paddingBottom: bottom + 16 }}
      testID="v2-screen-safety"
    >
      <Text style={fontStyle('title', 'semibold')}>Safety</Text>
      <Text style={styles.lead}>
        Call, share, and report stay labelled as demo actions. DROP does not place a call from this
        preview.
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="v2-call-support"
        onPress={() =>
          dispatch({
            type: 'notice',
            message: 'No call is placed. A support number is not configured on this demo.',
          })
        }
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Call DROP support</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="v2-report-trip"
        onPress={() => dispatch({ type: 'openReport' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Report a trip</Text>
      </Pressable>
    </ScrollView>
  );
}

export function WebNotificationsScreen({ dispatch, bottom }: V2Api) {
  const [tripUpdates, setTripUpdates] = useState(true);
  const [safetyAlerts, setSafetyAlerts] = useState(true);
  return (
    <ScrollView
      pointerEvents="auto"
      style={styles.page}
      contentContainerStyle={{ paddingBottom: bottom + 16 }}
      testID="v2-screen-notifications"
    >
      <Text style={fontStyle('title', 'semibold')}>Notifications</Text>
      <Text style={styles.lead}>
        Preferences stay on this device. Push delivery is not configured, so DROP does not claim a
        notification was sent.
      </Text>
      {mockNotifications.map((item) => (
        <View key={item.id} style={styles.note} testID={`web-note-${item.id}`}>
          <Text style={fontStyle('body', 'semibold')}>{item.title}</Text>
          <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>{item.body}</Text>
        </View>
      ))}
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
      <PrimaryButton
        label="Save preferences"
        testID="v2-save-notifications"
        onPress={() =>
          dispatch({
            type: 'notice',
            message: 'Preferences saved on this device. Push delivery is still not configured.',
          })
        }
      />
    </ScrollView>
  );
}

export function WebEditProfileScreen({ dispatch, bottom }: V2Api) {
  const [name, setName] = useState<string>(passengerProfile.name);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-edit-profile">
      <Text style={fontStyle('title', 'semibold')}>Edit profile</Text>
      <Text style={styles.lead}>
        Riders would see this name. This demo does not save an account.
      </Text>
      <TextInput
        accessibilityLabel="Full name"
        testID="v2-profile-name"
        value={name}
        onChangeText={setName}
        style={styles.field}
      />
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Save name"
          testID="v2-save-profile"
          onPress={() => {
            if (!name.trim()) {
              dispatch({ type: 'notice', message: 'Enter the name riders should use.' });
              return;
            }
            dispatch({
              type: 'notice',
              message: `Sample name “${name.trim()}” stays on this device.`,
            });
            dispatch({ type: 'tab', tab: 'account' });
          }}
        />
      </View>
    </View>
  );
}

export function WebReportScreen({ dispatch, bottom }: V2Api) {
  const [category, setCategory] = useState<ReportCategory>('safety');
  const [details, setDetails] = useState('');
  return (
    <ScrollView
      pointerEvents="auto"
      style={styles.page}
      contentContainerStyle={{ paddingBottom: bottom + 16 }}
      testID="v2-screen-report"
    >
      <Text style={fontStyle('title', 'semibold')}>Report a trip</Text>
      <Text style={styles.lead}>
        Sample reports stay on this screen. They do not reach DROP operations.
      </Text>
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
      <PrimaryButton
        label="Submit report"
        testID="v2-submit-report"
        onPress={() =>
          dispatch({
            type: 'notice',
            message: details.trim()
              ? 'Sample report recorded on this device. Ops was not notified.'
              : 'Add a short note before submitting the sample report.',
          })
        }
      />
    </ScrollView>
  );
}

export function WebTripsScreen({ state, dispatch, bottom }: V2Api) {
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-trips">
      <Text style={fontStyle('title', 'semibold')}>Trips</Text>
      <Text style={styles.lead}>Sample rides. Not a receipt and not your history.</Text>
      {state.past.map((trip) => (
        <View key={trip.id} style={styles.tripRow} testID={`v2-trip-${trip.id}`}>
          <View style={styles.grow}>
            <Text style={fontStyle('body', 'semibold')}>{trip.route}</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>{trip.when}</Text>
          </View>
          <Text style={fontStyle('body', 'semibold')}>{fareLabel(trip.fareKobo)}</Text>
        </View>
      ))}
      <View style={styles.grow} />
      <TabBar tab="trips" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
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
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 8, marginBottom: 16 },
  demo: { ...fontStyle('caption', 'regular', v2Color.textSecondary), marginBottom: 12 },
  grow: { flex: 1 },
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
    borderRadius: v2Radius.sm,
    borderWidth: 1,
    borderColor: v2Color.line,
    backgroundColor: v2Color.canvas,
    paddingHorizontal: 13,
    ...fontStyle('body', 'medium'),
  },
  note: {
    borderWidth: 1,
    borderColor: v2Color.line,
    borderRadius: v2Radius.lg,
    padding: 14,
    marginBottom: 10,
    gap: 4,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
    gap: 12,
  },
});
