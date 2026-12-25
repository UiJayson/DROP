import { loadAccount, saveAccount, type AccountData } from './store';

/** Local account seam. Swap this module later for a real backend. */
export function readAccount(): AccountData {
  return loadAccount();
}

export function writeAccount(data: AccountData): AccountData {
  saveAccount(data);
  return data;
}

export function checkupComplete(data: AccountData): boolean {
  return data.passkey && data.twoFactor && data.phoneVerified && data.emailVerified;
}

export function nameError(first: string, last: string): string | null {
  if (first.trim().length < 1 || last.trim().length < 1) return 'Enter a first and last name.';
  return null;
}

export function deleteConfirmError(value: string): string | null {
  if (value.trim() !== 'DELETE') return 'Type DELETE to confirm.';
  return null;
}
