/**
 * A stored website or source address as a safe `href`: http(s) addresses pass
 * through, a bare domain gets `https://`, and anything with another scheme
 * (`javascript:`, `data:`, `mailto:`) is refused with null, so the caller
 * shows it as plain text.
 */
export function externalHref(url: string | null | undefined): string | null {
  const value = url?.trim();

  if (!value) return null;

  if (/^https?:\/\//i.test(value)) return value;

  // Any other scheme. A bare `host:port` (digits after the colon) is not one.
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value)) return null;

  if (value.startsWith('//')) return `https:${value}`;

  return `https://${value}`;
}
