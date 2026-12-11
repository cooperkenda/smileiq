# SmileIQ design system

The single source of truth for how UI is built in this repo. Every agent and
every human building UI follows this file; the `CLAUDE.md` files point here
rather than restating rules. If a rule here conflicts with older text
elsewhere, this file wins; fix the other file.

SmileIQ is a directory and lead-finding tool for dental practices in Canada
and the USA. It follows the conventions of its sister project, fsc-web, so the
two guides read alike: sections 0 to 10 carry the same numbers and meaning as
fsc's guide, and sections 11 to 14 cover SmileIQ's own product surfaces.

Target look: a calm, data-dense directory. HubSpot's control language (pill
toolbar controls, rectangular solid actions, circular icon buttons, flat
framed inputs, white bold table headers, gray pill badges with a state dot)
on our own tokens. No AI slop: no same-hue tint badges or status boxes, no
icon in a tint of its own colour, no gradients or gradient text, no glass, no
glowing dots, no coloured left bars, no springy hover, no cards in cards.

The review checklist that goes with this file is `DESIGN-CHECKLIST.md`.

Terms used below:

- **Token**: a named CSS variable in `web/styles/shadcn-ui.css`, exposed as a
  Tailwind class through `web/styles/theme.css` (for example the variable
  `--brand-primary` becomes the class `bg-brand-primary`).
- **Recipe**: a shared class string or component that a pattern must reuse
  rather than copy (for example `SITE_PAGE_TITLE_CLASS`).
- **Provenance**: where a data value came from (its source), how sure we are
  of it (its confidence level) and when it was last verified.
- **Workspace page**: a page that fills exactly the viewport under the site
  header, with no page scroll and no footer (the practices explorer).

---

## 0. Light only

The web app has no dark mode: no theme toggle, no theme provider, no `.dark`
palette. Never write a `dark:` class or a dark-only token. The `dark` variant
stays class based in `web/styles/globals.css` only so a stray one can never
follow the operating system setting.

## 1. Tokens: never hardcode

The palette has three layers, in one direction (see the header comment in
`web/styles/shadcn-ui.css`):

1. Brand tokens (`--brand-*`), named by role, never by colour. Change a
   colour there and nowhere else.
2. Semantic tokens (`--primary`, `--muted`, `--destructive`, ...) that point
   at brand tokens. Components read these.
3. `@theme` in `web/styles/theme.css` maps both sets to Tailwind classes.

| Use | Token / class | Never |
| --- | --- | --- |
| Primary actions, links, focus ring | `bg-primary`, `text-primary`, `ring-ring` (all `--brand-primary`, a deep teal-blue) | `blue-*`, `teal-*`, raw hex |
| Text | `text-foreground` (`--brand-ink`), `text-muted-foreground` | `text-black`, `text-gray-*` |
| Surfaces | `bg-background`, `bg-card` (`--brand-surface`, white), `bg-muted` (`--brand-surface-muted`) | `bg-white`, `bg-gray-50` |
| The one highlight colour (a dot, a chart series) | `bg-brand-accent`, `text-brand-accent` | using it for errors or warnings |
| Destructive actions and errors | `destructive` (`--brand-danger`) | `red-*` |
| Warnings | `warning` (a dot, an icon or a short line of text, never a fill) | `amber-*`, `yellow-*` |
| A finished state (Done) | `bg-brand-success` as a dot or icon, never a fill | `green-*`, `emerald-*` |
| A state under way (In progress) | `bg-brand-progress` as a dot or icon, never a fill | `blue-*` |
| Info | no colour | `blue-*` |
| Borders on cards, tables, dividers | `border` (`--border`) | |
| Borders on framed controls (inputs, outline buttons) | `--input`, through the component defaults | adding a border colour by hand |
| Practice ownership (map pins, legend dots, share bars) | `bg-ownership-independent`, `bg-ownership-group`, `bg-ownership-dso`, `bg-ownership-unknown` | a colour without its text label beside it |
| Data confidence (the dot on a provenance badge) | `bg-confidence-confirmed`, `bg-confidence-estimated`, `bg-confidence-inferred`, `bg-confidence-unverified` | as a fill or as text colour |
| Super admin area | `admin-gold` (`bg-admin-gold/15` tint, `text-admin-gold` glyph), the `/admin` shell only (§14) | gold anywhere else, or as text |
| Card lift | `shadow-card` (`--card-shadow`) | `shadow-sm`, `shadow-md` on cards |
| Charts | `chart-1` to `chart-5` | |

Layout variables also live in `shadcn-ui.css`: `--site-header-h` (the public
header's height, 3.5rem) and `--app-header-h` (the admin app bar's height,
3.5rem). Nothing else hardcodes either height.

