# DROP implementation progress

Canonical tracker for the 17 December 18 audit findings.  
Baseline: `main` @ `700a97e`.  
Phase 1: `cursor/phase-1-p0-security-kyc-58f9` ([PR #19](https://github.com/UiJayson/DROP/pull/19)).  
Phase 2: `cursor/phase-2-passenger-unification-8024` ([PR #20](https://github.com/UiJayson/DROP/pull/20)).  
Phase 3: `cursor/phase-3-passenger-safety-account-b63a` ([PR #21](https://github.com/UiJayson/DROP/pull/21)).  
Phase 4: `cursor/phase-4-rider-admin-ops-f273` ([PR #22](https://github.com/UiJayson/DROP/pull/22)).  
Phase 5: `cursor/phase-5-infra-performance-e6e4` ([PR #23](https://github.com/UiJayson/DROP/pull/23)).  
Phase 6: `cursor/phase-6-testing-hygiene-6620` (this branch). None of these are merged to `main`.

Go-live checklist: [`docs/remediation/release-readiness.md`](docs/remediation/release-readiness.md).  
Repo hygiene: [`docs/remediation/repo-hygiene.md`](docs/remediation/repo-hygiene.md).

Status values: **done in this stack**, **blocked on vendor**, **needs owner decision**, **documented, not executed**.

## All 17 findings

| ID    | Finding                                                     | Status                                                         | PR / migration                                                                             | Remaining external dependency                                                                                                                                                            |
| ----- | ----------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0-1  | Mocked NIN verification                                     | **done in this stack**; live vendor **blocked on vendor**      | PR #19; `20261219120000_p0_kyc_verification.sql`; `verify-nin`                             | Owner must choose Dojah, Prembly, Youverify, or another vendor and set Edge Function secrets. Until then verification stays pending / manual review.                                     |
| P0-2  | Suspended admin JWT bypass                                  | **done in this stack**                                         | PR #19; `20261219121000_p0_admin_suspension.sql`                                           | Hosted apply of the migration. Confirm active admin `profiles` rows before apply.                                                                                                        |
| P0-3  | Unrestricted `rider-documents` uploads                      | **done in this stack**                                         | PR #19; `20261219122000_p0_rider_documents_storage.sql`                                    | Hosted apply. Bucket stays private; JPEG/PNG/WebP, 8 MB.                                                                                                                                 |
| P0-4A | Production SMS OTP                                          | **blocked on vendor**                                          | PR #19; `sms-otp-readiness`; `docs/07-production-sms-otp.md`                               | Owner must choose Termii, Twilio, or another provider and configure Supabase Auth. No live SMS is claimed.                                                                               |
| P0-4B | `expire_matching()` callable by authenticated users         | **done in this stack**                                         | PR #19; `20261219123000_p0_expire_matching_grants.sql`                                     | Hosted apply. Cron / service role keep execute.                                                                                                                                          |
| P1-1  | Four passenger modes; Design v2 unwired                     | **done in this stack**                                         | PR #20                                                                                     | Default live route is Design v2 on `PassengerSession` + `BookingProvider`. `?legacy=1` keeps v1. `?prototype=v2` is a labelled demo. v1, DemoApp, and FlowPrototype remain for rollback. |
| P1-2  | Live trip missing Call, Share, Report, Rating, PIN recovery | **done in this stack**                                         | PR #21; `20261219140000_p1_passenger_safety.sql`                                           | Optional `EXPO_PUBLIC_DROP_SUPPORT_PHONE`. Masked calling is not configured; Call uses the assigned rider phone on an active trip.                                                       |
| P1-3  | Live Account / Safety / Notifications placeholder           | **done in this stack**                                         | PR #21                                                                                     | Push delivery is not claimed until device credentials exist.                                                                                                                             |
| P1-4  | Ikeja seed zone vs Festac UI                                | **done in this stack**; launch zone **needs owner decision**   | PR #20; `20261219130000_p1_service_zones.sql`; `docs/remediation/phase-2-service-zones.md` | Ikeja stays active. Festac is added inactive. Owner must confirm Ikeja, Festac, or both.                                                                                                 |
| P1-5  | Rider earnings, suspension, native GPS                      | **done in this stack**                                         | PR #22; `20261219150000_p1_rider_admin_ops.sql`                                            | Native store builds still need a device install to confirm permission prompts.                                                                                                           |
| P1-6  | Admin deploy and operations tools                           | **done in this stack**; Vercel **needs owner decision**        | PR #22; `docs/remediation/phase-4-admin-vercel.md`                                         | Owner must confirm canonical Vercel project (`drop` vs `drop-j5ro`) and domain. Live Vercel projects were not changed.                                                                   |
| P2-1  | Client-written `route_cache` distances                      | **done in this stack**                                         | PR #23; `20261219160000_p2_route_cache_hardening.sql`                                      | Hosted apply. Clients cannot execute `cache_road_distance()`.                                                                                                                            |
| P2-2  | Public OSRM demo routing                                    | **done in this stack**; live provider **needs owner decision** | PR #23; `route-proxy`; `docs/remediation/phase-5-routing-and-performance.md`               | Owner must choose a private OSRM/Valhalla URL or Google Routes and deploy `route-proxy`. Public `router.project-osrm.org` is rejected.                                                   |
| P2-3  | RLS initplan warnings and unindexed FKs                     | **done in this stack**                                         | PR #23; `20261219161000_p2_rls_initplan_fk_indexes.sql`                                    | Hosted apply, then re-run Supabase Performance Advisor on `drop-practice`.                                                                                                               |
| P2-4  | Admin security headers and server session                   | **done in this stack**                                         | PR #22                                                                                     | Preview deploy after Vercel project confirmation.                                                                                                                                        |
| P2-5  | Design tokens and duplicated assets                         | **done in this stack**                                         | PR #20 and PR #23                                                                          | Shared tokens are black/white with blue `#1D4ED8`. MapLibre worker is shared. Keke art is WebP.                                                                                          |
| P3-1  | Placeholder / missing integration tests                     | **done in this stack**                                         | Phase 6 PR                                                                                 | Mocked frontend tests are not a substitute for SQL/RLS suites `01`–`10`. Live OTP, NIN, and routing still need vendor credentials for end-to-end proof.                                  |
| P3-2  | Stale branches, PR #12, duplicate audit docs                | **documented, not executed**                                   | Phase 6; `docs/remediation/repo-hygiene.md`                                                | Owner approval is required before closing PR #12 or deleting remote branches. Historical audit files are labelled, not deleted.                                                          |

## Phase notes

### Phase 1 — P0 security and KYC

`mock_verify_nin` is removed. Onboarding stores `pending`. `is_admin()` requires an active admin profile. `rider-documents` accepts JPEG/PNG/WebP only. `expire_matching()` is revoked from `authenticated`.

### Phase 2 — Passenger unification, geography, visual direction

The default live passenger route is the unified Design v2 journey. Ikeja remains the live zone.

### Phase 3 — Passenger safety, account, and recovery

Share, report, rating, account, history, safety, and notifications read or write the signed-in passenger's rows. PIN unlock is admin-only and audited.

### Phase 4 — Rider and admin operations

Live earnings come from completed cash trips. Suspended riders cannot operate. Admin covers KYC, trips, reports, users, zones, and the audit log, with security headers and a server session gate.

### Phase 5 — Infrastructure, performance, and asset hygiene

Trusted distances are written only by `service_role`. Design v2 no longer calls the public OSRM demo. RLS policies wrap `auth.uid()`. Covering indexes exist for the 12 advisor foreign keys.

### Phase 6 — Testing, hygiene, and release readiness

Placeholder Passenger and Rider tests are replaced. CI runs the full local verification suite without production secrets. Release order, migrations, functions, and owner decisions are in `docs/remediation/release-readiness.md`.

## External dependencies

- Nigerian NIN provider choice and Edge Function secrets (`NIN_PROVIDER` plus Dojah, Prembly, or Youverify keys).
- Nigerian SMS provider choice and Supabase Auth configuration (`SMS_PROVIDER`, Termii or Twilio secrets).
- Routing provider choice and Edge Function secrets (`ROUTING_PROVIDER`, `OSRM_BASE_URL` or `GOOGLE_ROUTES_API_KEY`).
- Owner confirmation of the launch zone before Festac is activated.
- Owner confirmation of the canonical Admin Vercel project (`drop` vs `drop-j5ro`) and domain.
- Optional `EXPO_PUBLIC_DROP_SUPPORT_PHONE` in E.164 form.
- Push credentials / VAPID or native push setup before device tokens can be treated as deliverable.
- Hosted apply of the additive migrations to a staging project, then `drop-practice`, after review.
- Hosted deploy of `verify-nin`, `sms-otp-readiness`, and `route-proxy` after review.
- Masked calling remains unconfigured.

## Out of scope for this branch

Production deploys, vendor purchases, hosted migrations, closing PR #12, deleting remote branches, and merges to `main`.
