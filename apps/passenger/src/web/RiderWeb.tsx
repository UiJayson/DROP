import { formatNaira } from '@drop/shared';
import { useReducer, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PrimaryButton, fontStyle } from '../v2/chrome';
import { v2Color, v2Layout, v2Radius } from '../v2/tokens';
import { initialRiderDemo, riderDemoReducer } from './mock/rider';
import { goWebSurface } from './surface';
import { WebCard, WebPill } from './ui';

type RiderTab = 'drive' | 'earnings' | 'documents';

export function RiderWeb() {
  const { width } = useWindowDimensions();
  const wide = width >= v2Layout.bpTablet;
  const [tab, setTab] = useState<RiderTab>('drive');
  const [counterFor, setCounterFor] = useState<string | null>(null);
  const [state, dispatch] = useReducer(riderDemoReducer, undefined, initialRiderDemo);

  return (
    <View style={styles.root} testID="web-rider">
      <ScrollView contentContainerStyle={[styles.page, wide && styles.pageWide]}>
        <Pressable
          accessibilityRole="button"
          testID="web-surface-passenger"
          onPress={() => goWebSurface('passenger')}
          style={styles.back}
        >
          <Text style={fontStyle('label', 'semibold')}>Passenger</Text>
        </Pressable>
        <Text style={styles.kicker}>Rider demo</Text>
        <Text style={fontStyle('display', 'semibold')}>Drive when you are ready</Text>
        <Text style={styles.lead}>
          Sample requests, cash, and earnings stay on this device. Going online does not put a live
          keke on the road.
        </Text>
        <View style={styles.tabs}>
          <WebPill
            label="Drive"
            testID="rider-tab-drive"
            selected={tab === 'drive'}
            onPress={() => setTab('drive')}
          />
          <WebPill
            label="Earnings"
            testID="rider-tab-earnings"
            selected={tab === 'earnings'}
            onPress={() => setTab('earnings')}
          />
          <WebPill
            label="Documents"
            testID="rider-tab-documents"
            selected={tab === 'documents'}
            onPress={() => setTab('documents')}
          />
        </View>

        {state.notice ? (
          <Pressable
            testID="rider-notice"
            onPress={() => dispatch({ type: 'notice', message: null })}
            style={styles.notice}
          >
            <Text style={fontStyle('label', 'medium', v2Color.onInk)}>{state.notice}</Text>
          </Pressable>
        ) : null}

        {tab === 'drive' ? (
          <View style={[styles.grid, wide && styles.gridWide]}>
            <WebCard>
              <Text style={fontStyle('headline', 'semibold')}>{state.profile.name}</Text>
              <Text style={styles.meta}>
                {state.profile.plate} · {state.profile.colour} · {state.profile.zone}
              </Text>
              <Pressable
                accessibilityRole="button"
                testID="rider-online"
                onPress={() => dispatch({ type: 'toggleOnline' })}
                style={[styles.online, state.online && styles.onlineOn]}
              >
                <Text
                  style={fontStyle(
                    'headline',
                    'semibold',
                    state.online ? v2Color.onInk : v2Color.text,
                  )}
                >
                  {state.online ? 'Online' : 'Offline'}
                </Text>
              </Pressable>
              <Text style={styles.meta}>Carrying passengers</Text>
              <View style={styles.seats}>
                {[0, 1, 2, 3].map((count) => (
                  <Pressable
                    key={count}
                    testID={`rider-seats-${count}`}
                    onPress={() => dispatch({ type: 'setSeats', seats: count })}
                    style={[styles.seat, state.seats === count && styles.seatOn]}
                  >
                    <Text
                      style={fontStyle(
                        'body',
                        'semibold',
                        state.seats === count ? v2Color.onInk : v2Color.text,
                      )}
                    >
                      {count}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </WebCard>

            {state.phase !== 'idle' && state.active ? (
              <WebCard testID="rider-active-trip" selected>
                <Text style={styles.kicker}>ACTIVE SAMPLE TRIP</Text>
                <Text style={fontStyle('title', 'semibold')}>
                  {state.active.pickup} → {state.active.dropoff}
                </Text>
                <Text style={styles.meta}>
                  {state.active.passenger} ·{' '}
                  {formatNaira(state.agreedKobo ?? state.active.offerKobo)} cash
                </Text>
                <Text style={styles.meta}>Phase: {state.phase}</Text>
                {state.phase === 'pickup' ? (
                  <PrimaryButton
                    label="Arrived at pickup"
                    testID="rider-arrived"
                    onPress={() => dispatch({ type: 'arrived' })}
                  />
                ) : null}
                {state.phase === 'arrived' ? (
                  <PrimaryButton
                    label="Passenger boarded"
                    testID="rider-start"
                    onPress={() => dispatch({ type: 'startTrip' })}
                  />
                ) : null}
                {state.phase === 'ontrip' ? (
                  <PrimaryButton
                    label="End trip"
                    testID="rider-end"
                    onPress={() => dispatch({ type: 'endTrip' })}
                  />
                ) : null}
                {state.phase === 'cash' ? (
                  <PrimaryButton
                    label="Cash received"
                    testID="rider-cash"
                    onPress={() => dispatch({ type: 'cashReceived' })}
                  />
                ) : null}
              </WebCard>
            ) : (
              <View style={styles.stack}>
                <Text style={fontStyle('title', 'semibold')}>Incoming DROPs</Text>
                {!state.online ? (
                  <Text style={styles.lead}>Go online to see sample requests.</Text>
                ) : null}
                {state.online && state.requests.length === 0 ? (
                  <Text style={styles.lead}>
                    No sample requests left. Decline or accept cleared the queue.
                  </Text>
                ) : null}
                {state.online
                  ? state.requests.map((request) => (
                      <WebCard key={request.id} testID={`rider-request-${request.id}`}>
                        <Text style={fontStyle('headline', 'semibold')}>
                          {request.passenger} · {formatNaira(request.offerKobo)}
                        </Text>
                        <Text style={styles.meta}>
                          {request.pickup} → {request.dropoff}
                        </Text>
                        <Text style={styles.meta}>
                          {request.km.toFixed(1)} km · {request.etaMin} min sample ETA
                        </Text>
                        <View style={styles.row}>
                          <WebPill
                            label="Accept"
                            testID={`rider-accept-${request.id}`}
                            onPress={() => dispatch({ type: 'accept', id: request.id })}
                          />
                          <WebPill
                            label="Counter"
                            testID={`rider-counter-${request.id}`}
                            onPress={() => {
                              setCounterFor(request.id);
                              dispatch({ type: 'openCounter', id: request.id });
                            }}
                          />
                          <WebPill
                            label="Decline"
                            testID={`rider-decline-${request.id}`}
                            tone="danger"
                            onPress={() => dispatch({ type: 'decline', id: request.id })}
                          />
                        </View>
                        {counterFor === request.id ? (
                          <View style={styles.counter} testID="rider-counter-box">
                            <Text style={styles.meta}>Sample counter</Text>
                            <View style={styles.row}>
                              <WebPill
                                label="−"
                                testID="rider-counter-minus"
                                onPress={() =>
                                  dispatch({ type: 'setCounter', kobo: state.counterKobo - 5_000 })
                                }
                              />
                              <Text style={fontStyle('price', 'semibold')}>
                                {formatNaira(state.counterKobo)}
                              </Text>
                              <WebPill
                                label="+"
                                testID="rider-counter-plus"
                                onPress={() =>
                                  dispatch({ type: 'setCounter', kobo: state.counterKobo + 5_000 })
                                }
                              />
                            </View>
                            <PrimaryButton
                              label="Send sample counter"
                              testID="rider-counter-send"
                              onPress={() => dispatch({ type: 'sendCounter' })}
                            />
                          </View>
                        ) : null}
                      </WebCard>
                    ))
                  : null}
              </View>
            )}
          </View>
        ) : null}

        {tab === 'earnings' ? (
          <View testID="rider-earnings">
            <WebCard>
              <Text style={styles.kicker}>SAMPLE EARNINGS</Text>
              <Text style={fontStyle('display', 'semibold')}>{formatNaira(state.earnedKobo)}</Text>
              <Text style={styles.lead}>Cash recorded in this demo. Nothing is paid out.</Text>
            </WebCard>
            {state.history.map((trip) => (
              <View key={trip.id} style={styles.history} testID={`rider-earn-${trip.id}`}>
                <View style={{ flex: 1 }}>
                  <Text style={fontStyle('body', 'semibold')}>{trip.route}</Text>
                  <Text style={styles.meta}>{trip.when}</Text>
                </View>
                <Text style={fontStyle('body', 'semibold')}>{formatNaira(trip.fareKobo)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {tab === 'documents' ? (
          <View testID="rider-documents">
            <WebCard>
              <Text style={fontStyle('title', 'semibold')}>Status: {state.profile.status}</Text>
              <Text style={styles.lead}>{state.profile.note}</Text>
              {state.profile.documents.map((doc) => (
                <View key={doc.id} style={styles.history}>
                  <Text style={fontStyle('body', 'medium')}>{doc.label}</Text>
                  <Text style={styles.meta}>{doc.state}</Text>
                </View>
              ))}
            </WebCard>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: v2Color.canvas },
  page: {
    padding: 20,
    paddingBottom: 48,
    gap: 12,
    maxWidth: v2Layout.container,
    width: '100%',
    alignSelf: 'center',
  },
  pageWide: { paddingHorizontal: 32 },
  back: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  kicker: {
    ...fontStyle('caption', 'semibold', v2Color.textSecondary),
    letterSpacing: 0,
  },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 4 },
  meta: { ...fontStyle('caption', 'regular', v2Color.textSecondary) },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  grid: { gap: 16 },
  gridWide: { flexDirection: 'row', alignItems: 'flex-start' },
  stack: { flex: 1, gap: 12 },
  online: {
    minHeight: 55,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineOn: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
  seats: { flexDirection: 'row', gap: 8 },
  seat: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatOn: { backgroundColor: v2Color.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  counter: { gap: 8, marginTop: 8 },
  notice: {
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.md,
    padding: 12,
  },
  history: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: v2Color.line,
    gap: 12,
  },
});
