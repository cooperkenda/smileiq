import { describe, expect, it } from 'vitest';

import { chunkIds, signInHref, uniqueIds } from './save-to-list';

describe('signInHref', () => {
  it('returns to the page the visitor is on', () => {
    expect(signInHref('/practices')).toBe('/auth/sign-in?next=/practices');
    expect(signInHref('/practices/academy-dental', '')).toBe(
      '/auth/sign-in?next=/practices/academy-dental',
    );
  });

  it('carries the query string inside next', () => {
    expect(signInHref('/practices', '?q=calgary&ownership=dso')).toBe(
      '/auth/sign-in?next=/practices%3Fq%3Dcalgary%26ownership%3Ddso',
    );

    const href = signInHref('/practices', '?q=calgary&ownership=dso');
    const next = new URL(href, 'http://localhost').searchParams.get('next');

    expect(next).toBe('/practices?q=calgary&ownership=dso');
  });

  it('links to plain sign-in for anything that is not a same-site path', () => {
    expect(signInHref('//evil.example')).toBe('/auth/sign-in');
    expect(signInHref('https://evil.example')).toBe('/auth/sign-in');
    expect(signInHref('')).toBe('/auth/sign-in');
  });
});

describe('uniqueIds', () => {
  it('keeps each id once, in first order', () => {
    expect(uniqueIds(['b', 'a', 'b', 'c', 'a'])).toEqual(['b', 'a', 'c']);
  });
});

describe('chunkIds', () => {
  const ids = (length: number) =>
    Array.from({ length }, (_, index) => `id-${index}`);

  it('is no calls for no ids', () => {
    expect(chunkIds([], 500)).toEqual([]);
  });

  it('is one call up to the limit', () => {
    expect(chunkIds(ids(1), 500)).toHaveLength(1);
    expect(chunkIds(ids(500), 500).map((chunk) => chunk.length)).toEqual([500]);
  });

  it('cuts a longer selection into runs of the limit', () => {
    expect(chunkIds(ids(501), 500).map((chunk) => chunk.length)).toEqual([
      500, 1,
    ]);
    expect(chunkIds(ids(1200), 500).map((chunk) => chunk.length)).toEqual([
      500, 500, 200,
    ]);
    expect(chunkIds(ids(1200), 500).flat()).toEqual(ids(1200));
  });

  it('drops repeats before cutting', () => {
    expect(chunkIds(['a', 'b', 'a', 'c', 'b'], 2)).toEqual([['a', 'b'], ['c']]);
  });

  it('refuses a batch size under one', () => {
    expect(() => chunkIds(['a'], 0)).toThrow(RangeError);
  });
});
