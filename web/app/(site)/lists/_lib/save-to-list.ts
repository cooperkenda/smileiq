/**
 * The React-free rules behind the save buttons (`SaveToListButton`,
 * `SaveManyToListButton`): where "Sign in" leads, and how a long selection
 * is cut into calls. Kept apart from the components so they unit test
 * without a DOM.
 */

const SIGN_IN_PATH = '/auth/sign-in';

/**
 * The sign-in link that returns to the page the visitor is on. The path
 * reads as typed and its query string rides along encoded, so the query's
 * own `&` and `=` stay inside `next` (the same form `proxy.ts` builds for
 * the admin area). Anything that is not a same-site path links to plain
 * sign-in.
 */
export function signInHref(pathname: string, search = ''): string {
  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    return SIGN_IN_PATH;
  }

  return `${SIGN_IN_PATH}?next=${pathname}${encodeURIComponent(search)}`;
}

/** The ids once each, in their first order. */
export function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids)];
}

/**
 * The ids once each, cut into runs of at most `size`: one run per add call.
 * No ids is no runs.
 */
export function chunkIds(ids: readonly string[], size: number): string[][] {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError('A batch holds at least one id.');
  }

  const unique = uniqueIds(ids);
  const chunks: string[][] = [];

  for (let start = 0; start < unique.length; start += size) {
    chunks.push(unique.slice(start, start + size));
  }

  return chunks;
}
