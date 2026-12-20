import type { RiderInboxItem } from '@drop/shared';

/** Keep selected, rejected, and expired rows visible; drop other expired requests. */
export function keepInboxRow(row: RiderInboxItem, nowMs: number): boolean {
  return (
    row.myOfferStatus === 'selected' ||
    row.myOfferStatus === 'rejected' ||
    row.myOfferStatus === 'expired' ||
    Date.parse(row.expiresAt) > nowMs
  );
}

export function incomingInboxRequest(
  rows: readonly RiderInboxItem[],
  skippedIds: readonly string[],
): RiderInboxItem | null {
  return (
    rows.find((row) => !skippedIds.includes(row.requestId) && row.myOfferStatus == null) ?? null
  );
}

export function inboxOutcome(rows: readonly RiderInboxItem[]): 'selected' | 'lost' | null {
  const watched = rows.find(
    (row) => row.myOfferId && row.myOfferStatus && row.myOfferStatus !== 'withdrawn',
  );
  if (watched?.myOfferStatus === 'selected') {
    return 'selected';
  }
  if (watched?.myOfferStatus === 'rejected' || watched?.myOfferStatus === 'expired') {
    return 'lost';
  }
  return null;
}
