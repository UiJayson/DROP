-- P1-5 / P1-6: rider earnings, suspended rider blocks, and admin operations.

begin;

create extension if not exists pgtap with schema extensions;

set search_path = extensions, public;

select plan(15);

create temp table p4_state (
  k text primary key,
  v jsonb
);
grant all on p4_state to authenticated, anon;

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select is(
  (public.list_rider_earnings() ->> 'totalKobo'),
  '0',
  'a rider with no completed trips sees ₦0 earnings'
);
select is(
  jsonb_array_length(public.list_rider_earnings() -> 'trips'),
  0,
  'a rider with no completed trips sees an empty earnings list'
);

reset role;
update public.profiles
set status = 'suspended'
where id = '22222222-2222-4222-8222-222222222222';

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.set_rider_status(true, 0)$$,
  '42501',
  'This account is paused.',
  'a suspended rider cannot go online'
);
select throws_ok(
  $$select public.ping_rider_location(6.601, 3.351, null, null, 12)$$,
  '42501',
  'This account is paused.',
  'a suspended rider cannot update matching location'
);
select throws_ok(
  $$select public.list_rider_earnings()$$,
  '42501',
  'This account is paused.',
  'a suspended rider cannot load earnings'
);

reset role;
update public.profiles
set status = 'active'
where id = '22222222-2222-4222-8222-222222222222';

update public.riders
set is_online = true,
    seats_occupied = 0,
    last_seen_at = now(),
    last_location = public._geo_point(6.6176, 3.342)
where profile_id = '22222222-2222-4222-8222-222222222222';

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

insert into p4_state (k, v)
select 'request', public.create_request(6.614, 3.342, 'Near the yellow shop', 6.621, 3.348, 'Computer Village', 50000);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

insert into p4_state (k, v)
select 'offer', public.submit_offer(
  (select (v ->> 'requestId')::uuid from p4_state where k = 'request'),
  'accept',
  50000
);

reset role;
update public.profiles
set status = 'suspended'
where id = '22222222-2222-4222-8222-222222222222';

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.submit_offer(
    (select (v ->> 'requestId')::uuid from p4_state where k = 'request'),
    'counter',
    55000
  )$$,
  '42501',
  'This account is paused.',
  'a suspended rider cannot submit an offer'
);

reset role;
update public.profiles
set status = 'active'
where id = '22222222-2222-4222-8222-222222222222';

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

insert into p4_state (k, v)
select 'picked', public.select_offer((select (v ->> 'offerId')::uuid from p4_state where k = 'offer'));

reset role;
update public.profiles
set status = 'suspended'
where id = '22222222-2222-4222-8222-222222222222';

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.update_trip_location(
    (select (v ->> 'tripId')::uuid from p4_state where k = 'picked'),
    6.601, 3.351, null, null, 12, 'device'
  )$$,
  '42501',
  'This account is paused.',
  'a suspended rider cannot update trip location'
);

reset role;
update public.profiles
set status = 'active'
where id = '22222222-2222-4222-8222-222222222222';

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.admin_update_report_status(gen_random_uuid(), 'resolved', 'not an admin')$$,
  '42501',
  'Admin only.',
  'a passenger cannot update a report'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select lives_ok(
  $$select public.admin_set_profile_status(
    '22222222-2222-4222-8222-222222222222',
    'suspended',
    'Paused during Phase 4 ops test'
  )$$,
  'an active admin can suspend a rider'
);

reset role;
select is(
  (select status::text from public.profiles where id = '22222222-2222-4222-8222-222222222222'),
  'suspended',
  'suspension is stored on the rider profile'
);
select is(
  (select is_online from public.riders where profile_id = '22222222-2222-4222-8222-222222222222'),
  false,
  'suspending a rider takes them offline'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.admin_set_zone_active(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    false,
    'Trying to close the last live zone'
  )$$,
  '23514',
  'Keep at least one active service zone.',
  'the last active service zone cannot be turned off'
);

select lives_ok(
  $$select public.admin_set_zone_active(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    true,
    'Owner asked to preview Festac'
  )$$,
  'an admin can activate the inactive Festac zone'
);

select ok(
  (
    select count(*)::int
    from public.audit_log
    where event in ('profile_suspended', 'admin_zone_activated')
  ) >= 2,
  'admin suspension and zone changes are written to the audit log'
);

reset role;
update public.profiles
set status = 'suspended'
where id = '33333333-3333-4333-8333-333333333333';

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","app_metadata":{"role":"admin"}}',
  true
);
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.admin_set_zone_active(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    false,
    'Suspended admin should fail'
  )$$,
  '42501',
  'Admin only.',
  'a suspended admin cannot change zones even with a stale admin JWT'
);

reset role;
update public.profiles
set status = 'active'
where id in (
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333'
);
update public.service_zones
set active = false
where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';

select * from finish();
rollback;
