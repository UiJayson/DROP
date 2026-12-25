export type WebSurface = 'passenger' | 'rider' | 'admin';

type LocationLike = {
  pathname?: string;
  search?: string;
  hash?: string;
};

function readLocation(): LocationLike {
  return (globalThis as { location?: LocationLike }).location ?? {};
}

function stripBase(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  if (trimmed === '/DROP' || trimmed.startsWith('/DROP/')) {
    const rest = trimmed.slice('/DROP'.length);
    return rest || '/';
  }
  return trimmed;
}

/** Resolve passenger / rider / admin from path, hash, or ?surface=. */
export function readWebSurface(location: LocationLike = readLocation()): WebSurface {
  const query = new URLSearchParams(location.search ?? '');
  const fromQuery = query.get('surface');
  if (fromQuery === 'rider' || fromQuery === 'admin' || fromQuery === 'passenger') {
    return fromQuery;
  }
  const hash = (location.hash ?? '').replace(/^#/, '');
  if (hash === '/rider' || hash === 'rider') {
    return 'rider';
  }
  if (hash === '/admin' || hash === 'admin') {
    return 'admin';
  }
  const path = stripBase(location.pathname ?? '/');
  if (path === '/rider' || path.endsWith('/rider')) {
    return 'rider';
  }
  if (path === '/admin' || path.endsWith('/admin')) {
    return 'admin';
  }
  return 'passenger';
}

export function webBasePath(pathname = readLocation().pathname ?? '/'): string {
  return pathname === '/DROP' || pathname.startsWith('/DROP/') ? '/DROP' : '';
}

export function surfaceHref(
  surface: WebSurface,
  pathname = readLocation().pathname ?? '/',
): string {
  const base = webBasePath(pathname);
  if (surface === 'passenger') {
    return `${base}/` || '/';
  }
  return `${base}/${surface}`;
}

/** Switch passenger, rider, or ops without the removed top header. */
export function goWebSurface(surface: WebSurface) {
  if (typeof history !== 'undefined') {
    history.pushState(null, '', surfaceHref(surface));
  }
  globalThis.dispatchEvent?.(new Event('popstate'));
}

/**
 * Future auth seam: live passenger/rider/admin sessions will gate these
 * surfaces. The web-first demo never calls this.
 */
export function webSurfaceRequiresAuth(_surface: WebSurface): boolean {
  return false;
}
