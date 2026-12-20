-- P0-1: remove the mock NIN verifier from onboarding and add explicit KYC state.
-- The full NIN is still never stored. A provider reference is written only after
-- a real check or a documented admin manual-review exception.

set search_path = public, extensions;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'nin_verification_status'
  ) then
    create type public.nin_verification_status as enum (
      'not_started',
      'pending',
      'verified',
      'failed',
      'manual_review'
    );
  end if;
end
$$;

alter table public.riders
  add column if not exists nin_verification_status public.nin_verification_status
    not null default 'not_started',
  add column if not exists nin_verification_provider text,
  add column if not exists nin_verification_checked_at timestamptz,
  add column if not exists nin_verification_failure_code text,
  add column if not exists nin_manual_review_reason text;

alter table public.riders
  drop constraint if exists riders_nin_verification_provider_chk,
  drop constraint if exists riders_nin_verification_failure_chk,
  drop constraint if exists riders_nin_manual_review_chk;

alter table public.riders
  add constraint riders_nin_verification_provider_chk check (
    nin_verification_provider is null
    or char_length(nin_verification_provider) between 2 and 40
  ),
  add constraint riders_nin_verification_failure_chk check (
    nin_verification_failure_code is null
    or char_length(nin_verification_failure_code) between 2 and 40
  ),
  add constraint riders_nin_manual_review_chk check (
    nin_manual_review_reason is null
    or char_length(nin_manual_review_reason) between 3 and 280
  );

comment on column public.riders.nin_verification_status is
  'NIN KYC state. verified requires a real provider result. manual_review is a documented admin exception. mock results never count as verified.';
comment on column public.riders.nin_reference is
  'Reference returned by the NIN provider, or a manual-review marker. mock_* is a legacy stand-in and is not a genuine verification.';
comment on column public.riders.nin_verified_at is
  'Set only when nin_verification_status is verified by a real provider.';

-- Legacy mock references are not genuine verification. Keep local sample riders
-- reviewable through a labelled manual-review exception, not as verified.
update public.riders
set nin_verification_status = 'manual_review',
    nin_verification_provider = 'legacy_mock',
    nin_manual_review_reason = 'Legacy mock NIN check. Re-verify before production onboarding.',
    nin_verified_at = null
where nin_reference like 'mock_%'
  and nin_verification_status = 'not_started';

create table if not exists public.nin_verification_attempts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists nin_verification_attempts_profile_idx
  on public.nin_verification_attempts (profile_id, created_at desc);

comment on table public.nin_verification_attempts is
  'Rate-limit log for NIN checks. Rows never store the NIN.';

alter table public.nin_verification_attempts enable row level security;
alter table public.nin_verification_attempts force row level security;

drop policy if exists nin_verification_attempts_select_own_or_admin
  on public.nin_verification_attempts;
create policy nin_verification_attempts_select_own_or_admin
  on public.nin_verification_attempts
  for select
  to authenticated
  using (profile_id = auth.uid() or public.is_admin());

revoke all on public.nin_verification_attempts from public, anon, authenticated;
grant select on public.nin_verification_attempts to authenticated, service_role;
grant all on public.nin_verification_attempts to service_role;

grant select (
  nin_verification_status,
  nin_verification_provider,
  nin_verification_checked_at,
  nin_verification_failure_code,
  nin_manual_review_reason
) on public.riders to authenticated;

create or replace function public.mock_verify_nin(p_nin text)
returns table (reference text, last4 text, nin_hash text)
language plpgsql
stable
set search_path = public
as $$
begin
  raise exception 'Mock NIN verification is disabled. Use the server-side NIN provider.'
    using errcode = 'check_violation';
end;
$$;

create or replace function public._nin_hash(p_nin text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select encode(extensions.digest(convert_to(p_nin, 'UTF8'), 'sha256'), 'hex');
$$;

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
  v_id uuid := auth.uid();
  v_name text := nullif(btrim(p_full_name), '');
  v_licence text := upper(regexp_replace(coalesce(p_licence_number, ''), '[\s-]+', '', 'g'));
  v_plate text := upper(regexp_replace(coalesce(p_plate_number, ''), '\s+', '', 'g'));
  v_last4 text;
  v_hash text;
  v_status public.verification_status;
  v_existing_hash text;
  v_existing_kyc public.nin_verification_status;
begin
  if v_id is null then
    raise exception 'Sign in first.'
      using errcode = 'insufficient_privilege';
  end if;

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

create or replace function public.record_nin_verification(
  p_profile_id uuid,
  p_nin_hash text,
  p_status public.nin_verification_status,
  p_provider text,
  p_reference text,
  p_failure_code text
)
returns public.nin_verification_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.riders%rowtype;
  v_provider text := nullif(btrim(coalesce(p_provider, '')), '');
  v_reference text := nullif(btrim(coalesce(p_reference, '')), '');
  v_failure text := nullif(btrim(coalesce(p_failure_code, '')), '');
begin
  -- SECURITY DEFINER runs as the owner, so check the JWT role rather than current_user.
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    raise exception 'Only the server can record a NIN verification result.'
      using errcode = 'insufficient_privilege';
  end if;

  if p_nin_hash is null or p_nin_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'A NIN hash is required.'
      using errcode = 'check_violation';
  end if;

  if p_status not in ('pending', 'verified', 'failed', 'manual_review') then
    raise exception 'Choose a valid NIN verification state.'
      using errcode = 'check_violation';
  end if;

  if v_provider is null or v_provider = 'mock' or v_reference like 'mock_%' then
    raise exception 'A real NIN provider result is required.'
      using errcode = 'check_violation';
  end if;

  select * into v_row from public.riders where profile_id = p_profile_id;
  if not found then
    raise exception 'Rider not found.'
      using errcode = 'no_data_found';
  end if;

  if v_row.nin_hash is distinct from p_nin_hash then
    raise exception 'This NIN does not match the submitted application.'
      using errcode = 'check_violation';
  end if;

  if v_row.nin_verification_status = 'verified'
    and v_row.nin_hash = p_nin_hash then
    return v_row.nin_verification_status;
  end if;

  if p_status = 'verified' and (v_reference is null or char_length(v_reference) < 4) then
    raise exception 'A provider reference is required for a verified NIN.'
      using errcode = 'check_violation';
  end if;

  update public.riders
  set nin_verification_status = p_status,
      nin_verification_provider = v_provider,
      nin_reference = case when p_status = 'verified' then v_reference else nin_reference end,
      nin_verified_at = case when p_status = 'verified' then now() else null end,
      nin_verification_checked_at = now(),
      nin_verification_failure_code = case when p_status = 'failed' then v_failure else null end,
      nin_manual_review_reason = case
        when p_status = 'manual_review' then coalesce(v_failure, nin_manual_review_reason)
        else null
      end
  where profile_id = p_profile_id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'rider',
    p_profile_id,
    p_profile_id,
    'nin_verification_recorded',
    jsonb_build_object(
      'status', p_status,
      'provider', v_provider,
      'nin_last4', v_row.nin_last4
    )
  );

  return p_status;
