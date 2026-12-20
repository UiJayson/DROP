-- Final review: KYC MIME required, suspended onboarding blocked,
-- and parties on an open trip can still finish or cancel after suspension.

begin;

create extension if not exists pgtap with schema extensions;

set search_path = extensions, public;

select plan(9);

create temp table fr_state (
  k text primary key,
  v jsonb
);
grant all on fr_state to authenticated;

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner)
    values (
      'rider-documents',
      '11111111-1111-4111-8111-111111111111/licence.jpg',
      '11111111-1111-4111-8111-111111111111'
    )$$,
  '42501',
  null,
  'a KYC upload without a MIME type is rejected'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values (
      'rider-documents',
      '11111111-1111-4111-8111-111111111111/licence.jpg',
      '11111111-1111-4111-8111-111111111111',
      '{"mimetype":"image/svg+xml"}'::jsonb
    )$$,
  '42501',
  null,
  'an SVG MIME type is rejected even with a jpg name'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values (
      'rider-documents',
      '11111111-1111-4111-8111-111111111111/licence.jpg',
      '11111111-1111-4111-8111-111111111111',
      '{"mimetype":"image/jpeg"}'::jsonb
    )$$,
  'a JPEG with an explicit MIME type is accepted'
);

reset role;
update public.profiles
set status = 'suspended'
where id = '66666666-6666-4666-8666-666666666666';

select set_config(
  'request.jwt.claims',
  '{"sub":"66666666-6666-4666-8666-666666666666","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '66666666-6666-4666-8666-666666666666', true);
set local role authenticated;

select throws_ok(
  $$select public.submit_rider_onboarding(
      'Suspended Rider',
      'LSD998877',
      'FR-TEST-01',
      '66666666-6666-4666-8666-666666666666/selfie.jpg',
      '66666666-6666-4666-8666-666666666666/licence.jpg',
      '66666666-6666-4666-8666-666666666666/keke.jpg',
      '10987654321'
    )$$,
  '42501',
  'This account is paused.',
  'a suspended account cannot submit rider onboarding'
);

reset role;
update public.profiles
set status = 'active'
where id = '66666666-6666-4666-8666-666666666666';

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
set local role authenticated;

insert into fr_state (k, v)
select 'request', public.create_request(6.614, 3.342, 'Near the yellow shop', 6.621, 3.348, 'Computer Village', 50000);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
set local role authenticated;

insert into fr_state (k, v)
select 'offer', public.submit_offer(
  (select (v ->> 'requestId')::uuid from fr_state where k = 'request'),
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
set local role authenticated;

insert into fr_state (k, v)
select 'picked', public.select_offer((select (v ->> 'offerId')::uuid from fr_state where k = 'offer'));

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
set local role authenticated;

select ok(
  public.trip_view((select (v ->> 'tripId')::uuid from fr_state where k = 'picked')) is not null,
  'a suspended rider can still read the open trip'
);

select lives_ok(
  $$select public.update_trip_location(
    (select (v ->> 'tripId')::uuid from fr_state where k = 'picked'),
    6.614, 3.342, null, null, 12, 'device'
  )$$,
  'a suspended rider can still share location on the open trip'
);

select throws_ok(
  $$select public.set_rider_status(true, 0)$$,
  '42501',
  'This account is paused.',
  'a suspended rider still cannot go online for new work'
);

select lives_ok(
  $$select public.cancel_trip(
    (select (v ->> 'tripId')::uuid from fr_state where k = 'picked'),
    'Account paused during pickup',
    false
  )$$,
  'a suspended rider can cancel the open trip so the passenger is not stranded'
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
set local role authenticated;

select is(
  public.trip_view(),
  'null'::jsonb,
  'after cancel, the passenger has no open trip'
);

select * from finish();

rollback;
