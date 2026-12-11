# Web application

The Next.js 16 app (App Router, React 19, the React Compiler, Tailwind 4).
This folder is its own pnpm project: run every command from here. Visual
rules live in the root `DESIGN.md` and `DESIGN-CHECKLIST.md`; this file does
not restate them.

## Path aliases (`tsconfig.json`, read by vitest too)

| Alias | Points at |
| --- | --- |
| `~/*` | `app/*` (for example `~/(site)/practices/_lib/practice-point`, `~/admin/_components/admin-header`) |
| `~/lib/*` | `lib/*` |
| `~/components/*` | `components/*` |
| `~/config/*` | `config/*` |
| `@kit/<pkg>/...` | `kit/<pkg>/src/...`, one `paths` line per entry point (`web/kit/CLAUDE.md`) |

## Route organization

```
app/
├── layout.tsx, loading.tsx, error.tsx, global-error.tsx, not-found.tsx
├── (site)/                 # the public site: SiteHeader, page, footer slot
│   ├── _components/        # the site shell and shared public pieces
│   ├── _lib/               # provenance, external links, navigation (+ server/)
│   ├── (overview)/         # /
│   ├── practices/          # /practices (the explorer), practices/[slug] (profile)
│   ├── dsos/               # dsos/(list)/ is /dsos, dsos/[slug]/ the DSO profile
│   ├── market/             # /market
│   └── lists/              # lead lists (signed-in users)
├── auth/                   # sign-in (email and password; no sign-up)
├── admin/                  # the super admin area (dev-tracker/)
└── api/version/            # route handler
```

Shared, route-independent code sits outside `app/`: `components/` (shared
components such as `picker.tsx`, `page-title-block.tsx`,
`list-empty-state.tsx`), `lib/` (`format.ts`, `favicon.ts`, `map-tiles.ts`,
`i18n/`, `server/`, `database.types.ts`), `config/` (`app.config.ts`,
`paths.config.ts`, `site-navigation.config.ts`,
`feature-flags.config.ts`) and `styles/`.

