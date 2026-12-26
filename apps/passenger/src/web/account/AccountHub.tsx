import { useMemo, useState, type ReactNode } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassButton } from '../../components/glassyui/glass-button';
import { GlassSurface } from '../../components/glassyui/glass-surface';
import { AddAccountIcon, Feather, type FeatherName } from '../../v2/Feather';

import type { V2Api } from '../../v2/api';
import { PrimaryButton, TabBar, fontStyle } from '../../v2/chrome';
import { fareLabel } from '../../v2/flow';
import { v2Color, v2Radius, v2Size, v2Space } from '../../v2/tokens';
import { APP_LANGUAGES, LANGUAGE_LABELS } from '../i18n';
import { demoFaqs, demoPromoCodes } from '../mock/account';
import { useAppPrefs, type AppAppearance } from '../preferences';
import { goWebSurface } from '../surface';
import { AccountCenter, AppSettings } from './AccountCenter';
import { readAccount, writeAccount } from './accountService';
import { type AccountData, type SavedPlace } from './store';
import { cardError, contactError, maskLast4, profileError, promoError } from './validate';

type Screen =
  | 'home'
  | 'center'
  | 'verify'
  | 'profile'
  | 'payment'
  | 'support'
  | 'faq'
  | 'contact'
  | 'report'
  | 'rideHelp'
  | 'safety'
  | 'places'
  | 'settings'
  | 'notifications'
  | 'privacy'
  | 'language'
  | 'appearance'
  | 'permissions'
  | 'manage'
  | 'plus'
  | 'promos'
  | 'family'
  | 'work';

type IconName = FeatherName;

export function AccountHub({ state, dispatch, bottom, places }: V2Api) {
  const { palette } = useAppPrefs();
  const [data, setData] = useState<AccountData>(() => readAccount());
  const [stack, setStack] = useState<Screen[]>(() => {
    try {
      if (sessionStorage.getItem('drop.account.open') === 'support') {
        sessionStorage.removeItem('drop.account.open');
        return ['home', 'support'];
      }
    } catch {
      // Ignore storage failures and stay on Account home.
    }
    return ['home'];
  });
  const screen = stack[stack.length - 1] ?? 'home';

  function commit(next: AccountData) {
    setData(next);
    writeAccount(next);
  }
  function open(next: Screen) {
    setStack((current) => [...current, next]);
  }
  function back() {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  }

  const body =
    screen === 'home' ? (
      <Home data={data} onOpen={open} onCenter={() => open('center')} onCommit={commit} />
    ) : screen === 'center' ? (
      <AccountCenter
        data={data}
        onCommit={commit}
        onClose={back}
        onDelete={() => {
          try {
            localStorage.removeItem('drop.account.v1');
          } catch {
            // Ignore storage failures.
          }
          dispatch({ type: 'hydrate', patch: { route: 'home', stack: [] } });
        }}
      />
    ) : (
      <Sub
        screen={screen}
        data={data}
        places={places}
        past={state.past}
        onBack={back}
        onOpen={open}
        onCommit={commit}
        onNotice={(message) => dispatch({ type: 'notice', message })}
        onSignOut={() => dispatch({ type: 'hydrate', patch: { route: 'home', stack: [] } })}
      />
    );

  return (
    <View
      pointerEvents="auto"
      style={[styles.page, { backgroundColor: palette.bg }]}
      testID="v2-screen-account"
    >
      <View style={styles.body}>{body}</View>
      <TabBar tab="account" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
    </View>
  );
}

