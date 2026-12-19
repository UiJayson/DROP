-- P2-1: clients must not write trusted route distances.
-- cache_road_distance() stays in the schema for older callers, but
-- authenticated EXECUTE is revoked. Only the service role may store a
-- provider-calculated distance. fare_quote() still falls back to the
-- deterministic straight-line estimate when no trusted cache row exists.

set search_path = public, extensions;

alter table public.route_cache
  drop constraint if exists route_cache_source_chk;

alter table public.route_cache
  add constraint route_cache_source_chk
  check (source in ('google', 'osrm', 'provider', 'estimate'));

comment on table public.route_cache is
  'Road distance by geohash pair. Trusted provider rows win over the straight-line estimate. Clients cannot write this table.';

create or replace function public._road_distance(p_pickup geography, p_dropoff geography)
returns table (distance_m integer, source text)
language plpgsql
volatile
security definer
set search_path = public, extensions
as $fn$
declare
  v_origin text;
  v_dest text;
  v_cached integer;
  v_source text;
  v_estimate integer;
begin
  v_origin := public._geohash(
    extensions.st_y(p_pickup::extensions.geometry),
    extensions.st_x(p_pickup::extensions.geometry),
    7
  );
  v_dest := public._geohash(
    extensions.st_y(p_dropoff::extensions.geometry),
    extensions.st_x(p_dropoff::extensions.geometry),
    7
  );

  select route_cache.distance_m, route_cache.source
  into v_cached, v_source
  from public.route_cache
  where origin_geohash = v_origin
    and dest_geohash = v_dest
    and fetched_at > now() - interval '7 days'
    and (
      route_cache.source in ('google', 'osrm', 'provider')
      or fetched_at > now() - interval '6 hours'
    )
  order by
    case when route_cache.source in ('google', 'osrm', 'provider') then 0 else 1 end,
    fetched_at desc
  limit 1;

  if v_cached is not null then
    distance_m := v_cached;
    source := v_source;
    return next;
    return;
  end if;

  v_estimate := greatest(
    0,
    round(extensions.st_distance(p_pickup, p_dropoff) * 1.4)::integer
  );

  insert into public.route_cache (origin_geohash, dest_geohash, distance_m, source)
  values (v_origin, v_dest, v_estimate, 'estimate')
  on conflict (origin_geohash, dest_geohash) do update
    set distance_m = excluded.distance_m,
        source = 'estimate',
        fetched_at = now()
    where public.route_cache.source = 'estimate'
       or public.route_cache.fetched_at <= now() - interval '7 days';

  distance_m := v_estimate;
  source := 'estimate';
  return next;
end;
$fn$;

create or replace function public.cache_road_distance(
  p_pickup_lat double precision,
  p_pickup_lng double precision,
  p_dropoff_lat double precision,
  p_dropoff_lng double precision,
  p_distance_m integer
)
returns void
language plpgsql
volatile
security definer
set search_path = public, extensions
as $fn$
begin
  raise exception 'Road distances are cached by the server.'
    using errcode = 'insufficient_privilege';
end;
$fn$;

comment on function public.cache_road_distance(double precision, double precision, double precision, double precision, integer) is
  'Closed to clients. Use cache_trusted_road_distance() from the routing proxy.';

create or replace function public.cache_trusted_road_distance(
  p_pickup_lat double precision,
  p_pickup_lng double precision,
  p_dropoff_lat double precision,
  p_dropoff_lng double precision,
  p_distance_m integer,
  p_source text default 'provider'
)
returns void
language plpgsql
volatile
security definer
set search_path = public, extensions
as $fn$
declare
  v_pickup geography;
  v_dropoff geography;
  v_straight double precision;
  v_min integer;
  v_max integer;
  v_origin text;
  v_dest text;
  v_source text := lower(btrim(coalesce(p_source, 'provider')));
begin
  if v_source not in ('google', 'osrm', 'provider') then
    raise exception 'That road distance does not match these places.'
      using errcode = 'check_violation';
  end if;
  if p_distance_m is null or p_distance_m < 0 then
    raise exception 'That road distance does not match these places.'
      using errcode = 'check_violation';
  end if;

  v_pickup := public._geo_point(p_pickup_lat, p_pickup_lng);
  v_dropoff := public._geo_point(p_dropoff_lat, p_dropoff_lng);
  v_straight := extensions.st_distance(v_pickup, v_dropoff);
  if v_straight <= 1 then
    v_min := 0;
    v_max := 500;
  else
    v_min := round(v_straight * 0.85)::integer;
    v_max := greatest(500, round(v_straight * 3)::integer);
  end if;
  if p_distance_m < v_min or p_distance_m > v_max then
    raise exception 'That road distance does not match these places.'
      using errcode = 'check_violation';
  end if;

  v_origin := public._geohash(
    extensions.st_y(v_pickup::extensions.geometry),
    extensions.st_x(v_pickup::extensions.geometry),
    7
  );
  v_dest := public._geohash(
    extensions.st_y(v_dropoff::extensions.geometry),
    extensions.st_x(v_dropoff::extensions.geometry),
    7
  );

  insert into public.route_cache (origin_geohash, dest_geohash, distance_m, source)
  values (v_origin, v_dest, p_distance_m, v_source)
  on conflict (origin_geohash, dest_geohash) do update
    set distance_m = excluded.distance_m,
        source = excluded.source,
        fetched_at = now();
end;
$fn$;

comment on function public.cache_trusted_road_distance(double precision, double precision, double precision, double precision, integer, text) is
  'Service-role only. Stores a provider-calculated road distance after the same straight-line bounds check.';

revoke all on function public.cache_road_distance(double precision, double precision, double precision, double precision, integer) from public, anon, authenticated, service_role;
revoke all on function public.cache_trusted_road_distance(double precision, double precision, double precision, double precision, integer, text) from public, anon, authenticated;
grant execute on function public.cache_trusted_road_distance(double precision, double precision, double precision, double precision, integer, text) to service_role;
