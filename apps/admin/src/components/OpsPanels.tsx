'use client';

import {
  adminAddFareRule,
  adminSetProfileStatus,
  adminSetZoneActive,
  adminUnlockTripPin,
  adminUpdateReportStatus,
  listAdminAuditLog,
  listAdminFareRules,
  listAdminReports,
  listAdminTrips,
  listAdminUsers,
  listAdminZones,
  signOutDrop,
  type AdminAuditRow,
  type AdminFareRuleRow,
  type AdminReportRow,
  type AdminTripRow,
  type AdminUserRow,
  type AdminZoneRow,
  type DropSupabase,
} from '@drop/api-client';
import { adminReasonError, formatNaira, isReportStatus, reportStatuses } from '@drop/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { adminStyles } from '../lib/admin-styles';
import { createAdminBrowserClient } from '../lib/supabase/client';
import { AdminShell } from './AdminShell';

function useAdminClient() {
  return useMemo(() => createAdminBrowserClient(), []);
}

function OpsFrame({
  title,
  children,
}: {
  title: string;
  children: (client: DropSupabase) => ReactNode;
}) {
  const client = useAdminClient();
  const router = useRouter();
  if (!client) {
    return (
      <AdminShell title={title} onSignOut={null}>
        <p style={adminStyles.help}>Connect Supabase to load live operations data.</p>
      </AdminShell>
    );
  }
  return (
    <AdminShell
      title={title}
      onSignOut={() => {
        void signOutDrop(client).then(() => {
          router.replace('/login');
          router.refresh();
        });
      }}
    >
      {children(client)}
    </AdminShell>
  );
}

export function TripsPanel() {
  return (
    <OpsFrame title="Trips and PIN lockouts">{(client) => <TripsBody client={client} />}</OpsFrame>
  );
}

