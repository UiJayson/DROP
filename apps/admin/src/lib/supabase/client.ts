import { createBrowserClient } from '@supabase/ssr';
import type { DropSupabase } from '@drop/api-client';

import { readAdminSupabase } from './env';

export function createAdminBrowserClient(): DropSupabase | null {
  const config = readAdminSupabase();
  if (!config) {
    return null;
  }
  return createBrowserClient(config.url, config.anonKey);
}