Add a token to `shadcn-ui.css` (and its `@theme` line in `theme.css`) before
you need it in a component; never invent a colour inline.

**The one exception: data colours on a map canvas.** Leaflet paints some marks
on a canvas, which cannot read CSS variables. Every literal colour of the
market map lives in one file, `web/app/(site)/market/_lib/map-colors.ts`
(choropleth ramps and mark colours). Chrome around a map (panels, legends,
pins drawn as HTML, tooltips) still uses tokens. See §13.

## 2. Icons: Hugeicons only

- Import icons from `@hugeicons-pro/core-stroke-standard` and render them with
  `<HugeiconsIcon icon={...} size={...} strokeWidth={...} />` from
  `@hugeicons/react`. The admin sidebar's crown and nav glyphs are the one
  place that uses `@hugeicons-pro/core-twotone-rounded`
  (`secondaryColor="currentColor"`).
- Never import `lucide-react` or `@radix-ui/react-icons` in app code
  (`web/app`, `web/components`, `web/lib`). Some vendored kit components still
  use them (§10 Known gaps); replace them when you touch that file. Common
  mappings: `ChevronDown` to `ArrowDown01Icon`, `ChevronRight` to
  `ArrowRight01Icon`, `ArrowLeft` to `ArrowLeft02Icon`, `Plus` to
  `Add01Icon`, `Search` to `Search01Icon`, `X` to `Cancel01Icon`, `Loader2`
  to `Loading03Icon` with `animate-spin`, `ExternalLink` to
  `LinkSquare02Icon`.
- Always pass an explicit `size` and `strokeWidth`:
  - 16px in buttons and controls; 14 to 15px inside `size="sm"` or `h-8`
    controls and before a field value; 12px in badges.
  - Stroke `2` for 12 to 16px control icons; `1.5` for decorative glyphs, menu
    glyphs, placeholders and anything that reads heavy at 2.
- A decorative icon carries `aria-hidden`. An icon-only button carries a
  `sr-only` label.

## 3. Shape tiers (buttons and controls)

Every clickable control belongs to exactly one tier. Pick by role, not taste.
`Button` is `@kit/ui/button`; its `shape` prop (`rect` or `pill`) is separate
from `size`.

| Tier | Recipe | Examples |
| --- | --- | --- |
| Solid page action | `<Button>` (default variant, `bg-primary`), rectangular `rounded-md`, flat, `font-semibold` | `New Ticket`, dialog primary buttons |
| Outline action | `<Button variant="outline">` | the not-found page's `Browse Practices` |
| Toolbar filter control | `<Button variant="outline" shape="pill" className="h-8 px-3 font-medium">`; a search box in the same row is `DataTableSearch` (`rounded-full`, `h-8`) | the Dev Tracker's `Status` and `Area` pills |
| Standalone icon button | `<Button variant="outline" size="icon" shape="pill" className="h-8 w-8">` (a circle) | map controls, close buttons in a toolbar |
| Small row action | `<Button size="sm" shape="pill">` (solid or `variant="outline"`) | the Dev Tracker row's `Send Follow-up`, `Looks Good`, `Park` |
| Ghost or link | `variant="ghost"` or `variant="link"`, `font-medium` | `Cancel`, sidebar toggles |
| Segmented switch | a `bg-muted rounded-lg p-0.5` group of `h-8 rounded-md` buttons with `aria-pressed`; the pressed one `bg-background text-foreground` | the explorer's Table / Map / Split switch (§12) |

Rules:

- Every clickable element gets `cursor-pointer` (buttons, links, tabs, chips,
  clickable cards, rows that navigate). `Button` includes it; hand-built
  clickable elements must add it.
- Never re-add `bg-white text-black` to outline buttons; `variant="outline"`
  is already `bg-background`.
- `Button` has no built-in gap. Set `gap-2` between icon and label (`gap-1.5`
  in `size="sm"` buttons).
- Dialog footers: ghost `Cancel` on the left of the solid primary, aligned to
  the end (`justify-end gap-2`). The primary stays disabled until the form is
  complete.
- A whole card that links (a DSO card, an overview stat card) is wrapped in a
  `Link` with `group cursor-pointer rounded-lg focus-visible:ring-2
  focus-visible:ring-ring focus-visible:outline-hidden`, and the card darkens
  its border on hover (`group-hover:border-foreground/30 transition-colors`).
  No lift, no scale, no shadow change.

## 4. Spacing standard

