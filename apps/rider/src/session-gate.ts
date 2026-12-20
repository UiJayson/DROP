import { riderAccountEntry, type RiderEntry, type VerificationStatus } from '@drop/shared';

export type RiderSessionView = 'preview' | 'loading' | 'sign-in' | 'account-error' | RiderEntry;

/** Same gate RiderSession uses for preview, suspension, and KYC status. */
export function riderSessionView(input: {
  configured: boolean;
  ready: boolean;
  signedIn: boolean;
  profile: { status: 'active' | 'suspended' } | null | undefined;
  riderStatus: VerificationStatus | null | undefined;
  signInError: boolean;
  editing: boolean;
}): RiderSessionView {
  if (!input.configured) {
    return 'preview';
  }
  if (
    !input.ready ||
    (input.signedIn &&
      (input.riderStatus === undefined || input.profile === undefined) &&
      !input.signInError)
  ) {
    return 'loading';
  }
  if (!input.signedIn) {
    return 'sign-in';
  }
  if (input.profile === null) {
    return 'account-error';
  }
  if (input.editing) {
    return 'details';
  }
  return riderAccountEntry(input.profile?.status ?? null, input.riderStatus ?? null);
}
