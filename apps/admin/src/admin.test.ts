import type { DropSupabase } from '@drop/api-client';
import { adminAccessDecision } from '@drop/shared';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config';
import { readAdminSession } from './lib/admin-session';
import { kycApproveBlocker, kycRejectBlocker } from './lib/kyc-review';
import { adminProxyRedirect } from './lib/proxy-decision';
import { ADMIN_CSP, adminSecurityHeaders, headerValue } from './lib/security-headers';

function mockAdminClient(handlers: {
  getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  profile?: {
    full_name: string;
    role: string;
    status: string;
    phone: string | null;
  } | null;
}): DropSupabase {
  return {
    auth: {
      getUser: handlers.getUser,
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: handlers.profile ?? null, error: null }),
        }),
      }),
    }),
  } as unknown as DropSupabase;
}

describe('admin security headers', () => {
  it('sets clickjacking, MIME, referrer, permissions, HSTS, and CSP headers', async () => {
    expect(headerValue(adminSecurityHeaders, 'X-Frame-Options')).toBe('DENY');
    expect(headerValue(adminSecurityHeaders, 'X-Content-Type-Options')).toBe('nosniff');
    expect(headerValue(adminSecurityHeaders, 'Referrer-Policy')).toBe(
      'strict-origin-when-cross-origin',
    );
    expect(headerValue(adminSecurityHeaders, 'Permissions-Policy')).toContain('geolocation=()');
    expect(headerValue(adminSecurityHeaders, 'Strict-Transport-Security')).toContain('max-age=');
    expect(ADMIN_CSP).toContain("frame-ancestors 'none'");
    expect(ADMIN_CSP).toContain('https://*.supabase.co');
    const headers = await nextConfig.headers?.();
    expect(headers?.[0]?.headers).toEqual(expect.arrayContaining([...adminSecurityHeaders]));
  });
});

describe('admin auth gate', () => {
  it('blocks signed-out, passenger, and suspended admin sessions', () => {
    expect(
      adminAccessDecision({
        configured: true,
        signedIn: false,
        role: null,
        status: null,
      }),
    ).toBe('sign-in');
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
        role: 'admin',
        status: 'active',
      }),
    ).toBe('allow');
  });

  it('sends signed-out and blocked users to login, and signed-in admins off /login', () => {
    expect(adminProxyRedirect('/kyc', 'sign-in')).toEqual({ pathname: '/login', blocked: false });
    expect(adminProxyRedirect('/trips', 'blocked')).toEqual({ pathname: '/login', blocked: true });
    expect(adminProxyRedirect('/login', 'allow')).toEqual({ pathname: '/kyc', blocked: false });
    expect(adminProxyRedirect('/kyc', 'allow')).toBeNull();
    expect(adminProxyRedirect('/login', 'sample')).toBeNull();
  });
});

describe('ReviewQueue KYC rules', () => {
  it('refuses approval until the NIN is verified or manually reviewed', () => {
    expect(kycApproveBlocker('pending')).toMatch(/verified NIN/);
    expect(kycApproveBlocker('failed')).toMatch(/verified NIN/);
    expect(kycApproveBlocker('verified')).toBeNull();
    expect(kycApproveBlocker('manual_review')).toBeNull();
    expect(kycRejectBlocker('no')).toMatch(/reason/);
    expect(kycRejectBlocker('Licence photo is unreadable')).toBeNull();
  });
});

describe('admin session reader', () => {
  it('treats a missing client as sample mode and a suspended admin as blocked', async () => {
    await expect(readAdminSession(null)).resolves.toEqual({ decision: 'sample', userId: null });

    const signedOut = mockAdminClient({
      getUser: async () => ({ data: { user: null } }),
    });
    await expect(readAdminSession(signedOut)).resolves.toMatchObject({ decision: 'sign-in' });

    const suspended = mockAdminClient({
      getUser: async () => ({ data: { user: { id: 'admin-1' } } }),
      profile: {
        full_name: 'Funke',
        role: 'admin',
        status: 'suspended',
        phone: '+2348000000003',
      },
    });
    await expect(readAdminSession(suspended)).resolves.toEqual({
      decision: 'blocked',
      userId: 'admin-1',
    });
  });
});
