import {
  areas,
  formatNaira,
  pickup,
  placeById,
  quoteForPlace,
  rebookPlaceId,
} from '@drop/shared';
import { bodyText, displayText } from '@drop/ui';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '../account';
import { useBooking } from '../booking';
import { ScalePress } from '../components/ScalePress';
import { usePassenger } from '../passenger-context';
import { vanta } from '../theme';

type HomeTab = 'home' | 'safety' | 'account';

export function HomeScreen() {
  const { state, dispatch } = usePassenger();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<HomeTab>('home');
  const [pickingArea, setPickingArea] = useState(false);
  const area = areas[state.area];
  const quiet = state.route === 'quiet';
  const screenTestID = tab === 'safety' ? 'screen-safety' : quiet ? 'screen-quiet' : 'screen-home';

  return (
    <View style={styles.screen} testID={screenTestID}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 16) + 8, paddingBottom: 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'home' ? (
          <>
            <View style={styles.headerRow}>
              <Text style={styles.wordmark}>DROP</Text>
              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Where to?"
                  onPress={() => dispatch({ type: 'openSearch' })}
                  style={styles.iconButton}
                  testID="where-to"
                >
                  <Ionicons name="search" size={18} color={vanta.text} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Safety"
                  onPress={() => setTab('safety')}
                  style={styles.iconButton}
                  testID="safety"
                >
                  <Ionicons name="notifications-outline" size={18} color={vanta.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.greeting}>
              <Text accessibilityRole="header" style={styles.greetingLine}>
                A Keke to yourself
              </Text>
              <Text style={styles.greetingSub}>Cash to the rider. {area.name}.</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${area.name}. ${area.nearby} Kekes near you. Change area.`}
              onPress={() => setPickingArea((open) => !open)}
              style={styles.areaChip}
              testID="area-chip"
            >
              <Text style={styles.areaChipText}>
                {area.name}
                {'  ·  '}
                {area.nearby > 0 ? `${area.nearby} Kekes near you` : 'No Kekes near you'}
              </Text>
            </Pressable>

            {pickingArea ? (
              <View style={styles.areaRow}>
                <AreaOption
                  label={`Festac · ${areas.festac.nearby}`}
                  active={state.area === 'festac'}
                  testID="area-festac"
                  onPress={() => {
                    dispatch({ type: 'setArea', area: 'festac' });
                    setPickingArea(false);
                  }}
                />
                <AreaOption
                  label={`Satellite · ${areas.satellite.nearby}`}
                  active={state.area === 'satellite'}
                  testID="area-satellite"
                  onPress={() => {
                    dispatch({ type: 'setArea', area: 'satellite' });
                    setPickingArea(false);
                  }}
                />
              </View>
            ) : null}

            {quiet ? <QuietCopy /> : <BookingStack />}
          </>
        ) : tab === 'safety' ? (
          <SafetyPanel onClose={() => setTab('home')} />
        ) : (
          <AccountPanel />
        )}
      </ScrollView>

      <View style={[styles.navWrap, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <View style={styles.nav}>
          <NavItem
            label="Home"
            icon="home"
            active={tab === 'home'}
            onPress={() => setTab('home')}
            testID="nav-home"
          />
          <NavItem
            label="Safety"
            icon="shield-outline"
            active={tab === 'safety'}
            onPress={() => setTab('safety')}
            testID="nav-safety"
          />
          <NavItem
            label="Account"
            icon="person-outline"
            active={tab === 'account'}
            onPress={() => setTab('account')}
            testID="nav-account"
          />
        </View>
      </View>
    </View>
  );
}

function BookingStack() {
  const { dispatch } = usePassenger();
  const booking = useBooking();
  const shoprite = placeById(rebookPlaceId);
  const shopriteQuote = quoteForPlace(rebookPlaceId);
  const mile2 = placeById('mile2');
  const mile2Quote = quoteForPlace('mile2');

  return (
    <>
      <View style={styles.routeCard}>
        <View style={styles.routeBlock}>
          <View style={styles.rail}>
            <View style={styles.railDot} />
            <View style={styles.railLine} />
            <View style={[styles.railDot, styles.railDotEnd]} />
          </View>
          <View style={styles.routeCopy}>
            <Text style={styles.routeLabel}>From</Text>
            <Text style={styles.routeValue}>23rd Road</Text>
            <Text style={styles.routeMeta}>{pickup.area} · sample pickup</Text>
            <View style={styles.routeGap} />
            <Text style={styles.routeLabel}>To</Text>
            <ScalePress
              accessibilityLabel="Set destination"
              onPress={() => dispatch({ type: 'openSearch' })}
              style={styles.toPress}
              testID="to-card"
            >
              <Text style={styles.routeValue}>Choose</Text>
              <Text style={styles.routeMeta}>Set destination</Text>
            </ScalePress>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change destination"
            onPress={() => dispatch({ type: 'openSearch' })}
            style={styles.swap}
          >
            <Ionicons name="swap-vertical" size={16} color={vanta.text} />
          </Pressable>
        </View>

        <View style={styles.routeDivider} />

        <View style={styles.detailRow}>
          <View style={styles.detailCell}>
            <Ionicons name="storefront-outline" size={16} color={vanta.text} />
            <View style={styles.detailCopy}>
              <Text style={styles.routeLabel}>Pickup note</Text>
              <Text style={styles.detailValue} numberOfLines={2}>
                {pickup.note}
              </Text>
            </View>
          </View>
          <View style={styles.detailRule} />
          <View style={styles.detailCell}>
            <Ionicons name="person-outline" size={16} color={vanta.text} />
            <View style={styles.detailCopy}>
              <Text style={styles.routeLabel}>Riding</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                For me · cash
              </Text>
            </View>
          </View>
        </View>

        <ScalePress
          accessibilityLabel="Search destinations"
          onPress={() => dispatch({ type: 'openSearch' })}
          style={styles.searchButton}
          testID="home-search"
        >
          <Text style={styles.searchButtonLabel}>Search</Text>
        </ScalePress>
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Sample trips</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all destinations"
          onPress={() => dispatch({ type: 'openSearch' })}
        >
          <Text style={styles.seeAll}>See all</Text>
        </Pressable>
      </View>
      <Text style={styles.routeMeta}>
        {booking.enabled
          ? 'Shortcuts to a fare. Your completed trips are not listed here yet.'
          : 'Demo only. These are not your trips.'}
      </Text>

      <View style={styles.rideRow}>
        {shoprite && shopriteQuote ? (
          <PlaceCard
            title="Shoprite"
            detail={shoprite.detail}
            price={formatNaira(shopriteQuote.midpointKobo)}
            foot={booking.enabled ? 'Fare' : 'Demo'}
            accessibilityLabel={`Sample trip to ${shoprite.name}`}
            onPress={() => dispatch({ type: 'rebook' })}
            testID="rebook"
          />
        ) : null}
        {mile2 && mile2Quote ? (
          <PlaceCard
            title="Mile 2"
            detail={mile2.detail}
            price={formatNaira(mile2Quote.midpointKobo)}
            foot={booking.enabled ? 'Fare' : 'Demo'}
            accessibilityLabel={`Sample trip to ${mile2.name}`}
            onPress={() => dispatch({ type: 'pickPlace', id: 'mile2' })}
            testID="ride-mile2"
          />
        ) : null}
      </View>
    </>
  );
}

function PlaceCard({
  title,
  detail,
  price,
  foot,
  accessibilityLabel,
  onPress,
  testID,
}: {
  title: string;
  detail: string;
  price: string;
  foot: string;
  accessibilityLabel: string;
  onPress: () => void;
  testID: string;
}) {
  return (
    <ScalePress
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.rideCard}
      testID={testID}
    >
      <Text style={styles.rideBadge}>{foot}</Text>
      <Text style={styles.rideName} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.rideFoot} numberOfLines={2}>
        {detail}
      </Text>
      <Text style={styles.ridePrice}>{price}</Text>
    </ScalePress>
  );
}

function QuietCopy() {
  const { state, dispatch } = usePassenger();
  return (
    <View style={styles.quietCard}>
      <Text accessibilityRole="header" style={styles.quietTitle}>
        No Kekes near you
      </Text>
      <Text style={styles.quietBody}>
        Satellite Town is quiet. We can tell you when one is nearby, or you can set a destination
        and raise the fare.
      </Text>
      {state.notified ? (
        <Text style={styles.quietNotified}>We will notify you when a Keke is nearby.</Text>
      ) : (
        <ScalePress
          accessibilityLabel="Notify me"
          onPress={() => dispatch({ type: 'notify' })}
          style={styles.goldButton}
          testID="notify-me"
        >
          <Text style={styles.goldButtonLabel}>Notify me</Text>
        </ScalePress>
      )}
      <ScalePress
        accessibilityLabel="Set a destination"
        onPress={() => dispatch({ type: 'openSearch' })}
        style={styles.quietSecondary}
        testID="quiet-destination"
      >
        <Text style={styles.quietSecondaryLabel}>Set a destination</Text>
      </ScalePress>
      <ScalePress
        accessibilityLabel="Back to Festac"
        onPress={() => dispatch({ type: 'setArea', area: 'festac' })}
        style={styles.quietGhost}
        testID="back-festac"
      >
        <Text style={styles.quietGhostLabel}>Back to Festac</Text>
      </ScalePress>
    </View>
  );
}

function SafetyPanel({ onClose }: { onClose: () => void }) {
  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.panelTitle}>
        Safety
      </Text>
      <Text style={styles.quietBody}>
        Share trip, call, and report sit on the trip itself. Nothing here interrupts booking.
      </Text>
      <ScalePress
        accessibilityLabel="Back to booking"
        onPress={onClose}
        style={styles.goldButton}
        testID="close-safety"
      >
        <Text style={styles.goldButtonLabel}>Back to booking</Text>
      </ScalePress>
    </View>
  );
}

function AccountPanel() {
  const account = useAccount();
  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.panelTitle}>
        Account
      </Text>
      {account ? (
        <>
          <Text style={styles.quietBody}>Signed in as {account.phoneMask}</Text>
          <ScalePress
            accessibilityLabel="Sign out"
            onPress={account.signOut}
            style={styles.quietSecondary}
            testID="sign-out"
          >
            <Text style={styles.quietSecondaryLabel}>Sign out</Text>
          </ScalePress>
        </>
      ) : (
        <Text style={styles.quietBody}>
          Preview mode. No text is sent, and trips on this screen are a demo.
        </Text>
      )}
    </View>
  );
}

function AreaOption({
  label,
  active,
  onPress,
  testID,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <ScalePress
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.areaOption, active && styles.areaOptionActive]}
      testID={testID}
    >
      <Text style={[styles.areaOptionLabel, active && styles.areaOptionLabelActive]}>{label}</Text>
    </ScalePress>
  );
}

function NavItem({
  label,
  icon,
  active,
  onPress,
  testID,
}: {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  active: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.navItem, active && styles.navItemActive]}
      testID={testID}
    >
      <Ionicons name={icon} size={18} color={active ? vanta.onGold : vanta.text} />
      {active ? <Text style={styles.navItemLabel}>{label}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: vanta.bg },
  fill: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmark: {
    color: vanta.text,
    ...displayText(28),
  },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: vanta.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: { gap: 4 },
  greetingLine: {
    color: vanta.text,
    ...displayText(26),
  },
  greetingSub: {
    color: vanta.muted,
    fontSize: 15,
    lineHeight: 21,
    ...bodyText('500'),
  },
  areaChip: { minHeight: 44, justifyContent: 'center' },
  areaChipText: {
    color: vanta.muted,
    fontSize: 13,
    lineHeight: 18,
    ...bodyText('600'),
  },
  areaRow: { flexDirection: 'row', gap: 8 },
  areaOption: {
    flexGrow: 1,
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: vanta.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  areaOptionActive: { backgroundColor: vanta.gold },
  areaOptionLabel: { color: vanta.text, fontSize: 14, lineHeight: 18, ...bodyText('600') },
  areaOptionLabelActive: { color: vanta.onGold },
  routeCard: {
    backgroundColor: vanta.panel,
    borderWidth: 1,
    borderColor: vanta.line,
    borderRadius: 28,
    padding: 16,
    gap: 14,
  },
  routeBlock: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  rail: { width: 14, alignItems: 'center', paddingTop: 4 },
  railDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: vanta.gold,
  },
  railDotEnd: { backgroundColor: vanta.text },
  railLine: { width: 1, flex: 1, minHeight: 36, backgroundColor: vanta.line, marginVertical: 4 },
  routeCopy: { flex: 1 },
  routeLabel: {
    color: vanta.muted,
    fontSize: 12,
    lineHeight: 16,
    ...bodyText('500'),
  },
  routeValue: {
    color: vanta.text,
    fontSize: 18,
    lineHeight: 24,
    ...bodyText('700'),
  },
  routeMeta: {
    color: vanta.muted,
    fontSize: 13,
    lineHeight: 18,
    ...bodyText('500'),
  },
  routeGap: { height: 12 },
  toPress: { alignSelf: 'flex-start' },
  swap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: vanta.card,
    borderWidth: 1,
    borderColor: vanta.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  routeDivider: { height: 1, backgroundColor: vanta.line },
  detailRow: { flexDirection: 'row', alignItems: 'center' },
  detailCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  detailCopy: { flex: 1 },
  detailRule: { width: 1, alignSelf: 'stretch', backgroundColor: vanta.line, marginHorizontal: 8 },
  detailValue: {
    color: vanta.text,
    fontSize: 13,
    lineHeight: 18,
    ...bodyText('600'),
  },
  searchButton: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: vanta.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonLabel: {
    color: vanta.onGold,
    fontSize: 16,
    lineHeight: 21,
    ...bodyText('600'),
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: vanta.text,
    ...displayText(18),
  },
  seeAll: {
    color: vanta.gold,
    fontSize: 14,
    lineHeight: 18,
    ...bodyText('600'),
  },
  rideRow: { flexDirection: 'row', gap: 10 },
  rideCard: {
    flex: 1,
    backgroundColor: vanta.card,
    borderRadius: 22,
    padding: 12,
    gap: 6,
    minHeight: 132,
  },
  rideTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: vanta.cardRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: vanta.text, fontSize: 14, lineHeight: 18, ...bodyText('700') },
  rideIdentity: { flex: 1 },
  rideName: { color: vanta.text, fontSize: 14, lineHeight: 18, ...bodyText('700') },
  rideRating: { color: vanta.gold, fontSize: 12, lineHeight: 16, ...bodyText('600') },
  rideBadge: {
    color: vanta.gold,
    fontSize: 11,
    lineHeight: 14,
    ...bodyText('700'),
  },
  rideRoute: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  rideTrack: { flex: 1, alignItems: 'center' },
  rideTime: { color: vanta.text, fontSize: 12, lineHeight: 16, ...bodyText('600') },
  ridePrice: { color: vanta.text, fontSize: 18, lineHeight: 24, ...bodyText('700') },
  rideFoot: { color: vanta.muted, fontSize: 12, lineHeight: 16, ...bodyText('500') },
  quietCard: {
    backgroundColor: vanta.card,
    borderRadius: 28,
    padding: 18,
    gap: 12,
  },
  quietTitle: { color: vanta.text, ...displayText(22) },
  quietBody: { color: vanta.muted, fontSize: 15, lineHeight: 21, ...bodyText('500') },
  quietNotified: { color: '#7DDEA8', fontSize: 15, lineHeight: 21, ...bodyText('600') },
  goldButton: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: vanta.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldButtonLabel: { color: vanta.onGold, fontSize: 16, lineHeight: 21, ...bodyText('700') },
  quietSecondary: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: vanta.cardRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietSecondaryLabel: { color: vanta.text, fontSize: 16, lineHeight: 21, ...bodyText('600') },
  quietGhost: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  quietGhostLabel: { color: vanta.muted, fontSize: 15, lineHeight: 20, ...bodyText('600') },
  panel: {
    backgroundColor: vanta.card,
    borderRadius: 28,
    padding: 18,
    gap: 12,
    marginTop: 8,
  },
  panelTitle: {
    color: vanta.text,
    ...displayText(26),
  },
  navWrap: {
    alignItems: 'center',
    paddingTop: 8,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#141416',
    borderRadius: 999,
    padding: 6,
  },
  navItem: {
    minWidth: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
  },
  navItemActive: { backgroundColor: vanta.gold },
  navItemLabel: { color: vanta.onGold, fontSize: 14, lineHeight: 18, ...bodyText('700') },
});
