-- P1-2 / P1-3: trip share, reports, ratings, devices, and PIN-lockout recovery.

begin;

create extension if not exists pgtap with schema extensions;

set search_path = extensions, public;

select plan(29);

create temp table p3_state (
  k text primary key,
  v jsonb
);
grant all on p3_state to authenticated, anon;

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

insert into p3_state (k, v)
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

insert into p3_state (k, v)
select 'offer', public.submit_offer(
  (select (v ->> 'requestId')::uuid from p3_state where k = 'request'),
  'accept',
  50000
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

insert into p3_state (k, v)
select 'picked', public.select_offer((select (v ->> 'offerId')::uuid from p3_state where k = 'offer'));

select is(
  (public.trip_view((select (v ->> 'tripId')::uuid from p3_state where k = 'picked')) ->> 'riderPhone'),
  '+2348000000002',
  'the passenger can read the assigned rider phone during an active trip'
);

insert into p3_state (k, v)
select 'share', public.create_trip_share((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'));

select ok(
  (select v ->> 'token' from p3_state where k = 'share') ~ '^[0-9a-f]{48}$',
  'share tokens are opaque hex values'
);

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select set_config('request.jwt.claim.sub', '', true);

select is(
  (public.shared_trip_view((select v ->> 'token' from p3_state where k = 'share')) ->> 'ok'),
  'true',
  'a valid share token can be read without signing in'
);

select ok(
  (public.shared_trip_view((select v ->> 'token' from p3_state where k = 'share')) -> 'passengerName') is null
  and (public.shared_trip_view((select v ->> 'token' from p3_state where k = 'share')) -> 'riderPhone') is null
  and (public.shared_trip_view((select v ->> 'token' from p3_state where k = 'share')) -> 'pin') is null
  and (public.shared_trip_view((select v ->> 'token' from p3_state where k = 'share')) -> 'agreedFareKobo') is null,
  'the public share view omits passenger identity, phones, PIN, and fare'
);

select is(
  (public.shared_trip_view('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa') ->> 'ok'),
  'false',
  'an unknown share token returns no trip data'
);

select is(
  (select count(*)::int from public.trips),
  0,
  'anonymous users still cannot read trip rows directly'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"66666666-6666-4666-8666-666666666666","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '66666666-6666-4666-8666-666666666666', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.create_trip_share((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'))$$,
  '42501',
  'This trip is not yours.',
  'another user cannot create a share for someone else''s trip'
);

select throws_ok(
  $$select public.trip_view((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'))$$,
  '42501',
  'This trip is not yours.',
  'another user cannot read another passenger trip'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select public.revoke_trip_share((select v ->> 'token' from p3_state where k = 'share'));

reset role;
set local role anon;
select is(
  (public.shared_trip_view((select v ->> 'token' from p3_state where k = 'share')) ->> 'ok'),
  'false',
  'a revoked share token no longer returns trip data'
);

reset role;
insert into public.trip_shares (token, trip_id, expires_at, created_by)
values (
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
  now() - interval '1 minute',
  '11111111-1111-4111-8111-111111111111'
);
set local role anon;
select is(
  (public.shared_trip_view('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb') ->> 'ok'),
  'false',
  'an expired share token no longer returns trip data'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

insert into p3_state (k, v)
select 'report', public.submit_trip_report(
  (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
  'safety',
  'The keke took a different road.'
);

select is(
  (select v ->> 'status' from p3_state where k = 'report'),
  'open',
  'a passenger safety report is stored as open'
);

select is(
  jsonb_array_length(public.list_my_reports()),
  1,
  'the passenger can list their own reports'
);

select throws_ok(
  $$select public.submit_trip_rating((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'), 5, array['Safe'])$$,
  '23514',
  'Rate a trip only after it is completed.',
  'a rating is rejected before the trip is completed'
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

select is(
  (
    select count(*)::int
    from public.reports
    where id = (select (v ->> 'id')::uuid from p3_state where k = 'report')
  ),
  1,
  'an active admin can read the passenger report'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"66666666-6666-4666-8666-666666666666","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '66666666-6666-4666-8666-666666666666', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select is(
  (
    select count(*)::int
    from public.reports
    where id = (select (v ->> 'id')::uuid from p3_state where k = 'report')
  ),
  0,
  'another user cannot read someone else''s report'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select public.mark_arrived((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'));
select public.start_trip(
  (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
  case when (select v ->> 'pin' from p3_state where k = 'picked') = '0000' then '0001' else '0000' end
);
select public.start_trip(
  (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
  case when (select v ->> 'pin' from p3_state where k = 'picked') = '0000' then '0001' else '0000' end
);
insert into p3_state (k, v)
select 'lock', public.start_trip(
  (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
  case when (select v ->> 'pin' from p3_state where k = 'picked') = '0000' then '0001' else '0000' end
);

select is(
  (select v ->> 'pinLocked' from p3_state where k = 'lock'),
  'true',
  'three failed PIN attempts lock the trip'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select throws_ok(
  $$select public.admin_unlock_trip_pin((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'), 'please unlock')$$,
  '42501',
  'Admin only.',
  'a passenger cannot unlock a PIN lockout'
);

insert into p3_state (k, v)
select 'lock_report', public.submit_trip_report(
  (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
  'pin_lockout',
  'PIN locked after three tries.'
);

select is(
  (select v ->> 'category' from p3_state where k = 'lock_report'),
  'pin_lockout',
  'the passenger can file a PIN-lockout support report'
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

select is(
  (public.admin_unlock_trip_pin(
    (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
    'Passenger confirmed identity with support'
  ) ->> 'pinLocked'),
  'false',
  'an active admin can unlock a PIN-locked trip'
);

select is(
  (
    select count(*)::int
    from public.audit_log
    where event = 'admin_unlock_trip_pin'
      and entity_id = (select (v ->> 'tripId')::uuid from p3_state where k = 'picked')
  ),
  1,
  'PIN unlock is written to the audit log'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select is(
  (public.start_trip(
    (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
    (select v ->> 'pin' from p3_state where k = 'picked')
  ) ->> 'ok'),
  'true',
  'after admin unlock the original PIN still starts the trip'
);

select public.complete_trip((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'));

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select is(
  (public.trip_view((select (v ->> 'tripId')::uuid from p3_state where k = 'picked')) -> 'riderPhone'),
  'null'::jsonb,
  'the rider phone is hidden after the trip is completed'
);

select is(
  (public.submit_trip_rating(
    (select (v ->> 'tripId')::uuid from p3_state where k = 'picked'),
    5,
    array['Safe', 'Polite']
  ) ->> 'stars'),
  '5',
  'a passenger can rate a completed trip'
);

select throws_ok(
  $$select public.submit_trip_rating((select (v ->> 'tripId')::uuid from p3_state where k = 'picked'), 4, array['Fast'])$$,
  '23505',
  'You already rated this trip.',
  'a passenger cannot rate the same trip twice'
);

select ok(
  jsonb_array_length(public.list_my_trips()) >= 1,
  'trip history lists the passenger''s own trips'
);

select throws_ok(
  $$select public.register_device('demo:not-a-real-token', 'web', true)$$,
  '23514',
  'A real device push token is required.',
  'placeholder push tokens are rejected'
);

select is(
  (public.register_device('web-push-token-ada-okonkwo', 'web', true) ->> 'platform'),
  'web',
  'a real-looking device token can be stored for the signed-in passenger'
);

select is(
  (public.save_notification_preferences(true, false) ->> 'pushDeliveryConfigured'),
  'false',
  'saving notification preferences does not claim push delivery is configured'
);

select is(
  (public.load_notification_state() ->> 'safetyAlerts'),
  'false',
  'notification preferences persist for the signed-in passenger'
);

select * from finish();

rollback;
