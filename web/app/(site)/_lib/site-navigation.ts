/**
 * Whether a header navigation entry is the current page. `end` entries (the
 * overview at `/`) match their own path only; the others also match every
 * path under them.
 */
export function isNavigationItemActive(
  pathname: string,
  item: { path: string; end?: boolean },
): boolean {
  if (item.end || item.path === '/') {
    return pathname === item.path;
  }

  return pathname === item.path || pathname.startsWith(`${item.path}/`);
}
