import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('shared static assets', () => {
  it('keeps one MapLibre worker and WebP keke art', () => {
    const worker = join(root, 'assets/maplibre/maplibre-gl-worker.js');
    expect(existsSync(worker)).toBe(true);
    expect(statSync(worker).size).toBeGreaterThan(100_000);
    expect(existsSync(join(root, 'assets/keke/keke.webp'))).toBe(true);
    expect(existsSync(join(root, 'assets/keke/keke@2x.webp'))).toBe(true);
    expect(existsSync(join(root, 'assets/keke/keke@3x.webp'))).toBe(true);
    expect(existsSync(join(root, 'assets/keke/keke.png'))).toBe(false);
    expect(existsSync(join(root, 'assets/keke/keke@2x.png'))).toBe(false);
    expect(existsSync(join(root, 'assets/keke/keke@3x.png'))).toBe(false);
    expect(statSync(join(root, 'assets/keke/keke.webp')).size).toBeLessThan(40_000);
    expect(statSync(join(root, 'assets/keke/keke@3x.webp')).size).toBeLessThan(120_000);
  });
});
