-- P0 security: suspended admin bypass, storage restrictions, expire_matching grants,
-- and SECURITY DEFINER search_path.

begin;

create extension if not exists pgtap with schema extensions;

set search_path = extensions, public;

select plan(15);

select ok(
  (
    select allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
    from storage.buckets
    where id = 'rider-documents'
  ),
  'rider-documents allows only JPEG, PNG, and WebP'
);

select is(
  (select file_size_limit from storage.buckets where id = 'rider-documents'),
  8388608::bigint,
  'rider-documents keeps the 8 MB size limit'
);

select ok(
  not has_function_privilege('authenticated', 'public.expire_matching()', 'execute'),
  'authenticated users cannot execute expire_matching'
);

select ok(
  has_function_privilege('service_role', 'public.expire_matching()', 'execute'),
  'service_role can still execute expire_matching'
);

select is(
  (
    select count(*)::int
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1
        from unnest(coalesce(p.proconfig, '{}'::text[])) cfg
        where cfg like 'search_path=%'
      )
  ),
  0,
  'every SECURITY DEFINER function pins search_path'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","app_metadata":{"role":"admin"}}',
  true
);
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
set local role authenticated;

select ok(public.is_admin(), 'an active admin is recognised');

reset role;
insert into storage.objects (bucket_id, name, owner)
values (
  'rider-documents',
  '66666666-6666-4666-8666-666666666666/selfie.jpg',
  '66666666-6666-4666-8666-666666666666'
);
update public.profiles
set status = 'suspended'
where id = '33333333-3333-4333-8333-333333333333';

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","app_metadata":{"role":"admin"}}',
  true
);
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
set local role authenticated;

select ok(
  not public.is_admin(),
  'a suspended admin is not treated as admin even with a stale admin JWT'
);

select throws_ok(
  $$select public.admin_review_rider(
      '66666666-6666-4666-8666-666666666666',
      'rejected',
      'Suspended admin should not review.'
    )$$,
  '42501',
  'Only an admin can review riders.',
  'a suspended admin cannot invoke admin_review_rider'
);

select throws_ok(
  $$select public.admin_set_profile_status(
      '11111111-1111-4111-8111-111111111111',
      'suspended',
      'Should be blocked'
    )$$,
  '42501',
  'Only an admin can change account status.',
  'a suspended admin cannot suspend another account'
);

select is(
  (select count(*)::int from public.audit_log),
  0,
  'a suspended admin cannot read the audit log'
);

select is(
  (
    select count(*)::int
    from storage.objects
    where bucket_id = 'rider-documents'
      and name like '66666666-6666-4666-8666-666666666666/%'
  ),
  0,
  'a suspended admin cannot read rider documents'
);

reset role;
update public.profiles
set status = 'active'
where id = '33333333-3333-4333-8333-333333333333';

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
      '11111111-1111-4111-8111-111111111111/selfie.svg',
      '11111111-1111-4111-8111-111111111111'
    )$$,
  '42501',
  null,
  'an SVG upload into rider-documents is rejected'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner)
    values (
      'rider-documents',
      '66666666-6666-4666-8666-666666666666/selfie.jpg',
      '11111111-1111-4111-8111-111111111111'
    )$$,
  '42501',
  null,
  'a user cannot upload into another rider''s folder'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values (
      'rider-documents',
      '11111111-1111-4111-8111-111111111111/selfie.jpg',
      '11111111-1111-4111-8111-111111111111',
      '{"mimetype":"image/jpeg"}'::jsonb
    )$$,
  'a JPEG in the rider''s own folder is accepted'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select throws_ok(
  $$select public.expire_matching()$$,
  '42501',
  null,
  'an ordinary authenticated user cannot call expire_matching'
);

select * from finish();

rollback;
