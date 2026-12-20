import { ReviewQueue } from '../../../components/ReviewQueue';
import { requireAdminPage } from '../../../lib/require-admin';

export default async function KycPage() {
  const mode = await requireAdminPage();
  return <ReviewQueue sample={mode === 'sample'} />;
}
