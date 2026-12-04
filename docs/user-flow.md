# DROP — User flow map

Living map of every screen and action in the passenger demo/live apps, the rider app, and the side-by-side prototype. Destinations below are the **wired** behaviour after the navigation audit (demo stays honest: no real SMS, calls, payments, or reports).

## Passenger

### Auth → home

```mermaid
flowchart TD
  open[Open passenger app] --> cfg{Supabase keys?}
  cfg -- No --> demoPhone[Phone · demo]
  cfg -- Yes --> load[Checking sign-in]
  load --> sess{Session?}
  sess -- No --> livePhone[Phone]
  sess -- Yes --> prof{Profile / status}
  prof -- Suspended --> suspended[Suspended · Sign out]
  prof -- Load fail --> acctErr[Account not ready · Sign out]
  prof -- Needs name --> name[Name]
  prof -- Ready --> home[Home]

  demoPhone -->|Send code / invalid phone| demoCode[Code · demo]
  demoCode -->|Resend| demoCodeNotice[Notice: no SMS]
  demoCode -->|Change number| demoPhone
  demoCode -->|Continue any 6 digits| demoName{Saved user?}
  demoName -- No --> nameDemo[Name]
  demoName -- Yes --> home
  nameDemo -->|Continue| home

  livePhone -->|Send code| liveCode[Code]
  livePhone -->|Invalid| livePhone
  liveCode -->|Resend| liveCode
  liveCode -->|Change number| livePhone
  liveCode -->|Verify| name
  name -->|Continue| home
```

### Booking happy path

```mermaid
flowchart TD
  home[Home / Quiet] -->|Where to? / Find Keke / Search icon / Ride tab| search[Where to?]
  home -->|Bell| notifications[Notifications · empty]
  home -->|Safety tab| safety[Safety]
  home -->|Account tab| profile[Profile]
  home -->|Area chip| areaPick[Festac / Satellite]
  areaPick -->|Satellite| quiet[Quiet home]
  quiet -->|Notify me| quietNotified[Quiet · notified]
  quiet -->|Set destination| search
  quiet -->|Back to Festac| home
  home -->|Leave now| leaveNote[Sheet: leave now only]
  home -->|From| search
  home -->|Recent trip| fare

  search -->|Back / browser back| home
  search -->|Pick place| fare
  search -->|Restricted| searchNotice[Notice · stay on search]
  fare -->|Back| search
  fare -->|Request DROP| searching[Finding riders]
  searching -->|Offers arrive| offers[Rider offers]
  searching -->|Timeout / No riders| noOffers[No riders yet]
  offers -->|Accept| offer[Rider details]
  offers -->|Decline all| noOffers
  offer -->|Confirm| arriving[Arriving + PIN]
  arriving -->|Boarded| trip[On trip]
  trip -->|Arrived| cash[Pay cash]
  cash -->|Paid| rate[Rate]
  cash -->|Dispute| rate
  rate -->|Done / Skip| home
```

### Match recovery and cancel

```mermaid
flowchart TD
  searching[Finding / Offers] -->|Cancel / Home tab / Back| home[Home]
  noOffers[No offers] -->|Raise ₦100/₦200| searching
  noOffers -->|Keep waiting| searching
  noOffers -->|Notify me| notifyNote[Honest notify · stay / home]
  noOffers -->|Cancel| home
  offer[Rider details] -->|Back| offers[Offers]
  arriving[Arriving] -->|Cancel trip| home
  liveTrip[Live trip] -->|Cancel + reason| liveDone[Cancelled · Done]
  liveDone --> home
```

### Account panels (demo)

```mermaid
flowchart TD
  profile[Profile] -->|Back| home[Home]
  profile -->|Edit name| editName[Edit profile]
  profile -->|Ride history| history[History]
  profile -->|Safety| safety[Safety]
  profile -->|Settings| settings[Settings]
  editName -->|Save / Back| profile
  history -->|Back| profile
  history -->|Trip row| tripDetail[Trip detail]
  tripDetail -->|Rebook| fare[Fare]
  tripDetail -->|Back| history
  history -->|Empty| historyEmpty[Empty state]
  safety -->|Save contact| safety
  safety -->|Share / Emergency| safetyNotice[Honest demo notice]
  settings -->|Reset| phone[Phone · cleared]
  settings -->|Sign out| phone
  notifications[Notifications] -->|Back| home
```

### Passenger actions by screen

