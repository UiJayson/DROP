import {
  defaultQuote,
  earlierTrips,
  earningsForPeriod,
  emptyRiderEarnings,
  formatNaira,
  riderProfile,
  riderRequest,
  weekExtraKobo,
  type RiderEarnings,
} from '@drop/shared';
import {
  Button,
  DemoBridge,
  FareStepper,
  Header,
  CityMap,
  InitialAvatar,
  ListGroup,
  ListRow,
  ProgressLine,
  Segmented,
  typeStyle,
  Notice,
  PinDigits,
  PinPad,
  Screen,
  Stars,
  tapHaptic,
} from '@drop/ui';
import { colors, radii, spacing } from '@drop/ui-tokens';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRiderAccess } from '../access';
import { useBoard } from '../board';
import { readRiderLocation } from '../location';
import type { Seats } from '../flow';
import { layout } from '../layout';
import { useRider } from '../rider-context';
import { useTrip } from '../trip';
import { LiveRiderTrip } from './LiveTripScreen';

const offerKobo = defaultQuote().midpointKobo;

function IncomingWatch() {
  const board = useBoard();
  const { state, dispatch } = useRider();
  useEffect(() => {
    if (!board.enabled || !board.incoming || !state.online) {
      return;
    }
    if (state.route === 'home') {
      dispatch({ type: 'openRequest', offerKobo: board.incoming.offerKobo });
    } else if (state.route === 'request' || state.route === 'counter') {
      dispatch({ type: 'syncOffer', offerKobo: board.incoming.offerKobo });
    }
  }, [board.enabled, board.incoming, dispatch, state.online, state.route]);

  useEffect(() => {
    if (!board.enabled || state.route !== 'waiting') {
      return;
    }
    if (board.outcome === 'selected') {
      dispatch({ type: 'demoChosen' });
    } else if (board.outcome === 'lost') {
      dispatch({ type: 'notSelected' });
    }
  }, [board.enabled, board.outcome, dispatch, state.route]);

  return null;
}

export function RiderSwitch() {
  const { state } = useRider();
  const trip = useTrip();
  return (
    <>
      <IncomingWatch />
      {trip.enabled && trip.trip ? <LiveRiderTrip /> : <RiderRoute route={state.route} />}
    </>
  );
}

function RiderRoute({ route }: { route: ReturnType<typeof useRider>['state']['route'] }) {
  switch (route) {
    case 'home':
    case 'offline':
      return <Home />;
    case 'request':
      return <Request />;
    case 'counter':
      return <Counter />;
    case 'waiting':
      return <Waiting />;
    case 'heading':
      return <Heading />;
    case 'pin':
      return <Pin />;
    case 'trip':
      return <OnTrip />;
    case 'cash':
      return <Cash />;
    case 'rate':
      return <Rate />;
    case 'earnings':
      return <Earnings />;
    default:
      return <Home />;
  }
}

