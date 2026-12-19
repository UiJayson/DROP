# DROP implementation progress

Canonical tracker for the 17 December 18 audit findings.  
Baseline: `main` @ `700a97e`. Phase 1 work lives on `cursor/phase-1-p0-security-kyc-58f9`. Phase 2 work lives on `cursor/phase-2-passenger-unification-8024` and is not merged.

Status values: **not started**, **in progress**, **blocked on vendor**, **done in this branch**, **needs owner decision**.

## Phase 1 — P0 security and KYC

| ID    | Finding                                             | Status                                                     | Notes                                                                                                                                                                                                                        |
| ----- | --------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0-1  | Mocked NIN verification                             | **done in this branch**, live vendor **blocked on vendor** | `mock_verify_nin` removed. Onboarding stores `pending`. `verify-nin` Edge Function fails closed until `NIN_PROVIDER` secrets exist. Admin approval requires `verified` or documented `manual_review`. Raw NIN is not stored. |
| P0-2  | Suspended admin JWT bypass                          | **done in this branch**                                    | `is_admin()` now requires `profiles.role = 'admin'` and `status = 'active'`. `admin_set_profile_status` records suspension in `audit_log`.                                                                                   |
| P0-3  | Unrestricted `rider-documents` uploads              | **done in this branch**                                    | Bucket MIME types JPEG/PNG/WebP, 8 MB limit kept, path/extension policies, client magic-byte checks.                                                                                                                         |
| P0-4A | Production SMS OTP                                  | **blocked on vendor**                                      | Fail-closed `sms-otp-readiness` function and `docs/07-production-sms-otp.md`. No live SMS is claimed.                                                                                                                        |
| P0-4B | `expire_matching()` callable by authenticated users | **done in this branch**                                    | `EXECUTE` revoked from `authenticated`. Cron/service role keep access. SECURITY DEFINER `search_path` inventory re-checked.                                                                                                  |

## Phase 2 — Passenger unification, geography, visual direction

| ID   | Finding                                 | Status                                                              | Notes                                                                                                                                                                                                          |
| ---- | --------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1-1 | Four passenger modes; Design v2 unwired | **done in this branch**                                             | Default live route is Design v2 on `PassengerSession` + `BookingProvider`. `?legacy=1` keeps v1. `?prototype=v2` is a labelled demo. Demo OTP is rejected in live mode. v1, DemoApp, and FlowPrototype remain. |
| P1-4 | Ikeja seed zone vs Festac UI            | **done in this branch**, launch zone still **needs owner decision** | Ikeja stays the primary active zone. Festac is added inactive/configurable. Passenger defaults, samples, and client checks match the live Ikeja polygon. See `docs/remediation/phase-2-service-zones.md`.      |
| P2-5 | Design tokens and duplicated assets     | **partial — passenger visual direction done**                       | Unified passenger UI is black/white with restrained blue `#1D4ED8`. Orange `#DE7E2B` and the old yellow accent are not used there. Rider/Admin token merge and asset dedupe stay in Phase 5.                   |

## Later phases — not started

| ID   | Finding                                                     | Status          | Notes                                                                       |
| ---- | ----------------------------------------------------------- | --------------- | --------------------------------------------------------------------------- |
| P1-2 | Live trip missing Call, Share, Report, Rating, PIN recovery | **not started** | Phase 3. Live v2 shows honest unavailable copy for Call/Share.              |
| P1-3 | Live Account / Safety / Notifications placeholder           | **not started** | Phase 3. Live Account currently offers sign-out only.                       |
| P1-5 | Rider earnings, suspension, native GPS                      | **not started** | Phase 4.                                                                    |
| P1-6 | Admin deploy and operations tools                           | **not started** | Phase 4. Vercel project/domain still unconfirmed.                           |
| P2-1 | Client-written `route_cache` distances                      | **not started** | Phase 5. `cache_road_distance` remains callable; Phase 1 did not revoke it. |
| P2-2 | Public OSRM demo routing                                    | **not started** | Phase 5. Needs routing-provider decision.                                   |
| P2-3 | RLS initplan warnings and unindexed FKs                     | **not started** | Phase 5.                                                                    |
| P2-4 | Admin security headers and server session                   | **not started** | Phase 5.                                                                    |
| P3-1 | Placeholder / missing integration tests                     | **not started** | Phase 6. Phase 2 added unit coverage for zones, flags, and the demo flow.   |
| P3-2 | Stale branches, PR #12, duplicate audit docs                | **not started** | Phase 6. No cleanup without owner approval.                                 |

## External dependencies

- Nigerian NIN provider choice and Edge Function secrets (`NIN_PROVIDER` plus Dojah, Prembly, or Youverify keys).
- Nigerian SMS provider choice and Supabase Auth configuration (`SMS_PROVIDER`, Termii or Twilio secrets).
- Owner confirmation of the launch zone before Festac is activated.
- Hosted apply of the new additive migrations to `drop-practice` after review. This branch does not push to production.

## Out of scope for this branch

Phase 3–6 product work, production deploys, vendor purchases, and merges to `main`.
