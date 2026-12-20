/**
 * Provider-agnostic NIN helpers.
 *
 * The full NIN is sent to the server-side provider and is not stored. DROP keeps
 * the last four digits, a provider reference, and a hash so the same NIN cannot
 * be registered twice.
 *
 * Format checks live here. A real Nigerian provider is called only from the
 * verify-nin Edge Function. See docs/06-signup-and-nin.md.
 */

export const ninVerificationStatuses = [
  'not_started',
  'pending',
  'verified',
  'failed',
  'manual_review',
] as const;
export type NinVerificationStatus = (typeof ninVerificationStatuses)[number];

export type NinVerificationInput = {
  nin: string;
  fullName: string;
  phoneE164: string;
};

export type NinVerification =
  | {
      ok: true;
      provider: string;
      reference: string;
      last4: string;
    }
  | {
      ok: false;
      provider: string;
      code: 'invalid_nin' | 'name_mismatch' | 'unavailable' | 'unconfigured';
      message: string;
    };

export type NinVerificationProvider = {
  readonly id: string;
  verify(input: NinVerificationInput): Promise<NinVerification>;
};

export function ninLast4(nin: string): string {
  return nin.slice(-4);
}

export function isElevenDigitNin(nin: string): boolean {
  return /^\d{11}$/.test(nin);
}

/** Client-side format check only. This never treats a NIN as verified. */
export function ninFormatError(nin: string): string | null {
  if (!isElevenDigitNin(nin)) {
    return 'Enter the 11-digit NIN.';
  }
  return null;
}

export function ninApprovalAllowed(status: NinVerificationStatus | null | undefined): boolean {
  return status === 'verified' || status === 'manual_review';
}

export function needsProfileName(fullName: string | null | undefined): boolean {
  const trimmed = fullName?.trim() ?? '';
  return trimmed.length < 2 || trimmed.toLowerCase() === 'new user';
}

const personName = /^[\p{L}][\p{L}\s'.-]{1,79}$/u;

export function normalizePersonName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, ' ');
  return personName.test(name) ? name : null;
}

export function normalizeLicenceNumber(input: string): string | null {
  const licence = input
    .trim()
    .replace(/[\s-]+/g, '')
    .toUpperCase();
  return /^[A-Z0-9]{6,20}$/.test(licence) ? licence : null;
}

export function normalizePlate(input: string): string | null {
  const plate = input.trim().replace(/\s+/g, '').toUpperCase();
  return /^[A-Z0-9-]{4,12}$/.test(plate) ? plate : null;
}

export function reviewReasonError(reason: string): string | null {
  if (reason.trim().length < 3) {
    return 'Add a short reason for the rider.';
  }
  if (reason.trim().length > 280) {
    return 'Keep the reason under 280 characters.';
  }
  return null;
}
