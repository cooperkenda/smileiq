# SmileIQ

SmileIQ is a directory and lead-finding tool for dental practices in Canada
and the USA. Keep every schema, data source and line of copy
country-agnostic.

- **Public, read-only pages**: Overview, the Practices explorer (filter rail,
  Table / Map / Split views, a preview drawer), a practice profile, the DSO
  list and DSO profile, the Market map, and Lead lists (a signed-in user's
  saved lists of practices). A DSO is a dental service organization: a
  company that owns or runs many practices.
- **Provenance**: every data field carries its source and a confidence level
  (confirmed, estimated, inferred, unverified) and when it was last verified.
- **AI research**: the edge function `supabase/functions/research-practice`
  enriches practices and logs each run in `research_runs`.
- **Admin area** at `/admin`, for super admins: the Dev Tracker (the feature
  pipeline) and Research (being built: the AI research runs).
- Billing and gating are parked.

## Tech stack

- Next.js 16 (App Router, `proxy.ts`), React 19 with the React Compiler on,
  TypeScript (strict).
- Tailwind CSS 4 with CSS-first tokens in `web/styles/`; vendored shadcn
  components imported as `@kit/ui/<name>`; Hugeicons.
- Supabase (Postgres 17, Auth), run locally through the Supabase CLI.
- pnpm 10; Node 26.
- Started from Makerkit, like fsc-web. Not a monorepo: no Turborepo, no pnpm
  workspace. `web/` is its own pnpm project with its own lockfile.

## Repo structure

| Directory | Purpose | Details |
| --- | --- | --- |
| `web` | The Next.js app (pnpm). Run every command from here. | `web/CLAUDE.md` |
| `web/kit` | The Makerkit code folded into the app, imported as `@kit/<pkg>/...` through `web/tsconfig.json` paths | `web/kit/CLAUDE.md` |
| `supabase` | The database: declarative schemas, migrations, seeds, pgTAP tests, the edge function. `web`'s `supabase:*` scripts run the CLI with `--workdir ..` | `supabase/CLAUDE.md` |
| `tools/market-data` | Python scripts that build the market map's area and clinic files into `web/public/market/` | the scripts' headers |

A new `@kit/...` entry point is a new `paths` line in `web/tsconfig.json`
(vitest reads the same map). Add dependencies with `pnpm --dir web add <pkg>`.

### Until cutover

The repo root still holds the OLD Next.js app (`app/`, `components/`, `lib/`,
`scripts/`, `proxy.ts`, `package.json`, `node_modules`, and its config files).
It is legacy: never edit it; it is deleted at cutover. The new app in `web/`
runs on port 3100 until cutover, then moves to 3000. The root
`scripts/research.ts` targets the production database by default: never run
it.

## Essential commands

Run from `web/`:

```bash
pnpm typecheck                 # next typegen + tsc (read-only, project-wide)
pnpm lint:fix                  # eslint --fix, whole project
pnpm format:fix                # prettier --write on .ts/.tsx, whole project
pnpm test                      # vitest run
pnpm supabase:start            # start the local stack (or show its status)
pnpm supabase:status
pnpm supabase:db:diff -f name  # write a migration from the schema files
pnpm supabase migration up     # apply pending migrations locally
pnpm supabase:test             # pgTAP tests
pnpm supabase:db:lint
pnpm supabase:typegen          # regenerate database types (kit and app copies)
pnpm supabase:tracker:save     # save local Dev Tracker tickets to the seed file
pnpm supabase:reset            # saves tickets, then rebuilds the local database
```

`pnpm dev` is Cooper's shared dev server (see "Several sessions at once"):
do not start it. Never run `pnpm supabase:deploy` (see "Local only").

## Design system (MANDATORY for any UI work)

Every UI change follows `DESIGN.md` at the repo root (tokens, Hugeicons only,
shape tiers, spacing, the site shell, explorer and map patterns, copy,
loading) and is checked against `DESIGN-CHECKLIST.md` before it is called
done. Read both before UI work. Any prompt that delegates UI work to a
subagent or workflow MUST include `DESIGN.md` and `DESIGN-CHECKLIST.md` (the
relevant sections pasted in, or an instruction to read both files first) and
the Verification section below.

