/*
 * -------------------------------------------------------
 * Section: Organizations
 * DSOs and owners. The ownership spine: practices -> owners -> dsos.
 * Publicly readable; written by the service role only.
 * -------------------------------------------------------
 */

-- dsos: DSO / group organizations (sub-brands via parent_dso_id).
create table if not exists
  public.dsos (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    legal_name text,
    slug text unique,
    website text,
    headquarters_city text,
    headquarters_state text,
    founded_year integer,
    -- 'PE-backed', 'dentist-owned', ...
    ownership_model text,
    parent_dso_id uuid references public.dsos (id) on delete set null,
    estimated_practice_count integer,
    description text,
    last_verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.dsos is 'Dental service organizations and groups; a sub-brand points at its parent';

create index if not exists idx_dsos_parent on public.dsos (parent_dso_id);

create trigger dsos_set_timestamps
before insert or update on public.dsos
for each row execute function public.trigger_set_timestamps();

-- RLS(dsos)
alter table public.dsos enable row level security;

revoke all on public.dsos from public, anon, authenticated, service_role;

grant select on table public.dsos to anon, authenticated;

grant all on table public.dsos to service_role;

-- SELECT(dsos): the directory is public
create policy "dsos_read" on public.dsos for select
  to anon, authenticated using (true);

-- owners: the owning entity (person or company) of one or more practices.
create table if not exists
  public.owners (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    kind public.owner_kind not null default 'unknown',
    dso_id uuid references public.dsos (id) on delete set null,
    website text,
    city text,
    state text,
    notes text,
    last_verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.owners is 'Owning entities (a person or a company) of one or more practices';

create index if not exists idx_owners_dso on public.owners (dso_id);

create trigger owners_set_timestamps
before insert or update on public.owners
for each row execute function public.trigger_set_timestamps();

-- RLS(owners)
alter table public.owners enable row level security;

revoke all on public.owners from public, anon, authenticated, service_role;

grant select on table public.owners to anon, authenticated;

grant all on table public.owners to service_role;

-- SELECT(owners): the directory is public
create policy "owners_read" on public.owners for select
  to anon, authenticated using (true);
