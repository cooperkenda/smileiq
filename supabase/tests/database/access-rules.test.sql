begin;
create extension if not exists pgtap with schema extensions;

select no_plan();

-- Who may do what (schemas/00-privileges.sql to 30-dev-tracker.sql):
--   product tables: anon and authenticated read, only the service role writes
--   research_runs:  service role only
--   Dev Tracker:    admin_dev_* for an active super admin, dev_tracker_* for
--                   the service role, the table itself for the service role
--
-- Plain pgTAP: the callers are set with `set local role` and
-- `request.jwt.claims` (what PostgREST does for a request), with no helper
-- extension. Everything runs in one transaction and is rolled back.

------------
--- Fixtures (as postgres)
------------

-- A super admin, a regular user, and a user whose super-admin role was
-- taken away (their old token still carries it).
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'pgtap-super@smileiq.test',
   '{"provider": "email", "providers": ["email"], "role": "super-admin"}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'pgtap-regular@smileiq.test',
   '{"provider": "email", "providers": ["email"]}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'pgtap-removed@smileiq.test',
   '{"provider": "email", "providers": ["email"]}', '{}', now(), now());

insert into public.practices (id, name, slug)
values ('d0000000-0000-0000-0000-000000000001', 'pgTAP Dental', 'pgtap-dental');

insert into public.research_runs (practice_id, status)
values ('d0000000-0000-0000-0000-000000000001', 'succeeded');

------------
--- The schema says what the files say
------------

select policies_are(
    'public', 'practices', array['practices_read'],
    'practices has one policy, practices_read'
);

select policies_are(
    'public', 'research_runs', array[]::text[],
    'research_runs has RLS on and no policy'
);

select policies_are(
    'public', 'dev_tickets', array[]::text[],
    'dev_tickets has RLS on and no policy'
);

select is(
    (select count(*) from pg_class c
      where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity),
    0::bigint,
    'every table in public has RLS enabled'
);

select is(
    (select reloptions from pg_class where oid = 'public.practice_overview'::regclass),
    array['security_invoker=true'],
    'practice_overview is a security_invoker view'
);

select hasnt_function('public', 'set_updated_at', 'set_updated_at() is gone');

select has_trigger('public', 'practices', 'practices_set_timestamps', 'practices keeps its timestamps by trigger');

select col_default_is('public', 'practices', 'country', 'CA'::text, 'practices.country defaults to CA');

select hasnt_column('public', 'dev_tickets', 'platform', 'dev_tickets has no platform column');

------------
--- anon: reads the product tables, writes nothing
------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select is(
    (select name from public.practices where slug = 'pgtap-dental'),
    'pgTAP Dental',
    'anon can read practices'
);

select is(
    (select name from public.practice_overview where slug = 'pgtap-dental'),
    'pgTAP Dental',
    'anon can read practice_overview'
);

select throws_ok(
    $$ insert into public.practices (name, slug) values ('Nope Dental', 'nope-dental') $$,
    '42501', 'permission denied for table practices',
    'anon cannot insert a practice'
);

select throws_ok(
    $$ update public.practices set name = 'Changed' where slug = 'pgtap-dental' $$,
    '42501', 'permission denied for table practices',
    'anon cannot update a practice'
);

select throws_ok(
    $$ delete from public.practices where slug = 'pgtap-dental' $$,
    '42501', 'permission denied for table practices',
    'anon cannot delete a practice'
);

select throws_ok(
    $$ truncate public.practices cascade $$,
    '42501', 'permission denied for table practices',
    'anon cannot truncate practices'
);

select throws_ok(
    $$ select * from public.research_runs $$,
    '42501', 'permission denied for table research_runs',
    'anon cannot read research_runs'
);

select throws_ok(
    $$ select * from public.dev_tickets $$,
    '42501', 'permission denied for table dev_tickets',
    'anon cannot read dev_tickets'
);

select throws_ok(
    $$ select * from public.admin_dev_tickets() $$,
    '42501', 'permission denied for function admin_dev_tickets',
    'anon cannot call admin_dev_tickets'
);

select throws_ok(
    $$ select public.admin_dev_ticket_create('Area', 'Title', 'Ask') $$,
    '42501', 'permission denied for function admin_dev_ticket_create',
    'anon cannot call admin_dev_ticket_create'
);

select throws_ok(
    $$ select public.dev_tracker_save('{"area": "Area", "title": "Title"}'::jsonb) $$,
    '42501', 'permission denied for function dev_tracker_save',
    'anon cannot call dev_tracker_save'
);

select throws_ok(
    $$ select public.is_super_admin() $$,
    '42501', 'permission denied for function is_super_admin',
    'anon cannot call is_super_admin'
);

------------
--- A signed-in user who is not a super admin: the same as anon, and the
--- tracker functions refuse them
------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-0000-0000-000000000002", "role": "authenticated", "aal": "aal1", "email": "pgtap-regular@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select is(
    (select name from public.practices where slug = 'pgtap-dental'),
    'pgTAP Dental',
    'a signed-in user can read practices'
);

