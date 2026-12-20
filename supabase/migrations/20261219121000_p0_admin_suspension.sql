-- P0-2: the live profiles row is the only source of admin permission.
-- A stale JWT app_metadata.role claim must never grant admin access after suspension.

set search_path = public, extensions;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

comment on function public.is_admin() is
  'True only when the caller has an active admin profile. JWT app_metadata is ignored.';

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

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

revoke all on function public.admin_set_profile_status(uuid, public.profile_status, text)
  from public, anon;
grant execute on function public.admin_set_profile_status(uuid, public.profile_status, text)
  to authenticated, service_role;
