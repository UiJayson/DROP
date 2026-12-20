import { adminAccessDecision } from '@drop/shared';
import { loadProfile, type DropSupabase } from '@drop/api-client';

export async function readAdminSession(client: DropSupabase | null): Promise<{
  decision: ReturnType<typeof adminAccessDecision>;
  userId: string | null;
}> {
  if (!client) {
    return { decision: 'sample', userId: null };
  }
  const { data } = await client.auth.getUser();
  const userId = data.user?.id ?? null;
  if (!userId) {
    return {
      decision: adminAccessDecision({
        configured: true,
        signedIn: false,
        role: null,
        status: null,
      }),
      userId: null,
    };
  }
  const profile = await loadProfile(client, userId);
  return {
    decision: adminAccessDecision({
      configured: true,
      signedIn: true,
      role: profile?.role ?? null,
      status: profile?.status ?? null,
    }),
    userId,
  };
}
