import { readPublicSupabase, type SupabasePublicConfig } from '@drop/api-client';

export function readAdminSupabase(): SupabasePublicConfig | null {
  return readPublicSupabase({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}
