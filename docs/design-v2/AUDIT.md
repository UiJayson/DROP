# DROP UI audit — design v2

> **Archived design history (6 Dec 2026).** This file is kept for the Design v2 handoff. It is not the current product status. Read [`DROP-IMPLEMENTATION-PROGRESS.md`](../../DROP-IMPLEMENTATION-PROGRESS.md). The labelled demo remains at `?prototype=v2`. The default live passenger route is the unified app.

**6 Dec 2026, Africa/Lagos (WAT).** Handoff so Fuso (Grok Build) or Cursor can continue the UI work without re-discovering the state of the project.

Source of truth: branch `cursor/design-v2-prototype-45f5`, [PR #17](https://github.com/UiJayson/DROP/pull/17) (open, **not merged**). This audit was written against head `359b256d416c635e97d24e95480b6f2cd046827c`.

Read first: `docs/design-v2/analysis.md`, `docs/design-v2/refinement-log.md`, `docs/design-v2/tokens.md`, `apps/passenger/src/v2/tokens.ts`. Booking flow on production is in `docs/user-flow.md` on `main`.

---

## 1. Where we are

DROP is a Keke (tricycle) booking app for Nigeria, launching in Lagos / Festac. Fares are negotiated inDrive-style and paid in cash. Repo: https://github.com/UiJayson/DROP. Live site: https://uijayson.github.io/DROP/ (GitHub Pages, deploys on merge to `main`).

**Production (`main`)** is the current black-and-yellow passenger app. [PR #16](https://github.com/UiJayson/DROP/pull/16) (navigation and `docs/user-flow.md`) is already merged as `b69b0d1`. Opening the live site without a flag shows that app.

**The new look is a separate prototype.** It lives in `apps/passenger/src/v2/`, is lazy-loaded, and only appears when the address has `?prototype=v2`. The default bundle is unchanged. The older side-by-side demo is still `?preview=prototype`.

**PR #17 is not merged**, so https://uijayson.github.io/DROP/?prototype=v2 is not live yet. After a merge, that link will show the new screens; the normal address will still show today’s app. Do not merge until Jeremiah says so.

Five refinement rounds plus a final spacing pass are logged in `docs/design-v2/refinement-log.md`. Playwright ran the full booking path at 360, 390, and 430. The remaining work is visual closeness to the references, not a broken flow.

---

## 2. Design direction

Replicate the references closely. Not “inspired by”.

Two families, used together, not mixed into a third look:

- **ZEOVA** (Orbix Studio) is the booking system: map, bottom sheet, time wheel, ride list, pickup pin.
- **Ride Sharing Booking App** is the entry and home: onboarding, Ride / Schedule cards, search card, option cards, radar, tab bar, and the single orange accent.

Palette: white base, black primary buttons, one restrained orange accent `#DE7E2B`. No DROP yellow in the chrome (`#FFE14A` stays off). Yellow may appear only inside the keke photograph, because that is the vehicle.

Type: **Bricolage Grotesque** via `v2Font.family` in `apps/passenger/src/v2/tokens.ts` (Round 8; earlier rounds used Plus Jakarta Sans). One family across every screen, heading, paragraph, button, nav item, input and label, matching the live app's voice. The type scale lives in `v2Type`; no screen sets its own family.

Map: MapLibre + OpenFreeMap, styled warm and light like ZEOVA (not a pale-blue consumer map). Routes come from public OSRM and should follow the streets. Fallback is a straight line only if routing fails.

DROP adaptations that must stay (these are product, not missed copies):

- The vehicle is a keke, not a car.
- Fares are negotiated: ₦50 stepper and a suggested range.
- Payment is cash only; the cash sheet says the app does not charge a card.
- Copy is Festac / Lagos. Every simulated step must say it is a sample.
- Services other than keke are not invented as working products.

---

## 3. Screen-by-screen status

Status is against the latest prototype screenshots (`proto-*.png` and `compare.png`, 4 Dec 2026) and the Dribbble frames in `docs/design-v2/reference/`. “Close” means the layout matches; remaining map or copy gaps are listed.

| Screen | Status | vs reference | Gaps |
| --- | --- | --- | --- |
| Welcome | Done | Close to rideshare onboarding | Keke photo and Lagos copy are correct adaptations. Orange “Lagos” + black button with orange chevron orb match the idea. |
| Phone | Done | No close frame | Demo honesty: no text is sent; the code is shown on screen. Keep it that way. |
| OTP | Done | No close frame | Same honesty rule. PIN cells are the prototype grotesque, not Geist Mono. |
| Home | Done | Close to rideshare home | Ride / Schedule cards and outline chips are in place. Sheet is tall, so the map strip is short and nearby kekes look bunched. Three tabs (Home, Trips, Account), not the reference’s four. |
| Search | Done | Close to rideshare search | Pickup / destination labels and the vertical black-to-orange connector are in place. |
| Pickup | Done | Close to ZEOVA “Confirm pickup” | Black “Pickup here” bubble, dashed walk line, white puck. Sheet still has a landmark field and coordinates (needed for demo / tests). Map is quieter than the reference. |
| Choose | Done | Close to ZEOVA “Choose a ride” | Flat list, Faster badge, cash row, black Reserve button. Fare stepper is a DROP feature. Route is flat black and can start a few pixels off the red origin marker. Map quieter than ZEOVA. |
| Schedule | Done, tightened in the final pass | Close to ZEOVA “Schedule your ride” | Wheel, black “Pickup at” pill, peach→yellow banner, and Next button now sit close together. The map behind the sheet shows only a puck — ZEOVA’s schedule frame also shows the route and both markers. Map quieter. |
| Finding | Done | Loose match to rideshare radar | Honesty line (“Nobody is being called.”) and “See sample offers” hook stay. Radar is soft peach rings, not a hard orange disc. Camera can still show empty land south of the Lagos–Badagry Expressway. |
| Offers | Done | No close frame | Sample offers only. Must not look like real riders. |
| Trip | Done | No close frame | Boarding PIN, call, and share must stay honest (no real call or link). |
| Cash | Done | No close frame | Cash-only copy. Must not say a card was charged or that money moved. |
| Rate | Done | No close frame | One short honesty line. Do not headline a demo trip as simply “Paid”. |
| Trips | Done | No close frame | History of the sample trip. |
| Account | Done | No close frame | Includes a demo note. |
| Rider | Home only | No close frame | Online state, passengers already aboard, a sample request that is not sent. Not a full rider trip. Out of scope unless Jeremiah asks. |

---

## 4. Known remaining gaps

Fix these next, in one focused pass. Do not open a long polish loop.

1. **Festac map is quieter than ZEOVA’s** — fewer street labels and places, even with the same style rules. OpenFreeMap coverage in Festac is thinner than the dense city in the frames. Add what the tiles support (more labels / POIs), then stop. Do not fake a foreign city.
2. **Route can start a few pixels off the red origin marker.** The line should begin on the marker.
3. **Route is a flat black stroke.** ZEOVA fades red → black along the line. Worth doing if it can be done cleanly on the MapLibre / OSRM line; skip a messy workaround.
4. **Finding screen can show empty land south of the expressway.** Keep that land out of view (camera / padding / max zoom), without covering the route or the radar.
5. **Schedule map** should show the route and both markers, as in the ZEOVA schedule frame, not only the location puck.
6. **Home map strip is short**, so kekes read smaller and more bunched than the reference fleet. Only change sheet height if the booking controls still fit at 360pt width.
7. **Finding radar** is a soft peach wash, not the reference’s large hard orange disc. Optional; honesty copy stays.
8. **Kept on purpose** (do not “fix” these to match the car apps): three tabs, cash copy, ₦50 fare stepper, landmark field, and demo test hooks (`v2-landmark`, `v2-pickup-coord`, `v2-route-kind`, `v2-see-offers`).
9. **Rider app** in this prototype is a home screen only.

Production honesty issues from an older audit (demo SMS wording, “Verified” riders, service-worker cache, hard-coded recent trips) are about the **live** app, not this prototype. Do not start those fixes in this branch unless Jeremiah asks.

---

## 5. Rules

- Do not touch production screens or `@drop/ui-tokens`. Work only in `apps/passenger/src/v2/` and `docs/design-v2/`.
- Never merge to `main` without Jeremiah’s explicit approval.
- Demo honesty: never present simulated SMS, riders, payments, or calls as real.
- No secrets in the GitHub Pages build.
- After each change, run the full booking flow with Playwright at 360 / 390 / 430. Do not approve on screenshots alone. A broken booking flow is a failure even if the pictures look good.
- Prefer one focused pass over open-ended loops. Jeremiah is watching token use.
- Vercel project `drop-j5ro` fails on every push. It is a known, ignorable secondary project. Do not spend time on it. GitHub Pages is the deploy that matters.
- Speak in short, warm, plain language if you write for Jeremiah. He is not technical.

---

## 6. References

Images in this folder (copy of the design set):

| File | What it is |
| --- | --- |
| `docs/design-v2/reference/zeova-three-screens.png` | ZEOVA: Schedule, Choose a ride, Confirm pickup (three frames) |
| `docs/design-v2/reference/zeova-schedule.png` | ZEOVA: Schedule your ride, close-up |
| `docs/design-v2/reference/zeova-hires.png` | ZEOVA: higher-res board |
| `docs/design-v2/reference/rideshare-white.png` | Ride Sharing Booking App: onboarding, home, search, ride details, finding |
| `docs/design-v2/reference/rideshare-orange.png` | Same family, orange-accent frames |
| `docs/design-v2/reference/rideshare-hires.jpg` | Same family, higher-res board |

Shot pages:

- ZEOVA by Orbix Studio — [Schedule / pickup flow on Dribbble](https://dribbble.com/shots/27110343-ZEVOA-All-in-One-Super-App-Schedule-Pickup-Flow-Update). Also listed on [Muzli](https://me.muz.li/orbix-studio/ride-booking-app-ui-ux-design-map-based-pickup-flow).
- Ride Sharing Booking App — onboarding headline “Your City, One Tap Away”; white UI, black buttons, orange accent. The exact Dribbble shot URL was not confirmed (Dribbble blocks automated fetches). Use the three `rideshare-*` files above as the source of truth.

Do not mix in the older **Anywhere Ride** shot by Mohammad Ali ([Dribbble](https://dribbble.com/shots/27055060-Anywhere-Ride-Mobile-App-Design)). That was an earlier map-plan reference. Design v2 follows ZEOVA + the white/orange rideshare boards only.

Latest prototype screenshots (not in this repo): `proto-welcome.png`, `proto-phone.png`, `proto-otp.png`, `proto-home.png`, `proto-search.png`, `proto-pickup.png`, `proto-choose.png`, `proto-schedule.png`, `proto-finding.png`, `proto-offers.png`, `proto-trip.png`, `proto-cash.png`, `proto-rate.png`, `proto-trips.png`, `proto-account.png`, `proto-rider.png`, and `compare.png`.

---

## 7. Ready-to-paste handoff prompt

```
Continue the DROP design v2 prototype on branch cursor/design-v2-prototype-45f5 (PR #17, do not merge).

Read docs/design-v2/AUDIT.md first, then docs/design-v2/analysis.md, docs/design-v2/refinement-log.md, and apps/passenger/src/v2/tokens.ts. Reference images are in docs/design-v2/reference/. The prototype lives in apps/passenger/src/v2/ and only shows at ?prototype=v2 — do not touch production screens or @drop/ui-tokens.

Replicate the ZEOVA and Ride Sharing Booking App frames closely, not “inspired by”. White base, black buttons, one orange accent (#DE7E2B). Font is Bricolage Grotesque (v2Font.family). Map is MapLibre + OpenFreeMap; routes use public OSRM.

Fix, in one focused pass:
1) start the route line exactly on the red pickup marker,
2) fade the route from red to black like the ZEOVA reference, if you can do it cleanly,
3) keep empty land south of the Lagos–Badagry Expressway out of view on the finding screen,
4) make the Festac map a bit busier with more street labels and places (do not fake a foreign city),
5) on the Schedule map, show the route and both markers as in the ZEOVA schedule frame.

Keep DROP product choices: three tabs, cash copy, ₦50 fare stepper, keke vehicle, landmark field, and demo test hooks (v2-landmark, v2-pickup-coord, v2-route-kind, v2-see-offers). Every simulated SMS, rider, payment, or call must stay clearly a demo. No secrets in the Pages build.

Test the full booking flow with Playwright at 360, 390, and 430 after the change. Do not approve on screenshots alone. Ignore Vercel drop-j5ro failures. Do not merge to main.
```
