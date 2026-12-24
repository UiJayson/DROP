import { describe, expect, it } from 'vitest';

import { readWebSurface, surfaceHref, webSurfaceRequiresAuth } from './surface';

describe('web surface routing', () => {
  it('opens passenger at / and reads rider and admin from path, hash, or query', () => {
    expect(readWebSurface({ pathname: '/', search: '', hash: '' })).toBe('passenger');
    expect(readWebSurface({ pathname: '/rider', search: '', hash: '' })).toBe('rider');
    expect(readWebSurface({ pathname: '/DROP/admin', search: '', hash: '' })).toBe('admin');
    expect(readWebSurface({ pathname: '/', search: '?surface=rider', hash: '' })).toBe('rider');
    expect(readWebSurface({ pathname: '/', search: '', hash: '#/admin' })).toBe('admin');
  });

  it('keeps GitHub Pages base paths in generated hrefs', () => {
    expect(surfaceHref('passenger', '/DROP/')).toBe('/DROP/');
    expect(surfaceHref('rider', '/DROP/')).toBe('/DROP/rider');
    expect(surfaceHref('admin', '/')).toBe('/admin');
  });

  it('does not require auth in the web-first demo', () => {
    expect(webSurfaceRequiresAuth('passenger')).toBe(false);
    expect(webSurfaceRequiresAuth('rider')).toBe(false);
    expect(webSurfaceRequiresAuth('admin')).toBe(false);
  });
});
