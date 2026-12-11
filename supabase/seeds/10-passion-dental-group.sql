-- ============================================================================
-- Seed: Passion Dental Group + member clinics (1 DSO, 70 practices)
-- Source: https://passiondental.ca/patient/find-a-dental-clinic (scraped)
-- Idempotent: re-running upserts on natural keys (dsos.slug, practices.slug).
-- Loaded by `supabase db reset` ([db.seed] sql_paths in config.toml), before
-- 20-edmonton-practices.sql. To apply it to another database by hand:
--   psql "$DATABASE_URL" -f supabase/seeds/10-passion-dental-group.sql
--
-- Coordinates corrected 2026-12-10 (the scraped map points were wrong):
--   Lincoln Dental Care Welland: latitude and longitude were swapped, and
--     the longitude had lost its sign (79.2394, 42.9841). Welland, ON is at
--     42.98 N, 79.24 W, so it is now (42.9841, -79.2394).
--   Mall Road Dental: latitude and longitude were both 43.220489. The
--     longitude is not in the source, so the point is null.
--   Dentist North York: the point (44.3131, -79.5252) is some 60 km north of
--     1800 Sheppard Avenue E. The right one is not in the source, so it is
--     null.
-- ============================================================================

with dso as (
  insert into public.dsos (name, legal_name, slug, website, headquarters_city,
                    headquarters_state, description, estimated_practice_count,
                    last_verified_at)
  values (
    'Passion Dental Group',
    'Passion Dental Group',
    'passion-dental-group',
    'https://passiondental.ca',
    'Calgary',
    'AB',
    'Clinics Developed by Dentists for Dentists. HQ: #210 855 42 Avenue SE, Calgary, AB T2G 1Y8. Tel +1 587-943-3430, Fax +1 587-351-5380, info@passiondental.ca',
    70,
    now()
  )
  on conflict (slug) do update set
    name = excluded.name,
    website = excluded.website,
    headquarters_city = excluded.headquarters_city,
    headquarters_state = excluded.headquarters_state,
    description = excluded.description,
    estimated_practice_count = excluded.estimated_practice_count,
    last_verified_at = excluded.last_verified_at
  returning id
)
insert into public.practices (
  name, slug, address_line1, city, state, postal_code, country,
  phone, email, website, latitude, longitude,
  ownership_type, dso_id, status, external_ids, last_verified_at
)
select
  v.name, v.slug, v.address_line1, v.city, v.state, v.postal_code, 'CA',
  v.phone, v.email, v.website, v.latitude, v.longitude,
  'dso', (select id from dso), 'active',
  jsonb_build_object('passion_dental_id', v.passion_id),
  now()
