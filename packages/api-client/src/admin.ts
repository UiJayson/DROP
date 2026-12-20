import type { ReportStatus } from '@drop/shared';

import type { DropSupabase } from './supabase';

export type AdminTripRow = {
  id: string;
  status: string;
  fareKobo: number;
  pinAttempts: number;
  pinLocked: boolean;
  assignedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  passengerName: string;
  riderName: string;
  dropoffLabel: string;
};

export type AdminReportRow = {
  id: string;
  tripId: string;
  category: string;
  details: string | null;
  status: ReportStatus | string;
  createdAt: string;
  reporterName: string;
};

export type AdminUserRow = {
  id: string;
  fullName: string;
  phone: string | null;
  role: string;
  status: string;
  riderStatus: string | null;
};

export type AdminZoneRow = {
  id: string;
  name: string;
  type: string;
  active: boolean;
};

export type AdminFareRuleRow = {
  id: string;
  zoneId: string;
  baseKobo: number;
  perKmKobo: number;
  minKobo: number;
  rangeLowPct: number;
  rangeHighPct: number;
  effectiveFrom: string;
};

export type AdminAuditRow = {
  id: string;
  entity: string;
  entityId: string;
  event: string;
  at: string;
  actorName: string;
  reason: string | null;
};

async function namesById(client: DropSupabase, ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  const names = new Map<string, string>();
  if (unique.length === 0) {
    return names;
  }
  const { data, error } = await client.from('profiles').select('id, full_name').in('id', unique);
  if (error) {
    throw new Error(error.message);
  }
  for (const row of (data ?? []) as { id: string; full_name: string }[]) {
    names.set(row.id, row.full_name);
  }
  return names;
}

export async function listAdminTrips(client: DropSupabase): Promise<AdminTripRow[]> {
  const { data, error } = await client
    .from('trips')
    .select(
      'id, request_id, passenger_id, rider_id, status, agreed_fare_kobo, pin_attempts, pin_locked_at, assigned_at, completed_at, cancelled_at',
    )
    .order('assigned_at', { ascending: false })
    .limit(50);
  if (error) {
    throw new Error(error.message);
  }
  const rows = (data ?? []) as RawTrip[];
  const names = await namesById(
    client,
    rows.flatMap((row) => [row.passenger_id, row.rider_id]),
  );
  const requestIds = [...new Set(rows.map((row) => row.request_id))];
  const labels = new Map<string, string>();
  if (requestIds.length > 0) {
    const requests = await client
      .from('ride_requests')
      .select('id, dropoff_label')
      .in('id', requestIds);
    if (requests.error) {
      throw new Error(requests.error.message);
    }
    for (const row of (requests.data ?? []) as { id: string; dropoff_label: string }[]) {
      labels.set(row.id, row.dropoff_label);
    }
  }
  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    fareKobo: row.agreed_fare_kobo,
    pinAttempts: row.pin_attempts,
    pinLocked: row.pin_locked_at != null,
    assignedAt: row.assigned_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    passengerName: names.get(row.passenger_id) ?? 'Passenger',
    riderName: names.get(row.rider_id) ?? 'Rider',
    dropoffLabel: labels.get(row.request_id) ?? 'Drop-off',
  }));
}

export async function listAdminReports(client: DropSupabase): Promise<AdminReportRow[]> {
  const { data, error } = await client
    .from('reports')
    .select('id, trip_id, reporter_id, category, details, status, created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) {
    throw new Error(error.message);
  }
  const rows = (data ?? []) as RawReport[];
  const names = await namesById(
    client,
    rows.map((row) => row.reporter_id),
  );
  return rows.map((row) => ({
    id: row.id,
    tripId: row.trip_id,
    category: row.category,
    details: row.details,
    status: row.status,
    createdAt: row.created_at,
    reporterName: names.get(row.reporter_id) ?? 'Reporter',
  }));
}

export async function listAdminUsers(client: DropSupabase): Promise<AdminUserRow[]> {
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, phone, role, status')
    .order('created_at', { ascending: false })
    .limit(80);
  if (error) {
    throw new Error(error.message);
  }
  const rows = (data ?? []) as RawUser[];
  const riderIds = rows.filter((row) => row.role === 'rider').map((row) => row.id);
  const riderStatus = new Map<string, string>();
  if (riderIds.length > 0) {
    const riders = await client
      .from('riders')
      .select('profile_id, verification_status')
      .in('profile_id', riderIds);
    if (riders.error) {
      throw new Error(riders.error.message);
    }
    for (const row of (riders.data ?? []) as {
      profile_id: string;
      verification_status: string;
    }[]) {
      riderStatus.set(row.profile_id, row.verification_status);
    }
  }
  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    role: row.role,
    status: row.status,
    riderStatus: riderStatus.get(row.id) ?? null,
  }));
}

