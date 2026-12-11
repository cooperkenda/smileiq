-- ============================================================================
-- Seed: map locations for 31 Edmonton practices that had none
-- Source: Overture Maps Places, release 2026-11-18.0 (CDLA-Permissive-2.0),
--   the same clinic file the market map uses
--   (web/public/market/edmonton/clinics.json). Matched 2026-12-10.
-- Match rule: the practice's website domain belongs to exactly one mapped
--   clinic, or, failing that, its name matches exactly one clinic's name.
--   Two website matches were dropped by hand because they hit another branch
--   of the same chain: Level Orthodontics South - Tamarack (matched the north
--   location) and Norwood Dental Alberta Avenue (matched Inglewood).
--   Dr. Michelle Lee shares Apollonia Dental Clinic's website and address.
-- Fills only empty fields: rows that already have a location are untouched,
-- and address_line1 is set only where it is null. Idempotent.
-- ============================================================================

update public.practices p set
  latitude = v.latitude,
  longitude = v.longitude,
  address_line1 = coalesce(p.address_line1, v.address_line1),
  external_ids = p.external_ids || jsonb_build_object('overture_id', v.overture_id)
from (values
  ('royal-dental', 53.480507, -113.372208, '4422 17 St NW', 'd9d15590-093e-40af-9ea6-cdb6312ade2d'),
  ('aster-dental-centre', 53.449974, -113.367271, '1265 Aster Blvd', '5a8e3b2c-4f7f-462e-b165-870b04700920'),
  ('smile-solutions-dental', 53.476967, -113.364983, '704 Tamarack Way NW', '099100e2-883c-452c-961f-8e7ab1781c91'),
  ('south-east-family-dental', 53.467804, -113.370766, '1752 34 Ave NW', '29f80e65-fc16-4356-97ec-4188e9e7f96b'),
  ('apollonia-dental-clinic', 53.478733, -113.373192, '1936 38 Ave NW', 'c9aa1c76-f154-4d7c-aac0-4793227aac70'),
  ('southside-dental-the-meadows', 53.45435, -113.376335, '2330 23 Ave NW', 'd32dcafd-16d1-4e30-a0f3-0a2b99be8598'),
  ('mill-woods-smiles-dental-group-south-edmonton-dentist', 53.470104, -113.518051, '2318 24 Street NW', '6ae80c62-ac04-44aa-ab88-07e8f4e57b56'),
  ('the-meadows-dental-clinic', 53.474239, -113.391685, '3923 34 St NW', 'e9941d13-bde6-451a-9214-3979d7d2ab52'),
  ('mill-woods-town-centre-dental-clinic', 53.455631, -113.428665, '510, 2331 66 Street Northwest', '7f12b16d-e0fe-44f5-9420-ca445443a05e'),
  ('my-family-dental-clinic', 53.425426, -113.39859, '3731 8 Ave SW', '108bd102-81b8-4ef0-a22f-bd1a20c97da0'),
  ('burnewood-dental', 53.481014, -113.394424, '3434 43 Ave NW', '11b73c0f-6bd9-4753-bd92-3ce3da9d612a'),
  ('dr-michelle-lee', 53.478733, -113.373192, '1936 38 Ave NW', 'c9aa1c76-f154-4d7c-aac0-4793227aac70'),
  ('northside-dental', 53.627884, -113.508102, '10807 Castle Downs Rd NW #202', '21399ece-32d2-45b5-95af-1c6e8ad5c8da'),
  ('clearwater-dental-clinic', 53.615116, -113.489838, '15337 97 St NW', 'd993c763-8c10-4c9e-bd86-7dd33e84668b'),
  ('kensington-dental-clinic-edmonton', 53.593014, -113.538277, '12522a 132 Ave NW', 'df16cc3d-0f73-42ed-900c-0920391e0766'),
  ('castledowns-dental-centre', 53.607716, -113.526436, '11816 145 Ave NW', '0b583fd9-fa2b-412b-8696-05969a9d8e9d'),
  ('griesbach-dental', 53.600483, -113.495354, '9934 137 Ave NW #105', 'a20e30ce-0bda-4ff2-8a73-a4e48fc72b54'),
  ('white-oaks-dental-centre', 53.600533, -113.5327, '117-12222 137 Ave NW', 'ecb364d6-4604-4da1-8af6-04813c4c3d63'),
  ('tamarack-dental', 53.476585, -113.367058, '3761 17 St NW', 'b915a6ef-78d7-4e4a-ac24-7ac688a5dfb0'),
  ('sherbrooke-family-dental', 53.570675, -113.548668, '13172 118 Ave NW', '35fa2eb0-e86c-4e67-9184-c27dcf49228c'),
  ('oxford-dental', 53.616711, -113.53936, '12603 153 Ave NW', '522c207a-9a85-478a-b2bc-4b0eb0bd9696'),
  ('my-dental', 53.598957, -113.493584, '9711 137 Ave NW', 'c7be66f5-0828-418c-85c1-bfd201d3499b'),
  ('griesbach-family-dental', 53.606926, -113.515915, '6893 Ad Astra Blvd NW', 'fddc814e-5f8b-46be-9767-1d8425fe9e4d'),
  ('skyline-dental-clinic', 53.614712, -113.542274, '15142 127 St', 'e658478c-1e02-458b-83f0-88fde0652e10'),
  ('clean-smiles-dental-clinic', 53.602619, -113.493233, '584 Griesbach Pde NW', '11a8f2f7-1357-4583-a5cb-acea345fda6b'),
  ('maple-dental-clinic-north', 53.629192, -113.470245, '16737 84 St NW #102', 'f52384cf-88a4-4606-9d96-e962ecadf54c'),
  ('albany-dental-edmonton', 53.629093, -113.543465, '12728 167 Ave NW', '3cb5cef6-33cb-44c3-97f8-91eb5e4f4fb4'),
  ('swish-dental', 53.630371, -113.539894, '16821 127 St NW', '4e3d779d-3f9f-4926-bf01-a3442ef8e3e0'),
  ('diamondview-dental', 53.599926, -113.542542, '12712 137 Ave NW', '77398420-c6e3-40eb-a28a-05d8db0f512a'),
  ('lakeside-dental', 53.616272, -113.515572, '15395 Castle Downs Rd NW', '6d34e09e-85ba-4393-a9d8-cc9dab7e2de6'),
  ('castledowns-dental', 53.62035, -113.48999, '15961 97 St NW Ste 202', '0d8e3476-cdc3-4d1a-a537-ff4b1119b886')
) as v(slug, latitude, longitude, address_line1, overture_id)
where p.slug = v.slug
  and p.latitude is null
  and p.longitude is null;
