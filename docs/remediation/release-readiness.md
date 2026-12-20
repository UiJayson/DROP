# Release readiness and go-live checklist

This note is for the owner. It does **not** merge pull requests, apply hosted migrations, deploy Edge Functions, or change Vercel or Supabase.

Canonical status for all 17 audit findings: [`DROP-IMPLEMENTATION-PROGRESS.md`](../../DROP-IMPLEMENTATION-PROGRESS.md).

Phase 6 code lives on `cursor/phase-6-testing-hygiene-6620` and is reviewed against `cursor/phase-5-infra-performance-e6e4`. Do not merge any of these branches to `main` until the owner approves.

## 1. Merge order

Merge only after each pull request is reviewed. Keep the stacked bases so each diff stays small.

1. [PR #19](https://github.com/UiJayson/DROP/pull/19) — Phase 1 P0 security and KYC (`cursor/phase-1-p0-security-kyc-58f9` → `main`)
2. [PR #20](https://github.com/UiJayson/DROP/pull/20) — Phase 2 passenger unification (`cursor/phase-2-passenger-unification-8024` → Phase 1)
3. [PR #21](https://github.com/UiJayson/DROP/pull/21) — Phase 3 passenger safety and account (`cursor/phase-3-passenger-safety-account-b63a` → Phase 2)
4. [PR #22](https://github.com/UiJayson/DROP/pull/22) — Phase 4 rider and admin operations (`cursor/phase-4-rider-admin-ops-f273` → Phase 3)
5. [PR #23](https://github.com/UiJayson/DROP/pull/23) — Phase 5 routing, headers already landed in Phase 4, RLS performance (`cursor/phase-5-infra-performance-e6e4` → Phase 4)
6. Phase 6 pull request — testing, CI, and this checklist (`cursor/phase-6-testing-hygiene-6620` → Phase 5)

After the stack lands, `main` still needs a separate owner decision before a production cutover.

## 2. Additive migrations

Apply these **in this order** to a staging or other non-production Supabase project first. Confirm the SQL tests, then apply the same files to `drop-practice`. Do **not** re-run the older November migrations on a hosted project that already has them. Hosted `drop-practice` migration timestamps already differ from the repo filenames.

Repo files added after the original practice schema:

1. `supabase/migrations/20261219120000_p0_kyc_verification.sql`
2. `supabase/migrations/20261219121000_p0_admin_suspension.sql`
3. `supabase/migrations/20261219122000_p0_rider_documents_storage.sql`
4. `supabase/migrations/20261219123000_p0_expire_matching_grants.sql`
5. `supabase/migrations/20261219130000_p1_service_zones.sql`
6. `supabase/migrations/20261219140000_p1_passenger_safety.sql`
7. `supabase/migrations/20261219150000_p1_rider_admin_ops.sql`
8. `supabase/migrations/20261219160000_p2_route_cache_hardening.sql`
9. `supabase/migrations/20261219161000_p2_rls_initplan_fk_indexes.sql`
10. `supabase/migrations/20261220120000_final_review_hardening.sql`

Phase 6 adds no migration. The independent review adds the tenth additive file.

Local check, on the database on your computer only:

```bash
pnpm db:up
pnpm db:apply
```

That command applies every repo migration, the seed, and SQL suites `01`–`10`.

## 3. Edge Functions and secrets

Deploy these functions only after the matching migrations are on the target project, and only after owner approval:

| Function | Purpose | Fails closed when |
| --- | --- | --- |
| `verify-nin` | Server-side NIN check | `NIN_PROVIDER` and the matching vendor secrets are missing |
| `sms-otp-readiness` | Reports whether SMS secrets exist. Never sends a text. | `SMS_PROVIDER` and Termii or Twilio secrets are missing |
| `route-proxy` | Trusted road route and distance | `ROUTING_PROVIDER` is unset; returns an honest straight-line fallback |

Server-only secrets. Never put these in `EXPO_PUBLIC_`, `NEXT_PUBLIC_`, GitHub Pages, or a phone build:

- `SUPABASE_SERVICE_ROLE_KEY`
- `NIN_PROVIDER` plus `DOJAH_APP_ID` / `DOJAH_SECRET_KEY`, or `PREMBLY_API_KEY` / `PREMBLY_APP_ID`, or `YOUVERIFY_API_KEY`
- `SMS_PROVIDER` plus `TERMII_API_KEY`, or `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN`
- `ROUTING_PROVIDER` plus `OSRM_BASE_URL` (and optional `OSRM_API_KEY`), or `GOOGLE_ROUTES_API_KEY`

Public client values, still protected by RLS:

- Passenger / rider: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- Admin: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Optional:

- `EXPO_PUBLIC_DROP_SUPPORT_PHONE` in E.164 form
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` for Places search only
- Sentry DSNs

Do **not** point `OSRM_BASE_URL` at `router.project-osrm.org`.

## 4. Owner decisions still required before public launch

1. **NIN provider** — Dojah, Prembly, Youverify, or another reviewed vendor, plus Edge Function secrets.
2. **SMS OTP provider** — Termii, Twilio, or another Supabase-compatible Nigerian SMS provider, configured in Supabase Auth.
3. **Routing provider** — a private OSRM/Valhalla base URL, or Google Routes, plus `route-proxy` secrets.
4. **Launch zone** — Ikeja stays the live seeded zone. Festac is present and inactive. Confirm Ikeja, Festac, or both before changing `service_zones.active`.
5. **Canonical Admin Vercel project and domain** — `drop` vs `drop-j5ro`. Keep both until domains, env, and traffic are checked. See `docs/remediation/phase-4-admin-vercel.md`.

Also still open:

- Support phone for PIN lockout and missing rider numbers
- Push / VAPID credentials before device tokens can be treated as deliverable
- Masked calling; live Call currently opens the assigned rider's real number during an active trip
- Hosted apply of the nine additive migrations
- Hosted deploy of the three Edge Functions

## 5. What this repository will not do without explicit approval

- Merge to `main`
- Apply migrations to live `drop-practice`
- Deploy Edge Functions or Vercel production
- Close [PR #12](https://github.com/UiJayson/DROP/pull/12)
- Delete remote branches

Stale branches and PR #12 are listed in [`repo-hygiene.md`](./repo-hygiene.md).
