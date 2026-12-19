'use client';

import { sendPhoneCode, signOutDrop, verifyPhoneCode } from '@drop/api-client';
import {
  initialSignInState,
  isCompleteOtp,
  maskNigerianPhone,
  phoneFromNational,
  signInReducer,
} from '@drop/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useReducer, useState } from 'react';

import { adminStyles } from '../lib/admin-styles';
import { createAdminBrowserClient } from '../lib/supabase/client';
import { AdminShell } from './AdminShell';

export function AdminSignIn() {
  const client = useMemo(() => createAdminBrowserClient(), []);
  const router = useRouter();
  const params = useSearchParams();
  const blocked = params.get('blocked') === '1';
  const [signIn, dispatch] = useReducer(signInReducer, undefined, initialSignInState);
  const [busy, setBusy] = useState(false);

  if (!client) {
    return (
      <AdminShell title="Admin" onSignOut={null}>
        <p style={adminStyles.help}>
          Add the Supabase URL and anon key to sign in. Sample KYC stays available without a live
          project.
        </p>
      </AdminShell>
    );
  }

  const phone = phoneFromNational(signIn.national);

  return (
    <AdminShell title="Admin sign-in" onSignOut={null}>
      {blocked ? (
        <p style={adminStyles.error}>
          This number is signed in, but it is not an active admin account.
        </p>
      ) : null}
      <h2 style={adminStyles.h2}>Sign in with your admin number</h2>
      <p style={adminStyles.help}>
        Use the Nigerian mobile number on the admin account. We will text you a code.
      </p>
      {signIn.step === 'phone' || !phone ? (
        <form
          style={adminStyles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (!phone) {
              dispatch({ type: 'fail', message: 'Enter a valid Nigerian mobile number.' });
              return;
            }
            setBusy(true);
            void sendPhoneCode(client, phone, 'passenger')
              .then(() => dispatch({ type: 'codeSent', nowMs: Date.now() }))
              .catch((error: unknown) =>
                dispatch({
                  type: 'fail',
                  message: error instanceof Error ? error.message : 'Could not send the code.',
                }),
              )
              .finally(() => setBusy(false));
          }}
        >
          <label style={adminStyles.label} htmlFor="admin-phone">
            Mobile number
          </label>
          <input
            id="admin-phone"
            value={signIn.national}
            onChange={(event) => dispatch({ type: 'editPhone', value: event.target.value })}
            inputMode="tel"
            autoComplete="tel"
            placeholder="801 234 5678"
            style={adminStyles.input}
          />
          {signIn.error ? <p style={adminStyles.error}>{signIn.error}</p> : null}
          <button type="submit" style={adminStyles.primary} disabled={busy}>
            {busy ? 'Sending code…' : 'Send code'}
          </button>
        </form>
      ) : (
        <form
          style={adminStyles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (!isCompleteOtp(signIn.code)) {
              dispatch({
                type: 'fail',
                message: 'Enter the 6-digit code from the text message.',
              });
              return;
            }
            setBusy(true);
            void verifyPhoneCode(client, phone, signIn.code)
              .then(() => {
                router.replace('/kyc');
                router.refresh();
              })
              .catch((error: unknown) =>
                dispatch({
                  type: 'fail',
                  message: error instanceof Error ? error.message : 'Could not check the code.',
                }),
              )
              .finally(() => setBusy(false));
          }}
        >
          <label style={adminStyles.label} htmlFor="admin-code">
            Code sent to {maskNigerianPhone(phone)}
          </label>
          <input
            id="admin-code"
            value={signIn.code}
            onChange={(event) => dispatch({ type: 'editCode', value: event.target.value })}
            inputMode="numeric"
            autoComplete="one-time-code"
            style={adminStyles.input}
          />
          {signIn.error ? <p style={adminStyles.error}>{signIn.error}</p> : null}
          <button type="submit" style={adminStyles.primary} disabled={busy}>
            {busy ? 'Checking…' : 'Continue'}
          </button>
          <button
            type="button"
            style={adminStyles.secondary}
            onClick={() => dispatch({ type: 'back' })}
          >
            Change number
          </button>
        </form>
      )}
      {blocked ? (
        <button
          type="button"
          style={adminStyles.secondary}
          onClick={() => {
            void signOutDrop(client).then(() => router.replace('/login'));
          }}
        >
          Sign out
        </button>
      ) : null}
    </AdminShell>
  );
}
