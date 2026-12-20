-- P1-5 / P1-6: rider earnings from completed cash trips, suspension side
-- effects, and audited admin operations. Additive only. Matching, fare lock,
-- and boarding-PIN hashing are unchanged.

set search_path = public, extensions;

create or replace function public.admin_set_profile_status(
  p_profile_id uuid,
  p_status public.profile_status,
  p_reason text
)
returns public.profile_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_current public.profile_status;
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Only an admin can change account status.'
      using errcode = 'insufficient_privilege';
  end if;

  if p_status is null then
    raise exception 'Choose active or suspended.'
      using errcode = 'check_violation';
  end if;

  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 280 then
    raise exception 'Add a short reason for this status change.'
      using errcode = 'check_violation';
  end if;

  if p_profile_id = v_actor then
    raise exception 'You cannot change your own account status.'
      using errcode = 'check_violation';
  end if;

  select status into v_current from public.profiles where id = p_profile_id;
  if v_current is null then
    raise exception 'Account not found.'
      using errcode = 'no_data_found';
  end if;

  update public.profiles
  set status = p_status
  where id = p_profile_id;

  if p_status = 'suspended' then
    update public.riders
    set is_online = false
    where profile_id = p_profile_id;
  end if;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'profile',
    p_profile_id,
    v_actor,
    case when p_status = 'suspended' then 'profile_suspended' else 'profile_reactivated' end,
    jsonb_build_object('reason', v_reason, 'from', v_current, 'to', p_status)
  );

  return p_status;
end;
$$;

create or replace function public.list_rider_earnings()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_today_start timestamptz;
  v_week_start timestamptz;
  v_trips jsonb;
  v_today_kobo integer := 0;
  v_week_kobo integer := 0;
  v_total_kobo integer := 0;
  v_today_trips integer := 0;
  v_week_trips integer := 0;
  v_total_trips integer := 0;
begin
  if not exists (select 1 from public.riders where profile_id = v_actor) then
    raise exception 'Finish rider signup first.'
      using errcode = 'check_violation';
  end if;

  v_today_start := date_trunc('day', timezone('Africa/Lagos', now())) at time zone 'Africa/Lagos';
  v_week_start := date_trunc('week', timezone('Africa/Lagos', now())) at time zone 'Africa/Lagos';

  select coalesce(
    jsonb_agg(row_to_json(item)::jsonb order by item."completedAt" desc),
    '[]'::jsonb
  )
  into v_trips
  from (
    select
      t.id as "tripId",
      t.agreed_fare_kobo as "fareKobo",
      r.dropoff_label as "dropoffLabel",
      t.completed_at as "completedAt",
      p.status as "paymentStatus",
      (p.status = 'confirmed') as counted
    from public.trips t
    join public.ride_requests r on r.id = t.request_id
    join public.payments p on p.trip_id = t.id
    where t.rider_id = v_actor
      and t.status = 'completed'
  ) item;

  select
    coalesce(sum(t.agreed_fare_kobo) filter (
      where p.status = 'confirmed' and t.completed_at >= v_today_start
    ), 0)::integer,
    coalesce(sum(t.agreed_fare_kobo) filter (
      where p.status = 'confirmed' and t.completed_at >= v_week_start
    ), 0)::integer,
    coalesce(sum(t.agreed_fare_kobo) filter (where p.status = 'confirmed'), 0)::integer,
    coalesce(count(*) filter (
      where p.status = 'confirmed' and t.completed_at >= v_today_start
    ), 0)::integer,
    coalesce(count(*) filter (
      where p.status = 'confirmed' and t.completed_at >= v_week_start
    ), 0)::integer,
    coalesce(count(*) filter (where p.status = 'confirmed'), 0)::integer
  into
    v_today_kobo,
    v_week_kobo,
    v_total_kobo,
    v_today_trips,
    v_week_trips,
    v_total_trips
  from public.trips t
  join public.payments p on p.trip_id = t.id
  where t.rider_id = v_actor
    and t.status = 'completed';

  return jsonb_build_object(
    'todayKobo', v_today_kobo,
    'weekKobo', v_week_kobo,
    'totalKobo', v_total_kobo,
    'todayTrips', v_today_trips,
    'weekTrips', v_week_trips,
    'totalTrips', v_total_trips,
    'trips', v_trips
  );
end;
$fn$;

comment on function public.list_rider_earnings() is
  'Cash earnings for the signed-in rider from completed trips. Cancelled trips are omitted. Disputed cash is listed and not counted.';

