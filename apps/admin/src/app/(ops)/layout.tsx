import type { ReactNode } from 'react';

import { requireAdminPage } from '../../lib/require-admin';

export const dynamic = 'force-dynamic';

export default async function OpsLayout({ children }: { children: ReactNode }) {
  await requireAdminPage();
  return children;
}
