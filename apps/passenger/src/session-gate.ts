import { needsProfileName } from '@drop/shared';

export type PassengerPreviewScreen = 'phone' | 'code' | 'name' | 'app' | null;
export type PassengerLocalPreview = 'app' | 'name' | null;

export type PassengerSessionView =
  | 'live-keys-missing'
  | 'preview-app'
  | 'preview-name'
  | 'preview-code'
  | 'preview-phone'
  | 'demo'
  | 'loading'
  | 'sign-in'
  | 'account-error'
  | 'suspended'
  | 'needs-name'
  | 'app';

/** Same gate PassengerSession uses before it renders a live, preview, or demo screen. */
export function passengerSessionView(input: {
  configured: boolean;
  unified: boolean;
  preview: PassengerPreviewScreen;
  localPreview: PassengerLocalPreview;
  ready: boolean;
  signedIn: boolean;
  profile: { status: string; fullName: string } | null;
  signInError: boolean;
}): PassengerSessionView {
  if (!input.configured && input.unified) {
    return 'live-keys-missing';
  }
  if (!input.configured && (input.preview === 'app' || input.localPreview === 'app')) {
    return 'preview-app';
  }
  if (!input.configured) {
    if (input.preview === 'name' || input.localPreview === 'name') {
      return 'preview-name';
    }
    if (input.preview === 'code') {
      return 'preview-code';
    }
    if (input.preview === 'phone') {
      return 'preview-phone';
    }
    return 'demo';
  }
  if (!input.ready || (input.signedIn && input.profile == null && !input.signInError)) {
    return 'loading';
  }
  if (!input.signedIn) {
    return 'sign-in';
  }
  if (input.profile == null) {
    return 'account-error';
  }
  if (input.profile.status === 'suspended') {
    return 'suspended';
  }
  if (needsProfileName(input.profile.fullName)) {
    return 'needs-name';
  }
  return 'app';
}
