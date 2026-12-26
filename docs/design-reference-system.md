# DROP — Design Reference System

**Direction:** premium dark mobility UI with rich, restrained gradients.  
**Reference:** [Vanta Ride — Dribbble](https://dribbble.com/shots/27476428-Vanta-Ride-Ride-Sharing-Mobile-App)  
**Status:** Initial DROP design proposal based on the reference's published colour palette and design goals. Gradient recipes, typography and component measurements below are proposed tokens—not verified measurements from the inaccessible artwork.

## 1. Design principles

1. **Dark, but readable:** near-black foundations with clearly separated surfaces and strong text contrast.
2. **Rich depth, not visual noise:** use gradients as ambient backgrounds and occasional focal surfaces; do not put a loud gradient on every card.
3. **Fast ride decisions:** pickup, destination, fare and request status must be scannable.
4. **Trust through clarity:** driver and keke details, trip status and important actions must be visible and honest.
5. **Mobile first:** controls must work comfortably with one hand and on small screens.
6. **Consistency across the product:** all existing DROP pages should use the same tokens, component rules and interaction states.

## 2. Colour tokens

### Reference-derived swatches

These values are published on the Vanta Ride Dribbble page. Their roles are assigned here for DROP and should be validated against the screenshot.

| Token | Value | DROP usage |
|---|---|---|
| `--drop-reference-black` | `#040405` | Main background anchor |
| `--drop-text-primary` | `#E9E9E9` | Main text and key foregrounds |
| `--drop-neutral-deep` | `#5B5858` | Subtle borders / quiet details |
| `--drop-text-secondary` | `#9C9C9E` | Descriptions and supporting text |
| `--drop-text-muted` | `#7F808A` | Labels, hints and low-emphasis metadata |
| `--drop-accent-warm` | `#D3782F` | Primary action accent and selected highlights |
| `--drop-accent-cool` | `#7795C8` | Supporting route/location/information accent |

### Proposed surface colours

These are new implementation tokens to create depth around the published palette; they are not sampled from the reference.

| Token | Suggested value | Usage |
|---|---|---|
| `--drop-surface-1` | `#0B0D11` | Default cards and panels |
| `--drop-surface-2` | `#11151B` | Raised cards, sheets and navigation |
| `--drop-surface-3` | `#181D25` | Selected or elevated surfaces |
| `--drop-border` | `rgba(233,233,233,0.10)` | Default panel boundary |
| `--drop-border-strong` | `rgba(233,233,233,0.18)` | Focused/selected boundaries |
| `--drop-overlay` | `rgba(4,4,5,0.76)` | Modal and map overlays |

## 3. Gradient system

Use these as starting recipes and tune them after comparing against the actual screenshot.

```css
:root {
  --drop-page-gradient:
    radial-gradient(ellipse at 12% 0%, rgba(211, 120, 47, 0.12), transparent 34%),
    radial-gradient(ellipse at 92% 18%, rgba(119, 149, 200, 0.10), transparent 30%),
    linear-gradient(145deg, #040405 0%, #090C11 52%, #121821 100%);

  --drop-panel-gradient:
    linear-gradient(145deg, rgba(24, 29, 37, 0.96) 0%, rgba(11, 13, 17, 0.98) 100%);

  --drop-action-gradient:
    linear-gradient(135deg, #D3782F 0%, #B96026 100%);

  --drop-cool-glow:
    radial-gradient(circle, rgba(119, 149, 200, 0.16) 0%, transparent 72%);
}
```

### Gradient rules

- Use `--drop-page-gradient` on the shared app/page background so the whole experience feels coherent.
- Use `--drop-panel-gradient` selectively for hero panels, booking summaries, sheets and important cards.
- Use `--drop-action-gradient` only for the main action when it improves hierarchy; keep secondary buttons neutral.
- Use orange and blue glows at low opacity. They should add depth, not look neon.
- Avoid gradients behind long paragraphs or dense data tables.
- Do not make every card translucent or glassy. Keep surfaces solid enough for clear contrast.
- Do not introduce purple or unrelated accent colours.

## 4. Typography

The reference's exact font family and type measurements were not exposed in the accessible page metadata. First inspect the existing app and preserve its installed font if it is already suitable. If the project has no established font, use **Inter** as the practical default for legibility and broad UI support.

Suggested mobile scale:

| Role | Size | Weight |
|---|---:|---:|
| Screen title | 28–32 px | 650–750 |
| Section heading | 18–22 px | 600–700 |
| Card heading | 15–17 px | 600 |
| Body | 14–16 px | 400–500 |
| Supporting text | 12–14 px | 400–500 |
| Compact label | 11–12 px | 500–600 |

Use tabular numerals for fares, distances, times and other values that users compare. Avoid using too many font weights on one screen.

## 5. Spacing, shape and elevation

### Spacing scale

Use a 4 px base rhythm: `4, 8, 12, 16, 20, 24, 32, 40, 48`.

### Radius scale

- Small controls/chips: `8–10 px`
- Inputs and buttons: `12–14 px`
- Cards: `16–20 px`
- Large sheets/hero panels: `22–28 px`

### Borders and shadows

- Prefer a subtle 1 px light border over a heavy drop shadow.
- Use soft shadows only to separate floating sheets from the map/background.
- Selected states should be identifiable by more than colour alone (border, icon or label as well).

## 6. Component rules

| Component | Visual rule |
|---|---|
| Primary button | Warm accent, high-contrast label, clear pressed/disabled states, comfortable touch height |
| Secondary button | Dark neutral surface with visible border; never compete with the primary action |
| Text input | Dark solid surface, clear label, visible focus state and readable placeholder |
| Booking card | Subtle panel gradient, clean hierarchy, concise trip information |
| Location row | Consistent pickup/destination markers and clear text alignment |
| Driver card | Strong identity hierarchy; show only verified/available fields |
| Bottom sheet | Dark raised surface, clear handle/title, safe-area padding and scroll behaviour |
| Map overlay | Keep map controls and route legible; use opaque-enough surfaces behind text |
| Navigation | Consistent icon size, active state and touch target across all screens |
| Status indicator | Use colour plus text/icon; do not communicate status with colour alone |

## 7. Interaction and accessibility

- Minimum touch target: **44 × 44 px** where practical.
- Provide visible focus, pressed, selected, loading, disabled, empty, error and success states.
- Maintain readable contrast for small text; do not use `#5B5858` or `#7F808A` for important text on near-black without checking contrast.
- Respect reduced-motion preferences.
- Keep animations short and purposeful; avoid decorative motion that delays booking.
- Keep forms, map controls and bottom sheets usable with keyboard and assistive technology where applicable.

## 8. Applying the system across existing DROP pages

Cursor should:

1. Inventory every existing route, page and shared layout before editing.
2. Identify existing styles, tokens, fonts and reusable components.
3. Introduce one shared set of DROP theme tokens rather than page-specific hard-coded colours.
4. Apply the shared dark gradient foundation consistently across every existing page.
5. Apply component surface and accent rules consistently, while allowing page layouts to differ according to their purpose.
6. Preserve all current navigation, ride logic, forms, data, API calls and backend behaviour.
7. Check passenger and driver experiences separately.
8. Capture before/after screenshots at mobile and desktop breakpoints and correct inconsistent pages.

## 9. Do not do this

- Do not redesign product flows just to make them resemble the reference.
- Do not invent fares, driver ratings, vehicle details, safety claims or payment methods.
- Do not replace a working map with a decorative mockup.
- Do not use the orange and blue accents at equal intensity everywhere.
- Do not apply heavy blur/glass effects to every panel.
- Do not change the existing stack or add a UI library unless the project genuinely needs it.
- Do not claim exact replication until the actual screenshot has been compared side by side.

## 10. Source and confidence

- [Vanta Ride — Dribbble project page](https://dribbble.com/shots/27476428-Vanta-Ride-Ride-Sharing-Mobile-App): source for the published palette and stated product-design goals.
- Gradient recipes, surface tokens, typography and sizing are DROP-specific recommendations pending screenshot validation.
