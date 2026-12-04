# DROP design v2 — what was built

This is a separate preview. The live passenger app, its colours, its screens, and its booking logic are unchanged. Open the preview only with the flag below. Without that flag, DROP looks as it does today.

## How to open it

After this pull request is merged, the preview is on GitHub Pages at:

https://uijayson.github.io/DROP/?prototype=v2

The Pages workflow deploys from `main` only, so the link stays on the current app until this is merged. Merging does not change what people see at the normal address. The new screens load only when `prototype=v2` is in the address.

Locally, export or run the passenger web app and open `/?prototype=v2`. The older side-by-side demo is still `/?preview=prototype`.

## What you can click through

A sample Festac trip, in the new look:

1. Welcome
2. Phone number, then a demo code (the code is on the screen, because no text is sent)
3. Home: where to, ride now, schedule, recent places
4. Search, including a place keke does not serve
5. Confirm pickup: drag the map under “Pickup here”
6. Choose a keke, move the fare by ₦50, cash note
7. Schedule: wheel for day, hour, minute, and am/pm
8. Finding riders, with a radar pulse
9. Sample offers: accept or pass
10. Rider assigned: boarding PIN, call and share (neither places a call nor sends a link)
11. Sample cash confirmation, then a rating
12. Trips, account, and a rider home (online, passengers already aboard, a sample request that is not sent)

Every one of those steps says it is a demo. Nothing is texted, booked, paid, or called.

## Font

The reference apps use a plain, even sans. Bricolage Grotesque, which DROP uses today, is a more characterful display face. It does not match these frames.

The preview uses **Plus Jakarta Sans** for everything. That choice is one token, `v2Font.family`, in `apps/passenger/src/v2/tokens.ts`. The four weights are files of that same family. The live app still loads Bricolage Grotesque and Geist Mono, and the preview does not change those files.

## Tests

Playwright ran the whole booking path at 360×780, 390×844, and 430×932. It checked the phone and the demo code, back, sheets, tabs, the fare stepper, map zoom, locate, a map drag that moves the pickup pin, and a driving route that follows roads (OSRM, with a straight line only if that fails). Screenshots of every preview screen at 390×844 are in the review artifacts (`proto-*.png`), with `compare.png` beside the ZEOVA frames.

`pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm format:check` passed. The default route still shows the current “Where to?” sign-in, and `?preview=prototype` still shows the older demo. The new screens are a separate script that the browser fetches only when the flag is present.

## Known gaps

- Festac’s OpenStreetMap coverage is thinner than the dense Jakarta city in the ZEOVA frames, so fewer POIs appear even with the same style rules. Long destinations (e.g. Alaba) still force a wider camera; the preview booking path uses a nearer Festac drop so streets stay readable.
- The rider screen is a home only. It does not play out a full rider trip.
- The schedule wheel can be tapped or flicked. It is not a native iOS picker.
- This pull request is not merged, so the Pages link above is not live yet.