| Between | Gap |
| --- | --- |
| Icon and its label inside a button, link or menu item | `gap-2` (`gap-1.5` in `size="sm"` controls) |
| Adjacent controls in one cluster | `gap-2` |
| Separate clusters in a toolbar row, or a title and the control beside it | `gap-4` |
| Badges in a row | `gap-2` |
| Fields in a section's grid | `gap-4` (`grid gap-4 sm:grid-cols-2`) |
| Field label and its value | `gap-1` |
| Cards in a grid | `gap-4` |
| Sections of a profile | `gap-6` (`grid gap-6 lg:grid-cols-2`) |
| Blocks of a page (title, body) | `gap-6` (`SitePage`); `gap-8` on the overview |

Never improvise `space-x-*` or `gap-3` between toolbar controls.

**Page width.** The `container` utility (`web/styles/globals.css`) is
`mx-auto px-4 lg:px-8 xl:max-w-[80rem]`. Public pages get it through
`SitePage` (§11); the site header and footer use it directly.

**Header heights and sticky layers.**

- Public site: the header is `sticky top-0 z-40 h-(--site-header-h)`,
  border included. A workspace page under it is
  `h-[calc(100dvh-var(--site-header-h))]`.
- Admin area: the app bar is `sticky top-0 z-40 h-(--app-header-h)`. A list
  page's title block (`PageTitleBlock`, `web/components/page-title-block.tsx`)
  is `h-21 sticky top-(--app-header-h) z-30` (84px: a 36px title line with
  24px above and below). Its toolbar pins at
  `top-[calc(var(--app-header-h)+5.25rem)] z-20`. The block height and the
  toolbar offset change together.
- Layer order is fixed: headers `z-40`, page title blocks `z-30`, toolbars
  `z-20`, portaled overlays (dialogs, popovers, tooltips, toasts) `z-50`.
  Never give page chrome `z-40` or higher.
- Every sticky layer is solid (`bg-background` or `bg-muted`): never a `/NN`
  alpha background or `backdrop-blur`.
- A map wrapper is its own stacking context (`relative isolate`), so panels
  floating beside it use ordinary small z values.

**Type scale.**

| Role | Classes |
| --- | --- |
| Page title (public) | `SITE_PAGE_TITLE_CLASS`: `font-heading text-2xl font-bold tracking-tight sm:text-3xl` |
| Page title (admin) | `PageTitleBlock`: `text-2xl font-bold tracking-tight sm:text-3xl` |
| Page description | `text-muted-foreground max-w-2xl` (body size) |
| Section card title | `CardTitle` with `text-base` (`SectionCard`) |
| Admin area card heading | `text-lg font-semibold` |
| Dialog title | the kit `DialogTitle` default, `text-[22px] font-normal`; never restyled |
| Body, table cells, field values | `text-sm` |
| Field labels | `text-muted-foreground text-xs font-medium` |
| Meta lines, helper text | `text-muted-foreground text-sm` or `text-xs` |
| Big numbers (overview stats) | `text-3xl font-bold tracking-tight tabular-nums` |
| Badges | `text-xs font-medium` (the `Badge` default) |

Every number that lines up in a column or ticks (counts, dates in tables,
stats) carries `tabular-nums`.

## 5. Surfaces

- Corners come in three sizes: `rounded-full` for pills, avatars, dots and
  circle buttons; `rounded-md` for controls, favicons and skeleton lines;
  `rounded-lg` for cards, panels, dialogs and segmented groups. Never
  `rounded`, `rounded-sm`, `rounded-xl`, `rounded-2xl` or `rounded-3xl`.
  Corners nest: inside a padded panel, the inner radius is the outer radius
  minus the padding (a `rounded-lg p-0.5` group holds `rounded-md` buttons).
- `Card` (`@kit/ui/card`) already renders `bg-card`, `border`, `rounded-lg`
  and `shadow-card`. Never re-add a shadow or radius; opt out of the lift with
  `shadow-none`.