end;
$$;

create or replace function public.note_nin_verification_attempt(p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    raise exception 'Only the server can record a NIN verification attempt.'
      using errcode = 'insufficient_privilege';
  end if;

  select count(*)::integer into v_count
  from public.nin_verification_attempts
  where profile_id = p_profile_id
    and created_at > now() - interval '1 minute';

  if v_count >= 5 then
    raise exception 'Too many NIN checks. Wait a minute and try again.'
      using errcode = 'check_violation';
  end if;

  insert into public.nin_verification_attempts (profile_id)
  values (p_profile_id);
end;
$$;

create or replace function public.admin_mark_nin_manual_review(
  p_profile_id uuid,
  p_reason text
)
returns public.nin_verification_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Only an admin can record a manual NIN review.'
      using errcode = 'insufficient_privilege';
  end if;

  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 280 then
    raise exception 'Add a short reason for the manual review.'
      using errcode = 'check_violation';
  end if;

  if not exists (select 1 from public.riders where profile_id = p_profile_id) then
    raise exception 'Rider not found.'
      using errcode = 'no_data_found';
  end if;

  update public.riders
  set nin_verification_status = 'manual_review',
      nin_verification_provider = 'admin_manual_review',
      nin_manual_review_reason = v_reason,
      nin_verification_checked_at = now(),
      nin_verified_at = null,
      nin_verification_failure_code = null
  where profile_id = p_profile_id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'rider',
    p_profile_id,
    v_actor,
    'nin_manual_review',
    jsonb_build_object('reason', v_reason)
  );

  return 'manual_review';
end;
$$;

create or replace function public.admin_review_rider(
  p_profile_id uuid,
  p_decision text,
  p_reason text
)
returns public.verification_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_status public.verification_status;
  v_kyc public.nin_verification_status;
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Only an admin can review riders.'
      using errcode = 'insufficient_privilege';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Choose approve or reject.'
      using errcode = 'check_violation';
  end if;

  if p_decision = 'rejected' and (v_reason is null or char_length(v_reason) < 3) then
    raise exception 'Add a short reason for the rider.'
      using errcode = 'check_violation';
  end if;

  select nin_verification_status into v_kyc
  from public.riders
  where profile_id = p_profile_id;

  if v_kyc is null then
    raise exception 'Rider not found.'
      using errcode = 'no_data_found';
  end if;

  if p_decision = 'approved' and v_kyc not in ('verified', 'manual_review') then
    raise exception 'Approve only after a real NIN check or a documented manual review.'
      using errcode = 'check_violation';
  end if;

  v_status := p_decision::public.verification_status;

  update public.riders
  set verification_status = v_status,
      rejection_reason = case when v_status = 'rejected' then v_reason else null end,
      approved_by = case when v_status = 'approved' then v_actor else null end,
      approved_at = case when v_status = 'approved' then now() else null end,
      is_online = false
  where profile_id = p_profile_id;

  insert into public.audit_log (entity, entity_id, actor_id, event, payload)
  values (
    'rider',
    p_profile_id,
    v_actor,
    case when v_status = 'approved' then 'rider_approved' else 'rider_rejected' end,
    jsonb_build_object('reason', v_reason, 'nin_verification_status', v_kyc)
  );

  return v_status;
end;
$$;

revoke all on function public.mock_verify_nin(text) from public, anon, authenticated, service_role;
revoke all on function public._nin_hash(text) from public, anon, authenticated;
revoke all on function public.record_nin_verification(uuid, text, public.nin_verification_status, text, text, text)
  from public, anon, authenticated;
revoke all on function public.note_nin_verification_attempt(uuid) from public, anon, authenticated;
revoke all on function public.admin_mark_nin_manual_review(uuid, text) from public, anon;
revoke all on function public.submit_rider_onboarding(text, text, text, text, text, text, text) from public, anon;
revoke all on function public.admin_review_rider(uuid, text, text) from public, anon;

grant execute on function public.record_nin_verification(uuid, text, public.nin_verification_status, text, text, text)
  to service_role;
grant execute on function public.note_nin_verification_attempt(uuid) to service_role;
grant execute on function public.admin_mark_nin_manual_review(uuid, text) to authenticated, service_role;
grant execute on function public.submit_rider_onboarding(text, text, text, text, text, text, text)
  to authenticated, service_role;
grant execute on function public.admin_review_rider(uuid, text, text) to authenticated, service_role;

drop function if exists public.mock_verify_nin(text);
