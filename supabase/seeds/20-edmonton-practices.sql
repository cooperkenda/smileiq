-- ============================================================================
-- Seed: Edmonton, AB dental practices (50 rows) — names and websites only
-- Source: Google Maps / Google Business Profile listings
-- Idempotent: re-running upserts on practices.slug.
-- Loaded by `supabase db reset` ([db.seed] sql_paths in config.toml), after
-- 10-passion-dental-group.sql: two of its rows are Passion clinics, so the two
-- loaders together make 118 practices.
--
-- On conflict this refreshes the website and last_verified_at only. name,
-- ownership_type and dso_id are left alone so the existing DSO-affiliated rows
-- (the-dentists-at-northgate, belle-rive-dental-clinic) keep their curated data.
-- ============================================================================

insert into public.practices (name, slug, website, city, state, country, last_verified_at)
select v.name, v.slug, v.website, 'Edmonton', 'AB', 'CA', now()
from (values
  ('Tamarack Dental', 'tamarack-dental', 'https://www.tamarackdental.ca/'),
  ('Aster Dental Centre', 'aster-dental-centre', 'https://asterdentalcentre.com/'),
  ('LAUREL DENTAL', 'laurel-dental', 'https://laureldental.ca/'),
  ('Smile Solutions Dental', 'smile-solutions-dental', 'https://smilesolutionsdental.ca/'),
  ('South East Family Dental', 'south-east-family-dental', 'https://sefdental.ca/'),
  ('Apollonia Dental Clinic', 'apollonia-dental-clinic', 'http://www.apolloniadentalclinic.com/'),
  ('Meadowleaf Dental', 'meadowleaf-dental', 'https://meadowleafdental.ca/'),
  ('Level Orthodontics South - Tamarack', 'level-orthodontics-south-tamarack', 'http://www.levelorthodontics.ca/'),
  ('Royal Dental', 'royal-dental', 'https://royal-dental.ca/'),
  ('Southside Dental - The Meadows', 'southside-dental-the-meadows', 'https://www.southsidedentalcare.ca/'),
  ('Mill Woods Smiles Dental Group - South Edmonton Dentist', 'mill-woods-smiles-dental-group-south-edmonton-dentist', 'https://smilesdentalgroup.com/dental-clinics/mill-woods-dentist/'),
  ('The Meadows Dental Clinic', 'the-meadows-dental-clinic', 'http://www.meadowsdental.com/'),
  ('Aster Clinic', 'aster-clinic', 'https://www.astercp.ca/'),
  ('Maple Dental Clinic Silverberry', 'maple-dental-clinic-silverberry', 'https://mapledentalclinic.ca/'),
  ('Mill Woods Town Centre Dental Clinic', 'mill-woods-town-centre-dental-clinic', 'https://www.millwoodsdental.com/site/home'),
  ('Charlesworth Family Dental Clinic', 'charlesworth-family-dental-clinic', 'https://charlesworthdentalclinic.com/'),
  ('My Family Dental Clinic', 'my-family-dental-clinic', 'https://www.myfamilydentalclinic.ca/'),
  ('Alces Dental', 'alces-dental', 'https://alcesdental.com/'),
  ('Burnewood Dental', 'burnewood-dental', 'https://www.burnewooddentalclinic.com/'),
  ('Panorama Dental Implant Center', 'panorama-dental-implant-center', 'https://edmontonvb.smiledentalimplantsexperts.com/'),
  ('Dr. Michelle Lee', 'dr-michelle-lee', 'http://www.apolloniadentalclinic.com/'),
  ('Northside Dental', 'northside-dental', 'http://www.northside-dental.com/'),
  ('The Dentists at Northgate', 'the-dentists-at-northgate', 'https://www.dentistsatnorthgate.ca/'),
  ('Clearwater Dental Clinic', 'clearwater-dental-clinic', 'https://clearwaterdentist.ca/'),
  ('Kensington Dental Clinic - Edmonton', 'kensington-dental-clinic-edmonton', 'https://kensingtondentalclinic.ca/'),
  ('Castledowns Dental Centre', 'castledowns-dental-centre', 'http://castledownsdentalcentre.com/'),
  ('Griesbach Dental', 'griesbach-dental', 'https://www.griesbachdentist.ca/'),
  ('My Smile Family Dental', 'my-smile-family-dental', 'https://www.mysmilefamilydental.com/'),
  ('White Oaks Dental Centre', 'white-oaks-dental-centre', 'http://www.whiteoaksdentalcentre.com/'),
  ('Norwood Dental Alberta Avenue', 'norwood-dental-alberta-avenue', 'https://norwood-dental.ca/'),
  ('Sherbrooke Family Dental', 'sherbrooke-family-dental', 'https://www.sherbrookedental.com/'),
  ('Skyview Dental', 'skyview-dental', 'http://www.skyviewdentaledm.com/'),
  ('Oxford Dental', 'oxford-dental', 'https://oxforddental.ca/oxford/'),
  ('Family Dental Health - Northwest', 'family-dental-health-northwest', 'https://www.fdhnorthwest.ca/'),
  ('My Dental', 'my-dental', 'http://www.mydentalgroup.ca/'),
  ('Palisades Dental Clinic', 'palisades-dental-clinic', 'http://www.palisadesdental.ca/'),
  ('Griesbach Family Dental', 'griesbach-family-dental', 'http://www.griesbachfamilydental.com/'),
  ('Skyline Dental Clinic', 'skyline-dental-clinic', 'https://skylinedentalclinic.ca/'),
  ('Clean Smiles Dental Clinic', 'clean-smiles-dental-clinic', 'https://cleansmiles.ca/'),
  ('North Central Dental', 'north-central-dental', 'https://www.northcentraldental.ca/'),
  ('Belle Rive Dental Clinic Edmonton', 'belle-rive-dental-clinic', 'https://www.bellerivedental.ca/'),
  ('Maple Dental Clinic North', 'maple-dental-clinic-north', 'https://www.mapledentalclinic.ca/'),
  ('Hudson Dental', 'hudson-dental', 'https://hudson-dental.ca/'),
  ('Albany Dental Edmonton', 'albany-dental-edmonton', 'https://www.albanydental.ca/'),
  ('Swish Dental', 'swish-dental', 'http://swishdental.ca/'),
  ('Diamondview Dental', 'diamondview-dental', 'https://www.diamondviewdental.ca/'),
  ('Bridge Family Dental', 'bridge-family-dental', 'http://bridgefamilydental.ca/'),
  ('Lakeside Dental', 'lakeside-dental', 'http://www.lakesidedentaledmonton.com/'),
  ('Castledowns Dental', 'castledowns-dental', 'https://castledownsdental.ca/'),
  ('Northgate Dental Centre Ltd - Dr Mah', 'northgate-dental-centre-ltd-dr-mah', null)
) as v(name, slug, website)
on conflict (slug) do update set
  website          = coalesce(excluded.website, practices.website),
  last_verified_at = excluded.last_verified_at;
