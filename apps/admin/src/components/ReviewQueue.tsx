'use client';

import {
  markNinManualReview,
  reviewRider,
  signOutDrop,
  signedDocumentUrl,
  type DropSupabase,
} from '@drop/api-client';
import { type NinVerificationStatus } from '@drop/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { adminStyles } from '../lib/admin-styles';
import { kycApproveBlocker, kycRejectBlocker } from '../lib/kyc-review';
import { createAdminBrowserClient } from '../lib/supabase/client';
import { AdminShell } from './AdminShell';

type QueueRider = {
  id: string;
  fullName: string;
  phone: string;
  licenceNumber: string;
  plate: string;
  ninLast4: string;
  ninVerificationStatus: NinVerificationStatus;
  selfieUrl: string | null;
  licenceUrl: string | null;
  kekeUrl: string | null;
};

const sampleRiders: QueueRider[] = [
  {
    id: 'sample-emeka',
    fullName: 'Emeka Nwosu',
    phone: '+2348010000004',
    licenceNumber: 'LSD556677',
    plate: 'KJA-204-AB',
    ninLast4: '6789',
    ninVerificationStatus: 'manual_review',
    selfieUrl: null,
    licenceUrl: null,
    kekeUrl: null,
  },
];

export function ReviewQueue({ sample }: { sample: boolean }) {
  const client = useMemo(() => createAdminBrowserClient(), []);
  if (sample || !client) {
    return <SampleQueue />;
  }
  return <LiveQueue client={client} />;
}

function SampleQueue() {
  const [riders, setRiders] = useState(sampleRiders);
  const [note, setNote] = useState<string | null>(null);
  return (
    <AdminShell title="Sample queue" onSignOut={null}>
      <p style={adminStyles.help}>
        Sample rider. This is not a real person. Add the Supabase URL and anon key to review real
        applications. Nothing on this page is saved.
      </p>
      {note ? <p style={adminStyles.note}>{note}</p> : null}
      <Queue
        riders={riders}
        onApprove={(id) => {
          setRiders((current) => current.filter((rider) => rider.id !== id));
          setNote('Sample only. Emeka was not approved in a database.');
        }}
        onReject={(id, reason) => {
          const problem = kycRejectBlocker(reason);
          if (problem) {
            setNote(problem);
            return;
          }
          setRiders((current) => current.filter((rider) => rider.id !== id));
          setNote('Sample only. Nothing was saved.');
        }}
      />
    </AdminShell>
  );
}

function LiveQueue({ client }: { client: DropSupabase }) {
  const router = useRouter();
  const [riders, setRiders] = useState<QueueRider[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadPending(client)
      .then((rows) => {
        if (active) {
          setRiders(rows);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Could not load riders.');
        }
      });
    return () => {
      active = false;
    };
  }, [client]);

  async function signOut() {
    await signOutDrop(client);
    router.replace('/login');
    router.refresh();
  }

  return (
    <AdminShell title="Rider review" onSignOut={() => void signOut()}>
      {loadError ? <p style={adminStyles.error}>{loadError}</p> : null}
      {actionError ? <p style={adminStyles.error}>{actionError}</p> : null}
      <Queue
        riders={riders}
        onApprove={(id) => {
          setBusy(true);
          void reviewRider(client, id, 'approved', null)
            .then(() => setRiders((current) => current.filter((rider) => rider.id !== id)))
            .catch((error: unknown) =>
              setActionError(error instanceof Error ? error.message : 'Could not approve.'),
            )
            .finally(() => setBusy(false));
        }}
        onManualReview={(id, reason) => {
          const problem = kycRejectBlocker(reason);
          if (problem) {
            setActionError(problem);
            return;
          }
          setBusy(true);
          void markNinManualReview(client, id, reason.trim())
            .then(() =>
              setRiders((current) =>
                current.map((rider) =>
                  rider.id === id ? { ...rider, ninVerificationStatus: 'manual_review' } : rider,
                ),
              ),
            )
            .catch((error: unknown) =>
              setActionError(error instanceof Error ? error.message : 'Could not save review.'),
            )
            .finally(() => setBusy(false));
        }}
        onReject={(id, reason) => {
          const problem = kycRejectBlocker(reason);
          if (problem) {
            setActionError(problem);
            return;
          }
          setBusy(true);
          void reviewRider(client, id, 'rejected', reason.trim())
            .then(() => setRiders((current) => current.filter((rider) => rider.id !== id)))
            .catch((error: unknown) =>
              setActionError(error instanceof Error ? error.message : 'Could not reject.'),
            )
            .finally(() => setBusy(false));
        }}
      />
      {busy ? <p style={adminStyles.help}>Saving…</p> : null}
    </AdminShell>
  );
}

