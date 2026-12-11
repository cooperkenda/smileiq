import { describe, expect, it } from 'vitest';

import { externalHref } from './external-href';

describe('externalHref', () => {
  it('passes http and https addresses through', () => {
    expect(externalHref('https://www.example.ca/')).toBe(
      'https://www.example.ca/',
    );
    expect(externalHref('http://example.ca')).toBe('http://example.ca');
    expect(externalHref('  HTTPS://Example.ca  ')).toBe('HTTPS://Example.ca');
  });

  it('gives a bare domain a scheme', () => {
    expect(externalHref('www.example.ca')).toBe('https://www.example.ca');
    expect(externalHref('example.ca/book')).toBe('https://example.ca/book');
    expect(externalHref('//example.ca')).toBe('https://example.ca');
    expect(externalHref('example.ca:8080/x')).toBe('https://example.ca:8080/x');
  });

  it('refuses every other scheme', () => {
    expect(externalHref('javascript:alert(1)')).toBeNull();
    expect(externalHref('data:text/html,hi')).toBeNull();
    expect(externalHref('mailto:a@example.ca')).toBeNull();
  });

  it('returns null for nothing', () => {
    expect(externalHref(null)).toBeNull();
    expect(externalHref(undefined)).toBeNull();
    expect(externalHref('   ')).toBeNull();
  });
});
