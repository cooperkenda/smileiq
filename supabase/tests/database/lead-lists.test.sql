begin;
create extension if not exists pgtap with schema extensions;

select no_plan();

-- Who may do what on lead lists (schemas/40-lead-lists.sql):
--   lists:          a signed-in user reads and writes their own lists only
--   list_practices: a signed-in user reads and writes the rows of their own
--                   lists only
--   anon:           nothing on either table
--   service role:   everything
--
-- Plain pgTAP, as in access-rules.test.sql: the callers are set with
-- `set local role` and `request.jwt.claims`. Everything runs in one
-- transaction and is rolled back.

------------
--- Fixtures (as postgres)
------------

-- Two regular users: the owner of the lists and somebody else.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'pgtap-lists-owner@smileiq.test',
   '{"provider": "email", "providers": ["email"]}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'pgtap-lists-other@smileiq.test',
   '{"provider": "email", "providers": ["email"]}', '{}', now(), now());

insert into public.practices (id, name, slug)
values
  ('d1000000-0000-0000-0000-000000000001', 'pgTAP Lists Dental One', 'pgtap-lists-dental-one'),
  ('d1000000-0000-0000-0000-000000000002', 'pgTAP Lists Dental Two', 'pgtap-lists-dental-two');

------------
--- The schema says what the file says
------------

select policies_are(
    'public', 'lists',
    array['lists_read', 'lists_insert', 'lists_update', 'lists_delete'],
    'lists has its four policies'
);

select policies_are(
    'public', 'list_practices',
    array['list_practices_read', 'list_practices_insert', 'list_practices_update', 'list_practices_delete'],
    'list_practices has its four policies'
);

select policy_roles_are(
    'public', 'lists', 'lists_read', array['authenticated'],
    'lists_read is for authenticated only'
);

select policy_roles_are(
    'public', 'list_practices', 'list_practices_read', array['authenticated'],
    'list_practices_read is for authenticated only'
);

select is(
    (select count(*) from pg_class c
      where c.oid in ('public.lists'::regclass, 'public.list_practices'::regclass) and c.relrowsecurity),
    2::bigint,
    'lists and list_practices have RLS enabled'
);

select table_privs_are(
    'public', 'lists', 'anon', array[]::text[],
    'anon holds no privilege on lists'
);

select table_privs_are(
    'public', 'list_practices', 'anon', array[]::text[],
    'anon holds no privilege on list_practices'
);

select table_privs_are(
    'public', 'lists', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
    'authenticated holds select, insert, update and delete on lists, no more'
);

select table_privs_are(
    'public', 'list_practices', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
    'authenticated holds select, insert, update and delete on list_practices, no more'
);

select has_trigger('public', 'lists', 'lists_set_timestamps', 'lists keeps its timestamps by trigger');

select has_index('public', 'lists', 'lists_user_id_lower_name_key', 'lists has its unique name index');

select has_index('public', 'lists', 'lists_user_id_idx', 'lists has an index on user_id');

select has_index('public', 'list_practices', 'list_practices_practice_id_idx', 'list_practices has an index on practice_id');

select col_is_pk('public', 'list_practices', array['list_id', 'practice_id'], 'list_practices is keyed by list and practice');

------------
--- The owner: reads and writes their own lists and list rows
------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "c1000000-0000-0000-0000-000000000001", "role": "authenticated", "aal": "aal1", "email": "pgtap-lists-owner@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select lives_ok(
    $$ insert into public.lists (id, name, description) values ('e1000000-0000-0000-0000-000000000001', 'Calgary prospects', 'First calls') $$,
    'the owner can create a list'
);

select is(
    (select user_id from public.lists where id = 'e1000000-0000-0000-0000-000000000001'),
    'c1000000-0000-0000-0000-000000000001'::uuid,
    'the list takes its owner from the token'
);

select lives_ok(
    $$ insert into public.list_practices (list_id, practice_id, note) values ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'Call first') $$,
    'the owner can add a practice to their list'
);

select results_eq(
    $$ select practice_id, note from public.list_practices where list_id = 'e1000000-0000-0000-0000-000000000001' $$,
    $$ values ('d1000000-0000-0000-0000-000000000001'::uuid, 'Call first') $$,
    'the owner can read the rows of their list'
);

