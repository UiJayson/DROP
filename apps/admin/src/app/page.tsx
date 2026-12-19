import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

import { requireAdminPage } from '../lib/require-admin';
import { ReviewQueue } from '../components/ReviewQueue';

export default async function HomePage() {
  const mode = await requireAdminPage();
  if (mode === 'sample') {
    return <ReviewQueue sample />;
  }
  redirect('/kyc');
}
