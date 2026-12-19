# Phase 5 — routing, fare integrity, and performance

This branch does not deploy Edge Functions or apply migrations to hosted Supabase.

## Route cache

Authenticated clients can no longer execute `cache_road_distance()`. The routing proxy stores a provider distance through `cache_trusted_road_distance()`, which only `service_role` can call. `fare_quote()` still falls back to the straight-line estimate (`distance × 1.4`) when no fresh trusted cache row exists.

## Routing proxy

`supabase/functions/route-proxy` requires a signed-in user, validates Lagos bounds, and calls a configured provider:

- `ROUTING_PROVIDER=osrm` plus `OSRM_BASE_URL` (and optional `OSRM_API_KEY`)
- `ROUTING_PROVIDER=google` plus `GOOGLE_ROUTES_API_KEY`

The public demo server `router.project-osrm.org` is rejected. When the provider is unset or fails, the function returns a straight-line fallback labelled as such. Design v2 draws that fallback only as `kind: 'straight'`.

Hosted apply of the new migrations and deployment of `route-proxy` still need owner approval. No routing vendor is purchased by this branch.

## Performance

RLS policies wrap `auth.uid()` as `(select auth.uid())`. Covering indexes were added for the twelve foreign keys named in the audit and Phase 0 revalidation.
