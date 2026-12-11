-- Database conventions (schemas/00-privileges.sql to 20-views.sql): the
-- schema files were renamed and rewritten to the reference repo's layout,
-- and this migration brings a database built by the first four migrations
-- to what they now declare. No table or column is renamed and no data is
-- touched.
--
-- Started from `supabase db diff -f database_conventions`, then rewritten by
-- hand. What the diff got wrong or left out, fixed here:
--   * It revoked the anon / authenticated table privileges one by one and
--     missed MAINTAIN (PostgreSQL 17); `revoke all` is used instead.
--   * It dropped and recreated practice_overview without
--     `security_invoker`, and left the recreated view with the default full
--     grants. The view is not recreated here: the option is set in place.
--   * It emitted nothing for: the schema-level revoke and grants, the
--     default-privilege changes, the table and view comments.
--   * It dropped and recreated the read policies; they are renamed instead.
--
-- 1. Privileges: the private kit schema, default-privilege revokes.
-- 2. public.set_updated_at() gives way to public.trigger_set_timestamps().
-- 3. Product tables: anon and authenticated read only; the service role
--    keeps full access. Policies renamed "<table>_read". Table comments.
-- 4. research_runs: service role only.
-- 5. practice_overview: security_invoker, select only.
-- 6. practices.country defaults to 'CA'.

-- -------------------------------------------------------
-- 1. Privileges (schemas/00-privileges.sql)
-- -------------------------------------------------------
create schema if not exists kit;

-- A new function is callable by nobody but its owner (and, in the public
-- schema, the service role) until a grant says otherwise.
alter default privileges
revoke
execute on functions
from
  public;

revoke all on schema public
from
  public;

revoke all PRIVILEGES on database "postgres"
from
  "anon";

alter default privileges in schema public
revoke
execute on functions
from
  anon,
  authenticated;

grant usage on schema public to anon;

grant usage on schema public to authenticated;

grant usage on schema public to service_role;

-- -------------------------------------------------------
-- 2. Timestamps (schemas/02-config.sql)
-- -------------------------------------------------------
create
or replace function public.trigger_set_timestamps () returns trigger
set
  search_path = '' as $$
begin
    if TG_OP = 'INSERT' then
        new.created_at = now();

        new.updated_at = now();

    else
        new.updated_at = now();

        new.created_at = old.created_at;

    end if;

    return NEW;

end
$$ language plpgsql;

drop trigger if exists "trg_sources_updated_at" on "public"."sources";

create trigger sources_set_timestamps
before insert or update on public.sources
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_dsos_updated_at" on "public"."dsos";

create trigger dsos_set_timestamps
before insert or update on public.dsos
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_owners_updated_at" on "public"."owners";

create trigger owners_set_timestamps
before insert or update on public.owners
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_practices_updated_at" on "public"."practices";

create trigger practices_set_timestamps
before insert or update on public.practices
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_providers_updated_at" on "public"."providers";

create trigger providers_set_timestamps
before insert or update on public.providers
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_practice_providers_updated_at" on "public"."practice_providers";

create trigger practice_providers_set_timestamps
before insert or update on public.practice_providers
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_technologies_updated_at" on "public"."technologies";

create trigger technologies_set_timestamps
before insert or update on public.technologies
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_practice_tech_updated_at" on "public"."practice_technologies";

create trigger practice_technologies_set_timestamps
before insert or update on public.practice_technologies
for each row execute function public.trigger_set_timestamps();

drop trigger if exists "trg_provenance_updated_at" on "public"."field_provenance";

create trigger field_provenance_set_timestamps
before insert or update on public.field_provenance
for each row execute function public.trigger_set_timestamps();

drop function if exists "public"."set_updated_at"();

-- -------------------------------------------------------
-- 3. Product tables: publicly readable, written by the service role only
--    (schemas/10-sources.sql to 16-provenance.sql)
-- -------------------------------------------------------
comment on table public.sources is 'Catalog of data sources (review sites, licensing bodies, filings, websites, directories)';

revoke all on public.sources from public, anon, authenticated, service_role;

grant select on table public.sources to anon, authenticated;

grant all on table public.sources to service_role;

alter policy "public read" on public.sources rename to "sources_read";

comment on table public.dsos is 'Dental service organizations and groups; a sub-brand points at its parent';

