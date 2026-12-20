import {
  createDropSupabase,
  listRiderEarnings,
  loadProfile,
  loadRiderAccount,
  readPublicSupabase,
  sendPhoneCode,
  setRiderStatus,
  signOutDrop,
  submitRiderApplication,
  uploadRiderPhoto,
  verifyPhoneCode,
  verifyRiderNin,
  type DropSupabase,
  type RiderAccount,
  type AccountProfile,
  type SessionUser,
} from '@drop/api-client';
import {
  emptyRiderEarnings,
  initialSignInState,
  isCompleteOtp,
  normalizeLicenceNumber,
  normalizePersonName,
  normalizePlate,
  phoneFromNational,
  resendWaitSeconds,
  signInReducer,
  validateRiderDocument,
  type OnboardingStep,
} from '@drop/shared';
import { CodeSignIn, PhoneSignIn, StatusMessage, readPreview, useNow } from '@drop/ui';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useReducer, useState } from 'react';

import { RiderAccessProvider } from './access';
import { BoardProvider } from './board';
import { RiderProvider } from './rider-context';
import { OnboardingFlow } from './screens/OnboardingScreens';
import { RiderSwitch } from './screens/RiderScreens';
import { riderSessionView } from './session-gate';
import { TripProvider } from './trip';

const previewScreens = [
  'phone',
  'code',
  'name',
  'photo',
  'licence',
  'keke',
  'nin',
  'pending',
  'rejected',
  'home',
] as const;

type PreviewScreen = (typeof previewScreens)[number];

function clientForEnv(): DropSupabase | null {
  const config = readPublicSupabase({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  });
  return config ? createDropSupabase(config, AsyncStorage) : null;
}

function isOnboardingStep(value: PreviewScreen | null): value is OnboardingStep {
  return (
    value === 'name' ||
    value === 'photo' ||
    value === 'licence' ||
    value === 'keke' ||
    value === 'nin'
  );
}

async function photoFile(uri: string) {
  const response = await fetch(uri);
  const bytes = await response.arrayBuffer();
  const type = (response.headers.get('content-type') ?? '').toLowerCase();
  const checked = validateRiderDocument({ bytes, declaredType: type || null });
  if (!checked.ok) {
    throw new Error(checked.message);
  }
  return { bytes, ext: checked.ext, contentType: checked.mime };
}

