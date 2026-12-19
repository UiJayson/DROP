# Phase 4 — Admin Vercel configuration

This note documents how the Admin app should be deployed. It does **not** change live Vercel projects, domains, or environment values.

## Canonical app

- App: `apps/admin` (`@drop/admin`)
- Framework: Next.js
- Root directory: `apps/admin`
- Build command: `pnpm --filter @drop/admin build` from the monorepo root, or the equivalent Vercel monorepo setting with Root Directory `apps/admin`
- Output: Next.js default (`.next`)

The December 18 audit found two Vercel projects, `drop` and `drop-j5ro`, both with `rootDirectory` unset and no environment keys. Keep both projects until the owner confirms which one owns the Admin domain. Do not delete `drop-j5ro` from this branch.

## Required environment variables

Public (browser) values only:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Optional:

- `NEXT_PUBLIC_SENTRY_DSN`

Never put `SUPABASE_SERVICE_ROLE_KEY`, NIN provider secrets, or SMS provider secrets in a `NEXT_PUBLIC_` variable.

## Preview first

1. Set Root Directory to `apps/admin`.
2. Add the public Supabase URL and anon key for a non-production project.
3. Deploy a Preview.
4. Confirm `/login` is reachable, `/kyc` redirects signed-out users, and an active admin can open KYC, trips, reports, users, zones, and the audit log.
5. Change the production domain only after owner approval.

## Security headers

`apps/admin/next.config.ts` sends:

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` with camera, microphone, geolocation, payment, and USB disabled
- `Strict-Transport-Security: max-age=63072000` without `includeSubDomains`
- A Content Security Policy that allows this origin, inline Next.js scripts/styles, and `https://*.supabase.co` / `wss://*.supabase.co`

HSTS `includeSubDomains` stays off until every relevant subdomain is confirmed HTTPS.
