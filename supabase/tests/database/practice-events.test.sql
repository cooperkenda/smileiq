begin;
create extension if not exists pgtap with schema extensions;

select no_plan();

-- practice_events (schemas/32-practice-events.sql): anyone reads, nobody
-- but the service role writes, and the trigger on practices writes the
-- right event for an insert, an ownership change, a status change and a
-- new crawl. Everything runs in one transaction and is rolled back.

------------
--- The schema says what the file says
------------

select policies_are(
    'public', 'practice_events', array['practice_events_read'],
    'practice_events has one policy, practice_events_read'
);

select has_trigger('public', 'practices', 'practices_record_events', 'practices records its events by trigger');

select is(
    (select prosecdef from pg_proc where oid = 'kit.record_practice_event()'::regprocedure),
    true,
    'the trigger function is security definer'
);

select is(
    (select proconfig from pg_proc where oid = 'kit.record_practice_event()'::regprocedure),
    array['search_path=""'],
    'the trigger function has a fixed, empty search_path'
);

------------
--- Fixtures (as postgres)
------------

insert into public.dsos (id, name, slug)
values
  ('e0000000-0000-0000-0000-000000000001', 'pgTAP Group', 'pgtap-group'),
  ('e0000000-0000-0000-0000-000000000002', 'pgTAP Other Group', 'pgtap-other-group');

insert into public.practices (id, name, slug, ownership_type)
values ('d0000000-0000-0000-0000-000000000101', 'pgTAP Events Dental', 'pgtap-events-dental', 'independent');

------------
--- The insert
------------

select results_eq(
    $$ select event_type::text, new_ownership_type::text, new_dso_id, new_status::text, occurred_at = p.created_at
         from public.practice_events e
         join public.practices p on p.id = e.practice_id
        where e.practice_id = 'd0000000-0000-0000-0000-000000000101' $$,
    $$ values ('added', 'independent', null::uuid, 'active', true) $$,
    'an insert writes one added event, dated by created_at, with the ownership it arrived with'
);

-- The backfill runs the same insert: a second one does nothing.
insert into public.practice_events (practice_id, event_type, occurred_at)
select id, 'added', created_at from public.practices
 where id = 'd0000000-0000-0000-0000-000000000101'
on conflict (practice_id) where event_type = 'added' do nothing;

select is(
    (select count(*) from public.practice_events
      where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'added'),
    1::bigint,
    'a practice is added once, however often the backfill runs'
);

-- An upsert that updates (as the seeds do on a re-run) adds no event.
insert into public.practices (name, slug)
values ('pgTAP Events Dental', 'pgtap-events-dental')
on conflict (slug) do update set phone = '555-0199';

select is(
    (select count(*) from public.practice_events where practice_id = 'd0000000-0000-0000-0000-000000000101'),
    1::bigint,
    'an upsert that updates other columns writes no event'
);

------------
--- anon and authenticated: read, never write
------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select is(
    (select count(*) from public.practice_events where practice_id = 'd0000000-0000-0000-0000-000000000101'),
    1::bigint,
    'anon can read practice_events'
);

select throws_ok(
    $$ insert into public.practice_events (practice_id, event_type) values ('d0000000-0000-0000-0000-000000000101', 'researched') $$,
    '42501', 'permission denied for table practice_events',
    'anon cannot insert an event'
);

select throws_ok(
    $$ update public.practice_events set details = '{}' $$,
    '42501', 'permission denied for table practice_events',
    'anon cannot update an event'
);

select throws_ok(
    $$ delete from public.practice_events $$,
    '42501', 'permission denied for table practice_events',
    'anon cannot delete an event'
);

