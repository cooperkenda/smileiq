/*
 * -------------------------------------------------------
 * Section: Practices
 * The core entity: one row per practice location.
 * Publicly readable; written by the service role only (the research edge
 * function fills the enrichment columns, the loaders the listings).
 * -------------------------------------------------------
 */

-- Column order: the columns of the first migration, then the enrichment
-- fields in the order 20260813055044_practice_enrichment_fields.sql added
-- them (alphabetical). Keep it matching the table as the migrations built
-- it, and append new columns at the end: `supabase db diff` reads a
-- different column order as a changed table and then proposes to drop and
-- recreate practice_overview (without its security_invoker option).
create table if not exists
  public.practices (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    dba text,
    slug text unique,
    website text,
    email text,
    phone text,

    address_line1 text,
    address_line2 text,
    city text,
    state text,
    postal_code text,
    -- The directory is Canadian.
    country text not null default 'CA',
    latitude double precision,
    longitude double precision,

    -- 'general', 'specialty', 'multi-specialty'
    practice_type text,
    -- 'ortho', 'pedo', 'endo', 'perio', 'oral_surgery'
    specialties text[] not null default '{}',

    ownership_type public.ownership_type not null default 'unknown',
    owner_id uuid references public.owners (id) on delete set null,
    dso_id uuid references public.dsos (id) on delete set null,

    status public.practice_status not null default 'active',
    opened_year integer,
    -- number of chairs / ops
    operatory_count integer,
    -- total headcount
    staff_count integer,

    -- organization NPI
    npi text,
    google_place_id text unique,
    -- { "yelp": "...", "healthgrades": "..." }
    external_ids jsonb not null default '{}'::jsonb,

    last_verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    -- Enrichment fields (2026-08-13), filled by the research edge function.
    -- Nullable booleans: null = unknown, not false.
    accepting_new_patients boolean,
    accepting_new_patients_verified_at timestamptz,
    accepts_walk_ins boolean,
    -- canonical form for dedup/matching
    address_normalized text,
    booking_url text,
    -- Canadian Dental Care Plan
    cdcp_participating boolean,
    -- bills insurance directly
    direct_billing boolean,
    -- bare domain from website, for tech lookups
    domain text,
    domain_created_at date,
    domain_expires_at date,
    fax text,
    -- follows provincial fee guide
    fee_guide_aligned boolean,
    -- { "mon": [["08:00","17:00"]], ... }
    hours jsonb,
    insurance_plans text[] not null default '{}',
    -- languages spoken, e.g. 'en', 'fr', 'pa'
    languages text[] not null default '{}',
    -- last automated crawl (vs human verification)
    last_crawled_at timestamptz,
    open_evenings boolean,
    open_saturdays boolean,
    open_sundays boolean,
    -- 'free_lot', 'street', 'paid', 'none'
    parking_type text,
    provider_count_admin integer,
    provider_count_assistants integer,
    provider_count_dentists integer,
    provider_count_hygienists integer,
    -- prices listed on website
    published_pricing boolean,
    record_completeness_score numeric(3, 2) check (record_completeness_score between 0 and 1),
    -- 'invisalign', 'implants', 'sedation', 'emergency', 'whitening'
    services text[] not null default '{}',
    transit_accessible boolean,
    -- total open hours per week
    weekly_open_hours numeric(4, 1),
    wheelchair_accessible boolean
  );

comment on table public.practices is 'Dental practice locations: the core entity of the directory';

create index if not exists idx_practices_state_city on public.practices (state, city);
create index if not exists idx_practices_ownership on public.practices (ownership_type);
create index if not exists idx_practices_dso on public.practices (dso_id);
create index if not exists idx_practices_owner on public.practices (owner_id);
create index if not exists idx_practices_status on public.practices (status);
create index if not exists idx_practices_verified on public.practices (last_verified_at);
create index if not exists idx_practices_specialties on public.practices using gin (specialties);
create index if not exists idx_practices_services on public.practices using gin (services);
create index if not exists idx_practices_domain on public.practices (domain);
create index if not exists idx_practices_accepting on public.practices (accepting_new_patients);
create index if not exists idx_practices_name_trgm on public.practices using gin (name public.gin_trgm_ops);
create index if not exists idx_practices_geo on public.practices (latitude, longitude);

create trigger practices_set_timestamps
before insert or update on public.practices
for each row execute function public.trigger_set_timestamps();

-- RLS(practices)
alter table public.practices enable row level security;

revoke all on public.practices from public, anon, authenticated, service_role;

grant select on table public.practices to anon, authenticated;

grant all on table public.practices to service_role;

-- SELECT(practices): the directory is public
create policy "practices_read" on public.practices for select
  to anon, authenticated using (true);