export function RiderSession() {
  const supabase = useMemo(() => clientForEnv(), []);
  const preview = readPreview(previewScreens);
  const [local, setLocal] = useState<PreviewScreen | null>(null);
  /** After preview sign-out, ignore `?preview=` so the phone screen is reachable. */
  const [signedOut, setSignedOut] = useState(false);
  const shown = supabase ? null : signedOut ? null : (local ?? preview);
  const [signIn, dispatch] = useReducer(signInReducer, undefined, initialSignInState);
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [rider, setRider] = useState<RiderAccount | null | undefined>(undefined);
  const [profile, setProfile] = useState<AccountProfile | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(!supabase);
  const now = useNow(signIn.step === 'code');

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id: session.user.id, phone: session.user.phone ?? null } : null);
      if (!session?.user) {
        setRider(undefined);
        setProfile(undefined);
      }
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) {
      return undefined;
    }
    let active = true;
    void (async () => {
      try {
        const nextProfile = await loadProfile(supabase, user.id);
        let next = await loadRiderAccount(supabase, user.id);
        if (!next) {
          await new Promise((resolve) => setTimeout(resolve, 400));
          next = await loadRiderAccount(supabase, user.id);
        }
        if (active) {
          setProfile(nextProfile);
          setRider(next);
        }
      } catch (error) {
        if (active) {
          dispatch({
            type: 'fail',
            message: error instanceof Error ? error.message : 'Could not load your rider profile.',
          });
          setProfile(null);
          setRider(null);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [supabase, user]);

  async function signOut() {
    setEditing(false);
    setLocal(null);
    setSignedOut(true);
    if (supabase) {
      await signOutDrop(supabase);
    }
  }

  const view = riderSessionView({
    configured: Boolean(supabase),
    ready,
    signedIn: Boolean(user),
    profile,
    riderStatus: rider === undefined ? undefined : (rider?.status ?? null),
    signInError: Boolean(signIn.error),
    editing,
  });

  if (view === 'preview' || !supabase) {
    return (
      <PreviewRider
        screen={shown}
        signIn={signIn}
        dispatch={dispatch}
        onPreview={() => {
          setSignedOut(false);
          setLocal('name');
        }}
        onSignOut={() => void signOut()}
        onPending={() => {
          setSignedOut(false);
          setLocal('pending');
        }}
      />
    );
  }

  if (view === 'loading') {
    return (
      <StatusMessage
        testID="screen-loading"
        title="Checking your sign-in"
        body="This takes a moment."
      />
    );
  }

  if (view === 'sign-in' || !user) {
    return (
      <PhoneSteps
        signIn={signIn}
        dispatch={dispatch}
        busy={busy}
        setBusy={setBusy}
        now={now}
        onSend={async (phone) => sendPhoneCode(supabase, phone, 'rider')}
        onVerify={async (phone, code) => {
          const next = await verifyPhoneCode(supabase, phone, code);
          setUser(next);
        }}
      />
    );
  }

  if (view === 'account-error') {
    return (
      <StatusMessage
        testID="screen-account-error"
        title="Account not ready"
        body={signIn.error ?? 'We could not open your profile.'}
        actionLabel="Sign out"
        onAction={() => void signOut()}
      />
    );
  }

  const entry = view;
  if (entry === 'details') {
    return (
      <OnboardingFlow
        preview={false}
        onSignOut={() => void signOut()}
        onSubmit={async (draft, photos) => {
          const fullName = normalizePersonName(draft.fullName);
          const licenceNumber = normalizeLicenceNumber(draft.licenceNumber);
          const plateNumber = normalizePlate(draft.plateNumber);
          if (!fullName || !licenceNumber || !plateNumber) {
            throw new Error('Check your name, licence, and plate.');
          }
          const [selfiePath, licencePhotoPath, kekePhotoPath] = await Promise.all([
            uploadRiderPhoto(supabase, user.id, 'selfie', await photoFile(photos.selfie)),
            uploadRiderPhoto(supabase, user.id, 'licence', await photoFile(photos.licence)),
            uploadRiderPhoto(supabase, user.id, 'keke', await photoFile(photos.keke)),
          ]);
          await submitRiderApplication(supabase, {
            fullName,
            licenceNumber,
            plateNumber,
            selfiePath,
            licencePhotoPath,
            kekePhotoPath,
            nin: draft.nin,
          });
          try {
            await verifyRiderNin(supabase, draft.nin);
          } catch {
            // Provider credentials may be unset. The application stays pending
            // and cannot be approved until a real check or manual review.
          }
          setRider({
            status: 'pending',
            rejectionReason: null,
            ninVerificationStatus: 'pending',
          });
          setEditing(false);
        }}
      />
    );
  }

  if (entry === 'pending') {
    return (
      <StatusMessage
        testID="screen-pending"
        title="Pending review"
        body="DROP will check your licence, NIN, and Keke photo. You cannot go online until you are approved. You can also finish this in person at a park."
        actionLabel="Sign out"
        onAction={() => void signOut()}
      />
    );
  }

  if (entry === 'rejected') {
    return (
      <StatusMessage
        testID="screen-rejected"
        title="Not approved"
        body={rider?.rejectionReason ?? 'DROP could not approve this application.'}
        actionLabel="Submit again"
        onAction={() => setEditing(true)}
        secondaryLabel="Sign out"
        onSecondary={() => void signOut()}
      />
    );
  }

  if (entry === 'suspended') {
    return (
      <StatusMessage
        testID="screen-suspended"
        title="Account paused"
        body="You cannot go online. Contact the DROP team."
        actionLabel="Sign out"
        onAction={() => void signOut()}
      />
    );
  }

  return (
    <RiderAccessProvider
      value={{
        banner: null,
        live: true,
        signOut: () => void signOut(),
        loadEarnings: async () => listRiderEarnings(supabase),
        changeOnline: async (online, seats = 0) => {
          try {
            await setRiderStatus(supabase, online, seats);
            return null;
          } catch (error) {
            return error instanceof Error ? error.message : 'Could not update your status.';
          }
        },
        changeSeats: async (online, seats) => {
          if (!online) {
            return null;
          }
          try {
            await setRiderStatus(supabase, true, seats);
            return null;
          } catch (error) {
            return error instanceof Error
              ? error.message
              : 'Could not update the passengers on board.';
          }
        },
      }}
    >
      <TripProvider client={supabase}>
        <RiderProvider startOffline initialSeats={0}>
          <BoardProvider client={supabase} riderId={user.id}>
            <RiderSwitch />
          </BoardProvider>
        </RiderProvider>
      </TripProvider>
    </RiderAccessProvider>
  );
}

function PreviewRider({
  screen,
  signIn,
  dispatch,
  onPreview,
  onSignOut,
  onPending,
}: {
  screen: PreviewScreen | null;
  signIn: ReturnType<typeof initialSignInState>;
  dispatch: (action: Parameters<typeof signInReducer>[1]) => void;
  onPreview: () => void;
  onSignOut: () => void;
  onPending: () => void;
}) {
  if (screen === 'home') {
    return (
      <RiderAccessProvider
        value={{
          banner: 'Preview of an approved rider. This does not go online for real.',
          live: false,
          loadEarnings: async () => emptyRiderEarnings,
          changeOnline: async () => null,
          changeSeats: async () => null,
          signOut: onSignOut,
        }}
      >
        <RiderProvider>
          <RiderSwitch />
        </RiderProvider>
      </RiderAccessProvider>
    );
  }
  if (screen === 'pending') {
    return (
      <StatusMessage
        testID="screen-pending"
        title="Pending review"
        body="DROP will check your licence, NIN, and Keke photo. You cannot go online until you are approved. You can also finish this in person at a park."
        actionLabel="Sign out"
        onAction={onSignOut}
      />
    );
  }
  if (screen === 'rejected') {
    return (
      <StatusMessage
        testID="screen-rejected"
        title="Not approved"
        body="The licence photo was too dark to read."
        actionLabel="Submit again"
        onAction={onPreview}
        secondaryLabel="Sign out"
        onSecondary={onSignOut}
      />
    );
  }
  if (isOnboardingStep(screen)) {
    return (
      <OnboardingFlow
        preview
        initialStep={screen}
        onSignOut={onSignOut}
        onSubmit={async () => {
          onPending();
        }}
      />
    );
  }
  if (screen === 'code') {
    return (
      <CodeSignIn
        phoneE164="+2348012345678"
        code={signIn.code}
        error={signIn.error}
        busy={false}
        resendSeconds={0}
        demo
        onChange={(value) => {
          dispatch({ type: 'editCode', value });
        }}
        onSubmit={() => {
          if (signIn.code.trim().length < 6) {
            dispatch({
              type: 'fail',
              message: 'Enter any 6 digits. This preview does not send a text.',
            });
            return;
          }
          onPreview();
        }}
        onResend={() =>
          dispatch({
            type: 'fail',
            message: 'Preview only. No text is sent. Enter any 6 digits.',
          })
        }
        onBack={() => dispatch({ type: 'back' })}
      />
    );
  }
  return (
    <PhoneSignIn
      audience="Rider"
      national={signIn.national}
      error={signIn.error}
      busy={false}
      demo
      onChange={(value) => dispatch({ type: 'editPhone', value })}
      onSubmit={() => {
        if (!phoneFromNational(signIn.national)) {
          dispatch({ type: 'fail', message: 'Enter a valid Nigerian mobile number.' });
          return;
        }
        dispatch({
          type: 'fail',
          message:
            'Text messages are not connected yet. Add the Supabase URL and anon key, then restart. Or tap Preview the screens.',
        });
      }}
      onPreview={onPreview}
    />
  );
}

function PhoneSteps({
  signIn,
  dispatch,
  busy,
  setBusy,
  now,
  onSend,
  onVerify,
}: {
  signIn: ReturnType<typeof initialSignInState>;
  dispatch: (action: Parameters<typeof signInReducer>[1]) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
  now: number;
  onSend: (phone: string) => Promise<void>;
  onVerify: (phone: string, code: string) => Promise<void>;
}) {
  const phone = phoneFromNational(signIn.national);
  if (signIn.step === 'code' && phone) {
    return (
      <CodeSignIn
        phoneE164={phone}
        code={signIn.code}
        error={signIn.error}
        busy={busy}
        resendSeconds={resendWaitSeconds(signIn.sentAtMs, now)}
        onChange={(value) => dispatch({ type: 'editCode', value })}
        onBack={() => dispatch({ type: 'back' })}
        onResend={() => {
          void run(setBusy, dispatch, () =>
            onSend(phone).then(() => {
              dispatch({ type: 'codeSent', nowMs: Date.now() });
            }),
          );
        }}
        onSubmit={() => {
          if (!isCompleteOtp(signIn.code)) {
            dispatch({ type: 'fail', message: 'Enter the 6-digit code from the text message.' });
            return;
          }
          void run(setBusy, dispatch, () => onVerify(phone, signIn.code));
        }}
      />
    );
  }
  return (
    <PhoneSignIn
      audience="Rider"
      national={signIn.national}
      error={signIn.error}
      busy={busy}
      onChange={(value) => dispatch({ type: 'editPhone', value })}
      onSubmit={() => {
        if (!phone) {
          dispatch({ type: 'fail', message: 'Enter a valid Nigerian mobile number.' });
          return;
        }
        void run(setBusy, dispatch, () =>
          onSend(phone).then(() => {
            dispatch({ type: 'codeSent', nowMs: Date.now() });
          }),
        );
      }}
    />
  );
}

function run(
  setBusy: (value: boolean) => void,
  dispatch: (action: Parameters<typeof signInReducer>[1]) => void,
  task: () => Promise<void>,
) {
  setBusy(true);
  void task()
    .catch((error: unknown) => {
      dispatch({
        type: 'fail',
        message: error instanceof Error ? error.message : 'Something went wrong. Try again.',
      });
    })
    .finally(() => setBusy(false));
}
