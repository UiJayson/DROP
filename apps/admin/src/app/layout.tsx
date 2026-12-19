import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { SentryBoot } from '../components/SentryBoot';
import { adminColors } from '../lib/admin-styles';
import './globals.css';

export const metadata: Metadata = {
  title: 'DROP Admin',
  description: 'DROP operations for Lagos Keke bookings.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          background: adminColors.canvas,
          color: adminColors.text,
        }}
      >
        <SentryBoot />
        {children}
      </body>
    </html>
  );
}
