# Supabase database

The one database SmileIQ uses, run locally through the Supabase CLI
(Postgres 17, project id `smileiq`, database container
`supabase_db_smileiq`). Run every CLI command from `web/` through its
`supabase:*` scripts, which pass `--workdir ..`; `pnpm supabase <args>` runs
any other CLI command the same way.

**Local only for now.** Never `supabase link`, `db push`, `migration
repair`, `pnpm supabase:deploy`, or anything else against the hosted
project, and never run a seed against production (root `CLAUDE.md`).

## Layout

| Path | What |
| --- | --- |
| `schemas/NN-name.sql` | The declarative schema: the source of truth for every table, view, function, grant and policy |
| `migrations/` | Timestamped migrations generated from the schema files and reviewed by hand |
| `seed.sql` | Reference data (sources, the technology catalog); runs first on reset |
| `seeds/*.sql` | Practice and DSO data, then `90-local-super-admin.sql` and `95-dev-tickets.sql`, in name order |
| `tests/database/*.test.sql` | pgTAP tests |
| `functions/research-practice/` | The AI research edge function (see its `README.md`) |
| `config.toml` | Local stack settings, including `[db.migrations] schema_paths` and `[db.seed] sql_paths` |

## Schema file numbering

The number orders the files by dependency. Keep new objects in the file for
their area; start a new file only for a new area.

| Numbers | Area | Files today |
| --- | --- | --- |
| 00 to 03 | Foundations: privileges and the private `kit` schema, enums, shared trigger functions, super admin checks | `00-privileges.sql`, `01-enums.sql`, `02-config.sql`, `03-super-admin.sql` |
| 10 to 17 | Product tables | `10-sources`, `11-organizations` (dsos, owners), `12-practices`, `13-providers`, `14-technologies`, `15-activity` (growth signals, review snapshots), `16-provenance` (field_provenance), `17-research-runs` |
| 20 | Views | `20-views.sql` (`practice_overview`) |
| 30 | Dev Tracker | `30-dev-tracker.sql` |
| 31 | Research admin | `31-research-admin.sql` (the `admin_research_*` functions behind `/admin/research`) |
| 32 | Practice events | `32-practice-events.sql` (the change log a trigger on `practices` writes) |
| 40 | Lead lists | `40-lead-lists.sql` |
| 50 | Market | `50-market.sql` (census population by small area, PostGIS) |

Enum values are appended at the end only (`alter type ... add value` always
appends), so the schema file and the migration history agree.

## The declarative workflow

1. Edit or add the schema file under `schemas/`.
2. From `web/`, generate a migration from the difference between the schema
   files and the migrations: `pnpm supabase:db:diff -f <short_name>`.
3. Review the migration by hand, following the rules below. Add a header
   comment saying what it does and what it depends on.
4. Apply it locally: `pnpm supabase migration up`.
5. Regenerate the types: `pnpm supabase:typegen` (writes
   `web/kit/supabase/src/database.types.ts` and `web/lib/database.types.ts`;
   never edit either by hand).
6. Add or update pgTAP tests and run `pnpm supabase:test`.

### What `db diff` gets wrong (fix by hand)

- It omits revokes, grants and comments. Copy them from the schema file into
  the migration yourself.
- A table made by a migration starts with Supabase's default full grants to
  `anon`, `authenticated` and `service_role`. Every new table needs its own
  `revoke all on <table> from public, anon, authenticated, service_role;`
  followed by explicit grants.
- Append new columns at the END of a table's declaration. A different column
  order reads as a changed table, and the diff then drops and recreates the
  views that depend on it (`practice_overview`, losing its `security_invoker`
  option).
- Do not add a timestamp trigger to `dev_tickets`: its functions set
  `updated_at` themselves, and the saved tickets must come back with their
  original dates after a reset.
- When several sessions change schemas at once, the diff picks up their
  objects too. Keep only your own objects in your migration.