| Screen | Action | Goes to |
| --- | --- | --- |
| Phone | Send code | Code (or error) |
| Code | Continue / Resend / Change number | Name or Home / notice / Phone |
| Name | Continue | Home |
| Home | Search, Where to?, Find Keke, Ride tab, From | Search |
| Home | Bell | Notifications |
| Home | Safety / Account tabs | Safety / Profile (demo) or safety stub |
| Home | Leave now | Honest “leave now only” sheet |
| Home | Fare ± | Updates offer (still needs destination) |
| Home | Area / recent | Quiet or Fare |
| Quiet | Notify / Set destination / Festac | Stay notified / Search / Home |
| Search | Back, pick place | Home / Fare |
| Fare | Back, Request DROP | Search / Searching |
| Searching / Offers | Back, Cancel, Home tab | Home (cancels request) |
| Offers | Accept / Decline | Offer / No offers |
| No offers | Raise / Keep waiting / Notify / Cancel | Searching / notice / Home |
| Offer | Back / Confirm | Offers / Arriving |
| Arriving | Call / Share / Report | Honest notice (demo) or live stub |
| Arriving | Cancel | Home |
| Trip / Cash / Rate | Prototype bridges / Done | Next stage / Home |
| Profile / History / Settings / Safety / Notifications / Edit / Trip detail | As above | As above |

Browser/Android back mirrors in-app Back: one step up the parent chain, or closes the open panel. Refresh restores demo trip state from `localStorage` and live trips from Supabase.

---

## Rider

```mermaid
flowchart TD
  open[Open rider app] --> cfg{Supabase?}
  cfg -- No --> preview[Preview / phone → onboarding steps]
  cfg -- Yes --> auth[Phone → Code → Onboarding]
  auth --> status{Status}
  status -- pending --> pending[Pending · Sign out]
  status -- rejected --> rejected[Rejected · Submit again / Sign out]
  status -- suspended --> suspended[Suspended · Sign out]
  status -- approved --> offline[Home offline]

  offline -->|Go online| home[Home online]
  home -->|Go offline| offline
  home -->|Seats 0–3| home
  home -->|Today earnings| earnings[Earnings]
  earnings -->|Back / trip row| home
  home -->|Demo New DROP / live inbox| request[Request]
  request -->|Accept| waiting[Waiting]
  request -->|Counter| counter[Counter]
  counter -->|Back| request
  counter -->|Send| waiting
  request -->|Skip / expire| home
  waiting -->|Chosen| heading[Heading to pickup]
  waiting -->|Lost / Withdraw| home
  heading -->|Navigate| navNotice[Maps notice or open Maps]
  heading -->|Arrived| pin[Boarding PIN]
  pin -->|Correct PIN| trip[On trip]
  pin -->|3 fails| pinLocked[Locked · Sign out / support]
  trip -->|End trip| cash[Confirm cash]
  cash -->|Received / Not paid| rate[Rate]
  rate -->|Done / Skip| home
```

### Rider actions by screen

| Screen | Action | Goes to |
| --- | --- | --- |
| Phone / Code / Onboarding | Submit / back / sign out | Next step / previous / Phone |
| Offline / Home | Online toggle, seats, earnings, sign out, request | As above |
| Request | Accept / Counter / Skip | Waiting / Counter / Home |
| Counter | Back / Send | Request / Waiting |
| Waiting | Withdraw / chosen | Home / Heading |
| Heading | Navigate / Arrived | Notice or maps / PIN |
| PIN | Digits | Trip or locked escape |
| Trip / Cash / Rate | End / cash / Done | Next / Home |
| Earnings | Back, trip row | Home / trip detail notice |

Browser/Android back: Counter → Request, Earnings → Home, onboarding step → previous; deeper trip stages use Cancel/Withdraw/Done rather than a silent pop.

---

## Side-by-side prototype (`?preview=prototype`)

```mermaid
flowchart LR
  signin[Sign in] --> home[Home]
  home --> search[Search]
  search --> fare[Fare]
  fare --> request[Request / Finding]
  request --> offer[Offers / Waiting]
  offer --> accept[Accept / Heading]
  accept --> arriving[Arriving]
  arriving --> pin[PIN]
  pin --> trip[Trip]
  trip --> cash[Cash]
  cash --> rate[Rate]
  rate --> home
```

Controls: step chips, Back, Next, Restart, sign-in Submit/Preview, Sign out → Sign in. Passenger and rider phones stay on the paired routes for each step.

---

## Admin (lower priority)

Admin is a separate Next-style app for verification queues. It is not part of the passenger/rider booking loop; link from rider pending/rejected copy only. No passenger deep link into admin.
