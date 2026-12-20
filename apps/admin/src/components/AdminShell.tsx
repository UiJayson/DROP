'use client';

import { ADMIN_NAV } from '@drop/shared';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { adminStyles } from '../lib/admin-styles';

export function AdminShell({
  title,
  onSignOut,
  children,
}: {
  title: string;
  onSignOut: (() => void) | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  return (
    <main style={adminStyles.page}>
      <header style={adminStyles.header}>
        <div>
          <p style={adminStyles.wordmark}>DROP</p>
          <h1 style={adminStyles.h1}>{title}</h1>
        </div>
        {onSignOut ? (
          <button type="button" style={adminStyles.secondary} onClick={onSignOut}>
            Sign out
          </button>
        ) : null}
      </header>
      {onSignOut ? (
        <nav style={adminStyles.nav} aria-label="Admin operations">
          {ADMIN_NAV.map((item) => {
            const on = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{ ...adminStyles.navLink, ...(on ? adminStyles.navLinkOn : {}) }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
      {children}
    </main>
  );
}
