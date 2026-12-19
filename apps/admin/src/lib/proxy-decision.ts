import type { adminAccessDecision } from '@drop/shared';

type AdminDecision = ReturnType<typeof adminAccessDecision>;

/** Early Next.js proxy gate. Database RLS still authorizes writes. */
export function adminProxyRedirect(
  path: string,
  decision: AdminDecision,
): { pathname: string; blocked: boolean } | null {
  if (path.startsWith('/login')) {
    return decision === 'allow' ? { pathname: '/kyc', blocked: false } : null;
  }
  if (decision === 'sign-in') {
    return { pathname: '/login', blocked: false };
  }
  if (decision === 'blocked') {
    return { pathname: '/login', blocked: true };
  }
  return null;
}
