---
name: supabase
description: "Use when doing ANY task involving Supabase in SmileIQ. Triggers: Supabase products (Database, Auth, Edge Functions, Realtime, Storage, Cron, Queues); client libraries and SSR integrations (supabase-js, @supabase/ssr) in Next.js; auth issues (sign-in, sign-out, sessions, JWT, cookies, getSession, getUser, getClaims, RLS); the Supabase CLI or MCP server; schema changes, migrations, security audits, Postgres extensions."
metadata:
  author: supabase
  version: "0.1.2"
  adapted: "SmileIQ: the repo's own rules come first; the general Supabase guidance follows."
---

# Supabase

Adapted from Supabase's `supabase` agent skill (the upstream copy is in
`.agents/skills/supabase/`, tracked in `skills-lock.json`). The SmileIQ
section comes first and wins wherever the two disagree.

## SmileIQ first

Read `supabase/CLAUDE.md` before any database work, and `web/kit/CLAUDE.md`
for the Supabase clients. Schema design, RLS and pgTAP work also goes
through `/postgres-supabase-expert` (`.claude/skills/postgres-expert/`).

- **Local only.** Everything runs against the local stack (project id
  `smileiq`, Postgres 17, container `supabase_db_smileiq`). Never run
  `supabase link`, `db push`, `migration repair`, `pnpm supabase:deploy`, or
  any command with `--linked` or `--project-ref`. Never run a seed against
  production.
- **The Supabase MCP server is off limits.** The `supabase` server in
  `.mcp.json` talks to the hosted project, so do not use its tools
  (`execute_sql`, `apply_migration`, `get_advisors` and the rest). Use the
  CLI with `--local` or the container's psql instead.
- **Run the CLI from `web/`.** The `supabase:*` scripts in
  `web/package.json` pass `--workdir ..`; `pnpm supabase <args>` runs any
  other command the same way (for example `pnpm supabase db advisors
  --local`).
- **psql**: `docker exec supabase_db_smileiq psql -U postgres` (add `-i` to
  pipe SQL in). The host's psql is older than the server.
- **Schema changes are declarative.** The files in `supabase/schemas/` are
  the source of truth. Edit them, then generate the migration with
  `pnpm supabase:db:diff -f <name>` and review it by hand
  (`supabase/CLAUDE.md`, "What `db diff` gets wrong"). Do not write a
  migration by hand from `supabase migration new`, and do not use
  `supabase db pull`.
- **Grants are explicit.** Every table revokes all from `public, anon,
  authenticated, service_role` and then grants exactly what each role needs;
  the access model is in `supabase/CLAUDE.md`.
- **Clients in the app**: `getSupabaseServerClient()` (RLS applies) in
  server components, loaders and actions; `getSupabaseServerAdminClient()`
  bypasses RLS, so avoid it; `useSupabase()` in a client component that must
  query Supabase. Server code checks the user with `requireUser(client)`
  (`@kit/supabase/require-user`), which verifies the token's claims, never
  `getSession()`.
- **Super admin** is `app_metadata.role = 'super-admin'`, checked by
  `public.is_super_admin()` and `public.is_active_super_admin()`
  (`supabase/schemas/03-super-admin.sql`). Never authorize on
  `user_metadata`.
- **Edge function**: `supabase/functions/research-practice/` (read its
  `README.md`). It writes with its own service role.
- **Environment**: variable names only. Never print or copy a key's value.

## Core Principles

**1. Supabase changes frequently: verify against the changelog and current docs before implementing.**
Do not rely on training data for Supabase features. Function signatures, config.toml settings, and API conventions change between versions.

First, fetch `https://supabase.com/changelog.md` (a lightweight summary index, not a heavy pull), scan for `breaking-change` tags relevant to your task, and follow the linked page for any that apply. Then look up the relevant topic using the documentation access methods below.

