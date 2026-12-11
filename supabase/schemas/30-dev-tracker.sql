/*
 * The Dev Tracker (2026-12-10, ported from the reference repo's
 * 89-dev-tracker.sql): every change Cooper asks for, as a ticket. Only an
 * active super admin sees it (03-super-admin.sql): the table has RLS on
 * and no policy, nobody but the service role holds a grant, and the page
 * reads and writes only through the `admin_dev_*` functions below, each
 * gated by `kit.require_dev_tracker_owner`. Claude writes through the
 * service role functions `dev_tracker_save` / `dev_tracker_reply`.
 *
 * SmileIQ is web only, so there is no `platform` column.
 */
create table if not exists
  public.dev_tickets (
    id text primary key,
    -- Not unique (as in the reference repo, where two sessions could take
    -- the same next number); ids are unique.
    num integer not null,
    area text not null,
    title text not null,
    ask text not null default '',
    changed text not null default '',
    check_steps text not null default '',
    status text not null default 'Requested' check (
      status in (
        'Requested',
        'In progress',
        'Needs review',
        'Done',
        'Parked'
      )
    ),
    created_by text not null default 'Claude' check (created_by in ('Cooper', 'Claude')),
    -- Launch items: who does it (Cooper / Claude / Both); null elsewhere.
    owner text,
    -- Numbered steps read in their order.
    step integer,
    -- [{text, by: 'Cooper' | 'Claude', at, answered}]
    follow_ups jsonb not null default '[]'::jsonb check (jsonb_typeof(follow_ups) = 'array'),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.dev_tickets is 'The Dev Tracker. Read and written only through the admin_dev_* and dev_tracker_* functions.';

create index if not exists dev_tickets_num_idx on public.dev_tickets (num);

-- No timestamp trigger here, as in the reference: every function below sets
-- updated_at itself, and a saved copy of the tickets (seeds/95-dev-tickets.sql)
-- must come back with its original dates after a local reset.

alter table public.dev_tickets enable row level security;

revoke all on public.dev_tickets from public, anon, authenticated;

grant all on public.dev_tickets to service_role;

-- The signed-in user is an active super admin: the role in their token and
-- still on their auth user (public.is_active_super_admin).
create or replace function kit.require_dev_tracker_owner () returns void
language plpgsql
stable
security definer
set
  search_path = '' as $$
begin
  if not public.is_active_super_admin () then
    raise exception 'Only super admins can see the Dev Tracker.'
      using errcode = '42501';
  end if;
end;
$$;

revoke all on function kit.require_dev_tracker_owner () from public, anon, authenticated;

-- Every ticket (a few hundred; the page filters them in the browser).
create or replace function public.admin_dev_tickets () returns setof public.dev_tickets
language plpgsql
stable
security definer
set
  search_path = '' as $$
begin
  perform kit.require_dev_tracker_owner ();
  return query select * from public.dev_tickets order by num desc;
end;
$$;

revoke all on function public.admin_dev_tickets () from public, anon;

grant execute on function public.admin_dev_tickets () to authenticated;

-- Cooper changes a ticket's status (Looks Good, Park, Reopen).
create or replace function public.admin_dev_ticket_set_status (p_id text, p_status text) returns public.dev_tickets
language plpgsql
security definer
set
  search_path = '' as $$
declare
  v_row public.dev_tickets;
begin
  perform kit.require_dev_tracker_owner ();
  update public.dev_tickets
     set status = p_status,
         updated_at = now()
   where id = p_id
  returning * into v_row;
  return v_row;
end;
$$;

revoke all on function public.admin_dev_ticket_set_status (text, text) from public, anon;

grant execute on function public.admin_dev_ticket_set_status (text, text) to authenticated;

-- Cooper asks a follow-up: it waits on Claude, and a built ticket goes back
-- to Requested.
create or replace function public.admin_dev_ticket_follow_up (p_id text, p_text text) returns public.dev_tickets
language plpgsql
security definer
set
  search_path = '' as $$
declare
  v_row public.dev_tickets;
  v_text text := btrim(coalesce(p_text, ''));
begin
  perform kit.require_dev_tracker_owner ();
  if v_text = '' or length(v_text) > 4000 then
    raise exception 'A follow-up is 1 to 4,000 characters.'
      using errcode = '22023';
  end if;
  update public.dev_tickets
     set follow_ups = follow_ups || jsonb_build_array(
           jsonb_build_object(
             'text', v_text,
             'by', 'Cooper',
             'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
             'answered', false
           )
         ),
         status = case
           when status in ('Done', 'Needs review') then 'Requested'
           else status
         end,
         updated_at = now()
   where id = p_id
  returning * into v_row;
  return v_row;
end;
$$;

revoke all on function public.admin_dev_ticket_follow_up (text, text) from public, anon;

grant execute on function public.admin_dev_ticket_follow_up (text, text) to authenticated;

-- Cooper adds a ticket himself; it takes the next number.
create or replace function public.admin_dev_ticket_create (
  p_area text,
  p_title text,
  p_ask text
) returns public.dev_tickets
language plpgsql
security definer
set
  search_path = '' as $$
declare
  v_row public.dev_tickets;
  v_num integer;
  v_title text := btrim(coalesce(p_title, ''));
begin
  perform kit.require_dev_tracker_owner ();
  if v_title = '' or length(v_title) > 200 then
    raise exception 'A title is 1 to 200 characters.'
      using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_area, '')), '') is null then
    raise exception 'Pick an area.' using errcode = '22023';
  end if;
  lock table public.dev_tickets in share row exclusive mode;
  select coalesce(max(num), 0) + 1 into v_num from public.dev_tickets;
  insert into public.dev_tickets (id, num, area, title, ask, created_by)
  values (
    't' || v_num || '-' || substr(md5(random()::text), 1, 5),
    v_num,
    btrim(p_area),
    v_title,
    left(btrim(coalesce(p_ask, '')), 4000),
    'Cooper'
  )
  returning * into v_row;
  return v_row;