select throws_ok(
    $$ select kit.record_practice_event() $$,
    '42501', 'permission denied for schema kit',
    'anon cannot reach the trigger function'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-0000-0000-000000000002", "role": "authenticated"}';

select is(
    (select count(*) from public.practice_events where practice_id = 'd0000000-0000-0000-0000-000000000101'),
    1::bigint,
    'a signed-in user can read practice_events'
);

select throws_ok(
    $$ insert into public.practice_events (practice_id, event_type) values ('d0000000-0000-0000-0000-000000000101', 'researched') $$,
    '42501', 'permission denied for table practice_events',
    'a signed-in user cannot insert an event'
);

select throws_ok(
    $$ update public.practice_events set details = '{}' $$,
    '42501', 'permission denied for table practice_events',
    'a signed-in user cannot update an event'
);

select throws_ok(
    $$ delete from public.practice_events $$,
    '42501', 'permission denied for table practice_events',
    'a signed-in user cannot delete an event'
);

------------
--- The service role changes the practice: the trigger writes the events
------------

set local role service_role;
set local request.jwt.claims to '{"role": "service_role"}';

update public.practices
   set ownership_type = 'dso', dso_id = 'e0000000-0000-0000-0000-000000000001'
 where id = 'd0000000-0000-0000-0000-000000000101';

select results_eq(
    $$ select old_ownership_type::text, new_ownership_type::text, old_dso_id, new_dso_id
         from public.practice_events
        where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'ownership_changed' $$,
    $$ values ('independent', 'dso', null::uuid, 'e0000000-0000-0000-0000-000000000001'::uuid) $$,
    'independent to DSO writes one ownership_changed event with before and after'
);

update public.practices
   set dso_id = 'e0000000-0000-0000-0000-000000000002'
 where id = 'd0000000-0000-0000-0000-000000000101';

select results_eq(
    $$ select old_dso_id, new_dso_id
         from public.practice_events
        where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'ownership_changed'
          and old_dso_id is not null $$,
    $$ values ('e0000000-0000-0000-0000-000000000001'::uuid, 'e0000000-0000-0000-0000-000000000002'::uuid) $$,
    'a change of DSO alone is an ownership change'
);

update public.practices
   set status = 'closed'
 where id = 'd0000000-0000-0000-0000-000000000101';

select results_eq(
    $$ select old_status::text, new_status::text
         from public.practice_events
        where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'status_changed' $$,
    $$ values ('active', 'closed') $$,
    'closing a practice writes one status_changed event'
);

update public.practices
   set name = 'pgTAP Events Dental Renamed', status = 'closed'
 where id = 'd0000000-0000-0000-0000-000000000101';

select is(
    (select count(*) from public.practice_events
      where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'status_changed'),
    1::bigint,
    'an update that leaves the status as it was writes no status event'
);

update public.practices
   set last_crawled_at = now()
 where id = 'd0000000-0000-0000-0000-000000000101';

update public.practices
   set last_crawled_at = now() + interval '1 minute'
 where id = 'd0000000-0000-0000-0000-000000000101';

select is(
    (select count(*) from public.practice_events
      where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'researched'),
    1::bigint,
    'two crawls on one day write one researched event'
);

update public.practices
   set last_crawled_at = null
 where id = 'd0000000-0000-0000-0000-000000000101';

select is(
    (select count(*) from public.practice_events
      where practice_id = 'd0000000-0000-0000-0000-000000000101' and event_type = 'researched'),
    1::bigint,
    'clearing last_crawled_at is not research'
);

-- A writer can tag its changes with their source.
set local smileiq.event_source to 'pgtap_loader';

insert into public.practices (id, name, slug)
values ('d0000000-0000-0000-0000-000000000102', 'pgTAP Tagged Dental', 'pgtap-tagged-dental');

select is(
    (select details ->> 'source' from public.practice_events
      where practice_id = 'd0000000-0000-0000-0000-000000000102' and event_type = 'added'),
    'pgtap_loader',
    'smileiq.event_source is kept as the event''s source'
);

select lives_ok(
    $$ delete from public.practice_events where practice_id = 'd0000000-0000-0000-0000-000000000102' $$,
    'the service role can delete an event'
);

------------
--- Deleting a practice deletes its events (as postgres)
------------

set local role postgres;

delete from public.practices where id = 'd0000000-0000-0000-0000-000000000101';

select is(
    (select count(*) from public.practice_events where practice_id = 'd0000000-0000-0000-0000-000000000101'),
    0::bigint,
    'a deleted practice takes its events with it'
);

-- Finish the tests and clean up
select * from finish();

rollback;