- A raw card-alike div (`bg-card rounded-lg border`) carries `shadow-card` by
  hand (the Dev Tracker's area cards), except dashed placeholders and rows
  nested inside an already framed container.
- No cards in cards. Lists inside a card are `divide-y` rows, never stacked
  bordered boxes.
- **Tables.** Public pages use `SiteTable`, `SiteTableHead`, `SiteTableCell`
  and `SiteTableRow` (`web/app/(site)/_components/site-table.tsx`): a white
  40px header (`h-10 text-sm font-semibold text-foreground`) over a 2px rule
  (`border-b-2`), 48px rows (`h-12`), no tinted header fill, and the first and
  last cells flush with the card's padding. The table scrolls sideways inside
  its own box on a narrow screen. Never build a table from the kit `Table`
  parts directly on a public page.
- **Empty values.** One mark everywhere: `EMPTY_VALUE` from
  `web/lib/format.ts`, drawn by `EmptyValue` (`text-muted-foreground/50
  text-sm`). Never a hand-typed dash, `N/A` or `Unknown`.
- **Empty states.**
  - A section with nothing recorded shows one centred muted line,
    `SectionEmpty` (`web/app/(site)/_components/section-card.tsx`).
  - A list or table that is empty uses `ListEmptyState`
    (`web/components/list-empty-state.tsx`). Two variants that read
    differently: `no-match` (records exist but the search or filters leave
    nothing; a search glyph in a `bg-muted` circle, `No <plural> found`, and
    the search named in the hint) and `first-run` (there are none yet; the
    item's glyph in a `bg-muted` circle, a title, a one-line hint, and the
    real create button when the viewer can create).
  - A not-found page (`web/app/(site)/not-found.tsx`) centres a 48px
    `bg-muted` circle with a muted glyph, the title, one line, and outline
    buttons back to the lists.
- **Placeholders.** A missing picture (a practice with no favicon) is a
  `bg-muted` square with the hairline `border` and a muted glyph
  (`PracticeFavicon`). Never an icon in a tint of its own colour, never a
  coloured ring, no icon tiles.
- **Skeletons.** `Skeleton` (`@kit/ui/skeleton`) blocks that mirror the live
  layout's boxes and sizes exactly, so nothing shifts when data arrives. A
  skeleton component sits beside the component it mirrors
  (`dso-list-skeleton.tsx` next to `dso-list.tsx`) and shares its layout
  constants (`DSO_GRID_CLASS`).

## 6. Badges, chips, status values

- Badges (`@kit/ui/badge`) are a gray pill with the word in foreground text.
  `variant="neutral"` (`bg-muted`) on a card, row or popover;
  `variant="outline"` (`bg-card` with a border) on the muted page. No tinted
  fill, no tinted border, no coloured text.
- A state that matters adds ONE `size-1.5` dot before the word, through the
  `dot` prop (a whole class name such as `'bg-brand-success'`) or a semantic
  variant (`destructive`, `success`, `warning`). A purely categorical label
  (ownership type, specialty, language) has no dot. `badgeList`
  (`web/app/(site)/_components/badge-list.tsx`) draws a wrapping row of
  categorical labels.
- Dot colours by meaning: finished `bg-brand-success`, under way
  `bg-brand-progress`, needs attention `bg-warning`, failed or closed
  `bg-destructive`, idle or requested `bg-muted-foreground`, unknown no dot.
  Keep each map as a typed record of whole class names next to its component
  (`STATUS_DOT_CLASS` in `practice-header.tsx`, `statusDotClass` in
  `dev-tracker.ts`), so Tailwind sees the classes.
- **Confidence.** A confidence level is `ConfidenceBadge`
  (`web/app/(site)/_components/confidence-badge.tsx`): the neutral pill, the
  level's word, and its dot from `CONFIDENCE_DOT_CLASS`
  (`web/app/(site)/_lib/provenance.ts`). The four levels come from the
  database enum `confidence_level`: confirmed, estimated, inferred,
  unverified. An unknown stored value reads as unverified
  (`toConfidenceLevel`). AI research results are never stored above
  `estimated`.
- **Provenance.** A profile value with a source is drawn by `Field` and
  `ProvenanceMark` (`web/app/(site)/_components/provenance.tsx`); see §11.
- **Ownership.** An ownership type is always its label (Independent, Group,
  DSO, Unknown), through `OwnershipLabel`. Where colour is used (pins, legend,
  share bars) the dot is `size-2 rounded-full` in the `ownership-*` token and
  always sits beside the label.
- Never render a raw lowercase database value. Use a locale key, or
  `titleCase()` from `web/lib/format.ts` for a value with no key yet.
- Alerts and status boxes are neutral: `bg-card` with the default border,
  the state carried by a bold word or one small accent. Never a tinted box.

## 7. Forms and fields

- Controls are flat: border, no shadow (`Input`, `Textarea`, `SelectTrigger`,
  `Checkbox`, `Switch` track). Shadows are for things that float: popovers,
  dropdowns, dialogs, toasts.
- Text boxes are `text-base md:text-sm` (16px on phones, so iOS does not zoom);
  the kit `Input` does this. Never pass `text-sm` to `Input` or `Textarea`.
- **Create forms** follow `web/components/form-field.tsx`: a label above
  every field (`text-sm font-medium`, a red `*` for required), a framed
  control with a gray prompt (`FormPlaceholder`), and picker triggers on
  `FORM_CONTROL_CLASS` with `FormControlBody` so pickers and text inputs line
  up at `h-9`. Inside `@kit/ui/form` (react-hook-form), use `FormItem`,
  `FormLabel`, `FormControl` and `FormMessage`. Reference:
  `web/app/admin/dev-tracker/_components/dev-ticket-create-dialog.tsx`.
- **Every value select is `Picker`** (`web/components/picker.tsx`; the
  React-free rules in `picker-options.ts`, tested): a checkbox on every row,
  ticked for the current value; search only past seven options (or when the
  picker can create); `Search <plural>...` and `No <plural> found.`; a
  `clearLabel` row for clearable values; `groups` for headed runs. Never a
  `DropdownMenu` with radio or checkbox items, or a hand-built `Command` list.
- **Tabs.** `TabsList` takes `variant="underline"` (the default, page
  navigation, a 3px active underline) or `variant="pill"` (a short segmented
  setting inside a panel). Triggers pick the variant up from the list; never
  style them by hand.
- **Dialogs** (`@kit/ui/dialog`):
  - `DialogContent` ships the mobile inset and rounded corners. Size
    overrides are `sm:`-prefixed only (`sm:max-w-2xl`), never a bare
    `max-w-*` or `w-*`.
  - Heights are written in `dvh`. A dialog that can grow taller than a phone
    caps itself and scrolls its body between a fixed header and footer:
    `flex max-h-[90dvh] flex-col gap-0 p-0`, a `border-b px-6 py-5` header, an
    `overflow-y-auto px-6 py-5` body and a `border-t px-6 py-4` footer.
  - The title is the kit `DialogTitle` default; never set its size or weight.
  - Render the form only while open (`{open ? <Form /> : null}`), so each
    open starts clean.

## 8. Copy

- All user-facing copy goes through locale keys:
  `<Trans i18nKey="namespace:key" />` from `@kit/ui/trans` in markup, or
  `t('namespace:key')` from `useTranslation` where a string is needed
  (`aria-label`, `placeholder`). The files are
  `web/public/locales/en/<namespace>.json`. ESLint forbids importing `Trans`
  from `react-i18next`. (The admin area does not follow this yet: §10 Known
  gaps.)
- No em dashes, en dashes or connector hyphens in user-facing text. Use
  periods, commas or `&`. The one dash on screen is the empty-value mark
  `EMPTY_VALUE` (§5).
- Button labels are Title Case (`New Ticket`, `Browse Practices`).
- Never invent placeholder, helper or empty-state copy that was not asked
  for. Copy the sibling control's exact convention (`Search <plural>...`).
- Toasts and inline errors show the real error message (the server's
  reason), never a generic sentence when a real one exists.
- Country-agnostic wording: SmileIQ covers Canada and the USA. Say "region"
  or name both ("province or state") unless the value is known to be one
  country's; never hardcode one country's terms into a shared label.
- Field names stay the same on every surface: a column, its filter and its
  profile label use one word.

## 9. Interaction and loading

- **Every route has a skeleton `loading.tsx`** next to its `page.tsx`. It
  renders `<GlobalLoader displaySpinner={false} />` (the thin top progress
  bar) and the page's real static shell (its title block, back link or
  header) over a skeleton body. Never a bare spinner. A redirect-only route
  (`web/app/admin/loading.tsx`) renders the `GlobalLoader` alone. The root
  `web/app/loading.tsx` renders only the bar, because it sits above every
  area.
