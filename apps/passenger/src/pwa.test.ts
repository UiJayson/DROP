import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('passenger web manifest', () => {
  it('names DROP and uses a black background with Keke Yellow', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'),
    );
    expect(manifest.name).toBe('DROP');
    expect(manifest.short_name).toBe('DROP');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#09090B');
    expect(manifest.theme_color).toBe('#09090B');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    );
  });
});

describe('passenger service worker', () => {
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

  it('bumps the shell cache and never treats offline.html as the app shell', () => {
    expect(sw).toMatch(/drop-shell-v4/);
    expect(sw).toMatch(/shouldCacheAsShell/);
    expect(sw).toMatch(/offline\.html/);
    expect(sw).toMatch(/pathname\.includes\('offline\.html'\)/);
  });
});

describe('passenger offline page', () => {
  it('uses Bricolage Grotesque with a system fallback on the #09090B background', () => {
    const html = readFileSync(new URL('../public/offline.html', import.meta.url), 'utf8');
    expect(html).toMatch(/Bricolage Grotesque/);
    expect(html).toMatch(/system-ui/);
    expect(html.toLowerCase()).toMatch(/#09090b/);
  });
});

describe('demo honesty copy', () => {
  it('keeps live SMS wording in the shared sign-in and reserves demo wording for demo mode', () => {
    const source = readFileSync(
      new URL('../../../packages/ui/src/sign-in.tsx', import.meta.url),
      'utf8',
    );
    expect(source).toMatch(/We text a code/);
    expect(source).toMatch(/Sent by text to/);
    expect(source).toMatch(/demo\?: boolean/);
    expect(source).toMatch(/any 6 digits work/);
    expect(source).toMatch(/No text is sent/);
  });

  it('labels demo cash and unavailable trip tools honestly', () => {
    const ride = readFileSync(new URL('./screens/RideScreens.tsx', import.meta.url), 'utf8');
    expect(ride).toMatch(/Demo cash recorded/);
    expect(ride).toMatch(/Call is not available in the demo/);
    expect(ride).toMatch(/Share is not available in the demo/);
    expect(ride).toMatch(/Report is not available in the demo/);
    expect(ride).toMatch(/Paid/);
  });
});
