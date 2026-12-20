import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { readAdminSession } from './lib/admin-session';
import { adminProxyRedirect } from './lib/proxy-decision';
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
  const redirectTo = adminProxyRedirect(path, session.decision);
  if (redirectTo) {
    const login = new URL(redirectTo.pathname, request.url);
    if (redirectTo.blocked) {
      login.searchParams.set('blocked', '1');
    }
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png).*)'],
};
