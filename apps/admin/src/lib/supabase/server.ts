import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { DropSupabase } from '@drop/api-client';

import { readAdminSupabase } from './env';

export async function createAdminServerClient(): Promise<DropSupabase | null> {
  const config = readAdminSupabase();
  if (!config) {
    return null;
  }
  const cookieStore = await cookies();
  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const cookie of cookiesToSet) {
            cookieStore.set(cookie.name, cookie.value, cookie.options);
          }
        } catch {
          // Server Components cannot always write cookies. Proxy refreshes them.
        }
      },
    },
  });
}
