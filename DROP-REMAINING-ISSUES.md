# DROP remaining issues

These items are still open after the independent review. None of them were papered over with fake vendor success.

## Production blockers

1. **Nigerian SMS OTP is not configured.** Live phone sign-in cannot send a real text until the owner chooses Termii, Twilio, or another Supabase-compatible provider.
2. **NIN vendor credentials are unset.** `verify-nin` fails closed to `pending`. Real riders cannot be treated as identity-verified.
3. **Routing provider is unset / `route-proxy` is not deployed.** Live maps fall back to a labelled straight line. Public `router.project-osrm.org` stays rejected.
4. **Launch zone is unconfirmed.** Ikeja is active. Festac is present and inactive.
5. **Admin Vercel project and domain are unconfirmed.** `drop` vs `drop-j5ro` was not changed.
6. **Additive migrations are not applied to hosted `drop-practice`.** Includes `20261220120000_final_review_hardening.sql`.
7. **GitHub Pages still builds without Supabase keys** and correctly opens the labelled demo, not a live account.

## Remaining security risks

- KYC Storage still trusts declared MIME + path. Magic-byte sniffing is in the official client only.
- Admin CSP still allows `'unsafe-inline'` and `'unsafe-eval'`.
- `admin_mark_nin_manual_review` can approve a rider without a vendor check. That is an ops exception and needs a named owner policy.
- `shared_trip_view` is callable by `anon`. Entropy is the control; there is no extra rate limit.
- Hosted Security/Performance Advisors were not re-run in this review.

## Remaining product gaps

- Masked calling is not configured. Live Call opens the assigned rider number when present.
- `EXPO_PUBLIC_DROP_SUPPORT_PHONE` is optional. PIN lockout copy asks the passenger to contact support even if no number is set.
- Push delivery is not configured. Notification preferences save locally to the account; they do not prove a push was sent.
- `?legacy=1` rollback trip screen still lacks Call / Share / Report / Rating.
- Rider can remain online while location pings fail; matching goes stale until GPS recovers.
- Out-of-zone pickup can move the pin to Allen Avenue with a notice. The request stays blocked until the passenger confirms.
- Duplicate passenger modes remain for rollback: live v2, `?legacy=1`, `?prototype=v2`, demo, FlowPrototype.
- P3-2 repo hygiene (stale branches, PR #12) is documented and not executed.

## External dependencies

- NIN: Dojah, Prembly, Youverify, or another reviewed vendor, plus Edge Function secrets.
- SMS: Termii, Twilio, or another provider in Supabase Auth.
- Routing: private OSRM/Valhalla URL or Google Routes, plus `route-proxy` secrets.
- Optional support phone in E.164.
- Push / VAPID or native push credentials.
- Owner approval before hosted apply, function deploy, Vercel config, merge to `main`, closing PR #12, or deleting remote branches.
