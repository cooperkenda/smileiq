# research-practice

AI research assistant: enriches a practice row using Claude (claude-opus-5-5) with
server-side web search + web fetch (`web_search_20260318` / `web_fetch_20260318`,
each fetched page capped at 12,000 tokens), a server-side refusal fallback
(`server-side-fallback-2026-07-01`, `fallbacks: "default"`), structured
extraction, and provenance-tracked writes. Effort: quick research `low`, full
research `medium`, extraction `low`. Responds `202` immediately; work happens in
the background. Results land in:

- `practices` (enrichment columns + `last_crawled_at` + `record_completeness_score`)
- `field_provenance` (per-field source URL + confidence — AI results are capped at
  `estimated`, never `confirmed`)
- `review_snapshots`, `practice_technologies`, `providers` / `practice_providers`
- `research_runs` — the audit log: mode, raw research notes, extracted JSON,
  fields written, tokens, duration, errors. **This is where you see what came
  back.** The extracted JSON also carries `website_preview.og_image_url`, the
  practice website's og:image read straight from its HTML (practices has no
  column for it yet).

Super admins start runs and read them at `/admin/research` in the web app
(the page's server action calls this function with `x-research-key`; it reads
research_runs through `admin_research_runs` / `admin_research_run`,
`schemas/31-research-admin.sql`).

## Run it locally

`supabase start` serves this function itself: the `supabase_edge_runtime_smileiq`
container mounts `supabase/functions/` and loads `supabase/functions/.env`. No
`supabase functions serve` process is needed. URL:
`http://127.0.0.1:54321/functions/v1/research-practice` (`verify_jwt = false` in
`config.toml`; the function checks `x-research-key` itself).

It always writes to the stack serving it: the runtime injects `SUPABASE_URL`
(locally `http://kong:8000`) and `SUPABASE_SERVICE_ROLE_KEY` (locally the local
stack's key). The CLI skips every `SUPABASE_*` name in `supabase/functions/.env`,
so a hosted key kept there (`SUPABASE_KEY`, read only by `scripts/research.ts`)
never reaches the function. The container reads `.env` when the stack starts: a
changed `ANTHROPIC_API_KEY` or `RESEARCH_SECRET` needs a stack restart.

## Invoke

```sh
# One practice by id (or slug)
curl -X POST "$URL/functions/v1/research-practice" \
  -H "Content-Type: application/json" -H "x-research-key: $RESEARCH_SECRET" \
  -d '{"id": "<practice uuid>"}'

curl ... -d '{"slug": "tamarack-dental"}'

# A list of ids (processes the first `max` — default 2, ceiling 4 — skips the rest)
curl ... -d '{"ids": ["<uuid1>", "<uuid2>"], "max": 2}'

# The N stalest active practices (never-crawled first) — the cron mode
curl ... -d '{"limit": 2}'

# Quick ("half") research — phone, email, address, practice details
# (type/opened/operatories/staff/NPI/specialties), ownership/DSO, and the
# website/PMS provider. ~60-90s instead of 2-4 min. Add to any body above:
curl ... -d '{"slug": "tamarack-dental", "mode": "quick"}'
```

> ⚠️ While the local stack (or `supabase functions serve`) is running, don't edit
> files under `supabase/functions/` during a run — the edge runtime hot-reloads
> (`policy = "per_worker"`) and kills in-flight background research. The row
> stays `running`; `/admin/research` shows it as Stalled after 15 minutes.
> Deploying: apply the `research_admin` migration (it adds `research_runs.mode`)
> before this function, or its research_runs insert fails.

Practice ids are UUIDs, so a numeric "range" isn't possible — use `ids` for an
explicit set, or `limit` to sweep stalest-first (each pass crawls the practices
with the oldest `last_crawled_at`, so repeated runs cover everyone).

## Watch results

```sql
select started_at, status, duration_ms/1000 as secs, searches_used,
       updated_fields, left(error, 120) as error
from research_runs order by started_at desc limit 10;

-- Full detail for one run (raw notes + extracted JSON):
select research_notes, extracted from research_runs where id = '<run id>';
```

## Cron (Supabase pg_cron)

Run in the SQL editor once (Dashboard → Integrations → enable Cron first, or):

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Every 15 min, research the 2 stalest practices (~200 runs/day ceiling;
-- 118 practices ≈ full refresh cycle in ~1 day of runs)
select cron.schedule(
  'smileiq-research',
  '*/15 * * * *',
  $$
  select net.http_post(
    url     := 'https://<project-ref>.supabase.co/functions/v1/research-practice',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-research-key', '<RESEARCH_SECRET>'
    ),
    body    := '{"limit": 2}'::jsonb
  );
  $$
);

-- Pause / remove:
-- select cron.unschedule('smileiq-research');
```

## Secrets

- Local: `supabase/functions/.env` (gitignored) — `ANTHROPIC_API_KEY`, `RESEARCH_SECRET`
- The web app's `/admin/research` sends `RESEARCH_SECRET` from `web/.env.local`
  (gitignored; the name sits empty in `web/.env`). The two must match.
- Remote: `supabase secrets set ANTHROPIC_API_KEY=... RESEARCH_SECRET=...`

## Cost

Opus 5.5 ($4 / $20 per million tokens, $10 per 1,000 searches). Measured by
`scripts/research.ts` on 5 clinics at effort `low`: $0.08–0.17 per clinic (it read
little past the homepage). Full mode (medium effort, up to 8 searches / 10
fetches) costs more; the old Opus 5 settings measured $0.21–0.56.
The `*/15 min, limit 2` schedule ≈ $30–75/day if left running continuously —
schedule accordingly (e.g. `0 3 * * 0` weekly batches, or trigger manually).
