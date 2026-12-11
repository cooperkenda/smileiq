/*
 * -------------------------------------------------------
 * Section: Research admin
 * The super admin's view of the AI research assistant (the
 * research-practice edge function, 17-research-runs.sql) on
 * /admin/research. research_runs stays private: the page reads it only
 * through the `admin_research_*` functions below, each gated by
 * `kit.require_super_admin` (03-super-admin.sql), as the Dev Tracker's
 * are (30-dev-tracker.sql). Starting a run is not a database write: the
 * page's server action calls the edge function, which writes with the
 * service role.
 * -------------------------------------------------------
 */

-- Which research a run did: 'full' (everything) or 'quick' (contact,
-- practice details, ownership, website and PMS). Added 2026-12-10, so it
-- lives here and comes last in the table; earlier runs read as 'full'.
alter table public.research_runs
  add column if not exists mode text not null default 'full';

alter table public.research_runs
  drop constraint if exists research_runs_mode_check;

alter table public.research_runs
  add constraint research_runs_mode_check check (mode in ('full', 'quick'));

comment on column public.research_runs.mode is 'Which research the run did: full (everything) or quick (contact, practice details, ownership, website and PMS)';

/*
 * The recent runs, newest first, with their practice. No notes or
 * extracted JSON (they can be large): `admin_research_run` returns those
 * for one run. A run still 'running' after 15 minutes is reported as
 * 'stalled': the edge runtime's wall clock is about 400 seconds, so its
 * worker is gone (a hot reload, a crash) and the row will never finish.
 */
create or replace function public.admin_research_runs (p_limit integer default 100) returns table (
  id uuid,
  practice_id uuid,
  practice_name text,
  practice_slug text,
  practice_city text,
  practice_state text,
  mode text,
  status text,
  model text,
  started_at timestamptz,
  finished_at timestamptz,
  duration_ms integer,
  searches_used integer,
  updated_fields text[],
  error text
)
language plpgsql
stable
security definer
set
  search_path = '' as $$
begin
  perform kit.require_super_admin ();
  return query
    select
      r.id,
      r.practice_id,
      p.name,
      p.slug,
      p.city,
      p.state,
      r.mode,
      case
        when r.status = 'running'
         and r.started_at < now() - interval '15 minutes' then 'stalled'
        else r.status
      end,
      r.model,
      r.started_at,
      r.finished_at,
      r.duration_ms,
      r.searches_used,
      r.updated_fields,
      r.error
    from public.research_runs r
    join public.practices p on p.id = r.practice_id
    order by r.started_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

revoke all on function public.admin_research_runs (integer) from public, anon;

grant execute on function public.admin_research_runs (integer) to authenticated;

-- One run in full: the research notes, the extracted JSON and the tokens.
create or replace function public.admin_research_run (p_id uuid) returns table (
  id uuid,
  practice_id uuid,
  practice_name text,
  practice_slug text,
  mode text,
  status text,
  model text,
  started_at timestamptz,
  finished_at timestamptz,
  duration_ms integer,
  searches_used integer,
  input_tokens integer,
  output_tokens integer,
  updated_fields text[],
  error text,
  research_notes text,
  extracted jsonb
)
language plpgsql
stable
security definer
set
  search_path = '' as $$
begin
  perform kit.require_super_admin ();
  return query
    select
      r.id,
      r.practice_id,
      p.name,
      p.slug,
      r.mode,
      case
        when r.status = 'running'
         and r.started_at < now() - interval '15 minutes' then 'stalled'
        else r.status
      end,
      r.model,
      r.started_at,
      r.finished_at,
      r.duration_ms,
      r.searches_used,
      r.input_tokens,
      r.output_tokens,
      r.updated_fields,
      r.error,
      r.research_notes,
      r.extracted
    from public.research_runs r
    join public.practices p on p.id = r.practice_id
    where r.id = p_id;
end;
$$;

revoke all on function public.admin_research_run (uuid) from public, anon;

grant execute on function public.admin_research_run (uuid) to authenticated;
