-- Practice events (schemas/32-practice-events.sql): public.practice_events,
-- the change log behind the overview's "Recent changes" feed, and the
-- trigger on public.practices that writes it.
--
-- Started from `supabase db diff -f practice_events` and checked against it.
-- The diff also carried other sessions' work in progress (research_runs.mode
-- and the admin_research_run(s) functions of 31-research-admin.sql); those
-- are left out, they belong to their own migration. The body below is the
-- schema file as written, because the diff leaves out the revokes on the new
-- table and function (a table made by a migration starts with Supabase's
-- default full grants to anon and authenticated) and the comments.
--
-- Then the backfill: one 'added' event per existing practice, dated by its
-- created_at. On a fresh database (db reset) this finds no practices: the
-- seeds load after the migrations, and the trigger writes their events. The
-- unique index practice_events_added_once makes the two never overlap.
--
-- Depends on public.practices, public.dsos, the ownership_type and
-- practice_status enums, and the kit schema
-- (20261211043021_database_conventions.sql).

-- =======================================================
-- schemas/32-practice-events.sql
-- =======================================================
/*
 * -------------------------------------------------------
 * Section: Practice events
 * The change log behind the overview's "Recent changes" feed: what
 * happened to a practice record and when. A trigger on practices writes
 * every row; nothing else does (the service role could, for a correction).
 *
 * Not growth_signals (15-activity.sql): a growth signal is a researched
 * claim about a practice's business (hiring, expansion), with a source and
 * a confidence. A practice event is a fact about our own record (it was
 * added, its ownership or status changed, it was researched again).
 *
 * Publicly readable; written by the service role only.
 * -------------------------------------------------------
 */

/*
* Practice Event Type
- What changed. Append new values at the end (see the note in 01-enums.sql).
*/
create type public.practice_event_type as enum(
  -- the practice was inserted
  'added',
  -- ownership_type or dso_id changed
  'ownership_changed',
  -- status changed (closed, reopened, ...)
  'status_changed',
  -- last_crawled_at moved forward (at most one a practice a UTC day)
  'researched'
);

create table if not exists
  public.practice_events (
    id uuid primary key default gen_random_uuid(),
    practice_id uuid not null references public.practices (id) on delete cascade,
    event_type public.practice_event_type not null,
    occurred_at timestamptz not null default now(),
    -- ownership_changed: before and after. added: the new_* columns hold
    -- the practice as it was inserted (so a bulk load groups by its DSO).
    old_ownership_type public.ownership_type,
    new_ownership_type public.ownership_type,
    old_dso_id uuid references public.dsos (id) on delete set null,
    new_dso_id uuid references public.dsos (id) on delete set null,
    -- status_changed: before and after. added: the status it arrived with.
    old_status public.practice_status,
    new_status public.practice_status,
    -- { "source": "<loader>" } when the writer set smileiq.event_source,
    -- { "crawled_at": ... } on researched, { "backfilled": true } on the
    -- added events the first migration wrote for existing practices.
    details jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
  );

comment on table public.practice_events is 'Changes to practice records (added, ownership, status, researched), newest first in the overview feed. Written by a trigger on practices.';

-- The feed: newest first, all types or one type.
create index if not exists idx_practice_events_occurred on public.practice_events (occurred_at desc, id desc);

create index if not exists idx_practice_events_type_occurred on public.practice_events (event_type, occurred_at desc, id desc);

-- A practice's own history.
create index if not exists idx_practice_events_practice on public.practice_events (practice_id, occurred_at desc);

create index if not exists idx_practice_events_old_dso on public.practice_events (old_dso_id);

create index if not exists idx_practice_events_new_dso on public.practice_events (new_dso_id);

-- A practice is added once: the backfill and the insert trigger can both
-- try, and whichever comes second does nothing.
create unique index if not exists practice_events_added_once on public.practice_events (practice_id)
where
  event_type = 'added';

-- Researched at most once a practice a (UTC) day, however often it is crawled.
create unique index if not exists practice_events_researched_daily on public.practice_events (practice_id, ((occurred_at at time zone 'UTC')::date))
where
  event_type = 'researched';

-- RLS(practice_events)
alter table public.practice_events enable row level security;

revoke all on public.practice_events from public, anon, authenticated, service_role;

grant select on table public.practice_events to anon, authenticated;

grant all on table public.practice_events to service_role;

-- SELECT(practice_events): the directory is public
create policy "practice_events_read" on public.practice_events for select
  to anon, authenticated using (true);

-- The trigger function. In the private kit schema: nobody calls it, it
-- only fires. Security definer so it writes the events whoever changed the
-- practice (the table has no insert policy).
--
-- A writer may tag its changes with where they came from, and the feed
-- groups a bulk load by that tag:
--   set local smileiq.event_source = 'ada_find_a_dentist';
create or replace function kit.record_practice_event () returns trigger
language plpgsql
security definer
set
  search_path = '' as $$
declare
    v_source text := nullif(btrim(current_setting('smileiq.event_source', true)), '');
    v_details jsonb := case
        when v_source is null then '{}'::jsonb
        else jsonb_build_object('source', left(v_source, 100))
    end;
begin
    if TG_OP = 'INSERT' then
        insert into public.practice_events (
            practice_id, event_type, occurred_at,
            new_ownership_type, new_dso_id, new_status, details
        )
        values (
            new.id, 'added', new.created_at,
            new.ownership_type, new.dso_id, new.status, v_details
        )
        on conflict (practice_id) where event_type = 'added' do nothing;

        return null;
    end if;

    if new.ownership_type is distinct from old.ownership_type
       or new.dso_id is distinct from old.dso_id then
        insert into public.practice_events (
            practice_id, event_type,
            old_ownership_type, new_ownership_type, old_dso_id, new_dso_id,
            details
        )
        values (
            new.id, 'ownership_changed',
            old.ownership_type, new.ownership_type, old.dso_id, new.dso_id,
            v_details
        );
    end if;

    if new.status is distinct from old.status then
        insert into public.practice_events (
            practice_id, event_type, old_status, new_status, details
        )
        values (new.id, 'status_changed', old.status, new.status, v_details);
    end if;

    -- Null never counts as forward: clearing the date is not research.
    if new.last_crawled_at > coalesce(old.last_crawled_at, '-infinity'::timestamptz) then
        insert into public.practice_events (practice_id, event_type, details)
        values (
            new.id, 'researched',
            v_details || jsonb_build_object('crawled_at', new.last_crawled_at)
        )
        on conflict (practice_id, ((occurred_at at time zone 'UTC')::date))
            where event_type = 'researched'
            do nothing;
    end if;

    return null;
end
$$;

comment on function kit.record_practice_event () is 'Trigger on practices: writes the practice_events row for an insert, an ownership change, a status change or a new crawl';

revoke all on function kit.record_practice_event () from public, anon, authenticated;

create trigger practices_record_events
after insert
or
update of ownership_type,
dso_id,
status,
last_crawled_at on public.practices for each row
execute function kit.record_practice_event ();

-- =======================================================
-- Backfill: the practices that are already here
-- =======================================================
insert into public.practice_events (
  practice_id, event_type, occurred_at,
  new_ownership_type, new_dso_id, new_status, details
)
select
  p.id, 'added', p.created_at,
  p.ownership_type, p.dso_id, p.status, '{"backfilled": true}'::jsonb
from public.practices p
on conflict (practice_id) where event_type = 'added' do nothing;
