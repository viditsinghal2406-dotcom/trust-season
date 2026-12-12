import { describe, it, expect } from 'vitest';
import { encode, decode, DEFAULTS } from '../src/url.js';

describe('share link', () => {
  it('round-trips every setting', () => {
    const s = { seed: 42, mix: [0, 50, 50, 0, 0, 0, 0, 10], rounds: 2, noise: 0.05, mutation: 0.002, size: 20, mixed: true, custom: [0.5, 1, 0, 1, 0.25] };
    expect(decode('#' + encode(s))).toEqual(s);
  });
  it('falls back to defaults for junk', () => {
    expect(decode('#seed=abc&mix=1.2')).toEqual(DEFAULTS);
  });
});
