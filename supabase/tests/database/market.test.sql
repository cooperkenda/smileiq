begin;
create extension if not exists pgtap with schema extensions;

select no_plan();

-- Who may do what on the market tables (schemas/50-market.sql):
--   census_areas, market_clinics, practice_competition: anon and
--                      authenticated read, only the service role writes
--   population_within: anyone may call it; it reads census_areas as the
--                      caller (security invoker)
--
-- Plain pgTAP, as in access-rules.test.sql: the callers are set with
-- `set local role` and `request.jwt.claims`. Everything runs in one
-- transaction and is rolled back.

------------
--- Fixtures (as postgres)
------------

-- Areas near (0, 0), in the Gulf of Guinea, so no seeded census area is in
-- range: one area in two census years, and a second area 2021 only.
insert into public.census_areas (country, geo_level, geo_id, vintage, region, municipality, population, dwellings, land_km2, centroid, boundary)
values
  ('ZZ', 'pgtap_area', 'pgtap-a', 2021, 'XX', 'pgTAP Town', 100, 40, 1.5,
   'SRID=4326;POINT(0.001 0.001)'::extensions.geography,
   'SRID=4326;MULTIPOLYGON(((0 0,0.002 0,0.002 0.002,0 0.002,0 0)))'::extensions.geography),
  ('ZZ', 'pgtap_area', 'pgtap-a', 2026, 'XX', 'pgTAP Town', 150, 60, 1.5,
   'SRID=4326;POINT(0.001 0.001)'::extensions.geography, null),
  ('ZZ', 'pgtap_area', 'pgtap-b', 2021, 'XX', 'pgTAP Town', 50, 20, 1.0,
   'SRID=4326;POINT(0.003 0.001)'::extensions.geography, null);

-- A practice, the open-data clinic that is it, and its competition rating.
insert into public.practices (id, name, slug)
values ('d2000000-0000-0000-0000-000000000001', 'pgTAP Market Dental', 'pgtap-market-dental');

insert into public.market_clinics (id, source, source_id, source_release, name, country, region, location, practice_id, match_method)
values ('e2000000-0000-0000-0000-000000000001', 'pgtap', 'pgtap-clinic-1', 'pgtap-release', 'pgTAP Market Dental', 'ZZ', 'XX',
        'SRID=4326;POINT(0.001 0.001)'::extensions.geography, 'd2000000-0000-0000-0000-000000000001', 'manual');

insert into public.practice_competition (practice_id, catchment, setting, reach_km, residents_in_reach, clinics_nearby, score, peer_group, level, matched_clinic_id)
values ('d2000000-0000-0000-0000-000000000001', 'standard', 'urban', 3, 150, 1, 72, 'urban', 'high', 'e2000000-0000-0000-0000-000000000001');

------------
--- The schema says what the file says
------------

select has_extension('extensions', 'postgis', 'postgis is installed in the extensions schema');

select has_table('public', 'census_areas', 'census_areas exists');

select ok(
    (select relrowsecurity from pg_class where oid = 'public.census_areas'::regclass),
    'census_areas has RLS enabled'
);

select policies_are(
    'public', 'census_areas', array['census_areas_read'],
    'census_areas has one policy, census_areas_read'
);

select policy_roles_are(
    'public', 'census_areas', 'census_areas_read', array['anon', 'authenticated'],
    'census_areas_read is for anon and authenticated'
);

select table_privs_are('public', 'census_areas', 'anon', array['SELECT'], 'anon may only select census_areas');

select table_privs_are('public', 'census_areas', 'authenticated', array['SELECT'], 'authenticated may only select census_areas');

select has_trigger('public', 'census_areas', 'census_areas_set_timestamps', 'census_areas keeps its timestamps by trigger');

select col_type_is('public', 'census_areas', 'centroid', 'extensions', 'geography(Point,4326)', 'centroid is a geography point');

select col_type_is('public', 'census_areas', 'boundary', 'extensions', 'geography(MultiPolygon,4326)', 'boundary is a geography multipolygon');

select throws_ok(
    $$ insert into public.census_areas (country, geo_level, geo_id, vintage, region, centroid)
       values ('ZZ', 'pgtap_area', 'pgtap-a', 2021, 'XX', 'SRID=4326;POINT(0 0)'::extensions.geography) $$,
    '23505', null::text,
    'an area is unique per country, geo level, id and census year'
);

select throws_ok(
    $$ insert into public.census_areas (country, geo_level, geo_id, vintage, region, centroid)
       values ('Canada', 'pgtap_area', 'pgtap-c', 2021, 'XX', 'SRID=4326;POINT(0 0)'::extensions.geography) $$,
    '23514', null::text,
    'country is an ISO alpha-2 code'
);

select policies_are(
    'public', 'market_clinics', array['market_clinics_read'],
    'market_clinics has one policy, market_clinics_read'
);

select policies_are(
    'public', 'practice_competition', array['practice_competition_read'],
    'practice_competition has one policy, practice_competition_read'
);

