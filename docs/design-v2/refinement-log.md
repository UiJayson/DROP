# Design v2 refinement log

Side-by-side passes against `/cursor/stores/bot/drop/dribbble-ref/` (ZEOVA + rideshare) and the Playwright screenshots in `/opt/cursor/artifacts/`. Goal: close replication, not “inspired by”.

## Round 1

### Diffs (visible)

| # | Screen | Diff | Reference | Prototype (before) |
| --- | --- | --- | --- | --- |
| 1 | Shared | Sheet top radius soft scoop | ~32–36 | 28 |
| 2 | Shared | Grab handle contrast | ~#C8C8CC | #E1E1E4 |
| 3 | Schedule | Active segment has lift | Soft shadow on black pill | Flat fill |
| 4 | Schedule | Banner denser | ~12 pad, stronger peach | 14 pad, washed |
| 5 | Schedule | Title→segment air | ~16–20 under subtitle | 12 |
| 6 | Choose | Selected row | Soft grey wash, no coloured stroke | Orange border + peach fill |
| 7 | Choose | Option rows | Flat list | Bordered cards |
| 8 | Choose | Vehicle thumb | ~48 wide | 72×52 |
| 9 | Choose | Cash | Flat row, icon + Cash + chevron | Bordered card + caption |
| 10 | Pickup | Sheet height | Short (~address + confirm) | Landmark + long demo inflate |
| 11 | Pickup | Address hierarchy | Bold street name | “Pinned on the map” / coords |
| 12 | Pickup | Bubble | Near-pill, stronger pad | Radius 20, pad 8 |
| 13 | Finding | Radar pulse | Large orange wash | Weak 180pt ring |
| 14 | Finding | Radar core | ~24 with white ring | 18 |
| 15 | Search | Pin connector | Vertical rule black→accent | Horizontal divider |
| 16 | Search | Focus chrome | Soft | Heavy black outline on web |
| 17 | Welcome | Hero ground | Orange route curve under vehicle | Peach oval blob |
| 18 | Welcome | Headline accent | One emphasised word | Uniform bold |
| 19 | Origin marker | Red square with white play | Solid red square | Solid red square |
| 20 | Home | Chip style | Outline chips | One filled, one outline |

### Fixes applied

- `tokens.ts`: `xl` → 32; `bannerStart` → `#FFE4D0`
- `chrome.tsx`: handle `#C8C8CC`; sheet already uses `xl`
- `RideScreens.tsx`: schedule segment shadow + subtitle margin + banner pad 12 / radius 18; choose flat options + grey selected + smaller keke + flat cash; pickup shorter copy + street title; finding radar 260 / stronger alpha / core 24; search vertical connector + outlineWidth 0; home outline chips
- `DesignV2.tsx`: pickup bubble pill + pad 10/16
- `MapStage.web.tsx`: origin red square with white play triangle
- `AccountScreens.tsx`: welcome route curve SVG + orange “Lagos”

Skipped this round: fourth tab (DROP product has three), blue destination “B” (ZEOVA uses black square), circle 44 (prior polish locked 40px).

## Round 2

### Diffs (still visible after Round 1)

| # | Screen | Diff | Fix |
| --- | --- | --- | --- |
| 1 | Pickup | Search not on title baseline; coords bare | Title+Search row; P-in-circle address row |
| 2 | Pickup | Blue GPS puck | White disc + dark core + halo |
| 3 | Choose | Selected row too flat | Black 1.5 border + float shadow on grey fill |
| 4 | Choose | Faster badge beside name | Badge under price with bolt |
| 5 | Choose | Bare keke thumb | Grey rounded tile |
| 6 | Search | Missing dest label / hierarchy | “Pickup location” / “Your destination” |
| 7 | Welcome | Route terminals swapped vs rideshare | Orange start, black disc + play at end |
| 8 | Home | Keke overflows Ride card | Smaller inset photo |
| 9 | Finding | Orange radar core | Black core + white ring |

### Fixes applied

- `MapStage.web.tsx`: ZEOVA-style white puck
- `RideScreens.tsx`: pickup header/address row; choose option chrome; search labels; finding core; home card keke size
- `AccountScreens.tsx`: welcome route terminal colours

Skipped: red→black route gradient (OSRM single stroke), calendar icon on Schedule card (adds clutter before unslop), service chip glyphs (DROP is keke-only).

## Round 3

### Diffs

| # | Screen | Diff | Fix |
| --- | --- | --- | --- |
| 1 | Schedule | Banner centered + dual gradient | Left-align; solid `bannerStart` fill |
| 2 | Schedule | Extra demo line under banner | Removed |
| 3 | Choose | Selected row border+shadow stack | Border only |
| 4 | Choose | ⚡ in Faster badge | Removed |
| 5 | Home | “· sample area”, card filler lines | Trimmed |
| 6 | Finding | Long sample copy | Short honesty line |
| 7 | Welcome | Demo line above Continue | Removed |

Kept for e2e / honesty: `v2-landmark`, `v2-pickup-coord`, `v2-route-kind`, `v2-see-offers`, OTP/phone demo copy, account demo note.

