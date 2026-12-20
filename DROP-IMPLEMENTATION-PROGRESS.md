# DROP implementation progress

Canonical tracker for the 17 December 18 audit findings.  
Baseline: `main` @ `700a97e`. Phase 1 work lives on `cursor/phase-1-p0-security-kyc-58f9` and is not merged.

Status values: **not started**, **in progress**, **blocked on vendor**, **done in this branch**, **needs owner decision**.

## Phase 1 — P0 security and KYC

| ID    | Finding                                             | Status                                                     | Notes                                                                                                                                                                                                                        |
| ----- | --------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0-1  | Mocked NIN verification                             | **done in this branch**, live vendor **blocked on vendor** | `mock_verify_nin` removed. Onboarding stores `pending`. `verify-nin` Edge Function fails closed until `NIN_PROVIDER` secrets exist. Admin approval requires `verified` or documented `manual_review`. Raw NIN is not stored. |
| P0-2  | Suspended admin JWT bypass                          | **done in this branch**                                    | `is_admin()` now requires `profiles.role = 'admin'` and `status = 'active'`. `admin_set_profile_status` records suspension in `audit_log`.                                                                                   |
| P0-3  | Unrestricted `rider-documents` uploads              | **done in this branch**                                    | Bucket MIME types JPEG/PNG/WebP, 8 MB limit kept, path/extension policies, client magic-byte checks.                                                                                                                         |
| P0-4A | Production SMS OTP                                  | **blocked on vendor**                                      | Fail-closed `sms-otp-readiness` function and `docs/07-production-sms-otp.md`. No live SMS is claimed.                                                                                                                        |
| P0-4B | `expire_matching()` callable by authenticated users | **done in this branch**                                    | `EXECUTE` revoked from `authenticated`. Cron/service role keep access. SECURITY DEFINER `search_path` inventory re-checked.                                                                                                  |

## Later phases — not started

| ID   | Finding                                                     | Status                   | Notes                                                                       |
| ---- | ----------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------- |
| P1-1 | Four passenger modes; Design v2 unwired                     | **not started**          | Phase 2. Keep live v1 until v2 has feature parity.                          |
| P1-2 | Live trip missing Call, Share, Report, Rating, PIN recovery | **not started**          | Phase 3.                                                                    |
| P1-3 | Live Account / Safety / Notifications placeholder           | **not started**          | Phase 3.                                                                    |
| P1-4 | Ikeja seed zone vs Festac UI                                | **needs owner decision** | Confirm Festac, Ikeja, or both before a zone migration.                     |
| P1-5 | Rider earnings, suspension, native GPS                      | **not started**          | Phase 4.                                                                    |
| P1-6 | Admin deploy and operations tools                           | **not started**          | Phase 4. Vercel project/domain still unconfirmed.                           |
| P2-1 | Client-written `route_cache` distances                      | **not started**          | Phase 5. `cache_road_distance` remains callable; Phase 1 did not revoke it. |
| P2-2 | Public OSRM demo routing                                    | **not started**          | Phase 5. Needs routing-provider decision.                                   |
| P2-3 | RLS initplan warnings and unindexed FKs                     | **not started**          | Phase 5.                                                                    |
| P2-4 | Admin security headers and server session                   | **not started**          | Phase 5.                                                                    |
| P2-5 | Design tokens and duplicated assets                         | **needs owner decision** | Confirm black/white + blue accent and type before consolidation.            |
| P3-1 | Placeholder / missing integration tests                     | **not started**          | Phase 6. Phase 1 added SQL and unit coverage only for the P0 changes.       |
| P3-2 | Stale branches, PR #12, duplicate audit docs                | **not started**          | Phase 6. No cleanup without owner approval.                                 |

## External dependencies

- Nigerian NIN provider choice and Edge Function secrets (`NIN_PROVIDER` plus Dojah, Prembly, or Youverify keys).
- Nigerian SMS provider choice and Supabase Auth configuration (`SMS_PROVIDER`, Termii or Twilio secrets).
- Hosted apply of the new additive migrations to `drop-practice` after review. This branch does not push to production.

## Out of scope for this branch

Phase 2–6 product work, production deploys, vendor purchases, and merges to `main`.