from (values
  ('Airdrie Family Dentists', 'airdrie-family-dentists', '5121, 403 MacKenzie Way SW', 'Airdrie', 'AB', 'T4B 3V7', '403-980-2622', 'info@airdriefamilydentists.ca', 'https://www.airdriefamilydentists.ca', 51.28955361, -114.02475256, '52'),
  ('Alpen Dental', 'alpen-dental', '#4, 5025 Parkwood Road ', 'Blackfalds', 'AB', 'T0M 0J0', '(403) 885-8422', 'info@alpendental.com', 'https://www.alpendental.com', 52.38092040, -113.78836060, '6'),
  ('Blackfalds Dental Centre', 'blackfalds-dental-centre', '5021 Parkwood Rd Bay #2 ', 'Blackfalds', 'AB', 'T0M 0J0', '(403) 885-5765', 'contact@blackfaldsdentistry.ca', 'https://www.blackfaldsdentistry.ca', 52.38055210, -113.78849130, '19'),
  ('Bragg Creek Dental Centre', 'bragg-creek-dental-1', ' 35 White Avenue', 'Bragg Creek', 'AB', 'T0L 0K0', '403-949-2288', 'bcdental@telus.net', 'https://www.braggcreekdental.ca', 50.94921000, -114.56387000, '78'),
  ('Braeside Dental Centre', 'braeside-dental-centre', '11436 Braeside Drive SW', 'Calgary', 'AB', 'T2W 4X8', '403.251.1055', 'info@braesidedental.com', 'http://www.braesidedental.com', 50.95393533, -114.11615002, '34'),
  ('Centre & 12th Dental', 'centre-and-12th-dental', '#5-1217 Centre St. NW ', 'Calgary', 'AB', 'T2E 2R3', '(403) 230-2288', 'info@centreand12thdental.ca', 'https://centreand12thdental.ca/', 51.06323700, -114.06279830, '21'),
  ('Dr. Brent MacDonald Dentistry', 'dr-brent-macdonald-dentistry', '433 Marlborough Way NE, Suite #570', 'Calgary', 'AB', 'T2A 5H5', '403.273.6959', 'info@drbrentmacdonald.ca', 'https://www.drbrentmacdonald.ca', 51.05522000, -113.97762000, '76'),
  ('Eversmile Dental', 'eversmile-dental', '213 - 2250 162 Ave SW', 'Calgary', 'AB', 'T2Y 4Z9', '(403) 931-3377', 'eversmiledentalcalgary@gmail.com', 'https://www.eversmiledental.ca/', 50.90755290, -114.10998840, '15'),
  ('Glamorgan Dental Clinic', 'glamorgan-dental-clinic', '3919 Richmond Road SW Suite 17', 'Calgary', 'AB', 'T3E 4P2', '(403) 242-4303', 'info@glamorgandental.ca', 'https://www.glamorgandental.ca/', 51.02070930, -114.14301840, '13'),
  ('Health First Dental', 'health-first-dental', '303, 4600 Crowchild Trail NW', 'Calgary', 'AB', 'T3A 2L6', '406-286-9175', 'info@healthfirstdental.com', 'https://www.healthfirstdental.com', 51.09570408, -114.14350253, '27'),
  ('Heritage Park Dental', 'heritage-park-dental', '#207 8408 Elbow Dr SW', 'Calgary', 'AB', 'T2Y 4Z9', '(403) 259-5123', 'hpdental@shaw.ca', 'https://www.heritageparkdental.ca/', 50.97937520, -114.08263220, '16'),
  ('Living Wellness Dental (Northland)', 'living-wellness-dental-northland', '#208 - 3604 52nd Avenue NW', 'Calgary', 'AB', 'T2L 1V9', '403-289-6615', 'northland@lwdental.ca', 'https://livingwellnessdental.com/', 51.10119400, -114.13872500, '59'),
  ('Maxwell Dental (Calgary)', 'maxwell-dental-calgary', '234, 4935 - 40 Avenue NW', 'Calgary', 'AB', 'T3A 2N1', '403-286-2622', 'info@maxwelldental.ca', 'https://www.maxwelldental.ca', 51.08772355, -114.15802232, '29'),
  ('Memorial Square Dental Clinic', 'memorial-square-dental-clinic', '5268 Memorial Drive NE Unit #12 ', 'Calgary', 'AB', 'T2A 2R1', '(403) 273-7666', 'info@memorialdental.ca', 'https://www.memorialdental.ca/', 51.05380420, -113.95644520, '17'),
  ('Say Cheese Orthodontics', 'say-cheese-orthodontics', '433 Malborough Way NE, #550  ', 'Calgary', 'AB', 'T2A 5H5', '403-248-2772 ', 'sayhello@saycheeseortho.ca', 'https://saycheeseortho.ca/', 51.05611600, -113.97898400, '94'),
  ('Sayahh City Kids Dental Care', 'sayahh-city-kids-dental-care-4', '433 Marlborough Way NE, #500', 'Calgary', 'AB', 'T2A 5H5', '403.248.5015', 'goodtimes@sayahhcity.com', 'http://kidssayahh.com', 51.05550000, -113.97848000, '72'),
  ('Sorensen Dental Group', 'sorensen-dental-group', '#358, 5222 130th Ave SE ', 'Calgary', 'AB', 'T2Z 0G4', '(403) 262-9696', 'info@sorensendentalgroup.com', 'http://www.sorensendental.com', 50.93240230, -113.95989320, '2'),
  ('Terra Dental Care', 'terra-dental-care', 'Watermark Tower, #210 530 8 Ave SW', 'Calgary', 'AB', 'T2P 3S8', '(403) 263-4030', 'info@terradentalcare.com', 'https://www.terradentalcare.com', 51.04660330, -114.07404560, '1'),
  ('TS Oral Health', 'ts-oral-health', '18 – 3919 Richmond Road SW ', 'Calgary', 'AB', 'T3E 4P2', '(403) 242-9952', 'Info@tsoralhealth.com', 'https://tsoralhealth.com/', 51.02071700, -114.14301270, '18'),
  ('Camp Sayaah Kids Dental Care ', 'camp-sayaah-kids-dental-care-i-cochrane-2', 'Suite 101, 609 – 1 St W, ', 'Cochrane', 'AB', 'T4C 1A8', '587.493.8188', 'goodtimes@campsayahh.com', 'https://kidssayahh.com/camp-sayahh/', 51.19212000, -114.47409000, '75'),
  ('Belle Rive Dental Clinic', 'belle-rive-dental-clinic', '8328 – 160 Avenue NW', 'Edmonton', 'AB', 'T5Z 3P1', '(587) 400-0709', 'info@bellerivedental.ca', 'https://www.bellerivedental.ca', 53.62109920, -113.46961810, '12'),
  ('Nebula Dental Clinic', 'nebula-dental-clinic', '730 91 Street SW ', 'Edmonton', 'AB', 'T6X 0E4', '(780) 540-5266', 'reception@nebuladentalclinic.ca', 'https://nebuladentalclinic.ca/', 53.42654720, -113.47508980, '24'),
  ('The Dentists at Northgate', 'the-dentists-at-northgate', '9499 – 137 Avenue NW', 'Edmonton', 'AB', 'T5E 5R8', '(587) 415-2725', 'info@dentistsatnorthgate.ca', 'https://www.dentistsatnorthgate.ca', 53.59795680, -113.49032900, '11'),
  ('Whitemud Dental Centre', 'whitemud-dental-centre', '4211 106 Street NW #101 ', 'Edmonton', 'AB', 'T6J 6L7', '(780) 438-6684', 'info@dentaldivas.ca', 'https://www.dentaldivas.ca/', 53.47913120, -113.50388610, '14'),
  ('Fairview Dental', 'fairview-dental', '10305 – 110 Street', 'Fairview', 'AB', 'T0H 1L0', '(780) 835-2194', 'allsmiles@fairviewdentalclinic.com', 'https://www.fairviewdentalclinic.com', 56.06820130, -118.38386350, '7'),
  ('Gateway Dentistry Group', 'gateway-dentistry-group', '#201 11002 – 104 Avenue ', 'Grande Prairie', 'AB', 'T8V 7W5', '(780) 539-3555', 'info@gatewaydentistrygroup.ca', 'https://www.gatewaydentistrygroup.ca', 55.17368660, -118.82694970, '8'),
  ('Tooth Suite Family Dentistry', 'tooth-suite-family-dentistry', '5019 47th Street ', 'Lloydminster', 'AB', 'T9V 0E8', '(780) 875-4312', 'toothsuite@shaw.ca', 'https://www.toothsuitefamilydentistry.com/', 53.28058760, -110.00772270, '22'),
  ('Parkland Mall Dental Centre', 'parkland-mall-dental-centre', '137, 4747 67 Street', 'Red Deer', 'AB', 'T4N 6H3', '403-342-1118', 'parklanddental@shaw.ca', 'https://www.parkland.dental', 52.28676764, -113.81036834, '26'),
  ('Aspen Dental', 'aspen-dental', '5216 - 50 Avenue', 'Rocky Mountain House', 'AB', 'T4T 1A2', '(403) 845-3111', 'rockyaspendental@shawbiz.ca', 'https://www.aspen-dental.ca', 52.37462790, -114.92336400, '9'),
  ('Greystone Dental', 'greystone-dental', '102, 8980 Mary Street', 'Chilliwack', 'BC', 'V2P 4J3', '604-793-1966', 'reception@greystonedentistry.ca', 'https://www.greystonedentistry.ca', 49.16520433, -121.96145484, '31'),
  ('Acreview Dental & Comox Valley Implants', 'acreview-dental-and-comox-valley-implants', '116, 750 Comox Road', 'Courtenay', 'BC', 'V9N 3P6', '250-338-9085', 'acreviewdental@shaw.ca', 'http://www.acreviewdental.com', 49.69217226, -124.99037996, '25'),
  ('Cowichan Valley Dental', 'cowichan-valley-dental', '345 Jubilee St.', 'Duncan', 'BC', 'V9L 1W9', '(250) 746-0003', 'admin@cowichanvalleydental.ca', 'http://www.cowichanvalleydental.ca', 48.77955190, -123.71072700, '4'),
  ('Charisma Dental Studio', 'charisma-dental-studio', '6351 197 St', 'Langley ', 'BC', 'V2Y 1K8', '604.332.5553', 'reception.charisma@gmail.com', 'https://www.charismadentalstudio.com/', 49.11800000, -122.67759000, '90'),
  ('Mill Bay Dental Health And Implant Centre', 'mill-bay-dental-health-and-implant-centre', 'Suite 380 2720 Mill Bay Rd ', 'Mill Bay', 'BC', 'V0R 2P0', '(250) 743-9511', 'admin@millbaydental.ca', 'http://www.millbaydentistry.com', 48.65211500, -123.55896100, '3'),
  ('Uplands Dental Clinic', 'uplands-dental-clinic', '5769 Turner Road Unit 4 ', 'Nanaimo', 'BC', 'V9T 6L8', '(250) 729-8060', 'reception@uplandsdental.com', 'https://www.uplandsdental.com/', 49.22521830, -124.03473870, '23'),
  ('Ironwood Dental Centre', 'ironwood-dental-centre', '11688 Steveston Highway, #8000', 'Richmond', 'BC', 'V7A 1N6', '604.277.7663', 'info@passiondental.ca', 'http://www.ironwooddental.com', 49.13220515, -123.09318027, '49'),
  ('River Road Dental', 'river-road-dental', '140 - 6888 River Road', 'Richmond', 'BC', 'V6X 1X5', '(604) 330-0717', 'riverroad6888dental@gmail.com', 'http://www.riverroaddentalbc.com', 49.17572890, -123.14648004, '33'),
  ('Sidney Harbour Dental Centre', 'sidney-harbour-dental-centre', '9833 – 3rd Street', 'Sidney', 'BC', 'V8L 3A7', '(250) 656-1841', 'admin@sidneydental.ca', 'https://www.sidneydental.ca', 48.64990110, -123.39769380, '5'),
  ('Broadway Dental Group', 'broadway-dental-group-2', '805 West Broadway, Suite 1005', 'Vancouver', 'BC', 'V5Z 1H2', '604-873-4303', 'wecare@broadwaydentalgroup.ca', 'http://www.broadwaydentalgroup.ca', 49.26374020, -123.12222970, '81'),
  ('Academy Dental', 'academy-dental', '1195 Fort St.', 'Victoria', 'BC', 'V8V 3L1', '(778) 401-4064', 'fort@victoriadentist.com', 'https://victoriadentist.com', 48.42274370, -123.35001990, '20'),
  ('Arbutus Endodontics', 'arbutus-endodontics', '108, 3550 Saanich Road', 'Victoria', 'BC', 'V8X 1X2', '250-800-1025', 'office@arbutusendo.com', 'https://www.arbutusendo.com', 48.45583807, -123.37203613, '30'),
  ('Oak Bay Dental Clinic', 'oak-bay-dental-clinic', '2015 Oak Bay Avenue', 'Victoria', 'BC', 'V8R 1E5', '250-592-3013', 'reception@DrPite.com', 'https://www.oakbaydentalclinic.ca', 48.42644729, -123.32188426, '32'),
  ('Finch Tree Dental', 'finch-tree-dental', '1480 Foster St. Unit 70 ', 'White Rock', 'BC', 'V4B 3X7', '604.531.7779', 'info@finchtreedental.com', 'http://www.finchtreedental.com', 49.02917600, -122.80358500, '82'),
  ('Alton Dental', 'alton-dental', '4521 Dundas Street', 'Burlington', 'ON', 'L7M 5B4', '905.335.4603', 'info@altondental.com', 'http://www.dentistburlington.net', 43.40764840, -79.80998636, '45'),
  ('Hespeler Road Dental', 'hespeler-road-dental', '167 Hespeler Road, #106', 'Cambridge', 'ON', 'N1R 3H7', '519.623.8000', 'info@passiondental.ca', 'http://www.hespelerroaddental.ca', 43.38113485, -80.31943036, '44'),
  ('Charisma Dental', 'charisma-dental', '9000 Jane Street', 'Concord', 'ON', 'L4K 0M6', '289.474.5333', 'info@passiondental.ca', 'http://www.charismadental.ca', 43.82621396, -79.53216533, '48'),
  ('Halton Village Dental', 'halton-village-dental', '120 Guelph Street', 'Halton Hills', 'ON', 'L7G 4A4', '905.873.7300', 'info@passiondental.ca', 'http://www.haltonvillagedental.ca', 43.65086246, -79.91373417, '47'),
  ('Hamilton Dental', 'hamilton-dental', '#107 - 50 Dundurn Street South', 'Hamilton', 'ON', 'L8P 4W3', '289.396.0800', 'info@passiondental.ca', 'http://www.hamiltondental.ca', 43.26125001, -79.88959500, '42'),
  ('Lincoln Dental Care Upper James', 'lincoln-dental-care-upper-james', '1036 Upper James Street', 'Hamilton', 'ON', 'L9C 6X6', ' 905.385.2400', 'reception@lincolndentalcare.ca', 'https://lincolndentalcare.ca', 43.22173000, -79.88510000, '92'),
  ('Mall Road Dental', 'mall-road-dental', '#103 - 65  Mall Rd ', 'Hamilton', 'ON', 'L8V 5B8', '289-217-0481 ', 'smile@mallroaddental.ca', 'https://www.mallroaddental.ca/', null, null, '61'),
  ('Parkway Dental Care Hamilton', 'parkway-dental-care-hamilton', '160 Centennial Parkway North', 'Hamilton', 'ON', 'L8E 1H9', '905.662.7275', 'smile@parkwaydentalcare.ca', 'http://www.parkwaydentalcare.ca', 43.23398594, -79.76079504, '46'),
  ('Prime Time Dental - Lime Ridge', 'prime-time-dental---lime-ridge', '999 Upper Wentworth Street, Unit 0322A', 'Hamilton', 'ON', 'L9A 4X5', '905.575.9950', 'smile@primetimedental.ca', 'http://www.primetimedental.ca', 43.21755888, -79.86084518, '41'),
  ('Lakeflower Family Dental', 'lakeflower-family-dental', '112 Queen Street, #4', 'Lakefield', 'ON', 'K0L 2H0', '705.304.7023', 'lakeflowerfamilydental@gmail.com', 'http://www.lakeflowerfamilydental.com', 44.42790060, -78.26965293, '36'),
  ('Village Dental Centre', 'village-dental-centre-1', '57 Queen Street', 'Lakefield', 'ON', 'K0L 2H0', '705.710.7742', 'frontdesk@villagedentalcentre.ca', 'https://www.villagedentalcentre.ca/', 44.42479000, -78.27187000, '91'),
  ('Dentist North York', 'dentist-north-york', '1800 Sheppard Avenue E, Suite 1042', 'North York', 'ON', 'M2J 5A7', '416.494.3868', 'info@passiondental.ca', 'http://www.dentistnorthyork.com', null, null, '39'),
  ('Chemong Family Dental', 'chemong-family-dental', '890 Chemong Road, #1', 'Peterborough', 'ON', 'K9H 5Z8', '705.304.1875', 'info@chemongfamilydental.com', 'http://www.chemongfamilydental.com', 44.32092522, -78.33237313, '35'),
  ('Lotus Family Dental', 'lotus-family-dental', '1840 Lansdowne Street, #7', 'Peterborough', 'ON', 'K9K 2M9', '705.304.7372', 'lotusfamilydental.ca@gmail.com', 'http://www.lotusfamilydental.ca', 44.27567052, -78.37460073, '37'),
  ('Markington Dental', 'markington-dental', 'Unit 149, 3227 Eglinton Ave E', 'Scarborough', 'ON', 'M1J 2H7', '(647) 424-1529', 'smile@markingtondental.ca', 'https://www.markingtondental.ca/', 43.74360400, -79.21464900, '67'),
  ('Birkdale Family Dental', 'birkdale-family-dental-1', '1163 Ellesmere Road', 'Toronto', 'ON', 'M1P 2X6', '437.837.9173', 'Smile@BirkdaleFamilyDental.ca', 'https://www.BirkdaleFamilyDental.ca', 43.76809640, -79.27026747, '89'),
  ('Bond Street Dental', 'bond-street-dental', '113 Bond Street', 'Toronto', 'ON', 'M5B 1Y2', '416.585.2663', 'info@passiondental.ca', 'http://www.dentalimplantsclinic.ca', 43.65737103, -79.37847842, '40'),
  ('Dr. Steven & Dr. Jonathan Stern Dentistry', 'dr-steven-and-dr-jonathan-stern-dentistry', '49 Eglinton Ave East, Unit 2', 'Toronto', 'ON', 'M4P 1G6', '647.932.1678', 'info@drstern.ca', 'https://www.drstern.ca/', 43.70726000, -79.39676000, '93'),
  ('Edition Dental', 'edition-dental', '19 Ordnance Street', 'Toronto', 'ON', 'M6K 1A1', '647.905.8468', 'info@editiondental.com', 'http://www.editiondental.com', 43.63962993, -79.40966264, '51'),
  ('Lumora Dental', 'lumora-dental-1', 'Unit 2, 590 Keele Street', 'Toronto', 'ON', 'M6N 3E2', '(647) 933-2394', 'lumora@dental.ca', 'https://www.lumoradental.ca/', 43.67111700, -79.46803400, '64'),
  ('Maison Dental', 'maison-dental', '2181 Steeles Ave W', 'Toronto', 'ON', 'M3J 3N2', '647.905-8861', 'Smile@Maison-Dental.ca', 'https://www.maison-dental.ca/', 43.78476100, -79.47631700, '60'),
  ('Setai Dental', 'setai-dental', '582 Front Street W', 'Toronto', 'ON', 'M5V 0X2', '416.214.1115', 'Smile@SetaiDental.ca', 'http://www.setaidental.ca', 43.64115816, -79.40117330, '50'),
  ('Water''s Edge Dental', 'waters-edge-dental', '2149 Lake Shore Blvd W #100  ', 'Toronto', 'ON', 'M8V 1A3', '647.699.8538', 'smile@watersedgedental.ca', 'https://www.watersedgedental.ca/', 43.62618000, -79.47943000, '86'),
  ('Lincoln Dental Care Welland', 'lincoln-dental-care-welland', '300 Lincoln Street, #17', 'Welland', 'ON', 'L3B 4N4', '905.735.3368', 'admin@lincolndentalcare.ca', 'http://www.lincolndentalcare.ca', 42.98410000, -79.23940000, '43'),
  ('Mackenzie West Dental Health Centre', 'mackenzie-west-dental-health-centre', '3905 Major Mackenzie Drive West, Unit 106', 'Woodbridge', 'ON', 'L4H 4J9', '905-303-1515', 'info@mackenziewestdental.ca', 'https://mackenziewestdental.ca', 43.84365000, -79.56593000, '85'),
  ('Pine Seven Dental Centre', 'pine-seven-dental-centre-1', '4697 Hwy 7 - Suite #100', 'Woodbridge', 'ON', 'L4L 1S6', '289.236.7050', 'info@pinesevendental.com', 'http://www.pinesevendentalcentre.com', 43.78253000, -79.57929000, '84'),
  ('Canada Building Dental Group ', 'canada-building-dental-group', '308-105 21 St E', 'Saskatoon', 'SK', 'S7K 0B3', '306- 665-1986', 'info@canadabuildingdentalgroup.com', 'https://canadabuildingdentalgroup.com/home', 52.12710600, -106.66589500, '53')
) as v(name, slug, address_line1, city, state, postal_code,
       phone, email, website, latitude, longitude, passion_id)
on conflict (slug) do update set
  name = excluded.name,
  address_line1 = excluded.address_line1,
  city = excluded.city,
  state = excluded.state,
  postal_code = excluded.postal_code,
  country = excluded.country,
  phone = excluded.phone,
  email = excluded.email,
  website = excluded.website,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  ownership_type = excluded.ownership_type,
  dso_id = excluded.dso_id,
  status = excluded.status,
  external_ids = practices.external_ids || excluded.external_ids,
  last_verified_at = excluded.last_verified_at;
