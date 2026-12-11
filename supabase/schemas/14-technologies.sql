/*
 * -------------------------------------------------------
 * Section: Technologies
 * The PMS / tech catalog and what each practice runs.
 * Publicly readable; written by the service role only.
 * -------------------------------------------------------
 */

create table if not exists
  public.technologies (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    category public.technology_category not null,
    vendor text,
    website text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (name, category)
  );

comment on table public.technologies is 'Catalog of dental technologies (practice management systems and adjacent tools)';

create trigger technologies_set_timestamps
before insert or update on public.technologies
for each row execute function public.trigger_set_timestamps();

-- RLS(technologies)
alter table public.technologies enable row level security;

revoke all on public.technologies from public, anon, authenticated, service_role;

grant select on table public.technologies to anon, authenticated;

grant all on table public.technologies to service_role;

-- SELECT(technologies): the directory is public
create policy "technologies_read" on public.technologies for select
  to anon, authenticated using (true);

-- practice_technologies: practice <-> technology (what a practice runs).
create table if not exists
  public.practice_technologies (
    id uuid primary key default gen_random_uuid(),
    practice_id uuid not null references public.practices (id) on delete cascade,
    technology_id uuid not null references public.technologies (id) on delete cascade,
    is_current boolean not null default true,
    confidence public.confidence_level not null default 'estimated',
    source_id uuid references public.sources (id) on delete set null,
    first_detected_at timestamptz,
    last_detected_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    -- Added 2026-08-13, so they come last (see the note on column order in
    -- 12-practices.sql).
    -- 'cloud', 'on_premise'
    deployment text,
    -- 'booking_widget', 'job_posting', 'website_scrape'
    detected_via text,
    evidence_url text,
    unique (practice_id, technology_id)
  );

comment on table public.practice_technologies is 'The technologies a practice runs, with how and when each was detected';

create index if not exists idx_pt_practice on public.practice_technologies (practice_id);
create index if not exists idx_pt_technology on public.practice_technologies (technology_id);

create trigger practice_technologies_set_timestamps
before insert or update on public.practice_technologies
for each row execute function public.trigger_set_timestamps();

-- RLS(practice_technologies)
alter table public.practice_technologies enable row level security;

revoke all on public.practice_technologies from public, anon, authenticated, service_role;

grant select on table public.practice_technologies to anon, authenticated;

grant all on table public.practice_technologies to service_role;

-- SELECT(practice_technologies): the directory is public
create policy "practice_technologies_read" on public.practice_technologies for select
  to anon, authenticated using (true);