- Read the whole diff: if it drops or recreates anything you did not touch,
  stop and find out why.

## Access model

- **Privileges** (`00-privileges.sql`): new functions in `public` are
  executable by nobody but their owner and the service role until granted.
  `anon` keeps `USAGE` on the `public` schema because the directory is
  public. Helpers never called through the API live in the private `kit`
  schema.
- **Product tables** (10 to 16, plus `practice_events` and the market
  tables): RLS on; `select` granted to `anon` and
  `authenticated` with a `using (true)` read policy; `all` to
  `service_role`. Writes come only from the service role (the research
  function and data loads).
- **`research_runs`**: private. RLS on with no policy; only the service role
  holds a grant. Super admins read it only through the `admin_research_*`
  functions (`31-research-admin.sql`).
- **`practice_overview`** is `security_invoker = true`, so it reads with the
  caller's own grants and RLS. Keep that option on every view.
- **Lead lists** (`lists`, `list_practices`): a signed-in user reads and
  writes only their own rows (`user_id = (select auth.uid())`); `anon` holds
  no grant.
- **Dev Tracker** (`dev_tickets`): RLS on with no policy, granted only to the
  service role. The admin page reads and writes through `admin_dev_*`
  functions (security definer, each calling
  `kit.require_dev_tracker_owner()`, granted to `authenticated`); Claude
  writes through `dev_tracker_save(jsonb)` and `dev_tracker_reply(text,
  text)`, granted to `service_role` only.
- **Super admin** (`03-super-admin.sql`): `public.is_super_admin()` reads
  `app_metadata.role = 'super-admin'` from the token;
  `public.is_active_super_admin()` also checks the auth user still has it;
  `kit.require_super_admin()` raises `42501` for anyone else. An admin-only
  function calls a `kit.require_*` check first.

A new table therefore needs, in the schema file and the migration: `enable
row level security`, the `revoke all ... from public, anon, authenticated,
service_role`, explicit grants, policies for what each role may do, indexes
on foreign keys, a table comment, and the `public.trigger_set_timestamps()`
trigger when it has `created_at` / `updated_at` (except `dev_tickets`).
Security definer functions set `search_path = ''`, check the caller first,
and revoke `execute` from `public` and `anon` before granting it.

## Seeds

- `pnpm supabase:reset` runs `web/scripts/dev-tracker-dump.sh` first (saving
  the local tickets to `seeds/95-dev-tickets.sql`), then `supabase db
  reset`, which re-applies the migrations and runs `seed.sql` and
  `seeds/*.sql`. A reset rebuilds the database every session shares.
- `seeds/90-local-super-admin.sql` creates the local super admin (its
  sign-in is in the file). Local only.
- `seeds/95-dev-tickets.sql` is rewritten by the dump script: never edit it
  by hand.
- Seeds are safe to run twice (`on conflict do nothing`, or filling only
  empty fields) and never run against production.

## pgTAP tests

- Files in `tests/database/*.test.sql`, run with `pnpm supabase:test` against
  the local stack.
- Each file runs in one transaction (`begin; ... rollback;`) with
  `create extension if not exists pgtap with schema extensions;` and
  `select no_plan();`.
- Callers are simulated with plain pgTAP: `set local role anon |
  authenticated | service_role` and `request.jwt.claims` set to the user's
  claims, as PostgREST does. Fixtures are inserted as `postgres` first.
- Test both sides of every access rule: what a role may do, and that the
  other roles cannot. There is one test file per area
  (`access-rules.test.sql` for the product tables, `research_runs` and the
  Dev Tracker, then `lead-lists`, `market`, `practice-events`,
  `research-admin`); a new schema area adds its own.

## Psql

Use the container's psql (the host's is older than the server):
`docker exec supabase_db_smileiq psql -U postgres`, with `-i` to pipe SQL in.

## Skills

- `/postgres-supabase-expert` (`.claude/skills/postgres-expert/`): schema
  design, RLS, migrations, pgTAP.
