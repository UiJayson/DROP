import { describe, expect, it } from 'vitest';

import { validateRiderDocument } from '@drop/shared';

describe('rider photo upload validation', () => {
  it('rejects disallowed types before a storage upload', () => {
    const svg = Uint8Array.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>', (char) =>
      char.charCodeAt(0),
    );
    const result = validateRiderDocument({ bytes: svg, declaredType: 'image/svg+xml' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe('Use a JPEG, PNG, or WebP photo.');
    }
  });
});
