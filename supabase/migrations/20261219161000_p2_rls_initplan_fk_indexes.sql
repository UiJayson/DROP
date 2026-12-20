-- P2-3: evaluate auth.uid() once per statement and cover the unindexed
-- foreign keys flagged by the Performance Advisor. Permission checks are
-- unchanged; only the evaluation shape and supporting indexes change.

set search_path = public, extensions;

drop policy if exists profiles_select_self_or_admin on public.profiles;
create policy profiles_select_self_or_admin
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists riders_select_own_or_admin on public.riders;
create policy riders_select_own_or_admin
  on public.riders
  for select
  to authenticated
  using (profile_id = (select auth.uid()) or public.is_admin());

drop policy if exists kekes_select_own_or_admin on public.kekes;
create policy kekes_select_own_or_admin
  on public.kekes
  for select
  to authenticated
  using (rider_id = (select auth.uid()) or public.is_admin());

drop policy if exists ride_requests_select_parties on public.ride_requests;
create policy ride_requests_select_parties
  on public.ride_requests
  for select
  to authenticated
  using (passenger_id = (select auth.uid()) or public.can_read_request(id));

drop policy if exists ride_offers_select_parties on public.ride_offers;
create policy ride_offers_select_parties
  on public.ride_offers
  for select
  to authenticated
  using (rider_id = (select auth.uid()) or public.can_read_request(request_id));

drop policy if exists request_recipients_select_parties on public.request_recipients;
create policy request_recipients_select_parties
  on public.request_recipients
  for select
  to authenticated
  using (rider_id = (select auth.uid()) or public.can_read_request(request_id));

drop policy if exists trips_select_parties on public.trips;
create policy trips_select_parties
  on public.trips
  for select
  to authenticated
  using (
    passenger_id = (select auth.uid())
    or rider_id = (select auth.uid())
    or public.is_admin()
  );

drop policy if exists payments_select_parties on public.payments;
create policy payments_select_parties
  on public.payments
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.trips t
      where t.id = payments.trip_id
        and (t.passenger_id = (select auth.uid()) or t.rider_id = (select auth.uid()))
    )
  );

drop policy if exists ratings_select_parties on public.ratings;
create policy ratings_select_parties
  on public.ratings
  for select
  to authenticated
  using (
    from_id = (select auth.uid())
    or to_id = (select auth.uid())
    or public.is_admin()
  );

drop policy if exists reports_select_own_or_admin on public.reports;
create policy reports_select_own_or_admin
  on public.reports
  for select
  to authenticated
  using (reporter_id = (select auth.uid()) or public.is_admin());

drop policy if exists trip_shares_select_passenger_or_admin on public.trip_shares;
create policy trip_shares_select_passenger_or_admin
  on public.trip_shares
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.trips t
      where t.id = trip_shares.trip_id
        and t.passenger_id = (select auth.uid())
    )
  );

drop policy if exists request_events_select_parties on public.request_events;
create policy request_events_select_parties
  on public.request_events
  for select
  to authenticated
  using (
    public.is_admin()
    or actor_id = (select auth.uid())
    or (
      entity = 'ride_request'
      and exists (
        select 1
        from public.ride_requests r
        where r.id = request_events.entity_id
          and r.passenger_id = (select auth.uid())
      )
    )
    or (
      entity = 'ride_request'
      and exists (
        select 1
        from public.request_recipients rr
        where rr.request_id = request_events.entity_id
          and rr.rider_id = (select auth.uid())
      )
    )
  );

drop policy if exists devices_manage_own on public.devices;
create policy devices_manage_own
  on public.devices
  for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

drop policy if exists trip_boarding_pins_select_passenger on public.trip_boarding_pins;
create policy trip_boarding_pins_select_passenger
  on public.trip_boarding_pins
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.trips t
      where t.id = trip_boarding_pins.trip_id
        and t.passenger_id = (select auth.uid())
    )
  );

drop policy if exists trip_locations_select_parties on public.trip_locations;
create policy trip_locations_select_parties
  on public.trip_locations
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.trips t
      where t.id = trip_locations.trip_id
        and (t.passenger_id = (select auth.uid()) or t.rider_id = (select auth.uid()))
    )
  );

drop policy if exists nin_verification_attempts_select_own_or_admin
  on public.nin_verification_attempts;
create policy nin_verification_attempts_select_own_or_admin
  on public.nin_verification_attempts
  for select
  to authenticated
  using (profile_id = (select auth.uid()) or public.is_admin());

drop policy if exists rider_documents_select_own on storage.objects;
create policy rider_documents_select_own
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'rider-documents'
    and split_part(name, '/', 1) = (select auth.uid())::text
  );

drop policy if exists rider_documents_select_admin on storage.objects;
create policy rider_documents_select_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'rider-documents'
    and public.is_admin()
  );

-- Insert/update storage policies keep the Phase 1 MIME and path checks.
-- Recreate them with the same predicates and a single auth.uid() evaluation.
do $policies$
declare
  v_mime_check text := '';
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'storage'
      and table_name = 'objects'
      and column_name = 'metadata'
  ) then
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
          and split_part(name, '/', 1) = (select auth.uid())::text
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
          and split_part(name, '/', 1) = (select auth.uid())::text
        )
        with check (
          bucket_id = 'rider-documents'
          and split_part(name, '/', 1) = (select auth.uid())::text
          and name ~ %L
          %s
        )
    $sql$,
    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(selfie|licence|keke)\.(jpg|jpeg|png|webp)$',
    v_mime_check
  );
end
$policies$;

create index if not exists audit_log_actor_id_idx on public.audit_log (actor_id);
create index if not exists ratings_from_id_idx on public.ratings (from_id);
create index if not exists ratings_to_id_idx on public.ratings (to_id);
create index if not exists reports_assigned_admin_idx on public.reports (assigned_admin);
create index if not exists reports_reporter_id_idx on public.reports (reporter_id);
create index if not exists reports_trip_id_idx on public.reports (trip_id);
create index if not exists request_events_actor_id_idx on public.request_events (actor_id);
create index if not exists riders_approved_by_idx on public.riders (approved_by);
create index if not exists trip_locations_rider_id_idx on public.trip_locations (rider_id);
create index if not exists trip_shares_trip_id_idx on public.trip_shares (trip_id);
create index if not exists trips_cancelled_by_idx on public.trips (cancelled_by);
create index if not exists trips_keke_id_idx on public.trips (keke_id);