function Queue({
  riders,
  onApprove,
  onReject,
  onManualReview,
}: {
  riders: QueueRider[];
  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;
  onManualReview?: (id: string, reason: string) => void;
}) {
  const [reasons, setReasons] = useState<Record<string, string>>({});
  if (riders.length === 0) {
    return <p style={adminStyles.help}>No riders are waiting for review.</p>;
  }
  return (
    <ul style={adminStyles.list}>
      {riders.map((rider) => {
        const canApprove = kycApproveBlocker(rider.ninVerificationStatus) == null;
        return (
          <li key={rider.id} style={adminStyles.card}>
            <h2 style={adminStyles.h2}>{rider.fullName}</h2>
            <p style={adminStyles.meta}>{rider.phone}</p>
            <p style={adminStyles.meta}>Licence {rider.licenceNumber}</p>
            <p style={adminStyles.meta}>Plate {rider.plate}</p>
            <p style={adminStyles.meta}>NIN ending {rider.ninLast4}</p>
            <p style={adminStyles.meta}>
              NIN check: {rider.ninVerificationStatus.replace('_', ' ')}
            </p>
            <p style={adminStyles.meta}>
              <DocLink href={rider.selfieUrl} label="Face photo" />{' '}
              <DocLink href={rider.licenceUrl} label="Licence photo" />{' '}
              <DocLink href={rider.kekeUrl} label="Keke photo" />
            </p>
            <label style={adminStyles.label} htmlFor={`reason-${rider.id}`}>
              Reason if you reject or record a manual NIN review
            </label>
            <textarea
              id={`reason-${rider.id}`}
              value={reasons[rider.id] ?? ''}
              onChange={(event) =>
                setReasons((current) => ({ ...current, [rider.id]: event.target.value }))
              }
              style={adminStyles.textarea}
            />
            <div style={adminStyles.actions}>
              <button
                type="button"
                style={adminStyles.primary}
                disabled={!canApprove}
                onClick={() => onApprove(rider.id)}
              >
                Approve
              </button>
              {onManualReview && !canApprove ? (
                <button
                  type="button"
                  style={adminStyles.secondary}
                  onClick={() => onManualReview(rider.id, reasons[rider.id] ?? '')}
                >
                  Record manual review
                </button>
              ) : null}
              <button
                type="button"
                style={adminStyles.danger}
                onClick={() => onReject(rider.id, reasons[rider.id] ?? '')}
              >
                Reject
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function DocLink({ href, label }: { href: string | null; label: string }) {
  if (!href) {
    return <span>{label} not uploaded</span>;
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" style={{ color: '#1D4ED8', fontWeight: 600 }}>
      {label}
    </a>
  );
}

async function loadPending(client: DropSupabase): Promise<QueueRider[]> {
  const { data, error } = await client
    .from('riders')
    .select(
      'profile_id, licence_number, nin_last4, nin_verification_status, selfie_path, licence_photo_path, profiles(full_name, phone), kekes(plate_number, photo_path, active)',
    )
    .eq('verification_status', 'pending');
  if (error) {
    throw new Error(error.message);
  }
  const rows = (data ?? []) as unknown as RawRider[];
  return Promise.all(
    rows.map(async (row) => {
      const profile = first(row.profiles);
      const keke = (Array.isArray(row.kekes) ? row.kekes : row.kekes ? [row.kekes] : []).find(
        (item) => item.active,
      );
      const [selfieUrl, licenceUrl, kekeUrl] = await Promise.all([
        signedDocumentUrl(client, row.selfie_path),
        signedDocumentUrl(client, row.licence_photo_path),
        signedDocumentUrl(client, keke?.photo_path ?? null),
      ]);
      return {
        id: row.profile_id,
        fullName: profile?.full_name ?? 'Rider',
        phone: profile?.phone ?? '',
        licenceNumber: row.licence_number ?? '—',
        plate: keke?.plate_number ?? '—',
        ninLast4: row.nin_last4 ?? '—',
        ninVerificationStatus: row.nin_verification_status ?? 'pending',
        selfieUrl,
        licenceUrl,
        kekeUrl,
      };
    }),
  );
}

type RawProfile = { full_name: string; phone: string | null };
type RawKeke = { plate_number: string; photo_path: string | null; active: boolean };
type RawRider = {
  profile_id: string;
  licence_number: string | null;
  nin_last4: string | null;
  nin_verification_status: NinVerificationStatus | null;
  selfie_path: string | null;
  licence_photo_path: string | null;
  profiles: RawProfile | RawProfile[] | null;
  kekes: RawKeke | RawKeke[] | null;
};

function first<T>(value: T | T[] | null): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}
