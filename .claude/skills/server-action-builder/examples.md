# Server action examples

Real SmileIQ actions, trimmed. Read the full files before copying.

## Lead lists: a signed-in user's own rows

Location: `web/app/(site)/lists/_lib/server/lists.actions.ts`

Shared helpers sit at the top of the file, private to it:

```ts
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

function client() {
  return getSupabaseServerClient<Database>();
}

/** A database refusal as the result the UI shows. */
function databaseFailure(error: DatabaseError): ListActionFailure {
  if (error.code === UNIQUE_VIOLATION) {
    return failure('duplicate-name', 'lists:errors.duplicateName', 'name');
  }

  if (error.code === FOREIGN_KEY_VIOLATION) {
    return failure('practice-not-found', 'lists:errors.practiceNotFound');
  }

  return failure('failed', error.message || 'lists:errors.failed');
}
```

Create, with the first practices in the same call:

```ts
export const createListAction = enhanceAction(
  async ({ name, description, practiceIds }): Promise<CreateListResult> => {
    const { data, error } = await client()
      .from('lists')
      .insert({ name, description: description || null })
      .select('id, name')
      .single();

    if (error) return databaseFailure(error);

    const counts = await insertPractices(data.id, practiceIds ?? []);

    revalidateList(data.id);

    if (isFailure(counts)) return counts;

    return { ok: true, list: data, ...counts };
  },
  { schema: CreateListSchema },
);
```

Delete: zero rows back means absent or somebody else's, and the two read
the same:

```ts
export const deleteListAction = enhanceAction(
  async ({ id }): Promise<ListActionResult> => {
    const { data, error } = await client()
      .from('lists')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) return databaseFailure(error);
    if (!data?.length) return listNotFound();

    revalidatePath('/lists');

    return { ok: true };
  },
  { schema: DeleteListSchema },
);
```

Add many, idempotently: duplicates are skipped by the database, and the
rows that come back are the ones added:

```ts
const { data, error } = await client()
  .from('list_practices')
  .upsert(
    ids.map((practiceId) => ({ list_id: listId, practice_id: practiceId })),
    { onConflict: 'list_id,practice_id', ignoreDuplicates: true },
  )
  .select('practice_id');
```

## A visitor-safe read (`auth: false`)

The save buttons ask which lists hold a practice. A visitor gets
`signedIn: false`, never a redirect:

```ts
export const loadSaveToListStateAction = enhanceAction(
  async ({ practiceId }): Promise<SaveToListState> => {
    if (!(await signedInUserId())) return { signedIn: false };

    const [lists, memberships] = await Promise.all([
      client().from('lists').select('id, name, list_practices(count)').order('name'),
      practiceId
        ? client().from('list_practices').select('list_id').eq('practice_id', practiceId)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (lists.error) throw lists.error;
    if (memberships.error) throw memberships.error;

    // ...map to SaveToListOption[]
  },
  { schema: ListsForPracticeSchema, auth: false },
);
```

## Dev Tracker: super admin actions over database functions

Location: `web/app/admin/dev-tracker/_lib/server/dev-tracker.actions.ts`

```ts
export type DevTicketResult =
  { ok: true; ticket: DevTicket } | { ok: false; error: string };

async function audit(
  action: string,
  adminId: string,
  targetId: string,
  extra?: Record<string, unknown>,
) {
  const logger = await getLogger();
  logger.info(
    { name: 'admin-audit', action, adminId, targetId, ...extra },
    'Dev Tracker changed',
  );
}

export const createDevTicketAction = adminAction(
  enhanceAction(
    async ({ area, title, ask }, user): Promise<DevTicketResult> => {
      const { data, error } = await getSupabaseServerClient().rpc(
        'admin_dev_ticket_create',
        { p_area: area, p_title: title, p_ask: ask },
      );
      const result = toResult(data, error);
      if (result.ok) {
        await audit('dev-ticket-create', user.id, result.ticket.id);
      }
      return result;
    },
    { schema: DevTicketCreateSchema },
  ),
);
```

`admin_dev_ticket_create` is a security definer function in
`supabase/schemas/30-dev-tracker.sql` that calls
`kit.require_dev_tracker_owner()` first; its refusal comes back as
`error.message` and the board shows it.

## Admin research: a server-only secret and an edge function

Location: `web/app/admin/research/_lib/server/research.actions.ts`

`startResearchAction` reads `RESEARCH_SECRET` (server only, never
`NEXT_PUBLIC_`) inside the action, asks the database whether a run is
already going (`admin_research_runs`), then calls the `research-practice`
edge function with a timeout. Each missing setting returns a plain
`{ ok: false, error }` that tells Cooper what to set, by name only.

## The client side

Optimistic, with one toast id (from
`web/app/(site)/lists/_components/list-practices-table.tsx`):

```ts
function remove(row: ListTableRow) {
  setRowHidden(row.practiceId, true);
  const toastId = toast.loading(t('toasts.removing'));

  const rollback = (message: string) => {
    setRowHidden(row.practiceId, false);
    toast.error(message, { id: toastId });
  };

  void removePracticeFromListAction({ listId, practiceId: row.practiceId })
    .then((result) => {
      if (!result.ok) {
        rollback(t(result.error.message, { defaultValue: result.error.message }));
        return;
      }

      toast.success(t('toasts.removed', { name: row.name }), { id: toastId });
    })
    .catch((error: unknown) => rollback(errorText(error, t('errors.failed'))));
}
```
