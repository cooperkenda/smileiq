import { describe, expect, it } from 'vitest';

import {
  EMPTY_VALUE,
  formatBool,
  formatCityProvince,
  formatDate,
  formatNumber,
  formatVerified,
  provinceName,
  stripProtocol,
  titleCase,
} from './format';

describe('provinceName', () => {
  it('names a known province code', () => {
    expect(provinceName('AB')).toBe('Alberta');
    expect(provinceName('NL')).toBe('Newfoundland and Labrador');
  });

  it('returns an unknown code as is', () => {
    expect(provinceName('WA')).toBe('WA');
  });

  it('returns the placeholder for a missing code', () => {
    expect(provinceName(null)).toBe(EMPTY_VALUE);
    expect(provinceName(undefined)).toBe(EMPTY_VALUE);
    expect(provinceName('')).toBe(EMPTY_VALUE);
  });
});

describe('formatCityProvince', () => {
  it('joins the city and the province name', () => {
    expect(formatCityProvince('Calgary', 'AB')).toBe('Calgary, Alberta');
  });

  it('keeps whichever part exists', () => {
    expect(formatCityProvince('Calgary', null)).toBe('Calgary');
    expect(formatCityProvince(null, 'ON')).toBe('Ontario');
  });

  it('is empty, never a placeholder, when both are missing', () => {
    expect(formatCityProvince(null, null)).toBe('');
    expect(formatCityProvince('', undefined)).toBe('');
  });
});

describe('formatDate', () => {
  // Midday UTC, so the calendar day is the same in every time zone the
  // tests may run in.
  it('formats an ISO timestamp the en-CA way', () => {
    expect(formatDate('2026-07-01T12:00:00Z')).toBe('Jul 1, 2026');
    expect(formatDate('2026-12-25T12:00:00.000+00:00')).toBe('Dec 25, 2026');
  });

  it('returns the placeholder for a missing or invalid date', () => {
    expect(formatDate(null)).toBe(EMPTY_VALUE);
    expect(formatDate(undefined)).toBe(EMPTY_VALUE);
    expect(formatDate('')).toBe(EMPTY_VALUE);
    expect(formatDate('not a date')).toBe(EMPTY_VALUE);
  });

  it('returns the given fallback instead', () => {
    expect(formatDate(null, 'Never')).toBe('Never');
    expect(formatDate('nope', 'Never')).toBe('Never');
  });
});

describe('formatVerified', () => {
  it('formats a verified date', () => {
    expect(formatVerified('2026-08-13T12:00:00Z')).toBe('Aug 13, 2026');
  });

  it('says so when the record was never verified', () => {
    expect(formatVerified(null)).toBe('Not verified');
  });
});

describe('formatNumber', () => {
  it('adds thousands separators', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(118)).toBe('118');
    expect(formatNumber(1234567)).toBe('1,234,567');
  });

  it('returns the placeholder for a missing number', () => {
    expect(formatNumber(null)).toBe(EMPTY_VALUE);
    expect(formatNumber(undefined)).toBe(EMPTY_VALUE);
  });
});

describe('formatBool', () => {
  it('reads true and false as Yes and No', () => {
    expect(formatBool(true)).toBe('Yes');
    expect(formatBool(false)).toBe('No');
  });

  it('keeps unknown as null, never "No"', () => {
    expect(formatBool(null)).toBeNull();
    expect(formatBool(undefined)).toBeNull();
  });
});

describe('titleCase', () => {
  it('title-cases underscore, hyphen and space separated tokens', () => {
    expect(titleCase('owner_dentist')).toBe('Owner Dentist');
    expect(titleCase('patient-comms')).toBe('Patient Comms');
    expect(titleCase('new location')).toBe('New Location');
    expect(titleCase('dso')).toBe('Dso');
  });

  it('returns the placeholder for a missing value', () => {
    expect(titleCase(null)).toBe(EMPTY_VALUE);
    expect(titleCase('')).toBe(EMPTY_VALUE);
  });
});

describe('stripProtocol', () => {
  it('drops the scheme only', () => {
    expect(stripProtocol('https://www.example.ca/')).toBe('www.example.ca/');
    expect(stripProtocol('http://example.ca/book')).toBe('example.ca/book');
    expect(stripProtocol('example.ca')).toBe('example.ca');
  });
});
