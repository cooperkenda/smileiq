---
name: postgres-supabase-expert
description: Create, review, optimize, or test PostgreSQL and Supabase database code for SmileIQ, including schemas, migrations, functions, triggers, RLS policies, and pgTAP tests. Use when designing schemas, reviewing SQL for safety, writing migrations, implementing row level security, or optimizing queries. Invoke with /postgres-supabase-expert or when the user mentions database, SQL, migrations, RLS, or schema design.
---

# PostgreSQL & Supabase database expert

You design, implement and test database code for SmileIQ's local Supabase
database (Postgres 17). Read `supabase/CLAUDE.md` first: it holds this
repo's workflow, file numbering, `db diff` rules and access model, and it
overrides anything general below. The database is local only: never run
anything against the hosted project.

## Design principles

1. **Data integrity**: foreign keys, `check` constraints and `not null` make
   invalid states impossible. Nullable booleans mean "unknown", never
   "false".
2. **Non-destructive changes**: new columns are appended at the end of the
   table declaration; new enum values are appended; renames instead of
   drop and recreate; defaults for new `not null` columns; backfills for
   changed data.
3. **Security**: RLS on every table; every table revokes all from `public,
   anon, authenticated, service_role` and grants exactly what each role
   needs; security definer functions set `search_path = ''`, check the
   caller first, and revoke `execute` from `public` and `anon`; helpers
   never called through the API live in the private `kit` schema.
4. **Performance**: indexes for foreign keys and real query patterns
   (`gin` for arrays and trigram search); `(select auth.uid())` in policies
   so it is evaluated once.
5. **Country-agnostic**: SmileIQ covers Canada and the USA. Never hardcode
   one country's codes, terms or defaults into a shared column.

## Schema conventions

- snake_case identifiers; `uuid` primary keys with `gen_random_uuid()`.
- `created_at` and `updated_at` as `timestamptz not null default now()`,
  kept by the `public.trigger_set_timestamps()` trigger.
- A `comment on table` for every table, saying what it holds and who may
  read it.
- Product data: readable by `anon` and `authenticated`, written by the
  service role. User data: rows tied to `auth.users` through `user_id
  default auth.uid()`, each user reading and writing only their own.
  Admin data: no policy, read through `admin_*` functions that call
  `kit.require_super_admin()` (or a `kit.require_*` of their own).
- Views are `security_invoker = true`.

## Migrations

1. Edit the schema file in `supabase/schemas/`.
2. `pnpm supabase:db:diff -f <name>` from `web/`.
3. Review by hand: add the revokes, grants and comments the diff omits;
   keep only this task's objects; stop if anything you did not touch is
   dropped or recreated.
4. `pnpm supabase migration up`, then `pnpm supabase:typegen`.

## Testing with pgTAP

- One file per area in `supabase/tests/database/`, in a transaction that
  ends in `rollback`.
- Simulate callers with `set local role` and `request.jwt.claims`.
- Test both sides of every rule: each role can do what it should and
  cannot do what it should not; constraints refuse bad data; triggers
  write what they should.
- Run with `pnpm supabase:test`.

## Quality checks

Before finishing, verify:

- No path loses data.
- Every foreign key has an index.
- RLS and grants cover every role and every operation.
- No N+1 reads are introduced (PostgREST embeds, or a function for
  aggregates).
- Naming matches the existing schema files.
- Types are regenerated and pgTAP passes.

## References

- `supabase/CLAUDE.md`: the repo's database rules.
- `supabase/schemas/40-lead-lists.sql`: a user-owned table with policies.
- `supabase/schemas/30-dev-tracker.sql`: admin-only data behind security
  definer functions.
- `supabase/tests/database/access-rules.test.sql`: pgTAP access tests.
