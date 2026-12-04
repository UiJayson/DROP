# DROP design v2 — reference analysis

Measured from the six boards in the design set (December 2026). Pixel reads are from `zeova-hires.png` (2048×1536) and `rideshare-white.png` (2048×1536). Sizes below are scaled to a 390pt-wide phone. They are estimates from the artwork, not a spec export.

The two families are used together, not mixed into a third look.

- **ZEOVA** (Orbix) is the booking system: map, bottom sheet, wheel, ride list, pickup pin.
- **Ride Sharing Booking App** is the entry and home: onboarding, Ride/Schedule cards, search card, option cards, radar, tab bar, and the one orange accent.

## What the frames actually do

### ZEOVA — Schedule

The map is the top ~33% of the screen (about 270pt on a 390-wide frame). A white sheet with a ~28pt top radius covers the rest. A 36×4pt grey handle sits under the radius. The title is centered, about 20pt semibold, near-black. Under it, one line of secondary copy.

The Pickup at / Drop-off by control is a light-grey capsule. The selected half is a black pill with white type. Measured black pill height is about 36–40pt; the prototype uses 44pt so the target stays easy to hit. The wheel shows five rows. The centre row is black and semibold on a soft grey bar. Rows above and below fade to about `#C5C5C8`. Columns are day, hour, minute, am/pm.

A full-width banner sits above the button: peach `#FFECE1` on the left, pale yellow `#FDFCCF` on the right. It states the pickup and the drop-off, plus a one-line duration. The button is black, about 56pt tall, fully rounded, inset about 20pt from the screen edges, with white semibold type.

### ZEOVA — Choose a ride

Same map and sheet. “Recommended” is a small grey label. Each option is a row: a small vehicle picture, name, one line of detail, price on the right. The first row carries a black “Faster” pill. Prices are semibold, right aligned. There is no heavy card shadow. A payment row (icon, “Cash”, chevron) sits above a black button whose label names the chosen vehicle (“Reserve …”).

The route on the map is a solid near-black line that follows the streets. The origin is a red circle. The destination is a small dark marker. Tiny top-down vehicles sit on the roads. A white circular back button is at the top left. A white circular locate button is on the right, above the sheet.

### ZEOVA — Select pickup

The map takes most of the screen. A black “Pickup here” bubble with a tail sits on the pin. A dashed black line runs from that pin to the location puck. The puck is a white circle with a dark centre and a soft halo. The sheet is short: eyebrow, place name, a Search pill, the address, and Confirm pickup. The same black button.

The map itself is a light warm grey, not a pale blue consumer map. Roads are white or near-white with a clear hierarchy. Street names are small and grey. POIs are muted dots and short labels (food, shops, stations), never loud pins.

### Ride sharing — onboarding

White screen. Display type, left aligned, about 32–36pt, tight tracking: “Your City, One Tap Away”. A two-line grey subtitle. A large vehicle photograph. A black pill button with the label on the left and an orange circle with a chevron on the right. The orange, sampled from the circle, averages `#DE7E2B` (cluster around rgb 216, 120, 40).

### Ride sharing — home

A sheet over a very light map. Two equal cards: a white “Ride” card and a black “Schedule” card, both about 22pt radius. Under them, a “Services” row and outline chips. A four-item tab bar: icon over an 11pt label, active in black, inactive in grey, hairline on top.

### Ride sharing — search, details, radar

Search puts a white floating card on the map: pickup with a black dot, destination with an orange dot, soft shadow. The route, when this board draws one, is a soft orange stroke. DROP’s direction asks for ZEOVA’s black road-following line, so the prototype keeps the black route and uses orange only as the restrained accent.

Ride details: option rows, the selected row with a ~1.5pt orange border, a price breakdown, a payment row, a black Find Driver button. Finding Driver is the same map with a translucent orange radar pulse around the puck.

## Spacing, type, radius, shadow

| Token | Measured / used | Where |
| --- | --- | --- |
| Space | 4, 8, 12, 16, 20, 24, 32, 40 | Page inset 20. 16 only when a 360pt screen would clip. |
| Sheet radius | ~28 | Top corners only |
| Card radius | 16–22 | Options 16, Ride/Schedule cards 22 |
| Button | height 56, radius pill, inset 20 | Next, Confirm, Find, Reserve |
| Circle control | 44 | Back, locate, zoom |
| Chip | height 36, pill | Services |
| Wheel row | 40 | Five visible rows |
| Display | 34 / 40, bold, tracking −0.8 | Onboarding |
| Title | 20 / 26, semibold, tracking −0.3 | Sheet titles |
| Body | 15 / 22, regular | Copy |
| Label | 13 / 18, medium | Eyebrows, chips |
| Caption | 12 / 16 | Meta, demo lines |
| Price | 18 / 24, bold | Fares |
| Button type | 16 / 20, semibold | On black |
| Card shadow | 0 8px 24px rgba(17,17,17,0.08) | Floating cards |
| Sheet shadow | 0 −8px 24px rgba(17,17,17,0.06) | Bottom sheets |
| Control shadow | 0 4px 12px rgba(17,17,17,0.12) | Map circles |

