import { maskNigerianPhone, passengerProfile, phoneFromNational, riderRequest } from '@drop/shared';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { V2Api } from './api';
import { KekePhoto, PrimaryButton, TabBar, fontStyle } from './chrome';
import { DEMO_NOTE, DEMO_OTP, fareLabel } from './flow';
import { v2Color, v2Radius, v2Size, v2Space } from './tokens';

export function WelcomeScreen({ dispatch, bottom }: V2Api) {
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-welcome">
      <Text style={fontStyle('display', 'bold')}>
        <Text style={styles.accentWord}>Lagos</Text>,{'\n'}one tap away
      </Text>
      <Text style={styles.lead}>
        A keke in Festac. You set the fare. You pay the rider in cash.
      </Text>
      <View style={styles.hero}>
        <Svg width={280} height={120} viewBox="0 0 280 120" style={styles.routeSvg}>
          <Path
            d="M28 88 C 70 28, 120 28, 160 58 C 200 88, 230 78, 252 42"
            stroke={v2Color.accent}
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          />
          <Circle cx={28} cy={88} r={7} fill={v2Color.accent} />
          <Circle cx={252} cy={42} r={8} fill={v2Color.ink} />
          <Path d="M249 39 L256 42 L249 45 Z" fill={v2Color.onInk} />
        </Svg>
        <KekePhoto style={styles.heroKeke} />
      </View>
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Continue"
          testID="v2-continue"
          orb
          onPress={() => dispatch({ type: 'continue' })}
        />
      </View>
    </View>
  );
}

export function PhoneScreen({ state, dispatch, bottom }: V2Api) {
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-phone">
      <Text style={fontStyle('title', 'semibold')}>Your number</Text>
      <Text style={styles.lead}>
        Nigerian mobile. This demo does not send a text. The next screen shows the code.
      </Text>
      <Text style={styles.label}>Mobile number</Text>
      <View style={styles.phoneRow}>
        <View style={styles.prefix}>
          <Text style={fontStyle('body', 'semibold')}>+234</Text>
        </View>
        <TextInput
          accessibilityLabel="Mobile number"
          testID="v2-phone"
          value={state.national}
          onChangeText={(value) => dispatch({ type: 'editPhone', value })}
          placeholder="801 234 5678"
          placeholderTextColor={v2Color.textTertiary}
          keyboardType="phone-pad"
          inputMode="tel"
          maxLength={11}
          style={styles.phoneInput}
        />
      </View>
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Continue"
          testID="v2-send-code"
          onPress={() => dispatch({ type: 'sendCode' })}
        />
      </View>
    </View>
  );
}

export function OtpScreen({ state, dispatch, bottom }: V2Api) {
  const phone = phoneFromNational(state.national);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-otp">
      <Text style={fontStyle('title', 'semibold')}>Enter the demo code</Text>
      <Text style={styles.lead}>
        Use {DEMO_OTP}
        {phone ? ` for ${maskNigerianPhone(phone)}` : ''}. It is on this screen because no SMS is
        sent.
      </Text>
      <View style={styles.otpWrap}>
        <View style={styles.boxes} pointerEvents="none">
          {Array.from({ length: 6 }, (_, index) => (
            <View key={index} style={styles.box}>
              <Text style={fontStyle('title', 'semibold')}>{state.otp[index] ?? ''}</Text>
            </View>
          ))}
        </View>
        <TextInput
          accessibilityLabel="Demo code"
          testID="v2-otp"
          value={state.otp}
          onChangeText={(value) => dispatch({ type: 'editOtp', value })}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={6}
          style={styles.otp}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        testID="v2-resend"
        onPress={() =>
          dispatch({
            type: 'notice',
            message: `No text is sent. The demo code is still ${DEMO_OTP}.`,
          })
        }
      >
        <Text style={fontStyle('label', 'semibold')}>Resend</Text>
      </Pressable>
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Verify"
          testID="v2-verify"
          onPress={() => dispatch({ type: 'verify' })}
        />
      </View>
    </View>
  );
}