function Home({
  data,
  onOpen,
  onCenter,
  onCommit,
}: {
  data: AccountData;
  onOpen: (screen: Screen) => void;
  onCenter: () => void;
  onCommit: (next: AccountData) => void;
}) {
  const { palette, t } = useAppPrefs();
  const [addingAccount, setAddingAccount] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const savedAccounts = data.accounts?.length
    ? data.accounts
    : [{ id: 'primary', name: data.name, phone: data.phone, email: data.email }];

  function handleAddAccount() {
    const trimmedName = newName.trim();
    const trimmedPhone = newPhone.trim();
    if (trimmedName.length < 2) {
      setAddError('Enter a name for the new account.');
      return;
    }
    if (trimmedPhone.replace(/\D/g, '').length < 10) {
      setAddError('Enter a valid phone number.');
      return;
    }
    const created = {
      id: `acct-${Date.now()}`,
      name: trimmedName,
      phone: trimmedPhone,
      email: `${trimmedName.toLowerCase().replace(/\s+/g, '.')}@drop.ng`,
    };
    onCommit({
      ...data,
      name: created.name,
      phone: created.phone,
      email: created.email,
      accounts: [...savedAccounts, created],
    });
    setNewName('');
    setNewPhone('');
    setAddError(null);
    setAddingAccount(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} testID="v2-account-home">
      <Text style={fontStyle('title', 'medium', palette.text)}>{t('account.title')}</Text>
      <View style={styles.identity}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('account.addAnother')}
          testID="v2-add-account"
          onPress={() => setAddingAccount((open) => !open)}
          style={({ pressed }) => [
            styles.addAccountHero,
            {
              borderColor:
                palette.mode === 'dark' ? 'rgba(255,255,255,0.20)' : 'rgba(16,16,16,0.16)',
            },
            pressed && { opacity: 0.72 },
          ]}
          {...(Platform.OS === 'web' ? ({ title: t('account.addAnother') } as object) : {})}
        >
          <AddAccountIcon size={24} color={palette.ink} strokeWidth={1.3} />
        </Pressable>
      </View>
      {addingAccount ? (
        <GlassSurface
          preset="subtle"
          elevation="base"
          style={styles.glassPanel}
          testID="v2-add-account-card"
        >
          <Text style={fontStyle('headline', 'medium', palette.text)}>
            {t('account.accounts')}
          </Text>
          {savedAccounts.map((acct) => {
            const active = acct.name === data.name && acct.phone === data.phone;
            return (
              <Pressable
                key={acct.id}
                accessibilityRole="button"
                testID={`v2-switch-account-${acct.id}`}
                onPress={() => {
                  onCommit({
                    ...data,
                    name: acct.name,
                    phone: acct.phone,
                    email: acct.email,
                  });
                  setAddingAccount(false);
                }}
                style={[
                  styles.line,
                  { borderBottomColor: palette.line },
                  active && { backgroundColor: palette.fill, borderRadius: 8, paddingHorizontal: 8 },
                ]}
              >
                <View style={styles.grow}>
                  <Text style={fontStyle('body', 'regular', palette.text)}>{acct.name}</Text>
                </View>
                {active ? (
                  <Feather name="check" size={16} color={v2Color.success} />
                ) : (
                  <Text style={fontStyle('caption', 'light', palette.textSecondary)}>
                    {t('account.switch')}
                  </Text>
                )}
              </Pressable>
            );
          })}
          <Text style={[fontStyle('label', 'regular', palette.textSecondary), { marginTop: 6 }]}>
            {t('account.addAnother')}
          </Text>
          <Field
            label={t('account.name')}
            value={newName}
            onChange={setNewName}
            testID="v2-new-account-name"
          />
          <Field
            label="Phone"
            value={newPhone}
            onChange={setNewPhone}
            testID="v2-new-account-phone"
            keyboard="phone-pad"
          />
          {addError ? <Text style={styles.error}>{addError}</Text> : null}
          <PrimaryButton
            label={t('account.addBtn')}
            testID="v2-confirm-add-account"
            onPress={handleAddAccount}
          />
        </GlassSurface>
      ) : null}
      <Pressable
        accessibilityRole="button"
        testID="v2-open-verify"
        onPress={() => onOpen('verify')}
        style={styles.verify}
      >
        <View style={styles.verifyIcon}>
          <Feather name="shield" size={17} color={v2Color.success} />
        </View>
        <View style={styles.grow}>
          <Text style={fontStyle('body', 'regular', '#101010')}>{t('account.verifyTitle')}</Text>
          <Text style={fontStyle('caption', 'medium', v2Color.success)}>
            {data.verified === 'verified'
              ? t('account.verified')
              : data.verified === 'pending'
                ? t('account.pending')
                : t('account.verifyCta')}
          </Text>
        </View>
      </Pressable>
      <Group>
        <Row icon="user" label={t('account.profile')} testID="v2-edit-profile" onPress={onCenter} />
        <Row
          icon="credit-card"
          label={t('account.payment')}
          testID="v2-open-payment"
          onPress={() => onOpen('payment')}
        />
        <Row
          icon="help-circle"
          label={t('account.support')}
          testID="v2-open-support"
          onPress={() => onOpen('support')}
        />
        <Row
          icon="shield"
          label={t('account.safety')}
          testID="v2-open-safety"
          onPress={() => onOpen('safety')}
        />
        <Row
          icon="map-pin"
          label={t('account.savedPlaces')}
          testID="v2-open-places"
          onPress={() => onOpen('places')}
        />
        <Row
          icon="settings"
          label={t('account.settings')}
          testID="v2-open-settings"
          onPress={() => onOpen('settings')}
          last
        />
      </Group>
      <Group>
        <Row
          icon="star"
          label={t('account.dropPlus')}
          sub={t('account.dropPlusSub')}
          testID="v2-open-plus"
          onPress={() => onOpen('plus')}
        />
        <Row
          icon="tag"
          label={t('account.promotions')}
          sub={t('account.promotionsSub')}
          testID="v2-open-promos"
          onPress={() => onOpen('promos')}
        />
        <Row
          icon="users"
          label={t('account.family')}
          sub={t('account.familySub')}
          testID="v2-open-family"
          onPress={() => onOpen('family')}
        />
        <Row
          icon="briefcase"
          label={t('account.work')}
          sub={t('account.workSub')}
          testID="v2-open-work"
          onPress={() => onOpen('work')}
          last
        />
      </Group>
      <Group>
        <Row
          icon="navigation"
          label={t('account.riderMode')}
          sub={t('account.riderModeSub')}
          testID="web-surface-rider"
          onPress={() => goWebSurface('rider')}
        />
        <Row
          icon="monitor"
          label={t('account.operations')}
          sub={t('account.operationsSub')}
          testID="web-surface-admin"
          onPress={() => goWebSurface('admin')}
          last
        />
      </Group>
    </ScrollView>
  );
}