- **Every async boundary has a `<Suspense>` fallback** with the same
  skeleton, so the static shell paints at once and only the data streams.
  The page component stays synchronous; an async child loads the data.
- **No flashing parent skeletons.** A `loading.tsx` also wraps every child
  route under its folder. When a list and its detail page share a folder,
  put the list in a route group so its skeleton does not flash on the detail
  page: `dsos/(list)/page.tsx` and `dsos/(list)/loading.tsx` beside
  `dsos/[slug]/`. The overview sits in `(overview)` for the same reason. The
  site layout and `SiteHeader` never suspend, or the root bar would flash
  before every page.
- **Mutations are optimistic.** Apply the change locally first, close the
  dialog at once, show `toast.loading`, then `toast.success` or
  `toast.error` with the real message (same toast id), and roll back on
  failure. While a save for an item is in flight, further actions on that
  item wait, so a rollback never undoes a later change. Reference:
  `web/app/admin/dev-tracker/_components/dev-tracker-board.tsx`.
- Toasts come from `@kit/ui/sonner` (`toast`), rendered once at the root
  (bottom right). Success is solid primary, error solid destructive, warning
  solid warning; a job done only in part is `toast.warning`.
- Never call `router.refresh()` after a server action that already
  revalidates.
- A later filter change on a workspace page swaps data in place inside a
  transition (`useTransition`), with no skeleton (§12).
