import { adminAccessDecision } from '@drop/shared';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config';
import { ADMIN_CSP, adminSecurityHeaders, headerValue } from './lib/security-headers';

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
});
