import { redirect } from 'next/navigation';

import { readAdminSession } from './admin-session';
import { createAdminServerClient } from './supabase/server';

export async function requireAdminPage(): Promise<'sample' | 'live'> {
  const client = await createAdminServerClient();
  const session = await readAdminSession(client);
  if (session.decision === 'sample') {
    return 'sample';
  }
  if (session.decision !== 'allow') {
    redirect(session.decision === 'blocked' ? '/login?blocked=1' : '/login');
  }
  return 'live';
}