revoke all on public.dsos from public, anon, authenticated, service_role;

grant select on table public.dsos to anon, authenticated;

grant all on table public.dsos to service_role;

alter policy "public read" on public.dsos rename to "dsos_read";

comment on table public.owners is 'Owning entities (a person or a company) of one or more practices';

revoke all on public.owners from public, anon, authenticated, service_role;

grant select on table public.owners to anon, authenticated;

grant all on table public.owners to service_role;

alter policy "public read" on public.owners rename to "owners_read";

comment on table public.practices is 'Dental practice locations: the core entity of the directory';

revoke all on public.practices from public, anon, authenticated, service_role;

grant select on table public.practices to anon, authenticated;

grant all on table public.practices to service_role;

alter policy "public read" on public.practices rename to "practices_read";

comment on table public.providers is 'Clinicians (dentists, hygienists, specialists)';

revoke all on public.providers from public, anon, authenticated, service_role;

grant select on table public.providers to anon, authenticated;

grant all on table public.providers to service_role;

alter policy "public read" on public.providers rename to "providers_read";

comment on table public.practice_providers is 'Which provider works at which practice, and in what role';

revoke all on public.practice_providers from public, anon, authenticated, service_role;

grant select on table public.practice_providers to anon, authenticated;

grant all on table public.practice_providers to service_role;

alter policy "public read" on public.practice_providers rename to "practice_providers_read";

comment on table public.technologies is 'Catalog of dental technologies (practice management systems and adjacent tools)';

revoke all on public.technologies from public, anon, authenticated, service_role;

grant select on table public.technologies to anon, authenticated;

grant all on table public.technologies to service_role;

alter policy "public read" on public.technologies rename to "technologies_read";

comment on table public.practice_technologies is 'The technologies a practice runs, with how and when each was detected';

revoke all on public.practice_technologies from public, anon, authenticated, service_role;

grant select on table public.practice_technologies to anon, authenticated;

grant all on table public.practice_technologies to service_role;

alter policy "public read" on public.practice_technologies rename to "practice_technologies_read";

comment on table public.growth_signals is 'Time-stamped growth and change events for a practice or a DSO';

revoke all on public.growth_signals from public, anon, authenticated, service_role;

grant select on table public.growth_signals to anon, authenticated;

grant all on table public.growth_signals to service_role;

alter policy "public read" on public.growth_signals rename to "growth_signals_read";

comment on table public.review_snapshots is 'A practice''s rating and review count on a platform, one row per capture date';

revoke all on public.review_snapshots from public, anon, authenticated, service_role;

grant select on table public.review_snapshots to anon, authenticated;

grant all on table public.review_snapshots to service_role;

alter policy "public read" on public.review_snapshots rename to "review_snapshots_read";

comment on table public.field_provenance is 'Source, confidence and last-verified date of one field of one row (entity_type is the table name)';

revoke all on public.field_provenance from public, anon, authenticated, service_role;

grant select on table public.field_provenance to anon, authenticated;

grant all on table public.field_provenance to service_role;

alter policy "public read" on public.field_provenance rename to "field_provenance_read";

-- -------------------------------------------------------
-- 4. research_runs: private (schemas/17-research-runs.sql). RLS stays on,
--    with no policy; only the service role holds a grant.
-- -------------------------------------------------------
comment on table public.research_runs is 'Audit log of AI research runs. Service role only: no policy, no anon or authenticated grant.';

drop policy "public read" on "public"."research_runs";

revoke all on public.research_runs from public, anon, authenticated, service_role;

grant all on table public.research_runs to service_role;

-- -------------------------------------------------------
-- 5. practice_overview (schemas/20-views.sql): read with the caller's own
--    grants and RLS, and select only. `db diff` does not see view options,
--    so this is set by hand.
-- -------------------------------------------------------
alter view public.practice_overview set (security_invoker = true);

comment on view public.practice_overview is 'A practice with its owner and DSO names and its current practice management system';

revoke all on public.practice_overview from public, anon, authenticated, service_role;

grant select on public.practice_overview to anon, authenticated, service_role;

-- -------------------------------------------------------
-- 6. The directory is Canadian (schemas/12-practices.sql). Existing rows
--    keep their value (the loaders set 'CA' explicitly).
-- -------------------------------------------------------
alter table "public"."practices" alter column "country" set default 'CA'::text;
