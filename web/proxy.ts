import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { CsrfError, createCsrfProtect } from '@edge-csrf/nextjs';

import { isSuperAdmin } from '@kit/admin';
import { getSafeRedirectPath } from '@kit/shared/utils';
import { getCachedJwks } from '@kit/supabase/jwks-cache';
import { createMiddlewareClient } from '@kit/supabase/middleware-client';

import appConfig from '~/config/app.config';
import pathsConfig from '~/config/paths.config';

const CSRF_SECRET_COOKIE = 'csrfSecret';
const NEXT_ACTION_HEADER = 'next-action';
/** Every page under it is an auth page (sign in). */
const AUTH_PATH = '/auth';
/** No route lives here, so a rewrite to it draws the not-found page. */
const NOT_FOUND_PATH = '/404';

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|images|locales|assets|api/*|\\.well-known/).*)',
  ],
};

/** An auth read that failed only because the access token ran out. */
function isExpiredTokenError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return (
    code === 'bad_jwt' ||
    (typeof message === 'string' && /expired/i.test(message))
  );
}

/**
 * A login whose access token has run out while its cookie still reads live:
 * the browser stores the expiry from its own clock (device-clock-expiry.ts),
 * so a computer set ahead keeps a later expiry than the server's. Refresh it
 * once with the refresh token and read again.
 */
async function readRefreshingExpired<T extends { error: unknown }>(
  supabase: { auth: { refreshSession: () => Promise<{ error: unknown }> } },
  read: () => Promise<T>,
): Promise<T> {
  const first = await read();
  if (!isExpiredTokenError(first.error)) return first;
  const { error } = await supabase.auth.refreshSession();
  return error ? first : read();
}

/**
 * Reads a signed-in browser's Supabase session and keeps it fresh: reading
 * the claims through the middleware client refreshes an expired access token
 * and writes the new cookies onto the response.
 */
async function getUser(request: NextRequest, response: NextResponse) {
  const supabase = createMiddlewareClient(request, response);
  // Module-cached signing keys: local verification without a JWKS fetch on
  // every navigation (falls back to the library's fetch when unavailable).
  const jwks = await getCachedJwks();

  return readRefreshingExpired(supabase, () =>
    supabase.auth.getClaims(undefined, jwks ? { jwks } : undefined),
  );
}

export async function proxy(request: NextRequest) {
  // set a unique request ID for each request
  // this helps us log and trace requests. Set before the response is built:
  // NextResponse.next() copies the request headers when it is called.
  setRequestId(request);

  const response = NextResponse.next({
    request: { headers: request.headers },
  });

  // apply CSRF protection for mutating requests
  const csrfResponse = await withCsrfMiddleware(request, response);

  // append the action path to the request headers
  // which is useful for knowing the action path in server actions
  if (isServerAction(request)) {
    csrfResponse.headers.set('x-action-path', request.nextUrl.pathname);
  }

  // Only a browser carrying Supabase auth cookies has a session to read
  // (and refresh): a request without one costs no network call.
  const signedIn = hasSupabaseAuthCookie(request)
    ? await isSignedIn(request, csrfResponse)
    : false;

  // handle the routes that depend on who is asking; every other route is
  // public
  const { pathname } = request.nextUrl;

  if (isUnder(pathname, pathsConfig.app.admin)) {
    return (
      (await adminMiddleware(request, csrfResponse, signedIn)) ?? csrfResponse
    );
  }

  if (isUnder(pathname, AUTH_PATH)) {
    return authMiddleware(request, csrfResponse, signedIn) ?? csrfResponse;
  }

  return csrfResponse;
}

async function isSignedIn(request: NextRequest, response: NextResponse) {
  const { data, error } = await getUser(request, response);

  return Boolean(data?.claims) && !error;
}

/**
 * The super admin area (`/admin/*`): a signed-out visitor is sent to sign
 * in with a `next` back to the page; a signed-in user who is not an active
 * super admin gets the 404. The layout and every page check again
 * (`AdminGuard`), and so does every function the pages call.
 */
async function adminMiddleware(
  request: NextRequest,
  response: NextResponse,
  signedIn: boolean,
) {
  const { origin, pathname, search } = request.nextUrl;

  if (!signedIn) {
    // The path reads as typed; a query string rides along encoded, so its
    // own `&` and `=` stay inside `next`.
    const next = `${pathname}${encodeURIComponent(search)}`;

    return redirectKeepingCookies(
      new URL(`${pathsConfig.auth.signIn}?next=${next}`, origin),
      response,
    );
  }

  const client = createMiddlewareClient(request, response);
  const userIsSuperAdmin = await isSuperAdmin(client);

  // Not a super admin: the not-found page, as a 404, at the address asked
  // for (no route answers NOT_FOUND_PATH).
  if (!userIsSuperAdmin) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, origin), {
      status: 404,
    });
  }
}

/**
 * The auth pages (`/auth/*`): a signed-in user has no business on them and
 * goes on to `next` (a same-site relative path), else the home page.
 */
function authMiddleware(
  request: NextRequest,
  response: NextResponse,
  signedIn: boolean,
) {
  if (!signedIn) {
    return;
  }

  const nextPath = getSafeRedirectPath(
    request.nextUrl.searchParams.get('next'),
    pathsConfig.app.home,
  );

  return redirectKeepingCookies(
    new URL(nextPath, request.nextUrl.origin),
    response,
  );
}

/** Whether `pathname` is `prefix` itself or a page under it. */
function isUnder(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * A redirect that carries the cookies already set on the response it
 * replaces (a session refreshed during this request, the CSRF secret).
 */
function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);

  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));

  return redirect;
}

async function withCsrfMiddleware(
  request: NextRequest,
  response: NextResponse,
) {
  // set up CSRF protection
  const csrfProtect = createCsrfProtect({
    cookie: {
      secure: appConfig.production,
      name: CSRF_SECRET_COOKIE,
    },
    // ignore CSRF errors for server actions since protection is built-in
    ignoreMethods: isServerAction(request)
      ? ['POST']
      : // always ignore GET, HEAD, and OPTIONS requests
        ['GET', 'HEAD', 'OPTIONS'],
  });

  try {
    await csrfProtect(request, response);

    return response;
  } catch (error) {
    // if there is a CSRF error, return a 401 response
    if (error instanceof CsrfError) {
      return NextResponse.json('Invalid CSRF token', {
        status: 401,
      });
    }

    throw error;
  }
}

function isServerAction(request: NextRequest) {
  const headers = new Headers(request.headers);

  return headers.has(NEXT_ACTION_HEADER);
}

/** Supabase's session cookies are `sb-<ref>-auth-token`, split into
 * `.0`, `.1`, ... chunks when long. */
function hasSupabaseAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'));
}

/**
 * Set a unique request ID for each request.
 * @param request
 */
function setRequestId(request: Request) {
  request.headers.set('x-correlation-id', crypto.randomUUID());
}
