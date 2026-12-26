# DROP — UI Reference Audit

**Primary reference:** [Vanta Ride — Ride Sharing Mobile App](https://dribbble.com/shots/27476428-Vanta-Ride-Ride-Sharing-Mobile-App) by Asib Iquebal  
**Product being designed:** DROP — a Nigerian keke ride-request app  
**Audit status:** Text and published colour palette reviewed; full artwork/screenshot not available in the material supplied to this chat. Pixel-level measurements and exact gradient sampling remain unverified.

## 1. Executive summary

Vanta Ride is a useful reference for a premium, dark ride-booking experience. Its published description prioritises a simpler search experience, faster ride comparison, clear trip details and route visualisation, transparent driver information, and a smoother booking journey.

For DROP, keep the underlying UX principles and the dark visual direction. Adapt the vehicle and booking concepts to keke rides and DROP's single-person request model. Do not copy car-specific features or assume that Vanta's shared-travel model is the same as DROP's.

## 2. What the reference explicitly tells us

The Dribbble project description identifies these goals and improvements:

- Simplify ride search and reduce decision-making time.
- Improve ride discovery through useful recommendations.
- Make ride comparison easier.
- Present trip details and route visualisation clearly.
- Make driver information and trip preferences easy to review.
- Improve trust, accessibility, information hierarchy and booking clarity.

### Published colour palette

The Dribbble page exposes these palette swatches. The page does not label the intended role of every swatch, so the roles below are recommendations for DROP, not claims about the original design.

| Published swatch | Recommended DROP role |
|---|---|
| `#040405` | Core dark background |
| `#E9E9E9` | Primary text / high-contrast foreground |
| `#5B5858` | Deep neutral detail; use sparingly for borders or subdued elements |
| `#9C9C9E` | Secondary text |
| `#7F808A` | Muted labels and supporting text |
| `#D3782F` | Warm action accent; use for primary CTA and key highlights |
| `#7795C8` | Cool supporting accent; use selectively for route, location or informational states |

## 3. DROP adaptation matrix

| Reference principle or element | Decision for DROP | Reason |
|---|---|---|
| Dark, premium visual direction | **PRESERVE** | Establishes the requested visual identity. |
| Simple ride search | **ADAPT** | Make pickup and destination entry fast and obvious for local keke journeys. |
| Ride recommendations/comparison | **ADAPT** | Show only options that DROP actually supports; do not invent vehicle classes or pooled rides. |
| Route visualisation | **PRESERVE / ADAPT** | Keep a clear map and route hierarchy; use DROP's actual location and tracking capabilities. |
| Driver information and trust | **PRESERVE / ADAPT** | Show verified driver and keke details that the product actually collects. |
| Car-specific vehicle imagery or details | **REPLACE** | Use keke-relevant vehicle visuals and information. |
| Car rental or unsupported shared-travel features | **REMOVE** | They are not automatically part of DROP's product model. |
| DROP's single-person keke request behaviour | **CREATE / PRESERVE FROM PRD** | This is a defining product rule and must not be overwritten by the reference. |

## 4. Recommended DROP screen review

Cursor must first inventory the screens/routes that already exist. Use the following as a review checklist, not permission to create new pages:

1. **Home / request screen:** pickup, destination, current location and the primary request action should be immediately understandable.
2. **Location search:** clear pickup and destination fields, search results, map context and selected-location states.
3. **Request confirmation:** concise journey summary and any confirmed fare/ride information before the user commits.
4. **Finding a rider:** clear waiting state, cancellation rules and progress feedback based on implemented functionality.
5. **Driver / keke details:** driver identity, relevant keke information, rating or verification only where real data exists.
6. **Active ride:** route, pickup/drop-off context and useful trip status.
7. **History / trip details:** readable past-ride information and relevant actions already supported by the app.
8. **Driver-side screens:** inspect separately and preserve the driver's actual workflow; do not apply passenger assumptions to it.

## 5. UX rules to carry into DROP

- Make the next action obvious on every screen.
- Keep pickup, destination, fare and ride status easy to scan.
- Use consistent location markers and route styling.
- Make loading, empty, error, disabled, selected and success states intentional.
- Show only real driver, pricing, availability and safety information.
- Preserve DROP's special ride-request priority behaviour wherever it is defined in the product requirements.
- Never trade readability for decorative gradients, blur or glow.

## 6. What is not yet verified

The accessible Dribbble page provides the project description and palette, but the main artwork did not render in the research view. Also, no screenshot attachment was visible with the user's latest message. Therefore these details must be checked against the actual reference image before claiming an exact visual match:

- precise screen composition and screen count;
- exact font family, type scale and weights;
- exact spacing, radii, shadows and border opacity;
- the actual gradient direction, stops and glow placement;
- exact component dimensions and responsive behaviour;
- specific icons, map treatment and micro-interactions.

**Required next input for pixel-level fidelity:** attach the Vanta Ride screenshot/export (or provide the screenshot directly in Cursor). Do not invent missing visual measurements.

## 7. Source

- [Vanta Ride — Dribbble project page](https://dribbble.com/shots/27476428-Vanta-Ride-Ride-Sharing-Mobile-App) — project description and published colour palette.
