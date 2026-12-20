import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

function smsProviderConfigured(): { configured: boolean; provider: string | null } {
  const provider = (Deno.env.get('SMS_PROVIDER') ?? '').trim().toLowerCase();
  if (provider === 'termii' && (Deno.env.get('TERMII_API_KEY') ?? '').trim()) {
    return { configured: true, provider };
  }
  if (
    provider === 'twilio' &&
    (Deno.env.get('TWILIO_ACCOUNT_SID') ?? '').trim() &&
    (Deno.env.get('TWILIO_AUTH_TOKEN') ?? '').trim()
  ) {
    return { configured: true, provider };
  }
  return { configured: false, provider: provider || null };
}

Deno.serve((req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const status = smsProviderConfigured();
  if (!status.configured) {
    return jsonResponse(
      {
        ready: false,
        liveSms: false,
        error:
          'Production SMS OTP is not configured. Set SMS_PROVIDER and the matching secrets in Supabase Auth. This endpoint never sends a text message.',
      },
      503,
    );
  }

  return jsonResponse({
    ready: true,
    liveSms: false,
    provider: status.provider,
    note: 'Credentials are present. Delivery still depends on the Supabase Auth SMS provider or hook being configured. This endpoint does not send SMS.',
  });
});
