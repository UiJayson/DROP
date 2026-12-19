# Production SMS OTP

Phone sign-in is already coded in the passenger, rider, and admin apps. Live Nigerian SMS is **not** configured. This note is the fail-closed checklist. It does not turn SMS on.

## What is true today

- Local Supabase can use the test codes in `supabase/config.toml` for the reserved `+234 800` sample numbers. Those codes are not sent to a real phone.
- Hosted projects ignore that local test block. Without a provider, real numbers cannot receive a DROP code.
- GitHub Pages still builds the passenger preview with empty Supabase keys. That preview is not the live authentication app.
- The `sms-otp-readiness` Edge Function reports whether `SMS_PROVIDER` and matching secrets exist. It never sends a text message. If secrets are missing it returns HTTP 503.

## What the owner still has to do

1. Choose a provider after checking cost, Nigerian delivery, sender ID rules, and Supabase compatibility. Termii and Twilio are options, not decisions.
2. Put provider secrets in Supabase Auth (or an Auth send-SMS hook). Do not put them in a phone app, GitHub Pages build, or `NEXT_PUBLIC_` / `EXPO_PUBLIC_` variable.
3. Keep the 60-second resend gap already used by the apps (`OTP_RESEND_SECONDS`) and the Auth rate limits in `supabase/config.toml`.
4. Confirm Nigerian E.164 formatting (`+234…`) with approved test numbers in a non-production project.
5. Only after that, run a controlled production smoke test.

## Secrets this project expects, once a provider is chosen

| Name | Where it lives |
| --- | --- |
| `SMS_PROVIDER` | Edge Function / Auth hook environment (`termii` or `twilio`) |
| `TERMII_API_KEY` | Server only |
| `TWILIO_ACCOUNT_SID` | Server only |
| `TWILIO_AUTH_TOKEN` | Server only |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Never ship this to a client. |

Until those values exist, treat production OTP as unavailable. Do not present a demo code as a real text message.
