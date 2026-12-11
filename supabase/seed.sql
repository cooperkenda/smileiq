-- ============================================================================
-- SmileIQ — seed reference data (idempotent)
-- Common data sources + the dental technology catalog (PMS and adjacent tools).
-- Run automatically by `supabase db reset`, first; the files in seeds/ follow
-- in name order ([db.seed] sql_paths in config.toml). Safe to apply by hand.
-- ============================================================================

-- Data sources -----------------------------------------------------------------
insert into public.sources (key, name, category, url, reliability) values
  ('google_places',   'Google Places',            'directory',  'https://developers.google.com/maps', 'confirmed'),
  ('npi_registry',    'NPPES NPI Registry',       'licensing',  'https://npiregistry.cms.hhs.gov',    'confirmed'),
  ('state_board',     'State Dental Board',        'licensing',  null,                                  'confirmed'),
  ('sos_filings',     'Secretary of State Filings','filing',     null,                                  'confirmed'),
  ('website_scrape',  'Practice Website',          'website',    null,                                  'estimated'),
  ('yelp',            'Yelp',                      'review_site','https://www.yelp.com',                'estimated'),
  ('healthgrades',    'Healthgrades',              'review_site','https://www.healthgrades.com',        'estimated'),
  ('manual_research', 'Manual Research',           'manual',     null,                                  'confirmed')
on conflict (key) do nothing;

-- Technology catalog -----------------------------------------------------------
-- Practice Management Systems (PMS)
insert into public.technologies (name, category, vendor) values
  ('Dentrix',            'pms', 'Henry Schein One'),
  ('Dentrix Ascend',     'pms', 'Henry Schein One'),
  ('Eaglesoft',          'pms', 'Patterson Dental'),
  ('Open Dental',        'pms', 'Open Dental Software'),
  ('Curve Dental',       'pms', 'Curve Dental'),
  ('Denticon',           'pms', 'Planet DDS'),
  ('CareStack',          'pms', 'CareStack'),
  ('tab32',              'pms', 'tab32'),
  ('Practice-Web',       'pms', 'Practice-Web'),
  ('SoftDent',           'pms', 'Carestream Dental'),
  ('OrthoTrac',          'pms', 'Carestream Dental'),
  ('Cloud9 Ortho',       'pms', 'Cloud9 Software')
on conflict (name, category) do nothing;

-- Imaging
insert into public.technologies (name, category, vendor) values
  ('Dexis',              'imaging', 'Envista'),
  ('Carestream Imaging', 'imaging', 'Carestream Dental'),
  ('Planmeca Romexis',   'imaging', 'Planmeca'),
  ('Sirona / Dentsply',  'imaging', 'Dentsply Sirona')
on conflict (name, category) do nothing;

-- Patient communications
insert into public.technologies (name, category, vendor) values
  ('Weave',              'patient_comms', 'Weave'),
  ('Solutionreach',      'patient_comms', 'Solutionreach'),
  ('Lighthouse 360',     'patient_comms', 'Henry Schein One'),
  ('RevenueWell',        'patient_comms', 'RevenueWell'),
  ('NexHealth',          'patient_comms', 'NexHealth')
on conflict (name, category) do nothing;

-- Scheduling / booking
insert into public.technologies (name, category, vendor) values
  ('LocalMed',           'scheduling', 'Dental Intelligence'),
  ('Zocdoc',             'scheduling', 'Zocdoc')
on conflict (name, category) do nothing;

-- Billing / RCM
insert into public.technologies (name, category, vendor) values
  ('Vyne Dental',        'billing', 'Vyne'),
  ('DentalXChange',      'billing', 'DentalXChange')
on conflict (name, category) do nothing;
