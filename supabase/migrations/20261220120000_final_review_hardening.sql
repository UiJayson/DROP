-- Final review hardening. Additive only.
-- 1. KYC storage requires a JPEG/PNG/WebP MIME type. Empty metadata is rejected.
-- 2. Suspended accounts cannot submit rider onboarding.
-- 3. Parties on an open trip can still view, move, start, finish, or cancel that trip
--    after suspension so a passenger is not stranded. New matching stays blocked.

set search_path = public, extensions;

do $storage$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    return;
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'storage' and table_name = 'objects' and column_name = 'metadata'
  ) then
    alter table storage.objects add column metadata jsonb;
  end if;
end
$storage$;

create or replace function public._rider_document_object_allowed(p_name text, p_metadata jsonb)
returns boolean
language plpgsql
stable
set search_path = public
as $$
declare
  v_mime text;
begin
  if p_name is null or p_name !~ (
    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(selfie|licence|keke)\.(jpg|jpeg|png|webp)$'
  ) then
    return false;
  end if;

  if split_part(p_name, '/', 1) is distinct from auth.uid()::text
    and not public.is_admin() then
    return false;
  end if;

  v_mime := lower(coalesce(p_metadata ->> 'mimetype', p_metadata ->> 'contentType', ''));
  return v_mime in ('image/jpeg', 'image/png', 'image/webp');
end;
$$;

revoke all on function public._rider_document_object_allowed(text, jsonb)
  from public, anon, authenticated;

do $policies$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) then
    return;
  end if;

  execute 'drop policy if exists rider_documents_insert_own on storage.objects';
  execute $sql$
    create policy rider_documents_insert_own
      on storage.objects
      for insert
      to authenticated
      with check (
        bucket_id = 'rider-documents'
        and split_part(name, '/', 1) = (select auth.uid())::text
        and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(selfie|licence|keke)\.(jpg|jpeg|png|webp)$'
        and lower(coalesce(metadata ->> 'mimetype', metadata ->> 'contentType', ''))
          in ('image/jpeg', 'image/png', 'image/webp')
      )
  $sql$;

  execute 'drop policy if exists rider_documents_update_own on storage.objects';
  execute $sql$
    create policy rider_documents_update_own
      on storage.objects
      for update
      to authenticated
      using (
        bucket_id = 'rider-documents'
        and split_part(name, '/', 1) = (select auth.uid())::text
      )
      with check (
        bucket_id = 'rider-documents'
        and split_part(name, '/', 1) = (select auth.uid())::text
        and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(selfie|licence|keke)\.(jpg|jpeg|png|webp)$'
        and lower(coalesce(metadata ->> 'mimetype', metadata ->> 'contentType', ''))
          in ('image/jpeg', 'image/png', 'image/webp')
      )
  $sql$;
end
$policies$;

create or replace function public._require_trip_actor()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_id uuid := auth.uid();
  v_status public.profile_status;
begin
  if v_id is null then
    raise exception 'Sign in first.'
      using errcode = 'insufficient_privilege';
  end if;

  select status into v_status from public.profiles where id = v_id;
  if v_status is null then
    raise exception 'Finish sign-up first.'
      using errcode = 'check_violation';
  end if;
  if v_status = 'active' then
    return v_id;
  end if;

  if exists (
    select 1
    from public.trips
    where (passenger_id = v_id or rider_id = v_id)
      and status in ('assigned', 'arrived', 'in_progress')
  ) then
    return v_id;
  end if;

  raise exception 'This account is paused.'
    using errcode = 'insufficient_privilege';
end;
$fn$;

revoke all on function public._require_trip_actor() from public, anon, authenticated;

create or replace function public.submit_rider_onboarding(
  p_full_name text,
  p_licence_number text,
  p_plate_number text,
  p_selfie_path text,
  p_licence_photo_path text,
  p_keke_photo_path text,
  p_nin text
)
returns public.verification_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_name text := nullif(btrim(p_full_name), '');
  v_licence text := upper(regexp_replace(coalesce(p_licence_number, ''), '[\s-]+', '', 'g'));
  v_plate text := upper(regexp_replace(coalesce(p_plate_number, ''), '\s+', '', 'g'));
  v_last4 text;
  v_hash text;
  v_status public.verification_status;
  v_existing_hash text;
  v_existing_kyc public.nin_verification_status;
