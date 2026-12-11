/**
 * Pure display helpers for the public pages: province names, en-CA dates and
 * numbers, nullable booleans, enum labels. No React, no server imports.
 */

/**
 * The placeholder glyph for a value that is not known. A mark, not copy:
 * `Field` and the tables draw it muted.
 */
export const EMPTY_VALUE = '—';

const PROVINCE_NAMES: Record<string, string> = {
  AB: 'Alberta',
  BC: 'British Columbia',
  MB: 'Manitoba',
  NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador',
  NS: 'Nova Scotia',
  NT: 'Northwest Territories',
  NU: 'Nunavut',
  ON: 'Ontario',
  PE: 'Prince Edward Island',
  QC: 'Quebec',
  SK: 'Saskatchewan',
  YT: 'Yukon',
};

/** Full province name for a two letter code; an unknown code is returned as is. */
export function provinceName(code: string | null | undefined): string {
  if (!code) return EMPTY_VALUE;

  return PROVINCE_NAMES[code] ?? code;
}

/** "Calgary, Alberta", either part alone, or an empty string for neither. */
export function formatCityProvince(
  city: string | null | undefined,
  provinceCode: string | null | undefined,
): string {
  return [city, provinceCode ? provinceName(provinceCode) : null]
    .filter(Boolean)
    .join(', ');
}

/** Human-readable date, e.g. "Jul 1, 2026". Null or invalid: the fallback. */
export function formatDate(
  value: string | null | undefined,
  fallback: string = EMPTY_VALUE,
): string {
  if (!value) return fallback;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return fallback;

  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/** "Not verified" when a record has never been verified. */
export function formatVerified(value: string | null | undefined): string {
  return formatDate(value, 'Not verified');
}

/** Thousands-separated number, e.g. "1,234". */
export function formatNumber(value: number | null | undefined): string {
  if (value == null) return EMPTY_VALUE;

  return new Intl.NumberFormat('en-CA').format(value);
}

/**
 * A nullable boolean where null means unknown, never "No". Null stays null so
 * `Field` draws its empty placeholder.
 */
export function formatBool(value: boolean | null | undefined): string | null {
  if (value == null) return null;

  return value ? 'Yes' : 'No';
}

/** Title-cases an enum or slug token, e.g. "owner_dentist" to "Owner Dentist". */
export function titleCase(value: string | null | undefined): string {
  if (!value) return EMPTY_VALUE;

  return value
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** A URL as it reads in a link label: no scheme. */
export function stripProtocol(url: string): string {
  return url.replace(/^https?:\/\//, '');
}
