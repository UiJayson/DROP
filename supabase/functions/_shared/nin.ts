export type NinProviderId = 'dojah' | 'prembly' | 'youverify';

export type ProviderConfig = { ok: true; provider: NinProviderId } | { ok: false; error: string };

export type ProviderResult =
  | { status: 'verified'; reference: string }
  | { status: 'failed'; failureCode: string }
  | { status: 'pending'; failureCode: string };

const allowed: NinProviderId[] = ['dojah', 'prembly', 'youverify'];

export function readNinProviderConfig(env: Record<string, string | undefined>): ProviderConfig {
  const provider = (env.NIN_PROVIDER ?? '').trim().toLowerCase();
  if (!allowed.includes(provider as NinProviderId)) {
    return {
      ok: false,
      error:
        'NIN verification is not configured. Set NIN_PROVIDER to dojah, prembly, or youverify and add that provider’s secrets.',
    };
  }

  if (
    provider === 'dojah' &&
    (!(env.DOJAH_APP_ID ?? '').trim() || !(env.DOJAH_SECRET_KEY ?? '').trim())
  ) {
    return { ok: false, error: 'Dojah credentials are missing. NIN verification is unavailable.' };
  }
  if (
    provider === 'prembly' &&
    (!(env.PREMBLY_API_KEY ?? '').trim() || !(env.PREMBLY_APP_ID ?? '').trim())
  ) {
    return {
      ok: false,
      error: 'Prembly credentials are missing. NIN verification is unavailable.',
    };
  }
  if (provider === 'youverify' && !(env.YOUVERIFY_API_KEY ?? '').trim()) {
    return {
      ok: false,
      error: 'Youverify credentials are missing. NIN verification is unavailable.',
    };
  }

  return { ok: true, provider: provider as NinProviderId };
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyNinWithProvider(
  provider: NinProviderId,
  nin: string,
  env: Record<string, string | undefined>,
): Promise<ProviderResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    if (provider === 'dojah') {
      const response = await fetch(
        `https://api.dojah.io/api/v1/kyc/nin?nin=${encodeURIComponent(nin)}`,
        {
          headers: {
            AppId: env.DOJAH_APP_ID ?? '',
            Authorization: env.DOJAH_SECRET_KEY ?? '',
          },
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        return { status: 'pending', failureCode: 'provider_unavailable' };
      }
      const body = (await response.json()) as { entity?: { nin?: string }; reference_id?: string };
      if (body.entity?.nin) {
        return { status: 'verified', reference: body.reference_id ?? `dojah_${nin.slice(-4)}` };
      }
      return { status: 'failed', failureCode: 'not_found' };
    }

    if (provider === 'prembly') {
      const response = await fetch('https://api.prembly.com/identitypass/verification/vnin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.PREMBLY_API_KEY ?? '',
          'app-id': env.PREMBLY_APP_ID ?? '',
        },
        body: JSON.stringify({ number_nin: nin }),
        signal: controller.signal,
      });
      if (!response.ok) {
        return { status: 'pending', failureCode: 'provider_unavailable' };
      }
      const body = (await response.json()) as { status?: boolean; reference?: string };
      if (body.status) {
        return { status: 'verified', reference: body.reference ?? `prembly_${nin.slice(-4)}` };
      }
      return { status: 'failed', failureCode: 'not_found' };
    }

    const response = await fetch('https://api.youverify.co/v2/api/identity/ng/nin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        token: env.YOUVERIFY_API_KEY ?? '',
      },
      body: JSON.stringify({ id: nin, isSubjectConsent: true }),
      signal: controller.signal,
    });
    if (!response.ok) {
      return { status: 'pending', failureCode: 'provider_unavailable' };
    }
    const body = (await response.json()) as { success?: boolean; data?: { id?: string } };
    if (body.success) {
      return { status: 'verified', reference: body.data?.id ?? `youverify_${nin.slice(-4)}` };
    }
    return { status: 'failed', failureCode: 'not_found' };
  } catch {
    return { status: 'pending', failureCode: 'provider_timeout' };
  } finally {
    clearTimeout(timer);
  }
}
