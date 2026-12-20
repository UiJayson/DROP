import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { readAdminSession } from './lib/admin-session';
import { readAdminSupabase } from './lib/supabase/env';

export async function proxy(request: NextRequest) {
  const config = readAdminSupabase();
  let response = NextResponse.next({ request });
  if (!config) {
    return response;
  }

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) {
          request.cookies.set(cookie.name, cookie.value);
        }
        response = NextResponse.next({ request });
        for (const cookie of cookiesToSet) {
          response.cookies.set(cookie.name, cookie.value, cookie.options);
        }
      },
    },
  });

  const path = request.nextUrl.pathname;
  const session = await readAdminSession(supabase);
  if (path.startsWith('/login')) {
    if (session.decision === 'allow') {
      return NextResponse.redirect(new URL('/kyc', request.url));
    }
    return response;
  }
  if (session.decision === 'sign-in' || session.decision === 'blocked') {
    const login = new URL('/login', request.url);
    if (session.decision === 'blocked') {
      login.searchParams.set('blocked', '1');
    }
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png).*)'],
};
