import { describe, expect, it } from 'vitest';

import {
  RIDER_DOCUMENT_MAX_BYTES,
  sniffRiderDocumentMime,
  validateRiderDocument,
} from './documents';

function bytesFrom(values: number[], size = values.length): Uint8Array {
  const out = new Uint8Array(Math.max(size, values.length));
  out.set(values);
  return out;
}

function asciiBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    out[index] = text.charCodeAt(index);
  }
  return out;
}

const jpeg = bytesFrom([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const png = bytesFrom([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const webp = bytesFrom([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

describe('rider document validation', () => {
  it('accepts JPEG, PNG, and WebP signatures', () => {
    expect(sniffRiderDocumentMime(jpeg)).toBe('image/jpeg');
    expect(validateRiderDocument({ bytes: png, declaredType: 'image/png' })).toMatchObject({
      ok: true,
      ext: 'png',
    });
    expect(validateRiderDocument({ bytes: webp, declaredType: 'image/webp' }).ok).toBe(true);
  });

  it('rejects SVG, HTML, mismatched types, and oversized files', () => {
    const svg = asciiBytes('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const html = asciiBytes('<!doctype html><html></html>');
    expect(validateRiderDocument({ bytes: svg, declaredType: 'image/svg+xml' }).ok).toBe(false);
    expect(validateRiderDocument({ bytes: html, declaredType: 'text/html' }).ok).toBe(false);
    expect(validateRiderDocument({ bytes: jpeg, declaredType: 'image/png' })).toEqual({
      ok: false,
      message: 'The file type does not match the photo contents.',
    });
    expect(
      validateRiderDocument({
        bytes: bytesFrom([0xff, 0xd8, 0xff], RIDER_DOCUMENT_MAX_BYTES + 1),
        declaredType: 'image/jpeg',
      }),
    ).toEqual({ ok: false, message: 'Use a photo smaller than 8 MB.' });
  });
});
