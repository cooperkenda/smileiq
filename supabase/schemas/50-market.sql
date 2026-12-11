/*
 * -------------------------------------------------------
 * Section: Market
 * Census population by small area, for the market map (how many people
 * live around a practice) and its radius counts; the open-data clinic
 * universe (market_clinics); and each practice's stored competition rating
 * (practice_competition), derived from the two.
 *
 * census_areas:
 * One row per census area, per country, geography level and census year:
 *   Canada: Statistics Canada dissemination areas (geo_level
 *     'dissemination_area', geo_id the 8-digit DAUID), 2021 Census.
 *   USA (later): Census Bureau block groups (geo_level 'block_group',
 *     geo_id the 12-digit GEOID), ACS or decennial.
 * Loaded by the seeds (supabase/seeds/50-census-ca-2021.sql, written by
 * tools/market-data/census_seed.py).
 *
 * Access model (every product table): anyone may read, signed in or not;
 * only the service role writes (the loaders).
 * -------------------------------------------------------
 */

-- Geography types and functions (geography, ST_DWithin, ST_GeomFromGeoJSON).
-- In the extensions schema, as Supabase recommends, so spatial_ref_sys stays
-- out of the API's public schema.
create extension if not exists "postgis" with schema extensions;

create table if not exists
  public.census_areas (
    id uuid primary key default gen_random_uuid(),
    -- ISO 3166-1 alpha-2: 'CA', 'US'
    country text not null check (country ~ '^[A-Z]{2}$'),
    -- 'dissemination_area' (CA), 'block_group' (US)
    geo_level text not null,
    -- The census's own id for the area: DAUID (CA), GEOID (US). Text, as
    -- the ids carry leading zeros.
    geo_id text not null,
    -- Census year: 2021 for the Canadian 2021 Census.
    vintage integer not null check (vintage between 1900 and 2100),
    -- Province or state code: 'AB', 'ON', 'TX'
    region text not null,
    -- Census subdivision (CA) or place (US) name, as the census gives it
    municipality text,
    population integer check (population >= 0),
    -- Private dwellings (CA) or housing units (US)
    dwellings integer check (dwellings >= 0),
    land_km2 numeric(12, 3) check (land_km2 >= 0),
    -- A representative point inside the area (it always falls inside, unlike
    -- a true centroid): what radius counts test.
    centroid extensions.geography(point, 4326) not null,
    -- Simplified display boundary (for the map), not the full-resolution
    -- census polygon: do not use it for exact area or edge cases.
    boundary extensions.geography(multipolygon, 4326),
    source_id uuid references public.sources (id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (country, geo_level, geo_id, vintage)
  );

comment on table public.census_areas is 'Census population by small area (CA dissemination areas, later US block groups), one row per area and census year, with a representative point and a simplified boundary';

create index if not exists idx_census_areas_country_region on public.census_areas (country, region);
create index if not exists idx_census_areas_centroid on public.census_areas using gist (centroid);
create index if not exists idx_census_areas_boundary on public.census_areas using gist (boundary);
create index if not exists idx_census_areas_source on public.census_areas (source_id);

create trigger census_areas_set_timestamps
before insert or update on public.census_areas
for each row execute function public.trigger_set_timestamps();

-- RLS(census_areas)
alter table public.census_areas enable row level security;

revoke all on public.census_areas from public, anon, authenticated, service_role;

grant select on table public.census_areas to anon, authenticated;

grant all on table public.census_areas to service_role;

-- SELECT(census_areas): census figures are public
create policy "census_areas_read" on public.census_areas for select
  to anon, authenticated using (true);

/*
 * population_within(lat, lng, radius_km): the population of the census
 * areas whose representative point lies within radius_km of the point.
 * Whole areas only (an area counts in full or not at all). Where an area
 * has more than one census year loaded, only the latest year within the
 * radius counts, so a new vintage does not double the total. Security
 * invoker: it reads census_areas under the caller's own grants and RLS.
 */
create or replace function public.population_within (
  lat double precision,
  lng double precision,
  radius_km double precision
) returns bigint
language sql
stable
security invoker
set
  search_path = '' as $$
  select coalesce(sum(w.population), 0)::bigint
  from (
    select
      a.population,
      a.vintage,
      max(a.vintage) over (partition by a.country, a.geo_level) as latest_vintage
    from public.census_areas a
    where extensions.st_dwithin(
      a.centroid,
      extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
      radius_km * 1000
    )
  ) w
  where w.vintage = w.latest_vintage;
$$;

comment on function public.population_within (double precision, double precision, double precision) is 'Population of the census areas whose representative point is within radius_km of (lat, lng); latest census year only';

revoke all on function public.population_within (double precision, double precision, double precision) from public;

grant execute on function public.population_within (double precision, double precision, double precision) to anon, authenticated, service_role;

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
