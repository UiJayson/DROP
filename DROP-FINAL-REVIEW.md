# DROP final independent review

**Reviewer stance:** independent. Passing tests were treated as necessary, not sufficient.  
**Baseline reviewed:** `cursor/phase-6-testing-hygiene-6620` @ `3622920` (PRs #19–#24 stacked, not merged to `main`).  
**Review branch:** `cursor/independent-final-review-07aa`.  
**Hosted systems:** not touched. No merge to `main`. No production deploy. No `drop-practice` or Vercel writes.

This review inspected the current code, SQL, and local verification runs. Phase progress notes were not taken as proof.

## Six-perspective findings

### A. Security and data integrity

What holds:

- `public.is_admin()` now requires `profiles.role = 'admin'` and `profiles.status = 'active'`. A stale JWT `app_metadata.role` no longer grants admin access.
- `mock_verify_nin` is gone. Onboarding stores `pending`. Approval requires `verified` or documented `manual_review`.
- `expire_matching()` is revoked from `authenticated`. Cron / `service_role` keep execute.
- Clients cannot execute `cache_road_distance()`. Trusted distances are `service_role` only.
- Share tokens omit PIN, phone, fare, and passenger identity.

What did not hold on the Phase 6 tip, and was corrected on this branch:

- Storage RLS still accepted KYC uploads with missing MIME metadata.
- Suspended accounts could still call `submit_rider_onboarding`.
- `verify-nin` authenticated the JWT and skipped `profiles.status`.
- Suspension blocked every live-trip RPC, including location, cancel, and complete, which could strand a passenger.

Remaining:

- Storage still cannot inspect magic bytes. The official client sniffs JPEG/PNG/WebP; a raw Storage API caller is limited by path + declared MIME.
- NIN vendor adapters trust provider JSON shape. Live vendor credentials are unset, so verification stays pending / manual review.
- Admin `manual_review` remains an intentional KYC exception.
- `_rate_limit` is still best-effort.

### B. Passenger experience

Default live route is Design v2 on `PassengerSession` + `BookingProvider`. Demo OTP is rejected on the live path. Account, history, safety, notifications, share, report, and rating are wired.

Dead ends found on the Phase 6 tip, corrected here:

- Cancel cleared local request state even when `cancel_request` failed.
- Live **Pass** did not hide the offer.
- Live finding/offers had no raise-fare or keep-looking actions.

Still open:

- `?legacy=1` rollback trip UI still lacks Call / Share / Report / Rating.
- Pickup outside the live zone can jump to Allen Avenue with a notice; the request stays blocked until confirm.
- Call uses the assigned rider number. Masked calling is not configured.
- Support phone is optional (`EXPO_PUBLIC_DROP_SUPPORT_PHONE`).

### C. Rider experience

Live earnings come from `list_rider_earnings()`. Demo totals stay labelled preview. `profiles.status = 'suspended'` blocks the rider shell. Native `expo-location` is configured. Failed GPS does not invent a sample pin.

Corrected here: a suspended rider on an open trip can still share location and cancel/complete that trip. New matching stays blocked.

Still open: a rider can remain toggled online while periodic pings fail; the home screen shows the error, matching simply goes stale. Native permission prompts were not exercised on a physical device in this review.

### D. Admin operations

Ops routes cover KYC, trips, PIN unlock, reports, users, zones, fares, and audit. Server layout + proxy gate admin pages. Security headers are present.

Corrected here: PIN unlock reason is per trip, not one shared textarea.

Still open: CSP allows `'unsafe-inline'` and `'unsafe-eval'`. Vercel projects were not configured or deployed. Admin cannot cancel a stuck trip from the trips panel; unlock and suspend are the live tools.

### E. Technical reliability

Local Postgres 17 applied migrations, seed, and SQL suites `01`–`11`. Passenger web export and admin build succeeded without production secrets.

Still open:

- Live routing needs deployed `route-proxy` plus a private provider. Until then the map falls back to a labelled straight line.
- GitHub Pages still exports with empty Supabase keys and opens the labelled demo.
- Hosted migration timestamps on `drop-practice` still differ from repo filenames. Apply only the additive `20261219*` / `20261220*` files.

### F. UI/UX and product quality

Live tokens are black/white with `#1D4ED8`. Tests reject `#DE7E2B` and `#FFE14A` as chrome. Playwright rendered the labelled demo at 390×844, 768×1024, and 1280×800 without horizontal overflow.

Still open: legacy component names (`yellowMetallic`, `accent="yellow"`) now resolve to blue. Historical design docs still mention orange; `docs/design-v2/tokens.md` now labels that history. Demo, prototype, v1, and live v2 still coexist for rollback.

## Original 17 findings

| ID   | Classification       | Evidence                                                                                                                         |
| ---- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| P0-1 | **PARTIALLY FIXED**  | Mock removed; live NIN vendor unset; `manual_review` remains.                                                                    |
| P0-2 | **VERIFIED FIXED**   | `is_admin()` reads the live active admin profile. Suite `06`.                                                                    |
| P0-3 | **PARTIALLY FIXED**  | Bucket MIME + path checks exist. Empty MIME was still accepted until this review. Magic-byte checks remain client-side.          |
| P0-4 | **PARTIALLY FIXED**  | `expire_matching()` grant fixed. SMS OTP still blocked on vendor.                                                                |
| P1-1 | **VERIFIED FIXED**   | Default live path is wired Design v2. Demo/legacy remain labelled rollback routes.                                               |
| P1-2 | **PARTIALLY FIXED**  | Share/report/rate/PIN lockout exist. Masked call and guaranteed support phone do not. Raise/Pass gaps closed in this review.     |
| P1-3 | **VERIFIED FIXED**   | Live Account/History/Safety/Notifications read the signed-in user. Push is honestly unconfigured.                                |
| P1-4 | **PARTIALLY FIXED**  | Ikeja live, Festac present and inactive. Owner must confirm launch zone.                                                         |
| P1-5 | **PARTIALLY FIXED**  | Live earnings, suspension UI, rider GPS exist. Passenger native location plugin added in this review. Device install not proven. |
| P1-6 | **PARTIALLY FIXED**  | Ops tools exist in repo. Vercel project/domain still an owner decision.                                                          |
| P2-1 | **VERIFIED FIXED**   | Clients cannot write `route_cache`. Suite `10`.                                                                                  |
| P2-2 | **PARTIALLY FIXED**  | Public OSRM demo is rejected. Live road routes need deployed `route-proxy`.                                                      |
| P2-3 | **VERIFIED FIXED**   | Initplan wrappers and 12 FK indexes. Suite `10`. Hosted Advisor not re-run.                                                      |
| P2-4 | **PARTIALLY FIXED**  | Headers and server session gate exist. CSP still allows unsafe inline/eval.                                                      |
| P2-5 | **PARTIALLY FIXED**  | Shared blue tokens and WebP/worker cleanup landed. Legacy yellow names remain.                                                   |
| P3-1 | **PARTIALLY FIXED**  | Placeholder tests replaced; SQL `01`–`11` and Playwright routes exist. No live OTP/NIN/routing E2E without vendors.              |
| P3-2 | **STILL UNRESOLVED** | Branch/PR cleanup documented, not executed, pending owner approval.                                                              |

**Count:** 5 verified fixed, 11 partially fixed, 1 still unresolved, 0 regressions introduced by Phases 1–6 that remain after this review, 0 no longer applicable.

## New issues discovered in this review

1. **P0** — KYC storage accepted missing MIME metadata. Fixed.
2. **P1** — Request cancel cleared UI after RPC failure. Fixed.
3. **P1** — Live Pass did not hide offers. Fixed.
4. **P1** — Live search lacked raise / keep looking. Fixed.
5. **P1** — Suspended accounts could submit KYC. Fixed.
6. **P1** — `verify-nin` ignored suspension. Fixed.
7. **P1** — Suspension stranded open trips. Fixed with `_require_trip_actor()`.
8. **P1** — Passenger native builds lacked `expo-location`. Fixed in config; device prompt unverified.
9. **P2** — Search extras dropped canonical Ikeja places and reused pickup coordinates. Fixed.
10. **P2** — Live Call/Share modal copy still said the actions were disconnected. Fixed.
11. **P2** — Admin PIN unlock shared one reason field across trips. Fixed.
12. **P2** — `apply-database.sh` ignored pgTAP plan mismatches. Fixed.
13. **P2** — Rider can stay online after ping failure. Remaining.
14. **P2** — Pickup fallback to Allen is easy to miss. Remaining.
15. **P3** — Historical design docs still describe orange. Labelled, not rewritten.
16. **P3** — Duplicate passenger modes remain for rollback. Remaining by design.

## Verification executed

See `DROP-FINAL-FIXES.md` for commands and results.
