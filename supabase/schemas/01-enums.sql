/*
 * -------------------------------------------------------
 * Section: Enums
 * We create the enums for the schema
 * -------------------------------------------------------
 */

-- NOTE: keep new values appended at the end (`alter type ... add value`
-- always appends), so the declarative schema stays aligned with the
-- migration history and `supabase db diff` does not try to recreate a type.

/*
* Confidence Level
- How far a value can be trusted. Used on sources, technologies in use,
  growth signals and per-field provenance. AI research results are capped
  at 'estimated'.
*/
create type public.confidence_level as enum('confirmed', 'estimated', 'inferred', 'unverified');

/*
* Ownership Type
- Who owns a practice.
*/
create type public.ownership_type as enum('independent', 'dso', 'group', 'unknown');

/*
* Practice Status
*/
create type public.practice_status as enum('active', 'inactive', 'closed', 'unknown');

/*
* License Status
- A provider's licence with their regulator.
*/
create type public.license_status as enum('active', 'inactive', 'expired', 'unknown');

/*
* Owner Kind
- An owner is a person or a company.
*/
create type public.owner_kind as enum('individual', 'company', 'unknown');

/*
* Technology Category
*/
create type public.technology_category as enum(
  -- practice management system (Dentrix, Open Dental, ...)
  'pms',
  -- imaging / radiography
  'imaging',
  -- clinical / EHR
  'ehr',
  -- reminders, texting, review requests
  'patient_comms',
  -- online booking
  'scheduling',
  -- billing / RCM / insurance
  'billing',
  -- website platform / CMS
  'website',
  'analytics',
  'other'
);

/*
* Signal Type
- The kinds of growth signal (growth_signals.signal_type).
*/
create type public.signal_type as enum(
  'new_location',
  'closure',
  'ownership_change',
  'dso_affiliation',
  'hiring',
  'provider_added',
  'provider_departed',
  'technology_change',
  'review_growth',
  'expansion',
  'rebrand',
  'other'
);