- Effects: the React Compiler is on, so do not hand-memoise, and seed state
  at first render rather than in a post-mount effect. Browser-only values
  (media queries, the viewer's time zone) read through
  `useSyncExternalStore` with a server value (`useMediaQuery` in
  `explorer-layout.ts`, `AdminTime`).
- Every interactive element carries a `data-test` attribute.
- `ScrollToTopOnArrival` (`web/components/scroll-to-top-on-arrival.tsx`)
  opens a page at the top when it sits under a `loading.tsx` and was
  opening mid-way (the Dev Tracker uses it).

## 10. Reference implementations (copy these, do not fork)

| Pattern | Path |
| --- | --- |
| Public page shell (title block, Suspense, skeleton) | `web/app/(site)/dsos/(list)/page.tsx` and `loading.tsx` |
| Profile page (back link, Suspense, sections with provenance) | `web/app/(site)/practices/[slug]/page.tsx`, `_components/practice-profile.tsx` |
| A profile section with provenance fields | `web/app/(site)/practices/[slug]/_components/practice-contact-section.tsx` |
| A profile section with a table | `web/app/(site)/practices/[slug]/_components/practice-technology-section.tsx` |
| Card grid of linked cards with a skeleton | `web/app/(site)/dsos/_components/dso-list.tsx`, `dso-list-skeleton.tsx` |
| Stat cards and bars | `web/app/(site)/(overview)/_components/stat-card.tsx`, `web/app/(site)/_components/distribution-bars.tsx` |
| Workspace page (full height, URL state, views) | `web/app/(site)/practices/` (being rebuilt; follow §12) |
| Leaflet map, client only, shared tiles, token pins | `web/app/(site)/practices/_components/practices-map.tsx`, `practices-map.lazy.tsx`, `practices-map.css` |
| Admin list page (title block, tiles, sticky toolbar, area cards, optimistic saves) | `web/app/admin/dev-tracker/` |
| Create dialog | `web/app/admin/dev-tracker/_components/dev-ticket-create-dialog.tsx` |
| Value select | `web/components/picker.tsx` |
| Empty states | `web/components/list-empty-state.tsx`, `SectionEmpty` |
| Badge with a state dot | `web/kit/ui/src/shadcn/badge.tsx`, `confidence-badge.tsx` |

**Known gaps** (code that does not follow this guide yet; do not copy it):

- The admin area's copy is plain English in code (`web/app/admin/**`), and
  so are the shared `ListEmptyState`, `DataTableSearch` and `SummaryTiles`
  strings. New copy goes through locale keys.
- Some kit components import `lucide-react` or `@radix-ui/react-icons`
  (`web/kit/ui/src/shadcn/dialog.tsx`, `select.tsx`, `checkbox.tsx`,
  `sidebar.tsx` and others).
- The `Badge` `success` variant draws its dot in `bg-primary`; use
  `dot="bg-brand-success"` for a finished state until it is fixed.

## 11. The public site shell

Every public page lives under `web/app/(site)/`, whose `layout.tsx` draws the
sticky `SiteHeader`, a `main` that is a flex column filling the rest of the
viewport, and the footer inside `SiteFooterSlot`. `main` has no width or
padding, so a page is either full-bleed (a map) or wraps itself in
`SitePage`. All shared pieces are in `web/app/(site)/_components/`.

- **`SiteHeader`**: the wordmark (`AppLogo`) and the navigation from
  `web/config/site-navigation.config.ts` (one line per entry; its label is a
  `site:nav.*` key; `end: true` matches only the exact path). Each entry is a
  `SiteNavLink`: `h-8 rounded-md px-3 text-sm font-medium`, active
  `bg-muted text-foreground` with `aria-current="page"`, otherwise muted with
  a `bg-muted` hover. On a narrow screen the entries scroll sideways inside
  their own box with no scrollbar. The header is a server component and
  never async.
- **`SitePage`**: a regular page's container (`container flex flex-1
  flex-col gap-6 py-6 lg:py-8`). `SitePageTitle` is the static title block
  (title plus an optional muted description), painted before any data;
  `SITE_PAGE_TITLE_CLASS` is the title recipe for a title drawn elsewhere
  (a profile header).
- **`BackLink`**: the muted "back to the list" link with a 16px
  `ArrowLeft02Icon`, above a profile, outside the Suspense boundary.
- **`SectionCard`**: one titled section of a profile or the overview
  (`Card` with a `text-base` title and an optional description). Profiles
  lay sections in `grid gap-6 lg:grid-cols-2`, with wide sections (tables)
  full width below.
- **`Field` and provenance**: a profile value is a `Field` inside a `<dl>`
  (label over value). With field-level provenance (`field_provenance`,
  loaded once per record by `loadProvenance` in
  `web/app/(site)/_lib/server/provenance.loader.ts` and passed down as a
  `Map` keyed by column name) it shows a `ConfidenceBadge` whose tooltip
  names the source, the verified date and the source link. Without one it
  shows a muted outline `as of <date>` badge from the record's
  `last_verified_at`. An empty value shows `EmptyValue` and no badge. An
  unknown boolean is passed as `null` (`formatBool`), never as "No".
- **`TextLink` and `ExternalLink`**: in-site links and links that leave the
  site (new tab, `rel="noreferrer"`), both on `TEXT_LINK_CLASS` (primary
  colour, underline on hover). `ExternalLink` passes every address through
  `externalHref` (`web/app/(site)/_lib/external-href.ts`, tested), which
  refuses anything but http(s) and shows such a value as plain text;
  `showIcon` adds the 14px `LinkSquare02Icon`.
- **`PracticeFavicon`**: a practice's domain favicon at a given size, or the
  muted globe placeholder.
- **The footer slot**: `SiteFooterSlot` hides the footer on workspace pages,
  whose paths are listed (exact matches only) in `WORKSPACE_PATHS` in
  `site-footer-slot.tsx`. A new workspace page adds its path there; its child
  routes (a profile) keep the footer.
- **Errors**: `web/app/(site)/error.tsx` shows `ErrorPageContent` inside the
  shell with Try Again; `notFound()` from a profile renders
  `web/app/(site)/not-found.tsx` inside the shell.
- **Metadata**: a list page sets its title from its locale key in
  `generateMetadata`; a profile's `generateMetadata` reads the same
  request-cached loader as the page body and calls `notFound()` for an
  unknown slug.
- Tooltips: the site layout provides one `TooltipProvider`
  (`delayDuration={150}`); do not add another inside a page.

## 12. Explorer workspaces

The practices explorer (`/practices`) is the model for any page where people
search, filter and scan many records. Another session is rebuilding it, so
follow this pattern rather than its current file list.

- **Full height under the header.** The workspace root is
  `h-[calc(100dvh-var(--site-header-h))] overflow-hidden` on `bg-muted`, the
  path is in `WORKSPACE_PATHS` (no footer), and the page never scrolls; its
  panels scroll inside themselves. The route skeleton draws the same box.
- **Filter rail.** Filters sit in a rail beside the results from `md`
  (768px) up; below that they open as a panel or sheet. Applied filters show
  as removable chips.
- **View switch.** Table, Map and Split, as the segmented switch from §3,
  each option with a 15px glyph and its label. Split is offered only from
  `lg` (1024px) up; with no view chosen, the page opens on Split where there
  is room and Table where there is not. The breakpoints and this choice live
  in one pure helper file (`_components/explorer-layout.ts`), read only by
  the explorer component.
- **Preview drawer.** Selecting a record opens a preview: a drawer on the
  right on a desktop (`w-96`), a bottom sheet on a phone. The map is told
  how much of it the drawer and other floating panels cover, so it fits pins
  into the visible part.
- **State lives in the URL.** Filters and the search are query parameters:
  a change calls `router.replace` inside a transition, the server re-reads
  the matching records, and the controls answer at once from local state.
  The search box waits for typing to settle (about 300ms) before it reaches
  the URL. The selected record is mirrored to `?selected=<id>` without a
  server round trip, so a link can open it. Map bounds and which panels are
  open stay local. Parsing and serialising the parameters is one pure,
  tested module (`_lib/practice-filters.ts`), shared by the page and the
  client.
- **Shared shapes.** The types the loader, the map and the panels share live
  in one client-safe file (`_lib/practice-point.ts`) with no server imports.
  Change it deliberately: three areas build against it.
- Counts and numbers in the results use `formatNumber` and `tabular-nums`.

## 13. Maps

- Maps use Leaflet (`leaflet`, `leaflet.markercluster`). Leaflet touches
  `window` on import, so every map is two files: `<name>.tsx` loads the real
  map with `next/dynamic` and `ssr: false`, showing a full-size `Skeleton`
  meanwhile, and `<name>.lazy.tsx` holds the map. The wrapper fills its
  parent (`relative isolate h-full w-full overflow-hidden`); the parent
  decides the size.
- **Tiles come only from `web/lib/map-tiles.ts`**: `MAP_TILES` (streets) and
  `SATELLITE_TILES` (imagery), each with its URL template, its required
  attribution and its max zoom. Never write a tile URL in a component. The
  street tiles are OpenStreetMap's public server, a stopgap whose usage
  policy does not allow production traffic; swap in a keyed provider there,
  once, before launch. Keep the attribution control visible.
- **Ownership-coloured pins.** A practice pin is built as an HTML string, so
  its styles live in a plain CSS file scoped under the map's class
  (`practices-map.css`) and use tokens only. The pin's colour is the CSS
  variable `--pin-color`, set from `OWNERSHIP_COLOR_VAR`
  (`_lib/practice-point.ts`) to the matching `--ownership-*` token. Outside
  the map the same colours are the `bg-ownership-*` classes
  (`OWNERSHIP_DOT_CLASS`). A legend always pairs each dot with its label.
- The street basemap is quietened (`filter: saturate(0.3)`) so pins carry the
  picture; imagery is left alone.
- Map controls (zoom, locate, satellite) are standalone icon buttons (§3)
  with tooltips; the map container shows the focus ring inset.
- Data colours painted on a canvas (the market map's choropleth) are the one
  place literal colours are allowed, all in `market/_lib/map-colors.ts` (§1).
- A full-height map page sizes itself from `--site-header-h` (the market map
  does this from `lg` up, `market-layout.tsx`).

## 14. The admin area and the Dev Tracker

The super admin area is `/admin` (`web/app/admin/`), for users whose auth
`app_metadata.role` is `super-admin`. It is the app shell, not the public
shell. Its pages are the Dev Tracker (`/admin/dev-tracker`, where `/admin`
redirects) and Research (`/admin/research`, being built by another session;
follow the patterns below).

- **Shell** (`web/app/admin/layout.tsx`): a `SidebarProvider` with a 16rem
  sidebar, the kit `Page` in sidebar style on a `bg-muted` content area with
  `px-6` sides, and `AdminHeader` (the app bar: `h-(--app-header-h)`, the
  wordmark, the phone menu button).
- **Sidebar** (`_components/admin-sidebar.tsx`): the header names the area
  with the gold `CrownIcon` and "Super Admin"; sections under small uppercase
  labels; each item an 18px twotone glyph and its label; the selected item is
  the gold tint (`bg-admin-gold/15`, glyph `text-admin-gold`); the footer
  holds the signed-in email and Sign Out. Add a page by adding its path to
  `web/config/paths.config.ts` and an item to `SECTIONS`.
- **Gold is admin only.** `admin-gold` appears nowhere outside `/admin`.
- **Guarded four times**: `proxy.ts` (signed out goes to sign-in, a
  non-admin gets a 404), `AdminGuard` on the layout and on every page,
  `adminAction` around every server action, and the database functions the
  pages call (`kit.require_*`). A new admin page keeps all four.
- **List page pattern** (the Dev Tracker, `web/app/admin/dev-tracker/`):
  - `PageTitleBlock` with the page's name and its one solid action on the
    right.
  - `SummaryTiles` (`web/components/summary-tiles.tsx`): each tile a muted
    16px glyph and label over a large number; pressing a tile sets the
    list's slice and shows it pressed (`aria-pressed`); a tile can carry the
    `warning` tone when it needs attention.
  - A sticky toolbar under the title block (`bg-muted`, `pt-2 pb-4`,
    `-mx-6 px-6` to reach the edges): `DataTableSearch` then filter pills
    (outline `shape="pill"` triggers on `Picker`, reading `Label` or
    `Label: Value`), with counts pushed right (`ml-auto`).
  - Records in `bg-card shadow-card rounded-lg border` cards, one per group,
    each with a `border-b px-5 py-3` header (`text-lg font-semibold` name,
    muted group and count) and `divide-y` rows.
  - `ListEmptyState`: `no-match` when anything narrows the list, `first-run`
    otherwise.
  - Dates through `AdminTime` (`_components/admin-time.tsx`), which renders
    in the viewer's own time zone after hydration.
  - The route skeleton draws the real `PageTitleBlock` (a static stand-in for
    its button), `SummaryTilesSkeleton`, `AdminToolbarSkeleton` and card
    skeletons.
- **Dev Tracker specifics**: statuses are Requested, In progress, Needs
  review, Done and Parked, with dots from `statusDotClass`; areas and their
  order come from `DEV_AREA_GROUPS` (`_lib/dev-tracker.ts`, tested). Ticket
  text is plain text where `## ` lines are headings, `### ` lines steps and
  `- ` lines bullets (`parseTicketText`). The page re-reads tickets when the
  browser tab comes back into view, so updates made from the terminal show.

## Changing this document

Rules change here first, then in code. When you land a UI decision that
future work must follow, add it to the matching section with a reference
path, and add a line to `DESIGN-CHECKLIST.md` if it is checkable. Keep this
file accurate: never name a component, token or path that does not exist.
