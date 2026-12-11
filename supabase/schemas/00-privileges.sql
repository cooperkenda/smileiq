/*
 * -------------------------------------------------------
 * Section: Privileges
 * The private `kit` schema, the extensions the schema needs, and the
 * default-privilege revokes: a new function in the public schema is
 * callable by nobody but its owner and the service role until a grant
 * says otherwise.
 *
 * SmileIQ is a public directory, so `anon` keeps USAGE on the public
 * schema (the reference repo takes it away); each table says what `anon`
 * and `authenticated` may do with its own `revoke all ... ; grant ...`.
 * Supabase's default table privileges still hand a new table to anon,
 * authenticated and service_role in full: every table file revokes them.
 * -------------------------------------------------------
 */

-- Private schema for helpers that are never called through the API
-- (not in [api].schemas; no role holds USAGE on it).
create schema if not exists kit;

-- Fuzzy name search (gin_trgm_ops indexes on practices and providers).
-- It has lived in the public schema since the first migration.
-- gen_random_uuid() is built in (PostgreSQL 13+), no extension needed.
create extension if not exists "pg_trgm" with schema public;

-- We remove all default privileges from public schema on functions to
--   prevent public access to them
alter default privileges
revoke
execute on functions
from
  public;

revoke all on schema public
from
  public;

revoke all PRIVILEGES on database "postgres"
from
  "anon";

-- We remove all default privileges from public schema on functions to
--   prevent public access to them by default
alter default privileges in schema public
revoke
execute on functions
from
  anon,
  authenticated;

-- anon reads the product tables (the directory is public)
grant usage on schema public to anon;

-- we allow the authenticated role to execute functions in the public schema
grant usage on schema public to authenticated;

-- we allow the service_role role to execute functions in the public schema
grant usage on schema public to service_role;
