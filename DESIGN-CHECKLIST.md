# Design verification checklist

Run this over every UI change before calling it done. Each line is checkable
by reading the diff. Rules and reasons live in `DESIGN.md`; this file only
lists what to look for. Report each miss as `file:line`, the rule's section
number, and the fix.

## Tokens (DESIGN §0, §1)
- [ ] No `dark:` classes.
- [ ] No stock palette classes (`gray-*`, `slate-*`, `blue-*`, `teal-*`, `green-*`, `red-*`, `amber-*`, `yellow-*`), no `bg-white`, no `text-black`, no raw hex, rgb or hsl in class names or inline styles.
- [ ] Text is `text-foreground` or `text-muted-foreground`; surfaces are `bg-background`, `bg-card` or `bg-muted`.
- [ ] State colours: errors `destructive`, warnings `warning`, finished `brand-success`, under way `brand-progress`, info no colour. `brand-accent` is never an error or warning.
- [ ] Ownership colours use `ownership-*`, confidence dots use `confidence-*`, and every coloured dot sits beside its text label.
- [ ] `admin-gold` appears only under `web/app/admin/`.
- [ ] A new colour was added as a token in `web/styles/shadcn-ui.css` and `theme.css`, not inline. Literal map data colours live only in `market/_lib/map-colors.ts`.

## Icons (§2)
- [ ] No `lucide-react` or `@radix-ui/react-icons` imports in `web/app`, `web/components` or `web/lib`.
- [ ] Icons render through `HugeiconsIcon` from `@hugeicons-pro/core-stroke-standard`, with an explicit `size` and `strokeWidth`.
- [ ] Stroke `2` for 12 to 16px control icons, `1.5` for decorative glyphs; decorative icons are `aria-hidden`; icon-only buttons have a `sr-only` label.

## Shape tiers (§3)
- [ ] Solid page actions are the default `Button` (rectangular, flat, `font-semibold`).
- [ ] Toolbar filter controls are `variant="outline" shape="pill"` at `h-8`; the search beside them is `DataTableSearch`.
- [ ] Standalone icon buttons are `variant="outline" size="icon" shape="pill"` (a circle).
- [ ] Every clickable element has `cursor-pointer` (links, chips, clickable cards, hand-built buttons).
- [ ] A linked card darkens its border on hover (`group-hover:border-foreground/30`), with no lift or scale.
- [ ] Dialog footer: ghost `Cancel` then the solid primary, at the end of the row; the primary is disabled until the form is complete.

## Spacing and type (§4)
- [ ] Icon and label `gap-2` (`gap-1.5` in `size="sm"`); controls in a cluster `gap-2`; clusters `gap-4`. No `space-x-*` or `gap-3` between toolbar controls.
- [ ] Public pages sit in `SitePage` (or are a workspace page); no hand-rolled page padding or max width.
- [ ] Header heights come from `--site-header-h` / `--app-header-h`; no `top-14`, `h-14` or `100vh` for page chrome.
- [ ] Sticky layers: headers `z-40`, title blocks `z-30`, toolbars `z-20`, overlays `z-50`; every sticky layer is solid (no `/NN` background, no `backdrop-blur`).
- [ ] Admin title block and toolbar move together (`h-21` and `top-[calc(var(--app-header-h)+5.25rem)]`).
- [ ] Page titles use `SITE_PAGE_TITLE_CLASS` / `SitePageTitle` (public) or `PageTitleBlock` (admin); dialog titles are the kit default.
- [ ] Numbers in columns, stats and dates carry `tabular-nums`.

## Surfaces (§5)
- [ ] Corners are `rounded-full`, `rounded-md` or `rounded-lg` only.
- [ ] `Card` has no extra `shadow-*` or radius; a raw card-alike div carries `shadow-card`; no cards in cards; lists in a card are `divide-y` rows.
- [ ] Public tables use `SiteTable` and its parts (white 40px header, `border-b-2`, 48px rows).
- [ ] Empty values render `EmptyValue` / `EMPTY_VALUE`, never a typed dash, `N/A` or `Unknown`.
- [ ] Empty lists use `ListEmptyState` with the right variant (`no-match` names the search; `first-run` shows the real create button when allowed); empty sections use `SectionEmpty`.
- [ ] Placeholders are `bg-muted` with the hairline border and a muted glyph; no icon in a tint of its own colour.
- [ ] Skeletons match the live layout's sizes and share its layout constants.