select policy_roles_are(
    'public', 'market_clinics', 'market_clinics_read', array['anon', 'authenticated'],
    'market_clinics_read is for anon and authenticated'
);

select policy_roles_are(
    'public', 'practice_competition', 'practice_competition_read', array['anon', 'authenticated'],
    'practice_competition_read is for anon and authenticated'
);

select ok(
    (select bool_and(relrowsecurity) from pg_class
      where oid in ('public.market_clinics'::regclass, 'public.practice_competition'::regclass)),
    'market_clinics and practice_competition have RLS enabled'
);

select table_privs_are('public', 'market_clinics', 'anon', array['SELECT'], 'anon may only select market_clinics');

select table_privs_are('public', 'market_clinics', 'authenticated', array['SELECT'], 'authenticated may only select market_clinics');

select table_privs_are('public', 'practice_competition', 'anon', array['SELECT'], 'anon may only select practice_competition');

select table_privs_are('public', 'practice_competition', 'authenticated', array['SELECT'], 'authenticated may only select practice_competition');

select has_trigger('public', 'market_clinics', 'market_clinics_set_timestamps', 'market_clinics keeps its timestamps by trigger');

select has_trigger('public', 'practice_competition', 'practice_competition_set_timestamps', 'practice_competition keeps its timestamps by trigger');

select col_type_is('public', 'market_clinics', 'location', 'extensions', 'geography(Point,4326)', 'location is a geography point');

select throws_ok(
    $$ insert into public.market_clinics (source, source_id, country, region, location)
       values ('pgtap', 'pgtap-clinic-1', 'ZZ', 'XX', 'SRID=4326;POINT(0 0)'::extensions.geography) $$,
    '23505', null::text,
    'a clinic is unique per source and source id'
);

select throws_ok(
    $$ update public.market_clinics set match_method = 'guess' where source_id = 'pgtap-clinic-1' $$,
    '23514', null::text,
    'match_method is one of overture_id, website, name, manual'
);

select throws_ok(
    $$ update public.practice_competition set score = 101 where practice_id = 'd2000000-0000-0000-0000-000000000001' $$,
    '23514', null::text,
    'score is 0 to 100'
);

select throws_ok(
    $$ update public.practice_competition set level = 'medium' where practice_id = 'd2000000-0000-0000-0000-000000000001' $$,
    '23514', null::text,
    'level is one of the five levels'
);

select throws_ok(
    $$ update public.practice_competition set peer_group = 'suburban' where practice_id = 'd2000000-0000-0000-0000-000000000001' $$,
    '23514', null::text,
    'peer_group is urban, rural or all'
);

select function_privs_are(
    'public', 'population_within', array['double precision', 'double precision', 'double precision'],
    'anon', array['EXECUTE'], 'anon may call population_within'
);

select is(
    (select prosecdef from pg_proc where oid = 'public.population_within(double precision, double precision, double precision)'::regprocedure),
    false,
    'population_within is security invoker'
);

------------
--- anon: reads census_areas, writes nothing
------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select is(
    (select population from public.census_areas where country = 'ZZ' and geo_id = 'pgtap-a' and vintage = 2021),
    100,
    'anon can read census_areas'
);

select throws_ok(
    $$ insert into public.census_areas (country, geo_level, geo_id, vintage, region) values ('ZZ', 'pgtap_area', 'pgtap-x', 2021, 'XX') $$,
    '42501', 'permission denied for table census_areas',
    'anon cannot insert a census area'
);

select throws_ok(
    $$ update public.census_areas set population = 1 where country = 'ZZ' $$,
    '42501', 'permission denied for table census_areas',
    'anon cannot update a census area'
);

select throws_ok(
    $$ delete from public.census_areas where country = 'ZZ' $$,
    '42501', 'permission denied for table census_areas',
    'anon cannot delete a census area'
);

select is(
    public.population_within(0.001, 0.002, 1),
    150::bigint,
    'population_within counts the latest census year only within the radius'
);

select is(
    public.population_within(0.001, 0.003, 0.05),
    50::bigint,
    'population_within leaves out areas whose point is outside the radius'
);

select is(
    public.population_within(-45, -30, 1),
    0::bigint,
    'population_within is 0 where no area is in range'
);

select is(
    (select practice_id from public.market_clinics where source_id = 'pgtap-clinic-1'),
    'd2000000-0000-0000-0000-000000000001'::uuid,
    'anon can read market_clinics'
);

select is(
    (select score from public.practice_competition where practice_id = 'd2000000-0000-0000-0000-000000000001'),
    72::smallint,
    'anon can read practice_competition'
);

select throws_ok(
    $$ insert into public.market_clinics (source, source_id, country, region) values ('pgtap', 'pgtap-x', 'ZZ', 'XX') $$,
    '42501', 'permission denied for table market_clinics',
    'anon cannot insert a market clinic'
);

