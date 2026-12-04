import { formatNaira, phoneFromNational } from '@drop/shared';
import {
  Button,
  Field,
  Header,
  InitialAvatar,
  KekeGlyph,
  ListGroup,
  ListRow,
  Notice,
  Screen,
  SectionLabel,
  typeStyle,
} from '@drop/ui';
import { colors, spacing } from '@drop/ui-tokens';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout } from '../layout';
import { usePassenger } from '../passenger-context';
import { useDemoShell } from './shell';
import type { DemoData, DemoTrip, DemoUser } from './store';

export function ProfileScreen({ data }: { data: DemoData }) {
  const shell = useDemoShell();
  const insets = useSafeAreaInsets();
  const user = data.user;
  return (
    <Screen testID="screen-profile">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Profile" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <View style={styles.identity}>
          <InitialAvatar letter={(user?.name ?? 'G').slice(0, 1).toUpperCase()} size={64} />
          <View style={layout.grow}>
            <Text style={layout.title}>{user?.name ?? 'Guest'}</Text>
            <Text style={layout.label}>{user?.phoneMask ?? 'Demo profile'}</Text>
          </View>
        </View>
        <ListGroup>
          <ListRow
            label="Edit name"
            value={user?.name}
            onPress={() => shell?.open('editProfile')}
            testID="open-edit-profile"
          />
          <ListRow
            label="Ride history"
            value={String(data.history.length)}
            onPress={() => shell?.open('history')}
            testID="open-history"
          />
          <ListRow label="Safety" onPress={() => shell?.open('safety')} testID="open-safety" />
          <ListRow
            label="Settings"
            onPress={() => shell?.open('settings')}
            testID="open-settings"
          />
        </ListGroup>
        <Text style={layout.footnote}>
          This profile stays on this phone. It is not an account on a DROP server.
        </Text>
      </ScrollView>
    </Screen>
  );
}

export function EditProfileScreen({
  user,
  onSave,
}: {
  user: DemoUser;
  onSave: (name: string) => void;
}) {
  const shell = useDemoShell();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState<string | null>(null);
  return (
    <Screen testID="screen-edit-profile">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Edit name" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <Text style={layout.secondary}>
          This is the name riders see in the demo. It is saved only on this phone.
        </Text>
        <Field
          label="Your name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setError(null);
          }}
          placeholder="Ada Okonkwo"
          testID="edit-name-input"
        />
        {error ? <Notice message={error} /> : null}
        <Button
          label="Save name"
          onPress={() => {
            if (name.trim().length < 2) {
              setError('Enter the name riders should use.');
              return;
            }
            onSave(name.trim());
            shell?.open('account');
          }}
          testID="save-profile-name"
        />
      </ScrollView>
    </Screen>
  );
}

export function NotificationsScreen() {
  const shell = useDemoShell();
  const insets = useSafeAreaInsets();
  return (
    <Screen testID="screen-notifications">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Notifications" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <View style={styles.empty}>
          <View style={styles.emptyMark}>
            <KekeGlyph size={28} color={colors.textSecondary} />
          </View>
          <Text style={[layout.secondary, styles.emptyText]}>
            No notifications yet. Demo mode does not send push alerts or SMS.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

export function HistoryScreen({ trips }: { trips: DemoTrip[] }) {
  const shell = useDemoShell();
  const insets = useSafeAreaInsets();
  return (
    <Screen testID="screen-history">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Ride history" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        {trips.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyMark}>
              <KekeGlyph size={28} color={colors.textSecondary} />
            </View>
            <Text style={[layout.secondary, styles.emptyText]}>
              No rides yet. A finished demo trip will show up here.
            </Text>
          </View>
        ) : (
          <ListGroup>
            {trips.map((trip) => (
              <Pressable
                key={trip.id}
                accessibilityRole="button"
                accessibilityLabel={`Open ${trip.to}`}
                onPress={() => shell?.open('tripDetail', trip.id)}
                style={({ pressed }) => [styles.trip, pressed && styles.tripPressed]}
                testID={`history-${trip.id}`}
              >
                <View style={[layout.grow, { gap: 2 }]}>
                  <Text style={layout.headline} numberOfLines={1}>
                    {trip.to}
                  </Text>
                  <Text style={layout.label} numberOfLines={1}>
                    From {trip.from}
                  </Text>
                  <Text style={layout.footnote}>
                    {trip.when} · {trip.rider} ·{' '}
                    {trip.stars === 0 ? 'Not rated' : `${trip.stars} stars`}
                  </Text>
                </View>
                <Text style={styles.fare}>{formatNaira(trip.fareKobo)}</Text>
              </Pressable>
            ))}
          </ListGroup>
        )}
      </ScrollView>
    </Screen>
  );
}