## Key patterns (quick reference)

| Pattern | Import | Details |
| --- | --- | --- |
| Server loaders | `import 'server-only'` + `cache()` in `_lib/server/*.loader.ts` | `web/CLAUDE.md` |
| Server actions | `enhanceAction` from `@kit/next/actions` | `web/CLAUDE.md` |
| Admin actions | `adminAction` from `@kit/admin/utils/admin-action` | `web/kit/CLAUDE.md` |
| Server client | `getSupabaseServerClient` from `@kit/supabase/server-client` | `web/kit/CLAUDE.md` |
| UI components | `@kit/ui/<name>` | `web/kit/CLAUDE.md` |
| Translations | `Trans` from `@kit/ui/trans` | `web/CLAUDE.md` |
| Loading states | skeleton `loading.tsx` with `<GlobalLoader displaySpinner={false} />` and `<Suspense>` | `DESIGN.md` §9 |

## Authorization

- Row level security (RLS) in the database enforces access. Product tables
  are readable by everyone (anon and authenticated) and written only by the
  service role; lead lists belong to their user; the Dev Tracker and
  `research_runs` are closed to the API roles. See `supabase/CLAUDE.md`.
- The admin client (`getSupabaseServerAdminClient`) bypasses RLS. Use it only
  where nothing else works, and validate by hand.
- **Super admin**: an auth user whose `app_metadata.role` is `super-admin`
  (checked by `public.is_super_admin()` and `public.is_active_super_admin()`
  in `supabase/schemas/03-super-admin.sql`). `app_metadata` is written only
  with the service role. The local super admin's sign-in is in
  `supabase/seeds/90-local-super-admin.sql`; sign in at
  `http://localhost:3100/auth/sign-in`.

## How we work with Cooper

### Questions go through the prompt tool

Any question that needs Cooper's answer is asked with the AskUserQuestion
prompt tool, never as plain text in a reply: he misses questions written in
replies. Every agent and session follows this. A subagent that cannot reach
the tool ends its report with the question, and the session that started it
asks Cooper with the tool.

### Act on asks

When Cooper asks for something, start it; do not wait for another
confirmation. This never covers commit, push, deleting files or data,
spending money, or anything against production: those still need his
explicit go-ahead.

### Commits

Commit or push only when Cooper asks.

### Local only for now

Never run `supabase link`, `supabase db push`, `supabase migration repair`,
`pnpm supabase:deploy`, or anything else against the hosted Supabase
project. That includes the `supabase` MCP server in `.mcp.json`, which talks
to the hosted project, and the root `scripts/research.ts`. Seeds, including
the local super admin (`90-local-super-admin.sql`) and the saved tickets
(`95-dev-tickets.sql`), must never run against production.

### Database access

Use the container's own psql: `docker exec supabase_db_smileiq psql -U
postgres` (add `-i` to pipe SQL in). The host's psql is older than the
server.

## Dev Tracker (MANDATORY for every agent and subagent)

Every change Cooper asks for is a ticket in the Dev Tracker: the table
`public.dev_tickets` (`supabase/schemas/30-dev-tracker.sql`), shown at
`http://localhost:3100/admin/dev-tracker`. Tickets live in the local
database only for now.

**Statuses**: `Requested`, `In progress`, `Needs review`, `Done`, `Parked`.

**Writing tickets.** Write only through the two service role functions,
never raw table edits, as the service role inside a transaction:

