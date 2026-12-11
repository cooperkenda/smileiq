# Server action reference

Source of truth: `web/kit/next/src/actions/index.ts`,
`web/kit/next/src/routes/index.ts` and
`web/kit/admin/src/lib/server/utils/admin-action.ts`.

## enhanceAction

```ts
import { enhanceAction } from '@kit/next/actions';

export const myAction = enhanceAction(
  async (data, user) => {
    // data: the schema's parsed output
    // user: JWTUserData (undefined when auth: false)
    return { ok: true };
  },
  {
    schema: MySchema, // optional zod schema
    auth: true, // optional; true by default
  },
);
```

| Option | Type | Default | Behavior |
| --- | --- | --- | --- |
| `schema` | zod schema | none | `safeParseAsync` on the input; throws `Error(issue message)` when it fails |
| `auth` | `boolean` | `true` | `requireUser(getSupabaseServerClient())`; redirects to sign-in when there is no user |

`user` is `JWTUserData` from `@kit/supabase/types`. With `auth: false`, the
action gets `undefined` and checks the user itself when it needs one:

```ts
import { requireUser } from '@kit/supabase/require-user';

const result = await requireUser(getSupabaseServerClient());
const userId = result.error ? null : result.data.id;
```

A schema failure throws, so an action that must answer every caller with
a result (`quickSavePractice`) takes a loose schema and checks the value
itself.

## adminAction

```ts
import { adminAction } from '@kit/admin/utils/admin-action';

export const doThingAction = adminAction(
  enhanceAction(async (data, user) => { /* ... */ }, { schema }),
);
```

It calls `isSuperAdmin(client)` (the database's `is_active_super_admin()`)
and calls `notFound()` for anyone else. Always put it outside
`enhanceAction`.

## enhanceRouteHandler

No app route uses it yet (`web/app/api/version/route.ts` is a plain
handler), but it is there for a JSON endpoint:

```ts
import { NextResponse } from 'next/server';

import { enhanceRouteHandler } from '@kit/next/routes';

export const POST = enhanceRouteHandler(
  async ({ body, user, request, params }) => {
    return NextResponse.json({ ok: true });
  },
  { schema: MyBodySchema, auth: true },
);
```

An invalid body answers `400` with `{ error: 'Invalid request body' }`
(`INVALID_REQUEST_BODY_ERROR`); the issues go to the server log only.
Prefer a server action for anything a SmileIQ page calls.

## Zod (v4)

```ts
import { z } from 'zod';

// Ids: z.guid() accepts any 8-4-4-4-12 hex id, including hand-written seed
// ids. z.uuid() also checks the version bits.
const Id = z.guid();

// Trimmed text with the database's limits; messages are locale keys
const Name = z
  .string()
  .trim()
  .min(1, 'lists:errors.nameRequired')
  .max(80, 'lists:errors.nameTooLong');

// A closed set from a typed constant
export const DevTicketStatusSchema = z.object({
  id: z.string().min(1).max(100),
  status: z.enum(DEV_STATUSES),
});

// Batches with a ceiling
const PracticeIds = z.array(Id).min(1).max(500);

// Reuse by extension
export const UpdateListSchema = ListFormSchema.extend({ id: Id });

export type ListFormValues = z.infer<typeof ListFormSchema>;
```

Keep a schema's limits equal to the database's `check` constraints.

## Revalidation

```ts
import { revalidatePath } from 'next/cache';

revalidatePath('/lists');
revalidatePath(`/lists/${listId}`);
```

Revalidate every path that renders the changed rows. A client that called
an action which revalidates never calls `router.refresh()` as well.

## Redirect

SmileIQ's actions return results and let the client navigate (the New list
toast offers `Open` and calls `router.push`). If an action must
`redirect()` (from `next/navigation`), call it last and outside any
`try`/`catch`: it works by throwing.

## Logging

```ts
import { getLogger } from '@kit/shared/logger';

const logger = await getLogger();

logger.info(
  { name: 'admin-audit', action, adminId, targetId },
  'Dev Tracker changed',
);
logger.error({ name: 'lists', listId, error }, 'Could not add practices');
```

Admin changes are always logged (`admin-audit`). Context object first,
message second. Never log secrets or a whole user record.

## Supabase clients

```ts
// The request's client: RLS applies. Use this.
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

const client = getSupabaseServerClient<Database>();

// Bypasses RLS. Avoid; validate by hand where it is unavoidable.
import { getSupabaseServerAdminClient } from '@kit/supabase/server-admin-client';
```

App code takes `Database` from `~/lib/database.types`, never from
`@kit/supabase/database` (ESLint enforces it).

## Database errors

| Code | Meaning | Typical result |
| --- | --- | --- |
| `23505` | unique violation | `duplicate-name`, under the field |
| `23503` | foreign key violation | `practice-not-found` |
| `23514` | check violation | the schema should have caught it first |
| `42501` | insufficient privilege (`kit.require_*`) | the database's message |
| `PGRST116` | `.single()` found no row | use `.maybeSingle()` and a not-found result |
