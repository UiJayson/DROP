# DROP implementation progress

Canonical tracker for the 17 December 18 audit findings.  
Baseline: `main` @ `700a97e`.  
Phase 1: `cursor/phase-1-p0-security-kyc-58f9` ([PR #19](https://github.com/UiJayson/DROP/pull/19)).  
Phase 2: `cursor/phase-2-passenger-unification-8024` ([PR #20](https://github.com/UiJayson/DROP/pull/20)).  
Phase 3: `cursor/phase-3-passenger-safety-account-b63a` ([PR #21](https://github.com/UiJayson/DROP/pull/21)).  
Phase 4: `cursor/phase-4-rider-admin-ops-f273` ([PR #22](https://github.com/UiJayson/DROP/pull/22)).  
Phase 5: `cursor/phase-5-infra-performance-e6e4` ([PR #23](https://github.com/UiJayson/DROP/pull/23)).  
Phase 6: `cursor/phase-6-testing-hygiene-6620`.  
Independent review: `cursor/independent-final-review-07aa` (this branch). None of these are merged to `main`.

Independent review write-up: [`DROP-FINAL-REVIEW.md`](DROP-FINAL-REVIEW.md).  
Fixes from that review: [`DROP-FINAL-FIXES.md`](DROP-FINAL-FIXES.md).  
Open items: [`DROP-REMAINING-ISSUES.md`](DROP-REMAINING-ISSUES.md).

Go-live checklist: [`docs/remediation/release-readiness.md`](docs/remediation/release-readiness.md).  
Repo hygiene: [`docs/remediation/repo-hygiene.md`](docs/remediation/repo-hygiene.md).

## All 17 findings after independent review

| ID    | Finding                                                     | Review status        | Notes                                                                                                           |
| ----- | ----------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------- |
| P0-1  | Mocked NIN verification                                     | **PARTIALLY FIXED**  | Mock removed. Live vendor still blocked. Manual review remains.                                                 |
| P0-2  | Suspended admin JWT bypass                                  | **VERIFIED FIXED**   | `is_admin()` uses the live active admin profile.                                                                |
| P0-3  | Unrestricted `rider-documents` uploads                      | **PARTIALLY FIXED**  | MIME required after this review. Storage still cannot sniff magic bytes.                                        |
| P0-4A | Production SMS OTP                                          | **STILL UNRESOLVED** | Blocked on vendor. Fail-closed readiness function only.                                                         |
| P0-4B | `expire_matching()` callable by authenticated users         | **VERIFIED FIXED**   | Revoked from `authenticated`.                                                                                   |
| P1-1  | Four passenger modes; Design v2 unwired                     | **VERIFIED FIXED**   | Default live route is wired v2. Rollback routes remain labelled.                                                |
| P1-2  | Live trip missing Call, Share, Report, Rating, PIN recovery | **PARTIALLY FIXED**  | Share/report/rate/unlock exist. Masked call and guaranteed support phone do not. Raise/Pass fixed in review.    |
| P1-3  | Live Account / Safety / Notifications placeholder           | **VERIFIED FIXED**   | Live screens read the signed-in account. Push is not claimed.                                                   |
| P1-4  | Ikeja seed zone vs Festac UI                                | **PARTIALLY FIXED**  | Ikeja live. Festac inactive pending owner decision.                                                             |
| P1-5  | Rider earnings, suspension, native GPS                      | **PARTIALLY FIXED**  | Live earnings and rider GPS exist. Passenger native location plugin added in review. Device install unverified. |
| P1-6  | Admin deploy and operations tools                           | **PARTIALLY FIXED**  | Ops tools exist. Vercel project/domain still an owner decision.                                                 |
| P2-1  | Client-written `route_cache` distances                      | **VERIFIED FIXED**   | Clients cannot write trusted distances.                                                                         |
| P2-2  | Public OSRM demo routing                                    | **PARTIALLY FIXED**  | Public demo rejected. Live roads need deployed `route-proxy`.                                                   |
| P2-3  | RLS initplan warnings and unindexed FKs                     | **VERIFIED FIXED**   | Local suite `10` passed. Hosted Advisor not re-run.                                                             |
| P2-4  | Admin security headers and server session                   | **PARTIALLY FIXED**  | Headers and server gate exist. CSP still allows unsafe inline/eval.                                             |
| P2-5  | Design tokens and duplicated assets                         | **PARTIALLY FIXED**  | Shared blue tokens. Legacy yellow names remain.                                                                 |
| P3-1  | Placeholder / missing integration tests                     | **PARTIALLY FIXED**  | Suites `01`–`11` and Playwright routes exist. Live vendor E2E does not.                                         |
| P3-2  | Stale branches, PR #12, duplicate audit docs                | **STILL UNRESOLVED** | Documented. Not executed without owner approval.                                                                |

P0-4 is split because SMS and `expire_matching()` are different problems. The original audit counted them as one finding.

## Final review summary

The Phase 1–6 stack closed the original admin JWT bypass, mock NIN path, `expire_matching()` grant, client route-cache writes, passenger unification, live account screens, rider earnings, admin ops tools, and RLS performance work in code. It did **not** make DROP production-ready: SMS, NIN, routing, Vercel, hosted migrations, and launch-zone confirmation are still owner/vendor blockers.

This review found additional defects the phase notes marked done: empty KYC MIME, cancel-after-failure, live Pass, missing raise/keep-looking, suspended KYC, `verify-nin` suspension skip, and trip stranding after suspension. Those confirmed defects were fixed on this branch. See `DROP-FINAL-FIXES.md`.

## External dependencies

- Nigerian NIN provider choice and Edge Function secrets.
- Nigerian SMS provider choice and Supabase Auth configuration.
- Routing provider choice and `route-proxy` secrets.
- Owner confirmation of the launch zone before Festac is activated.
- Owner confirmation of the canonical Admin Vercel project and domain.
- Optional `EXPO_PUBLIC_DROP_SUPPORT_PHONE`.
- Push credentials before device tokens can be treated as deliverable.
- Hosted apply of additive migrations, including `20261220120000_final_review_hardening.sql`.
- Hosted deploy of `verify-nin`, `sms-otp-readiness`, and `route-proxy`.
- Masked calling remains unconfigured.

## Out of scope for this branch

Production deploys, vendor purchases, hosted migrations, closing PR #12, deleting remote branches, and merges to `main`.
