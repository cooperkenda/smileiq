/**
 * Company favicon via Google's public favicon service: a small identifying
 * logo next to a business, without hosting or copying the image ourselves.
 * Unknown domains return Google's generic globe rather than a 404.
 */
export function faviconUrl(
  domainOrUrl: string | null | undefined,
  size = 32,
): string | null {
  if (!domainOrUrl) return null;

  let domain = domainOrUrl.trim();

  if (domain.includes('://')) {
    try {
      domain = new URL(domain).hostname;
    } catch {
      return null;
    }
  }

  domain = domain.replace(/^www\./, '').replace(/\/.*$/, '');

  if (!domain.includes('.')) return null;

  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size}`;
}
