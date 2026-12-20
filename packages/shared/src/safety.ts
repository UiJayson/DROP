export const REPORT_CATEGORIES = [
  'safety',
  'fare_dispute',
  'pin_lockout',
  'rider_conduct',
  'other',
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  safety: 'Safety',
  fare_dispute: 'Fare dispute',
  pin_lockout: 'PIN lockout',
  rider_conduct: 'Rider conduct',
  other: 'Other',
};

const SHARE_TOKEN = /^[0-9a-f]{32,64}$/;
const E164 = /^\+[1-9][0-9]{7,14}$/;

export function isShareToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && SHARE_TOKEN.test(value);
}

export function shareTokenFromSearch(search: string): string | null {
  const query = search.startsWith('?') ? search.slice(1) : search;
  for (const part of query.split('&')) {
    const [key, value] = part.split('=');
    if (key === 'share' && value) {
      const token = decodeURIComponent(value);
      return isShareToken(token) ? token : null;
    }
  }
  return null;
}

export function isReportCategory(value: string): value is ReportCategory {
  return (REPORT_CATEGORIES as readonly string[]).includes(value);
}

export function callUrl(phone: string | null | undefined): string | null {
  if (!phone || !E164.test(phone)) {
    return null;
  }
  return `tel:${phone}`;
}

export function readSupportPhone(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return E164.test(trimmed) ? trimmed : null;
}

export function shareTripUrl(origin: string, token: string): string | null {
  if (!isShareToken(token)) {
    return null;
  }
  const base = origin.replace(/\/$/, '');
  if (!base) {
    return `?share=${token}`;
  }
  return `${base}/?share=${token}`;
}