function Sub({
  screen,
  data,
  places,
  past,
  onBack,
  onOpen,
  onCommit,
  onNotice,
  onSignOut,
}: {
  screen: Screen;
  data: AccountData;
  places: V2Api['places'];
  past: V2Api['state']['past'];
  onBack: () => void;
  onOpen: (screen: Screen) => void;
  onCommit: (data: AccountData) => void;
  onNotice: (message: string) => void;
  onSignOut: () => void;
}) {
  const { palette, t } = useAppPrefs();
  const titleMap: Partial<Record<Screen, string>> = {
    verify: t('account.verifyCta'),
    profile: t('account.profile'),
    payment: t('account.payment'),
    support: t('account.support'),
    faq: t('support.faq'),
    contact: t('support.contact'),
    report: t('support.report'),
    rideHelp: t('support.rideHelp'),
    safety: t('account.safety'),
    places: t('account.savedPlaces'),
    settings: t('account.settings'),
    notifications: t('home.notifications'),
    privacy: t('center.privacy'),
    language: t('settings.language'),
    appearance: t('settings.appearance'),
    permissions: 'Permissions',
    manage: t('account.title'),
    plus: t('account.dropPlus'),
    promos: t('account.promotions'),
    family: t('account.family'),
    work: t('account.work'),
  };
  const title = titleMap[screen] ?? t('account.title');
  return (
    <View style={[styles.grow, { backgroundColor: palette.bg }]} testID={screenTest[screen]}>
      <View style={styles.subHead}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          testID="v2-back"
          onPress={onBack}
          style={styles.back}
        >
          <Feather name="chevron-left" size={20} color={palette.ink} />
        </Pressable>
        <Text style={fontStyle('title', 'medium', palette.text)}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {screen === 'verify' ? <Verify data={data} onCommit={onCommit} /> : null}
        {screen === 'profile' ? <Profile data={data} onCommit={onCommit} /> : null}
        {screen === 'payment' ? <Payment data={data} past={past} onCommit={onCommit} /> : null}
        {screen === 'support' ? <Support onOpen={onOpen} /> : null}
        {screen === 'faq' ? <Faq /> : null}
        {screen === 'contact' ? <Contact onNotice={onNotice} /> : null}
        {screen === 'report' ? <Report onNotice={onNotice} /> : null}
        {screen === 'rideHelp' ? <RideHelp onOpen={onOpen} /> : null}
        {screen === 'safety' ? <Safety data={data} onCommit={onCommit} /> : null}
        {screen === 'places' ? <Places data={data} places={places} onCommit={onCommit} /> : null}
        {screen === 'settings' ? (
          <AppSettings
            data={data}
            onCommit={onCommit}
            onOpen={onOpen}
            onDelete={() => {
              try {
                localStorage.removeItem('drop.account.v1');
              } catch {
                // Ignore storage failures.
              }
              onSignOut();
            }}
          />
        ) : null}
        {screen === 'notifications' ? <Notifications data={data} onCommit={onCommit} /> : null}
        {screen === 'privacy' ? (
          <Copy text="Your trip history and profile details are stored securely for your account." />
        ) : null}
        {screen === 'language' ? <Language data={data} onCommit={onCommit} /> : null}
        {screen === 'appearance' ? <Appearance data={data} onCommit={onCommit} /> : null}
        {screen === 'permissions' ? (
          <Copy text="Location access is managed through your browser settings." />
        ) : null}
        {screen === 'manage' ? <Manage onSignOut={onSignOut} /> : null}
        {screen === 'plus' ? <Plus /> : null}
        {screen === 'promos' ? <Promos data={data} onCommit={onCommit} /> : null}
        {screen === 'family' ? <Family data={data} onCommit={onCommit} /> : null}
        {screen === 'work' ? <Work data={data} past={past} onCommit={onCommit} /> : null}
      </ScrollView>
    </View>
  );
}

const titles: Partial<Record<Screen, string>> = {
  verify: 'Verify identity',
  profile: 'Profile',
  payment: 'Payment',
  support: 'Support',
  faq: 'Help centre',
  contact: 'Contact',
  report: 'Report an issue',
  rideHelp: 'Ride help',
  safety: 'Safety',
  places: 'Saved places',
  settings: 'Settings',
  notifications: 'Notifications',
  privacy: 'Privacy',
  language: 'Language',
  appearance: 'Appearance',
  permissions: 'Permissions',
  manage: 'Account',
  plus: 'Drop Plus',
  promos: 'Promotions',
  family: 'Family Profile',
  work: 'Work Profile',
};

const screenTest: Partial<Record<Screen, string>> = {
  profile: 'v2-screen-edit-profile',
  payment: 'v2-screen-payment',
  support: 'v2-screen-support',
  safety: 'v2-screen-safety',
  places: 'v2-screen-places',
  settings: 'v2-screen-settings',
  notifications: 'v2-screen-notifications',
  plus: 'v2-screen-plus',
  promos: 'v2-screen-promos',
  family: 'v2-screen-family',
  work: 'v2-screen-work',
  verify: 'v2-screen-verify',
};

function Verify({ data, onCommit }: { data: AccountData; onCommit: (data: AccountData) => void }) {
  const [nin, setNin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>
        Verify your National Identification Number (NIN) for smoother and safer rides.
      </Text>
      <Field label="NIN" value={nin} onChange={setNin} testID="v2-nin" keyboard="number-pad" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        label={busy ? 'Submitting…' : 'Submit verification'}
        testID="v2-submit-nin"
        loading={busy}
        onPress={() => {
          if (!/^\d{11}$/.test(nin.trim())) {
            setError('Enter an 11-digit NIN.');
            return;
          }
          setError(null);
          setBusy(true);
          setTimeout(() => {
            onCommit({ ...data, verified: 'verified' });
            setBusy(false);
          }, 350);
        }}
      />
      {data.verified === 'verified' ? (
        <Text style={styles.ok} testID="v2-verify-status">
          Identity verified.
        </Text>
      ) : null}
    </View>
  );
}

