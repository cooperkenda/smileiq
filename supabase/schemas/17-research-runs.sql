/*
 * -------------------------------------------------------
 * Section: Research runs
 * The audit log of the AI research assistant (the research-practice edge
 * function). One row per practice per run: what the model saw, what it
 * extracted and what actually changed. Raw notes + JSON are kept for
 * review and debugging.
 *
 * Access model: private. RLS is on with no policy and only the service
 * role holds a grant; anon and authenticated cannot read or write it.
 * -------------------------------------------------------
 */

create table if not exists
  public.research_runs (
    id uuid primary key default gen_random_uuid(),
    practice_id uuid not null references public.practices (id) on delete cascade,
    -- 'running', 'succeeded', 'failed'
    status text not null default 'running',
    model text,
    -- raw findings text from the research call
    research_notes text,
    -- validated structured output
    extracted jsonb,
    -- practice columns actually written
    updated_fields text[] not null default '{}',
    error text,
    searches_used integer,
    input_tokens integer,
    output_tokens integer,
    duration_ms integer,
    started_at timestamptz not null default now(),
    finished_at timestamptz
  );

comment on table public.research_runs is 'Audit log of AI research runs. Service role only: no policy, no anon or authenticated grant.';

create index if not exists idx_research_runs_practice on public.research_runs (practice_id, started_at desc);
create index if not exists idx_research_runs_status on public.research_runs (status);

-- RLS(research_runs): on, with no policy
alter table public.research_runs enable row level security;

revoke all on public.research_runs from public, anon, authenticated, service_role;

grant all on table public.research_runs to service_role;