select throws_ok(
    $$ insert into public.practices (name, slug) values ('Nope Dental', 'nope-dental') $$,
    '42501', 'permission denied for table practices',
    'a signed-in user cannot insert a practice'
);

select throws_ok(
    $$ update public.practices set name = 'Changed' where slug = 'pgtap-dental' $$,
    '42501', 'permission denied for table practices',
    'a signed-in user cannot update a practice'
);

select throws_ok(
    $$ delete from public.practices where slug = 'pgtap-dental' $$,
    '42501', 'permission denied for table practices',
    'a signed-in user cannot delete a practice'
);

select throws_ok(
    $$ select * from public.research_runs $$,
    '42501', 'permission denied for table research_runs',
    'a signed-in user cannot read research_runs'
);

select is(
    (select public.is_super_admin()),
    false,
    'a regular user is not a super admin'
);

select throws_ok(
    $$ select * from public.admin_dev_tickets() $$,
    '42501', 'Only super admins can see the Dev Tracker.',
    'a regular user cannot list the Dev Tracker'
);

select throws_ok(
    $$ select public.admin_dev_ticket_create('Area', 'Title', 'Ask') $$,
    '42501', 'Only super admins can see the Dev Tracker.',
    'a regular user cannot create a ticket'
);

select throws_ok(
    $$ select public.admin_dev_ticket_set_status('t1-nope', 'Done') $$,
    '42501', 'Only super admins can see the Dev Tracker.',
    'a regular user cannot set a ticket status'
);

select throws_ok(
    $$ select public.admin_dev_ticket_follow_up('t1-nope', 'Hello') $$,
    '42501', 'Only super admins can see the Dev Tracker.',
    'a regular user cannot add a follow-up'
);

select throws_ok(
    $$ select public.dev_tracker_save('{"area": "Area", "title": "Title"}'::jsonb) $$,
    '42501', 'permission denied for function dev_tracker_save',
    'a signed-in user cannot call dev_tracker_save'
);

select throws_ok(
    $$ select public.dev_tracker_reply('t1-nope', 'Hello') $$,
    '42501', 'permission denied for function dev_tracker_reply',
    'a signed-in user cannot call dev_tracker_reply'
);

select throws_ok(
    $$ select kit.require_super_admin() $$,
    '42501', 'permission denied for schema kit',
    'the kit schema is closed to signed-in users'
);

------------
--- A removed super admin: the token still carries the role, the auth
--- user no longer does
------------

set local request.jwt.claims to '{"sub": "c0000000-0000-0000-0000-000000000003", "role": "authenticated", "aal": "aal1", "email": "pgtap-removed@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"], "role": "super-admin"}}';

select is(
    (select public.is_super_admin()),
    true,
    'the stale token still says super admin'
);

select is(
    (select public.is_active_super_admin()),
    false,
    'but the user is not an active super admin'
);

select throws_ok(
    $$ select * from public.admin_dev_tickets() $$,
    '42501', 'Only super admins can see the Dev Tracker.',
    'a removed super admin cannot list the Dev Tracker'
);

------------
--- A new super admin whose token does not carry the role yet
------------

set local request.jwt.claims to '{"sub": "c0000000-0000-0000-0000-000000000001", "role": "authenticated", "aal": "aal1", "email": "pgtap-super@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select is(
    (select public.is_active_super_admin()),
    false,
    'the role must be in the token too'
);

------------
--- The super admin: the admin_dev_* functions work, the table stays closed
------------

set local request.jwt.claims to '{"sub": "c0000000-0000-0000-0000-000000000001", "role": "authenticated", "aal": "aal1", "email": "pgtap-super@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"], "role": "super-admin"}}';

select is(
    (select public.is_active_super_admin()),
    true,
    'the super admin is an active super admin'
);

select lives_ok(
    $$ select public.admin_dev_ticket_create('Database', '  First ticket  ', 'Please.') $$,
    'the super admin can create a ticket'
);

select results_eq(
    $$ select num, area, title, ask, status, created_by, id ~ '^t[0-9]+-[0-9a-f]{5}$' from public.admin_dev_tickets() where title = 'First ticket' $$,
    $$ values ((select max(num) from public.admin_dev_tickets()), 'Database', 'First ticket', 'Please.', 'Requested', 'Cooper', true) $$,
    'the ticket takes the next number, is trimmed, Requested, by Cooper, with a t<num>-<slug> id'
);

select is(
    (select status from public.admin_dev_ticket_set_status(
        (select id from public.admin_dev_tickets() where title = 'First ticket'), 'Done')),
    'Done',
    'the super admin can set a status'
);

select throws_ok(
    $$ select public.admin_dev_ticket_set_status((select id from public.admin_dev_tickets() where title = 'First ticket'), 'Bogus') $$,
    '23514', null::text,
    'a status outside the five is refused'
);

select results_eq(
    $$ select status, jsonb_array_length(follow_ups), follow_ups -> 0 ->> 'by', follow_ups -> 0 ->> 'text', (follow_ups -> 0 ->> 'answered')::boolean
         from public.admin_dev_ticket_follow_up((select id from public.admin_dev_tickets() where title = 'First ticket'), ' One more thing ') $$,
    $$ values ('Requested', 1, 'Cooper', 'One more thing', false) $$,
    'a follow-up is added unanswered and a Done ticket goes back to Requested'
);

