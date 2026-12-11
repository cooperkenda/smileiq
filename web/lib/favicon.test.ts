import { describe, expect, it } from 'vitest';

import { faviconUrl } from './favicon';

const S2 = 'https://www.google.com/s2/favicons';

describe('faviconUrl', () => {
  it('builds the Google s2 URL for a bare domain', () => {
    expect(faviconUrl('example.ca')).toBe(`${S2}?domain=example.ca&sz=32`);
  });

  it('reduces a full URL to its host, without www', () => {
    expect(faviconUrl('https://www.tamarackdental.ca/contact')).toBe(
      `${S2}?domain=tamarackdental.ca&sz=32`,
    );
    expect(faviconUrl('www.example.ca/path')).toBe(
      `${S2}?domain=example.ca&sz=32`,
    );
  });

  it('passes the requested size', () => {
    expect(faviconUrl('example.ca', 64)).toBe(`${S2}?domain=example.ca&sz=64`);
  });

  it('returns null when there is no usable domain', () => {
    expect(faviconUrl(null)).toBeNull();
    expect(faviconUrl(undefined)).toBeNull();
    expect(faviconUrl('')).toBeNull();
    expect(faviconUrl('localhost')).toBeNull();
    expect(faviconUrl('http://')).toBeNull();
  });
});
