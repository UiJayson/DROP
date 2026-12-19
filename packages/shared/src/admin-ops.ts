import { reportStatuses, type ReportStatus } from './enums';

export const ADMIN_NAV = [
  { href: '/kyc', label: 'KYC review' },
  { href: '/trips', label: 'Trips' },
  { href: '/reports', label: 'Reports' },
  { href: '/users', label: 'Users' },
  { href: '/zones', label: 'Zones' },
  { href: '/audit', label: 'Audit log' },
] as const;

export function isReportStatus(value: string): value is ReportStatus {
  return (reportStatuses as readonly string[]).includes(value);
}

export function adminReasonError(reason: string): string | null {
  if (reason.trim().length < 3) {
    return 'Add a short reason for this action.';
  }
  if (reason.trim().length > 280) {
    return 'Keep the reason under 280 characters.';
  }
  return null;
}

export function adminAccessDecision(input: {
  configured: boolean;
  signedIn: boolean;
  role: string | null;
  status: string | null;
}): 'sample' | 'sign-in' | 'blocked' | 'allow' {
  if (!input.configured) {
    return 'sample';
  }
  if (!input.signedIn) {
    return 'sign-in';
  }
  if (input.role === 'admin' && input.status === 'active') {
    return 'allow';
  }
  return 'blocked';
}