select throws_ok(
    $$ select public.admin_dev_ticket_create('Database', '   ', '') $$,
    '22023', 'A title is 1 to 200 characters.',
    'a ticket needs a title'
);

select throws_ok(
    $$ select public.admin_dev_ticket_create('  ', 'Title', '') $$,
    '22023', 'Pick an area.',
    'a ticket needs an area'
);

select throws_ok(
    $$ select * from public.dev_tickets $$,
    '42501', 'permission denied for table dev_tickets',
    'even the super admin cannot read dev_tickets directly'
);

select throws_ok(
    $$ select public.dev_tracker_save('{"area": "Area", "title": "Title"}'::jsonb) $$,
    '42501', 'permission denied for function dev_tracker_save',
    'even the super admin cannot call dev_tracker_save'
);

select throws_ok(
    $$ select * from public.research_runs $$,
    '42501', 'permission denied for table research_runs',
    'even the super admin cannot read research_runs'
);

------------
--- The service role: writes the product tables, reads research_runs,
--- and is Claude in the Dev Tracker
------------

set local role service_role;
set local request.jwt.claims to '{"role": "service_role"}';

select lives_ok(
    $$ update public.practices set phone = '555-0100' where slug = 'pgtap-dental' $$,
    'the service role can update a practice'
);

select lives_ok(
    $$ insert into public.practices (name, slug) values ('Service Dental', 'pgtap-service-dental') $$,
    'the service role can insert a practice'
);

select lives_ok(
    $$ delete from public.practices where slug = 'pgtap-service-dental' $$,
    'the service role can delete a practice'
);

select is(
    (select count(*) from public.research_runs where practice_id = 'd0000000-0000-0000-0000-000000000001'),
    1::bigint,
    'the service role can read research_runs'
);

select lives_ok(
    $$ insert into public.research_runs (practice_id) values ('d0000000-0000-0000-0000-000000000001') $$,
    'the service role can write research_runs'
);

select lives_ok(
    $$ select public.dev_tracker_save('{"area": "Database", "title": "Second ticket", "slug": "pgtap", "owner": "Claude", "step": 3}'::jsonb) $$,
    'the service role can add a ticket with dev_tracker_save'
);

select results_eq(
    $$ select id, num, area, title, status, created_by, owner, step from public.dev_tickets where title = 'Second ticket' $$,
    $$ select 't' || max(num) || '-pgtap', max(num), 'Database', 'Second ticket', 'In progress', 'Claude', 'Claude', 3 from public.dev_tickets $$,
    'the new ticket takes the next number and the given slug, In progress, by Claude'
);

select results_eq(
    $$ select title, changed, status, owner, step
         from public.dev_tracker_save(jsonb_build_object(
           'id', (select id from public.dev_tickets where title = 'Second ticket'),
           'changed', 'Built.', 'status', 'Needs review', 'step', null)) $$,
    $$ values ('Second ticket', 'Built.', 'Needs review', 'Claude', null::integer) $$,
    'dev_tracker_save with an id changes only the fields given'
);

select throws_ok(
    $$ select public.dev_tracker_save('{"id": "t0-missing", "title": "x"}'::jsonb) $$,
    'P0002', 'No ticket t0-missing',
    'dev_tracker_save refuses an unknown id'
);

select throws_ok(
    $$ select public.dev_tracker_save('{"area": "Database"}'::jsonb) $$,
    '22023', 'A new ticket needs a title and an area.',
    'dev_tracker_save needs a title and an area'
);

select results_eq(
    $$ select jsonb_array_length(follow_ups),
              (follow_ups -> 0 ->> 'answered')::boolean,
              follow_ups -> 1 ->> 'by',
              follow_ups -> 1 ->> 'text',
              (follow_ups -> 1 ->> 'answered')::boolean
         from public.dev_tracker_reply((select id from public.dev_tickets where title = 'First ticket'), ' Done that. ') $$,
    $$ values (2, true, 'Claude', 'Done that.', false) $$,
    'dev_tracker_reply adds Claude''s reply and marks the owner''s follow-up answered'
);

select throws_ok(
    $$ select public.dev_tracker_reply('t0-missing', 'Hello') $$,
    'P0002', 'No ticket t0-missing',
    'dev_tracker_reply refuses an unknown id'
);

select throws_ok(
    $$ select * from public.admin_dev_tickets() $$,
    '42501', 'Only super admins can see the Dev Tracker.',
    'the service role is not the tracker''s owner'
);

------------
--- The timestamp trigger (as postgres)
------------

set local role postgres;

update public.practices
   set created_at = '2020-01-01', updated_at = '2020-01-01', phone = '555-0101'
 where slug = 'pgtap-dental';

select ok(
    (select updated_at = now() and created_at <> '2020-01-01' from public.practices where slug = 'pgtap-dental'),
    'an update sets updated_at and leaves created_at alone'
);

-- Finish the tests and clean up
select * from finish();

rollback;
