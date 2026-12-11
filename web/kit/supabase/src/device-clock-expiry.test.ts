import { describe, expect, it } from 'vitest';

import {
  deviceClockFetch,
  isAuthTokenRequest,
  withDeviceClockExpiry,
} from './device-clock-expiry';

const SESSION = {
  access_token: 'a',
  refresh_token: 'r',
  expires_in: 3600,
  expires_at: 1762140000,
  token_type: 'bearer',
  user: { id: 'u1' },
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('isAuthTokenRequest', () => {
  it('spots the token endpoint, sign in and refresh alike', () => {
    expect(
      isAuthTokenRequest(
        'https://x.supabase.co/auth/v1/token?grant_type=refresh_token',
      ),
    ).toBe(true);
    expect(
      isAuthTokenRequest(
        new URL('https://x.supabase.co/auth/v1/token?grant_type=password'),
      ),
    ).toBe(true);
    expect(isAuthTokenRequest('https://x.supabase.co/auth/v1/user')).toBe(
      false,
    );
    expect(isAuthTokenRequest('https://x.supabase.co/rest/v1/rpc/x')).toBe(
      false,
    );
  });
});

describe('withDeviceClockExpiry', () => {
  it('drops the server clock expiry and keeps everything else', async () => {
    const body = await (await withDeviceClockExpiry(json(SESSION))).json();
    expect(body.expires_at).toBeUndefined();
    expect(body.expires_in).toBe(3600);
    expect(body.access_token).toBe('a');
    expect(body.user).toEqual({ id: 'u1' });
  });

  it('leaves errors, answers without expires_in and non JSON alone', async () => {
    const error = json({ error: 'x' }, 400);
    expect(await withDeviceClockExpiry(error)).toBe(error);
    const noIn = json({ expires_at: 1 });
    expect(await (await withDeviceClockExpiry(noIn)).json()).toEqual({
      expires_at: 1,
    });
    const text = new Response('ok');
    expect(await withDeviceClockExpiry(text)).toBe(text);
  });
});

describe('deviceClockFetch', () => {
  it('rewrites token answers only', async () => {
    const wrapped = deviceClockFetch(async () => json(SESSION));
    const token = await (
      await wrapped(
        'https://x.supabase.co/auth/v1/token?grant_type=refresh_token',
      )
    ).json();
    expect(token.expires_at).toBeUndefined();
    const other = await (
      await wrapped('https://x.supabase.co/rest/v1/rpc/x')
    ).json();
    expect(other.expires_at).toBe(1762140000);
  });
});
