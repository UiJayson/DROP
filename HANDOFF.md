# DROP — Handoff for Antigravity (26 Dec 2026)

Read this file first. The owner (Jeremiah) is not a coder: explain choices in plain language, keep docs lean, and ask before big changes.

## What DROP is
DROP is a keke-booking app for Lagos. Fares are negotiated and paid in cash. The app is web-first: it opens straight into the main screen with mock data and no sign-in barrier. The central spec is the PRD at `/Users/USER1/Downloads/UNIVERSAL-REFERENCE-WEBSITE-SYSTEM.md`, and the visual reference is https://quick-smile.vercel.app/.

## State of the code
- Repo: https://github.com/UiJayson/DROP. `main` is at `510a60d`, and all finished work is merged (PRs #26–#33).
- The only open PR is #12, which is a planning doc (no code). You can close it.
- Live site: https://uijayson.github.io/DROP/. GitHub Pages auto-deploys from `main` through `.github/workflows/passenger-pages.yml`.
- This is a pnpm monorepo:
  - `apps/passenger` is Expo + react-native-web. The current UI is in `src/v2/`, web code is in `src/web/`, and mock data is in `src/web/mock/`.
  - `apps/admin` is a Next.js app, deployed on the Vercel project `drop`.
  - `apps/rider` is the native rider app.
  - `supabase/` holds the migrations, tests, and Edge Functions (verify-nin, sms-otp-readiness, route-proxy).
- Run locally: `pnpm install`, then start the passenger app on web (Expo web serves at localhost:8081).
- Untracked local files you can ignore or tidy: `docs/cursor-implementation-prompt.md`, `docs/design-reference-system.md`, `docs/reference-audit.md`, and `drop/`.

## Design rules (agreed)
- Use plain, solid surfaces like Bolt and Uber. No glass, no blur, no transparency. The glass look was rejected.
- Colours: bg `#F5F5F5`, surface `#FFFFFF`, ink `#101010`, muted `#5C5C5C`, hairline `#E6E6E6`, button `#0D0D0D`. Use accent blue `#1F5EFF` rarely.
- Use Inter everywhere. Type scale: 28/600, 17/600, 16/500, 13. Icons are Feather.
- Keep the look minimal and Apple-like, with strong spacing and hierarchy and no generic AI look.
- There is no top header (DROP/Menu) and no global demo banner, so the map gets the full screen. Small per-screen DEMO labels stay.
- The Choose-a-keke sheet follows Bolt's layout with the 3D yellow keke image in each row.

## Hard rules
1. Never merge to `main` without Jeremiah's explicit "merge it". Work on a branch, then show screenshots.
2. Never put secrets or service-role keys in browser, Pages, or mobile builds, or in public env vars. The only exception is the Google Maps browser key, which must be referrer- and API-restricted.
3. Demo honesty: never present simulated SMS, OTP, riders, payments, trips, or calls as real.
4. Don't break the existing backend, auth, or DB. No destructive tests on production.

## Keys and services
- Google Maps: set `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (and optionally `EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID`) in a local `.env`. In CI the key comes from the GitHub secret `GOOGLE_MAPS_API_KEY`. Allowed referrers are localhost:8081, uijayson.github.io/DROP, and drop-jayson10.vercel.app. There is no Map ID yet.
- Supabase project `drop-practice` (ref `lgqmujzumzppyirtsmbm`): the 10 migrations are NOT applied yet, and the Edge Functions are not deployed.
- Vercel: `drop` builds `apps/admin`. `drop-j5ro` always fails because it has no root directory set; fix it or delete it.
- Demo login values: OTP `482913`, PIN `4821`.

## Audit: what's left (priority order)
P0 (all need the backend):
1. Make the web app run the live flow when keys exist, instead of mocks only.
2. Connect the SOS button to a real action.
3. Replace the straight-line route fallback with real routing (route-proxy).

Then:
4. Fix remaining contrast issues and improve loading speed.
5. Apply the Supabase migrations and deploy the Edge Functions to `drop-practice`.
6. Pick providers for NIN verification, SMS OTP, and routing. Pick a launch zone in Lagos.
7. Create a Google Maps Map ID for the grey styled map.
8. Clean up stale branches and close PR #12.
9. Run an accessibility check (WCAG 2.2, NN/g heuristics, Apple HIG).

## Suggested first prompt for Antigravity
"Read HANDOFF.md and the PRD. Run the passenger web app locally and confirm it matches the live site. Then propose a short plan for P0 item 1 before changing code."
