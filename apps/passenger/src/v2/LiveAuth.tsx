import { maskNigerianPhone, phoneFromNational } from '@drop/shared';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton, fontStyle } from './chrome';
import { v2Color, v2Space } from './tokens';

export function LivePhoneScreen({
  national,
  error,
  busy,
  onChange,
  onSubmit,
  bottom,
}: {
  national: string;
  error: string | null;
  busy: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  bottom: number;
}) {
  return (
    <View style={styles.page} testID="v2-screen-phone">
      <Text style={fontStyle('title', 'semibold')}>Your number</Text>
      <Text style={styles.lead}>Nigerian mobile. We will text a 6-digit code.</Text>
      <Text style={styles.label}>Mobile number</Text>
      <View style={styles.phoneRow}>
        <View style={styles.prefix}>
          <Text style={fontStyle('body', 'semibold')}>+234</Text>
        </View>
        <TextInput
          accessibilityLabel="Mobile number"
          testID="v2-phone"
          value={national}
          onChangeText={onChange}
          placeholder="801 234 5678"
          placeholderTextColor={v2Color.textTertiary}
          keyboardType="phone-pad"
          maxLength={11}
          style={styles.phoneInput}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton label="Continue" testID="v2-send-code" loading={busy} onPress={onSubmit} />
      </View>
    </View>
  );
}

export function LiveOtpScreen({
  national,
  code,
  error,
  busy,
  resendSeconds,
  onChange,
  onSubmit,
  onResend,
  onBack,
  bottom,
}: {
  national: string;
  code: string;
  error: string | null;
  busy: boolean;
  resendSeconds: number;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
  onBack: () => void;
  bottom: number;
}) {
  const phone = phoneFromNational(national);
  return (
    <View style={styles.page} testID="v2-screen-otp">
      <Pressable accessibilityRole="button" testID="v2-back" onPress={onBack}>
        <Text style={fontStyle('label', 'semibold')}>Back</Text>
      </Pressable>
      <Text style={[fontStyle('title', 'semibold'), { marginTop: 16 }]}>Enter the code</Text>
      <Text style={styles.lead}>
        {phone ? `Sent to ${maskNigerianPhone(phone)}.` : 'Enter the 6-digit code from the text.'}{' '}
        Live DROP does not accept a demo code.
      </Text>
      <TextInput
        accessibilityLabel="Sign-in code"
        testID="v2-otp"
        value={code}
        onChangeText={onChange}
        keyboardType="number-pad"
        maxLength={6}
        style={styles.otp}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        testID="v2-resend"
        disabled={resendSeconds > 0}
        onPress={onResend}
      >
        <Text style={fontStyle('label', 'semibold')}>
          {resendSeconds > 0 ? `Resend in 0:${String(resendSeconds).padStart(2, '0')}` : 'Resend'}
        </Text>
      </Pressable>
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton label="Verify" testID="v2-verify" loading={busy} onPress={onSubmit} />
      </View>
    </View>
  );
}

export function LiveNameScreen({
  name,
  error,
  busy,
  onChange,
  onSubmit,
  bottom,
}: {
  name: string;
  error: string | null;
  busy: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  bottom: number;
}) {
  return (
    <View style={styles.page} testID="v2-screen-name">
      <Text style={fontStyle('title', 'semibold')}>Your name</Text>
      <Text style={styles.lead}>Riders will see this name on the trip.</Text>
      <TextInput
        accessibilityLabel="Your name"
        testID="v2-name"
        value={name}
        onChangeText={onChange}
        style={styles.otp}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton label="Continue" testID="v2-save-name" loading={busy} onPress={onSubmit} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: v2Color.bg,
    paddingHorizontal: v2Space.lg,
    paddingTop: 24,
  },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 8, marginBottom: 16 },
  label: { ...fontStyle('label', 'medium', v2Color.textSecondary), marginBottom: 8 },
  phoneRow: { flexDirection: 'row', gap: 8 },
  prefix: {
    height: 52,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneInput: { flex: 1, height: 52, ...fontStyle('body', 'medium') },
  otp: {
    height: 52,
    borderRadius: 16,
    backgroundColor: v2Color.fill,
    paddingHorizontal: 14,
    ...fontStyle('title', 'semibold'),
    marginBottom: 12,
  },
  error: { ...fontStyle('label', 'medium', v2Color.danger), marginTop: 8 },
  grow: { flex: 1 },
});
