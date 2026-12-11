begin;
create extension if not exists pgtap with schema extensions;

select no_plan();

-- The research admin functions (schemas/31-research-admin.sql): only an
-- active super admin reads research_runs, through admin_research_runs and
-- admin_research_run; anon and a regular user are refused, and the table
-- itself stays service role only. Callers are set as in
-- access-rules.test.sql; everything is rolled back.

------------
--- Fixtures (as postgres)
------------

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'pgtap-research-super@smileiq.test',
   '{"provider": "email", "providers": ["email"], "role": "super-admin"}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'pgtap-research-regular@smileiq.test',
   '{"provider": "email", "providers": ["email"]}', '{}', now(), now());

insert into public.practices (id, name, slug)
values ('d1000000-0000-0000-0000-000000000001', 'pgTAP Research Dental', 'pgtap-research-dental');

insert into public.research_runs (id, practice_id, status, mode, research_notes, extracted, started_at)
values
  ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'succeeded', 'quick',
   'Notes from the web.', '{"summary": "Found the phone."}', now() + interval '1 minute'),
  -- Left 'running' an hour ago: its worker is gone.
  ('e1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001', 'running', 'full',
   null, null, now() + interval '1 minute' - interval '1 hour');

------------
--- The schema
------------

select has_column('public', 'research_runs', 'mode', 'research_runs has a mode');

select col_default_is('public', 'research_runs', 'mode', 'full'::text, 'a run is full unless it says otherwise');

select throws_ok(
    $$ insert into public.research_runs (practice_id, mode) values ('d1000000-0000-0000-0000-000000000001', 'half') $$,
    '23514', null,
    'mode is full or quick'
);

select is(
    (select prosecdef from pg_proc where oid = 'public.admin_research_runs(integer)'::regprocedure),
    true,
    'admin_research_runs is security definer'
);

select is(
    (select prosecdef from pg_proc where oid = 'public.admin_research_run(uuid)'::regprocedure),
    true,
    'admin_research_run is security definer'
);

------------
--- anon: refused
------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
    $$ select * from public.admin_research_runs(10) $$,
    '42501', 'permission denied for function admin_research_runs',
    'anon cannot call admin_research_runs'
);

select throws_ok(
    $$ select * from public.admin_research_run('e1000000-0000-0000-0000-000000000001') $$,
    '42501', 'permission denied for function admin_research_run',
    'anon cannot call admin_research_run'
);

select throws_ok(
    $$ select * from public.research_runs $$,
    '42501', 'permission denied for table research_runs',
    'anon cannot read research_runs'
);

reset role;

------------
--- A signed-in user who is not a super admin: refused by the function
------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "c1000000-0000-0000-0000-000000000002", "role": "authenticated", "aal": "aal1", "email": "pgtap-research-regular@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select throws_ok(
    $$ select * from public.admin_research_runs(10) $$,
    '42501', 'Only super admins can see this.',
    'a regular user cannot list research runs'
);

select throws_ok(
    $$ select * from public.admin_research_run('e1000000-0000-0000-0000-000000000001') $$,
    '42501', 'Only super admins can see this.',
    'a regular user cannot read a research run'
);

select throws_ok(
    $$ select * from public.research_runs $$,
    '42501', 'permission denied for table research_runs',
    'a regular user cannot read research_runs'
);

reset role;

------------
--- An active super admin: gets the rows
------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "c1000000-0000-0000-0000-000000000001", "role": "authenticated", "aal": "aal1", "email": "pgtap-research-super@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"], "role": "super-admin"}}';

select ok(
    (select count(*) from public.admin_research_runs(500)) >= 2,
    'a super admin lists research runs'
);

select is(
    (select practice_name || ' ' || practice_slug || ' ' || mode || ' ' || status
       from public.admin_research_runs(500)
      where id = 'e1000000-0000-0000-0000-000000000001'),
    'pgTAP Research Dental pgtap-research-dental quick succeeded',
    'a run comes with its practice, mode and status'
);

select is(
    (select status from public.admin_research_runs(500) where id = 'e1000000-0000-0000-0000-000000000002'),
    'stalled',
    'a run left running past 15 minutes reads as stalled'
);

select is(
    (select count(*) from public.admin_research_runs(1)),
    1::bigint,
    'p_limit caps the list'
);

select is(
    (select research_notes || ' ' || (extracted ->> 'summary')
       from public.admin_research_run('e1000000-0000-0000-0000-000000000001')),
    'Notes from the web. Found the phone.',
    'a super admin reads one run in full'
);

select throws_ok(
    $$ select * from public.research_runs $$,
    '42501', 'permission denied for table research_runs',
    'even a super admin reads research_runs only through the functions'
);

reset role;

select * from finish();

rollback;