## Unslop

Removed / simplified:

- `⚡` emoji on Faster badge
- Schedule `LinearGradient` (flat peach fill)
- Schedule + Welcome `DEMO_NOTE` chrome
- Home card subtitles (“A keke nearby”, “Book for later”)
- “· sample area” filler
- Finding fare sample sentence (kept “Nobody is being called.”)
- Selected option float shadow (kept ink border)
- Unused `LinearGradient` / `DEMO_NOTE` imports on ride screens

Not removed (product / tests): landmark field, pickup coords, route-kind caption, “See sample offers”, fare stepper, three-tab bar.

## Round 4

### Diffs (from artifact review)

| # | Issue | Fix |
| --- | --- | --- |
| 1 | Route ends float off origin/destination; segments look broken | `snapRouteEnds` prepends/appends exact pickup/dropoff; single LineString with round join/cap + white casing; `fitBounds` on full line above the sheet |
| 2 | Building outlines too busy | Fill `#ECECEA` @ 0.55 opacity, outline at 0.3 alpha; buildings from z14; lighter minor road casings |
| 3 | Finding radar not on pickup | Radar map marker on pickup with static wash + staggered pulses; puck + remounted origin share that point |
| 4 | Home kekes missing from visible strip | Closer northern offsets; home camera bottom padding; locate before artifact shot |

### Also

Unslop + final review from Round 3 remain in force (no emoji, no schedule gradient, trimmed filler). Demo e2e hooks unchanged.

### Still differs from the references

- Festac OpenFreeMap is quieter than ZEOVA’s dense city basemap (fewer POIs / less street texture).
- Home sheet still covers most of the phone; the map strip is short, so nearby kekes read smaller than ZEOVA’s scattered fleet.
- Finding radar is a soft peach wash + pulse, not the reference’s large hard orange disc.
- Route is a flat black stroke (no red→black gradient).
- DROP keeps three tabs, cash honesty copy, and demo e2e hooks the references don’t have.

## Round 5

### Diffs (from Round 4 artifact review)

| # | Issue | Fix |
| --- | --- | --- |
| 1 | Gap between red origin and route start (~50px) | Shrink-wrap marker roots + fixed origin/puck size so MapLibre anchor === glyph; snap ends skip verts under markers |
| 2 | Finding kekes piled on radar/origin; empty south | Finding offsets ~160–240m; hollow radar rings; fitBounds trims ~42% southern span + maxZoom 17.1 |
| 3 | “Recommended” tight under centred title | `chooseKicker`: 16px top gap, left-aligned under title block |

### Scan

Checked choose / finding / home / pickup / trip / offers for marker–line alignment and overlaps after the above. Choose/trip/offers origin–route flush. Finding radar no longer covers the stub; kekes sit outside the rings. South of the expressway is reduced but Festac tiles can still show quieter land below the route.

## Final pass

Measured `zeova-schedule.png` and `zeova-three-screens.png`.

- Schedule: wheel rows 24px, selected grey band, tighter handle→title→subtitle→pill→wheel→banner→Next, pill 34px flat black, peach→yellow centred two-line banner.
- Choose / pickup: tighter Recommended, option rows, stepper, captions, cash row, pickup header and landmark.
- Unslop: dropped “Sample trip” kicker; PIN and rating honesty cut to one short line; segment shadow removed. Demo hooks (`v2-landmark`, route kind, see-offers) kept.

## Round 6

### Diffs (from AUDIT.md remaining gaps)

| # | Issue | Fix |
| --- | --- | --- |
| 1 | Festac basemap quieter than ZEOVA | Minor street names from z14.5, service roads from z15, POI labels from z14 (more classes: fast food, ATM, pharmacy, fuel, lodging), POI dots from z12.5, buildings from z13.5, denser road-label spacing, suburb names kept to z17.5 |
| 2 | Route start sat a few pixels off the red origin | `snapRouteEnds` keeps OSRM's snapped road vertices (only exact end duplicates are dropped), so the stroke starts on the exact pickup point and leaves along the road |
| 3 | Route was a flat black stroke | Route source uses `lineMetrics` with a `line-gradient`: origin red `#E23A2F` at pickup fading to ink `#111111` by 30% of the route |
| 4 | Finding frame spilled into empty land south of the expressway | Finding bounds extend well north of the route with a downward frame offset; Festac blocks fill the screen and the expressway sits just above the sheet |
| 5 | Schedule map showed only the puck | Schedule is destination-first: the Schedule card opens search when no place is chosen, then lands on schedule with the route and both markers (ZEOVA frame); confirming continues to pickup |
| 6 | Home kekes bunched in the short map strip | Fleet spread ~100–250m in mixed directions across the strip and home zoom eased to 15.85; sheet height unchanged, so 360pt controls still fit |
| 7 | Finding radar was a soft peach wash | Hard-edged orange disc (filled wash, defined rim, inner disc, one pulse ring); origin marker stays on top |

### Scan

Choose / schedule / finding / home / pickup re-shot at 390×844. Route touches the origin marker and fades red to black; schedule shows the route, both markers, and a real 8-minute banner; finding sits on the city side with the disc around the origin; home kekes read as a scattered fleet. Full booking suite green at 360 / 390 / 430 plus the default-route guard; unit tests and typecheck clean.

