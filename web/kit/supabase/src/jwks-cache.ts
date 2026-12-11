import type { SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseClientKeys } from './get-supabase-client-keys';

type GetClaimsOptions = NonNullable<
  Parameters<SupabaseClient['auth']['getClaims']>[1]
>;

export type Jwks = NonNullable<GetClaimsOptions['jwks']>;

/** How long a fetched key set is reused (mirrors auth-js's own JWKS_TTL). */
const JWKS_TTL_MS = 10 * 60_000;

let cached: { jwks: Jwks; fetchedAt: number } | null = null;
let inflight: Promise<Jwks | null> | null = null;

/**
 * The project's JWT signing keys, cached at module scope. `getClaims()`
 * verifies an asymmetric (ES256 / RS256) token locally, but it keeps its
 * key cache on the GoTrue client instance, and every server request builds
 * a fresh client, so without this every `requireUser` call paid a network
 * round trip to `/auth/v1/.well-known/jwks.json` before it could read the
 * session. Pass the result as `getClaims(undefined, { jwks })`; auth-js
 * still falls back to its own fetch when a token's `kid` is not in the set
 * (key rotation), and to `getUser()` for symmetric keys.
 *
 * Returns null when the keys cannot be fetched, so callers degrade to the
 * library's default behavior instead of failing auth.
 */
export function getCachedJwks(): Promise<Jwks | null> {
  if (cached && Date.now() - cached.fetchedAt < JWKS_TTL_MS) {
    return Promise.resolve(cached.jwks);
  }

  if (!inflight) {
    inflight = fetchJwks().finally(() => {
      inflight = null;
    });
  }

  return inflight;
}

async function fetchJwks(): Promise<Jwks | null> {
  try {
    const keys = getSupabaseClientKeys();

    const response = await fetch(`${keys.url}/auth/v1/.well-known/jwks.json`, {
      headers: { apikey: keys.publicKey },
    });

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as { keys?: unknown };

    if (!Array.isArray(body.keys) || body.keys.length === 0) {
      return null;
    }

    cached = { jwks: body as Jwks, fetchedAt: Date.now() };

    return cached.jwks;
  } catch {
    return null;
  }
}
