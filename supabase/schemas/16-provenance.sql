/*
 * -------------------------------------------------------
 * Section: Provenance
 * Per-field source / confidence / freshness. The core pillar: "a source,
 * a confidence level and a last-verified date on every field." Generic, so
 * any column on any table gets provenance without schema bloat. One
 * current row per (entity_type, entity_id, field_name); entity_type
 * mirrors the table name (e.g. 'practices', 'providers').
 * Publicly readable; written by the service role only.
 * -------------------------------------------------------
 */

create table if not exists
  public.field_provenance (
    id uuid primary key default gen_random_uuid(),
    entity_type text not null,
    entity_id uuid not null,
    field_name text not null,
    -- snapshot of the value, as text
    value_text text,
    source_id uuid references public.sources (id) on delete set null,
    source_url text,
    confidence public.confidence_level not null default 'estimated',
    verified_at timestamptz,
    notes text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (entity_type, entity_id, field_name)
  );

comment on table public.field_provenance is 'Source, confidence and last-verified date of one field of one row (entity_type is the table name)';

create index if not exists idx_provenance_entity on public.field_provenance (entity_type, entity_id);
create index if not exists idx_provenance_source on public.field_provenance (source_id);

create trigger field_provenance_set_timestamps
before insert or update on public.field_provenance
for each row execute function public.trigger_set_timestamps();

-- RLS(field_provenance)
alter table public.field_provenance enable row level security;

revoke all on public.field_provenance from public, anon, authenticated, service_role;

grant select on table public.field_provenance to anon, authenticated;

grant all on table public.field_provenance to service_role;

-- SELECT(field_provenance): the directory is public
create policy "field_provenance_read" on public.field_provenance for select
  to anon, authenticated using (true);
