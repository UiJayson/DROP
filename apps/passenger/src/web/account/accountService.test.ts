import { describe, expect, it } from 'vitest';

import { checkupComplete, deleteConfirmError, nameError } from './accountService';
import { defaultAccount } from './store';

describe('account center service', () => {
  it('treats checkup as incomplete until passkey and 2-step are on', () => {
    const data = defaultAccount();
    expect(checkupComplete(data)).toBe(false);
    expect(checkupComplete({ ...data, passkey: true, twoFactor: true })).toBe(true);
  });

  it('validates a name edit and delete confirmation', () => {
    expect(nameError('', 'Ada')).toMatch(/name/i);
    expect(nameError('Ada', 'Okoro')).toBeNull();
    expect(deleteConfirmError('delete')).toMatch(/DELETE/);
    expect(deleteConfirmError('DELETE')).toBeNull();
  });
});