**2. Verify your work.**
After implementing any fix, run a test query to confirm the change works. A fix without verification is incomplete. In SmileIQ that means a query through the container's psql or `pnpm supabase db query --local`, and `pnpm supabase:test` for access rules.

**3. Recover from errors, don't loop.**
If an approach fails after 2 or 3 attempts, stop and reconsider. Try a different method, check documentation, inspect the error more carefully, and review relevant logs when available. Supabase issues are not always solved by retrying the same command, and the answer is not always in the logs, but logs are often worth checking before proceeding.

**4. Exposing tables to the Data API.**
A table is reachable through the Data (REST) API only when the `anon` or `authenticated` role holds a grant on it. In SmileIQ every table revokes the default grants and grants explicitly, so a table that is "unexpectedly inaccessible" is usually a missing `grant` in the schema file or in the migration (`db diff` leaves grants out). When granting public (`anon`/`authenticated`) access, always enable RLS too. See [Exposing a Table to the Data API](https://supabase.com/docs/guides/api/securing-your-api.md).

> Note that this is separate from RLS, which controls which _rows_ are visible once a table is accessible, not whether the table is accessible at all.

**5. RLS in exposed schemas.**
Enable RLS on every table in any exposed schema, which includes `public`. Tables in exposed schemas are reachable through the Data API when the `anon`/`authenticated` roles have access. For private schemas (SmileIQ's `kit`), prefer RLS as defense in depth. After enabling RLS, create policies that match the actual access model rather than defaulting every table to the same `auth.uid()` pattern: SmileIQ's product tables are readable by everyone, lead lists belong to their user, and the Dev Tracker and `research_runs` have no policy at all.

**6. Security checklist.**
When working on any Supabase task that touches auth, RLS, views, storage, or user data, run through this checklist. These are Supabase-specific security traps that silently create vulnerabilities:

- **Auth and session security**
  - **Never use `user_metadata` claims in JWT-based authorization decisions.** In Supabase, `raw_user_meta_data` is user-editable and can appear in `auth.jwt()`, so it is unsafe for RLS policies or any other authorization logic. Store authorization data in `raw_app_meta_data` / `app_metadata` instead.
  - **Deleting a user does not invalidate existing access tokens.** Sign out or revoke sessions first, keep JWT expiry short for sensitive apps, and for strict guarantees validate `session_id` against `auth.sessions` on sensitive operations. (This is why SmileIQ's admin gate uses `is_active_super_admin()`, which also checks the auth user.)
  - **If you use `app_metadata` or `auth.jwt()` for authorization, remember JWT claims are not always fresh until the user's token is refreshed.**

- **API key and client exposure**
  - **Never expose the `service_role` or secret key in public clients.** Prefer publishable keys for frontend code. Legacy `anon` keys are only for compatibility. In Next.js, any `NEXT_PUBLIC_` env var is sent to the browser.

- **RLS, views, and privileged database code**
  - **Views bypass RLS by default.** Use `create view ... with (security_invoker = true)`, as `practice_overview` does.
  - **UPDATE requires a SELECT policy.** In Postgres RLS, an UPDATE needs to first SELECT the row. Without a SELECT policy, updates silently return 0 rows: no error, just no change.
  - **`auth.role()` is deprecated: use the `TO` clause instead.** Specify the target role directly on the policy with `to authenticated` or `to anon`. Beyond deprecation, `auth.role() = 'authenticated'` breaks silently when anonymous sign-ins are enabled, because anonymous users carry the `authenticated` Postgres role.
    ```sql
    -- Deprecated (do not use)
    create policy "example" on table_name for select
    using ( auth.role() = 'authenticated' );
    ```
  - **`TO authenticated` alone is authentication without authorization (BOLA / IDOR).** It checks the role, not which rows a user can access. Combine it with an ownership predicate, as the lead list policies do:
    ```sql
    create policy "example" on table_name for select
    to authenticated
    using ( (select auth.uid()) = user_id );
    ```
  - **UPDATE policies require both `USING` and `WITH CHECK`.** Without `WITH CHECK`, a user can reassign a row's `user_id` to another user:
    ```sql
    create policy "example" on table_name for update
    to authenticated
    using ( (select auth.uid()) = user_id )
    with check ( (select auth.uid()) = user_id );
    ```
  - **`SECURITY DEFINER` functions bypass RLS.** They run with their creator's privileges. Never add `SECURITY DEFINER` to resolve a permission error; it removes access control without fixing the cause. Prefer `SECURITY INVOKER`.
  - **`SECURITY DEFINER` functions in `public` are callable by all roles** unless execute is revoked, because Postgres grants `EXECUTE` to `PUBLIC` by default. SmileIQ's `00-privileges.sql` removes that default for new functions, and its admin functions (`admin_dev_*`, `admin_research_*`) set `search_path = ''`, call a `kit.require_*` check first, and revoke `execute` from `public` and `anon` before granting it. Follow that pattern, and run `pnpm supabase db advisors --local` after changes.

- **Storage access control**
  - **Storage upsert requires INSERT + SELECT + UPDATE.** Granting only INSERT allows new uploads but file replacement (upsert) silently fails. SmileIQ uses no storage buckets today.

- **Dependency and supply-chain security**
  - **Always pin package versions and commit lockfiles** when installing Supabase packages (`pnpm --dir web add <pkg>`; `web/pnpm-lock.yaml`). See the [npm security guide](https://supabase.com/docs/guides/security/npm-security.md).

For any security concern not covered above, fetch the Supabase product security index: `https://supabase.com/docs/guides/security/product-security.md`

## Supabase CLI

Always discover commands via `--help`; never guess. The CLI structure changes between versions. From `web/`:

```bash
pnpm supabase --help                    # All top-level commands
pnpm supabase <group> --help            # Subcommands (e.g., pnpm supabase db --help)
pnpm supabase <group> <command> --help  # Flags for a specific command
pnpm supabase --version
```

Known gotchas:

- Pass `--local` to `db query` and `db advisors`; never `--linked`.
- New migrations come from `pnpm supabase:db:diff -f <name>`, never an invented filename.
- `pnpm supabase:reset` saves the Dev Tracker tickets and then rebuilds the database every session shares. Do not run it casually.

For CLI changelogs and version-specific features, consult the [CLI documentation](https://supabase.com/docs/reference/cli/introduction) or [GitHub releases](https://github.com/supabase/cli/releases).

## Supabase Documentation

Before implementing any Supabase feature, find the relevant documentation:

1. **Fetch docs pages as markdown**: any docs page can be fetched by appending `.md` to the URL path.
2. **Web search** for Supabase-specific topics when you don't know which page to look at.

(The MCP `search_docs` tool belongs to the hosted MCP server, which SmileIQ does not use.)

## Making and Committing Schema Changes

1. **Edit the schema file** for the area in `supabase/schemas/` (numbering in `supabase/CLAUDE.md`). To try SQL out first, run it in a transaction you roll back, through the container's psql.
2. **Generate the migration** from `web/`: `pnpm supabase:db:diff -f <short_name>`.
3. **Review it by hand**: add the revokes, grants and comments the diff omits, keep only your own objects, and stop if it drops or recreates anything you did not touch.
4. **Run advisors**: `pnpm supabase db advisors --local`. Fix any issues.
5. **Review the security checklist above** if your changes involve views, functions, triggers, or grants.
6. **Apply and regenerate**: `pnpm supabase migration up`, then `pnpm supabase:typegen`.
7. **Test**: add pgTAP tests and run `pnpm supabase:test`.

## Reference Guides

- **Skill Feedback**: [references/skill-feedback.md](references/skill-feedback.md)
  **MUST read when** the user reports that this skill gave incorrect guidance or is missing information.