select lives_ok(
    $$ update public.lists set name = 'Calgary leads' where id = 'e1000000-0000-0000-0000-000000000001' $$,
    'the owner can rename their list'
);

select is(
    (select name from public.lists where id = 'e1000000-0000-0000-0000-000000000001'),
    'Calgary leads',
    'the new name is saved'
);

select lives_ok(
    $$ update public.list_practices set note = 'Called' where list_id = 'e1000000-0000-0000-0000-000000000001' $$,
    'the owner can change a row of their list'
);

select throws_ok(
    $$ insert into public.list_practices (list_id, practice_id) values ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001') $$,
    '23505', null::text,
    'a practice is in a list once'
);

select throws_ok(
    $$ insert into public.lists (name) values ('CALGARY LEADS') $$,
    '23505', null::text,
    'a user cannot hold two lists with the same name, whatever the case'
);

select throws_ok(
    $$ insert into public.lists (name) values ('   ') $$,
    '23514', null::text,
    'a blank name is refused'
);

select throws_ok(
    $$ insert into public.lists (name) values (repeat('x', 81)) $$,
    '23514', null::text,
    'a name over 80 characters is refused'
);

select throws_ok(
    $$ insert into public.lists (name, description) values ('Long description', repeat('d', 501)) $$,
    '23514', null::text,
    'a description over 500 characters is refused'
);

select throws_ok(
    $$ update public.list_practices set note = repeat('n', 501) where list_id = 'e1000000-0000-0000-0000-000000000001' $$,
    '23514', null::text,
    'a note over 500 characters is refused'
);

select throws_ok(
    $$ insert into public.lists (name, user_id) values ('For somebody else', 'c1000000-0000-0000-0000-000000000002') $$,
    '42501', 'new row violates row-level security policy for table "lists"',
    'a user cannot create a list for another user'
);

select throws_ok(
    $$ update public.lists set user_id = 'c1000000-0000-0000-0000-000000000002' where id = 'e1000000-0000-0000-0000-000000000001' $$,
    '42501', 'new row violates row-level security policy for table "lists"',
    'a user cannot hand their list to another user'
);

select throws_ok(
    $$ truncate public.lists cascade $$,
    '42501', 'permission denied for table lists',
    'a signed-in user cannot truncate lists'
);

------------
--- A different user: sees and changes nothing of the owner's
------------

set local request.jwt.claims to '{"sub": "c1000000-0000-0000-0000-000000000002", "role": "authenticated", "aal": "aal1", "email": "pgtap-lists-other@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select is_empty(
    $$ select * from public.lists where id = 'e1000000-0000-0000-0000-000000000001' $$,
    'another user cannot read the owner''s list'
);

select is_empty(
    $$ select * from public.list_practices where list_id = 'e1000000-0000-0000-0000-000000000001' $$,
    'another user cannot read the rows of the owner''s list'
);

select is_empty(
    $$ update public.lists set name = 'Taken' where id = 'e1000000-0000-0000-0000-000000000001' returning id $$,
    'another user cannot rename the owner''s list'
);

select is_empty(
    $$ delete from public.lists where id = 'e1000000-0000-0000-0000-000000000001' returning id $$,
    'another user cannot delete the owner''s list'
);

select throws_ok(
    $$ insert into public.list_practices (list_id, practice_id) values ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002') $$,
    '42501', 'new row violates row-level security policy for table "list_practices"',
    'another user cannot add a practice to the owner''s list'
);

select is_empty(
    $$ update public.list_practices set note = 'Taken' where list_id = 'e1000000-0000-0000-0000-000000000001' returning list_id $$,
    'another user cannot change a row of the owner''s list'
);

select is_empty(
    $$ delete from public.list_practices where list_id = 'e1000000-0000-0000-0000-000000000001' returning list_id $$,
    'another user cannot remove a practice from the owner''s list'
);

select lives_ok(
    $$ insert into public.lists (id, name) values ('e1000000-0000-0000-0000-000000000002', 'Calgary leads') $$,
    'another user can hold a list with the same name as the owner''s'
);

select lives_ok(
    $$ insert into public.list_practices (list_id, practice_id) values ('e1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000002') $$,
    'and can add a practice to their own list'
);