function Profile({ data, onCommit }: { data: AccountData; onCommit: (data: AccountData) => void }) {
  const { palette, t } = useAppPrefs();
  const [name, setName] = useState(data.name);
  const [email, setEmail] = useState(data.email);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  return (
    <GlassSurface preset="subtle" elevation="base" style={styles.glassPanel}>
      <Text style={fontStyle('caption', 'light', palette.textSecondary)}>
        Update your name and email address.
      </Text>
      <Avatar data={{ ...data, name }} onPhoto={(photo) => onCommit({ ...data, photo })} />
      <Field label={t('account.name')} value={name} onChange={setName} testID="v2-profile-name" />
      <Field
        label={t('center.email')}
        value={email}
        onChange={setEmail}
        testID="v2-profile-email"
        keyboard="email-address"
      />
      {error ? (
        <Text style={styles.error} testID="v2-profile-error">
          {error}
        </Text>
      ) : null}
      {saved ? <Text style={styles.ok}>Profile saved.</Text> : null}
      <PrimaryButton
        label={t('center.save')}
        testID="v2-save-profile"
        onPress={() => {
          const next = profileError(name, email, data.phone);
          setError(next);
          setSaved(false);
          if (next) return;
          onCommit({ ...data, name: name.trim(), email: email.trim() });
          setSaved(true);
        }}
      />
    </GlassSurface>
  );
}

function Payment({
  data,
  past,
  onCommit,
}: {
  data: AccountData;
  past: V2Api['state']['past'];
  onCommit: (data: AccountData) => void;
}) {
  const { palette, t } = useAppPrefs();
  const [last4, setLast4] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.stack}>
      <Text style={fontStyle('body', 'light', palette.textSecondary)}>{t('payment.lead')}</Text>
      <GlassSurface
        preset="subtle"
        elevation="base"
        style={styles.glassPanel}
        testID="v2-payment-glass"
      >
        {data.methods.map((method) => (
          <View
            key={method.id}
            style={[styles.line, { borderBottomColor: palette.line }]}
            testID={`v2-pay-${method.id}`}
          >
            <View style={styles.grow}>
              <Text style={fontStyle('body', 'regular', palette.text)}>
                {method.kind === 'cash' ? t('choose.cash') : `Card ${maskLast4(method.last4 ?? '')}`}
              </Text>
              <Text style={fontStyle('caption', 'light', palette.textSecondary)}>
                {data.defaultPayId === method.id ? t('payment.default') : t('payment.saved')}
              </Text>
            </View>
            {data.defaultPayId !== method.id ? (
              <GlassButton
                size="sm"
                variant="soft"
                label={t('payment.setDefault')}
                testID={`v2-pay-default-${method.id}`}
                onPress={() => onCommit({ ...data, defaultPayId: method.id })}
              />
            ) : null}
            {method.kind !== 'cash' ? (
              <Pressable
                accessibilityRole="button"
                testID={`v2-pay-remove-${method.id}`}
                onPress={() =>
                  onCommit({
                    ...data,
                    methods: data.methods.filter((item) => item.id !== method.id),
                    defaultPayId: data.defaultPayId === method.id ? 'cash' : data.defaultPayId,
                  })
                }
                style={styles.small}
              >
                <Text style={fontStyle('caption', 'regular', v2Color.danger)}>
                  {t('payment.remove')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ))}
        <Field
          label={`${t('payment.addCard')} · last 4 digits`}
          value={last4}
          onChange={setLast4}
          testID="v2-card-last4"
          keyboard="number-pad"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton
          label={t('payment.addCard')}
          testID="v2-add-card"
          onPress={() => {
            const next = cardError(last4);
            setError(next);
            if (next) return;
            const id = `card-${last4}`;
            onCommit({
              ...data,
              methods: [
                ...data.methods.filter((item) => item.id !== id),
                { id, label: 'Card', kind: 'card', last4 },
              ],
            });
            setLast4('');
          }}
        />
      </GlassSurface>
      <Text style={fontStyle('headline', 'medium', palette.text)}>{t('payment.history')}</Text>
      <GlassSurface preset="subtle" elevation="base" style={styles.glassPanel}>
        {past.length === 0 ? (
          <Text style={fontStyle('caption', 'light', palette.textSecondary)} testID="v2-pay-empty">
            {t('payment.noReceipts')}
          </Text>
        ) : (
          past.map((trip) => (
            <View key={trip.id} style={[styles.line, { borderBottomColor: palette.line }]}>
              <View style={styles.grow}>
                <Text style={fontStyle('body', 'regular', palette.text)}>{trip.route}</Text>
                <Text style={fontStyle('caption', 'light', palette.textSecondary)}>
                  {trip.when} · {t('choose.cash')}
                </Text>
              </View>
              <Text style={fontStyle('body', 'medium', palette.text)}>
                {fareLabel(trip.fareKobo)}
              </Text>
            </View>
          ))
        )}
      </GlassSurface>
    </View>
  );
}

function Support({ onOpen }: { onOpen: (screen: Screen) => void }) {
  const { t } = useAppPrefs();
  return (
    <Group>
      <Row
        icon="book-open"
        label={t('support.faq')}
        testID="v2-support-faq"
        onPress={() => onOpen('faq')}
      />
      <Row
        icon="mail"
        label={t('support.contact')}
        testID="v2-support-contact"
        onPress={() => onOpen('contact')}
      />
      <Row
        icon="flag"
        label={t('support.report')}
        testID="v2-support-report"
        onPress={() => onOpen('report')}
      />
      <Row
        icon="navigation"
        label={t('support.rideHelp')}
        testID="v2-support-ride"
        onPress={() => onOpen('rideHelp')}
        last
      />
    </Group>
  );
}

function Faq() {
  const { palette } = useAppPrefs();
  return (
    <View style={styles.stack}>
      {demoFaqs.map((item) => (
        <GlassSurface key={item.q} preset="subtle" elevation="base" style={styles.glassPanel}>
          <Text style={fontStyle('body', 'medium', palette.text)}>{item.q}</Text>
          <Text style={fontStyle('caption', 'light', palette.textSecondary)}>{item.a}</Text>
        </GlassSurface>
      ))}
    </View>
  );
}

function Contact({ onNotice }: { onNotice: (message: string) => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Send a message to DROP support.</Text>
      <Field label="Message" value={note} onChange={setNote} testID="v2-contact-note" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        label="Send message"
        testID="v2-contact-send"
        onPress={() => {
          if (note.trim().length < 8) {
            setError('Write at least 8 characters.');
            return;
          }
          setError(null);
          setNote('');
          onNotice('Message sent to DROP support.');
        }}
      />
    </View>
  );
}

function Report({ onNotice }: { onNotice: (message: string) => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Tell us what happened and our team will review it.</Text>
      <Field label="What happened?" value={note} onChange={setNote} testID="v2-account-report" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        label="Submit report"
        testID="v2-account-report-send"
        onPress={() => {
          if (!note.trim()) {
            setError('Add a short note.');
            return;
          }
          setError(null);
          setNote('');
          onNotice('Report submitted.');
        }}
      />
    </View>
  );
}

function RideHelp({ onOpen }: { onOpen: (screen: Screen) => void }) {
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Get help with a lost item, fare question, or recent ride.</Text>
      <PrimaryButton
        label="Report this ride"
        testID="v2-ride-help-report"
        onPress={() => onOpen('report')}
      />
    </View>
  );
}

