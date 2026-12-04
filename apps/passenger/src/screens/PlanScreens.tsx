import { filterPlaces, formatNaira, pickup, placeById, quoteForPlace } from '@drop/shared';
import { Ionicons } from '@expo/vector-icons';
import {
  bodyText,
  Button,
  ChoiceRow,
  displayText,
  FareStepper,
  Field,
  MapCanvas,
  Notice,
  Screen,
} from '@drop/ui';
import { colors, spacing } from '@drop/ui-tokens';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBooking } from '../booking';
import { ScalePress } from '../components/ScalePress';
import { layout } from '../layout';
import { usePassenger } from '../passenger-context';
import { ref, refRadii } from '../theme';

type SearchPlace = {
  id: string;
  name: string;
  detail: string;
  distanceM: number;
  restricted: boolean;
};

export function SearchScreen() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const results: readonly SearchPlace[] = booking.enabled
    ? booking.results.map((place) => ({
        id: place.id,
        name: place.name,
        detail: place.detail,
        distanceM: 0,
        restricted: false,
      }))
    : filterPlaces(state.query);
  const querying = state.query.trim().length > 0;
  const featured = !querying && results.length >= 2 ? results.slice(0, 2) : [];
  const listed = featured.length ? [] : results;

  function pickPlace(id: string) {
    if (!booking.enabled) {
      dispatch({ type: 'pickPlace', id });
      return;
    }
    void booking.pick(id).then((priced) => {
      if (priced) {
        dispatch({
          type: 'armLiveFare',
          offerKobo: priced.midpointKobo,
          minKobo: priced.minKobo,
        });
      }
    });
  }

  return (
    <View style={searchStyles.screen} testID="screen-search">
      <View style={searchStyles.mapArea}>
        <LightMap />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => dispatch({ type: 'back' })}
          style={[searchStyles.backButton, { top: Math.max(insets.top, 12) }]}
        >
          <Ionicons name="chevron-back" size={22} color={ref.textPrimary} />
        </Pressable>
      </View>

      <View style={[searchStyles.sheet, { paddingBottom: 108 + insets.bottom }]}>
        <Text accessibilityRole="header" style={searchStyles.title}>
          What do you want?
        </Text>
        <View style={searchStyles.searchField}>
          <Ionicons name="search" size={18} color={ref.textSecondary} />
          <TextInput
            accessibilityLabel="Destination"
            value={state.query}
            onChangeText={(query) => {
              dispatch({ type: 'search', query });
              booking.setQuery(query);
            }}
            placeholder="Search destination"
            placeholderTextColor={ref.textSecondary}
            autoFocus={false}
            testID="destination-search"
            style={searchStyles.searchInput}
          />
        </View>
        {state.notice ? (
          <Text style={searchStyles.notice} accessibilityRole="alert">
            {state.notice}
          </Text>
        ) : null}
        {booking.error ? (
          <Text style={searchStyles.notice} accessibilityRole="alert">
            {booking.error}
          </Text>
        ) : null}
        {booking.enabled ? (
          <Text style={searchStyles.hint}>
            Pickup: {booking.pickupLabel}. Type 3 letters to search Google Maps.
          </Text>
        ) : querying ? (
          <Text style={searchStyles.hint}>Matches</Text>
        ) : null}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={searchStyles.results}
        >
          {results.length === 0 ? (
            <Text style={searchStyles.empty}>
              {booking.enabled
                ? 'No matches yet. Try Ikeja City Mall, or a landmark nearby.'
                : 'No matches. Try a landmark such as Shoprite gate or Mile 2.'}
            </Text>
          ) : (
            <>
              {featured.length === 2 ? (
                <View style={searchStyles.featuredRow}>
                  {featured.map((place, index) => (
                    <View key={place.id} style={searchStyles.featuredSlot}>
                      <ScalePress
                        accessibilityLabel={`${place.name}, ${place.detail}`}
                        onPress={() => pickPlace(place.id)}
                        style={searchStyles.featuredCard}
                        testID={`place-${place.id}`}
                      >
                        <Ionicons
                          name={index === 0 ? 'storefront-outline' : 'navigate-outline'}
                          size={22}
                          color={ref.textPrimary}
                        />
                        <Text style={searchStyles.featuredLabel} numberOfLines={2}>
                          {place.name}
                        </Text>
                      </ScalePress>
                    </View>
                  ))}
                </View>
              ) : null}
              {listed.map((place) => (
                <Pressable
                  key={place.id}
                  accessibilityRole="button"
                  accessibilityLabel={
                    place.restricted
                      ? `${place.name}, restricted`
                      : `${place.name}, ${place.detail}`
                  }
                  onPress={() => pickPlace(place.id)}
                  style={searchStyles.placeRow}
                  testID={`place-${place.id}`}
                >
                  <View style={searchStyles.placeIcon}>
                    <Ionicons name="location-outline" size={18} color={colors.info} />
                  </View>
                  <View style={searchStyles.placeCopy}>
                    <Text style={searchStyles.placeName}>{place.name}</Text>
                    <Text style={searchStyles.placeDetail}>{place.detail}</Text>
                  </View>
                  <Text
                    style={place.restricted ? searchStyles.placeRestricted : searchStyles.placeMeta}
                  >
                    {place.restricted
                      ? 'Restricted'
                      : booking.enabled
                        ? 'Map'
                        : `${(place.distanceM / 1000).toFixed(1)} km`}
                  </Text>
                </Pressable>
              ))}
            </>
          )}
        </ScrollView>
      </View>

      <View style={[searchStyles.navWrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={searchStyles.nav}>
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Home"
            accessibilityState={{ selected: true }}
            onPress={() => dispatch({ type: 'back' })}
            style={[searchStyles.navItem, searchStyles.navItemActive]}
            testID="nav-home"
          >
            <Ionicons name="home" size={18} color={ref.onAccent} />
            <Text style={searchStyles.navItemLabel}>Home</Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Safety"
            onPress={() => dispatch({ type: 'back' })}
            style={searchStyles.navItem}
          >
            <Ionicons name="shield-outline" size={18} color={ref.textPrimary} />
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Account"
            onPress={() => dispatch({ type: 'back' })}
            style={searchStyles.navItem}
          >
            <Ionicons name="person-outline" size={18} color={ref.textPrimary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function LightMap() {
  return (
    <View
      accessibilityLabel="Map near Festac Town. 12 Kekes nearby."
      style={searchStyles.map}
      testID="map-placeholder"
    >
      <View style={[searchStyles.block, { top: '8%', left: '10%', width: '28%', height: '22%' }]} />
      <View style={[searchStyles.block, { top: '6%', left: '46%', width: '22%', height: '18%' }]} />
      <View
        style={[searchStyles.block, { top: '14%', left: '74%', width: '18%', height: '26%' }]}
      />
      <View
        style={[searchStyles.block, { top: '38%', left: '18%', width: '24%', height: '20%' }]}
      />
      <View
        style={[searchStyles.block, { top: '42%', left: '52%', width: '30%', height: '16%' }]}
      />
      <View style={[searchStyles.roadH, { top: '34%' }]} />
      <View style={[searchStyles.roadV, { left: '42%' }]} />
      <View style={searchStyles.pin} />
    </View>
  );
}

const searchStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ref.bg },
  mapArea: { flex: 1, minHeight: 220 },
  map: {
    flex: 1,
    backgroundColor: ref.fieldMap,
    overflow: 'hidden',
  },
  block: {
    position: 'absolute',
    backgroundColor: '#182430',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(119,149,200,0.28)',
  },
  roadH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 18,
    backgroundColor: '#1C2C3A',
  },
  roadV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 18,
    backgroundColor: '#1C2C3A',
  },
  pin: {
    position: 'absolute',
    top: '46%',
    left: '46%',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.info,
    borderWidth: 3,
    borderColor: colors.surface1,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ref.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    marginTop: -28,
    backgroundColor: ref.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 12,
    minHeight: 340,
  },
  title: {
    color: ref.textPrimary,
    ...displayText(26),
  },
  searchField: {
    minHeight: 52,
    borderRadius: refRadii.field,
    backgroundColor: ref.bg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  searchInput: {
    flex: 1,
    color: ref.textPrimary,
    fontSize: 15,
    lineHeight: 20,
    ...bodyText('500'),
    paddingVertical: 12,
  },
  hint: {
    color: ref.textBody,
    fontSize: 13,
    lineHeight: 18,
    ...bodyText('500'),
  },
  notice: {
    color: ref.danger,
    fontSize: 14,
    lineHeight: 19,
    ...bodyText('500'),
  },
  results: { gap: 10, paddingBottom: 8 },
  empty: {
    color: ref.textBody,
    fontSize: 15,
    lineHeight: 21,
    ...bodyText('500'),
  },
  featuredRow: { flexDirection: 'row', gap: 10 },
  featuredSlot: { flex: 1 },
  featuredCard: {
    minHeight: 56,
    borderRadius: refRadii.card,
    backgroundColor: ref.bg,
    borderWidth: 1,
    borderColor: ref.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
  },
  featuredLabel: {
    flex: 1,
    color: ref.textPrimary,
    fontSize: 14,
    lineHeight: 18,
    ...bodyText('600'),
  },
  placeRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  placeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ref.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeCopy: { flex: 1, gap: 2 },
  placeName: {
    color: ref.textPrimary,
    fontSize: 16,
    lineHeight: 21,
    ...bodyText('600'),
  },
  placeDetail: {
    color: ref.textSecondary,
    fontSize: 13,
    lineHeight: 17,
    ...bodyText('500'),
  },
  placeMeta: {
    color: ref.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    ...bodyText('500'),
  },
  placeRestricted: {
    color: ref.danger,
    fontSize: 12,
    lineHeight: 16,
    ...bodyText('600'),
  },
  navWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: ref.card,
    borderRadius: refRadii.nav,
    borderWidth: 1,
    borderColor: ref.navBorder,
    padding: 6,
    shadowColor: '#101223',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  navItem: {
    minWidth: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ref.bg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
  },
  navItemActive: { backgroundColor: ref.accent },
  navItemLabel: {
    color: ref.onAccent,
    fontSize: 14,
    lineHeight: 18,
    ...bodyText('600'),
  },
});

