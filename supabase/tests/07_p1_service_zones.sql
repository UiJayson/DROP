-- P1-4: Ikeja stays the live zone. Festac is present and inactive.

begin;

create extension if not exists pgtap with schema extensions;

set search_path = extensions, public;

select plan(8);

select is(
  (
    select active
    from public.service_zones
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  ),
  true,
  'Ikeja remains the active primary service zone'
);

select is(
  (
    select active
    from public.service_zones
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  ),
  false,
  'Festac is stored as a configurable inactive zone'
);

select is(
  (
    select count(*)::int
    from public.service_zones
    where type = 'service'
      and active
  ),
  1,
  'exactly one service zone is active'
);

select ok(
  exists (
    select 1
    from public.fare_rules
    where zone_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  ),
  'Festac has a fare rule ready for later activation'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select lives_ok(
  $$select public.fare_quote(6.614, 3.342, 6.616, 3.351)$$,
  'an Ikeja trip still quotes'
);

select throws_ok(
  $$select public.fare_quote(6.465153, 3.279827, 6.468273, 3.283937)$$,
  '23514',
  'The pickup is outside the DROP service area.',
  'a Festac pickup is rejected while Festac is inactive'
);

select throws_ok(
  $$select public.fare_quote(6.614, 3.342, 6.465153, 3.279827)$$,
  '23514',
  'The drop-off is outside the DROP service area.',
  'a Festac drop-off is rejected while Festac is inactive'
);

reset role;

update public.service_zones
set active = true
where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';

set local role authenticated;

select lives_ok(
  $$select public.fare_quote(6.465153, 3.279827, 6.468273, 3.283937)$$,
  'activating Festac lets a Festac trip quote without rewriting matching'
);

select * from finish();

rollback;
