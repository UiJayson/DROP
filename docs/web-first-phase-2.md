# DROP web-first — Phase 2 frontend

Interactive browser product. No login, OTP, OAuth, or database calls. Sample data only.

## Stack decision

Kept `apps/passenger` (Expo + react-native-web). The Design v2 demo already ran in the browser behind `V2Api`, with MapLibre and no Supabase imports. Rider and ops views live in the same web app under `src/web/`, with mock services. The login-gated Next.js admin and the native rider app are unchanged.

`?demo=v2` and `?prototype=v2` still open the old isolated Design v2 journey (welcome / phone / OTP). `/` opens the web-first product at passenger home.

## What is mocked

- Passenger booking, offers, trip, rating, history, safety, notifications, profile
- Rider online/offline, incoming DROP accept / counter / decline, active trip, earnings, documents
- Ops overview, live trips, KYC review, suspension, passengers, zones and fares, reports

Every surface is labelled DEMO. Simulated payments, SMS, riders, earnings, calls, and trips are not real.

## Accent token

Swap the rich primary colour in one place: `v2Accent` in `apps/passenger/src/v2/tokens.ts` (`accent` and `accentTint`). Temporary value is a neutral slate.

## Future auth / API seams

| Seam | Today | Later |
| --- | --- | --- |
| `WebFirstGate` / `App.tsx` | Opens when Supabase env is empty | Keep live path on `LiveDesignV2Gate` |
| `webSurfaceRequiresAuth` | Always false | Gate rider/admin after real sessions exist |
| `src/web/mock/*` | Local reducers and arrays | Replace with `@drop/api-client` reads/writes |
| `V2Api` | Demo passenger view-model | Same interface as live `LiveDesignV2` |
| Admin Next.js app | Untouched, still login-gated | Remains the live ops portal |

Do not put secrets in the web build or public env.