select throws_ok(
    $$ update public.market_clinics set name = 'Changed' where source = 'pgtap' $$,
    '42501', 'permission denied for table market_clinics',
    'anon cannot update a market clinic'
);

select throws_ok(
    $$ delete from public.market_clinics where source = 'pgtap' $$,
    '42501', 'permission denied for table market_clinics',
    'anon cannot delete a market clinic'
);

select throws_ok(
    $$ insert into public.practice_competition (practice_id) values ('d2000000-0000-0000-0000-000000000001') $$,
    '42501', 'permission denied for table practice_competition',
    'anon cannot insert a competition rating'
);

select throws_ok(
    $$ update public.practice_competition set score = 1 $$,
    '42501', 'permission denied for table practice_competition',
    'anon cannot update a competition rating'
);

select throws_ok(
    $$ delete from public.practice_competition $$,
    '42501', 'permission denied for table practice_competition',
    'anon cannot delete a competition rating'
);

------------
--- A signed-in user: the same as anon
------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "c2000000-0000-0000-0000-000000000001", "role": "authenticated", "aal": "aal1", "email": "pgtap-market@smileiq.test", "app_metadata": {"provider": "email", "providers": ["email"]}}';

select is(
    (select count(*) from public.census_areas where country = 'ZZ'),
    3::bigint,
    'a signed-in user can read census_areas'
);

select throws_ok(
    $$ insert into public.census_areas (country, geo_level, geo_id, vintage, region) values ('ZZ', 'pgtap_area', 'pgtap-x', 2021, 'XX') $$,
    '42501', 'permission denied for table census_areas',
    'a signed-in user cannot insert a census area'
);

select throws_ok(
    $$ update public.census_areas set population = 1 where country = 'ZZ' $$,
    '42501', 'permission denied for table census_areas',
    'a signed-in user cannot update a census area'
);

select is(
    (select count(*) from public.practice_competition where practice_id = 'd2000000-0000-0000-0000-000000000001'),
    1::bigint,
    'a signed-in user can read practice_competition'
);

select throws_ok(
    $$ update public.market_clinics set name = 'Changed' where source = 'pgtap' $$,
    '42501', 'permission denied for table market_clinics',
    'a signed-in user cannot update a market clinic'
);

select throws_ok(
    $$ update public.practice_competition set score = 1 $$,
    '42501', 'permission denied for table practice_competition',
    'a signed-in user cannot update a competition rating'
);

------------
--- The service role: writes census_areas, market_clinics and
--- practice_competition
------------

set local role service_role;
set local request.jwt.claims to '{"role": "service_role"}';

select lives_ok(
    $$ insert into public.census_areas (country, geo_level, geo_id, vintage, region, population, centroid)
       values ('ZZ', 'pgtap_area', 'pgtap-s', 2021, 'XX', 5, 'SRID=4326;POINT(10 10)'::extensions.geography) $$,
    'the service role can insert a census area'
);

select lives_ok(
    $$ update public.census_areas set population = 6 where geo_id = 'pgtap-s' $$,
    'the service role can update a census area'
);

select lives_ok(
    $$ delete from public.census_areas where geo_id = 'pgtap-s' $$,
    'the service role can delete a census area'
);

select lives_ok(
    $$ update public.market_clinics set website = 'https://pgtap.test' where source_id = 'pgtap-clinic-1' $$,
    'the service role can update a market clinic'
);

select lives_ok(
    $$ insert into public.practice_competition (practice_id, score) values ('d2000000-0000-0000-0000-000000000001', 50)
       on conflict (practice_id) do update set score = excluded.score, computed_at = now() $$,
    'the service role can upsert a competition rating'
);

------------
--- Deletes (as postgres): a clinic going leaves the rating, unlinked; a
--- practice going takes its rating with it and unlinks its clinic
------------

set local role postgres;

insert into public.market_clinics (id, source, source_id, name, country, region, location, practice_id, match_method)
values ('e2000000-0000-0000-0000-000000000002', 'pgtap', 'pgtap-clinic-2', 'pgTAP Second', 'ZZ', 'XX',
        'SRID=4326;POINT(0.002 0.002)'::extensions.geography, 'd2000000-0000-0000-0000-000000000001', 'website');

delete from public.market_clinics where source_id = 'pgtap-clinic-1';

select is(
    (select matched_clinic_id from public.practice_competition where practice_id = 'd2000000-0000-0000-0000-000000000001'),
    null::uuid,
    'deleting a clinic clears matched_clinic_id and keeps the rating'
);

delete from public.practices where id = 'd2000000-0000-0000-0000-000000000001';

select is(
    (select count(*) from public.practice_competition where practice_id = 'd2000000-0000-0000-0000-000000000001'),
    0::bigint,
    'deleting a practice deletes its rating'
);

select is(
    (select practice_id from public.market_clinics where source_id = 'pgtap-clinic-2'),
    null::uuid,
    'deleting a practice unlinks its clinic and keeps the clinic'
);

-- Finish the tests and clean up
select * from finish();

rollback;
