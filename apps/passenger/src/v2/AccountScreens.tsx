import { maskNigerianPhone, passengerProfile, phoneFromNational, riderRequest } from '@drop/shared';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { V2Api } from './api';
import { KekePhoto, PrimaryButton, TabBar, fontStyle } from './chrome';
import { DEMO_NOTE, DEMO_OTP, fareLabel } from './flow';
import { v2Color, v2Radius, v2Size, v2Space } from './tokens';

export function WelcomeScreen({ dispatch, bottom, mode, pickupArea }: V2Api) {
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-welcome">
      <Text style={fontStyle('display', 'bold')}>
        <Text style={styles.accentWord}>Lagos</Text>,{'\n'}one tap away
      </Text>
      <Text style={styles.lead}>
        A keke in {pickupArea}. You set the fare. You pay the rider in cash.
        {mode === 'demo' ? ' This is a demo.' : ''}
      </Text>
      <View style={styles.hero}>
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

export function PhoneScreen({ state, dispatch, bottom, mode }: V2Api) {
  const [sending, setSending] = useState(false);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-phone">
      <Text style={fontStyle('title', 'semibold')}>Your number</Text>
      <Text style={styles.lead}>
        {mode === 'demo'
          ? 'Nigerian mobile. This demo does not send a text. The next screen shows the code.'
          : 'Nigerian mobile. We will text a 6-digit code.'}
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
          loading={sending}
          onPress={() => {
            setSending(true);
            setTimeout(() => {
              dispatch({ type: 'sendCode' });
              setSending(false);
            }, 700);
          }}
        />
      </View>
    </View>
  );
}

const RESEND_SECONDS = 30;

export function OtpScreen({ state, dispatch, bottom }: V2Api) {
  const phone = phoneFromNational(state.national);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  const submitted = useRef('');

  // Auto-submit the moment the sixth digit lands (Liro OTP pattern).
  useEffect(() => {
    if (state.otp.length === 6 && submitted.current !== state.otp) {
      submitted.current = state.otp;
      const timer = setTimeout(() => dispatch({ type: 'verify' }), 250);
      return () => clearTimeout(timer);
    }
    if (state.otp.length < 6) submitted.current = '';
  }, [state.otp, dispatch]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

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
            <View key={index} style={[styles.box, index === state.otp.length && styles.boxActive]}>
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
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
          style={styles.otp}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: resendIn > 0 }}
        testID="v2-resend"
        disabled={resendIn > 0}
        onPress={() => {
          setResendIn(RESEND_SECONDS);
          dispatch({
            type: 'notice',
            message: `No text is sent. The demo code is still ${DEMO_OTP}.`,
          });
        }}
      >
        <Text
          style={fontStyle('label', 'semibold', resendIn > 0 ? v2Color.textTertiary : v2Color.text)}
        >
          {resendIn > 0 ? `Resend in 0:${String(resendIn).padStart(2, '0')}` : 'Resend'}
        </Text>
      </Pressable>
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton
          label="Verify"
          testID="v2-verify"
          loading={state.otp.length === 6}
          onPress={() => dispatch({ type: 'verify' })}
        />
      </View>
    </View>
  );
}

export function TripsScreen({ state, dispatch, bottom, mode }: V2Api) {
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-trips">
      <Text style={fontStyle('title', 'semibold')}>Trips</Text>
      <Text style={styles.lead}>
        {mode === 'demo'
          ? 'Sample rides. Not a receipt and not your history.'
          : 'Live trip history is not on this screen yet. Completed rides stay on your account.'}
      </Text>
      {(mode === 'demo' ? state.past : []).map((trip) => (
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

export function AccountScreen({ state, dispatch, bottom, mode }: V2Api) {
  const phone = phoneFromNational(state.national);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-account">
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={fontStyle('title', 'semibold')}>
            {mode === 'demo' ? passengerProfile.name.slice(0, 1) : 'D'}
          </Text>
        </View>
        <View>
          <Text style={fontStyle('title', 'semibold')}>
            {mode === 'demo' ? passengerProfile.name : 'Your account'}
          </Text>
          <Text style={fontStyle('body', 'regular', v2Color.textSecondary)}>
            {phone ? maskNigerianPhone(phone) : mode === 'demo' ? passengerProfile.phoneMasked : ''}
          </Text>
        </View>
      </View>
      <Text style={styles.demo}>
        {mode === 'demo'
          ? DEMO_NOTE
          : 'Signed in to DROP. Profile editing arrives in a later update.'}
      </Text>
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
        <Text style={fontStyle('body', 'medium')}>
          {mode === 'demo' ? 'Rider view (demo)' : 'Rider app is separate'}
        </Text>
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
      <Text style={fontStyle('title', 'semibold')}>Demo keke</Text>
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
  demo: { ...fontStyle('caption', 'regular', v2Color.textSecondary), marginBottom: 12 },
  label: { ...fontStyle('label', 'medium', v2Color.textSecondary), marginBottom: 8 },
  kicker: { ...fontStyle('caption', 'semibold', v2Color.textSecondary), marginBottom: 4 },
  grow: { flex: 1 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  accentWord: { color: v2Color.accent },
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
  boxActive: { borderColor: v2Color.text, borderWidth: 1.5 },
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
