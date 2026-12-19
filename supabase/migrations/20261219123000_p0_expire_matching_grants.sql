-- P0-4: matching expiry stays a scheduled/server job. Ordinary signed-in clients
-- cannot invoke the SECURITY DEFINER sweeper. Other client RPCs keep their grants.

set search_path = public, extensions;

revoke all on function public.expire_matching() from public, anon, authenticated;
grant execute on function public.expire_matching() to service_role;

-- Re-assert least privilege on internal helpers. Client-facing matching, trip,
-- KYC, and admin RPCs stay executable by authenticated users because the apps
-- call them; each of those functions already checks auth.uid() and ownership.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.protect_profile_privileged_columns() from public, anon, authenticated;
revoke all on function public.enforce_offer_amount() from public, anon, authenticated;
revoke all on function public.lock_agreed_fare() from public, anon, authenticated;
revoke all on function public.riders_block_unapproved_online() from public, anon, authenticated;
revoke all on function public._m2_own_photo(text, text) from public, anon, authenticated;
revoke all on function public._geohash(double precision, double precision, integer) from public, anon, authenticated;
revoke all on function public._geo_point(double precision, double precision) from public, anon, authenticated;
revoke all on function public._zone_problem(geography, text) from public, anon, authenticated;
revoke all on function public._next_radius_m(integer) from public, anon, authenticated;
revoke all on function public._eta_seconds(double precision, integer) from public, anon, authenticated;
revoke all on function public._require_active_profile() from public, anon, authenticated;
revoke all on function public._rate_limit(uuid, text, integer) from public, anon, authenticated;
revoke all on function public._log_event(text, uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public._quote_kobo(integer, uuid) from public, anon, authenticated;
revoke all on function public._service_zone_id(geography) from public, anon, authenticated;
revoke all on function public._road_distance(geography, geography) from public, anon, authenticated;
revoke all on function public._fan_out(uuid, integer) from public, anon, authenticated;
revoke all on function public._lock_open_request(uuid, uuid) from public, anon, authenticated;
revoke all on function public._load_trip(uuid) from public, anon, authenticated;
revoke all on function public._trip_payload(uuid, uuid) from public, anon, authenticated;
revoke all on function public.lock_cash_payment() from public, anon, authenticated;
revoke all on function public._nin_hash(text) from public, anon, authenticated;
revoke all on function public._rider_document_object_allowed(text, jsonb) from public, anon, authenticated;
revoke all on function public.record_nin_verification(uuid, text, public.nin_verification_status, text, text, text)
  from public, anon, authenticated;
revoke all on function public.note_nin_verification_attempt(uuid) from public, anon, authenticated;
revoke all on function public.cleanup_abandoned_rider_documents() from public, anon, authenticated;

-- Every SECURITY DEFINER function in public must pin search_path.
do $$
declare
  rec record;
begin
  for rec in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1
        from unnest(coalesce(p.proconfig, '{}'::text[])) cfg
        where cfg like 'search_path=%'
      )
  loop
    execute format('alter function %s set search_path = public', rec.sig);
  end loop;
end
$$;

comment on function public.expire_matching() is
  'Expires stale ride requests and offers. Callable by the scheduled job and service_role only.';
