import { OTP_LENGTH, maskNigerianPhone } from '@drop/shared';
import { bodyText, displayText } from '@drop/ui';
import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScalePress } from '../components/ScalePress';
import { ref, refRadii } from '../theme';

/**
 * Passenger-local sign-in screens in the light reference style.
 * Same props, testIDs, and behavior as the shared dark versions in
 * packages/ui/src/sign-in.tsx; only the rendering differs.
 */

function SignInFrame({ testID, children }: { testID: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen} testID={testID}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.fill}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: Math.max(insets.top, 24),
              paddingBottom: Math.max(insets.bottom, 24),
            },
          ]}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function ErrorNotice({ message }: { message: string }) {
  return (
    <View style={styles.notice} accessibilityRole="alert">
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

function PillButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <ScalePress
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={[
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'ghost' && styles.buttonGhost,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text
        style={[
          styles.buttonLabel,
          variant === 'primary' ? styles.buttonLabelPrimary : styles.buttonLabelSurface,
          variant === 'ghost' && styles.buttonLabelGhost,
        ]}
      >
        {label}
      </Text>
    </ScalePress>
  );
}

export function PhoneSignIn({
  audience,
  national,
  error,
  busy,
  onChange,
  onSubmit,
  onPreview,
  demo = false,
}: {
  audience: 'Passenger' | 'Rider';
  national: string;
  error: string | null;
  busy: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onPreview?: () => void;
  /** No SMS provider. Copy must not claim a text was sent. */
  demo?: boolean;
}) {
  return (
    <SignInFrame testID="screen-phone">
      <View style={styles.copy}>
        <Text style={styles.wordmark}>DROP</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {audience === 'Rider' ? 'Ride with DROP' : 'Where to?'}
        </Text>
        <Text style={styles.body}>
          {audience === 'Rider'
            ? demo
              ? 'Preview the rider screens. No text is sent.'
              : 'Sign in with your Nigerian mobile number. We will text you a code.'
            : 'Book a Keke to yourself. Sign in with your Nigerian mobile number.'}
        </Text>
      </View>
      <View style={styles.form}>
        <Text style={styles.label}>Mobile number</Text>
        <View style={styles.phoneRow}>
          <View style={styles.prefix} accessibilityLabel="Nigeria country code +234">
            <Text style={styles.prefixText}>+234</Text>
          </View>
          <TextInput
            accessibilityLabel="Mobile number"
            accessibilityHint="Enter the number without the first 0, or with it."
            value={national}
            onChangeText={onChange}
            placeholder="801 234 5678"
            placeholderTextColor={ref.textSecondary}
            keyboardType="phone-pad"
            inputMode="tel"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={11}
            testID="phone-input"
            style={styles.phoneInput}
          />
        </View>
        <Text style={styles.hint}>
          {demo
            ? 'Demo: no text is sent. Your number stays on this screen.'
            : "We text a code. Your number stays off other people's screens."}
        </Text>
        {error ? <ErrorNotice message={error} /> : null}
        <PillButton
          label={busy ? 'Sending code…' : 'Send code'}
          onPress={onSubmit}
          disabled={busy}
          testID="send-code"
        />
        {onPreview ? (
          <PillButton
            label="Preview the screens"
            variant="ghost"
            onPress={onPreview}
            testID="preview"
          />
        ) : null}
      </View>
    </SignInFrame>
  );
}

export function CodeSignIn({
  phoneE164,
  code,
  error,
  busy,
  resendSeconds,
  onChange,
  onSubmit,
  onResend,
  onBack,
  demo = false,
}: {
  phoneE164: string;
  code: string;
  error: string | null;
  busy: boolean;
  resendSeconds: number;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
  onBack: () => void;
  /** No SMS provider. Copy must not claim a text was sent. */
  demo?: boolean;
}) {
  const cells = Array.from({ length: OTP_LENGTH }, (_, index) => code[index] ?? '');
  return (
    <SignInFrame testID="screen-code">
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={styles.title}>
          Enter the code
        </Text>
        <Text style={styles.body}>
          {demo
            ? 'Demo: no text is sent.'
            : `Sent by text to ${maskNigerianPhone(phoneE164)}. It expires soon.`}
        </Text>
      </View>
      <View style={styles.form}>
        <View style={styles.codeWrap}>
          <View style={styles.codeRow} accessibilityElementsHidden pointerEvents="none">
            {cells.map((digit, index) => (
              <View key={index} style={styles.codeCell}>
                <Text style={styles.codeDigit}>{digit}</Text>
              </View>
            ))}
          </View>
          <TextInput
            accessibilityLabel={demo ? '6 digit code' : '6 digit text message code'}
            value={code}
            onChangeText={onChange}
            keyboardType="number-pad"
            inputMode="numeric"
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
            maxLength={OTP_LENGTH}
            testID="code-input"
            style={styles.codeInput}
          />
        </View>
        {error ? <ErrorNotice message={error} /> : null}
        <PillButton
          label={busy ? 'Checking…' : 'Continue'}
          onPress={onSubmit}
          disabled={busy || code.length < OTP_LENGTH}
          testID="verify-code"
        />
        <PillButton
          label={resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : 'Resend code'}
          variant="secondary"
          onPress={onResend}
          disabled={busy || resendSeconds > 0}
          testID="resend-code"
        />
        <PillButton label="Change number" variant="ghost" onPress={onBack} testID="change-number" />
      </View>
    </SignInFrame>
  );
}

export function NameSignIn({
  name,
  error,
  busy,
  onChange,
  onSubmit,
}: {
  name: string;
  error: string | null;
  busy: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <SignInFrame testID="screen-name">
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={styles.title}>
          What should we call you?
        </Text>
        <Text style={styles.body}>This is the name riders see. You can use your first name.</Text>
      </View>
      <View style={styles.form}>
        <Text style={styles.label}>Your name</Text>
        <TextInput
          accessibilityLabel="Your name"
          value={name}
          onChangeText={onChange}
          placeholder="Ada Okonkwo"
          placeholderTextColor={ref.textSecondary}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          maxLength={80}
          testID="name-input"
          style={styles.nameInput}
        />
        {error ? <ErrorNotice message={error} /> : null}
        <PillButton
          label={busy ? 'Saving…' : 'Continue'}
          onPress={onSubmit}
          disabled={busy}
          testID="save-name"
        />
      </View>
    </SignInFrame>
  );
}

export function StatusMessage({
  testID,
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  testID: string;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  return (
    <SignInFrame testID={testID}>
      <View style={styles.copy}>
        <Text style={styles.wordmark}>DROP</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.body}>{body}</Text>
      </View>
      <View style={styles.form}>
        {actionLabel && onAction ? (
          <PillButton label={actionLabel} onPress={onAction} testID="status-action" />
        ) : null}
        {secondaryLabel && onSecondary ? (
          <PillButton
            label={secondaryLabel}
            variant="secondary"
            onPress={onSecondary}
            testID="status-secondary"
          />
        ) : null}
      </View>
    </SignInFrame>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ref.bg },
  fill: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    gap: 28,
  },
  copy: { gap: 8 },
  form: { gap: 10 },
  wordmark: {
    color: ref.accent,
    ...displayText(22),
    lineHeight: 28,
    letterSpacing: 1.4,
  },
  title: {
    color: ref.textPrimary,
    ...displayText(26),
  },
  body: {
    color: ref.textBody,
    fontSize: 15,
    lineHeight: 21,
    ...bodyText('500'),
  },
  label: {
    color: ref.textBody,
    fontSize: 13,
    lineHeight: 18,
    ...bodyText('600'),
  },
  hint: {
    color: ref.textBody,
    fontSize: 13,
    lineHeight: 18,
    ...bodyText('500'),
  },
  phoneRow: { flexDirection: 'row', gap: 8 },
  prefix: {
    minHeight: 52,
    minWidth: 84,
    paddingHorizontal: 16,
    borderRadius: refRadii.field,
    backgroundColor: ref.card,
    borderWidth: 1,
    borderColor: ref.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefixText: {
    color: ref.textPrimary,
    fontSize: 16,
    lineHeight: 21,
    ...bodyText('600'),
  },
  phoneInput: {
    flex: 1,
    minHeight: 52,
    borderRadius: refRadii.field,
    backgroundColor: ref.card,
    borderWidth: 1,
    borderColor: ref.cardBorder,
    color: ref.textPrimary,
    paddingHorizontal: 18,
    fontSize: 16,
    lineHeight: 21,
    ...bodyText('500'),
  },
  codeWrap: { position: 'relative' },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  codeCell: {
    flex: 1,
    minHeight: 56,
    borderRadius: refRadii.card,
    backgroundColor: ref.card,
    borderWidth: 1,
    borderColor: ref.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeDigit: {
    color: ref.accent,
    fontSize: 28,
    lineHeight: 34,
    ...bodyText('700'),
    fontVariant: ['tabular-nums'],
  },
  codeInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: 'transparent',
  },
  nameInput: {
    minHeight: 52,
    borderRadius: refRadii.field,
    backgroundColor: ref.card,
    borderWidth: 1,
    borderColor: ref.cardBorder,
    color: ref.textPrimary,
    paddingHorizontal: 18,
    fontSize: 16,
    lineHeight: 21,
    ...bodyText('500'),
  },
  notice: {
    backgroundColor: ref.dangerSoft,
    borderRadius: refRadii.card,
    padding: 12,
    borderWidth: 1,
    borderColor: ref.danger,
  },
  noticeText: {
    color: ref.danger,
    fontSize: 14,
    lineHeight: 19,
    ...bodyText('500'),
  },
  button: {
    minHeight: 52,
    borderRadius: refRadii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonPrimary: { backgroundColor: ref.ink },
  buttonSecondary: {
    backgroundColor: ref.card,
    borderWidth: 1,
    borderColor: ref.cardBorder,
  },
  buttonGhost: { backgroundColor: 'transparent', minHeight: 48 },
  buttonDisabled: { opacity: 0.55 },
  buttonLabel: {
    fontSize: 16,
    lineHeight: 21,
    ...bodyText('600'),
    textAlign: 'center',
  },
  buttonLabelPrimary: { color: ref.onInk },
  buttonLabelSurface: { color: ref.textPrimary },
  buttonLabelGhost: { color: ref.textBody },
});