function Safety({ data, onCommit }: { data: AccountData; onCommit: (data: AccountData) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.stack}>
      <View style={styles.card} testID="v2-sos-offline">
        <Text style={fontStyle('body', 'medium')}>Emergency assistance</Text>
        <Text style={styles.lead}>
          Use your phone’s emergency number if you need immediate help.
        </Text>
      </View>
      <Toggle
        label="Share trip status"
        value={data.shareTrip}
        testID="v2-share-trip"
        onPress={() => onCommit({ ...data, shareTrip: !data.shareTrip })}
      />
      <Toggle
        label="Safety tips before a ride"
        value={data.safetyTips}
        testID="v2-safety-tips"
        onPress={() => onCommit({ ...data, safetyTips: !data.safetyTips })}
      />
      <Text style={fontStyle('body', 'semibold')}>Emergency contacts</Text>
      {data.contacts.length === 0 ? (
        <Text style={styles.lead}>No contacts saved on this device.</Text>
      ) : null}
      {data.contacts.map((contact) => (
        <View key={contact.id} style={styles.line}>
          <View style={styles.grow}>
            <Text style={fontStyle('body', 'medium')}>{contact.name}</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
              {contact.phone}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            testID={`v2-contact-remove-${contact.id}`}
            onPress={() =>
              onCommit({
                ...data,
                contacts: data.contacts.filter((item) => item.id !== contact.id),
              })
            }
            style={styles.small}
          >
            <Text style={fontStyle('caption', 'semibold', v2Color.danger)}>Remove</Text>
          </Pressable>
        </View>
      ))}
      <Field label="Contact name" value={name} onChange={setName} testID="v2-contact-name" />
      <Field
        label="Contact phone"
        value={phone}
        onChange={setPhone}
        testID="v2-contact-phone"
        keyboard="phone-pad"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        label="Add contact"
        testID="v2-add-contact"
        onPress={() => {
          const next = contactError(name, phone);
          setError(next);
          if (next) return;
          onCommit({
            ...data,
            contacts: [
              ...data.contacts,
              { id: `c-${Date.now()}`, name: name.trim(), phone: phone.trim() },
            ],
          });
          setName('');
          setPhone('');
        }}
      />
    </View>
  );
}

