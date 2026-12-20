-- P1-4: keep Ikeja as the primary active service zone and add Festac as a
-- configurable inactive zone. Matching still reads public.service_zones.
-- Do not activate Festac until the owner locks the launch area.

set search_path = public, extensions;

insert into public.service_zones (id, name, area, type, active)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
  'Lagos — Festac configurable zone',
  extensions.st_geogfromtext(
    'SRID=4326;MULTIPOLYGON(((3.1800 6.4400, 3.3200 6.4400, 3.3200 6.4800, 3.1800 6.4800, 3.1800 6.4400)))'
  ),
  'service',
  false
)
on conflict (id) do update
set
  name = excluded.name,
  area = excluded.area,
  type = excluded.type,
  active = excluded.active;

insert into public.fare_rules (
  id,
  zone_id,
  base_kobo,
  per_km_kobo,
  min_kobo,
  range_low_pct,
  range_high_pct,
  effective_from
)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
  20000,
  15000,
  30000,
  10,
  25,
  now()
)
on conflict (id) do nothing;