export function TripDetailScreen({ trip }: { trip: DemoTrip }) {
  const shell = useDemoShell();
  const { dispatch } = usePassenger();
  const insets = useSafeAreaInsets();
  const [note, setNote] = useState<string | null>(null);
  return (
    <Screen testID="screen-trip-detail">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Trip" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <Text accessibilityRole="header" style={layout.title}>
          {trip.to}
        </Text>
        <Text style={layout.secondary}>
          From {trip.from} · {trip.when}
        </Text>
        <ListGroup>
          <ListRow label="Rider" value={trip.rider} chevron={false} />
          <ListRow label="Fare" value={formatNaira(trip.fareKobo)} chevron={false} />
          <ListRow
            label="Rating"
            value={trip.stars === 0 ? 'Not rated' : `${trip.stars} stars`}
            chevron={false}
          />
        </ListGroup>
        {note ? <Notice message={note} /> : null}
        <Button
          label="Rebook this trip"
          onPress={() => {
            dispatch({ type: 'pickPlace', id: trip.placeId });
            shell?.close();
          }}
          testID="rebook-trip"
        />
        <Button
          label="Report issue"
          variant="secondary"
          onPress={() =>
            setNote('Reporting needs a live DROP account. Nothing was sent from this demo.')
          }
          testID="report-trip"
        />
      </ScrollView>
    </Screen>
  );
}

export function SettingsScreen({
  data,
  onReset,
  onSignOut,
}: {
  data: DemoData;
  onReset: () => void;
  onSignOut: () => void;
}) {
  const shell = useDemoShell();
  const insets = useSafeAreaInsets();
  const [confirm, setConfirm] = useState(false);
  return (
    <Screen testID="screen-settings">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Settings" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <SectionLabel>Demo data</SectionLabel>
        <Text style={layout.secondary}>
          Preferences, the demo profile, the trip in progress, and ride history are stored on this
          phone.
        </Text>
        <ListGroup>
          <ListRow label="Saved rides" value={String(data.history.length)} />
          <ListRow
            label={confirm ? 'Confirm reset' : 'Reset demo data'}
            tone="danger"
            chevron={false}
            onPress={() => {
              if (!confirm) {
                setConfirm(true);
                return;
              }
              onReset();
            }}
            testID="reset-demo"
          />
        </ListGroup>
        {confirm ? (
          <Notice message="This clears the demo profile, history, and any trip in progress." />
        ) : null}
        <ListGroup>
          <ListRow
            label="Sign out"
            chevron={false}
            onPress={onSignOut}
            testID="settings-sign-out"
          />
        </ListGroup>
      </ScrollView>
    </Screen>
  );
}

export function SafetyScreen({
  trustedName,
  trustedPhone,
  onSave,
}: {
  trustedName: string;
  trustedPhone: string;
  onSave: (name: string, phone: string) => void;
}) {
  const shell = useDemoShell();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(trustedName);
  const [phone, setPhone] = useState(trustedPhone);
  const [note, setNote] = useState<string | null>(null);
  return (
    <Screen testID="screen-safety">
      <View style={{ paddingTop: Math.max(insets.top, spacing.sm) }}>
        <Header title="Safety" onBack={() => shell?.backPanel()} />
      </View>
      <ScrollView
        contentContainerStyle={[layout.bodyPad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <Text style={layout.secondary}>
          Share, call, and report sit on an active trip. A trusted contact is saved only on this
          phone.
        </Text>
        <Field
          label="Trusted contact"
          value={name}
          onChangeText={setName}
          placeholder="Name"
          testID="trusted-name"
        />
        <Field
          label="Their mobile"
          value={phone}
          onChangeText={setPhone}
          placeholder="801 234 5678"
          testID="trusted-phone"
        />
        <Button
          label="Save contact"
          onPress={() => {
            if (phone.trim() && !phoneFromNational(phone)) {
              setNote('Enter a valid Nigerian mobile number, or leave it blank.');
              return;
            }
            onSave(name.trim(), phone.trim());
            setNote(
              name.trim() ? `${name.trim()} is saved on this phone.` : 'Trusted contact cleared.',
            );
          }}
          testID="save-trusted"
        />
        <ListGroup>
          <ListRow
            label="Share trip details"
            onPress={() =>
              setNote(
                'Demo share. A real trip would send the rider name, plate, and ETA to your trusted contact.',
              )
            }
            testID="share-safety"
          />
          <ListRow
            label="Emergency 112"
            tone="danger"
            onPress={() =>
              setNote('Demo only. This does not place a call. In an emergency, dial 112.')
            }
            testID="emergency"
          />
        </ListGroup>
        {note ? <Notice message={note} /> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  trip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 72,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },
  emptyMark: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
    maxWidth: 260,
  },
  tripPressed: {
    backgroundColor: colors.surface2,
  },
  fare: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
    fontVariant: ['tabular-nums'],
  },
});
