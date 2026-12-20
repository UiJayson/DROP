import { Suspense } from 'react';

import { AdminSignIn } from '../../components/AdminSignIn';

export default function LoginPage() {
  return (
    <Suspense fallback={<p>Loading sign-in…</p>}>
      <AdminSignIn />
    </Suspense>
  );
}