export function FareScreen() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const live = booking.enabled && state.placeId === 'live';
  const place = live
    ? booking.destination
      ? {
          name: booking.destination.name,
          detail: booking.destination.detail,
        }
      : undefined
    : state.placeId
      ? placeById(state.placeId)
      : undefined;
  const quote = live ? booking.quote : state.placeId ? quoteForPlace(state.placeId) : undefined;
  if (!place || !quote) {
    return null;
  }
  const lowball = state.offerKobo < quote.suggestedLowKobo;
  const who = state.forOther ? state.riderFor.trim() || 'Someone else' : 'For me';

  return (
    <Screen testID="screen-fare">
      <View style={layout.mapShort}>
        <MapCanvas
          title={live ? booking.pickupLabel : pickup.area}
          destination={place.name}
          kekes={state.area === 'festac' ? 12 : 0}
        />
      </View>
      <ScrollView
        style={layout.fill}
        contentContainerStyle={[layout.bodyPad, { paddingBottom: spacing.md }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityRole="header" style={layout.title}>
          Your fare
        </Text>
        <Text style={layout.secondary}>
          {live ? booking.pickupLabel : pickup.title} → {place.name}
        </Text>
        <View style={layout.split}>
          <View style={layout.grow}>
            <ChoiceRow
              label="For me"
              selected={!state.forOther}
              onPress={() => dispatch({ type: 'setForMe' })}
              testID="for-me"
            />
          </View>
          <View style={layout.grow}>
            <ChoiceRow
              label="Someone else"
              selected={state.forOther}
              onPress={() => dispatch({ type: 'setForOther' })}
              testID="for-other"
            />
          </View>
        </View>
        {state.forOther ? (
          <Field
            label="Their first name"
            value={state.riderFor}
            onChangeText={(name) => dispatch({ type: 'setRiderFor', name })}
            placeholder="Seyi"
            testID="rider-for"
          />
        ) : null}
        <Field
          label="Pickup note"
          value={state.landmark}
          onChangeText={(note) => dispatch({ type: 'setLandmark', note })}
          placeholder="Near the blue kiosk"
          testID="landmark"
        />
        <FareStepper
          amountKobo={state.offerKobo}
          minKobo={quote.minKobo}
          onStep={(direction) => dispatch({ type: 'stepFare', direction })}
        />
        <Text style={layout.secondary}>
          Suggested {formatNaira(quote.suggestedLowKobo)}–{formatNaira(quote.suggestedHighKobo)}.
          Most riders accept from {formatNaira(quote.suggestedLowKobo)}.
        </Text>
        {lowball ? (
          <Text style={layout.warning}>
            Offers under {formatNaira(quote.suggestedLowKobo)} are often skipped. You can still
            request it.
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Accept the first rider at this price"
          accessibilityState={{ checked: state.autoAccept }}
          onPress={() => dispatch({ type: 'toggleAutoAccept' })}
          style={[layout.card, layout.row]}
          testID="auto-accept"
        >
          <View style={layout.grow}>
            <Text style={layout.headline}>Accept the first rider at this price</Text>
            <Text style={layout.footnote}>
              You will not compare offers. You can still cancel before pickup. {who}.
            </Text>
          </View>
          <View
            style={{
              width: 52,
              height: 32,
              borderRadius: 16,
              backgroundColor: state.autoAccept ? colors.primary : colors.surface3,
              justifyContent: 'center',
              paddingHorizontal: 4,
            }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: state.autoAccept ? colors.onPrimary : colors.textPrimary,
                alignSelf: state.autoAccept ? 'flex-end' : 'flex-start',
              }}
            />
          </View>
        </Pressable>
        {state.notice ? <Notice message={state.notice} /> : null}
        {booking.error ? <Notice message={booking.error} /> : null}
        {booking.enabled && !booking.pickupReady ? (
          <>
            <Notice message="Pickup is the sample point at Allen Avenue, Ikeja, not your phone." />
            <Button
              label="Use Allen Avenue as pickup"
              variant="secondary"
              onPress={booking.confirmSamplePickup}
              testID="confirm-sample-pickup"
            />
          </>
        ) : null}
      </ScrollView>
      <View style={[layout.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Text style={layout.footnote}>Cash · pay the rider at the end</Text>
        <Button
          label="Request DROP"
          disabled={booking.busy}
          onPress={() => {
            if (!booking.enabled) {
              dispatch({ type: 'request' });
              return;
            }
            const note =
              state.forOther && state.riderFor.trim()
                ? `For ${state.riderFor.trim()}. ${state.landmark}`
                : state.landmark;
            void booking.requestDrop(state.offerKobo, note).then((ok) => {
              if (ok) {
                dispatch({ type: 'request' });
              }
            });
          }}
          testID="request-drop"
        />
        <Button label="Back" variant="ghost" onPress={() => dispatch({ type: 'back' })} />
      </View>
    </Screen>
  );
}
