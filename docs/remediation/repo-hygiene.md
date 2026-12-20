# Repository hygiene note

Phase 6 records stale remotes and duplicate audit files. It does **not** delete branches, close pull requests, or remove documents.

Canonical status: [`DROP-IMPLEMENTATION-PROGRESS.md`](../../DROP-IMPLEMENTATION-PROGRESS.md).  
Go-live order: [`release-readiness.md`](./release-readiness.md).

## Duplicate and historical audit documents

These files stay in the repo. They are historical snapshots, not the current status.

| File | What it is | How to treat it |
| --- | --- | --- |
| `audit.md` | 8 Nov 2026 connected-testing audit | Archived. Read `DROP-IMPLEMENTATION-PROGRESS.md` for current status. |
| `docs/design-v2/AUDIT.md` | 6 Dec 2026 Design v2 UI handoff | Archived design history. Design v2 is now the labelled demo at `?prototype=v2`; the default live route is the unified passenger app. |
| `DROP-AUDIT-REPORT.md` | 18 Dec 2026 comprehensive audit, if present in a working copy | Snapshot of `main` @ `700a97e`. Later phases changed the product. |
| `PHASE-0-REVALIDATION.md` | 19 Dec 2026 revalidation | Snapshot taken before Phase 1. |

## Open pull request #12

[PR #12](https://github.com/UiJayson/DROP/pull/12) (`cursor/map-plan-7759` → `main`) is still open. It is a planning-only change: `docs/06-map-plan.md`, Anywhere Ride reference images, and credit lines.

Those files are **not** on current `main` or on the Phase 5 branch. Later merged work shipped a MapLibre passenger map, so the product direction in PR #12 is largely superseded, but the planning files themselves are unique. Close PR #12 only after the owner confirms those files are not needed.

## Remote branches

`main` is the default branch. The Phase 1–5 remediation branches are active review branches and must stay until their pull requests are merged or closed by the owner:

- `cursor/phase-1-p0-security-kyc-58f9` (PR #19)
- `cursor/phase-2-passenger-unification-8024` (PR #20)
- `cursor/phase-3-passenger-safety-account-b63a` (PR #21)
- `cursor/phase-4-rider-admin-ops-f273` (PR #22)
- `cursor/phase-5-infra-performance-e6e4` (PR #23)

These older remotes correspond to already-merged PRs #1–#11 and #13–#18. They look unused, but Phase 6 does not delete them. The owner can prune a branch only after confirming it is merged and not used by a deploy or another agent:

- `cursor/m0-project-setup-6279`
- `cursor/m1-clickable-prototype-99ac`
- `cursor/m2-auth-rider-onboarding-489b`
- `cursor/m3-booking-core-0822`
- `cursor/hosted-migration-fixes-6bee`
- `cursor/m4-live-trip-7759`
- `cursor/drop-dark-ui-7759`
- `cursor/connected-test-fixes-7759`
- `cursor/passenger-pwa-7759`
- `cursor/vanta-ride-ui-7759`
- `cursor/keke-placement-yellow-7759`
- `cursor/map-plan-7759` (still the head of open PR #12)
- `cursor/map-flat-7759`
- `cursor/demo-honesty-pwa-5560`
- `design/unslop`
- `cursor/nav-flow-audit-fix-49d5`
- `cursor/design-v2-prototype-45f5`
- `cursor/first-wave-ui`

`cursor/demo-honesty-syne` is also on the remote and was not the head of a merged PR in the Phase 0 list. Leave it until the owner inspects it.

## What Phase 6 changed in the repo

- Replaced the Passenger and Rider placeholder tests with live-flow coverage.
- Expanded Admin, API-client, and Playwright checks.
- Made CI run lint, typecheck, unit/integration tests, format, Postgres 17 SQL suites `01`–`10`, passenger web export, Playwright, and the Admin Next.js build, without production secrets.
- Labelled the historical audit files and pointed README at the canonical progress document.