begin
  v_id := public._require_active_profile();

  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'Enter the name passengers should use.'
      using errcode = 'check_violation';
  end if;

  if v_licence !~ '^[A-Z0-9]{6,20}$' then
    raise exception 'Enter the licence number from the card.'
      using errcode = 'check_violation';
  end if;

  if v_plate !~ '^[A-Z0-9-]{4,12}$' then
    raise exception 'Enter the plate on the Keke.'
      using errcode = 'check_violation';
  end if;

  if not public._m2_own_photo(p_selfie_path, 'selfie')
    or not public._m2_own_photo(p_licence_photo_path, 'licence')
    or not public._m2_own_photo(p_keke_photo_path, 'keke') then
    raise exception 'Upload the face, licence, and Keke photos first.'
      using errcode = 'check_violation';
  end if;

  if p_nin is null or p_nin !~ '^[0-9]{11}$' then
    raise exception 'Enter the 11-digit NIN.'
      using errcode = 'check_violation';
  end if;

  if exists (
    select 1
    from public.riders
    where profile_id = v_id
      and verification_status = 'approved'
  ) then
    raise exception 'You are already approved.'
      using errcode = 'check_violation';
  end if;

  v_last4 := right(p_nin, 4);
  v_hash := public._nin_hash(p_nin);

  select nin_hash, nin_verification_status
    into v_existing_hash, v_existing_kyc
  from public.riders
  where profile_id = v_id;

  update public.profiles
  set full_name = v_name,
      photo_url = p_selfie_path
  where id = v_id;

  insert into public.riders (
    profile_id,
    verification_status,
    licence_number,
    licence_photo_path,
    selfie_path,
    nin_last4,
    nin_reference,
    nin_hash,
    nin_verified_at,
    nin_verification_status,
    nin_verification_provider,
    nin_verification_checked_at,
    nin_verification_failure_code,
    nin_manual_review_reason,
    is_online,
    rejection_reason,
    approved_by,
    approved_at
  )
  values (
    v_id,
    'pending',
    v_licence,
    p_licence_photo_path,
    p_selfie_path,
    v_last4,
    null,
    v_hash,
    null,
    'pending',
    null,
    null,
    null,
    null,
    false,
    null,
    null,
    null
  )
  on conflict (profile_id) do update
  set verification_status = 'pending',
      licence_number = excluded.licence_number,
      licence_photo_path = excluded.licence_photo_path,
      selfie_path = excluded.selfie_path,
      nin_last4 = excluded.nin_last4,
      nin_reference = case
        when public.riders.nin_hash is not distinct from excluded.nin_hash
          and public.riders.nin_verification_status in ('verified', 'manual_review')
        then public.riders.nin_reference
        else null
      end,
      nin_hash = excluded.nin_hash,
      nin_verified_at = case
        when public.riders.nin_hash is not distinct from excluded.nin_hash
          and public.riders.nin_verification_status = 'verified'
        then public.riders.nin_verified_at
        else null
      end,
      nin_verification_status = case
        when public.riders.nin_hash is not distinct from excluded.nin_hash
          and public.riders.nin_verification_status in ('verified', 'manual_review', 'pending')
        then public.riders.nin_verification_status
        else 'pending'
      end,
      nin_verification_provider = case
        when public.riders.nin_hash is not distinct from excluded.nin_hash
          and public.riders.nin_verification_status in ('verified', 'manual_review')
        then public.riders.nin_verification_provider
        else null
      end,
      nin_verification_checked_at = case
        when public.riders.nin_hash is not distinct from excluded.nin_hash
          and public.riders.nin_verification_status in ('verified', 'manual_review')
        then public.riders.nin_verification_checked_at
        else null
      end,
      nin_verification_failure_code = null,
      nin_manual_review_reason = case
        when public.riders.nin_hash is not distinct from excluded.nin_hash
          and public.riders.nin_verification_status = 'manual_review'
        then public.riders.nin_manual_review_reason
        else null
      end,
      is_online = false,
      rejection_reason = null,
      approved_by = null,
      approved_at = null
  where public.riders.verification_status is distinct from 'approved'
  returning verification_status into v_status;

  if v_status is null then
    raise exception 'You are already approved.'
      using errcode = 'check_violation';
  end if;

  update public.kekes
  set plate_number = v_plate,
      colour = 'Yellow',
      photo_path = p_keke_photo_path,
      active = true
  where rider_id = v_id
    and active;

  if not found then
    insert into public.kekes (rider_id, plate_number, colour, photo_path, active)
    values (v_id, v_plate, 'Yellow', p_keke_photo_path, true);
  end if;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'rider',
    v_id,
    v_id,
    'kyc_submitted',
    jsonb_build_object(
      'nin_last4', v_last4,
      'nin_verification_status', 'pending',
      'idempotent', v_existing_hash is not distinct from v_hash
        and v_existing_kyc in ('verified', 'manual_review', 'pending')
    )
  );

  return v_status;
