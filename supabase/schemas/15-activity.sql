/*
 * -------------------------------------------------------
 * Section: Activity
 * Growth signals and review snapshots (time series).
 * Publicly readable; written by the service role only.
 * -------------------------------------------------------
 */

-- growth_signals: time-stamped events indicating growth / change.
create table if not exists
  public.growth_signals (
    id uuid primary key default gen_random_uuid(),
    practice_id uuid references public.practices (id) on delete cascade,
    dso_id uuid references public.dsos (id) on delete cascade,
    signal_type public.signal_type not null,
    title text,
    description text,
    -- optional quantitative measure
    magnitude numeric,
    occurred_at date,
    detected_at timestamptz not null default now(),
    source_id uuid references public.sources (id) on delete set null,
    confidence public.confidence_level not null default 'estimated',
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    check (
      practice_id is not null
      or dso_id is not null
    )
  );

comment on table public.growth_signals is 'Time-stamped growth and change events for a practice or a DSO';

create index if not exists idx_signals_practice on public.growth_signals (practice_id, occurred_at desc);
create index if not exists idx_signals_dso on public.growth_signals (dso_id, occurred_at desc);
create index if not exists idx_signals_type on public.growth_signals (signal_type);

-- RLS(growth_signals)
alter table public.growth_signals enable row level security;

revoke all on public.growth_signals from public, anon, authenticated, service_role;

grant select on table public.growth_signals to anon, authenticated;

grant all on table public.growth_signals to service_role;

-- SELECT(growth_signals): the directory is public
create policy "growth_signals_read" on public.growth_signals for select
  to anon, authenticated using (true);

-- review_snapshots: review stats over time (also feeds growth signals).
create table if not exists
  public.review_snapshots (
    id uuid primary key default gen_random_uuid(),
    practice_id uuid not null references public.practices (id) on delete cascade,
    -- 'google', 'yelp', 'healthgrades'
    platform text not null,
    rating numeric(2, 1),
    review_count integer,
    captured_at date not null,
    source_id uuid references public.sources (id) on delete set null,
    created_at timestamptz not null default now(),
    -- Added 2026-08-13, so they come last (see the note on column order in
    -- 12-practices.sql).
    -- oldest review visible on the platform
    first_review_at date,
    -- newest review at capture time
    most_recent_review_at date,
    unique (practice_id, platform, captured_at)
  );

comment on table public.review_snapshots is 'A practice''s rating and review count on a platform, one row per capture date';

create index if not exists idx_reviews_practice on public.review_snapshots (practice_id, captured_at desc);

-- RLS(review_snapshots)
alter table public.review_snapshots enable row level security;

revoke all on public.review_snapshots from public, anon, authenticated, service_role;

grant select on table public.review_snapshots to anon, authenticated;

grant all on table public.review_snapshots to service_role;

-- SELECT(review_snapshots): the directory is public
create policy "review_snapshots_read" on public.review_snapshots for select
  to anon, authenticated using (true);