### Still differs from the references

- Festac minor streets are largely unnamed in OpenStreetMap, so label density is data-bound even with the earlier zooms.
- Home sheet still covers most of the phone; the map strip is short.
- DROP keeps three tabs, cash honesty copy, and demo e2e hooks the references don't have.

## Round 7

Reference boards re-inspected at full size (both Dribbble uploads; the second is a larger repeat of the Schedule frame). Differences ranked, then fixed in controlled passes.

### Diffs

| # | Issue | Fix |
| --- | --- | --- |
| 1 | Schedule map undimmed and too tall vs ZEOVA's modal frame | 45% scrim over the schedule map; taller sheet air (48pt segmented pill with selected shadow, 30pt wheel rows, 72pt banner) |
| 2 | Wheel rows flat 24pt, selected 16pt | Perspective wheel: selected 20pt semibold on a 36pt `#F2F2F2` band (r8), neighbours 17/14/11pt grey by distance |
| 3 | Banner two-stop, ~48pt | 72pt, peach→white→pale-yellow three-stop gradient |
| 4 | Schedule route's southern loop clipped by the sheet | Camera fits the fetched road line (not the two endpoints), schedule bottom padding sheet+72, and stale browse camera padding is cleared before fitting |
| 5 | Choose cards short, price heavy, payment row a hairline row | Cards 84pt r18 with 14pt gaps, 64×48 keke art, 17pt semibold name/price, selected card white with 1.5pt ink border; cash row 56pt r16 `#F7F7F7` |
| 6 | Origin square-with-play, destination 14pt | Origin red disc 17pt + white centre dot + 28pt halo; destination 18×18 r5 with 7pt white inner; route gradient red→maroon→black |
| 7 | Locate 40pt floating above the sheet | 48pt locate sitting on the sheet boundary (choose/pickup/finding), hidden on schedule like ZEOVA |
| 8 | POI labels muted grey, road names large | POI dots and labels coloured by class (food orange, hotel/school purple, transit blue, park/bank green, shop gold, medical red); land warmed to `#F4EFE0`; road names 8.5–10.5pt |
| 9 | Pickup pin/bubble proportions off | Bubble 96×34 r17, pin circle 12pt; address title 17pt semibold; P badge 28pt; Search pill 32pt |
| 10 | Home map strip 22%, kekes behind controls | Sheet gaps trimmed (map ≈27%); eastern fleet spots pulled inward |
| 11 | Finding disc 190px translucent | 220px disc, fill .34, rim .7 |

### Scan

Choose / schedule / finding / home / pickup re-shot at 390×844. Schedule reads as ZEOVA's dimmed modal with the full route and both markers clear of the sheet; choose matches the reference card metrics with coloured Festac POIs; finding disc is larger and harder on the city side. Full booking suite green at 360 / 390 / 430 plus the default-route guard; unit tests 20/20; typecheck clean.

### Still differs from the references

- Festac minor streets remain largely unnamed in OpenStreetMap; density is data-bound.
- ZEOVA's schedule hides the destination under the sheet; DROP keeps the full route visible (audit requirement).
- DROP keeps three tabs, cash honesty copy, ₦50 stepper, landmark field, and demo hooks.

## Round 8

### Typography: Bricolage Grotesque throughout

One family across the whole build — every screen, heading, paragraph, button, nav item, input and label resolves through `v2Font`/`v2Type`, matching the live app's voice. `@expo-google-fonts/bricolage-grotesque` replaces the Plus Jakarta Sans dependency; the destination map chip uses the same family. Scale tuned for Bricolage's wider cut: gentler tracking (display −0.4, title −0.15, headline −0.1) and a touch more leading at reading sizes (body 23, label 19, caption 17). Hierarchy verified at 360/390/430.

### Unslop pass

Audited through the repo's apple-design skill lenses (accessibility, craft, content) — no Unslop skill is installed in this environment. Findings fixed:

- Secondary text `#8D8D93` failed 4.5:1 at reading sizes → `#6E6E73`; tertiary `#B0B0B5` → `#9A9AA0`.
- Home "Services" section promised a super-app DROP isn't (keke-only): section, "See all", and Keke/Cash chips removed; Recent follows the Ride/Schedule cards and the map strip grows. Cash honesty remains on the choose cash row.
- "Where to?" appeared twice (title + search field): field now reads "Search a place"; search placeholder "Search a place in Festac".
- Welcome route squiggle sat mostly hidden behind the keke, leaving stray orange fragments at the edges: removed; the keke and the orange "Lagos," carry the screen.

Kept deliberately: honesty copy ("Sample riders. Not live."), the route-kind line (demo hook + routing honesty), raw pickup coordinates (demo hook), three tabs, ₦50 stepper, landmark field.

### Scan

All screens re-shot at 390×844; Bricolage reads consistently from welcome display type to tab labels. Full booking suite green at 360 / 390 / 430 plus the default-route guard; unit tests 20/20; typecheck clean.
