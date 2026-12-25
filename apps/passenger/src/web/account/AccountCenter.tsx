import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { fontStyle } from '../../v2/chrome';
import { v2Color, v2Radius, v2Space } from '../../v2/tokens';
import { checkupComplete, deleteConfirmError, nameError } from './accountService';
import type { AccountData } from './store';

type Tab = 'home' | 'personal' | 'security' | 'privacy';

const tabs: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'personal', label: 'Personal info' },
  { id: 'security', label: 'Security' },
  { id: 'privacy', label: 'Privacy & Data' },
];

export function AccountCenter({
  data,
  onCommit,
  onClose,
  onDelete,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [tab, setTab] = useState<Tab>('home');
  const [checkup, setCheckup] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<string | null>(null);

  function note(message: string) {
    setToast(message);
  }

  return (
    <View style={styles.page} testID="v2-account-center">
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={checkup ? 'Back' : 'Close'}
          testID={checkup ? 'v2-back' : 'v2-center-close'}
          onPress={() => (checkup ? setCheckup(false) : onClose())}
          style={styles.iconBtn}
        >
          <Feather name={checkup ? 'arrow-left' : 'x'} size={22} color={v2Color.ink} />
        </Pressable>
        <Text style={fontStyle('body', 'semibold')}>DROP Account</Text>
        <View style={styles.iconBtn} />
      </View>
      {checkup ? null : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
          accessibilityRole="tablist"
        >
          {tabs.map((item) => {
            const on = tab === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                testID={`v2-center-tab-${item.id}`}
                onPress={() => setTab(item.id)}
                style={[styles.tab, on && styles.tabOn]}
              >
                <Text style={fontStyle('label', on ? 'bold' : 'medium')}>{item.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <ScrollView contentContainerStyle={styles.scroll}>
        {checkup ? (
          <Checkup data={data} onCommit={onCommit} onNote={note} onOpen={setModal} />
        ) : null}
        {!checkup && tab === 'home' ? (
          <Home data={data} onTab={setTab} onCheckup={() => setCheckup(true)} />
        ) : null}
        {!checkup && tab === 'personal' ? <Personal data={data} onOpen={setModal} /> : null}
        {!checkup && tab === 'security' ? (
          <Security data={data} onCommit={onCommit} onNote={note} onOpen={setModal} />
        ) : null}
        {!checkup && tab === 'privacy' ? (
          <Privacy data={data} onCommit={onCommit} onNote={note} onOpen={setModal} />
        ) : null}
      </ScrollView>
      {toast ? (
        <Pressable testID="v2-center-toast" onPress={() => setToast(null)} style={styles.toast}>
          <Text style={fontStyle('caption', 'semibold', v2Color.onInk)}>{toast}</Text>
        </Pressable>
      ) : null}
      {modal ? (
        <Editor
          kind={modal}
          data={data}
          onClose={() => setModal(null)}
          onCommit={onCommit}
          onNote={note}
          onDelete={onDelete}
        />
      ) : null}
    </View>
  );
}

function Home({
  data,
  onTab,
  onCheckup,
}: {
  data: AccountData;
  onTab: (tab: Tab) => void;
  onCheckup: () => void;
}) {
  const done = checkupComplete(data);
  return (
    <View style={styles.stack} testID="v2-center-home">
      <View style={styles.hero}>
        <View style={styles.avatar}>
          {data.photo ? (
            <Image source={{ uri: data.photo }} style={styles.photo} />
          ) : (
            <Feather name="user" size={36} color={v2Color.textSecondary} />
          )}
        </View>
        <Text style={fontStyle('headline', 'semibold')}>{data.name}</Text>
        <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>{data.email}</Text>
      </View>
      <View style={styles.grid}>
        <Quick
          icon="user"
          label="Personal info"
          testID="v2-quick-personal"
          onPress={() => onTab('personal')}
        />
        <Quick
          icon="shield"
          label="Security"
          testID="v2-quick-security"
          onPress={() => onTab('security')}
        />
        <Quick
          icon="lock"
          label="Privacy & Data"
          testID="v2-quick-privacy"
          onPress={() => onTab('privacy')}
        />
      </View>
      <Text style={fontStyle('headline', 'bold')}>Suggestions</Text>
      <View style={styles.card}>
        <Text style={fontStyle('body', 'bold')}>
          {done ? 'Your account is in great shape' : 'Complete your account checkup'}
        </Text>
        <Text style={styles.lead}>
          {done
            ? 'Recommended DROP account actions are complete on this device.'
            : 'Complete your account checkup to make DROP work better for you and keep you secure.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="v2-begin-checkup"
          onPress={onCheckup}
          style={styles.pill}
        >
          <Text style={fontStyle('label', 'semibold')}>
            {done ? 'Review checkup' : 'Begin checkup'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Personal({ data, onOpen }: { data: AccountData; onOpen: (kind: string) => void }) {
  return (
    <View testID="v2-center-personal">
      <Text style={fontStyle('title', 'semibold')}>Personal info</Text>
      <Pressable
        accessibilityRole="button"
        testID="v2-center-avatar"
        onPress={() => onOpen('photo')}
        style={styles.avatarEdit}
      >
        <View style={styles.avatar}>
          {data.photo ? (
            <Image source={{ uri: data.photo }} style={styles.photo} />
          ) : (
            <Feather name="user" size={36} color={v2Color.textSecondary} />
          )}
        </View>
        <View style={styles.pencil}>
          <Feather name="edit-2" size={14} color={v2Color.ink} />
        </View>
      </Pressable>
      <InfoRow
        label="Name"
        value={data.name}
        testID="v2-info-name"
        onPress={() => onOpen('name')}
      />
      <InfoRow
        label="Gender"
        value={data.gender}
        testID="v2-info-gender"
        onPress={() => onOpen('gender')}
      />
      <InfoRow
        label="Phone number"
        value={data.phone}
        verified={data.phoneVerified}
        testID="v2-info-phone"
        onPress={() => onOpen('phone')}
      />
      <InfoRow
        label="Email"
        value={data.email || 'Not set'}
        verified={data.emailVerified && Boolean(data.email)}
        testID="v2-info-email"
        onPress={() => onOpen('email')}
      />
      <InfoRow
        label="Language"
        value={data.language === 'pcm' ? 'Nigerian Pidgin' : 'English'}
        testID="v2-info-language"
        onPress={() => onOpen('language')}
      />
    </View>
  );
}

function Security({
  data,
  onCommit,
  onNote,
  onOpen,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
  onNote: (message: string) => void;
  onOpen: (kind: string) => void;
}) {
  return (
    <View testID="v2-center-security">
      <Text style={fontStyle('title', 'semibold')}>Security</Text>
      <Text style={styles.group}>Logging in to DROP</Text>
      <InfoRow
        label="Passkeys"
        value={
          data.passkey
            ? 'DEMO passkey saved on this device'
            : 'Passkeys are easier and more secure than passwords.'
        }
        testID="v2-sec-passkey"
        onPress={() => onOpen('passkey')}
      />
      <InfoRow
        label="Password"
        value="DEMO password change stays on this device"
        testID="v2-sec-password"
        onPress={() => onOpen('password')}
      />
      <InfoRow
        label="Authenticator app"
        value={
          data.authenticator
            ? 'DEMO authenticator marked on'
            : 'Set up your authenticator app to add an extra layer of security.'
        }
        testID="v2-sec-auth"
        onPress={() => onOpen('authenticator')}
      />
      <InfoRow
        label="2-step verification"
        value={
          data.twoFactor
            ? 'DEMO 2-step is on'
            : 'Add additional security to your account with 2-step verification.'
        }
        testID="v2-sec-2fa"
        onPress={() => onOpen('twofa')}
      />
      <InfoRow
        label="Recovery phone"
        value={data.recoveryPhone || 'Add a backup phone number to access your account'}
        testID="v2-sec-recovery"
        onPress={() => onOpen('recovery')}
      />
      <Text style={styles.group}>Connected social apps</Text>
      <Text style={styles.lead}>
        Manage your connected social apps to sign in to your DROP account here. DEMO only.
      </Text>
      <Social
        label="Apple"
        linked={data.appleLinked}
        testID="v2-social-apple"
        onPress={() => {
          onCommit({ ...data, appleLinked: !data.appleLinked });
          onNote('DEMO social link updated. No Apple sign-in was changed.');
        }}
      />
      <Social
        label="Google"
        linked={data.googleLinked}
        testID="v2-social-google"
        onPress={() => {
          if (data.googleLinked && !data.appleLinked && !data.passkey) {
            onNote('Keep one DEMO sign-in method before disconnecting Google.');
            return;
          }
          onCommit({ ...data, googleLinked: !data.googleLinked });
          onNote('DEMO social link updated. No Google sign-in was changed.');
        }}
      />
      <Text style={styles.group}>Login activity</Text>
      <Text style={styles.lead}>
        Sample devices from the last 30 days. This preview does not track real logins.
      </Text>
      {data.sessions.map((session) => (
        <Pressable
          key={session.id}
          accessibilityRole="button"
          testID={`v2-session-${session.id}`}
          onPress={() => onOpen(`session:${session.id}`)}
          style={[styles.session, session.current && styles.card]}
        >
          <Feather name="smartphone" size={18} color={v2Color.ink} />
          <View style={styles.grow}>
            <Text style={fontStyle('body', 'semibold')}>{session.name}</Text>
            {session.current ? (
              <Text style={fontStyle('caption', 'semibold', v2Color.accent)}>
                Your current login
              </Text>
            ) : null}
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
              {session.place}
            </Text>
          </View>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        testID="v2-signout-all"
        onPress={() => onOpen('signout')}
        style={styles.row}
      >
        <Text style={fontStyle('body', 'semibold')}>Sign out all devices</Text>
        <Text style={styles.lead}>All except your current login · DEMO</Text>
      </Pressable>
    </View>
  );
}

function Privacy({
  data,
  onCommit,
  onNote,
  onOpen,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
  onNote: (message: string) => void;
  onOpen: (kind: string) => void;
}) {
  return (
    <View testID="v2-center-privacy">
      <Text style={fontStyle('title', 'semibold')}>Privacy & Data</Text>
      <Text style={styles.group}>Privacy</Text>
      <InfoRow
        label="Privacy Center"
        value="Take control of your privacy and learn how we protect it."
        testID="v2-privacy-center"
        onPress={() => onOpen('privacy')}
      />
      <InfoRow
        label="Communication Preferences"
        value="Manage how DROP contacts you."
        testID="v2-privacy-comms"
        onPress={() => onOpen('comms')}
      />
      <Text style={styles.group}>Third-party apps with account access</Text>
      {data.thirdPartyPreview ? (
        <Pressable
          accessibilityRole="button"
          testID="v2-revoke-demo"
          onPress={() => {
            onCommit({ ...data, thirdPartyPreview: false });
            onNote('DEMO app access removed. No real app was connected.');
          }}
          style={styles.row}
        >
          <Text style={fontStyle('body', 'medium')}>Sample calendar · Revoke access</Text>
        </Pressable>
      ) : (
        <Text style={styles.lead}>
          Once you allow access to third party apps, you’ll see them here.
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        testID="v2-learn-more"
        onPress={() => onOpen('learn')}
        style={styles.row}
      >
        <Text style={[fontStyle('body', 'medium'), styles.link]}>Learn more</Text>
      </Pressable>
    </View>
  );
}

function Checkup({
  data,
  onCommit,
  onNote,
  onOpen,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
  onNote: (message: string) => void;
  onOpen: (kind: string) => void;
}) {
  const [open, setOpen] = useState(data.passkey ? 'twofa' : 'passkey');
  const items = [
    {
      id: 'passkey',
      title: 'Passkeys',
      sub: data.passkey ? 'DEMO passkey saved' : 'Create a passkey',
      done: data.passkey,
    },
    {
      id: 'twofa',
      title: '2-step verification',
      sub: data.twoFactor ? 'DEMO 2-step is on' : 'Turn on 2-step verification',
      done: data.twoFactor,
    },
    { id: 'phone', title: 'Phone number', sub: data.phone, done: data.phoneVerified },
    { id: 'email', title: 'Email', sub: data.email, done: data.emailVerified },
  ];
  return (
    <View style={styles.stack} testID="v2-screen-checkup">
      <Text style={fontStyle('title', 'semibold')}>Account checkup</Text>
      <Text style={styles.lead}>
        You have recommended account actions to improve your DROP experience and enhance your
        account security.
      </Text>
      {items.map((item) => (
        <View key={item.id} style={styles.check}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open === item.id }}
            testID={`v2-check-${item.id}`}
            onPress={() => setOpen((current) => (current === item.id ? '' : item.id))}
            style={styles.row}
          >
            <View
              style={[
                styles.badge,
                { backgroundColor: item.done ? v2Color.success : v2Color.accent },
              ]}
            >
              <Text style={fontStyle('caption', 'bold', v2Color.onInk)}>
                {item.done ? '✓' : '!'}
              </Text>
            </View>
            <View style={styles.grow}>
              <Text style={fontStyle('body', 'semibold')}>{item.title}</Text>
              <Text style={styles.lead}>{item.sub}</Text>
            </View>
            <Feather
              name={open === item.id ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={v2Color.ink}
            />
          </Pressable>
          {open === item.id ? (
            <View style={styles.card}>
              {item.id === 'passkey' ? (
                <>
                  <Text style={fontStyle('body', 'bold')}>Create a passkey</Text>
                  <Text style={styles.lead}>DEMO only. DROP does not create a real passkey.</Text>
                  <Pressable
                    accessibilityRole="button"
                    testID="v2-create-passkey"
                    onPress={() => {
                      onCommit({ ...data, passkey: true });
                      onNote('DEMO passkey saved on this device. No passkey was created.');
                    }}
                    style={styles.pill}
                  >
                    <Text style={fontStyle('label', 'semibold')}>Create</Text>
                  </Pressable>
                </>
              ) : null}
              {item.id === 'twofa' ? (
                <Pressable
                  accessibilityRole="button"
                  testID="v2-turn-on-2fa"
                  onPress={() => {
                    onCommit({ ...data, twoFactor: true });
                    onNote('DEMO 2-step marked on. No verification service was called.');
                  }}
                  style={styles.pill}
                >
                  <Text style={fontStyle('label', 'semibold')}>Turn on · DEMO</Text>
                </Pressable>
              ) : null}
              {item.id === 'phone' ? (
                <Pressable
                  accessibilityRole="button"
                  testID="v2-update-phone"
                  onPress={() => onOpen('phone')}
                  style={styles.pill}
                >
                  <Text style={fontStyle('label', 'semibold')}>Update number</Text>
                </Pressable>
              ) : null}
              {item.id === 'email' ? (
                <Pressable
                  accessibilityRole="button"
                  testID="v2-update-email"
                  onPress={() => onOpen('email')}
                  style={styles.pill}
                >
                  <Text style={fontStyle('label', 'semibold')}>Update email</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function Editor({
  kind,
  data,
  onClose,
  onCommit,
  onNote,
  onDelete,
}: {
  kind: string;
  data: AccountData;
  onClose: () => void;
  onCommit: (data: AccountData) => void;
  onNote: (message: string) => void;
  onDelete: () => void;
}) {
  const parts = data.name.split(' ');
  const [first, setFirst] = useState(parts[0] ?? '');
  const [last, setLast] = useState(parts.slice(1).join(' ') || 'Rider');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const session = kind.startsWith('session:')
    ? data.sessions.find((item) => item.id === kind.slice(8))
    : null;

  return (
    <View style={styles.modal} testID="v2-center-modal">
      <View style={styles.sheet}>
        <Text style={fontStyle('body', 'bold')}>
          {kind.startsWith('session:') ? 'Session' : 'Edit'}
        </Text>
        {kind === 'name' ? (
          <>
            <Field label="First name" value={first} onChange={setFirst} testID="v2-edit-first" />
            <Field label="Last name" value={last} onChange={setLast} testID="v2-edit-last" />
          </>
        ) : null}
        {kind === 'gender'
          ? ['Man', 'Woman', 'Non-binary', 'Prefer not to say'].map((gender) => (
              <Pressable
                key={gender}
                accessibilityRole="button"
                testID={`v2-gender-${gender}`}
                onPress={() => {
                  onCommit({ ...data, gender });
                  onClose();
                }}
                style={styles.row}
              >
                <Text style={fontStyle('body', 'medium')}>{gender}</Text>
              </Pressable>
            ))
          : null}
        {kind === 'phone' ||
        kind === 'email' ||
        kind === 'recovery' ||
        kind === 'password' ||
        kind === 'delete' ? (
          <Field
            label={
              kind === 'delete' ? 'Type DELETE' : kind === 'password' ? 'New password · DEMO' : kind
            }
            value={value}
            onChange={setValue}
            testID="v2-edit-value"
          />
        ) : null}
        {kind === 'language' ? (
          <>
            <Choice
              label="English"
              onPress={() => {
                onCommit({ ...data, language: 'en' });
                onClose();
              }}
            />
            <Choice
              label="Nigerian Pidgin"
              onPress={() => {
                onCommit({ ...data, language: 'pcm' });
                onClose();
              }}
            />
          </>
        ) : null}
        {kind === 'photo' ? (
          <Text style={styles.lead}>
            Photo changes stay on this device. Use the avatar on Personal info after closing, or
            remove the photo.
          </Text>
        ) : null}
        {kind === 'passkey' || kind === 'authenticator' || kind === 'twofa' ? (
          <Text style={styles.lead}>
            DEMO only. DROP does not create a passkey, authenticator secret, or 2-step challenge.
          </Text>
        ) : null}
        {kind === 'privacy' ? (
          <Text style={styles.lead}>
            DROP keeps this preview on your device. Download exports the local DEMO record. Delete
            asks you to type DELETE and does not remove a live account.
          </Text>
        ) : null}
        {kind === 'comms' ? (
          <Text style={styles.lead}>
            Email, SMS, and push choices stay on this device. Nothing is sent.
          </Text>
        ) : null}
        {kind === 'learn' ? (
          <Text style={styles.lead}>
            Third-party access is not connected. You can preview a sample app, then revoke it.
          </Text>
        ) : null}
        {session ? (
          <Text style={styles.lead}>
            {session.name} · {session.place}. DEMO session. Signing out removes it from this device
            list only.
          </Text>
        ) : null}
        {error ? (
          <Text style={styles.error} testID="v2-center-error">
            {error}
          </Text>
        ) : null}
        {kind === 'name' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-save-name"
            onPress={() => {
              const next = nameError(first, last);
              setError(next);
              if (next) return;
              onCommit({ ...data, name: `${first.trim()} ${last.trim()}` });
              onNote('Name saved on this device.');
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Save</Text>
          </Pressable>
        ) : null}
        {kind === 'phone' || kind === 'email' || kind === 'recovery' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-save-contact"
            onPress={() => {
              if (kind === 'email' && !value.includes('@')) {
                setError('Enter a valid email.');
                return;
              }
              if (kind !== 'email' && value.replace(/\D/g, '').length < 10) {
                setError('Enter a phone number with at least 10 digits.');
                return;
              }
              if (kind === 'phone') onCommit({ ...data, phone: value.trim(), phoneVerified: true });
              if (kind === 'email') onCommit({ ...data, email: value.trim(), emailVerified: true });
              if (kind === 'recovery') onCommit({ ...data, recoveryPhone: value.trim() });
              onNote('DEMO verification saved on this device. No code was sent.');
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Save · DEMO</Text>
          </Pressable>
        ) : null}
        {kind === 'passkey' ||
        kind === 'authenticator' ||
        kind === 'twofa' ||
        kind === 'password' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-demo-security"
            onPress={() => {
              if (kind === 'password' && value.trim().length < 8) {
                setError('Use at least 8 characters. This DEMO password is not stored.');
                return;
              }
              onCommit({
                ...data,
                passkey: kind === 'passkey' ? true : data.passkey,
                authenticator: kind === 'authenticator' ? true : data.authenticator,
                twoFactor: kind === 'twofa' ? true : data.twoFactor,
              });
              onNote('DEMO security setting saved. No real credential changed.');
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Save DEMO setting</Text>
          </Pressable>
        ) : null}
        {kind === 'privacy' ? (
          <>
            <Pressable
              accessibilityRole="button"
              testID="v2-download-data"
              onPress={() => onNote('DEMO export stays in this preview. No file was uploaded.')}
              style={styles.pill}
            >
              <Text style={fontStyle('label', 'semibold')}>Download my data · DEMO</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              testID="v2-open-delete"
              onPress={() => onNote('Open Delete my account in Settings.')}
              style={styles.pill}
            >
              <Text style={fontStyle('label', 'semibold')}>Delete account is in Settings</Text>
            </Pressable>
          </>
        ) : null}
        {kind === 'comms' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-toggle-email"
            onPress={() => onCommit({ ...data, emailContact: !data.emailContact })}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>
              Email updates: {data.emailContact ? 'On' : 'Off'}
            </Text>
          </Pressable>
        ) : null}
        {kind === 'learn' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-preview-apps"
            onPress={() => {
              onCommit({ ...data, thirdPartyPreview: true });
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Preview a sample app</Text>
          </Pressable>
        ) : null}
        {kind === 'photo' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-remove-photo"
            onPress={() => {
              onCommit({ ...data, photo: null });
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Remove photo</Text>
          </Pressable>
        ) : null}
        {session && !session.current ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-signout-device"
            onPress={() => {
              onCommit({
                ...data,
                sessions: data.sessions.filter((item) => item.id !== session.id),
              });
              onNote('DEMO device removed from this list.');
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Sign out this device · DEMO</Text>
          </Pressable>
        ) : null}
        {kind === 'signout' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-confirm-signout"
            onPress={() => {
              onCommit({ ...data, sessions: data.sessions.filter((item) => item.current) });
              onNote('DEMO: other sample devices were cleared. No real session ended.');
              onClose();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Sign out other devices · DEMO</Text>
          </Pressable>
        ) : null}
        {kind === 'delete' ? (
          <Pressable
            accessibilityRole="button"
            testID="v2-confirm-delete"
            onPress={() => {
              const next = deleteConfirmError(value);
              setError(next);
              if (next) return;
              onDelete();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Delete local DEMO account</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          testID="v2-modal-close"
          onPress={onClose}
          style={styles.pill}
        >
          <Text style={fontStyle('label', 'semibold')}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function AppSettings({
  data,
  onCommit,
  onOpen,
  onDelete,
}: {
  data: AccountData;
  onCommit: (data: AccountData) => void;
  onOpen: (screen: 'language' | 'appearance') => void;
  onDelete: () => void;
}) {
  const [legal, setLegal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.stack} testID="v2-app-settings">
      <Setting
        label="Appearance"
        value="Light"
        testID="v2-open-appearance"
        onPress={() => onOpen('appearance')}
      />
      <Setting
        label="Distance units"
        value={data.distance === 'km' ? 'Kilometres' : 'Miles'}
        testID="v2-distance"
        onPress={() => onCommit({ ...data, distance: data.distance === 'km' ? 'mi' : 'km' })}
      />
      <Setting
        label="Language"
        value={data.language === 'pcm' ? 'Nigerian Pidgin' : 'English'}
        testID="v2-open-language"
        onPress={() => onOpen('language')}
      />
      <Setting
        label="Show location to your rider"
        value={data.shareLocation ? 'On' : 'Off'}
        testID="v2-share-location"
        onPress={() => onCommit({ ...data, shareLocation: !data.shareLocation })}
      />
      <Setting
        label="In-app calls"
        value={data.inAppCalls ? 'On · DEMO, calls are not connected' : 'Off · not connected'}
        testID="v2-inapp-calls"
        onPress={() => onCommit({ ...data, inAppCalls: !data.inAppCalls })}
      />
      <Setting
        label="Legal documents"
        value="DEMO summary"
        testID="v2-legal"
        onPress={() => setLegal((value) => !value)}
      />
      {legal ? (
        <Text style={styles.lead}>
          DROP preview terms stay on this device. No live policy service is connected.
        </Text>
      ) : null}
      <Setting
        label="App version"
        value="0.0.0"
        testID="v2-app-version"
        onPress={() => setLegal(false)}
      />
      <Setting
        label="Delete my account"
        value="DEMO · local data only"
        testID="v2-delete-account"
        onPress={() => setConfirm(true)}
      />
      {confirm ? (
        <View style={styles.card}>
          <Text style={styles.lead}>
            Type DELETE. This clears local DEMO data only. No live account is deleted.
          </Text>
          <Field label="Confirm" value={typed} onChange={setTyped} testID="v2-delete-input" />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            testID="v2-delete-confirm"
            onPress={() => {
              const next = deleteConfirmError(typed);
              setError(next);
              if (next) return;
              onDelete();
            }}
            style={styles.pill}
          >
            <Text style={fontStyle('label', 'semibold')}>Delete local data · DEMO</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function Quick({
  icon,
  label,
  testID,
  onPress,
}: {
  icon: 'user' | 'shield' | 'lock';
  label: string;
  testID: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" testID={testID} onPress={onPress} style={styles.quick}>
      <Feather name={icon} size={20} color={v2Color.ink} />
      <Text style={fontStyle('caption', 'semibold')}>{label}</Text>
    </Pressable>
  );
}

function InfoRow({
  label,
  value,
  verified,
  testID,
  onPress,
}: {
  label: string;
  value: string;
  verified?: boolean;
  testID: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" testID={testID} onPress={onPress} style={styles.row}>
      <View style={styles.grow}>
        <Text style={fontStyle('body', 'semibold')}>{label}</Text>
        <Text style={styles.lead}>{value}</Text>
      </View>
      {verified ? <Feather name="check-circle" size={16} color={v2Color.success} /> : null}
      <Feather name="chevron-right" size={18} color={v2Color.textTertiary} />
    </Pressable>
  );
}

function Social({
  label,
  linked,
  testID,
  onPress,
}: {
  label: string;
  linked: boolean;
  testID: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={[fontStyle('body', 'medium'), styles.grow]}>{label}</Text>
      <Pressable accessibilityRole="button" testID={testID} onPress={onPress} style={styles.pill}>
        <Text style={fontStyle('caption', 'semibold')}>{linked ? 'Disconnect' : 'Connect'}</Text>
      </Pressable>
    </View>
  );
}

function Setting({
  label,
  value,
  testID,
  onPress,
}: {
  label: string;
  value: string;
  testID: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" testID={testID} onPress={onPress} style={styles.row}>
      <View style={styles.grow}>
        <Text style={fontStyle('body', 'semibold')}>{label}</Text>
        <Text style={styles.lead}>{value}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={v2Color.textTertiary} />
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChange,
  testID,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  testID: string;
}) {
  return (
    <View>
      <Text style={styles.lead}>{label}</Text>
      <TextInput testID={testID} value={value} onChangeText={onChange} style={styles.field} />
    </View>
  );
}

function Choice({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text style={fontStyle('body', 'medium')}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: v2Color.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabs: { paddingHorizontal: 8, gap: 4 },
  tab: {
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabOn: { backgroundColor: v2Color.fill, borderBottomColor: v2Color.ink },
  scroll: { paddingHorizontal: v2Space.lg, paddingBottom: 96, gap: 8 },
  stack: { gap: 12 },
  hero: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: v2Color.fillStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: { width: 88, height: 88 },
  avatarEdit: { width: 96, height: 96, marginVertical: 8 },
  pencil: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: v2Color.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', gap: 8 },
  quick: {
    flex: 1,
    minHeight: 84,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: v2Color.line,
    borderRadius: v2Radius.md,
    padding: 14,
    gap: 8,
  },
  lead: { ...fontStyle('caption', 'regular', v2Color.textSecondary) },
  group: { ...fontStyle('headline', 'bold'), marginTop: 12 },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
    paddingVertical: 8,
  },
  session: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  pill: {
    alignSelf: 'flex-start',
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  check: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
    paddingBottom: 8,
  },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(33,37,41,0.28)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: v2Color.bg,
    padding: 16,
    gap: 10,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  field: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: v2Color.line,
    borderRadius: v2Radius.sm,
    paddingHorizontal: 12,
    ...fontStyle('body', 'medium'),
  },
  error: { ...fontStyle('caption', 'semibold', v2Color.danger) },
  toast: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  link: { textDecorationLine: 'underline' },
});