exception
  when unique_violation then
    if sqlerrm ilike '%nin_hash%' then
      raise exception 'This NIN is already registered.'
        using errcode = 'unique_violation';
    end if;
    raise exception 'This plate is already registered.'
      using errcode = 'unique_violation';
end;
$$;


create or replace function public._load_trip(p_trip_id uuid)
returns public.trips
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_trip public.trips;
begin
  if p_trip_id is null then
    raise exception 'This trip was not found.'
      using errcode = 'check_violation';
  end if;

  select * into v_trip
  from public.trips
  where id = p_trip_id
  for update;

  if v_trip.id is null then
    raise exception 'This trip was not found.'
      using errcode = 'check_violation';
  end if;
  if v_trip.passenger_id <> v_actor and v_trip.rider_id <> v_actor then
    raise exception 'This trip is not yours.'
      using errcode = 'insufficient_privilege';
  end if;

  return v_trip;
end;
$fn$;


create or replace function public.trip_view(p_trip_id uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_id uuid := p_trip_id;
begin
  if v_id is null then
    select id into v_id
    from public.trips
    where (passenger_id = v_actor or rider_id = v_actor)
      and status in ('assigned', 'arrived', 'in_progress')
    order by assigned_at desc
    limit 1;
    if v_id is null then
      return 'null'::jsonb;
    end if;
  end if;

  return public._trip_payload(v_id, v_actor);
end;
$fn$;


create or replace function public.mark_arrived(p_trip_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_trip public.trips;
begin
  v_trip := public._load_trip(p_trip_id);
  if v_trip.rider_id <> v_actor then
    raise exception 'Only the rider can mark arrival.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_trip.status = 'arrived' then
    return public._trip_payload(v_trip.id, v_actor);
  end if;
  if v_trip.status <> 'assigned' then
    raise exception 'You can mark arrival only on the way to pickup.'
      using errcode = 'check_violation';
  end if;

  update public.trips
  set status = 'arrived',
      arrived_at = coalesce(arrived_at, now())
  where id = v_trip.id;

  perform public._log_event('trip', v_trip.id, v_actor, 'arrive', '{}'::jsonb);
  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values ('trip', v_trip.id, v_actor, 'arrive', jsonb_build_object('agreedFareKobo', v_trip.agreed_fare_kobo));

  return public._trip_payload(v_trip.id, v_actor);
end;
$fn$;


create or replace function public.start_trip(p_trip_id uuid, p_pin text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_trip public.trips;
  v_attempts integer;
  v_locked boolean := false;
  v_message text;
begin
  v_trip := public._load_trip(p_trip_id);
  if v_trip.rider_id <> v_actor then
    raise exception 'Only the rider can start the trip.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_trip.status = 'in_progress' then
    return jsonb_build_object(
      'ok', true,
      'message', 'Trip started.',
      'pinAttempts', v_trip.pin_attempts,
      'pinLocked', false,
      'trip', public._trip_payload(v_trip.id, v_actor)
    );
  end if;
  if v_trip.status <> 'arrived' then
    raise exception 'Tap Arrived before asking for the PIN.'
      using errcode = 'check_violation';
  end if;

  perform public._rate_limit(v_actor, 'start_trip', 8);

  if v_trip.pin_locked_at is not null or v_trip.pin_attempts >= 3 then
    return jsonb_build_object(
      'ok', false,
      'message', 'Too many tries. Contact DROP support.',
      'pinAttempts', v_trip.pin_attempts,
      'pinLocked', true,
      'trip', public._trip_payload(v_trip.id, v_actor)
    );
  end if;

  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    perform public._log_event('trip', v_trip.id, v_actor, 'start_trip', jsonb_build_object('ok', false));
    return jsonb_build_object(
      'ok', false,
      'message', 'Enter the 4-digit PIN.',
      'pinAttempts', v_trip.pin_attempts,
      'pinLocked', false,
      'trip', public._trip_payload(v_trip.id, v_actor)
    );
  end if;

  if extensions.crypt(p_pin, v_trip.pin_hash) = v_trip.pin_hash then
    update public.trips
    set status = 'in_progress',
        started_at = coalesce(started_at, now())
    where id = v_trip.id;
    delete from public.trip_boarding_pins where trip_id = v_trip.id;
    perform public._log_event('trip', v_trip.id, v_actor, 'start_trip', jsonb_build_object('ok', true));
    insert into public.audit_log (entity, entity_id, actor_id, event, payload)
    values (
      'trip',
      v_trip.id,
      v_actor,
      'start_trip',
      jsonb_build_object('agreedFareKobo', v_trip.agreed_fare_kobo)
    );
    return jsonb_build_object(
      'ok', true,
      'message', 'Trip started.',
      'pinAttempts', v_trip.pin_attempts,
      'pinLocked', false,
      'trip', public._trip_payload(v_trip.id, v_actor)
    );
  end if;

  v_attempts := v_trip.pin_attempts + 1;
  if v_attempts >= 3 then
    v_locked := true;
    v_message := 'Too many tries. Contact DROP support.';
  else
    v_message := 'Wrong PIN. ' || (3 - v_attempts)::text || case when (3 - v_attempts) = 1 then ' try' else ' tries' end || ' left.';
  end if;

  update public.trips
  set pin_attempts = v_attempts,
      pin_locked_at = case when v_locked then now() else pin_locked_at end
  where id = v_trip.id;

  perform public._log_event(
    'trip',
    v_trip.id,
    v_actor,
    'start_trip',
    jsonb_build_object('ok', false, 'attempts', v_attempts, 'locked', v_locked)
  );
  if v_locked then
    insert into public.audit_log (entity, entity_id, actor_id, event, payload)
    values (
      'trip',
      v_trip.id,
      v_actor,
      'pin_locked',
      jsonb_build_object('attempts', v_attempts, 'agreedFareKobo', v_trip.agreed_fare_kobo)
    );
  end if;

  return jsonb_build_object(
    'ok', false,
    'message', v_message,
    'pinAttempts', v_attempts,
    'pinLocked', v_locked,
    'trip', public._trip_payload(v_trip.id, v_actor)
  );
end;
$fn$;


create or replace function public.complete_trip(p_trip_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_trip public.trips;
  v_amount integer;
  v_method public.payment_method;
begin
  v_trip := public._load_trip(p_trip_id);
  if v_trip.rider_id <> v_actor then
    raise exception 'Only the rider can finish the trip.'
      using errcode = 'insufficient_privilege';
  end if;

  select amount_kobo, method
  into v_amount, v_method
  from public.payments
  where trip_id = v_trip.id
  for update;

  if v_amount is null then
    raise exception 'This trip has no cash record.'
      using errcode = 'check_violation';
  end if;
  if v_method is distinct from 'cash' or v_amount is distinct from v_trip.agreed_fare_kobo then
    raise exception 'The cash amount must match the locked fare.'
      using errcode = 'check_violation';
  end if;
  if v_trip.status = 'completed' then
    return public._trip_payload(v_trip.id, v_actor);
  end if;
  if v_trip.status <> 'in_progress' then
    raise exception 'End the trip only after it has started.'
      using errcode = 'check_violation';
  end if;

  update public.trips
  set status = 'completed',
      completed_at = coalesce(completed_at, now())
  where id = v_trip.id;

  update public.payments
  set status = 'confirmed',
      confirmed_by_rider_at = coalesce(confirmed_by_rider_at, now())
  where trip_id = v_trip.id;

  perform public._log_event(
    'trip',
    v_trip.id,
    v_actor,
    'complete_trip',
    jsonb_build_object('method', 'cash', 'amountKobo', v_trip.agreed_fare_kobo)
  );
  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'trip',
    v_trip.id,
    v_actor,
    'complete_trip',
    jsonb_build_object('method', 'cash', 'amountKobo', v_trip.agreed_fare_kobo)
  );

  return public._trip_payload(v_trip.id, v_actor);
end;
$fn$;


create or replace function public.cancel_trip(
  p_trip_id uuid,
  p_reason text,
  p_confirm_started boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_trip public.trips;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  v_trip := public._load_trip(p_trip_id);
  if char_length(v_reason) < 1 then
    raise exception 'Say why you are cancelling.'
      using errcode = 'check_violation';
  end if;
  if char_length(v_reason) > 280 then
    raise exception 'Keep the reason under 280 characters.'
      using errcode = 'check_violation';
  end if;
  if v_trip.status = 'cancelled' then
    raise exception 'This trip is already cancelled.'
      using errcode = 'check_violation';
  end if;
  if v_trip.status = 'completed' then
    raise exception 'This trip is already finished.'
      using errcode = 'check_violation';
  end if;
  if v_trip.status = 'in_progress' and not coalesce(p_confirm_started, false) then
    raise exception 'This trip has started. Confirm to stop it.'
      using errcode = 'check_violation';
  end if;

  update public.trips
  set status = 'cancelled',
      cancelled_by = v_actor,
      cancel_reason = v_reason,
      cancelled_at = coalesce(cancelled_at, now())
  where id = v_trip.id;

  delete from public.trip_boarding_pins where trip_id = v_trip.id;

  perform public._log_event(
    'trip',
    v_trip.id,
    v_actor,
    'cancel_trip',
    jsonb_build_object(
      'fromStatus', v_trip.status,
      'agreedFareKobo', v_trip.agreed_fare_kobo,
      'reason', v_reason
    )
  );
  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'trip',
    v_trip.id,
    v_actor,
    'cancel_trip',
    jsonb_build_object(
      'fromStatus', v_trip.status,
      'agreedFareKobo', v_trip.agreed_fare_kobo,
      'reason', v_reason
    )
  );

  return public._trip_payload(v_trip.id, v_actor);
end;
$fn$;


create or replace function public.update_trip_location(
  p_trip_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_heading double precision,
  p_speed double precision,
  p_accuracy double precision,
  p_source text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $fn$
declare
  v_actor uuid := public._require_trip_actor();
  v_trip public.trips;
  v_point geography;
  v_old public.trip_locations;
  v_moved double precision;
  v_lat double precision;
  v_lng double precision;
begin
  v_trip := public._load_trip(p_trip_id);
  if v_trip.rider_id <> v_actor then
    raise exception 'This trip is not yours.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_trip.status not in ('assigned', 'arrived', 'in_progress') then
    raise exception 'This trip is no longer live.'
      using errcode = 'check_violation';
  end if;
  if p_source is distinct from 'device' and p_source is distinct from 'simulated' then
    raise exception 'Say whether this location is from the phone or a test.'
      using errcode = 'check_violation';
  end if;
  if p_heading is not null and (p_heading < 0 or p_heading >= 360) then
    raise exception 'Enter a real map location.'
      using errcode = 'check_violation';
  end if;
  if p_speed is not null and (p_speed < 0 or p_speed > 70) then
    raise exception 'Enter a real map location.'
      using errcode = 'check_violation';
  end if;
  if p_accuracy is not null and (p_accuracy < 0 or p_accuracy > 10000) then
    raise exception 'Enter a real map location.'
      using errcode = 'check_violation';
  end if;

  v_point := public._geo_point(p_lat, p_lng);
  v_lat := extensions.st_y(v_point::extensions.geometry);
  v_lng := extensions.st_x(v_point::extensions.geometry);

  select * into v_old
  from public.trip_locations
  where trip_id = v_trip.id
  for update;

  if p_source = 'device' and v_old.trip_id is not null and v_old.recorded_at > now() - interval '5 seconds' then
    v_moved := extensions.st_distance(public._geo_point(v_old.latitude, v_old.longitude), v_point);
    if v_moved < 20 then
      return jsonb_build_object('ok', true, 'stored', false, 'source', 'device');
    end if;
  end if;

  insert into public.trip_locations (
    trip_id,
    rider_id,
    latitude,
    longitude,
    heading_deg,
    speed_mps,
    accuracy_m,
    source,
    recorded_at
  )
  values (
    v_trip.id,
    v_actor,
    v_lat,
    v_lng,
    p_heading,
    p_speed,
    p_accuracy,
    p_source,
    now()
  )
  on conflict (trip_id) do update
  set latitude = excluded.latitude,
      longitude = excluded.longitude,
      heading_deg = excluded.heading_deg,
      speed_mps = excluded.speed_mps,
      accuracy_m = excluded.accuracy_m,
      source = excluded.source,
      recorded_at = excluded.recorded_at;

  if p_source = 'device' then
    update public.riders
    set last_location = v_point,
        last_seen_at = now(),
        heading_deg = p_heading,
        speed_mps = p_speed,
        accuracy_m = p_accuracy
    where profile_id = v_actor;
  end if;

  return jsonb_build_object('ok', true, 'stored', true, 'source', p_source);
end;
$fn$;


revoke all on function public.submit_rider_onboarding(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.submit_rider_onboarding(text, text, text, text, text, text, text)
  to authenticated, service_role;

comment on function public._require_trip_actor() is
  'Active accounts always pass. Suspended accounts pass only while they are a party on an open trip.';
comment on function public._rider_document_object_allowed(text, jsonb) is
  'KYC objects must use an allowed path and an explicit JPEG, PNG, or WebP MIME type.';