## Badges and values (§6)
- [ ] Badges are the gray pill (`neutral` on a card, `outline` on the muted page) with at most one `size-1.5` dot for a state; categorical labels have no dot; no tinted fill, border or text.
- [ ] Dot classes are whole class names in a typed map next to the component.
- [ ] Confidence uses `ConfidenceBadge`; provenance uses `Field` / `ProvenanceMark`; ownership uses `OwnershipLabel`.
- [ ] No raw lowercase enum or database value on screen.

## Forms and fields (§7)
- [ ] Inputs, textareas, selects, checkboxes and switches have no shadow; no `text-sm` passed to `Input` or `Textarea`.
- [ ] Create forms follow `form-field.tsx` (label above, red `*` for required, `FORM_CONTROL_CLASS` picker triggers, gray prompts).
- [ ] Every value select is `Picker` (checkbox rows, search past seven options, `Search <plural>...`, `No <plural> found.`).
- [ ] `TabsList` sets `variant`; triggers are not hand-styled.
- [ ] Dialog size overrides are `sm:`-prefixed; heights use `dvh`; a tall dialog scrolls its body between a fixed header and footer.

## Copy (§8)
- [ ] Every user-facing string is a locale key (`Trans` or `t()`), and the key exists in `web/public/locales/en/<namespace>.json`.
- [ ] A new namespace is added to `web/lib/i18n/i18n.settings.ts`.
- [ ] No em dashes, en dashes or connector hyphens in copy (the `EMPTY_VALUE` mark excepted).
- [ ] Button labels are Title Case; no invented placeholder or helper copy.
- [ ] Error toasts and alerts show the real error message.
- [ ] Wording is country-agnostic (Canada and the USA).

## Interaction and loading (§9)
- [ ] A new route has `loading.tsx` with `<GlobalLoader displaySpinner={false} />`, the page's real static shell, and a skeleton body.
- [ ] Async data sits behind `<Suspense>` with the same skeleton; the page component itself is synchronous.
- [ ] A list beside a detail route sits in a route group so its skeleton does not flash on the detail page.
- [ ] Mutations are optimistic: local change, dialog closed, `toast.loading` then success or error with the real message, rollback on failure.
- [ ] No `router.refresh()` after a revalidating server action.
- [ ] Browser-only values are read through `useSyncExternalStore` with a server value, not a post-mount effect.
- [ ] Interactive elements carry `data-test`.

## Reference check (§10)
- [ ] The change copies the listed reference implementation for its pattern rather than forking a new variant, and copies none of the Known gaps.

## Public site shell (§11)
- [ ] Profile values are `Field`s in a `<dl>` with provenance from one `loadProvenance` call per record.
- [ ] Links that leave the site use `ExternalLink` (through `externalHref`); in-site links use `TextLink`.
- [ ] A new header entry is one line in `web/config/site-navigation.config.ts` with a `site:nav.*` key.
- [ ] A new workspace page is listed in `WORKSPACE_PATHS` (`site-footer-slot.tsx`).
- [ ] The site layout and header stay synchronous.

## Explorer workspaces and maps (§12, §13)
- [ ] The workspace fills `calc(100dvh - var(--site-header-h))` with no page scroll; its skeleton draws the same box.
- [ ] Filters, search and the selected record are in the URL, parsed and serialised by one tested module; map bounds and panel state stay local.
- [ ] Split is offered only from `lg`; breakpoints live in the layout helper, not inline.
- [ ] Maps load through `next/dynamic` with `ssr: false` and a `.lazy.tsx` file.
- [ ] Tiles come from `web/lib/map-tiles.ts`; no tile URL in a component; attribution stays visible.
- [ ] Pins take their colour from `--ownership-*` through `--pin-color`; map CSS uses tokens only.

## Admin area (§14)
- [ ] A new admin page is wrapped in `AdminGuard`, its actions in `adminAction(enhanceAction(...))`, and its database reads and writes go through functions that check `kit.require_*`.
- [ ] A new admin page has its path in `web/config/paths.config.ts` and an item in the sidebar's `SECTIONS`.
- [ ] Admin list pages use `PageTitleBlock`, `SummaryTiles`, the sticky toolbar recipe and `ListEmptyState`; dates use `AdminTime`.