export function TripsScreen({ state, dispatch, bottom }: V2Api) {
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

export function AccountScreen({ state, dispatch, bottom }: V2Api) {
  const phone = phoneFromNational(state.national);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-account">
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={fontStyle('title', 'semibold')}>{passengerProfile.name.slice(0, 1)}</Text>
        </View>
        <View>
          <Text style={fontStyle('title', 'semibold')}>{passengerProfile.name}</Text>
          <Text style={fontStyle('body', 'regular', v2Color.textSecondary)}>
            {phone ? maskNigerianPhone(phone) : passengerProfile.phoneMasked}
          </Text>
        </View>
      </View>
      <Text style={styles.demo}>{DEMO_NOTE}</Text>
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
        testID="v2-rider"
        onPress={() => dispatch({ type: 'openRider' })}
        style={styles.link}
      >
        <Text style={fontStyle('body', 'medium')}>Rider view</Text>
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

export function RiderScreen({ state, dispatch, bottom }: V2Api) {
  const shown = state.past.slice(0, 3);
  const earned = shown.reduce((sum, trip) => sum + trip.fareKobo, 0);
  return (
    <View
      pointerEvents="auto"
      style={[styles.page, { paddingBottom: bottom }]}
      testID="v2-screen-rider"
    >
      <Text style={styles.kicker}>Rider · sample</Text>
      <Text style={fontStyle('title', 'semibold')}>Festac keke</Text>
      <Text style={styles.lead}>
        Today’s sample earnings {fareLabel(earned)}. Nothing is paid out.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: state.riderOnline }}
        testID="v2-rider-online"
        onPress={() => dispatch({ type: 'setRiderOnline', online: !state.riderOnline })}
        style={[styles.online, state.riderOnline && styles.onlineOn]}
      >
        <Text
          style={fontStyle(
            'headline',
            'semibold',
            state.riderOnline ? v2Color.onInk : v2Color.text,
          )}
        >
          {state.riderOnline ? 'Online' : 'Offline'}
        </Text>
      </Pressable>
      <Text style={styles.label}>Carrying passengers</Text>
      <View style={styles.counts}>
        {[0, 1, 2, 3].map((count) => {
          const on = state.passengers === count;
          return (
            <Pressable
              key={count}
              accessibilityRole="button"
              testID={`v2-seats-${count}`}
              onPress={() => dispatch({ type: 'setPassengers', count })}
              style={[styles.count, on && styles.countOn]}
            >
              <Text style={fontStyle('body', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                {count}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.request}>
        <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>Sample request</Text>
        <Text style={fontStyle('headline', 'semibold')}>
          {riderRequest.passengerName} · {fareLabel(state.offerKobo)}
        </Text>
        <Text style={fontStyle('body', 'regular', v2Color.textSecondary)}>
          {riderRequest.pickupTitle} → {riderRequest.destination}
        </Text>
        <Text style={styles.demo}>
          {riderRequest.pickupNote}. Accepting here does not take the trip.
        </Text>
        <PrimaryButton
          label={state.riderOnline ? 'Accept sample fare' : 'Go online to accept'}
          testID="v2-rider-accept"
          onPress={() =>
            dispatch({
              type: 'notice',
              message: state.riderOnline
                ? 'Sample only. The passenger is not told, and no trip starts.'
                : 'You are offline in this demo. Toggle Online first.',
            })
          }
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
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 8, marginBottom: 16 },
  demo: { ...fontStyle('caption', 'regular', v2Color.textTertiary), marginBottom: 12 },
  label: { ...fontStyle('label', 'medium', v2Color.textSecondary), marginBottom: 8 },
  kicker: { ...fontStyle('caption', 'semibold', v2Color.textSecondary), marginBottom: 4 },
  grow: { flex: 1 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  accentWord: { color: v2Color.accent },
  routeSvg: { position: 'absolute', top: '38%' },
  heroKeke: { width: 260, height: 200 },
  phoneRow: { flexDirection: 'row', gap: 8 },
  prefix: {
    height: v2Size.input,
    paddingHorizontal: 14,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneInput: {
    flex: 1,
    height: v2Size.input,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    paddingHorizontal: 14,
    ...fontStyle('body', 'medium'),
  },
  otpWrap: { height: 56, marginBottom: 16 },
  otp: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    color: 'transparent',
    fontSize: 22,
  },
  boxes: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    gap: 8,
  },
  box: {
    flex: 1,
    height: 56,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  online: {
    height: v2Size.button,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  onlineOn: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
  counts: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  count: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countOn: { backgroundColor: v2Color.ink },
  request: {
    borderRadius: v2Radius.lg,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: 16,
    gap: 6,
  },
});
