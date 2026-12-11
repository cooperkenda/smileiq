import { describe, expect, it } from 'vitest';

import {
  type FieldProvenance,
  provenanceSourceUrl,
  toConfidenceLevel,
} from './provenance';

const row: FieldProvenance = {
  field_name: 'phone',
  confidence: 'estimated',
  verified_at: null,
  source_url: null,
  source: null,
};

describe('toConfidenceLevel', () => {
  it('keeps a known level', () => {
    expect(toConfidenceLevel('confirmed')).toBe('confirmed');
    expect(toConfidenceLevel('inferred')).toBe('inferred');
  });

  it('falls back to unverified', () => {
    expect(toConfidenceLevel(null)).toBe('unverified');
    expect(toConfidenceLevel('certain')).toBe('unverified');
  });
});

describe('provenanceSourceUrl', () => {
  it("prefers the row's own address", () => {
    expect(
      provenanceSourceUrl({
        ...row,
        source_url: 'https://clinic.example/contact',
        source: {
          name: 'Practice Website',
          url: 'https://clinic.example',
          reliability: 'estimated',
        },
      }),
    ).toBe('https://clinic.example/contact');
  });

  it("falls back to the source's address, then null", () => {
    expect(
      provenanceSourceUrl({
        ...row,
        source: {
          name: 'Registry',
          url: 'https://registry.example',
          reliability: 'confirmed',
        },
      }),
    ).toBe('https://registry.example');
    expect(provenanceSourceUrl(row)).toBeNull();
  });
});