```bash
docker exec -i supabase_db_smileiq psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
set local role service_role;

-- New ticket: no id. Needs area and title; takes the next number; the id
-- becomes t<num>-<slug> (slug optional). Status defaults to In progress.
select num, id from public.dev_tracker_save(jsonb_build_object(
  'area', 'Practice Profile',
  'title', 'Show opening hours',
  'ask', 'Cooper''s own words',
  'status', 'In progress',
  'slug', 'opening-hours'));

-- Update: give the id; only the fields given change.
select num from public.dev_tracker_save(jsonb_build_object(
  'id', 't24-opening-hours',
  'changed', 'What changed, in plain words.',
  'check_steps', '### Open http://localhost:3100/practices ...',
  'status', 'Needs review'));

-- Reply on a ticket: adds Claude's reply and marks Cooper's follow-ups
-- answered.
select num from public.dev_tracker_reply('t24-opening-hours', 'Done: ...');
commit;
SQL
```

- `dev_tracker_save(p_ticket jsonb)` sets any of `area`, `title`, `ask`,
  `changed`, `check_steps`, `status`, `owner`, `step` (and `slug` for a new
  ticket). It never touches follow-ups.
- `dev_tracker_reply(p_id text, p_text text)` is the only way to write a
  follow-up.
- Cooper's unanswered follow-ups, to answer at the start of work:

  ```sql
  select id, title, follow_ups from public.dev_tickets
   where follow_ups @> '[{"by":"Cooper","answered":false}]';
  ```

**After any ticket change**, run `pnpm -s supabase:tracker:save` from `web/`
(`web/scripts/dev-tracker-dump.sh`). It rewrites
`supabase/seeds/95-dev-tickets.sql`, so the tickets survive a local reset.

**The flow:**

- **On a new ask**: save a ticket before or as you start: `area` (one of the
  areas in `DEV_AREA_GROUPS`, `web/app/admin/dev-tracker/_lib/dev-tracker.ts`;
  any other shows under Other), `title`, `ask` (Cooper's words), status
  `In progress`. One task, one area per ticket.
- **When built**: set `changed` (what changed, in plain words) and
  `check_steps` (plain-language steps Cooper can follow in his browser:
  which address to open, what to click, what he should see), and set status
  `Needs review`. Never set `Done`: Cooper does that.
- **Writing style**: ticket text is for a non-technical reader. No file
  paths, code or jargon unless Cooper asked for them. Lines starting `## `
  read as headings, `### ` as numbered steps, `- ` as bullets.
- **Delegating**: every subagent or workflow prompt names its ticket. The
  agent may write the ticket itself through the same functions, or end its
  report with a `Dev Tracker` block for the main session to log.

## Several sessions at once

Cooper often runs several Claude sessions in this folder at the same time.

- There is one shared dev server per folder (Next allows only one `next dev`
  in `web/`). Do not start or stop it. If it is down, tell Cooper.
- Re-read shared files (`web/config/*`, `web/public/locales/*`,
  `web/styles/*`, `web/lib/i18n/i18n.settings.ts`) right before editing
  them, and change only your own lines.
- Keep every import resolvable between steps: create a new file before
  deleting or renaming the old one, and update importers before removing an
  export. One missing module returns a 500 on every page of the shared
  server.
- Scope lint and format fixes to your own files (`pnpm exec eslint --fix
  <files>`, `pnpm exec prettier --write <files>`) when other sessions are
  active.
- In a migration, keep only your own objects (`supabase/CLAUDE.md`).

## Verification

**Mandatory for every agent and every UI edit.** Before reporting a UI
change as done:

1. Walk every touched element through `DESIGN-CHECKLIST.md`: hover state,
   `cursor-pointer`, alignment, spacing, empty, loading and error states,
   tokens, copy. A change is not done because it compiles.
2. Class overrides on a shared recipe go through `cn()`; string
   concatenation bypasses tailwind-merge (ESLint flags `+` in `className`).
3. When the change is visual, look at it rendered on the shared dev server
   (`http://localhost:3100`) rather than inferring from the diff, whenever
   the environment allows.

After implementing, always run from `web/`:

1. `pnpm typecheck`
2. `pnpm lint:fix`, scoped to your own files when other sessions are active
3. `pnpm format:fix`, scoped the same way
4. `pnpm test` when you touched tested code, and `pnpm supabase:test` when
   you touched the database
5. The `code-quality-reviewer` agent (`.claude/agents/`)
