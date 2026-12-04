import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { colors } from '@drop/ui-tokens';

import { SentryBoot } from '../components/SentryBoot';
import './globals.css';

export const metadata: Metadata = {
  title: 'DROP Admin',
  description: 'DROP operations for Lagos Keke bookings.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&family=Syne:wght@700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={{
          background: `linear-gradient(180deg, ${colors.gradTop} 0%, ${colors.gradBottom} 100%)`,
          color: colors.textPrimary,
        }}
      >
        <SentryBoot />
        {children}
      </body>
    </html>
  );
}
