import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.118.0';

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { readNinProviderConfig, sha256Hex, verifyNinWithProvider } from '../_shared/nin.ts';

function envMap(): Record<string, string | undefined> {
  return {
    NIN_PROVIDER: Deno.env.get('NIN_PROVIDER'),
    DOJAH_APP_ID: Deno.env.get('DOJAH_APP_ID'),
    DOJAH_SECRET_KEY: Deno.env.get('DOJAH_SECRET_KEY'),
    PREMBLY_API_KEY: Deno.env.get('PREMBLY_API_KEY'),
    PREMBLY_APP_ID: Deno.env.get('PREMBLY_APP_ID'),
    YOUVERIFY_API_KEY: Deno.env.get('YOUVERIFY_API_KEY'),
    SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
    SUPABASE_ANON_KEY: Deno.env.get('SUPABASE_ANON_KEY'),
    SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Use POST.' }, 405);
  }

  const env = envMap();
  const supabaseUrl = env.SUPABASE_URL ?? '';
  const anonKey = env.SUPABASE_ANON_KEY ?? '';
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return jsonResponse({ error: 'NIN verification is not configured on the server.' }, 503);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();
  if (userError || !user) {
    return jsonResponse({ error: 'Sign in first.' }, 401);
  }

  let nin = '';
  try {
    const body = (await req.json()) as { nin?: unknown };
    nin = typeof body.nin === 'string' ? body.nin.trim() : '';
  } catch {
    return jsonResponse({ error: 'Enter the 11-digit NIN.' }, 400);
  }
  if (!/^\d{11}$/.test(nin)) {
    return jsonResponse({ error: 'Enter the 11-digit NIN.' }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError || !profile) {
    return jsonResponse({ error: 'Finish sign-up first.' }, 400);
  }
  if (profile.status !== 'active') {
    return jsonResponse({ error: 'This account is paused.' }, 403);
  }

  const ninHash = await sha256Hex(nin);

  const { data: rider, error: riderError } = await admin
    .from('riders')
    .select('profile_id, nin_hash, nin_verification_status, nin_reference')
    .eq('profile_id', user.id)
    .maybeSingle();
  if (riderError || !rider) {
    return jsonResponse({ error: 'Submit the rider application first.' }, 400);
  }
  if (rider.nin_hash !== ninHash) {
    return jsonResponse({ error: 'This NIN does not match the submitted application.' }, 400);
  }
  if (rider.nin_verification_status === 'verified') {
    return jsonResponse({
      status: 'verified',
      reference: rider.nin_reference,
      idempotent: true,
    });
  }

  const { error: attemptError } = await admin.rpc('note_nin_verification_attempt', {
    p_profile_id: user.id,
  });
  if (attemptError) {
    return jsonResponse({ error: attemptError.message }, 429);
  }

  const config = readNinProviderConfig(env);
  if (!config.ok) {
    await admin.rpc('record_nin_verification', {
      p_profile_id: user.id,
      p_nin_hash: ninHash,
      p_status: 'pending',
      p_provider: 'unconfigured',
      p_reference: null,
      p_failure_code: 'unconfigured',
    });
    return jsonResponse({ error: config.error, status: 'pending' }, 503);
  }

  const result = await verifyNinWithProvider(config.provider, nin, env);
  const { error: recordError } = await admin.rpc('record_nin_verification', {
    p_profile_id: user.id,
    p_nin_hash: ninHash,
    p_status: result.status,
    p_provider: config.provider,
    p_reference: result.status === 'verified' ? result.reference : null,
    p_failure_code: result.status === 'verified' ? null : result.failureCode,
  });
  if (recordError) {
    return jsonResponse({ error: 'Could not store the NIN check result.', status: 'pending' }, 500);
  }

  if (result.status !== 'verified') {
    return jsonResponse(
      {
        status: result.status,
        error:
          result.status === 'pending'
            ? 'NIN check is unavailable. Try again shortly.'
            : 'The NIN could not be verified.',
      },
      result.status === 'pending' ? 503 : 422,
    );
  }

  return jsonResponse({ status: 'verified', reference: result.reference });
});
