import { describe, expect, it } from 'vitest';

import { isNavigationItemActive } from './site-navigation';

describe('isNavigationItemActive', () => {
  it('matches the overview on the home page only', () => {
    const overview = { path: '/', end: true };

    expect(isNavigationItemActive('/', overview)).toBe(true);
    expect(isNavigationItemActive('/practices', overview)).toBe(false);
    expect(isNavigationItemActive('/dsos/passion', overview)).toBe(false);
  });

  it('never treats `/` as a prefix, even without `end`', () => {
    expect(isNavigationItemActive('/dsos', { path: '/' })).toBe(false);
  });

  it('matches a section on its own path and on every path under it', () => {
    const practices = { path: '/practices' };

    expect(isNavigationItemActive('/practices', practices)).toBe(true);
    expect(isNavigationItemActive('/practices/alpen-dental', practices)).toBe(
      true,
    );
  });

  it('does not match a sibling that only shares a prefix', () => {
    expect(
      isNavigationItemActive('/practices-map', { path: '/practices' }),
    ).toBe(false);
    expect(isNavigationItemActive('/dsos', { path: '/practices' })).toBe(false);
  });

  it('keeps an `end` section off its child pages', () => {
    expect(
      isNavigationItemActive('/lists/abc', { path: '/lists', end: true }),
    ).toBe(false);
  });
});
