/**
 * Sessions that ignore a wrong computer clock (2026-12-08; the phone app's
 * fix of 2026-11-02, `native/lib/supabase/device-clock-expiry.ts`). The auth
 * server sends each token's expiry as a clock time (`expires_at`) and
 * supabase-js checks it against the browser's clock, so a computer set an
 * hour or more ahead saw every new token as already expired and refreshed it
 * on every 30 second tick: one Windows browser refreshed 160 times in an
 * afternoon, two at a time, until the Health page flagged it.
 *
 * The fix: for token responses, drop `expires_at` and keep `expires_in`
 * (seconds); supabase-js then works the expiry out from the browser's own
 * clock, which is right however far off that clock is. The token's real
 * lifetime is still checked by the server. Pure; tested.
 */

/** Whether a request is the auth server's token endpoint (sign in or
 * refresh), whose answer carries the session. */
export function isAuthTokenRequest(input: unknown): boolean {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : typeof input === 'object' && input && 'url' in input
          ? String((input as { url: unknown }).url)
          : '';
  return url.includes('/auth/v1/token');
}

/** A token response with its clock-time expiry dropped (only when it also
 * carries `expires_in`, so supabase-js can work the expiry out itself);
 * anything else is handed back untouched. */
export async function withDeviceClockExpiry(
  response: Response,
): Promise<Response> {
  if (!response.ok) return response;
  let body: unknown;
  try {
    body = await response.clone().json();
  } catch {
    return response;
  }
  if (
    !body ||
    typeof body !== 'object' ||
    !('expires_at' in body) ||
    typeof (body as { expires_in?: unknown }).expires_in !== 'number'
  ) {
    return response;
  }
  const rest: Record<string, unknown> = {
    ...(body as Record<string, unknown>),
  };
  delete rest.expires_at;
  return new Response(JSON.stringify(rest), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

/** A fetch for the Supabase client that does the above on token answers.
 * `base` is called as a plain function, so pass a wrapper, never the
 * browser's own `fetch` unbound. */
export function deviceClockFetch(
  base: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
): typeof fetch {
  return async (input, init) => {
    const response = await base(input, init);
    return isAuthTokenRequest(input)
      ? withDeviceClockExpiry(response)
      : response;
  };
}