function Home() {
  const { state, dispatch } = useRider();
  const access = useRiderAccess();
  const { live, loadEarnings } = access;
  const board = useBoard();
  const [gateError, setGateError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const [liveEarnings, setLiveEarnings] = useState<RiderEarnings>(emptyRiderEarnings);
  const previewToday = earlierTrips.reduce((sum, trip) => sum + trip.fareKobo, 0);
  const shown = live
    ? liveEarnings.todayKobo
    : state.completed
      ? previewToday + offerKobo
      : previewToday;
  const seats: Seats[] = [0, 1, 2, 3];

  useEffect(() => {
    if (!live) {
      return undefined;
    }
    let active = true;
    void loadEarnings().then((next) => {
      if (active) {
        setLiveEarnings(next);
      }
    });
    return () => {
      active = false;
    };
  }, [live, loadEarnings, state.completed]);

  return (
    <Screen testID={state.online ? 'screen-home' : 'screen-offline'}>
      <View style={{ flex: 1 }}>
        <CityMap kekes={state.online ? 3 : 0} />
        <View style={[styles.plateChip, { top: Math.max(insets.top, spacing.sm) }]}>
          <View style={[styles.statusDot, state.online && styles.statusDotOn]} />
          <Text style={styles.plateText}>
            {riderProfile.colour} Keke · {riderProfile.plate}
          </Text>
        </View>
      </View>
      <ScrollView
        style={[styles.sheetScroll, { maxHeight: '68%' }]}
        contentContainerStyle={[
          layout.sheet,
          {
            marginTop: 0,
            borderTopWidth: 0,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <View style={styles.identity}>
          <InitialAvatar letter={riderProfile.name.slice(0, 1)} size={44} />
          <View style={layout.grow}>
            <Text style={layout.headline}>{riderProfile.name}</Text>
            <Text style={layout.label}>
              {live
                ? `${liveEarnings.totalTrips} completed ${liveEarnings.totalTrips === 1 ? 'trip' : 'trips'}`
                : `${riderProfile.rating.toFixed(2)} · ${riderProfile.rides.toLocaleString('en-NG')} rides`}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={state.online ? 'You are online' : 'You are offline'}
          accessibilityState={{ checked: state.online }}
          onPress={() => {
            void tapHaptic('medium');
            void (async () => {
              const next = !state.online;
              if (next && live) {
                const located = await readRiderLocation(false);
                if (!located.ok) {
                  setGateError(located.message);
                  return;
                }
              }
              const message = await access.changeOnline(next, state.seats);
              if (message) {
                setGateError(message);
                return;
              }
              setGateError(null);
              dispatch({ type: 'toggleOnline' });
            })();
          }}
          style={state.online ? undefined : [layout.online, layout.onlineOff]}
          testID="online-toggle"
        >
          {state.online ? (
            <View style={[layout.online, { backgroundColor: colors.primary }]}>
              <Text style={layout.onlineLabelOn}>Online</Text>
            </View>
          ) : (
            <Text style={layout.onlineLabelOff}>Offline · tap to go online</Text>
          )}
        </Pressable>
        {state.online ? (
          <View style={{ gap: spacing.xs }}>
            <Text style={layout.headline}>Carrying passengers?</Text>
            <Text style={layout.label}>Passengers see this on your offer, with a longer ETA.</Text>
            <View style={styles.seatTrack}>
              {seats.map((count) => {
                const on = state.seats === count;
                return (
                  <Pressable
                    key={count}
                    accessibilityRole="button"
                    accessibilityLabel={
                      count === 0 ? 'No passengers on board' : `Carrying ${count}`
                    }
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      void tapHaptic('selection');
                      void (async () => {
                        const message = await access.changeSeats(state.online, count);
                        if (message) {
                          setGateError(message);
                          return;
                        }
                        setGateError(null);
                        dispatch({ type: 'setSeats', seats: count });
                      })();
                    }}
                    style={[layout.seat, on && layout.seatOn]}
                    testID={`seats-${count}`}
                  >
                    <Text style={[layout.seatText, on && layout.seatTextOn]}>{count}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <Text style={layout.secondary}>
            {board.enabled
              ? 'Go online to receive DROP requests near you.'
              : 'Go online to receive DROP requests near Festac.'}
          </Text>
        )}
        {access.banner ? <Notice message={access.banner} /> : null}
        {gateError ? <Notice message={gateError} /> : null}
        {state.notice ? <Notice message={state.notice} /> : null}
        {board.error ? <Notice message={board.error} /> : null}
        {state.online && !board.enabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New DROP request"
            onPress={() => dispatch({ type: 'openRequest' })}
            style={({ pressed }) => [styles.request, pressed && styles.pressed]}
            testID="view-request"
          >
            <View style={[layout.grow, { gap: 2 }]}>
              <Text style={layout.label}>New DROP · {riderRequest.pickupKm} km away</Text>
              <Text style={layout.headline}>{riderRequest.passengerName}</Text>
              <Text style={layout.label} numberOfLines={1}>
                {riderRequest.pickupTitle} → {riderRequest.destination}
              </Text>
            </View>
            <Text style={styles.money}>{formatNaira(offerKobo)}</Text>
          </Pressable>
        ) : null}
        <ListGroup>
          <ListRow
            label="Today"
            value={formatNaira(shown)}
            onPress={() => dispatch({ type: 'openEarnings' })}
            accessibilityLabel="Today's earnings"
            testID="open-earnings"
          />
        </ListGroup>
        <Button label="Sign out" variant="ghost" onPress={access.signOut} testID="sign-out" />
      </ScrollView>
    </Screen>
  );
}

function Request() {
  const { state, dispatch } = useRider();
  const board = useBoard();
  const insets = useSafeAreaInsets();
  const card = board.enabled ? board.incoming : null;
  const fare = card?.offerKobo ?? state.passengerOfferKobo;
  const [left, setLeft] = useState<number>(riderRequest.countdownSec);

  useEffect(() => {
    if (card?.expiresAt) {
      const tick = () => {
        setLeft(Math.max(0, Math.ceil((Date.parse(card.expiresAt) - Date.now()) / 1000)));
      };
      tick();
      const timer = setInterval(tick, 1000);
      return () => clearInterval(timer);
    }
    if (!state.live) {
      return undefined;
    }
    void tapHaptic('warning');
    const timer = setInterval(() => {
      setLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [card?.expiresAt, state.live]);

  useEffect(() => {
    if (state.live && left === 0) {
      dispatch({ type: 'expire' });
    }
  }, [dispatch, left, state.live]);

  const clock = `0:${String(left).padStart(2, '0')}`;

  return (
    <Screen testID="screen-request">
      <ScrollView
        contentContainerStyle={[
          layout.pad,
          {
            paddingTop: Math.max(insets.top, spacing.md),
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
      >
        <View style={styles.requestTop}>
          <Text accessibilityRole="header" style={layout.headline}>
            DROP request
          </Text>
          <View style={styles.timerPill}>
            <Text style={layout.label}>Time to decide</Text>
            <Text style={styles.timerText} accessibilityLiveRegion="polite">
              {clock}
            </Text>
          </View>
        </View>
        <View style={{ gap: 2 }}>
          <Text style={layout.bigFare}>{formatNaira(fare)}</Text>
          <Text style={layout.label}>
            Passenger {card?.passengerName ?? riderRequest.passengerName} · Cash
          </Text>
        </View>
        <View style={layout.card}>
          <View style={styles.leg}>
            <View style={[styles.legDot, styles.legDotStart]} />
            <View style={[layout.grow, { gap: 2 }]}>
              <Text style={layout.label}>
                Pickup ·{' '}
                {card
                  ? `${(card.distanceToPickupM / 1000).toFixed(1)} km`
                  : `${riderRequest.pickupKm} km`}
              </Text>
              <Text style={layout.headline}>
                {card ? card.pickupNote || 'Pickup pin' : riderRequest.pickupTitle}
              </Text>
              <Text style={layout.label}>{card?.pickupNote ?? riderRequest.pickupNote}</Text>
            </View>
          </View>
          <View style={styles.legStem} />
          <View style={styles.leg}>
            <View style={[styles.legDot, styles.legDotEnd]} />
            <View style={[layout.grow, { gap: 2 }]}>
              <Text style={layout.label}>
                Drop-off ·{' '}
                {card
                  ? `${(card.tripDistanceM / 1000).toFixed(1)} km trip`
                  : `${riderRequest.tripKm} km trip`}
              </Text>
              <Text style={layout.headline}>{card?.dropoffLabel ?? riderRequest.destination}</Text>
            </View>
          </View>
        </View>
        {state.seats > 0 ? (
          <Notice
            message={`You are carrying ${state.seats}. The ETA shown to ${card?.passengerName ?? riderRequest.passengerName} includes dropping them first.`}
          />
        ) : null}
        {board.error ? <Notice message={board.error} /> : null}
        <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
          <Button
            size="large"
            label={`Accept ${formatNaira(fare)}`}
            onPress={() => {
              if (!board.enabled) {
                dispatch({ type: 'accept' });
                return;
              }
              void board.accept().then((message) => {
                if (!message) {
                  dispatch({ type: 'accept' });
                }
              });
            }}
            testID="accept"
          />
          <Button
            label="Counter"
            variant="secondary"
            onPress={() => dispatch({ type: 'openCounter' })}
            testID="open-counter"
          />
          <Button
            label="Skip"
            variant="ghost"
            onPress={() => {
              board.skip();
              dispatch({ type: 'skip' });
            }}
            testID="skip"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

function Counter() {
  const { state, dispatch } = useRider();
  const board = useBoard();
  const insets = useSafeAreaInsets();
  const floor = state.passengerOfferKobo;
  const who = board.incoming?.passengerName ?? 'Ada';
  const presets = [10_000, 20_000];
  return (
    <Screen testID="screen-counter">
      <View style={{ paddingTop: Math.max(insets.top, spacing.xs) }}>
        <Header title="Counter" onBack={() => dispatch({ type: 'backToRequest' })} />
      </View>
      <ScrollView contentContainerStyle={[layout.pad, { paddingBottom: spacing.lg }]}>
        <Text style={[layout.secondary, { paddingTop: spacing.sm }]}>
          One counter on this request. {who} offered {formatNaira(floor)}.
        </Text>
        <FareStepper
          amountKobo={state.counterKobo}
          minKobo={floor + 5_000}
          onStep={(direction) => dispatch({ type: 'stepCounter', direction })}
        />
        <View style={layout.row}>
          {presets.map((extra) => {
            const amount = floor + extra;
            const on = state.counterKobo === amount;
            return (
              <View key={extra} style={layout.grow}>
                <Button
                  size="compact"
                  label={`+${formatNaira(extra)}`}
                  variant={on ? 'primary' : 'secondary'}
                  onPress={() => dispatch({ type: 'setCounter', amountKobo: amount })}
                  testID={extra === 10_000 ? 'counter-100' : 'counter-200'}
                />
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={[layout.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Button
          size="large"
          label={`Send ${formatNaira(state.counterKobo)}`}
          onPress={() => {
            if (!board.enabled) {
              dispatch({ type: 'sendCounter' });
              return;
            }
            void board.counter(state.counterKobo).then((message) => {
              if (!message) {
                dispatch({ type: 'sendCounter' });
              }
            });
          }}
          testID="send-counter"
        />
      </View>
    </Screen>
  );
}

function Waiting() {
  const { state, dispatch } = useRider();
  const board = useBoard();
  const insets = useSafeAreaInsets();
  const amount = state.decision === 'counter' ? state.counterKobo : state.passengerOfferKobo;
  const who = board.incoming?.passengerName ?? 'Ada';
  return (
    <Screen testID="screen-waiting">
      <View
        style={[
          layout.moment,
          { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={layout.momentCopy}>
          <Text accessibilityRole="header" style={layout.display}>
            Waiting for {who}
          </Text>
          <Text style={layout.secondary}>
            You {state.decision === 'counter' ? 'countered' : 'accepted'} {formatNaira(amount)}.{' '}
            {who} is choosing a rider.
          </Text>
          <View style={{ marginTop: spacing.sm }}>
            <ProgressLine />
          </View>
        </View>
        <View style={layout.momentActions}>
          {board.enabled ? null : (
            <DemoBridge
              label="Prototype · Ada chose you"
              onPress={() => dispatch({ type: 'demoChosen' })}
              testID="demo-chosen"
            />
          )}
          <Button
            label="Withdraw offer"
            variant="danger"
            onPress={() => {
              if (!board.enabled) {
                dispatch({ type: 'skip' });
                return;
              }
              void board.withdraw().then(() => dispatch({ type: 'skip' }));
            }}
          />
        </View>
      </View>
    </Screen>
  );
}

function Heading() {
  const { state, dispatch } = useRider();
  const insets = useSafeAreaInsets();
  const [nav, setNav] = useState(false);
  return (
    <Screen testID="screen-heading">
      <View style={{ flex: 1 }}>
        <CityMap title="To pickup" subtitle={riderRequest.pickupTitle} />
      </View>
      <View style={[layout.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <View style={styles.identity}>
          <InitialAvatar letter={riderRequest.passengerName.slice(0, 1)} size={44} />
          <View style={layout.grow}>
            <Text style={layout.label}>Passenger</Text>
            <Text style={layout.title}>{riderRequest.passengerName}</Text>
          </View>
        </View>
        <Text style={layout.secondary}>{riderRequest.pickupNote}</Text>
        {state.seats > 0 ? (
          <Text style={layout.footnote}>Drop your current passengers on the way.</Text>
        ) : null}
        <Button
          label="Navigate"
          variant="secondary"
          onPress={() => setNav(true)}
          testID="navigate"
        />
        {nav ? (
          <Notice message="Google Maps would open for turn-by-turn. This prototype stays in DROP." />
        ) : null}
        <Button
          size="large"
          label="Arrived"
          onPress={() => dispatch({ type: 'arrived' })}
          testID="arrived"
        />
      </View>
    </Screen>
  );
}

function Pin() {
  const { state, dispatch } = useRider();
  const access = useRiderAccess();
  const insets = useSafeAreaInsets();
  return (
    <Screen testID="screen-pin">
      <ScrollView
        contentContainerStyle={[
          layout.pad,
          {
            paddingTop: Math.max(insets.top, spacing.lg),
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.xs }}>
          <Text accessibilityRole="header" style={layout.display}>
            Boarding PIN
          </Text>
          <Text style={layout.secondary}>Ask Ada for the 4-digit PIN on her phone.</Text>
        </View>
        <View style={{ paddingVertical: spacing.md, gap: spacing.sm }}>
          <PinDigits value={state.pin} />
          <Text style={[layout.footnote, { textAlign: 'center' }]}>Prototype PIN · 4821</Text>
        </View>
        {state.pinError ? <Notice message={state.pinError} /> : null}
        {state.pinLocked ? (
          <View style={{ gap: spacing.xs }}>
            <Button
              label="Back to home"
              variant="secondary"
              onPress={() => dispatch({ type: 'goHome' })}
              testID="pin-locked-home"
            />
            <Button
              label="Sign out"
              variant="ghost"
              onPress={access.signOut}
              testID="pin-locked-sign-out"
            />
          </View>
        ) : (
          <PinPad
            onDigit={(digit) => dispatch({ type: 'pinDigit', digit })}
            onBackspace={() => dispatch({ type: 'pinBack' })}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

function OnTrip() {
  const { dispatch } = useRider();
  const insets = useSafeAreaInsets();
  return (
    <Screen testID="screen-trip">
      <View style={{ flex: 1 }}>
        <CityMap
          title="On trip"
          subtitle="Map preview. Google Maps is not configured, so this is not a live street map."
          destination={riderRequest.destination}
        />
      </View>
      <View style={[layout.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <View style={layout.row}>
          <View style={[layout.grow, { gap: 2 }]}>
            <Text style={layout.label}>Agreed fare · locked</Text>
            <Text style={layout.headline}>
              {riderRequest.passengerName} · {riderRequest.destination}
            </Text>
          </View>
          <Text style={styles.money}>{formatNaira(offerKobo)}</Text>
        </View>
        <Button
          size="large"
          label="End trip"
          onPress={() => dispatch({ type: 'endTrip' })}
          testID="end-trip"
        />
      </View>
    </Screen>
  );
}

function Cash() {
  const { dispatch } = useRider();
  const insets = useSafeAreaInsets();
  return (
    <Screen testID="screen-cash">
      <View
        style={[
          layout.moment,
          { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={layout.momentCopy}>
          <Text style={layout.label}>Confirm the cash</Text>
          <Text accessibilityRole="header" style={layout.bigFare}>
            {formatNaira(offerKobo)}
          </Text>
          <Text style={layout.secondary}>Did you receive {formatNaira(offerKobo)} from Ada?</Text>
        </View>
        <View style={layout.momentActions}>
          <Button
            size="large"
            label="Received cash"
            onPress={() => dispatch({ type: 'cashYes' })}
            testID="cash-yes"
          />
          <Button
            label="Not paid"
            variant="danger"
            onPress={() => dispatch({ type: 'cashNo' })}
            testID="cash-no"
          />
        </View>
      </View>
    </Screen>
  );
}

function Rate() {
  const { state, dispatch } = useRider();
  const insets = useSafeAreaInsets();
  return (
    <Screen testID="screen-rate">
      <View
        style={[
          layout.moment,
          { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={layout.momentCopy}>
          {state.notice ? <Notice message={state.notice} /> : null}
          <Text
            style={[
              layout.headline,
              { color: state.cash === 'received' ? colors.success : colors.warning },
            ]}
          >
            {state.cash === 'received' ? 'Cash received' : 'Payment flagged'}
          </Text>
          <Text accessibilityRole="header" style={layout.display}>
            Rate Ada
          </Text>
          <Stars value={state.stars} onChange={(stars) => dispatch({ type: 'setStars', stars })} />
        </View>
        <View style={layout.momentActions}>
          <Button
            label="Done"
            disabled={state.stars === 0}
            onPress={() => dispatch({ type: 'finishRating' })}
            testID="done-rate"
          />
          <Button
            label="Skip"
            variant="ghost"
            onPress={() => dispatch({ type: 'finishRating' })}
            testID="skip-rate"
          />
        </View>
      </View>
    </Screen>
  );
}

function Earnings() {
  const { state, dispatch } = useRider();
  const { live: liveAccount, loadEarnings } = useRiderAccess();
  const insets = useSafeAreaInsets();
  const [week, setWeek] = useState(false);
  const [tripNote, setTripNote] = useState<string | null>(null);
  const [live, setLive] = useState<RiderEarnings>(emptyRiderEarnings);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!liveAccount) {
      return undefined;
    }
    let active = true;
    void loadEarnings()
      .then((next) => {
        if (active) {
          setLive(next);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Could not load earnings.');
        }
      });
    return () => {
      active = false;
    };
  }, [liveAccount, loadEarnings, state.completed]);

  const previewTrips = state.completed
    ? [
        { id: 'now', route: 'Festac → Alaba International', fareKobo: offerKobo, when: 'Now' },
        ...earlierTrips,
      ]
    : [...earlierTrips];
  const previewToday = previewTrips.reduce((sum, trip) => sum + trip.fareKobo, 0);
  const livePeriod = earningsForPeriod(live, week ? 'week' : 'today');
  const liveTrips = live.trips;
  const shownKobo = liveAccount
    ? livePeriod.kobo
    : week
      ? previewToday + weekExtraKobo
      : previewToday;
  const shownTrips = liveAccount ? livePeriod.trips : previewTrips.length;

  return (
    <Screen testID="screen-earnings">
      <View style={{ paddingTop: Math.max(insets.top, spacing.xs) }}>
        <Header title="Earnings" onBack={() => dispatch({ type: 'closeEarnings' })} />
      </View>
      <View style={layout.pad}>
        <Segmented
          value={week ? 'week' : 'today'}
          onChange={(next) => setWeek(next === 'week')}
          options={[
            { value: 'today', label: 'Today', testID: 'earnings-today' },
            { value: 'week', label: 'Week', testID: 'earnings-week' },
          ]}
        />
      </View>
      <ScrollView
        contentContainerStyle={[layout.pad, { paddingBottom: insets.bottom + spacing.lg }]}
      >
        <View style={{ gap: 2, paddingTop: spacing.xs }}>
          <Text style={layout.bigFare}>{formatNaira(shownKobo)}</Text>
          <Text style={layout.label}>
            {liveAccount
              ? `${shownTrips} completed ${shownTrips === 1 ? 'trip' : 'trips'} · cash`
              : week
                ? 'Preview totals. This is not a live account.'
                : `${previewTrips.length} preview trips · cash`}
          </Text>
        </View>
        {loadError ? <Notice message={loadError} /> : null}
        {liveAccount ? (
          live.trips.length === 0 ? (
            <Text style={layout.secondary} testID="earnings-empty">
              No completed trips yet. Earnings stay at ₦0 until a cash trip is finished.
            </Text>
          ) : (
            <ListGroup>
              {liveTrips.map((trip) => (
                <ListRow
                  key={trip.tripId}
                  label={trip.dropoffLabel}
                  detail={
                    trip.counted
                      ? new Date(trip.completedAt).toLocaleString('en-NG')
                      : `${trip.paymentStatus} · not counted`
                  }
                  value={formatNaira(trip.fareKobo)}
                  onPress={() =>
                    setTripNote(
                      `${trip.dropoffLabel} · ${formatNaira(trip.fareKobo)} · ${trip.paymentStatus}`,
                    )
                  }
                  testID={`earnings-trip-${trip.tripId}`}
                />
              ))}
            </ListGroup>
          )
        ) : week ? (
          <Text style={layout.secondary} testID="earnings-week-empty">
            Week detail is a summary only. Open Today for each trip.
          </Text>
        ) : previewTrips.length === 0 ? (
          <Text style={layout.secondary} testID="earnings-empty">
            No trips yet today.
          </Text>
        ) : (
          <ListGroup>
            {previewTrips.map((trip) => (
              <ListRow
                key={trip.id}
                label={trip.route}
                detail={trip.when}
                value={formatNaira(trip.fareKobo)}
                onPress={() =>
                  setTripNote(
                    `${trip.route} · ${trip.when} · ${formatNaira(trip.fareKobo)}. Preview only.`,
                  )
                }
                testID={`earnings-trip-${trip.id}`}
              />
            ))}
          </ListGroup>
        )}
        {tripNote ? <Notice message={tripNote} /> : null}
        <Text style={layout.footnote}>
          {liveAccount
            ? 'Totals are confirmed cash fares from completed trips. Cancelled trips are not counted.'
            : 'Preview earnings. Connect Supabase to see live cash totals.'}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  plateChip: {
    position: 'absolute',
    left: spacing.gutter,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface1,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.separator,
    paddingHorizontal: spacing.sm,
    minHeight: 36,
  },
  plateText: {
    color: colors.textPrimary,
    ...typeStyle('label'),
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textTertiary,
  },
  statusDotOn: {
    backgroundColor: colors.success,
  },
  sheetScroll: {
    flexGrow: 0,
    marginTop: -radii.sheet,
    backgroundColor: colors.surface1,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.separator,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  seatTrack: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderRadius: radii.pill,
    padding: 4,
    gap: 4,
  },
  request: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  money: {
    color: colors.textPrimary,
    ...typeStyle('title'),
    fontVariant: ['tabular-nums'],
  },
  requestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface1,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.separator,
    paddingHorizontal: spacing.sm,
    minHeight: 36,
  },
  timerText: {
    color: colors.primary,
    ...typeStyle('timer'),
    fontSize: 17,
    lineHeight: 22,
  },
  leg: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  legDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  legDotStart: {
    backgroundColor: colors.primary,
  },
  legDotEnd: {
    borderWidth: 2,
    borderColor: colors.textPrimary,
  },
  legStem: {
    width: 2,
    height: 16,
    marginLeft: 4,
    marginVertical: 2,
    borderRadius: 1,
    backgroundColor: colors.surface3,
  },
});
