import { describe, expect, it } from 'vitest';

import { adminAccessDecision, adminReasonError, isReportStatus } from './admin-ops';

describe('admin operations helpers', () => {
  it('allows only an active admin profile', () => {
    expect(
      adminAccessDecision({
        configured: true,
        signedIn: true,
        role: 'admin',
        status: 'active',
      }),
    ).toBe('allow');
    expect(
      adminAccessDecision({
        configured: true,
        signedIn: true,
        role: 'admin',
        status: 'suspended',
      }),
    ).toBe('blocked');
    expect(
      adminAccessDecision({
        configured: true,
        signedIn: true,
        role: 'passenger',
        status: 'active',
      }),
    ).toBe('blocked');
    expect(
      adminAccessDecision({
        configured: true,
        signedIn: false,
        role: null,
        status: null,
      }),
    ).toBe('sign-in');
  });

  it('validates report statuses and action reasons', () => {
    expect(isReportStatus('in_review')).toBe(true);
    expect(isReportStatus('closed')).toBe(false);
    expect(adminReasonError('PIN confirmed with passenger')).toBeNull();
    expect(adminReasonError('no')).toMatch(/reason/);
  });
});
