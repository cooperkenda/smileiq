---
name: server-action-builder
description: Create SmileIQ Next.js server actions with enhanceAction, a shared zod schema, and a result union the UI can show. Use when implementing mutations or form submissions (lead lists, Dev Tracker tickets, admin research runs) that need validation and a signed-in user or super admin. Invoke with /server-action-builder.
---

# Server Action Builder

You write type-safe server actions for SmileIQ (`web/`, Next.js 16). Read
`web/CLAUDE.md` (Data access) and `web/kit/CLAUDE.md` (`@kit/next`,
`@kit/admin`) first; they win over anything here.

## Workflow

### Step 1: The schema

Put the zod schema in `_lib/<name>.schema.ts` in the route's folder, never
in the actions file: a `'use server'` module may export only actions, and
the client form checks a draft with the same schema the server checks
again.

```ts
// web/app/(site)/lists/_lib/lists.schema.ts (trimmed)
import { z } from 'zod';

export const LIST_NAME_MAX_LENGTH = 80;

// Any 8-4-4-4-12 hex id: hand-written seed ids carry no version bits.
const IdSchema = z.guid();

// The messages are i18n keys: `FormMessage` translates them.
const ListNameSchema = z
  .string()
  .trim()
  .min(1, 'lists:errors.nameRequired')
  .max(LIST_NAME_MAX_LENGTH, 'lists:errors.nameTooLong');

export const UpdateListSchema = z.object({
  id: IdSchema,
  name: ListNameSchema,
  description: z.string().trim().max(500),
});

export type UpdateListResult =
  | { ok: true; list: { id: string; name: string } }
  | { ok: false; error: { code: string; message: string; field?: 'name' } };
```

- Mirror the database's own limits (the `check` constraints in
  `supabase/schemas/`) so the form refuses what the database would.
- Validation messages are locale keys when the form shows them.
- Export the result types from the schema file too, so the client can use
  them without importing the actions module's internals.

### Step 2: The action

Put actions in `_lib/server/<name>.actions.ts`:

```ts
'use server';

import { revalidatePath } from 'next/cache';

import { enhanceAction } from '@kit/next/actions';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

import { type UpdateListResult, UpdateListSchema } from '../lists.schema';

export const updateListAction = enhanceAction(
  async ({ id, name, description }): Promise<UpdateListResult> => {
    const { data, error } = await getSupabaseServerClient<Database>()
      .from('lists')
      .update({ name, description: description || null })
      .eq('id', id)
      .select('id, name')
      .maybeSingle();

    if (error) return databaseFailure(error);
    if (!data) return listNotFound(); // absent, or somebody else's (RLS)

    revalidatePath('/lists');
    revalidatePath(`/lists/${id}`);

    return { ok: true, list: data };
  },
  { schema: UpdateListSchema },
);
```

- `enhanceAction(fn, { schema, auth })` from `@kit/next/actions` parses the
  input with the schema (throwing on invalid input) and, unless
  `auth: false`, requires a signed-in user (redirecting to sign-in
  otherwise). `fn` gets the parsed data and the user (`JWTUserData`).
- `getSupabaseServerClient<Database>()` is the request's client: RLS
  applies, so a lead list action never adds its own `user_id` filter or
  check. The policies in `supabase/schemas/40-lead-lists.sql` already limit
  each user to their own rows, and `user_id` defaults to `auth.uid()`.
- Return a result union. Known database refusals map to a code and a locale
  key (`23505` unique violation becomes `duplicate-name` on the `name`
  field); anything else returns the database's own message. The UI shows it
  in a toast or under the field and rolls back (`DESIGN.md` §8 and §9).
- Revalidate every path that shows the change, with `revalidatePath`. The
  client then never calls `router.refresh()` after this action.
- Throw only for real faults (a failed read the action depends on); the
  caller's `catch` shows the message.

### Step 3: Admin actions

A super admin action wraps the whole `enhanceAction` in `adminAction`
(`@kit/admin/utils/admin-action`), which answers anyone else with a 404.
The database checks again: the action calls an `admin_*` function that
runs `kit.require_*` first, and the refusal message is the error shown.
Log every admin change with `getLogger()` (`@kit/shared/logger`):

```ts
export const setDevTicketStatusAction = adminAction(
  enhanceAction(
    async ({ id, status }, user): Promise<DevTicketResult> => {
      const { data, error } = await getSupabaseServerClient().rpc(
        'admin_dev_ticket_set_status',
        { p_id: id, p_status: status },
      );
      const result = toResult(data, error);
      if (result.ok) await audit('dev-ticket-status', user.id, id, { status });
      return result;
    },
    { schema: DevTicketStatusSchema },
  ),
);
```

Reference: `web/app/admin/dev-tracker/_lib/server/dev-tracker.actions.ts`.

### Step 4: Call it from the client

Apply the change locally, show `toast.loading`, then `toast.success` or
`toast.error` with the real message on the same toast id, and roll back on
failure (`DESIGN.md` §9). Forms are in `/react-form-builder`.

## Key patterns

1. **Schema in `_lib/<name>.schema.ts`**, action in
   `_lib/server/<name>.actions.ts`, pure rules in `_lib/<name>.ts` with a
   vitest test beside them (`/service-builder`).
2. **Trust RLS** for ownership; add checks only for rules RLS cannot
   express. Never reach for `getSupabaseServerAdminClient()` to get past a
   policy.
3. **`auth: false` only on purpose**: an action a visitor may call answers
   with a result instead of redirecting (`loadSaveToListStateAction` returns
   `signedIn: false`; `quickSavePractice` returns `reason: 'signed_out'`).
   It then checks the user itself with `requireUser(client)`
   (`@kit/supabase/require-user`).
4. **Idempotent writes**: let the database skip duplicates
   (`upsert(..., { onConflict, ignoreDuplicates: true })`) so repeat calls
   and races never fail.
5. **Country-agnostic**: no one country's codes or terms in a schema or
   message.
6. **No secrets to the client**: a server-only key (the research action's
   `RESEARCH_SECRET`) is read inside the action and never returned.

## File structure

```
web/app/(site)/lists/
├── _components/
│   ├── list-form-dialog.tsx
│   └── new-list-button.tsx
└── _lib/
    ├── lists.schema.ts
    ├── lists.schema.test.ts
    ├── save-to-list.ts
    ├── save-to-list.test.ts
    └── server/
        ├── lists.actions.ts
        └── lists.loader.ts
```

## Reference files

- [Reference](reference.md): `enhanceAction`, `adminAction`,
  `enhanceRouteHandler`, zod, revalidation, logging, clients.
- [Examples](examples.md): the real SmileIQ actions to copy from.