end;
$$;

revoke all on function public.admin_dev_ticket_create (text, text, text) from public, anon;

grant execute on function public.admin_dev_ticket_create (text, text, text) to authenticated;

/*
 * Claude's writes (service role only): a ticket as JSON with the fields to
 * set (area, title, ask, changed, check_steps, status, owner, step). With
 * no `id` it is a new ticket and takes the next number; with an `id` only
 * the fields given change. Never `follow_ups`: those go through
 * `dev_tracker_reply`.
 */
create or replace function public.dev_tracker_save (p_ticket jsonb) returns public.dev_tickets
language plpgsql
security definer
set
  search_path = '' as $$
declare
  v_row public.dev_tickets;
  v_num integer;
  v_id text := p_ticket ->> 'id';
begin
  if v_id is null then
    if nullif(btrim(coalesce(p_ticket ->> 'title', '')), '') is null
       or nullif(btrim(coalesce(p_ticket ->> 'area', '')), '') is null then
      raise exception 'A new ticket needs a title and an area.'
        using errcode = '22023';
    end if;
    lock table public.dev_tickets in share row exclusive mode;
    select coalesce(max(num), 0) + 1 into v_num from public.dev_tickets;
    v_id := 't' || v_num || '-' || coalesce(
      nullif(p_ticket ->> 'slug', ''),
      substr(md5(random()::text), 1, 5)
    );
    insert into public.dev_tickets (
      id, num, area, title, ask, changed, check_steps, status,
      created_by, owner, step
    )
    values (
      v_id,
      v_num,
      p_ticket ->> 'area',
      p_ticket ->> 'title',
      coalesce(p_ticket ->> 'ask', ''),
      coalesce(p_ticket ->> 'changed', ''),
      coalesce(p_ticket ->> 'check_steps', ''),
      coalesce(p_ticket ->> 'status', 'In progress'),
      'Claude',
      p_ticket ->> 'owner',
      (p_ticket ->> 'step')::integer
    )
    returning * into v_row;
    return v_row;
  end if;

  update public.dev_tickets t
     set area = coalesce(p_ticket ->> 'area', t.area),
         title = coalesce(p_ticket ->> 'title', t.title),
         ask = coalesce(p_ticket ->> 'ask', t.ask),
         changed = coalesce(p_ticket ->> 'changed', t.changed),
         check_steps = coalesce(p_ticket ->> 'check_steps', t.check_steps),
         status = coalesce(p_ticket ->> 'status', t.status),
         owner = case when p_ticket ? 'owner' then p_ticket ->> 'owner' else t.owner end,
         step = case when p_ticket ? 'step' then (p_ticket ->> 'step')::integer else t.step end,
         updated_at = now()
   where t.id = v_id
  returning * into v_row;
  if v_row.id is null then
    raise exception 'No ticket %', v_id using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

revoke all on function public.dev_tracker_save (jsonb) from public, anon, authenticated;

grant execute on function public.dev_tracker_save (jsonb) to service_role;

-- Claude answers on a ticket: the reply is added and every follow-up of
-- Cooper's on it is marked answered. A question for Cooper goes the same
-- way: it shows as Claude's follow-up on the ticket.
create or replace function public.dev_tracker_reply (p_id text, p_text text) returns public.dev_tickets
language plpgsql
security definer
set
  search_path = '' as $$
declare
  v_row public.dev_tickets;
begin
  if nullif(btrim(coalesce(p_text, '')), '') is null then
    raise exception 'A reply needs text.' using errcode = '22023';
  end if;
  update public.dev_tickets t
     set follow_ups = (
           select coalesce(
             jsonb_agg(
               case
                 when f ->> 'by' = 'Cooper' then jsonb_set(f, '{answered}', 'true'::jsonb)
                 else f
               end
               order by ord
             ),
             '[]'::jsonb
           )
             from jsonb_array_elements(t.follow_ups) with ordinality as e (f, ord)
         ) || jsonb_build_array(
           jsonb_build_object(
             'text', btrim(p_text),
             'by', 'Claude',
             'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
             'answered', false
           )
         ),
         updated_at = now()
   where t.id = p_id
  returning * into v_row;
  if v_row.id is null then
    raise exception 'No ticket %', p_id using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

revoke all on function public.dev_tracker_reply (text, text) from public, anon, authenticated;

grant execute on function public.dev_tracker_reply (text, text) to service_role;
