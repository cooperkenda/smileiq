/*
 * -------------------------------------------------------
 * Section: Sources
 * The catalog of where data comes from. Referenced by enrichment across
 * practices, technologies, signals and provenance.
 *
 * Access model (every product table): anyone may read, signed in or not
 * (the directory is public); only the service role writes (the research
 * edge function and the data loaders).
 * -------------------------------------------------------
 */

create table if not exists
  public.sources (
    id uuid primary key default gen_random_uuid(),
    -- 'google_places', 'npi_registry', 'state_board'
    key text not null unique,
    name text not null,
    -- 'review_site', 'licensing', 'filing', 'website', 'directory'
    category text,
    url text,
    description text,
    reliability public.confidence_level not null default 'estimated',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.sources is 'Catalog of data sources (review sites, licensing bodies, filings, websites, directories)';

create trigger sources_set_timestamps
before insert or update on public.sources
for each row execute function public.trigger_set_timestamps();

-- RLS(sources)
alter table public.sources enable row level security;

revoke all on public.sources from public, anon, authenticated, service_role;

grant select on table public.sources to anon, authenticated;

grant all on table public.sources to service_role;

-- SELECT(sources): the directory is public
create policy "sources_read" on public.sources for select
  to anon, authenticated using (true);
