-- P0-3: restrict the private rider-documents bucket to JPEG, PNG, and WebP.
-- The existing 8 MB ceiling stays in place. Path isolation is unchanged.

set search_path = public, extensions;

do $storage$
begin
  if not exists (
    select 1 from pg_namespace where nspname = 'storage'
  ) then
    return;
  end if;

  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name = 'buckets'
  ) then
    if not exists (
      select 1
      from information_schema.columns
      where table_schema = 'storage'
        and table_name = 'buckets'
        and column_name = 'file_size_limit'
    ) then
      alter table storage.buckets add column file_size_limit bigint;
    end if;

    if not exists (
      select 1
      from information_schema.columns
      where table_schema = 'storage'
        and table_name = 'buckets'
        and column_name = 'allowed_mime_types'
    ) then
      alter table storage.buckets add column allowed_mime_types text[];
    end if;

    update storage.buckets
    set public = false,
        file_size_limit = 8388608,
        allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
    where id = 'rider-documents';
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

  if p_metadata is null then
    return true;
  end if;

  v_mime := lower(coalesce(p_metadata ->> 'mimetype', p_metadata ->> 'contentType', ''));
  if v_mime = '' then
    return true;
  end if;

  return v_mime in ('image/jpeg', 'image/png', 'image/webp');
end;
$$;

revoke all on function public._rider_document_object_allowed(text, jsonb)
  from public, anon, authenticated;

do $policies$
declare
  v_has_metadata boolean;
  v_mime_check text := '';
begin
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'storage'
      and table_name = 'objects'
      and column_name = 'metadata'
  ) into v_has_metadata;

  if v_has_metadata then
    v_mime_check := $mime$
      and (
        metadata is null
        or coalesce(metadata ->> 'mimetype', metadata ->> 'contentType', '') = ''
        or lower(metadata ->> 'mimetype') in ('image/jpeg', 'image/png', 'image/webp')
        or lower(metadata ->> 'contentType') in ('image/jpeg', 'image/png', 'image/webp')
      )
    $mime$;
  end if;

  execute 'drop policy if exists rider_documents_insert_own on storage.objects';
  execute format(
    $sql$
      create policy rider_documents_insert_own
        on storage.objects
        for insert
        to authenticated
        with check (
          bucket_id = 'rider-documents'
          and split_part(name, '/', 1) = auth.uid()::text
          and name ~ %L
          %s
        )
    $sql$,
    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(selfie|licence|keke)\.(jpg|jpeg|png|webp)$',
    v_mime_check
  );

  execute 'drop policy if exists rider_documents_update_own on storage.objects';
  execute format(
    $sql$
      create policy rider_documents_update_own
        on storage.objects
        for update
        to authenticated
        using (
          bucket_id = 'rider-documents'
          and split_part(name, '/', 1) = auth.uid()::text
        )
        with check (
          bucket_id = 'rider-documents'
          and split_part(name, '/', 1) = auth.uid()::text
          and name ~ %L
          %s
        )
    $sql$,
    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(selfie|licence|keke)\.(jpg|jpeg|png|webp)$',
    v_mime_check
  );
end
$policies$;

-- Abandoned KYC files: objects older than 14 days that no rider row still points at.
create or replace function public.cleanup_abandoned_rider_documents()
returns integer
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_deleted integer := 0;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    raise exception 'Only the server can clean abandoned rider documents.'
      using errcode = 'insufficient_privilege';
  end if;

  if not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name = 'objects'
  ) then
    return 0;
  end if;

  delete from storage.objects o
  where o.bucket_id = 'rider-documents'
    and o.created_at < now() - interval '14 days'
    and not exists (
      select 1
      from public.riders r
      where r.selfie_path = o.name
         or r.licence_photo_path = o.name
    )
    and not exists (
      select 1
      from public.kekes k
      where k.photo_path = o.name
    );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.cleanup_abandoned_rider_documents()
  from public, anon, authenticated;
grant execute on function public.cleanup_abandoned_rider_documents() to service_role;

do $cron$
begin
  begin
    create extension if not exists pg_cron;
  exception
    when others then
      raise notice 'pg_cron extension skipped: %', sqlerrm;
      return;
  end;

  perform set_config('search_path', 'public, extensions, cron', true);

  begin
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = 'drop-cleanup-rider-documents';
  exception
    when others then
      null;
  end;

  begin
    perform cron.schedule(
      'drop-cleanup-rider-documents',
      '15 3 * * *',
      'select public.cleanup_abandoned_rider_documents()'
    );
  exception
    when others then
      raise notice 'rider document cleanup schedule skipped: %', sqlerrm;
  end;
end
$cron$;
