# DROP design v2 — tokens and components

> Historical Round 1–8 notes. Live Passenger, Rider, and Admin now share `packages/ui-tokens` brand values: black and white with restrained blue `#1D4ED8`. Do not reintroduce `#DE7E2B` or the old yellow chrome from this file.

The live tokens in `packages/ui-tokens` are unchanged. This set lives in `apps/passenger/src/v2/tokens.ts` and is only loaded when the URL has `?prototype=v2`.

## Font

One family token:

```ts
v2Font.family = 'Plus Jakarta Sans'
```

Weights are files of that family: `regular` 400, `medium` 500, `semibold` 600, `bold` 700. Screens set `fontWeight: 'normal'` and pick the file. Reason: the reference is a neutral geometric grotesque. Bricolage Grotesque stays the live app’s face. See `analysis.md`.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `canvas` | `#F2F2F3` | Page around the phone on a wide window |
| `bg` | `#FFFFFF` | Sheets and pages |
| `ink` | `#111111` | Primary buttons, route, selected pills |
| `text` | `#1A1A1A` | Primary type |
| `textSecondary` | `#8D8D93` | Support copy |
| `textTertiary` | `#B0B0B5` | Hints, inactive tabs |
| `fill` | `#F6F6F7` | Inputs, wheel bar |
| `fillStrong` | `#EFEFF1` | Pressed fills |
| `line` | `#E7E7EA` | Borders and rules |
| `accent` | `#DE7E2B` | Orb, selected keke border, destination dot, radar |
| `accentSoft` | `#FFF1E4` | Selected option wash |
| `origin` | `#E23A2F` | Route start |
| `bannerStart` / `bannerEnd` | `#FFECE1` / `#FDFCCF` | Schedule summary |
| `success` | `#1E8E4E` | Cash icon |
| `danger` | `#D92D20` | Restricted place, sign out |
| `onInk` | `#FFFFFF` | Type on black |

## Space, radius, size

Space: 4, 8, 12, 16, 20, 24, 32, 40. Page inset is 20.

Radius: 12, 16, 22, 28, and a full pill.

| Size | px |
| --- | --- |
| Button | 56 |
| Input | 52 |
| Chip | 36 |
| Circle control | 44 |
| Tab | 58 |
| Wheel row | 40 |

Type roles: `display`, `title`, `headline`, `body`, `label`, `caption`, `price`, `button`. Sizes are in `analysis.md`.

Shadows: `card`, `sheet`, `float`. Primary buttons are flat black.

## Components

All of these are in `apps/passenger/src/v2/chrome.tsx` unless noted.

| Component | Behaviour |
| --- | --- |
| `PrimaryButton` | Black pill, 56pt. `orb` adds the orange chevron circle used on the welcome button. |
| `CircleButton` | 44pt white circle, float shadow. Back, zoom, locate. |
| `Sheet` | White bottom sheet, 28pt top radius, 36×4 handle, scroll body, optional footer for the button or tab bar. |
| `ModalSheet` | Dimmed sheet for cash, call, share, and services. Close returns to the screen under it. |
| `TabBar` | Home, Trips, Account. Active icon and label are ink. |
| `Wheel` | Snap rows. Tap or flick. Used for day, hour, minute, and am/pm. |
| `NoticeBanner` | Near-black toast. Used for demo errors. Dismissable. |
| `KekePhoto` | The existing transparent keke asset, on welcome and on option cards. |
| Map keke | `kekeMarkerSvg()` — top-down, white body, one front wheel, two rear. |
| `MapStage` | MapLibre + the v2 light style. Road route from OSRM, straight line if that fails. |
| Fare stepper | Minus / amount / plus, ₦50, never under the Festac minimum. |

## Screens

| Screen | Route | What works |
| --- | --- | --- |
| Welcome | `welcome` | Continue |
| Phone | `phone` | Nigerian number check. No SMS. |
| Code | `otp` | Demo code `482913`, shown on the screen. Resend does not text. |
| Home | `home` | Where to, Ride, Schedule, Cash, Services, recents, tabs |
| Search | `search` | Filter, restricted place, pick a place |
| Pickup | `pickup` | Pan the map under “Pickup here”, landmark, confirm |
| Choose | `choose` | Two keke rows, fare stepper, cash sheet, request |
| Schedule | `schedule` | Pickup at / Drop-off by, wheel, next |
| Finding | `finding` | Radar, then sample offers |
| Offers | `offers` | Accept or pass. Empty state returns to the fare. |
| Trip | `trip` | PIN, call and share sheets (neither places a call or sends a link), sample boarded / end / cash |
| Rate | `rate` | Stars and tags, then home |
| Trips | `trips` | Sample history, including the ride just finished |
| Account | `account` | Profile, rider view, sign out |
| Rider | `rider` | Online, passengers aboard, sample request that is not sent |

Back pops the stack. If a modal sheet is open, back closes that first. Tabs clear the stack.
