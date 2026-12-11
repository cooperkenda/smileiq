-- Research admin (schemas/31-research-admin.sql): research_runs.mode and the
-- super admin's read functions behind /admin/research.
--
-- From `supabase db diff -f research_admin`, which carried only these
-- objects. The revokes and grants at the end are added by hand: db diff
-- leaves them out, and a new function in public must be closed to anon and
-- opened to authenticated (the body's kit.require_super_admin() decides
-- who gets rows).
--
-- Depends on public.research_runs (20260813055620_research_runs.sql),
-- public.practices and kit.require_super_admin()
-- (20261211043045_super_admin_dev_tracker.sql).
--
-- Deploy order: this migration before the research-practice edge function
-- that writes `mode`, or that function's research_runs insert fails.

alter table "public"."research_runs" add column "mode" text not null default 'full'::text;

alter table "public"."research_runs" add constraint "research_runs_mode_check" CHECK ((mode = ANY (ARRAY['full'::text, 'quick'::text]))) not valid;

alter table "public"."research_runs" validate constraint "research_runs_mode_check";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.admin_research_run(p_id uuid)
 RETURNS TABLE(id uuid, practice_id uuid, practice_name text, practice_slug text, mode text, status text, model text, started_at timestamp with time zone, finished_at timestamp with time zone, duration_ms integer, searches_used integer, input_tokens integer, output_tokens integer, updated_fields text[], error text, research_notes text, extracted jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.admin_research_runs(p_limit integer DEFAULT 100)
 RETURNS TABLE(id uuid, practice_id uuid, practice_name text, practice_slug text, practice_city text, practice_state text, mode text, status text, model text, started_at timestamp with time zone, finished_at timestamp with time zone, duration_ms integer, searches_used integer, updated_fields text[], error text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;


comment on column public.research_runs.mode is 'Which research the run did: full (everything) or quick (contact, practice details, ownership, website and PMS)';

revoke all on function public.admin_research_runs (integer) from public, anon;

grant execute on function public.admin_research_runs (integer) to authenticated;

revoke all on function public.admin_research_run (uuid) from public, anon;

grant execute on function public.admin_research_run (uuid) to authenticated;