export async function listAdminZones(client: DropSupabase): Promise<AdminZoneRow[]> {
  const { data, error } = await client
    .from('service_zones')
    .select('id, name, type, active')
    .order('name');
  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as AdminZoneRow[];
}

export async function listAdminFareRules(client: DropSupabase): Promise<AdminFareRuleRow[]> {
  const { data, error } = await client
    .from('fare_rules')
    .select(
      'id, zone_id, base_kobo, per_km_kobo, min_kobo, range_low_pct, range_high_pct, effective_from',
    )
    .order('effective_from', { ascending: false });
  if (error) {
    throw new Error(error.message);
  }
  return ((data ?? []) as RawFare[]).map((row) => ({
    id: row.id,
    zoneId: row.zone_id,
    baseKobo: row.base_kobo,
    perKmKobo: row.per_km_kobo,
    minKobo: row.min_kobo,
    rangeLowPct: Number(row.range_low_pct),
    rangeHighPct: Number(row.range_high_pct),
    effectiveFrom: row.effective_from,
  }));
}

export async function listAdminAuditLog(client: DropSupabase): Promise<AdminAuditRow[]> {
  const { data, error } = await client
    .from('audit_log')
    .select('id, entity, entity_id, actor_id, event, payload, at')
    .order('at', { ascending: false })
    .limit(80);
  if (error) {
    throw new Error(error.message);
  }
  const rows = (data ?? []) as RawAudit[];
  const names = await namesById(
    client,
    rows.map((row) => row.actor_id).filter((id): id is string => Boolean(id)),
  );
  return rows.map((row) => ({
    id: row.id,
    entity: row.entity,
    entityId: row.entity_id,
    event: row.event,
    at: row.at,
    actorName: row.actor_id ? (names.get(row.actor_id) ?? 'Admin') : 'System',
    reason: typeof row.payload?.reason === 'string' ? row.payload.reason : null,
  }));
}

export async function adminUnlockTripPin(
  client: DropSupabase,
  tripId: string,
  reason: string,
): Promise<void> {
  const { error } = await client.rpc('admin_unlock_trip_pin', {
    p_trip_id: tripId,
    p_reason: reason,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function adminSetProfileStatus(
  client: DropSupabase,
  profileId: string,
  status: 'active' | 'suspended',
  reason: string,
): Promise<void> {
  const { error } = await client.rpc('admin_set_profile_status', {
    p_profile_id: profileId,
    p_status: status,
    p_reason: reason,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function adminUpdateReportStatus(
  client: DropSupabase,
  reportId: string,
  status: ReportStatus,
  reason: string,
): Promise<void> {
  const { error } = await client.rpc('admin_update_report_status', {
    p_report_id: reportId,
    p_status: status,
    p_reason: reason,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function adminSetZoneActive(
  client: DropSupabase,
  zoneId: string,
  active: boolean,
  reason: string,
): Promise<void> {
  const { error } = await client.rpc('admin_set_zone_active', {
    p_zone_id: zoneId,
    p_active: active,
    p_reason: reason,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function adminAddFareRule(
  client: DropSupabase,
  input: {
    zoneId: string;
    baseKobo: number;
    perKmKobo: number;
    minKobo: number;
    rangeLowPct: number;
    rangeHighPct: number;
    reason: string;
  },
): Promise<void> {
  const { error } = await client.rpc('admin_add_fare_rule', {
    p_zone_id: input.zoneId,
    p_base_kobo: input.baseKobo,
    p_per_km_kobo: input.perKmKobo,
    p_min_kobo: input.minKobo,
    p_range_low_pct: input.rangeLowPct,
    p_range_high_pct: input.rangeHighPct,
    p_reason: input.reason,
  });
  if (error) {
    throw new Error(error.message);
  }
}

type RawTrip = {
  id: string;
  request_id: string;
  passenger_id: string;
  rider_id: string;
  status: string;
  agreed_fare_kobo: number;
  pin_attempts: number;
  pin_locked_at: string | null;
  assigned_at: string;
  completed_at: string | null;
  cancelled_at: string | null;
};
type RawReport = {
  id: string;
  trip_id: string;
  reporter_id: string;
  category: string;
  details: string | null;
  status: string;
  created_at: string;
};
type RawUser = {
  id: string;
  full_name: string;
  phone: string | null;
  role: string;
  status: string;
};
type RawFare = {
  id: string;
  zone_id: string;
  base_kobo: number;
  per_km_kobo: number;
  min_kobo: number;
  range_low_pct: number | string;
  range_high_pct: number | string;
  effective_from: string;
};
type RawAudit = {
  id: string;
  entity: string;
  entity_id: string;
  actor_id: string | null;
  event: string;
  payload: { reason?: string } | null;
  at: string;
};
