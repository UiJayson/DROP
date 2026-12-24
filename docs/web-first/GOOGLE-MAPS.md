# Google Maps for DROP web

Primary sources only: Google Maps Platform docs, pricing, Terms of Service, Service Specific Terms, and the official React library docs. Researched 24 December 2026.

## Library

DROP uses [`@vis.gl/react-google-maps`](https://visgl.github.io/react-google-maps/) (1.10.2). It is the maintained React binding for the Maps JavaScript API, supports React 19, ships TypeScript types, and exposes `APIProvider`, `Map`, `AdvancedMarker`, and `useMapsLibrary('places')`. The package itself loads the API through Google's `@googlemaps/js-api-loader`. We did not add a second Maps UI library.

When `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is blank, the existing MapLibre map stays in place so CI, Playwright, and the keyless preview still run.

## APIs: now and later

| API | When | Why |
| --- | --- | --- |
| Maps JavaScript API + Map ID + Advanced Markers | Now | Interactive map, pickup/destination pins, route line. A Map ID unlocks vector maps, cloud styling, and Advanced Markers. `DEMO_MAP_ID` is used until the owner creates one. |
| Places API (New) Autocomplete Data API | Now, search step only, and only when the browser key is set | Pickup stays on the map pin. Destination search uses `AutocompleteSuggestion.fetchAutocompleteSuggestions`, then Place Details for `location`. Session tokens group keystrokes with the selection. |
| Routes API (`computeRoutes`) | Later, server-side | Road line and ETA. Keep this on the existing route-proxy / Edge Function. Do not put a Routes server key in the browser. |
| Geocoding | Later | Reverse-geocode a dragged pickup pin to a street label. Not required for the current demo pin. |

Sources: [Load the Maps JavaScript API](https://developers.google.com/maps/documentation/javascript/load-maps-js-api), [Map ID overview](https://developers.google.com/maps/documentation/javascript/map-ids/mapid-over), [Advanced Markers](https://developers.google.com/maps/documentation/javascript/advanced-markers/overview), [Place Autocomplete Data API](https://developers.google.com/maps/documentation/javascript/place-autocomplete-data).

## Pricing and free monthly caps

Pay-as-you-go, billed per SKU, aggregated monthly across projects on the billing account. Caps below are the free billable events per month, then the first paid tier per 1,000 events. Source: [Google Maps Platform core services pricing](https://developers.google.com/maps/billing-and-pricing/pricing) (updated 16 December 2026).

| SKU | Free monthly cap | First paid tier |
| --- | --- | --- |
| Dynamic Maps (Maps JavaScript map load) | 10,000 | $7.00 / 1,000 |
| Places Autocomplete Request | 10,000 | $2.83 / 1,000 |
| Places Autocomplete Session | Unlimited | $0 when a session ends in Place Details |
| Place Details Essentials | 10,000 | $5.00 / 1,000 |
| Geocoding | 10,000 | $5.00 / 1,000 |
| Routes: Compute Routes Essentials | 10,000 | $5.00 / 1,000 |

A completed autocomplete session bills Place Details, not each keystroke. Abandoned sessions bill Autocomplete Requests. Request only the Place Details fields the UI needs (`displayName`, `formattedAddress`, `location`) so the call stays on the Essentials SKU.

Budgets alert; they do not cap spend. Lower per-day quotas if you need a hard ceiling. See [Manage costs](https://developers.google.com/maps/billing-and-pricing/manage-costs).

A [Maps Demo Key](https://developers.google.com/maps/documentation/javascript/cloud-setup) can prototype core APIs without a billing account, with daily limits. Production needs a billed project and a restricted key.

## Nigeria / Lagos coverage

From [Google Maps Platform Coverage Details](https://developers.google.com/maps/coverage), Nigeria (`NG`) is marked available with good data quality for:

- Map Tiles 2D
- Geocoding
- Traffic Layer
- Driving Directions / Snap to Roads
- Walking Directions

Not listed as available: Maps 3D, biking directions, speed limits.

That is country-level platform coverage, not a street-by-street audit of every Lagos close. DROP should still treat a missing road snap as a straight-line fallback, which the current map already does.

## Terms that affect this app

From the [Google Maps Platform Terms of Service](https://cloud.google.com/maps-platform/terms) and [Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms):

- Do not use Google Maps Core Services with or near a non-Google map. Places results must not be drawn on the MapLibre fallback. This build shows Places only when the Google map is active.
- Places may be used without a map, but not with a non-Google map ([Places terms 15.1–15.2](https://cloud.google.com/maps-platform/terms/maps-service-terms)).
- Do not scrape or bulk-download tiles, places, geocodes, or directions.
- Do not cache Google Maps Content except where the Service Specific Terms allow it. Place IDs may be stored. Places latitude/longitude may be cached for up to 30 consecutive days, then deleted. This preview keeps Places names in memory for the session only.
- Do not hide or restyle Google attribution, logo, or copyright on the map.
- The customer app terms and privacy policy must say the app includes Google Maps features and that use is subject to the [Google Maps End User Additional Terms](https://maps.google.com/help/terms_maps/) and the [Google Privacy Policy](https://policies.google.com/privacy).
- Custom search UI that shows Autocomplete predictions must follow [Places attribution](https://developers.google.com/maps/documentation/places/web-service/policies). The search list shows a “Google Maps” label when those predictions are on screen.

## Styling to the DROP palette

Target colours: canvas `#F8F9FA`, surface `#FFFFFF`, ink `#212529`, hairline `#ADB5BD`, temporary accent `#5C6770` / `#EEF1F3`.

1. Preferred: create a JavaScript **Vector** Map ID, attach a cloud map style, and set `EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID`. Cloud styling is the supported path for Map ID maps. JSON `styles` are ignored when a Map ID is present. See [Cloud-based maps styling](https://developers.google.com/maps/documentation/javascript/cloud-customization).
2. Until that Map ID exists, the map uses `DEMO_MAP_ID` so Advanced Markers work, and the code also carries a JSON style array for a raster map without a custom Map ID.

Cloud style notes for the owner:

- Landscape / canvas: `#F8F9FA`
- Roads: `#FFFFFF` with stroke `#ADB5BD`
- Labels: `#212529`
- Water: `#DEE2E6`
- POI labels: `#5C6770`
- Parks / fills: `#E9ECEF` or `#EEF1F3`

## Key security

A browser Maps key is visible in the page. Restrict it. Unrestricted keys are billable if abused. Source: [API security best practices](https://developers.google.com/maps/api-security-best-practices).

Use one browser key for the web app, restricted to:

- Application: HTTP referrers
- APIs: Maps JavaScript API and Places API (New)

Keep a separate server key for Routes on the Edge Function, restricted by IP if the host allows it.

Suggested website referrers (add the real preview host when it exists):

- `http://localhost:8081/*`
- `http://localhost:4173/*`
- `http://127.0.0.1:8081/*`
- `https://uijayson.github.io/DROP/*`
- `https://drop-jayson10.vercel.app/*`

Never commit the key. Put it only in local env or the host's secret store.

The GitHub Pages export reads the browser key from GitHub repo Settings > Secrets and variables > Actions > `GOOGLE_MAPS_API_KEY`.

## Google Cloud Console steps

1. Create or pick a Google Cloud project and enable billing.
2. Enable **Maps JavaScript API** and **Places API (New)**. Enable **Routes API** and **Geocoding API** only when those later features ship, and only on the server project/key.
3. Create a Map ID: Google Maps Platform → Map Management → Create map ID → JavaScript → Vector. Optionally create a cloud style in the same palette and attach it to that Map ID.
4. Create an API key. Restrict it to websites and to Maps JavaScript API + Places API (New).
5. Add the referrers listed above.
6. Create a Cloud Billing budget with email alerts at 50%, 90%, and 100%. Optionally lower daily quotas toward the free caps while the product is in preview.
7. Set `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` and, once created, `EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID` in the host env. Rebuild the web export. Do not put the key in git.
