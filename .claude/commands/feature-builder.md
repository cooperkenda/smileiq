---
description: End-to-end SmileIQ feature implementation across the database, loaders, actions and UI, following the repo's CLAUDE.md files and DESIGN.md
---

# Feature Builder

Build a complete SmileIQ feature through every layer, following the repo's
own conventions. Before starting, read the root `CLAUDE.md`,
`web/CLAUDE.md`, `supabase/CLAUDE.md`, `DESIGN.md` and
`DESIGN-CHECKLIST.md`.

Use the skills for each phase:

- Database: `postgres-supabase-expert`
- Server actions: `server-action-builder`

## Phase 0: Dev Tracker

Save (or find) the ticket for this feature before writing code, with status
`In progress` (root `CLAUDE.md`, Dev Tracker), then run
`pnpm -s supabase:tracker:save` from `web/`. Any question for Cooper goes
through the AskUserQuestion prompt tool.

## Phase 1: Database

1. Put the objects in the schema file for their area,
   `supabase/schemas/NN-name.sql` (numbering in `supabase/CLAUDE.md`).
2. For each new table: RLS on, `revoke all ... from public, anon,
   authenticated, service_role`, explicit grants, policies, indexes on
   foreign keys, a table comment, and the timestamp trigger when it has
   `created_at` / `updated_at`.

   ```sql
   create table if not exists public.saved_searches (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
     name text not null check (char_length(btrim(name)) between 1 and 80),
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now()
   );

   comment on table public.saved_searches is 'A user''s saved explorer searches. Each user sees only their own.';

   create index if not exists saved_searches_user_id_idx on public.saved_searches (user_id);

   create trigger saved_searches_set_timestamps
   before insert or update on public.saved_searches
   for each row execute function public.trigger_set_timestamps();

   alter table public.saved_searches enable row level security;

   revoke all on table public.saved_searches from public, anon, authenticated, service_role;

   grant select, insert, update, delete on table public.saved_searches to authenticated;

   grant all on table public.saved_searches to service_role;

   create policy "saved_searches_read" on public.saved_searches for select
     to authenticated using (user_id = (select auth.uid()));
   ```

   Product data tables instead grant `select` to `anon, authenticated` with
   a `using (true)` read policy and leave writes to the service role.
3. From `web/`: `pnpm supabase:db:diff -f <name>`, then review the migration
   by hand: add the revokes, grants and comments the diff leaves out, keep
   only your own objects, and check nothing is dropped or recreated.
4. `pnpm supabase migration up`, then `pnpm supabase:typegen`.
5. Add a pgTAP file in `supabase/tests/database/` covering who may and may
   not read and write; run `pnpm supabase:test`.

## Phase 2: Server layer

In the route's folder:

1. **Schema** in `_lib/<name>.schema.ts` (zod), shared by the form and the
   action.
2. **Loader** in `_lib/server/<name>.loader.ts`: `import 'server-only'`,
   `cache()`, `getSupabaseServerClient<Database>()`, one wave of reads, throw
   on error.
3. **Actions** in `_lib/server/<name>.actions.ts`: `'use server'`,
   `enhanceAction(fn, { schema })` (wrapped in `adminAction` for admin
   pages), returning `{ ok: true, ... } | { ok: false, error }` with the
   database's own message.
4. Pure rules (filters, mappers, formatting) in `_lib/<name>.ts` with a
   vitest `_lib/<name>.test.ts` beside it.

## Phase 3: UI

In the route's `_components/`:

1. Reuse the shell: `SitePage`, `SitePageTitle`, `SectionCard`, `Field`,
   `SiteTable`, `ListEmptyState`, `Picker`, `Badge` (public pages), or
   `PageTitleBlock`, `SummaryTiles`, `DataTableSearch` (admin pages).
2. A skeleton component beside each async component, sharing its layout
   constants.
3. Every string through `Trans` / `t()` with keys added to
   `web/public/locales/en/<namespace>.json` (re-read the file first; a new
   namespace goes in `web/lib/i18n/i18n.settings.ts`).
4. Mutations optimistic, with `toast.loading`, the real error and rollback.
5. `data-test` on interactive elements.

## Phase 4: Page

```tsx
// web/app/(site)/things/page.tsx
function ThingsPage() {
  return (
    <SitePage>
      <SitePageTitle
        title={<Trans i18nKey={'things:title'} />}
        description={<Trans i18nKey={'things:description'} />}
      />

      <Suspense fallback={<ThingListSkeleton />}>
        <ThingList />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(ThingsPage);
```

- `loading.tsx` beside it: `<GlobalLoader displaySpinner={false} />`, the
  same title block, the same skeleton.
- A list with a detail route goes in a route group (`things/(list)/`).
- `generateMetadata` with the title from the locale file.

## Phase 5: Navigation

- Public: one line in `web/config/site-navigation.config.ts` with a
  `site:nav.*` key.
- Admin: the path in `web/config/paths.config.ts` and an item in `SECTIONS`
  in `web/app/admin/_components/admin-sidebar.tsx`.
- A full-height workspace page: its path in `WORKSPACE_PATHS`
  (`web/app/(site)/_components/site-footer-slot.tsx`).

## File structure

```
web/app/(site)/things/
├── (list)/
│   ├── page.tsx
│   └── loading.tsx
├── [slug]/
│   ├── page.tsx
│   ├── loading.tsx
│   ├── _components/
│   └── _lib/server/thing-profile.loader.ts
├── _components/
│   ├── thing-list.tsx
│   └── thing-list-skeleton.tsx
└── _lib/
    ├── thing.schema.ts
    ├── thing-filters.ts
    ├── thing-filters.test.ts
    └── server/
        ├── things.loader.ts
        └── things.actions.ts
```

## Final verification

From `web/` (lint and format scoped to your own files when other sessions
are active):

```bash
pnpm typecheck
pnpm exec eslint --fix <your files>
pnpm exec prettier --write <your files>
pnpm test
pnpm supabase:test
```

Walk the UI through `DESIGN-CHECKLIST.md`, look at it on
`http://localhost:3100`, run the `code-quality-reviewer` agent, then set the
ticket's `changed` and `check_steps`, status `Needs review`, and save the
tickets.
