# Phase 2 service-zone setup

Owner decision still open: Festac, Ikeja, or both. This branch does **not** switch the live polygon to Festac.

## Live matching

`create_request()` and `fare_quote()` still call `public._service_zone_id()` / `_zone_problem()` against `public.service_zones`. Only **active** `type = 'service'` rows accept a pickup or drop-off.

## Zones on this branch

| ID | Name | Active | Bounds (lng, lat) | Role |
| --- | --- | --- | --- | --- |
| `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1` | Lagos — Ikeja test zone | **yes** | 3.32–3.38, 6.58–6.63 | Primary live zone. Seeded since the original practice data. |
| `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2` | Sample restricted block | **yes** | 3.36–3.37, 6.59–6.60 | Restricted overlay inside Ikeja. |
| `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3` | Lagos — Festac configurable zone | **no** | 3.18–3.32, 6.44–6.48 | Added by `20261219130000_p1_service_zones.sql`. Fare rule `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3` is ready. |

These rectangles are development bounds, not legal neighbourhood lines.

## Passenger UI

- Default map centre, pickup, and sample landmarks use Allen Avenue / Ikeja (`canonicalPickup`, `canonicalPlaces`).
- Client checks the same rectangles before quoting or requesting, then the server checks again.
- A Festac point returns a clear “Festac is saved as a configurable zone and is not live yet” message instead of a silent dead end.
- Enabling Festac later is `update public.service_zones set active = true where id = '…aaa3'`. After that, reload the passenger app so it reads the active rows.

## How to switch later

1. Owner confirms Festac, Ikeja, or both.
2. Set `active` on the chosen `service_zones` rows. Do not edit historical migrations.
3. If both are active, a trip still needs pickup and drop-off each inside **some** active service zone; `_service_zone_id` picks the smallest covering polygon for the pickup fare rule.
