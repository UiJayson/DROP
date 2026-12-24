# DROP web-first demo

`/` opens the browser product with no login. Rider is `/rider`, ops is `/admin`. GitHub Pages serves the same app under `/DROP/`.

## Mocked

- Passenger booking, offers, trip, rating, history, safety, notifications, profile, reports
- Rider online/offline, incoming DROP accept / counter / decline, active trip, earnings, documents
- Ops overview, live trips, KYC review, suspension, passengers, zones and fares, reports

Every surface is labelled DEMO. Sample riders, trips, cash, SMS, calls, and earnings are not real.

## Future auth and database seams

| Seam | Today | Later |
| --- | --- | --- |
| `App.tsx` / `WebFirstGate` | Opens when Supabase env is empty | Live sessions stay on `LiveDesignV2Gate` |
| `webSurfaceRequiresAuth` | Always false | Gate rider and ops after real sessions exist |
| `src/web/mock/*` | Local reducers and arrays | Replace with `@drop/api-client` |
| `V2Api` | Demo passenger view-model | Same interface as `LiveDesignV2` |
| `apps/admin` | Untouched, login-gated | Remains the live ops portal |

Accent colour is swapped in one place: `v2Accent` in `apps/passenger/src/v2/tokens.ts`.

Passenger maps use Google Maps when `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is set. Without that key the MapLibre fallback stays, and search stays on the Ikeja sample places. Setup, pricing, and key restrictions are in `docs/web-first/GOOGLE-MAPS.md`.

Do not put secrets in the web build or public env.
