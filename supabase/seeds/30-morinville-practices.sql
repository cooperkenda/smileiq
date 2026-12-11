-- ============================================================================
-- Seed: Morinville, AB dental practices (4 rows) + Dentalcorp (1 DSO)
-- Sources, checked 2026-12-10:
--   Name, address, postal code, phone and website: each clinic's own website.
--   Operating status: Town of Morinville business licence directory
--     (October 2026), which lists these four plus one denturist.
--   Coordinates and overture_id: Overture Maps Places, release 2026-11-18.0.
-- Idempotent: re-running upserts on natural keys (dsos.slug, practices.slug).
-- Loaded by `supabase db reset` ([db.seed] sql_paths in config.toml).
--
-- Two of the four trade under new names; open data still has the old ones:
--   Wheatfield Dental was "Dr. Darren Romanowski & Associates". Its site says
--     "We have rebranded to Wheatfield Dental. Our location and trusted staff
--     are the same", and its careers page says "As part of the Dentalcorp
--     network", which is why it is the one row marked as DSO-owned.
--   Lafleur Family Dentistry was "Dr. Horricks Family Dentistry" (stated on
--     its site; same phone, and Dr. Horricks is still on the team page).
--
-- Where sources disagree, the clinic's own website wins:
--   Westmor Dental: the site and the town directory say unit #19; Overture and
--     the Alberta Dental Association listing say #9.
--   Lafleur Family Dentistry: the site says 9701; the town directory says
--     9701A.
--
-- The other three state no ownership, so they stay 'unknown'. On conflict the
-- DSO row is left alone (it may have been curated since) and the practice
-- rows are refreshed, except ownership_type and dso_id, which only fill in
-- when the existing row is still 'unknown'.
-- ============================================================================

insert into public.dsos (name, slug, website, headquarters_city,
                         headquarters_state, last_verified_at)
values ('Dentalcorp', 'dentalcorp', 'https://www.dentalcorp.ca', 'Toronto',
        'ON', now())
on conflict (slug) do nothing;

insert into public.practices (
  name, slug, address_line1, city, state, postal_code, country,
  phone, website, latitude, longitude,
  ownership_type, dso_id, status, external_ids, last_verified_at
)
select
  v.name, v.slug, v.address_line1, 'Morinville', 'AB', v.postal_code, 'CA',
  v.phone, v.website, v.latitude, v.longitude,
  v.ownership_type::public.ownership_type,
  (select id from public.dsos where slug = v.dso_slug),
  'active',
  jsonb_build_object('overture_id', v.overture_id),
  now()
from (values
  ('Westmor Dental', 'westmor-dental', '#19, 8807 100 Street', 'T8R 1V5', '(780) 809-1212', 'https://westmordental.ca', 53.785759, -113.646507, 'unknown', null, 'c6284d79-bcf6-4f72-bbf3-dd36b612ae79'),
  ('Wheatfield Dental', 'wheatfield-dental', '10407 100 Avenue', 'T8R 1S1', '(780) 939-1288', 'https://www.wheatfielddental.ca', 53.801598, -113.653488, 'dso', 'dentalcorp', 'e3d50c31-cf87-4e73-83f4-da76d61c8f6f'),
  ('Morinville Dental Clinic', 'morinville-dental-clinic', '9918 100 Street, Suite 102', 'T8R 1K8', '(780) 939-2500', 'https://morinvilledental.ca', 53.801090, -113.645363, 'unknown', null, '20e65649-b371-4c2c-9fbe-c686821d30f4'),
  ('Lafleur Family Dentistry', 'lafleur-family-dentistry', '9701 100 Street', 'T8R 1R9', '(780) 939-5224', 'https://www.lafleurdental.ca', 53.798309, -113.644608, 'unknown', null, '807cbdcc-7366-47c3-99a1-a623caebb1f1')
) as v(name, slug, address_line1, postal_code, phone, website,
       latitude, longitude, ownership_type, dso_slug, overture_id)
on conflict (slug) do update set
  name = excluded.name,
  address_line1 = excluded.address_line1,
  city = excluded.city,
  state = excluded.state,
  postal_code = excluded.postal_code,
  country = excluded.country,
  phone = excluded.phone,
  website = excluded.website,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  ownership_type = case
    when practices.ownership_type = 'unknown' then excluded.ownership_type
    else practices.ownership_type
  end,
  dso_id = case
    when practices.ownership_type = 'unknown' then excluded.dso_id
    else practices.dso_id
  end,
  status = excluded.status,
  external_ids = practices.external_ids || excluded.external_ids,
  last_verified_at = excluded.last_verified_at;
