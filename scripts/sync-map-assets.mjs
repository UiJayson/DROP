#!/usr/bin/env node
/**
 * Copy the shared MapLibre worker into each Expo web public folder.
 * The worker is committed once under packages/ui/assets/maplibre.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'packages/ui/assets/maplibre/maplibre-gl-worker.js');
const targets = [
  resolve(root, 'apps/passenger/public/maplibre-gl-worker.js'),
  resolve(root, 'apps/rider/public/maplibre-gl-worker.js'),
];

for (const target of targets) {
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
}