create or replace function public.admin_update_report_status(
  p_report_id uuid,
  p_status public.report_status,
  p_reason text
)
returns public.report_status
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_current public.report_status;
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Admin only.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_status is null then
    raise exception 'Choose a report status.'
      using errcode = 'check_violation';
  end if;
  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 280 then
    raise exception 'Add a short reason for this report update.'
      using errcode = 'check_violation';
  end if;

  select status into v_current from public.reports where id = p_report_id for update;
  if v_current is null then
    raise exception 'Report not found.'
      using errcode = 'no_data_found';
  end if;

  update public.reports
  set status = p_status,
      assigned_admin = v_actor
  where id = p_report_id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'report',
    p_report_id,
    v_actor,
    'admin_update_report_status',
    jsonb_build_object('reason', v_reason, 'from', v_current, 'to', p_status)
  );

  return p_status;
end;
$fn$;

create or replace function public.admin_set_zone_active(
  p_zone_id uuid,
  p_active boolean,
  p_reason text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_zone public.service_zones;
  v_other_active integer;
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Admin only.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_active is null then
    raise exception 'Choose whether this zone is active.'
      using errcode = 'check_violation';
  end if;
  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 280 then
    raise exception 'Add a short reason for this zone change.'
      using errcode = 'check_violation';
  end if;

  select * into v_zone from public.service_zones where id = p_zone_id for update;
  if v_zone.id is null then
    raise exception 'Zone not found.'
      using errcode = 'no_data_found';
  end if;

  if v_zone.type = 'service' and v_zone.active and p_active is false then
    select count(*)::integer into v_other_active
    from public.service_zones
    where type = 'service'
      and active
      and id <> p_zone_id;
    if v_other_active = 0 then
      raise exception 'Keep at least one active service zone.'
        using errcode = 'check_violation';
    end if;
  end if;

  update public.service_zones
  set active = p_active
  where id = p_zone_id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'service_zone',
    p_zone_id,
    v_actor,
    case when p_active then 'admin_zone_activated' else 'admin_zone_deactivated' end,
    jsonb_build_object('reason', v_reason, 'from', v_zone.active, 'to', p_active, 'name', v_zone.name)
  );

  return p_active;
end;
$fn$;

create or replace function public.admin_add_fare_rule(
  p_zone_id uuid,
  p_base_kobo integer,
  p_per_km_kobo integer,
  p_min_kobo integer,
  p_range_low_pct numeric,
  p_range_high_pct numeric,
  p_reason text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_id uuid;
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Admin only.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 280 then
    raise exception 'Add a short reason for this fare rule.'
      using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.service_zones where id = p_zone_id) then
    raise exception 'Zone not found.'
      using errcode = 'no_data_found';
  end if;
  if p_base_kobo is null or p_per_km_kobo is null or p_min_kobo is null
     or p_base_kobo < 0 or p_per_km_kobo < 0 or p_min_kobo < 0 then
    raise exception 'Enter fare amounts in kobo.'
      using errcode = 'check_violation';
  end if;
  if p_range_low_pct is null or p_range_high_pct is null
     or p_range_low_pct < 0 or p_range_low_pct > 100
     or p_range_high_pct < 0 or p_range_high_pct > 100 then
    raise exception 'Enter fare range percentages between 0 and 100.'
      using errcode = 'check_violation';
  end if;

  insert into public.fare_rules (
    zone_id, base_kobo, per_km_kobo, min_kobo, range_low_pct, range_high_pct, effective_from
  )
  values (
    p_zone_id, p_base_kobo, p_per_km_kobo, p_min_kobo, p_range_low_pct, p_range_high_pct, now()
  )
  returning id into v_id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'fare_rule',
    v_id,
    v_actor,
    'admin_add_fare_rule',
    jsonb_build_object(
      'reason', v_reason,
      'zoneId', p_zone_id,
      'baseKobo', p_base_kobo,
      'perKmKobo', p_per_km_kobo,
      'minKobo', p_min_kobo
    )
  );

  return v_id;
end;
$fn$;

revoke all on function public.admin_set_profile_status(uuid, public.profile_status, text)
  from public, anon;
grant execute on function public.admin_set_profile_status(uuid, public.profile_status, text)
  to authenticated, service_role;

revoke all on function public.list_rider_earnings() from public, anon;
grant execute on function public.list_rider_earnings() to authenticated, service_role;

revoke all on function public.admin_update_report_status(uuid, public.report_status, text)
  from public, anon;
grant execute on function public.admin_update_report_status(uuid, public.report_status, text)
  to authenticated, service_role;

revoke all on function public.admin_set_zone_active(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_zone_active(uuid, boolean, text)
  to authenticated, service_role;

revoke all on function public.admin_add_fare_rule(uuid, integer, integer, integer, numeric, numeric, text)
  from public, anon;
grant execute on function public.admin_add_fare_rule(uuid, integer, integer, integer, numeric, numeric, text)
  to authenticated, service_role;
