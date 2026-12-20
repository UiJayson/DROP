-- P2-1 / P2-3: clients cannot poison route_cache, RLS initplan wrappers stay
-- equivalent, and the twelve advisor foreign-key indexes exist.

begin;

create extension if not exists pgtap with schema extensions;

set search_path = extensions, public;

select plan(27);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.cache_road_distance(double precision, double precision, double precision, double precision, integer)',
    'execute'
  ),
  'authenticated users cannot execute cache_road_distance'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.cache_trusted_road_distance(double precision, double precision, double precision, double precision, integer, text)',
    'execute'
  ),
  'authenticated users cannot execute cache_trusted_road_distance'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.cache_trusted_road_distance(double precision, double precision, double precision, double precision, integer, text)',
    'execute'
  ),
  'service_role can store a trusted road distance'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select throws_ok(
  $$select public.cache_road_distance(6.614, 3.342, 6.616, 3.351, 2400)$$,
  '42501',
  'permission denied for function cache_road_distance',
  'a signed-in passenger cannot poison the shared route cache'
);

select throws_ok(
  $$select public.cache_trusted_road_distance(6.614, 3.342, 6.616, 3.351, 2400, 'google')$$,
  '42501',
  'permission denied for function cache_trusted_road_distance',
  'a signed-in passenger cannot call the trusted cache writer'
);

select throws_ok(
  $$insert into public.route_cache (origin_geohash, dest_geohash, distance_m, source)
    values ('s0abcd1', 's0abcd2', 9999, 'google')$$,
  '42501',
  'permission denied for table route_cache',
  'a signed-in passenger cannot insert route_cache rows directly'
);

reset role;

create temp table p5_quote (
  before jsonb,
  after jsonb
);
grant all on p5_quote to authenticated;

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

insert into p5_quote (before)
select public.fare_quote(6.614, 3.342, 6.616, 3.351);

select throws_ok(
  $$select public.cache_road_distance(6.614, 3.342, 6.616, 3.351, 9000)$$,
  '42501',
  'permission denied for function cache_road_distance',
  'a forged client distance cannot be written before a fare quote'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

update p5_quote
set after = public.fare_quote(6.614, 3.342, 6.616, 3.351);

reset role;

select is(
  (select after ->> 'distanceM' from p5_quote),
  (select before ->> 'distanceM' from p5_quote),
  'a blocked client write cannot change the quoted metres'
);

select lives_ok(
  $$select public.cache_trusted_road_distance(6.614, 3.342, 6.616, 3.351, 1800, 'osrm')$$,
  'the server can store a provider-calculated road distance'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select is(
  (public.fare_quote(6.614, 3.342, 6.616, 3.351) ->> 'distanceSource'),
  'osrm',
  'fare_quote uses the trusted cached provider distance'
);
select is(
  (public.fare_quote(6.614, 3.342, 6.616, 3.351) ->> 'distanceM'),
  '1800',
  'the trusted cached distance is the quoted metres'
);

reset role;

select ok(
  not exists (
    select 1
    from pg_policies
    where schemaname in ('public', 'storage')
      and (
        (
          coalesce(qual, '') ~ '(auth\.)?uid\(\)'
          and coalesce(qual, '') !~ '\(\s*SELECT (auth\.)?uid\(\)'
        )
        or (
          coalesce(with_check, '') ~ '(auth\.)?uid\(\)'
          and coalesce(with_check, '') !~ '\(\s*SELECT (auth\.)?uid\(\)'
        )
      )
  ),
  'RLS policies wrap auth.uid() in a select initplan'
);

select ok(
  (
    select qual
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_self_or_admin'
  ) ~ 'SELECT (auth\.)?uid\(\)',
  'profiles still allow the owner or an admin to read'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select is(
  (select count(*)::int from public.profiles where id = '11111111-1111-4111-8111-111111111111'),
  1,
  'a passenger can still read their own profile'
);
select is(
  (select count(*)::int from public.profiles where id = '22222222-2222-4222-8222-222222222222'),
  0,
  'a passenger still cannot read another profile'
);

reset role;

select ok(exists (select 1 from pg_indexes where indexname = 'audit_log_actor_id_idx'), 'audit_log.actor_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'ratings_from_id_idx'), 'ratings.from_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'ratings_to_id_idx'), 'ratings.to_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'reports_assigned_admin_idx'), 'reports.assigned_admin is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'reports_reporter_id_idx'), 'reports.reporter_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'reports_trip_id_idx'), 'reports.trip_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'request_events_actor_id_idx'), 'request_events.actor_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'riders_approved_by_idx'), 'riders.approved_by is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'trip_locations_rider_id_idx'), 'trip_locations.rider_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'trip_shares_trip_id_idx'), 'trip_shares.trip_id is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'trips_cancelled_by_idx'), 'trips.cancelled_by is indexed');
select ok(exists (select 1 from pg_indexes where indexname = 'trips_keke_id_idx'), 'trips.keke_id is indexed');

select * from finish();

rollback;
