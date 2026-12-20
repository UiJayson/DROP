-- P1-2 / P1-3: passenger trip share, reports, ratings, devices, PIN-lockout
-- recovery, and account reads. Additive only. Matching, fare lock, and the
-- boarding-PIN hash check are unchanged.

set search_path = public, extensions;

alter table public.trip_shares
  add column if not exists revoked_at timestamptz,
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

alter table public.trip_shares
  drop constraint if exists trip_shares_token_format_chk;

alter table public.trip_shares
  add constraint trip_shares_token_format_chk check (token ~ '^[0-9a-f]{32,64}$');

create index if not exists trip_shares_trip_id_idx on public.trip_shares (trip_id);
create index if not exists trip_shares_created_by_idx on public.trip_shares (created_by);

alter table public.devices
  add column if not exists notifications_enabled boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.notification_preferences (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  trip_updates boolean not null default true,
  safety_alerts boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;
alter table public.notification_preferences force row level security;

drop policy if exists notification_preferences_manage_own on public.notification_preferences;
create policy notification_preferences_manage_own
  on public.notification_preferences
  for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

revoke all on public.notification_preferences from public, anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
grant all on public.notification_preferences to service_role;

comment on table public.notification_preferences is
  'In-app notification preferences. Saving a preference does not mean push delivery is configured.';
comment on column public.trip_shares.revoked_at is
  'Set when the passenger revokes a share link. Expired or revoked tokens return no trip data.';
comment on column public.devices.notifications_enabled is
  'Passenger preference for this device. A stored token is not proof that push delivery works.';

create or replace function public._trip_payload(p_trip_id uuid, p_actor uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
declare
  v_trip public.trips;
  v_pin text;
  v_passenger text;
  v_rider text;
  v_plate text;
  v_colour text;
  v_note text;
  v_label text;
  v_pickup_lat double precision;
  v_pickup_lng double precision;
  v_drop_lat double precision;
  v_drop_lng double precision;
  v_method text;
  v_amount integer;
  v_pay_status text;
  v_lat double precision;
  v_lng double precision;
  v_recorded timestamptz;
  v_source text;
  v_location jsonb;
  v_rider_phone text;
  v_rated boolean := false;
begin
  select * into v_trip from public.trips where id = p_trip_id;
  if v_trip.id is null then
    raise exception 'This trip was not found.'
      using errcode = 'check_violation';
  end if;
  if v_trip.passenger_id <> p_actor and v_trip.rider_id <> p_actor then
    raise exception 'This trip is not yours.'
      using errcode = 'insufficient_privilege';
  end if;

  if v_trip.passenger_id = p_actor then
    select pin_code into v_pin
    from public.trip_boarding_pins
    where trip_id = v_trip.id;
  end if;

  select
    split_part(passenger.full_name, ' ', 1),
    split_part(rider.full_name, ' ', 1),
    coalesce(k.plate_number, 'Plate pending'),
    coalesce(k.colour, 'Yellow'),
    r.pickup_note,
    r.dropoff_label,
    round(extensions.st_y(r.pickup::extensions.geometry)::numeric, 5)::double precision,
    round(extensions.st_x(r.pickup::extensions.geometry)::numeric, 5)::double precision,
    round(extensions.st_y(r.dropoff::extensions.geometry)::numeric, 5)::double precision,
    round(extensions.st_x(r.dropoff::extensions.geometry)::numeric, 5)::double precision
  into
    v_passenger,
    v_rider,
    v_plate,
    v_colour,
    v_note,
    v_label,
    v_pickup_lat,
    v_pickup_lng,
    v_drop_lat,
    v_drop_lng
  from public.trips t
  join public.profiles passenger on passenger.id = t.passenger_id
  join public.profiles rider on rider.id = t.rider_id
  join public.kekes k on k.id = t.keke_id
  join public.ride_requests r on r.id = t.request_id
  where t.id = v_trip.id;

  if v_trip.passenger_id = p_actor
     and v_trip.status in ('assigned', 'arrived', 'in_progress') then
    select phone into v_rider_phone
    from public.profiles
    where id = v_trip.rider_id;
  end if;

  select exists (
    select 1
    from public.ratings
    where trip_id = v_trip.id
      and from_id = p_actor
  ) into v_rated;

  select method::text, amount_kobo, status::text
  into v_method, v_amount, v_pay_status
  from public.payments
  where trip_id = v_trip.id;

  if v_amount is null then
    raise exception 'This trip has no cash record.'
      using errcode = 'check_violation';
  end if;

  select latitude, longitude, recorded_at, source
  into v_lat, v_lng, v_recorded, v_source
  from public.trip_locations
  where trip_id = v_trip.id;

  if v_source is null then
    v_location := 'null'::jsonb;
  else
    v_location := jsonb_build_object(
      'lat', v_lat,
      'lng', v_lng,
      'recordedAt', v_recorded,
      'source', v_source
    );
  end if;

  return jsonb_build_object(
    'tripId', v_trip.id,
    'status', v_trip.status,
    'agreedFareKobo', v_trip.agreed_fare_kobo,
    'pinAttempts', v_trip.pin_attempts,
    'pinLocked', v_trip.pin_locked_at is not null,
    'pin', to_jsonb(v_pin),
    'role', case when v_trip.passenger_id = p_actor then 'passenger' else 'rider' end,
    'passengerName', coalesce(v_passenger, 'Passenger'),
    'riderName', coalesce(v_rider, 'Rider'),
    'riderPhone', to_jsonb(v_rider_phone),
    'alreadyRated', v_rated,
    'plate', coalesce(v_plate, 'Plate pending'),
    'colour', coalesce(v_colour, 'Yellow'),
    'pickupNote', v_note,
    'dropoffLabel', coalesce(v_label, 'Drop-off'),
    'pickup', jsonb_build_object('lat', v_pickup_lat, 'lng', v_pickup_lng),
    'dropoff', jsonb_build_object('lat', v_drop_lat, 'lng', v_drop_lng),
    'paymentMethod', coalesce(v_method, 'cash'),
    'paymentStatus', coalesce(v_pay_status, 'pending'),
    'paymentAmountKobo', v_amount,
    'location', v_location,
    'cancelReason', v_trip.cancel_reason,
    'cancelledAt', v_trip.cancelled_at,
    'arrivedAt', v_trip.arrived_at,
    'startedAt', v_trip.started_at,
    'completedAt', v_trip.completed_at
  );
end;
$fn$;

create or replace function public.create_trip_share(p_trip_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_trip public.trips;
  v_token text;
  v_expires timestamptz;
begin
  perform public._rate_limit(v_actor, 'create_trip_share', 8);
  v_trip := public._load_trip(p_trip_id);
  if v_trip.passenger_id <> v_actor then
    raise exception 'Only the passenger can share this trip.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_trip.status not in ('assigned', 'arrived', 'in_progress', 'completed') then
    raise exception 'This trip cannot be shared.'
      using errcode = 'check_violation';
  end if;

  select token, expires_at
  into v_token, v_expires
  from public.trip_shares
  where trip_id = v_trip.id
    and revoked_at is null
    and expires_at > now()
  order by created_at desc
  limit 1;

  if v_token is null then
    v_token := encode(extensions.gen_random_bytes(24), 'hex');
    v_expires := now() + interval '6 hours';
    insert into public.trip_shares (token, trip_id, expires_at, created_by)
    values (v_token, v_trip.id, v_expires, v_actor);
    perform public._log_event(
      'trip',
      v_trip.id,
      v_actor,
      'create_trip_share',
      jsonb_build_object('expiresAt', v_expires)
    );
  end if;

  return jsonb_build_object(
    'token', v_token,
    'expiresAt', v_expires,
    'tripId', v_trip.id
  );
end;
$fn$;

create or replace function public.revoke_trip_share(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_share public.trip_shares;
  v_trip public.trips;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32,64}$' then
    raise exception 'This share link is not available.'
      using errcode = 'check_violation';
  end if;

  select * into v_share from public.trip_shares where token = p_token;
  if v_share.token is null then
    raise exception 'This share link is not available.'
      using errcode = 'check_violation';
  end if;

  select * into v_trip from public.trips where id = v_share.trip_id;
  if v_trip.passenger_id <> v_actor and not public.is_admin() then
    raise exception 'This share link is not yours.'
      using errcode = 'insufficient_privilege';
  end if;

  update public.trip_shares
  set revoked_at = coalesce(revoked_at, now())
  where token = p_token;

  perform public._log_event(
    'trip',
    v_share.trip_id,
    v_actor,
    'revoke_trip_share',
    '{}'::jsonb
  );

  return jsonb_build_object('ok', true, 'revoked', true);
end;
$fn$;

create or replace function public.shared_trip_view(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
declare
  v_share public.trip_shares;
  v_trip public.trips;
  v_rider text;
  v_plate text;
  v_colour text;
  v_label text;
  v_pickup_lat double precision;
  v_pickup_lng double precision;
  v_drop_lat double precision;
  v_drop_lng double precision;
  v_lat double precision;
  v_lng double precision;
  v_recorded timestamptz;
  v_source text;
  v_location jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32,64}$' then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  select * into v_share from public.trip_shares where token = p_token;
  if v_share.token is null
     or v_share.revoked_at is not null
     or v_share.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  select * into v_trip from public.trips where id = v_share.trip_id;
  if v_trip.id is null then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  select
    split_part(rider.full_name, ' ', 1),
    coalesce(k.plate_number, 'Plate pending'),
    coalesce(k.colour, 'Yellow'),
    r.dropoff_label,
    round(extensions.st_y(r.pickup::extensions.geometry)::numeric, 5)::double precision,
    round(extensions.st_x(r.pickup::extensions.geometry)::numeric, 5)::double precision,
    round(extensions.st_y(r.dropoff::extensions.geometry)::numeric, 5)::double precision,
    round(extensions.st_x(r.dropoff::extensions.geometry)::numeric, 5)::double precision
  into
    v_rider,
    v_plate,
    v_colour,
    v_label,
    v_pickup_lat,
    v_pickup_lng,
    v_drop_lat,
    v_drop_lng
  from public.trips t
  join public.profiles rider on rider.id = t.rider_id
  join public.kekes k on k.id = t.keke_id
  join public.ride_requests r on r.id = t.request_id
  where t.id = v_trip.id;

  select latitude, longitude, recorded_at, source
  into v_lat, v_lng, v_recorded, v_source
  from public.trip_locations
  where trip_id = v_trip.id;

  if v_source is null then
    v_location := 'null'::jsonb;
  else
    v_location := jsonb_build_object(
      'lat', v_lat,
      'lng', v_lng,
      'recordedAt', v_recorded
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', v_trip.status,
    'riderName', coalesce(v_rider, 'Rider'),
    'plate', coalesce(v_plate, 'Plate pending'),
    'colour', coalesce(v_colour, 'Yellow'),
    'dropoffLabel', coalesce(v_label, 'Drop-off'),
    'pickup', jsonb_build_object('lat', v_pickup_lat, 'lng', v_pickup_lng),
    'dropoff', jsonb_build_object('lat', v_drop_lat, 'lng', v_drop_lng),
    'location', v_location,
    'expiresAt', v_share.expires_at,
    'arrivedAt', v_trip.arrived_at,
    'startedAt', v_trip.started_at,
    'completedAt', v_trip.completed_at,
    'cancelledAt', v_trip.cancelled_at
  );
end;
$fn$;

create or replace function public.submit_trip_report(
  p_trip_id uuid,
  p_category text,
  p_details text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_trip public.trips;
  v_category text := lower(btrim(coalesce(p_category, '')));
  v_details text := nullif(btrim(coalesce(p_details, '')), '');
  v_id uuid;
begin
  perform public._rate_limit(v_actor, 'submit_trip_report', 6);
  if v_category not in ('safety', 'fare_dispute', 'pin_lockout', 'rider_conduct', 'other') then
    raise exception 'Choose a report category.'
      using errcode = 'check_violation';
  end if;
  if v_details is not null and char_length(v_details) > 2000 then
    raise exception 'Keep the report under 2000 characters.'
      using errcode = 'check_violation';
  end if;

  v_trip := public._load_trip(p_trip_id);
  if v_category = 'pin_lockout' and v_trip.pin_locked_at is null then
    raise exception 'This trip is not PIN-locked.'
      using errcode = 'check_violation';
  end if;

  insert into public.reports (trip_id, reporter_id, category, details)
  values (v_trip.id, v_actor, v_category, v_details)
  returning id into v_id;

  perform public._log_event(
    'trip',
    v_trip.id,
    v_actor,
    'submit_trip_report',
    jsonb_build_object('reportId', v_id, 'category', v_category)
  );

  return jsonb_build_object(
    'id', v_id,
    'tripId', v_trip.id,
    'category', v_category,
    'status', 'open'
  );
end;
$fn$;

create or replace function public.submit_trip_rating(
  p_trip_id uuid,
  p_stars integer,
  p_tags text[] default '{}'
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_trip public.trips;
  v_to uuid;
  v_tags text[] := coalesce(p_tags, '{}');
  v_id uuid;
  v_avg numeric(3, 2);
  v_count integer;
begin
  perform public._rate_limit(v_actor, 'submit_trip_rating', 8);
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Choose a rating from 1 to 5.'
      using errcode = 'check_violation';
  end if;
  if cardinality(v_tags) > 8 then
    raise exception 'Choose fewer rating tags.'
      using errcode = 'check_violation';
  end if;

  v_trip := public._load_trip(p_trip_id);
  if v_trip.status <> 'completed' then
    raise exception 'Rate a trip only after it is completed.'
      using errcode = 'check_violation';
  end if;
  if v_trip.passenger_id <> v_actor then
    raise exception 'Only the passenger can rate this trip from this screen.'
      using errcode = 'insufficient_privilege';
  end if;

  v_to := v_trip.rider_id;

  insert into public.ratings (trip_id, from_id, to_id, stars, tags)
  values (v_trip.id, v_actor, v_to, p_stars, v_tags)
  returning id into v_id;

  select
    round(avg(stars)::numeric, 2),
    count(*)::integer
  into v_avg, v_count
  from public.ratings
  where to_id = v_to;

  update public.profiles
  set rating_avg = coalesce(v_avg, 0),
      rating_count = coalesce(v_count, 0)
  where id = v_to;

  perform public._log_event(
    'trip',
    v_trip.id,
    v_actor,
    'submit_trip_rating',
    jsonb_build_object('stars', p_stars)
  );

  return jsonb_build_object(
    'id', v_id,
    'tripId', v_trip.id,
    'stars', p_stars,
    'tags', to_jsonb(v_tags)
  );
exception
  when unique_violation then
    raise exception 'You already rated this trip.'
      using errcode = 'unique_violation';
end;
$fn$;

create or replace function public.admin_unlock_trip_pin(p_trip_id uuid, p_reason text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_trip public.trips;
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Admin only.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 280 then
    raise exception 'Give a short reason for unlocking the PIN.'
      using errcode = 'check_violation';
  end if;

  select * into v_trip from public.trips where id = p_trip_id for update;
  if v_trip.id is null then
    raise exception 'This trip was not found.'
      using errcode = 'check_violation';
  end if;
  if v_trip.status not in ('assigned', 'arrived') then
    raise exception 'Only an open boarding PIN can be unlocked.'
      using errcode = 'check_violation';
  end if;

  update public.trips
  set pin_attempts = 0,
      pin_locked_at = null
  where id = v_trip.id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'trip',
    v_trip.id,
    v_actor,
    'admin_unlock_trip_pin',
    jsonb_build_object('reason', v_reason)
  );

  return jsonb_build_object('ok', true, 'tripId', v_trip.id, 'pinLocked', false);
end;
$fn$;

create or replace function public.list_my_trips()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
begin
  return coalesce(
    (
      select jsonb_agg(row_to_json(item)::jsonb order by item."assignedAt" desc)
      from (
        select
          t.id as "tripId",
          t.status,
          t.agreed_fare_kobo as "fareKobo",
          r.dropoff_label as "dropoffLabel",
          split_part(rider.full_name, ' ', 1) as "riderName",
          k.plate_number as plate,
          t.assigned_at as "assignedAt",
          t.completed_at as "completedAt",
          t.cancelled_at as "cancelledAt",
          exists (
            select 1 from public.ratings rt
            where rt.trip_id = t.id and rt.from_id = v_actor
          ) as "alreadyRated"
        from public.trips t
        join public.ride_requests r on r.id = t.request_id
        join public.profiles rider on rider.id = t.rider_id
        join public.kekes k on k.id = t.keke_id
        where t.passenger_id = v_actor
        order by t.assigned_at desc
        limit 50
      ) item
    ),
    '[]'::jsonb
  );
end;
$fn$;

create or replace function public.list_my_reports()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
begin
  return coalesce(
    (
      select jsonb_agg(row_to_json(item)::jsonb order by item."createdAt" desc)
      from (
        select
          id,
          trip_id as "tripId",
          category,
          details,
          status,
          created_at as "createdAt"
        from public.reports
        where reporter_id = v_actor
        order by created_at desc
        limit 50
      ) item
    ),
    '[]'::jsonb
  );
end;
$fn$;

create or replace function public.register_device(
  p_push_token text,
  p_platform public.device_platform,
  p_notifications_enabled boolean default true
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_token text := nullif(btrim(coalesce(p_push_token, '')), '');
  v_id uuid;
begin
  if v_token is null or char_length(v_token) < 8 or char_length(v_token) > 4096 then
    raise exception 'A real device push token is required.'
      using errcode = 'check_violation';
  end if;
  if v_token like 'pref:%' or v_token like 'fake:%' or v_token like 'demo:%' then
    raise exception 'A real device push token is required.'
      using errcode = 'check_violation';
  end if;

  insert into public.devices (profile_id, push_token, platform, notifications_enabled, updated_at)
  values (v_actor, v_token, p_platform, coalesce(p_notifications_enabled, true), now())
  on conflict (profile_id, push_token)
  do update set
    platform = excluded.platform,
    notifications_enabled = excluded.notifications_enabled,
    updated_at = now()
  returning id into v_id;

  return jsonb_build_object(
    'id', v_id,
    'platform', p_platform,
    'notificationsEnabled', coalesce(p_notifications_enabled, true)
  );
end;
$fn$;

create or replace function public.save_notification_preferences(
  p_trip_updates boolean,
  p_safety_alerts boolean
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
begin
  insert into public.notification_preferences (
    profile_id, trip_updates, safety_alerts, updated_at
  )
  values (
    v_actor,
    coalesce(p_trip_updates, true),
    coalesce(p_safety_alerts, true),
    now()
  )
  on conflict (profile_id)
  do update set
    trip_updates = excluded.trip_updates,
    safety_alerts = excluded.safety_alerts,
    updated_at = now();

  update public.devices
  set notifications_enabled = coalesce(p_trip_updates, true) or coalesce(p_safety_alerts, true),
      updated_at = now()
  where profile_id = v_actor;

  return jsonb_build_object(
    'tripUpdates', coalesce(p_trip_updates, true),
    'safetyAlerts', coalesce(p_safety_alerts, true),
    'pushDeliveryConfigured', false
  );
end;
$fn$;

create or replace function public.load_notification_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_active_profile();
  v_prefs public.notification_preferences;
  v_devices jsonb;
begin
  select * into v_prefs
  from public.notification_preferences
  where profile_id = v_actor;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', d.id,
    'platform', d.platform,
    'notificationsEnabled', d.notifications_enabled,
    'updatedAt', d.updated_at
  ) order by d.updated_at desc), '[]'::jsonb)
  into v_devices
  from public.devices d
  where d.profile_id = v_actor;

  return jsonb_build_object(
    'tripUpdates', coalesce(v_prefs.trip_updates, true),
    'safetyAlerts', coalesce(v_prefs.safety_alerts, true),
    'devices', v_devices,
    'pushDeliveryConfigured', false
  );
end;
$fn$;

revoke all on function public._trip_payload(uuid, uuid) from public, anon, authenticated;
revoke all on function public.create_trip_share(uuid) from public, anon;
revoke all on function public.revoke_trip_share(text) from public, anon;
revoke all on function public.shared_trip_view(text) from public;
revoke all on function public.submit_trip_report(uuid, text, text) from public, anon;
revoke all on function public.submit_trip_rating(uuid, integer, text[]) from public, anon;
revoke all on function public.admin_unlock_trip_pin(uuid, text) from public, anon;
revoke all on function public.list_my_trips() from public, anon;
revoke all on function public.list_my_reports() from public, anon;
revoke all on function public.register_device(text, public.device_platform, boolean) from public, anon;
revoke all on function public.save_notification_preferences(boolean, boolean) from public, anon;
revoke all on function public.load_notification_state() from public, anon;

grant execute on function public.create_trip_share(uuid) to authenticated, service_role;
grant execute on function public.revoke_trip_share(text) to authenticated, service_role;
grant execute on function public.shared_trip_view(text) to anon, authenticated, service_role;
grant execute on function public.submit_trip_report(uuid, text, text) to authenticated, service_role;
grant execute on function public.submit_trip_rating(uuid, integer, text[]) to authenticated, service_role;
grant execute on function public.admin_unlock_trip_pin(uuid, text) to authenticated, service_role;
grant execute on function public.list_my_trips() to authenticated, service_role;
grant execute on function public.list_my_reports() to authenticated, service_role;
grant execute on function public.register_device(text, public.device_platform, boolean) to authenticated, service_role;
grant execute on function public.save_notification_preferences(boolean, boolean) to authenticated, service_role;
grant execute on function public.load_notification_state() to authenticated, service_role;

comment on function public.shared_trip_view(text) is
  'Public read-only trip tracking for a valid share token. Omits phones, PIN, passenger identity, and fare.';
comment on function public.admin_unlock_trip_pin(uuid, text) is
  'Admin-only PIN lockout recovery. Clients cannot reset pin_attempts or pin_locked_at.';