function Places({
  data,
  places,
  onCommit,
}: {
  data: AccountData;
  places: V2Api['places'];
  onCommit: (data: AccountData) => void;
}) {
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState<'Home' | 'Work' | 'Custom'>('Home');
  const [custom, setCustom] = useState('');
  const [error, setError] = useState<string | null>(null);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return places.slice(0, 6);
    return places.filter((place) => place.name.toLowerCase().includes(q)).slice(0, 6);
  }, [places, query]);

  function save(placeId: string, name: string) {
    const label = slot === 'Custom' ? custom.trim() : slot;
    if (slot === 'Custom' && label.length < 2) {
      setError('Name this place.');
      return;
    }
    const next: SavedPlace = { id: `${slot}-${placeId}`, label, placeId, name };
    onCommit({
      ...data,
      places: [...data.places.filter((item) => item.label !== label || slot === 'Custom'), next],
    });
    setError(null);
    setQuery('');
  }

  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>
        Search uses the same place list as booking. Google Places results appear here when that
        search is available.
      </Text>
      {(['Home', 'Work', 'Custom'] as const).map((item) => {
        const saved = data.places.find((place) => place.label === item);
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            testID={`v2-place-slot-${item.toLowerCase()}`}
            onPress={() => setSlot(item)}
            style={[styles.line, slot === item && styles.lineOn]}
          >
            <View style={styles.grow}>
              <Text style={fontStyle('body', 'semibold')}>{item}</Text>
              <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                {item === 'Custom' ? 'Add a named place' : (saved?.name ?? 'Not set')}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {data.places
        .filter((place) => place.label !== 'Home' && place.label !== 'Work')
        .map((place) => (
          <View key={place.id} style={styles.line}>
            <View style={styles.grow}>
              <Text style={fontStyle('body', 'medium')}>{place.label}</Text>
              <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                {place.name}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              testID={`v2-place-remove-${place.id}`}
              onPress={() =>
                onCommit({ ...data, places: data.places.filter((item) => item.id !== place.id) })
              }
              style={styles.small}
            >
              <Text style={fontStyle('caption', 'semibold', v2Color.danger)}>Remove</Text>
            </Pressable>
          </View>
        ))}
      {slot === 'Custom' ? (
        <Field label="Place name" value={custom} onChange={setCustom} testID="v2-place-label" />
      ) : null}
      <Field label="Search places" value={query} onChange={setQuery} testID="v2-place-search" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {matches.length === 0 ? (
        <Text style={styles.lead} testID="v2-place-empty">
          No places match that search.
        </Text>
      ) : (
        matches.map((place) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            testID={`v2-save-place-${place.id}`}
            onPress={() => save(place.id, place.name)}
            style={styles.line}
          >
            <Text style={fontStyle('body', 'medium')}>{place.name}</Text>
          </Pressable>
        ))
      )}
      {slot !== 'Custom' && data.places.some((place) => place.label === slot) ? (
        <PrimaryButton
          label={`Remove ${slot}`}
          testID="v2-place-clear"
          onPress={() =>
            onCommit({ ...data, places: data.places.filter((place) => place.label !== slot) })
          }
        />
      ) : null}
    </View>
  );
}

function Notifications({
  data,
  onCommit,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
}) {
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>
        Preferences stay on this device. Push delivery is not configured.
      </Text>
      <Toggle
        label={`Trip updates: ${data.tripUpdates ? 'On' : 'Off'}`}
        value={data.tripUpdates}
        testID="v2-pref-trips"
        onPress={() => onCommit({ ...data, tripUpdates: !data.tripUpdates })}
      />
      <Toggle
        label={`Safety alerts: ${data.safetyAlerts ? 'On' : 'Off'}`}
        value={data.safetyAlerts}
        testID="v2-pref-safety"
        onPress={() => onCommit({ ...data, safetyAlerts: !data.safetyAlerts })}
      />
      <PrimaryButton
        label="Save preferences"
        testID="v2-save-notifications"
        onPress={() => onCommit({ ...data })}
      />
      <Text style={styles.lead} testID="v2-notifications-saved">
        Saved locally. Push delivery is still not configured.
      </Text>
    </View>
  );
}