`proxy.ts` (Next 16's middleware) refreshes the Supabase session, checks the
CSRF token on server actions, sends signed-out visitors from `/admin` to
sign-in, and answers a non-admin on `/admin` with a 404.

## File conventions

- **Folders per route**: `_components/` for the route's components, `_lib/`
  for its pure helpers and schemas, `_lib/server/` for server-only code. The
  leading underscore keeps a folder out of routing.
- **File names are kebab-case**, with role suffixes:
  - `*.loader.ts`: a server read (below).
  - `*.actions.ts`: server actions (below).
  - `*.schema.ts`: zod schemas shared by a form and its action.
  - `*.test.ts`: a unit test, beside its source.
  - `*.lazy.tsx`: a client-only module loaded with `next/dynamic` (maps).
  - `*-skeleton.tsx`: the skeleton that mirrors a component, beside it.
- **Exports are named.** Default exports are only for Next's special files
  (`page`, `layout`, `loading`, `error`, `not-found`) and, by the existing
  Makerkit convention, the config objects in `config/`.
- **Route groups** (a folder in parentheses) add no URL segment. Use one to
  stop a parent `loading.tsx` from flashing on child routes: a list and its
  detail page share a folder, so the list goes in a group with its own
  `loading.tsx` (`dsos/(list)/` beside `dsos/[slug]/`; the overview in
  `(overview)/`).
- **Split on touch**: when you edit a component file that is already 1,500
  lines or more, first extract the piece you are changing into its own file
  in the same folder. No new files over 1,000 lines.
- Add `data-test` attributes to interactive elements.

## Pages

```tsx
interface Props {
  params: Promise<{ slug: string }>;
}

// Synchronous page: the static shell paints at once.
function ThingPage({ params }: Props) {
  return (
    <SitePage>
      <BackLink href={'/things'}>
        <Trans i18nKey={'things:back'} />
      </BackLink>

      <Suspense fallback={<ThingSkeleton />}>
        <ThingProfile params={params} />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(ThingPage);
```

- `params` and `searchParams` are Promises: await them inside the async
  child, not in the page, so the page stays synchronous.
- Wrap every page in `withI18n` (`~/lib/i18n/with-i18n`).
- `generateMetadata` reads titles with `createI18nServerInstance()`
  (`~/lib/i18n/i18n.server`); a detail page reads the same request-cached
  loader as its body and calls `notFound()` for an unknown slug.
- Every route has a skeleton `loading.tsx` (`DESIGN.md` §9).

## Data access

### Loaders (reads)

A loader lives in `_lib/server/<name>.loader.ts`:

```ts
import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

export const loadThing = cache(async (slug: string) => {
  const client = getSupabaseServerClient<Database>();

  const { data, error } = await client
    .from('things')
    .select('id, name')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw error;

  return data;
});
```

- `import 'server-only'` keeps it out of client bundles; `cache()` lets the
  page body and `generateMetadata` share one read per request.
- Load everything a page needs in one wave (`Promise.all`), and chain a read
  that needs another's result off the same cached promise
  (`practice-profile.tsx`).
- PostgREST cannot `GROUP BY`: small tallies are counted in the loader; move
  them into a database function before the rows near PostgREST's 1,000 row
  page.
- Throw on error; the route's `error.tsx` shows it.
- In app code, take `Database` from `~/lib/database.types`, never from
  `@kit/supabase/database` (ESLint enforces this).

### Actions (writes)

Actions live in `_lib/server/<name>.actions.ts`, with their zod schemas in
`_lib/<name>.schema.ts` (a `'use server'` file may export only actions, and
the client form checks a draft with the same schema):

```ts
'use server';

import { enhanceAction } from '@kit/next/actions';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { SaveThingSchema } from '../thing.schema';

export const saveThingAction = enhanceAction(
  async (data, user) => {
    const { error } = await getSupabaseServerClient()
      .from('things')
      .insert({ name: data.name });

    return error ? { ok: false, error: error.message } : { ok: true };
  },
  { schema: SaveThingSchema },
);
```

- `enhanceAction` (`@kit/next/actions`) validates the input with the schema
  and requires a signed-in user (`auth: false` opts out); the handler gets
  the parsed data and the user.
- Return a result union with the database's own message on failure; the
  client shows it in a toast and rolls back (`DESIGN.md` §9).
- Super admin actions wrap the whole thing: `adminAction(enhanceAction(...))`
  (`@kit/admin/utils/admin-action`), and call database functions that check
  `kit.require_*` again. Log admin changes with `getLogger()`
  (`@kit/shared/logger`). Reference:
  `app/admin/dev-tracker/_lib/server/dev-tracker.actions.ts`.
- Never `router.refresh()` after an action that already revalidates.

### Who is calling

- `getSupabaseServerClient()` (`@kit/supabase/server-client`): the request's
  client. RLS applies; a visitor reads as `anon`.
- `requireUserInServerComponent()` (`~/lib/server/require-user-in-server-component`):
  the signed-in user in a server component, request-cached, redirecting to
  sign-in when there is none. Underneath is `requireUser(client)`
  (`@kit/supabase/require-user`), which returns `{ data, error, redirectTo }`.
- Super admin: `AdminGuard` (`@kit/admin/components/admin-guard`) wraps an
  admin layout or page and returns a 404 to anyone else; `isSuperAdmin`
  (`@kit/admin`) asks the database (`is_active_super_admin`).
- `getSupabaseServerAdminClient()` bypasses RLS: avoid it; validate by hand
  where it is unavoidable.
- Client components: TanStack Query (`components/react-query-provider.tsx`)
  for browser fetches (the market map's static files); `useSupabase()`
  (`@kit/supabase/hooks/use-supabase`) when a client component must query
  Supabase.
- Never pass secrets or service role data to a client component.

## Internationalization

- Every user-facing string is a locale key. In markup:

  ```tsx
  import { Trans } from '@kit/ui/trans';

  <Trans i18nKey={'dsos:practiceCount'} count={n} values={{ formatted }} />
  ```

  Where a string is needed (`aria-label`, `placeholder`), use
  `const { t } = useTranslation('practices')` from `react-i18next` in a
  client component, or `createI18nServerInstance()` on the server.
- Keys live in `public/locales/en/<namespace>.json`. The namespaces are listed
  in `lib/i18n/i18n.settings.ts` (`common`, `auth`, `site`, `practice`,
  `dsos`, `practices`, `market`); a new namespace is added there.
- Plurals use `_one` / `_other` keys with `count`; inline markup uses the
  `components` prop.
- Shared files: re-read a locale file right before editing it and change only
  your own keys (other sessions edit them too).

## Key config files

| Purpose | Location |
| --- | --- |
| Product name, site URL, locale (from env) | `config/app.config.ts` |
| Routes the code links to (sign-in, admin) | `config/paths.config.ts` |
| Public header navigation | `config/site-navigation.config.ts` |
| Feature flags | `config/feature-flags.config.ts` |
| i18n namespaces | `lib/i18n/i18n.settings.ts` |
| Map tiles | `lib/map-tiles.ts` |
| Tokens | `styles/shadcn-ui.css`, `styles/theme.css` |

## Tests

- Vitest (`vitest.config.ts`), in the Node environment, for pure modules:
  parsers, mappers, formatters, filter and layout rules. A test is
  `<name>.test.ts` beside its source under `app/`, `components/`, `lib/` or
  `kit/` (`.tsx` tests are not collected).
- Keep the logic you want to test in a React-free file in `_lib/` (as
  `picker-options.ts` is to `picker.tsx`). Server components, route handlers
  and anything that talks to Supabase are out of scope here; database rules
  are pgTAP tests (`supabase/CLAUDE.md`).
- `import 'server-only'` is stubbed in tests (`test/server-only-stub.ts`).
- `pnpm test` runs everything; `pnpm exec vitest run <path>` runs one file.

## Environment

Variable names only; never copy values into docs, code or chat.

- `.env` (committed, shared public config): `NEXT_PUBLIC_SITE_URL`,
  `NEXT_PUBLIC_PRODUCT_NAME`, `NEXT_PUBLIC_SITE_TITLE`,
  `NEXT_PUBLIC_SITE_DESCRIPTION`, `NEXT_PUBLIC_DEFAULT_LOCALE`,
  `NEXT_PUBLIC_LANGUAGE_PRIORITY`, `NEXT_PUBLIC_ENABLE_VERSION_UPDATER`,
  `NEXT_TELEMETRY_DISABLED`.
- `.env.development` (committed, the local Supabase stack's defaults):
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLIC_KEY`,
  `SUPABASE_SECRET_KEY`.
- `.env*.local` files are git-ignored, for personal overrides.
- Also read by the code when set: `ENABLE_REACT_COMPILER` (`false` turns the
  compiler off), `ANALYZE`, `NEXT_PUBLIC_CI`, `LOGGER`,
  `NEXT_PUBLIC_MONITORING_PROVIDER`; `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
  `SUPABASE_SERVICE_ROLE_KEY` are older fallbacks for the two Supabase keys.
- `.npmrc` holds a private registry token: never print or copy it.

## Skills and agents

In the repo's `.claude/` folder:

- `/feature-builder`: a feature end to end (schema, loader, action, UI).
- `/server-action-builder`: a server action with `enhanceAction` and zod.
- `/postgres-supabase-expert`: schemas, RLS, migrations, pgTAP.
- `code-quality-reviewer` agent: run after every task.