select throws_ok(
    $$ update public.list_practices set list_id = 'e1000000-0000-0000-0000-000000000001' where list_id = 'e1000000-0000-0000-0000-000000000002' $$,
    '42501', 'new row violates row-level security policy for table "list_practices"',
    'a row cannot be moved into another user''s list'
);

------------
--- anon: nothing on either table
------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
    $$ select * from public.lists $$,
    '42501', 'permission denied for table lists',
    'anon cannot read lists'
);

select throws_ok(
    $$ insert into public.lists (name, user_id) values ('Anon list', 'c1000000-0000-0000-0000-000000000001') $$,
    '42501', 'permission denied for table lists',
    'anon cannot create a list'
);

select throws_ok(
    $$ update public.lists set name = 'Changed' $$,
    '42501', 'permission denied for table lists',
    'anon cannot update lists'
);

select throws_ok(
    $$ delete from public.lists $$,
    '42501', 'permission denied for table lists',
    'anon cannot delete lists'
);

select throws_ok(
    $$ select * from public.list_practices $$,
    '42501', 'permission denied for table list_practices',
    'anon cannot read list_practices'
);

select throws_ok(
    $$ insert into public.list_practices (list_id, practice_id) values ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002') $$,
    '42501', 'permission denied for table list_practices',
    'anon cannot add a practice to a list'
);

select throws_ok(
    $$ update public.list_practices set note = 'Changed' $$,
    '42501', 'permission denied for table list_practices',
    'anon cannot update list_practices'
);

select throws_ok(
    $$ delete from public.list_practices $$,
    '42501', 'permission denied for table list_practices',
    'anon cannot delete from list_practices'
);

------------
--- The owner again: everything the other callers tried left the list
--- as it was, and the owner can remove a practice and delete the list
------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "c1000000-0000-0000-0000-000000000001", "role": "authenticated", "aal": "aal1", "email": "pgtap-lists-owner@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select results_eq(
    $$ select l.name, lp.practice_id, lp.note
         from public.lists l join public.list_practices lp on lp.list_id = l.id $$,
    $$ values ('Calgary leads', 'd1000000-0000-0000-0000-000000000001'::uuid, 'Called') $$,
    'the owner sees only their own list, unchanged'
);

select isnt_empty(
    $$ delete from public.list_practices where list_id = 'e1000000-0000-0000-0000-000000000001' and practice_id = 'd1000000-0000-0000-0000-000000000001' returning list_id $$,
    'the owner can remove a practice from their list'
);

select lives_ok(
    $$ insert into public.list_practices (list_id, practice_id) values ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002') $$,
    'the owner can add another practice'
);

select isnt_empty(
    $$ delete from public.lists where id = 'e1000000-0000-0000-0000-000000000001' returning id $$,
    'the owner can delete their list'
);

------------
--- The service role and the cascades (as the service role, then postgres)
------------

set local role service_role;
set local request.jwt.claims to '{"role": "service_role"}';

select is_empty(
    $$ select * from public.list_practices where list_id = 'e1000000-0000-0000-0000-000000000001' $$,
    'deleting a list removes its rows'
);

select is(
    (select count(*) from public.lists where id = 'e1000000-0000-0000-0000-000000000002'),
    1::bigint,
    'the service role can read every list'
);

select lives_ok(
    $$ insert into public.lists (id, user_id, name) values ('e1000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'Service list') $$,
    'the service role can create a list for a user'
);

set local role postgres;

delete from public.practices where id = 'd1000000-0000-0000-0000-000000000002';

select is_empty(
    $$ select * from public.list_practices where practice_id = 'd1000000-0000-0000-0000-000000000002' $$,
    'deleting a practice removes it from every list'
);

delete from auth.users where id = 'c1000000-0000-0000-0000-000000000001';

select is_empty(
    $$ select * from public.lists where user_id = 'c1000000-0000-0000-0000-000000000001' $$,
    'deleting a user removes their lists'
);

------------
--- The timestamp trigger (as postgres)
------------

update public.lists
   set created_at = '2020-01-01', updated_at = '2020-01-01', description = 'Touched'
 where id = 'e1000000-0000-0000-0000-000000000002';

select ok(
    (select updated_at = now() and created_at <> '2020-01-01' from public.lists where id = 'e1000000-0000-0000-0000-000000000002'),
    'an update sets updated_at and leaves created_at alone'
);

-- Finish the tests and clean up
select * from finish();

rollback;