function TripsBody({ client }: { client: DropSupabase }) {
  const [rows, setRows] = useState<AdminTripRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string | null>(null);

  async function reload() {
    setRows(await listAdminTrips(client));
  }

  useEffect(() => {
    let active = true;
    void listAdminTrips(client)
      .then((next) => {
        if (active) {
          setRows(next);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load trips.');
        }
      });
    return () => {
      active = false;
    };
  }, [client]);

  return (
    <>
      {error ? <p style={adminStyles.error}>{error}</p> : null}
      {note ? <p style={adminStyles.note}>{note}</p> : null}
      {rows.length === 0 ? <p style={adminStyles.help}>No trips yet.</p> : null}
      <ul style={adminStyles.list}>
        {rows.map((trip) => (
          <li key={trip.id} style={adminStyles.card}>
            <h2 style={adminStyles.h2}>
              {trip.passengerName} → {trip.dropoffLabel}
            </h2>
            <p style={adminStyles.meta}>
              {trip.riderName} · {trip.status} · {formatNaira(trip.fareKobo)} cash
            </p>
            <p style={adminStyles.meta}>
              PIN attempts {trip.pinAttempts}
              {trip.pinLocked ? ' · locked' : ''}
            </p>
            {trip.pinLocked ? (
              <>
                <label style={adminStyles.label} htmlFor={`unlock-${trip.id}`}>
                  Reason to unlock this boarding PIN
                </label>
                <textarea
                  id={`unlock-${trip.id}`}
                  value={reasons[trip.id] ?? ''}
                  onChange={(event) =>
                    setReasons((current) => ({ ...current, [trip.id]: event.target.value }))
                  }
                  style={adminStyles.textarea}
                />
                <button
                  type="button"
                  style={adminStyles.primary}
                  onClick={() => {
                    const reason = reasons[trip.id] ?? '';
                    const problem = adminReasonError(reason);
                    if (problem) {
                      setError(problem);
                      return;
                    }
                    if (
                      !window.confirm('Unlock this boarding PIN? This is written to the audit log.')
                    ) {
                      return;
                    }
                    void adminUnlockTripPin(client, trip.id, reason.trim())
                      .then(async () => {
                        setNote('PIN unlocked.');
                        setReasons((current) => ({ ...current, [trip.id]: '' }));
                        await reload();
                      })
                      .catch((unlockError: unknown) =>
                        setError(
                          unlockError instanceof Error ? unlockError.message : 'Could not unlock.',
                        ),
                      );
                  }}
                >
                  Unlock PIN
                </button>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

export function ReportsPanel() {
  return <OpsFrame title="Safety reports">{(client) => <ReportsBody client={client} />}</OpsFrame>;
}

function ReportsBody({ client }: { client: DropSupabase }) {
  const [rows, setRows] = useState<AdminReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  async function reload() {
    setRows(await listAdminReports(client));
  }

  useEffect(() => {
    let active = true;
    void listAdminReports(client)
      .then((next) => {
        if (active) {
          setRows(next);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load reports.');
        }
      });
    return () => {
      active = false;
    };
  }, [client]);

  return (
    <>
      {error ? <p style={adminStyles.error}>{error}</p> : null}
      {rows.length === 0 ? <p style={adminStyles.help}>No reports yet.</p> : null}
      <ul style={adminStyles.list}>
        {rows.map((report) => (
          <li key={report.id} style={adminStyles.card}>
            <h2 style={adminStyles.h2}>{report.category.replace('_', ' ')}</h2>
            <p style={adminStyles.meta}>
              {report.reporterName} · {report.status} · trip {report.tripId.slice(0, 8)}
            </p>
            {report.details ? <p style={adminStyles.help}>{report.details}</p> : null}
            <label style={adminStyles.label} htmlFor={`report-${report.id}`}>
              Reason for the status change
            </label>
            <textarea
              id={`report-${report.id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              style={adminStyles.textarea}
            />
            <div style={adminStyles.actions}>
              {reportStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  style={adminStyles.secondary}
                  onClick={() => {
                    const problem = adminReasonError(reason);
                    if (problem || !isReportStatus(status)) {
                      setError(problem ?? 'Choose a report status.');
                      return;
                    }
                    void adminUpdateReportStatus(client, report.id, status, reason.trim())
                      .then(() => reload())
                      .catch((updateError: unknown) =>
                        setError(
                          updateError instanceof Error
                            ? updateError.message
                            : 'Could not update the report.',
                        ),
                      );
                  }}
                >
                  Mark {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function UsersPanel() {
  return <OpsFrame title="Users and riders">{(client) => <UsersBody client={client} />}</OpsFrame>;
}

function UsersBody({ client }: { client: DropSupabase }) {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  async function reload() {
    setRows(await listAdminUsers(client));
  }

  useEffect(() => {
    let active = true;
    void listAdminUsers(client)
      .then((next) => {
        if (active) {
          setRows(next);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load users.');
        }
      });
    return () => {
      active = false;
    };
  }, [client]);

  return (
    <>
      {error ? <p style={adminStyles.error}>{error}</p> : null}
      <label style={adminStyles.label} htmlFor="user-reason">
        Reason for suspension or reactivation
      </label>
      <textarea
        id="user-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        style={adminStyles.textarea}
      />
      <ul style={adminStyles.list}>
        {rows.map((user) => (
          <li key={user.id} style={adminStyles.card}>
            <h2 style={adminStyles.h2}>{user.fullName}</h2>
            <p style={adminStyles.meta}>
              {user.phone ?? 'No phone'} · {user.role} · {user.status}
              {user.riderStatus ? ` · rider ${user.riderStatus}` : ''}
            </p>
            {user.role === 'admin' ? (
              <p style={adminStyles.meta}>Admin accounts can be suspended from this list.</p>
            ) : null}
            <button
              type="button"
              style={user.status === 'suspended' ? adminStyles.primary : adminStyles.danger}
              onClick={() => {
                const problem = adminReasonError(reason);
                if (problem) {
                  setError(problem);
                  return;
                }
                const next = user.status === 'suspended' ? 'active' : 'suspended';
                if (
                  !window.confirm(
                    `${next === 'suspended' ? 'Suspend' : 'Reactivate'} ${user.fullName}?`,
                  )
                ) {
                  return;
                }
                void adminSetProfileStatus(client, user.id, next, reason.trim())
                  .then(() => reload())
                  .catch((updateError: unknown) =>
                    setError(
                      updateError instanceof Error
                        ? updateError.message
                        : 'Could not update this account.',
                    ),
                  );
              }}
            >
              {user.status === 'suspended' ? 'Reactivate' : 'Suspend'}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ZonesPanel() {
  return (
    <OpsFrame title="Service zones and fares">{(client) => <ZonesBody client={client} />}</OpsFrame>
  );
}

function ZonesBody({ client }: { client: DropSupabase }) {
  const [zones, setZones] = useState<AdminZoneRow[]>([]);
  const [rules, setRules] = useState<AdminFareRuleRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [base, setBase] = useState('20000');
  const [perKm, setPerKm] = useState('15000');
  const [min, setMin] = useState('30000');

  async function reload() {
    const [nextZones, nextRules] = await Promise.all([
      listAdminZones(client),
      listAdminFareRules(client),
    ]);
    setZones(nextZones);
    setRules(nextRules);
    if (!zoneId && nextZones[0]) {
      setZoneId(nextZones[0].id);
    }
  }

  useEffect(() => {
    let active = true;
    void Promise.all([listAdminZones(client), listAdminFareRules(client)])
      .then(([nextZones, nextRules]) => {
        if (!active) {
          return;
        }
        setZones(nextZones);
        setRules(nextRules);
        setZoneId((current) => current || nextZones[0]?.id || '');
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load zones.');
        }
      });
    return () => {
      active = false;
    };
  }, [client]);

  return (
    <>
      {error ? <p style={adminStyles.error}>{error}</p> : null}
      <p style={adminStyles.help}>
        Ikeja stays the live launch zone until the owner confirms otherwise. Festac can stay
        inactive. Fare changes add a new rule; locked trip fares are not rewritten.
      </p>
      <label style={adminStyles.label} htmlFor="zone-reason">
        Reason for a zone or fare change
      </label>
      <textarea
        id="zone-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        style={adminStyles.textarea}
      />
      <ul style={adminStyles.list}>
        {zones.map((zone) => (
          <li key={zone.id} style={adminStyles.card}>
            <h2 style={adminStyles.h2}>{zone.name}</h2>
            <p style={adminStyles.meta}>
              {zone.type} · {zone.active ? 'active' : 'inactive'}
            </p>
            <button
              type="button"
              style={adminStyles.secondary}
              onClick={() => {
                const problem = adminReasonError(reason);
                if (problem) {
                  setError(problem);
                  return;
                }
                void adminSetZoneActive(client, zone.id, !zone.active, reason.trim())
                  .then(() => reload())
                  .catch((updateError: unknown) =>
                    setError(
                      updateError instanceof Error ? updateError.message : 'Could not update zone.',
                    ),
                  );
              }}
            >
              {zone.active ? 'Deactivate' : 'Activate'}
            </button>
          </li>
        ))}
      </ul>
      <h2 style={adminStyles.h2}>Fare rules</h2>
      <ul style={adminStyles.list}>
        {rules.map((rule) => (
          <li key={rule.id} style={adminStyles.card}>
            <p style={adminStyles.meta}>
              Base {formatNaira(rule.baseKobo)} · {formatNaira(rule.perKmKobo)} / km · min{' '}
              {formatNaira(rule.minKobo)}
            </p>
            <p style={adminStyles.meta}>
              Range {rule.rangeLowPct}%–{rule.rangeHighPct}% · from {rule.effectiveFrom}
            </p>
          </li>
        ))}
      </ul>
      <div style={adminStyles.card}>
        <h2 style={adminStyles.h2}>Add a fare rule</h2>
        <select
          value={zoneId}
          onChange={(event) => setZoneId(event.target.value)}
          style={adminStyles.input}
        >
          {zones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.name}
            </option>
          ))}
        </select>
        <input
          value={base}
          onChange={(event) => setBase(event.target.value)}
          style={adminStyles.input}
        />
        <input
          value={perKm}
          onChange={(event) => setPerKm(event.target.value)}
          style={adminStyles.input}
        />
        <input
          value={min}
          onChange={(event) => setMin(event.target.value)}
          style={adminStyles.input}
        />
        <button
          type="button"
          style={adminStyles.primary}
          onClick={() => {
            const problem = adminReasonError(reason);
            if (problem) {
              setError(problem);
              return;
            }
            void adminAddFareRule(client, {
              zoneId,
              baseKobo: Number(base),
              perKmKobo: Number(perKm),
              minKobo: Number(min),
              rangeLowPct: 10,
              rangeHighPct: 25,
              reason: reason.trim(),
            })
              .then(() => reload())
              .catch((updateError: unknown) =>
                setError(
                  updateError instanceof Error
                    ? updateError.message
                    : 'Could not add the fare rule.',
                ),
              );
          }}
        >
          Save new fare rule
        </button>
      </div>
    </>
  );
}

export function AuditPanel() {
  return <OpsFrame title="Audit log">{(client) => <AuditBody client={client} />}</OpsFrame>;
}

function AuditBody({ client }: { client: DropSupabase }) {
  const [rows, setRows] = useState<AdminAuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void listAdminAuditLog(client)
      .then((next) => {
        if (active) {
          setRows(next);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : 'Could not load the audit log.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [client]);

  return (
    <>
      {error ? <p style={adminStyles.error}>{error}</p> : null}
      {rows.length === 0 ? <p style={adminStyles.help}>No audit events yet.</p> : null}
      <ul style={adminStyles.list}>
        {rows.map((row) => (
          <li key={row.id} style={adminStyles.card}>
            <h2 style={adminStyles.h2}>{row.event}</h2>
            <p style={adminStyles.meta}>
              {row.actorName} · {row.entity} · {new Date(row.at).toLocaleString('en-NG')}
            </p>
            {row.reason ? <p style={adminStyles.help}>{row.reason}</p> : null}
          </li>
        ))}
      </ul>
    </>
  );
}