## Colour

| Role | Hex | Notes |
| --- | --- | --- |
| Canvas | `#F2F2F3` | The grey around a centred phone on a wide screen |
| Surface | `#FFFFFF` | Sheets, cards, full pages |
| Ink | `#111111` | Primary buttons, selected pills, route, active icons |
| Text | `#1A1A1A` | |
| Secondary | `#8D8D93` | Subtitles, meta |
| Tertiary | `#B0B0B5` | Inactive tabs, hints |
| Fill | `#F6F6F7` | Inputs, wheel highlight, unselected chips |
| Line | `#E7E7EA` | Hairlines, unselected borders |
| Accent | `#DE7E2B` | One use: onboarding orb, selected keke border, destination dot, radar. Not a fill for primary buttons. |
| Accent wash | `#FFF1E4` | Selected option background |
| Origin | `#E23A2F` | Route start |
| Banner | `#FFECE1` → `#FDFCCF` | Schedule summary |
| Map land | `#EFEDE8` | Warm grey, matching ZEOVA rather than a blue basemap |
| Success | `#1E8E4E` | Cash icon only |
| Danger | `#D92D20` | Restricted places, sign out |

The live DROP yellow (`#FFE14A` and the metallic ramp) does not appear. Primary actions are black with white type. Yellow remains only inside the existing keke photograph on the option cards, because that is the vehicle, not the UI chrome.

## Map

ZEOVA’s map is the one to match:

- Land about `#F2F2F0`. White roads with a light grey casing. Major roads wider. Minor roads visible from zoom 12–13.
- Street names from zoom 15 (tertiary and minor). Primary and secondary labels earlier.
- POIs as small muted coloured dots (markets, food, banks, schools, bus stops) with short labels from zoom 15. No brand pins.
- Building footprints from zoom 14 in a faint grey.
- Soft blue-grey water.
- Default browse and pickup zooms about 15.6–16.2 so Festac avenues are readable.
- Route: black ~4px stroke with a white casing, following the road graph. Red origin square. Black destination with a small name chip.
- Pickup: black “Pickup here” bubble, fixed while the map moves underneath, dashed walk line to a blue puck with a soft halo.
- Six to ten small top-down kekes near the rider on home, pickup, and finding.
- Circular white 40px back and locate controls above the sheet. Zoom +/- only on browse/home, as in the reference.

## Type choice

The reference face is a neutral geometric grotesque: even stroke, large x-height, quiet at 13–16pt, slightly tight on the display line. That is the voice of both boards.

Bricolage Grotesque, which the live app uses, is a different voice. Its ink traps and uneven terminals are a brand display face. At UI sizes it looks designed on purpose. It does not match these frames. Geist Mono still suits PIN cells, but these frames set prices and codes in the same grotesque, not a monospace.

**The prototype uses Plus Jakarta Sans as the single family token** (`v2Font.family`). It is a free geometric grotesque in the same role as the reference, with 400, 500, 600, and 700. `fontWeight` stays `normal` so the browser does not synthesize a second bold. Swapping the family means changing that token and the four files that belong to it. The live app’s Bricolage and Geist files are not changed.

## What was adapted for DROP, not copied as a car app

- The vehicle is a keke: the existing transparent keke photograph on option cards, and a top-down keke on the map.
- The fare is negotiated. The choose sheet keeps ZEOVA’s list, and adds the ₦50 stepper and the suggested range from the Festac fare rule.
- Payment is cash only. The cash row opens a sheet that says the app does not charge a card.
- Copy is Festac and Lagos, and every simulated step says it is a sample. No screen claims a text was sent, a rider was called, or money moved.
- Services other than keke are not invented as working products. “See all” says keke only.

## Hierarchy

1. Map, full bleed, under the sheet.
2. Sheet title, then the one decision (time, place, keke, offer).
3. One black primary button.
4. Orange only to mark the current choice, the destination dot, and the radar.
5. Demo honesty in caption colour, not as a second brand.