function Appearance({
  data,
  onCommit,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
}) {
  const { appearance, setAppearance, palette, t } = useAppPrefs();
  const modes: { id: AppAppearance; label: string; sub: string }[] = [
    { id: 'system', label: t('settings.system'), sub: t('settings.systemSub') },
    { id: 'light', label: t('settings.light'), sub: t('settings.lightSub') },
    { id: 'dark', label: t('settings.dark'), sub: t('settings.darkSub') },
    { id: 'warm', label: t('settings.warm'), sub: t('settings.warmSub') },
  ];
  return (
    <View style={styles.stack} testID="v2-screen-appearance">
      <Text style={fontStyle('body', 'light', palette.textSecondary)}>
        {t('settings.appearanceLead')}
      </Text>
      <GlassSurface preset="subtle" elevation="base" style={styles.glassGroup}>
        {modes.map((item, idx) => {
          const active = appearance === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              testID={`v2-appearance-${item.id}`}
              onPress={() => {
                setAppearance(item.id);
                onCommit({ ...data, appearance: item.id });
              }}
              style={[
                styles.row,
                idx < modes.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: palette.line,
                },
              ]}
            >
              <View style={styles.grow}>
                <Text
                  style={fontStyle('body', active ? 'medium' : 'regular', palette.text)}
                >
                  {item.label}
                </Text>
                <Text style={fontStyle('caption', 'light', palette.textSecondary)}>
                  {item.sub}
                </Text>
              </View>
              {active ? <Feather name="check" size={16} color={palette.ink} strokeWidth={1.5} /> : null}
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

function Language({
  data,
  onCommit,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
}) {
  const { language, setLanguage, palette, t } = useAppPrefs();
  return (
    <View style={styles.stack} testID="v2-screen-language">
      <Text style={fontStyle('body', 'light', palette.textSecondary)}>
        {t('settings.languageLead')}
      </Text>
      <GlassSurface preset="subtle" elevation="base" style={styles.glassGroup}>
        {APP_LANGUAGES.map((code, idx) => {
          const active = language === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              testID={`v2-lang-${code}`}
              onPress={() => {
                setLanguage(code);
                onCommit({ ...data, language: code });
              }}
              style={[
                styles.row,
                idx < APP_LANGUAGES.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: palette.line,
                },
              ]}
            >
              <View style={styles.grow}>
                <Text style={fontStyle('body', active ? 'medium' : 'regular', palette.text)}>
                  {LANGUAGE_LABELS[code]}
                </Text>
              </View>
              {active ? <Feather name="check" size={16} color={palette.ink} strokeWidth={1.5} /> : null}
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

function Manage({ onSignOut }: { onSignOut: () => void }) {
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>
        Deleting a live account is not available. This preview can clear the local Account data.
      </Text>
      <PrimaryButton
        label="Clear local Account data"
        testID="v2-clear-account"
        onPress={() => {
          try {
            localStorage.removeItem('drop.account.v1');
          } catch {
            // Ignore storage failures.
          }
          onSignOut();
        }}
      />
    </View>
  );
}

function Plus() {
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Unlock extra benefits across your DROP rides.</Text>
      {[
        'Priority matching during peak hours',
        'Saved ride preferences',
        'Member support queue',
      ].map((item) => (
        <Text key={item} style={fontStyle('body', 'medium')}>
          {item}
        </Text>
      ))}
      <View style={styles.card}>
        <Text style={fontStyle('body', 'medium')}>Plan</Text>
        <Text style={styles.lead}>Membership plans are coming soon.</Text>
      </View>
      <PrimaryButton label="Coming soon" testID="v2-plus-upgrade" onPress={() => undefined} />
    </View>
  );
}

function Promos({ data, onCommit }: { data: AccountData; onCommit: (data: AccountData) => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Enter a promo code to apply it to your next ride.</Text>
      <Field label="Promo code" value={code} onChange={setCode} testID="v2-promo-code" />
      {error ? (
        <Text style={styles.error} testID="v2-promo-error">
          {error}
        </Text>
      ) : null}
      {status ? <Text style={styles.ok}>{status}</Text> : null}
      <PrimaryButton
        label="Apply code"
        testID="v2-promo-apply"
        onPress={() => {
          const next = promoError(code);
          setError(next);
          setStatus(null);
          if (next) return;
          const found = demoPromoCodes.find((item) => item.code === code.trim().toUpperCase());
          if (!found) {
            setError('That promo code was not found.');
            return;
          }
          if (found.status === 'expired') {
            setError('That code has expired.');
            return;
          }
          onCommit({ ...data, appliedPromo: found.code });
          setStatus(`${found.code} applied. ${found.label}.`);
        }}
      />
      {demoPromoCodes.map((item) => (
        <View key={item.code} style={styles.line} testID={`v2-promo-${item.code}`}>
          <View style={styles.grow}>
            <Text style={fontStyle('body', 'medium')}>{item.code}</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>{item.label}</Text>
          </View>
          <Text
            style={fontStyle(
              'caption',
              'medium',
              item.status === 'expired' ? v2Color.danger : v2Color.success,
            )}
          >
            {data.appliedPromo === item.code
              ? 'Applied'
              : item.status === 'expired'
                ? 'Expired'
                : 'Available'}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Family({ data, onCommit }: { data: AccountData; onCommit: (data: AccountData) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Invite family members to share ride management.</Text>
      {data.family.length === 0 ? (
        <Text style={styles.lead}>No family members added yet.</Text>
      ) : null}
      {data.family.map((member) => (
        <View key={member.id} style={styles.line}>
          <Text style={fontStyle('body', 'medium')}>
            {member.name} · {member.status}
          </Text>
        </View>
      ))}
      <Field label="Member name" value={name} onChange={setName} testID="v2-family-name" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        label="Send invite"
        testID="v2-family-invite"
        onPress={() => {
          if (name.trim().length < 2) {
            setError('Enter a name.');
            return;
          }
          setError(null);
          onCommit({
            ...data,
            family: [
              ...data.family,
              { id: `f-${Date.now()}`, name: name.trim(), status: 'invited' },
            ],
          });
          setName('');
        }}
      />
      <Toggle
        label="Use my default payment for family rides"
        value={data.familyPay}
        testID="v2-family-pay"
        onPress={() => onCommit({ ...data, familyPay: !data.familyPay })}
      />
    </View>
  );
}

function Work({
  data,
  past,
  onCommit,
}: {
  data: AccountData;
  past: V2Api['state']['past'];
  onCommit: (data: AccountData) => void;
}) {
  const [name, setName] = useState(data.workName);
  const [email, setEmail] = useState(data.workEmail);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>Manage work rides and business receipts in one place.</Text>
      <Field label="Company" value={name} onChange={setName} testID="v2-work-name" />
      <Field label="Work email" value={email} onChange={setEmail} testID="v2-work-email" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? <Text style={styles.ok}>Work profile saved.</Text> : null}
      <PrimaryButton
        label="Save work profile"
        testID="v2-work-save"
        onPress={() => {
          if (name.trim().length < 2) {
            setError('Enter a company name.');
            setSaved(false);
            return;
          }
          if (email.trim() && !email.includes('@')) {
            setError('Enter a work email, or leave it blank.');
            setSaved(false);
            return;
          }
          setError(null);
          onCommit({ ...data, workName: name.trim(), workEmail: email.trim() });
          setSaved(true);
        }}
      />
      <Toggle
        label="Bill work rides to this profile"
        value={data.workPay}
        testID="v2-work-pay"
        onPress={() => onCommit({ ...data, workPay: !data.workPay })}
      />
      <Text style={fontStyle('body', 'medium')}>Work trips</Text>
      {past.length === 0 ? (
        <Text style={styles.lead}>No work trips yet.</Text>
      ) : (
        past.map((trip) => (
          <Text key={trip.id} style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
            {trip.route} · {trip.when}
          </Text>
        ))
      )}
    </View>
  );
}

function Avatar({ data, onPhoto }: { data: AccountData; onPhoto: (photo: string) => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Change photo"
      testID="v2-avatar"
      onPress={() => pickPhoto(onPhoto)}
      style={styles.avatar}
    >
      {data.photo ? (
        <Image source={{ uri: data.photo }} style={styles.photo} />
      ) : (
        <Text style={fontStyle('title', 'semibold')}>{data.name.slice(0, 1)}</Text>
      )}
    </Pressable>
  );
}

function pickPhoto(onPhoto: (photo: string) => void) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

function Group({ children }: { children: ReactNode }) {
  return (
    <GlassSurface preset="subtle" elevation="base" style={styles.glassGroup}>
      {children}
    </GlassSurface>
  );
}

function Row({
  icon,
  label,
  sub,
  testID,
  onPress,
  last,
}: {
  icon: IconName;
  label: string;
  sub?: string;
  testID: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { palette } = useAppPrefs();
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      style={[
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
      ]}
    >
      <Feather name={icon} size={17} color={palette.ink} strokeWidth={1.25} />
      <View style={styles.grow}>
        <Text style={fontStyle('body', 'regular', palette.text)}>{label}</Text>
        {sub ? (
          <Text style={fontStyle('caption', 'light', palette.textSecondary)}>{sub}</Text>
        ) : null}
      </View>
      <Feather name="chevron-right" size={16} color={palette.textTertiary} strokeWidth={1.25} />
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChange,
  testID,
  keyboard,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  testID: string;
  keyboard?: 'number-pad' | 'phone-pad' | 'email-address';
}) {
  const { palette } = useAppPrefs();
  return (
    <View style={styles.stack}>
      <Text style={fontStyle('caption', 'light', palette.textSecondary)}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        testID={testID}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboard}
        placeholderTextColor={palette.textTertiary}
        style={[
          styles.field,
          {
            backgroundColor: palette.fill,
            borderColor: palette.line,
            color: palette.text,
          },
        ]}
      />
    </View>
  );
}

function Toggle({
  label,
  value,
  testID,
  onPress,
}: {
  label: string;
  value: boolean;
  testID: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" testID={testID} onPress={onPress} style={styles.line}>
      <Text style={[fontStyle('body', 'medium'), styles.grow]}>{label}</Text>
      <Text
        style={fontStyle('caption', 'semibold', value ? v2Color.accent : v2Color.textSecondary)}
      >
        {value ? 'On' : 'Off'}
      </Text>
    </Pressable>
  );
}

function Copy({ text }: { text: string }) {
  return <Text style={styles.lead}>{text}</Text>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: v2Color.bg },
  body: { flex: 1, minHeight: 0 },
  grow: { flex: 1 },
  scroll: { paddingHorizontal: v2Space.lg, paddingTop: 8, paddingBottom: 96, gap: 14 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
  },
  addAccountHero: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassGroup: {
    borderRadius: v2Radius.md,
    overflow: 'hidden',
  },
  glassPanel: {
    padding: 16,
    gap: 10,
  },
  glassRowLine: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.09)',
  },
  glassLine: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.09)',
    paddingVertical: 8,
  },
  glassLineOn: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  addAccountBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: v2Color.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAccountCard: {
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    padding: 14,
    gap: 10,
  },
  photo: { width: 56, height: 56 },
  verify: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#E7F4EC',
    borderRadius: v2Radius.md,
    padding: 14,
    minHeight: 64,
  },
  verifyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D5EBDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: v2Color.line },
  subHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingTop: 4,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stack: { gap: 8 },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary) },
  demo: { ...fontStyle('caption', 'regular', v2Color.textSecondary) },
  error: { ...fontStyle('caption', 'semibold', v2Color.danger) },
  ok: { ...fontStyle('caption', 'semibold', v2Color.success) },
  field: {
    minHeight: v2Size.input,
    borderRadius: v2Radius.sm,
    borderWidth: 1,
    borderColor: v2Color.line,
    backgroundColor: v2Color.canvas,
    paddingHorizontal: 13,
    ...fontStyle('body', 'medium'),
  },
  line: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
    paddingVertical: 8,
  },
  lineOn: { backgroundColor: v2Color.fill },
  small: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    borderRadius: v2Radius.md,
    padding: 12,
    gap: 4,
  },
});
