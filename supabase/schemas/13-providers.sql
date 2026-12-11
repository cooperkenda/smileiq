/*
 * -------------------------------------------------------
 * Section: Providers
 * Clinicians and their practice affiliations. A provider can work at
 * several locations (many-to-many through practice_providers).
 * Publicly readable; written by the service role only.
 * -------------------------------------------------------
 */

create table if not exists
  public.providers (
    id uuid primary key default gen_random_uuid(),
    full_name text not null,
    first_name text,
    last_name text,
    -- 'DDS', 'DMD', 'RDH'
    credentials text,
    -- individual NPI
    npi text unique,
    primary_specialty text,
    license_number text,
    license_state text,
    license_status public.license_status not null default 'unknown',
    graduation_year integer,
    dental_school text,
    last_verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.providers is 'Clinicians (dentists, hygienists, specialists)';

create index if not exists idx_providers_name_trgm on public.providers using gin (full_name public.gin_trgm_ops);
create index if not exists idx_providers_license on public.providers (license_state, license_status);

create trigger providers_set_timestamps
before insert or update on public.providers
for each row execute function public.trigger_set_timestamps();

-- RLS(providers)
alter table public.providers enable row level security;

revoke all on public.providers from public, anon, authenticated, service_role;

grant select on table public.providers to anon, authenticated;

grant all on table public.providers to service_role;

-- SELECT(providers): the directory is public
create policy "providers_read" on public.providers for select
  to anon, authenticated using (true);

-- practice_providers: practice <-> provider.
create table if not exists
  public.practice_providers (
    id uuid primary key default gen_random_uuid(),
    practice_id uuid not null references public.practices (id) on delete cascade,
    provider_id uuid not null references public.providers (id) on delete cascade,
    -- 'owner_dentist', 'associate', 'specialist', 'hygienist'
    role text,
    is_owner boolean not null default false,
    start_date date,
    end_date date,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (practice_id, provider_id, role)
  );

comment on table public.practice_providers is 'Which provider works at which practice, and in what role';

create index if not exists idx_pp_practice on public.practice_providers (practice_id);
create index if not exists idx_pp_provider on public.practice_providers (provider_id);

create trigger practice_providers_set_timestamps
before insert or update on public.practice_providers
for each row execute function public.trigger_set_timestamps();

-- RLS(practice_providers)
alter table public.practice_providers enable row level security;

revoke all on public.practice_providers from public, anon, authenticated, service_role;

grant select on table public.practice_providers to anon, authenticated;

grant all on table public.practice_providers to service_role;

-- SELECT(practice_providers): the directory is public
create policy "practice_providers_read" on public.practice_providers for select
  to anon, authenticated using (true);
