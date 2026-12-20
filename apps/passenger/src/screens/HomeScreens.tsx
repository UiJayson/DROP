import { areas, canonicalPickup, formatNaira } from '@drop/shared';
import {
  Button,
  FloatingTabBar,
  GlowCard,
  IconCircleButton,
  KekeArt,
  Notice,
  Screen,
  typeStyle,
  type VantaTab,
} from '@drop/ui';
import { colors, radii, spacing, tapTarget, vanta } from '@drop/ui-tokens';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '../account';
import { useDemoPoint, useDemoShell } from '../demo/shell';
import { layout } from '../layout';
import { RideMap } from '../map/RideMap';
import { usePassenger } from '../passenger-context';

const homeCameraPadding = { top: 188, right: 112, bottom: 120, left: 32 };
/** Pull the scroll view up over the map so the booking card can overlap without clipping. */
const sheetOverlap = 64;

export function HomeScreen() {
  const { state, dispatch } = usePassenger();
  const insets = useSafeAreaInsets();
  const [safety, setSafety] = useState(false);
  const [leaveNote, setLeaveNote] = useState(false);
  const [pickingArea, setPickingArea] = useState(false);
  const area = areas[state.area];
  const demo = useDemoShell();
  const from = useDemoPoint();
  const recent = demo?.history[0];
  if (safety) {
    return (
      <Screen testID="screen-safety" padded tone="vanta">
        <View style={{ paddingTop: Math.max(insets.top, spacing.sm), gap: spacing.md, flex: 1 }}>
          <Text accessibilityRole="header" style={layout.title}>
            Safety
          </Text>
          <Text style={layout.body}>
            Share trip, call, and report sit on the trip itself. Nothing here interrupts booking.
          </Text>
          <Text style={layout.secondary}>
            Open the unified passenger app for live Account, Safety, Notifications, and trip
            history. This legacy screen does not load those records.
          </Text>
          <SignedInLine />
          <Button label="Back to booking" onPress={() => setSafety(false)} testID="close-safety" />
        </View>
      </Screen>
    );
  }

  function onTab(tab: VantaTab) {
    if (tab === 'ride') {
      demo?.close();
      dispatch({ type: 'openSearch' });
      return;
    }
    if (demo && tab === 'safety') {
      demo.open('safety');
      return;
    }
    if (demo && tab === 'account') {
      demo.open('account');
      return;
    }
    if (tab === 'home') {
      demo?.close();
      return;
    }
    if (tab === 'safety' || tab === 'account') {
      setSafety(true);
    }
  }

  return (
    <Screen testID={state.route === 'quiet' ? 'screen-quiet' : 'screen-home'} tone="vanta">
      <View style={styles.hero}>
        <RideMap
          pickup={{
            lat: from?.lat ?? canonicalPickup.lat,
            lng: from?.lng ?? canonicalPickup.lng,
            label: from?.title ?? canonicalPickup.title,
          }}
          dropoff={null}
          fallbackTitle={canonicalPickup.area}
          controlsInset={{ bottom: 80, right: 16 }}
          cameraPadding={homeCameraPadding}
          style={styles.map}
        />
        <View style={styles.koke} pointerEvents="none">
          <KekeArt width={48} glow />
        </View>
        <View
          pointerEvents="box-none"
          style={[styles.heroCopy, { paddingTop: Math.max(insets.top, 12) }]}
        >
          <View style={styles.topActions}>
            <IconCircleButton
              label="Search"
              icon="search"
              onPress={() => dispatch({ type: 'openSearch' })}
              testID="home-search"
            />
            <IconCircleButton
              label="Notifications"
              icon="bell"
              onPress={() => (demo ? demo.open('notifications') : setSafety(true))}
              testID="home-notifications"
            />
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.sheet}>
          <View style={styles.searchCard}>
            <View style={styles.fromTo}>
              <View style={styles.grow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose pickup"
                  onPress={() => dispatch({ type: 'openSearch' })}
                  style={styles.stop}
                  testID="from-stop"
                >
                  <View style={styles.dotYellow} />
                  <View>
                    <Text style={styles.fieldLabel}>From</Text>
                    <Text style={styles.fieldValue}>{from?.title ?? canonicalPickup.title}</Text>
                  </View>
                </Pressable>
                <View style={styles.rule} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Where to?"
                  onPress={() => dispatch({ type: 'openSearch' })}
                  style={styles.stop}
                  testID="where-to"
                >
                  <View style={styles.dotInk} />
                  <View>
                    <Text style={styles.fieldLabel}>To</Text>
                    <Text style={styles.fieldValue}>Where to?</Text>
                  </View>
                </Pressable>
              </View>
              <IconCircleButton
                label="Choose pickup and destination"
                icon="repeat"
                rotate={90}
                tone="ink"
                onPress={() => dispatch({ type: 'openSearch' })}
                testID="swap-stops"
              />
            </View>
            <View style={styles.metaRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Leave now"
                onPress={() => setLeaveNote(true)}
                style={styles.metaCell}
                testID="leave-now"
              >
                <Text style={styles.fieldLabel}>Now</Text>
                <Text style={styles.fieldValue}>Leave now</Text>
              </Pressable>
              <View style={styles.metaDivider} />
              <View style={styles.metaCell}>
                <Text style={styles.fieldLabel}>Your offer</Text>
                <View style={styles.offerRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Lower your offer"
                    onPress={() => dispatch({ type: 'stepFare', direction: -1 })}
                    hitSlop={8}
                  >
                    <Text style={styles.step}>–</Text>
                  </Pressable>
                  <Text style={styles.money}>{formatNaira(state.offerKobo)}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Raise your offer"
                    onPress={() => dispatch({ type: 'stepFare', direction: 1 })}
                    hitSlop={8}
                  >
                    <Text style={styles.step}>+</Text>
                  </Pressable>
                </View>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Find Keke"
              onPress={() => dispatch({ type: 'openSearch' })}
              style={styles.find}
              testID="find-keke"
            >
              <Text style={styles.findText}>Find Keke</Text>
            </Pressable>
            {leaveNote ? (
              <Notice message="Scheduled rides are not available yet. Trips leave now." />
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${area.name}. ${area.nearby} Kekes near you. Change area.`}
            onPress={() => setPickingArea((open) => !open)}
            testID="area-chip"
            style={styles.area}
          >
            <View style={styles.dotYellow} />
            <Text style={styles.areaText}>
              {area.nearby > 0 ? `${area.nearby} Kekes near you` : 'No Kekes near you'}
            </Text>
          </Pressable>
          {pickingArea ? (
            <View style={styles.areaPick}>
              <Button
                size="compact"
                label="Festac · 12"
                variant={state.area === 'festac' ? 'primary' : 'secondary'}
                onPress={() => {
                  dispatch({ type: 'setArea', area: 'festac' });
                  setPickingArea(false);
                }}
                testID="area-festac"
              />
              <Button
                size="compact"
                label="Satellite · 0"
                variant={state.area === 'satellite' ? 'primary' : 'secondary'}
                onPress={() => {
                  dispatch({ type: 'setArea', area: 'satellite' });
                  setPickingArea(false);
                }}
                testID="area-satellite"
              />
            </View>
          ) : null}

          {state.route === 'quiet' ? (
            <QuietCopy />
          ) : demo ? (
            <View style={{ gap: 12 }}>
              <Text style={styles.section}>Recent trips</Text>
              {recent ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Rebook ${recent.to}`}
                  onPress={() => dispatch({ type: 'pickPlace', id: recent.placeId })}
                  testID="rebook"
                >
                  <GlowCard contentStyle={styles.recent}>
                    <Text style={[styles.fieldLabel, { color: vanta.muted }]}>Last trip</Text>
                    <Text style={[styles.fieldValue, { color: vanta.text }]}>{recent.to}</Text>
                    <Text style={[styles.tag, { fontVariant: ['tabular-nums'] }]}>
                      From {recent.from} · {formatNaira(recent.fareKobo)}
                    </Text>
                  </GlowCard>
                </Pressable>
              ) : (
                <Text style={styles.emptyRecent} testID="recent-empty">
                  No rides yet. Finished demo trips show up here.
                </Text>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={styles.tabBar} pointerEvents="box-none">
        <FloatingTabBar active="home" accent="yellow" onChange={onTab} />
      </View>
    </Screen>
  );
}

function SignedInLine() {
  const account = useAccount();
  if (!account) {
    return null;
  }
  return (
    <>
      <Text style={layout.secondary}>Signed in as {account.phoneMask}</Text>
      <Button label="Sign out" variant="secondary" onPress={account.signOut} testID="sign-out" />
    </>
  );
}

function QuietCopy() {
  const { state, dispatch } = usePassenger();
  return (
    <View style={{ gap: spacing.sm }}>
      <Text accessibilityRole="header" style={layout.title}>
        No Kekes near you
      </Text>
      <Text style={layout.secondary}>
        Satellite Town is quiet. We can tell you when one is nearby, or you can set a destination
        and raise the fare.
      </Text>
      {state.notified ? (
        <Text style={[layout.body, { color: colors.success }]}>
          We will notify you when a Keke is nearby.
        </Text>
      ) : (
        <Button label="Notify me" onPress={() => dispatch({ type: 'notify' })} testID="notify-me" />
      )}
      <Button
        label="Set a destination"
        variant="secondary"
        onPress={() => dispatch({ type: 'openSearch' })}
        testID="quiet-destination"
      />
      <Button
        label="Back to Festac"
        variant="ghost"
        onPress={() => dispatch({ type: 'setArea', area: 'festac' })}
        testID="back-festac"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: 440,
    backgroundColor: '#FAFAFA',
    zIndex: 0,
  },
  map: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
  },
  scroll: {
    flex: 1,
    marginTop: -sheetOverlap,
  },
  koke: {
    position: 'absolute',
    left: 16,
    bottom: 56,
    zIndex: 2,
  },
  heroCopy: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: spacing.gutter,
    zIndex: 3,
  },
  tabBar: {
    zIndex: 5,
  },
  topActions: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignSelf: 'flex-end',
  },
  tag: {
    color: vanta.muted,
    ...typeStyle('caption'),
    marginTop: 6,
    maxWidth: 230,
  },
  sheet: {
    paddingHorizontal: spacing.gutter,
    gap: spacing.md,
  },
  emptyRecent: {
    color: vanta.muted,
    ...typeStyle('caption'),
  },
  searchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.sheet,
    padding: spacing.md,
    gap: spacing.sm,
  },
  fromTo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  grow: { flex: 1, gap: 8 },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  dotYellow: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: vanta.yellow,
  },
  dotInk: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: vanta.ink,
  },
  fieldLabel: {
    color: '#6B6B72',
    ...typeStyle('caption'),
  },
  fieldValue: {
    color: vanta.ink,
    ...typeStyle('headline'),
  },
  money: {
    color: vanta.ink,
    ...typeStyle('title'),
    fontVariant: ['tabular-nums'],
  },
  rule: {
    marginLeft: 20,
    borderTopWidth: 1,
    borderColor: '#E6E6E8',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: '#E6E6E8',
    paddingTop: 12,
  },
  metaCell: { flex: 1, gap: 2 },
  metaDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: '#E6E6E8',
    marginHorizontal: 12,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  step: {
    color: vanta.ink,
    ...typeStyle('title'),
    minWidth: 24,
    textAlign: 'center',
  },
  find: {
    alignSelf: 'center',
    backgroundColor: colors.bg,
    borderRadius: radii.pill,
    minHeight: tapTarget.minPt,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findText: {
    color: colors.textPrimary,
    ...typeStyle('button'),
  },
  area: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    minHeight: 44,
  },
  areaText: {
    color: vanta.text,
    ...typeStyle('label'),
  },
  areaPick: {
    flexDirection: 'row',
    gap: 8,
  },
  section: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  recent: {
    gap: 4,
  },
});
