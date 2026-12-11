-- Market clinics (schemas/50-market.sql): public.market_clinics (the
-- open-data clinic universe, e.g. Overture Places, linked to practices) and
-- public.practice_competition (one stored competition rating per practice).
--
-- Started from `supabase db diff -f market_clinics` and checked against it:
-- the diff proposed only these two tables (columns, checks, unique key,
-- foreign keys, indexes, triggers, RLS, read policies, grants); nothing
-- dropped, nothing recreated, nothing from other schema files. The body below
-- is the two tables' part of the schema file as written, because the diff
-- leaves out the revokes on the new tables (a table made by a migration
-- starts with Supabase's default full grants to anon and authenticated) and
-- the table comments.
--
-- Depends on 20261211052251_market.sql (the postgis extension),
-- 20261211043021_database_conventions.sql (public.trigger_set_timestamps())
-- and on public.practices.

-- =======================================================
-- schemas/50-market.sql (market_clinics, practice_competition)
-- =======================================================
/*
 * market_clinics: the open-data clinic universe (every dental clinic an open
 * source maps, e.g. Overture Places), kept apart from the curated
 * public.practices and linked to them through practice_id. Loaded by the
 * seeds (supabase/seeds/55-market-clinics.sql, written by
 * tools/market-data/clinics_seed.py).
 */
create table if not exists
  public.market_clinics (
    id uuid primary key default gen_random_uuid(),
    -- 'overture'
    source text not null,
    -- The source's own id for the place (an Overture GERS id)
    source_id text not null,
    -- The source's release, e.g. Overture '2026-11-18.0'
    source_release text,
    name text,
    address text,
    website text,
    -- ISO 3166-1 alpha-2: 'CA', 'US'
    country text not null check (country ~ '^[A-Z]{2}$'),
    -- Province or state code: 'AB', 'ON', 'TX'
    region text not null,
    location extensions.geography(point, 4326) not null,
    -- The curated practice this clinic is, once matched
    practice_id uuid references public.practices (id) on delete set null,
    -- How practice_id was found
    match_method text check (match_method in ('overture_id', 'website', 'name', 'manual')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (source, source_id)
  );

comment on table public.market_clinics is 'Open-data clinic universe (e.g. Overture Places dental clinics) for the market map, separate from the curated practices and linked to them by practice_id';

create index if not exists idx_market_clinics_location on public.market_clinics using gist (location);
create index if not exists idx_market_clinics_practice on public.market_clinics (practice_id);
create index if not exists idx_market_clinics_country_region on public.market_clinics (country, region);

create trigger market_clinics_set_timestamps
before insert or update on public.market_clinics
for each row execute function public.trigger_set_timestamps();

-- RLS(market_clinics)
alter table public.market_clinics enable row level security;

revoke all on public.market_clinics from public, anon, authenticated, service_role;

grant select on table public.market_clinics to anon, authenticated;

grant all on table public.market_clinics to service_role;

-- SELECT(market_clinics): open data, public
create policy "market_clinics_read" on public.market_clinics for select
  to anon, authenticated using (true);

/*
 * practice_competition: one stored competition rating per practice, derived
 * from census_areas and market_clinics.
 */
create table if not exists
  public.practice_competition (
    practice_id uuid primary key references public.practices (id) on delete cascade,
    -- Catchment preset key, e.g. 'standard'
    catchment text,
    -- The preset's radii
    urban_km numeric,
    rural_km numeric,
    setting text check (setting in ('urban', 'rural')),
    -- The radius used for this practice (urban_km or rural_km)
    reach_km numeric,
    residents_in_reach integer,
    clinics_nearby integer,
    residents_per_clinic numeric,
    score smallint check (score between 0 and 100),
    -- The practices the score is ranked against
    peer_group text check (peer_group in ('urban', 'rural', 'all')),
    level text check (level in ('veryLow', 'low', 'average', 'high', 'veryHigh')),
    -- The market_clinics row that is this practice, if matched
    matched_clinic_id uuid references public.market_clinics (id) on delete set null,
    -- Inputs: census year and clinic release the rating was computed from
    census_vintage integer,
    clinic_release text,
    computed_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.practice_competition is 'Derived. Written by tools/market-data/rate_practices.mts from census_areas and market_clinics; higher score means less competition.';

create index if not exists idx_practice_competition_matched_clinic on public.practice_competition (matched_clinic_id);

create trigger practice_competition_set_timestamps
before insert or update on public.practice_competition
for each row execute function public.trigger_set_timestamps();

-- RLS(practice_competition)
alter table public.practice_competition enable row level security;

revoke all on public.practice_competition from public, anon, authenticated, service_role;

grant select on table public.practice_competition to anon, authenticated;

grant all on table public.practice_competition to service_role;

-- SELECT(practice_competition): the directory is public
create policy "practice_competition_read" on public.practice_competition for select
  to anon, authenticated using (true);
