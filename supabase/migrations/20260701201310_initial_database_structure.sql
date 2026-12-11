create extension if not exists "pg_trgm" with schema "public";

create type "public"."confidence_level" as enum ('confirmed', 'estimated', 'inferred', 'unverified');

create type "public"."license_status" as enum ('active', 'inactive', 'expired', 'unknown');

create type "public"."owner_kind" as enum ('individual', 'company', 'unknown');

create type "public"."ownership_type" as enum ('independent', 'dso', 'group', 'unknown');

create type "public"."practice_status" as enum ('active', 'inactive', 'closed', 'unknown');

create type "public"."signal_type" as enum ('new_location', 'closure', 'ownership_change', 'dso_affiliation', 'hiring', 'provider_added', 'provider_departed', 'technology_change', 'review_growth', 'expansion', 'rebrand', 'other');

create type "public"."technology_category" as enum ('pms', 'imaging', 'ehr', 'patient_comms', 'scheduling', 'billing', 'website', 'analytics', 'other');


  create table "public"."dsos" (
    "id" uuid not null default gen_random_uuid(),
    "name" text not null,
    "legal_name" text,
    "slug" text,
    "website" text,
    "headquarters_city" text,
    "headquarters_state" text,
    "founded_year" integer,
    "ownership_model" text,
    "parent_dso_id" uuid,
    "estimated_practice_count" integer,
    "description" text,
    "last_verified_at" timestamp with time zone,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."dsos" enable row level security;


  create table "public"."field_provenance" (
    "id" uuid not null default gen_random_uuid(),
    "entity_type" text not null,
    "entity_id" uuid not null,
    "field_name" text not null,
    "value_text" text,
    "source_id" uuid,
    "source_url" text,
    "confidence" public.confidence_level not null default 'estimated'::public.confidence_level,
    "verified_at" timestamp with time zone,
    "notes" text,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."field_provenance" enable row level security;


  create table "public"."growth_signals" (
    "id" uuid not null default gen_random_uuid(),
    "practice_id" uuid,
    "dso_id" uuid,
    "signal_type" public.signal_type not null,
    "title" text,
    "description" text,
    "magnitude" numeric,
    "occurred_at" date,
    "detected_at" timestamp with time zone not null default now(),
    "source_id" uuid,
    "confidence" public.confidence_level not null default 'estimated'::public.confidence_level,
    "metadata" jsonb not null default '{}'::jsonb,
    "created_at" timestamp with time zone not null default now()
      );


alter table "public"."growth_signals" enable row level security;


  create table "public"."owners" (
    "id" uuid not null default gen_random_uuid(),
    "name" text not null,
    "kind" public.owner_kind not null default 'unknown'::public.owner_kind,
    "dso_id" uuid,
    "website" text,
    "city" text,
    "state" text,
    "notes" text,
    "last_verified_at" timestamp with time zone,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."owners" enable row level security;


  create table "public"."practice_providers" (
    "id" uuid not null default gen_random_uuid(),
    "practice_id" uuid not null,
    "provider_id" uuid not null,
    "role" text,
    "is_owner" boolean not null default false,
    "start_date" date,
    "end_date" date,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."practice_providers" enable row level security;


  create table "public"."practice_technologies" (
    "id" uuid not null default gen_random_uuid(),
    "practice_id" uuid not null,
    "technology_id" uuid not null,
    "is_current" boolean not null default true,
    "confidence" public.confidence_level not null default 'estimated'::public.confidence_level,
    "source_id" uuid,
    "first_detected_at" timestamp with time zone,
    "last_detected_at" timestamp with time zone,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."practice_technologies" enable row level security;


  create table "public"."practices" (
    "id" uuid not null default gen_random_uuid(),
    "name" text not null,
    "dba" text,
    "slug" text,
    "website" text,
    "email" text,
    "phone" text,
    "address_line1" text,
    "address_line2" text,
    "city" text,
    "state" text,
    "postal_code" text,
    "country" text not null default 'US'::text,
    "latitude" double precision,
    "longitude" double precision,
    "practice_type" text,
    "specialties" text[] not null default '{}'::text[],
    "ownership_type" public.ownership_type not null default 'unknown'::public.ownership_type,
    "owner_id" uuid,
    "dso_id" uuid,
    "status" public.practice_status not null default 'active'::public.practice_status,
    "opened_year" integer,
    "operatory_count" integer,
    "staff_count" integer,
    "npi" text,
    "google_place_id" text,
    "external_ids" jsonb not null default '{}'::jsonb,
    "last_verified_at" timestamp with time zone,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."practices" enable row level security;


  create table "public"."providers" (
    "id" uuid not null default gen_random_uuid(),
    "full_name" text not null,
    "first_name" text,
    "last_name" text,
    "credentials" text,
    "npi" text,
    "primary_specialty" text,
    "license_number" text,
    "license_state" text,
    "license_status" public.license_status not null default 'unknown'::public.license_status,
    "graduation_year" integer,
    "dental_school" text,
    "last_verified_at" timestamp with time zone,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."providers" enable row level security;


  create table "public"."review_snapshots" (
    "id" uuid not null default gen_random_uuid(),
    "practice_id" uuid not null,
    "platform" text not null,
    "rating" numeric(2,1),
    "review_count" integer,
    "captured_at" date not null,
    "source_id" uuid,
    "created_at" timestamp with time zone not null default now()
      );


alter table "public"."review_snapshots" enable row level security;


  create table "public"."sources" (
    "id" uuid not null default gen_random_uuid(),
    "key" text not null,
    "name" text not null,
    "category" text,
    "url" text,
    "description" text,
    "reliability" public.confidence_level not null default 'estimated'::public.confidence_level,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."sources" enable row level security;


  create table "public"."technologies" (
    "id" uuid not null default gen_random_uuid(),
    "name" text not null,
    "category" public.technology_category not null,
    "vendor" text,
    "website" text,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
      );


alter table "public"."technologies" enable row level security;

CREATE UNIQUE INDEX dsos_pkey ON public.dsos USING btree (id);

CREATE UNIQUE INDEX dsos_slug_key ON public.dsos USING btree (slug);

CREATE UNIQUE INDEX field_provenance_entity_type_entity_id_field_name_key ON public.field_provenance USING btree (entity_type, entity_id, field_name);

CREATE UNIQUE INDEX field_provenance_pkey ON public.field_provenance USING btree (id);

CREATE UNIQUE INDEX growth_signals_pkey ON public.growth_signals USING btree (id);

CREATE INDEX idx_dsos_parent ON public.dsos USING btree (parent_dso_id);

CREATE INDEX idx_owners_dso ON public.owners USING btree (dso_id);

CREATE INDEX idx_pp_practice ON public.practice_providers USING btree (practice_id);

CREATE INDEX idx_pp_provider ON public.practice_providers USING btree (provider_id);

CREATE INDEX idx_practices_dso ON public.practices USING btree (dso_id);

CREATE INDEX idx_practices_geo ON public.practices USING btree (latitude, longitude);

CREATE INDEX idx_practices_name_trgm ON public.practices USING gin (name public.gin_trgm_ops);

CREATE INDEX idx_practices_owner ON public.practices USING btree (owner_id);

CREATE INDEX idx_practices_ownership ON public.practices USING btree (ownership_type);

CREATE INDEX idx_practices_specialties ON public.practices USING gin (specialties);

CREATE INDEX idx_practices_state_city ON public.practices USING btree (state, city);

CREATE INDEX idx_practices_status ON public.practices USING btree (status);

CREATE INDEX idx_practices_verified ON public.practices USING btree (last_verified_at);

CREATE INDEX idx_provenance_entity ON public.field_provenance USING btree (entity_type, entity_id);

CREATE INDEX idx_provenance_source ON public.field_provenance USING btree (source_id);

CREATE INDEX idx_providers_license ON public.providers USING btree (license_state, license_status);

CREATE INDEX idx_providers_name_trgm ON public.providers USING gin (full_name public.gin_trgm_ops);

CREATE INDEX idx_pt_practice ON public.practice_technologies USING btree (practice_id);

CREATE INDEX idx_pt_technology ON public.practice_technologies USING btree (technology_id);

CREATE INDEX idx_reviews_practice ON public.review_snapshots USING btree (practice_id, captured_at DESC);

CREATE INDEX idx_signals_dso ON public.growth_signals USING btree (dso_id, occurred_at DESC);

CREATE INDEX idx_signals_practice ON public.growth_signals USING btree (practice_id, occurred_at DESC);

CREATE INDEX idx_signals_type ON public.growth_signals USING btree (signal_type);

CREATE UNIQUE INDEX owners_pkey ON public.owners USING btree (id);

CREATE UNIQUE INDEX practice_providers_pkey ON public.practice_providers USING btree (id);

CREATE UNIQUE INDEX practice_providers_practice_id_provider_id_role_key ON public.practice_providers USING btree (practice_id, provider_id, role);

CREATE UNIQUE INDEX practice_technologies_pkey ON public.practice_technologies USING btree (id);

CREATE UNIQUE INDEX practice_technologies_practice_id_technology_id_key ON public.practice_technologies USING btree (practice_id, technology_id);

CREATE UNIQUE INDEX practices_google_place_id_key ON public.practices USING btree (google_place_id);

CREATE UNIQUE INDEX practices_pkey ON public.practices USING btree (id);

CREATE UNIQUE INDEX practices_slug_key ON public.practices USING btree (slug);

CREATE UNIQUE INDEX providers_npi_key ON public.providers USING btree (npi);

CREATE UNIQUE INDEX providers_pkey ON public.providers USING btree (id);

CREATE UNIQUE INDEX review_snapshots_pkey ON public.review_snapshots USING btree (id);

CREATE UNIQUE INDEX review_snapshots_practice_id_platform_captured_at_key ON public.review_snapshots USING btree (practice_id, platform, captured_at);

CREATE UNIQUE INDEX sources_key_key ON public.sources USING btree (key);

CREATE UNIQUE INDEX sources_pkey ON public.sources USING btree (id);

CREATE UNIQUE INDEX technologies_name_category_key ON public.technologies USING btree (name, category);

CREATE UNIQUE INDEX technologies_pkey ON public.technologies USING btree (id);

alter table "public"."dsos" add constraint "dsos_pkey" PRIMARY KEY using index "dsos_pkey";

alter table "public"."field_provenance" add constraint "field_provenance_pkey" PRIMARY KEY using index "field_provenance_pkey";

alter table "public"."growth_signals" add constraint "growth_signals_pkey" PRIMARY KEY using index "growth_signals_pkey";

alter table "public"."owners" add constraint "owners_pkey" PRIMARY KEY using index "owners_pkey";

alter table "public"."practice_providers" add constraint "practice_providers_pkey" PRIMARY KEY using index "practice_providers_pkey";

alter table "public"."practice_technologies" add constraint "practice_technologies_pkey" PRIMARY KEY using index "practice_technologies_pkey";

alter table "public"."practices" add constraint "practices_pkey" PRIMARY KEY using index "practices_pkey";

alter table "public"."providers" add constraint "providers_pkey" PRIMARY KEY using index "providers_pkey";

alter table "public"."review_snapshots" add constraint "review_snapshots_pkey" PRIMARY KEY using index "review_snapshots_pkey";

alter table "public"."sources" add constraint "sources_pkey" PRIMARY KEY using index "sources_pkey";

alter table "public"."technologies" add constraint "technologies_pkey" PRIMARY KEY using index "technologies_pkey";

alter table "public"."dsos" add constraint "dsos_parent_dso_id_fkey" FOREIGN KEY (parent_dso_id) REFERENCES public.dsos(id) ON DELETE SET NULL not valid;

alter table "public"."dsos" validate constraint "dsos_parent_dso_id_fkey";

alter table "public"."dsos" add constraint "dsos_slug_key" UNIQUE using index "dsos_slug_key";

alter table "public"."field_provenance" add constraint "field_provenance_entity_type_entity_id_field_name_key" UNIQUE using index "field_provenance_entity_type_entity_id_field_name_key";

alter table "public"."field_provenance" add constraint "field_provenance_source_id_fkey" FOREIGN KEY (source_id) REFERENCES public.sources(id) ON DELETE SET NULL not valid;

alter table "public"."field_provenance" validate constraint "field_provenance_source_id_fkey";

alter table "public"."growth_signals" add constraint "growth_signals_check" CHECK (((practice_id IS NOT NULL) OR (dso_id IS NOT NULL))) not valid;

alter table "public"."growth_signals" validate constraint "growth_signals_check";

alter table "public"."growth_signals" add constraint "growth_signals_dso_id_fkey" FOREIGN KEY (dso_id) REFERENCES public.dsos(id) ON DELETE CASCADE not valid;

alter table "public"."growth_signals" validate constraint "growth_signals_dso_id_fkey";

alter table "public"."growth_signals" add constraint "growth_signals_practice_id_fkey" FOREIGN KEY (practice_id) REFERENCES public.practices(id) ON DELETE CASCADE not valid;

alter table "public"."growth_signals" validate constraint "growth_signals_practice_id_fkey";

alter table "public"."growth_signals" add constraint "growth_signals_source_id_fkey" FOREIGN KEY (source_id) REFERENCES public.sources(id) ON DELETE SET NULL not valid;

alter table "public"."growth_signals" validate constraint "growth_signals_source_id_fkey";

alter table "public"."owners" add constraint "owners_dso_id_fkey" FOREIGN KEY (dso_id) REFERENCES public.dsos(id) ON DELETE SET NULL not valid;

alter table "public"."owners" validate constraint "owners_dso_id_fkey";

alter table "public"."practice_providers" add constraint "practice_providers_practice_id_fkey" FOREIGN KEY (practice_id) REFERENCES public.practices(id) ON DELETE CASCADE not valid;

alter table "public"."practice_providers" validate constraint "practice_providers_practice_id_fkey";

alter table "public"."practice_providers" add constraint "practice_providers_practice_id_provider_id_role_key" UNIQUE using index "practice_providers_practice_id_provider_id_role_key";

alter table "public"."practice_providers" add constraint "practice_providers_provider_id_fkey" FOREIGN KEY (provider_id) REFERENCES public.providers(id) ON DELETE CASCADE not valid;

alter table "public"."practice_providers" validate constraint "practice_providers_provider_id_fkey";

alter table "public"."practice_technologies" add constraint "practice_technologies_practice_id_fkey" FOREIGN KEY (practice_id) REFERENCES public.practices(id) ON DELETE CASCADE not valid;

alter table "public"."practice_technologies" validate constraint "practice_technologies_practice_id_fkey";

alter table "public"."practice_technologies" add constraint "practice_technologies_practice_id_technology_id_key" UNIQUE using index "practice_technologies_practice_id_technology_id_key";

alter table "public"."practice_technologies" add constraint "practice_technologies_source_id_fkey" FOREIGN KEY (source_id) REFERENCES public.sources(id) ON DELETE SET NULL not valid;

alter table "public"."practice_technologies" validate constraint "practice_technologies_source_id_fkey";

alter table "public"."practice_technologies" add constraint "practice_technologies_technology_id_fkey" FOREIGN KEY (technology_id) REFERENCES public.technologies(id) ON DELETE CASCADE not valid;

alter table "public"."practice_technologies" validate constraint "practice_technologies_technology_id_fkey";

alter table "public"."practices" add constraint "practices_dso_id_fkey" FOREIGN KEY (dso_id) REFERENCES public.dsos(id) ON DELETE SET NULL not valid;

alter table "public"."practices" validate constraint "practices_dso_id_fkey";

alter table "public"."practices" add constraint "practices_google_place_id_key" UNIQUE using index "practices_google_place_id_key";

alter table "public"."practices" add constraint "practices_owner_id_fkey" FOREIGN KEY (owner_id) REFERENCES public.owners(id) ON DELETE SET NULL not valid;

alter table "public"."practices" validate constraint "practices_owner_id_fkey";

alter table "public"."practices" add constraint "practices_slug_key" UNIQUE using index "practices_slug_key";

alter table "public"."providers" add constraint "providers_npi_key" UNIQUE using index "providers_npi_key";

alter table "public"."review_snapshots" add constraint "review_snapshots_practice_id_fkey" FOREIGN KEY (practice_id) REFERENCES public.practices(id) ON DELETE CASCADE not valid;

alter table "public"."review_snapshots" validate constraint "review_snapshots_practice_id_fkey";

alter table "public"."review_snapshots" add constraint "review_snapshots_practice_id_platform_captured_at_key" UNIQUE using index "review_snapshots_practice_id_platform_captured_at_key";

alter table "public"."review_snapshots" add constraint "review_snapshots_source_id_fkey" FOREIGN KEY (source_id) REFERENCES public.sources(id) ON DELETE SET NULL not valid;

alter table "public"."review_snapshots" validate constraint "review_snapshots_source_id_fkey";

alter table "public"."sources" add constraint "sources_key_key" UNIQUE using index "sources_key_key";

alter table "public"."technologies" add constraint "technologies_name_category_key" UNIQUE using index "technologies_name_category_key";

set check_function_bodies = off;

create or replace view "public"."practice_overview" as  SELECT p.id,
    p.name,
    p.city,
    p.state,
    p.ownership_type,
    p.status,
    o.name AS owner_name,
    d.name AS dso_name,
    ( SELECT t.name
           FROM (public.practice_technologies pt
             JOIN public.technologies t ON ((t.id = pt.technology_id)))
          WHERE ((pt.practice_id = p.id) AND (t.category = 'pms'::public.technology_category) AND pt.is_current)
          ORDER BY pt.last_detected_at DESC NULLS LAST
         LIMIT 1) AS current_pms,
    p.last_verified_at
   FROM ((public.practices p
     LEFT JOIN public.owners o ON ((o.id = p.owner_id)))
     LEFT JOIN public.dsos d ON ((d.id = p.dso_id)));


CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$
;

grant delete on table "public"."dsos" to "anon";

grant insert on table "public"."dsos" to "anon";

grant references on table "public"."dsos" to "anon";

grant select on table "public"."dsos" to "anon";

grant trigger on table "public"."dsos" to "anon";

grant truncate on table "public"."dsos" to "anon";

grant update on table "public"."dsos" to "anon";

grant delete on table "public"."dsos" to "authenticated";

grant insert on table "public"."dsos" to "authenticated";

grant references on table "public"."dsos" to "authenticated";

grant select on table "public"."dsos" to "authenticated";

grant trigger on table "public"."dsos" to "authenticated";

grant truncate on table "public"."dsos" to "authenticated";

grant update on table "public"."dsos" to "authenticated";

grant delete on table "public"."dsos" to "service_role";

grant insert on table "public"."dsos" to "service_role";

grant references on table "public"."dsos" to "service_role";

grant select on table "public"."dsos" to "service_role";

grant trigger on table "public"."dsos" to "service_role";

grant truncate on table "public"."dsos" to "service_role";

grant update on table "public"."dsos" to "service_role";

grant delete on table "public"."field_provenance" to "anon";

grant insert on table "public"."field_provenance" to "anon";

grant references on table "public"."field_provenance" to "anon";

grant select on table "public"."field_provenance" to "anon";

grant trigger on table "public"."field_provenance" to "anon";

grant truncate on table "public"."field_provenance" to "anon";

grant update on table "public"."field_provenance" to "anon";

grant delete on table "public"."field_provenance" to "authenticated";

grant insert on table "public"."field_provenance" to "authenticated";

grant references on table "public"."field_provenance" to "authenticated";

grant select on table "public"."field_provenance" to "authenticated";

grant trigger on table "public"."field_provenance" to "authenticated";

grant truncate on table "public"."field_provenance" to "authenticated";

grant update on table "public"."field_provenance" to "authenticated";

grant delete on table "public"."field_provenance" to "service_role";

grant insert on table "public"."field_provenance" to "service_role";

grant references on table "public"."field_provenance" to "service_role";

grant select on table "public"."field_provenance" to "service_role";

grant trigger on table "public"."field_provenance" to "service_role";

grant truncate on table "public"."field_provenance" to "service_role";

grant update on table "public"."field_provenance" to "service_role";

grant delete on table "public"."growth_signals" to "anon";

grant insert on table "public"."growth_signals" to "anon";

grant references on table "public"."growth_signals" to "anon";

grant select on table "public"."growth_signals" to "anon";

grant trigger on table "public"."growth_signals" to "anon";

grant truncate on table "public"."growth_signals" to "anon";

grant update on table "public"."growth_signals" to "anon";

grant delete on table "public"."growth_signals" to "authenticated";

grant insert on table "public"."growth_signals" to "authenticated";

grant references on table "public"."growth_signals" to "authenticated";

grant select on table "public"."growth_signals" to "authenticated";

grant trigger on table "public"."growth_signals" to "authenticated";

grant truncate on table "public"."growth_signals" to "authenticated";

grant update on table "public"."growth_signals" to "authenticated";

grant delete on table "public"."growth_signals" to "service_role";

grant insert on table "public"."growth_signals" to "service_role";

grant references on table "public"."growth_signals" to "service_role";

grant select on table "public"."growth_signals" to "service_role";

grant trigger on table "public"."growth_signals" to "service_role";

grant truncate on table "public"."growth_signals" to "service_role";

grant update on table "public"."growth_signals" to "service_role";

grant delete on table "public"."owners" to "anon";

grant insert on table "public"."owners" to "anon";

grant references on table "public"."owners" to "anon";

grant select on table "public"."owners" to "anon";

grant trigger on table "public"."owners" to "anon";

grant truncate on table "public"."owners" to "anon";

grant update on table "public"."owners" to "anon";

grant delete on table "public"."owners" to "authenticated";

grant insert on table "public"."owners" to "authenticated";

grant references on table "public"."owners" to "authenticated";

grant select on table "public"."owners" to "authenticated";

grant trigger on table "public"."owners" to "authenticated";

grant truncate on table "public"."owners" to "authenticated";

grant update on table "public"."owners" to "authenticated";

grant delete on table "public"."owners" to "service_role";

grant insert on table "public"."owners" to "service_role";

grant references on table "public"."owners" to "service_role";

grant select on table "public"."owners" to "service_role";

grant trigger on table "public"."owners" to "service_role";

grant truncate on table "public"."owners" to "service_role";

grant update on table "public"."owners" to "service_role";

grant delete on table "public"."practice_providers" to "anon";

grant insert on table "public"."practice_providers" to "anon";

grant references on table "public"."practice_providers" to "anon";

grant select on table "public"."practice_providers" to "anon";

grant trigger on table "public"."practice_providers" to "anon";

grant truncate on table "public"."practice_providers" to "anon";

grant update on table "public"."practice_providers" to "anon";

grant delete on table "public"."practice_providers" to "authenticated";

grant insert on table "public"."practice_providers" to "authenticated";

grant references on table "public"."practice_providers" to "authenticated";

grant select on table "public"."practice_providers" to "authenticated";

grant trigger on table "public"."practice_providers" to "authenticated";

grant truncate on table "public"."practice_providers" to "authenticated";

grant update on table "public"."practice_providers" to "authenticated";

grant delete on table "public"."practice_providers" to "service_role";

grant insert on table "public"."practice_providers" to "service_role";

grant references on table "public"."practice_providers" to "service_role";

grant select on table "public"."practice_providers" to "service_role";

grant trigger on table "public"."practice_providers" to "service_role";

grant truncate on table "public"."practice_providers" to "service_role";

grant update on table "public"."practice_providers" to "service_role";

grant delete on table "public"."practice_technologies" to "anon";

grant insert on table "public"."practice_technologies" to "anon";

grant references on table "public"."practice_technologies" to "anon";

grant select on table "public"."practice_technologies" to "anon";

grant trigger on table "public"."practice_technologies" to "anon";

grant truncate on table "public"."practice_technologies" to "anon";

grant update on table "public"."practice_technologies" to "anon";

grant delete on table "public"."practice_technologies" to "authenticated";

grant insert on table "public"."practice_technologies" to "authenticated";

grant references on table "public"."practice_technologies" to "authenticated";

grant select on table "public"."practice_technologies" to "authenticated";

grant trigger on table "public"."practice_technologies" to "authenticated";

grant truncate on table "public"."practice_technologies" to "authenticated";

grant update on table "public"."practice_technologies" to "authenticated";

grant delete on table "public"."practice_technologies" to "service_role";

grant insert on table "public"."practice_technologies" to "service_role";

grant references on table "public"."practice_technologies" to "service_role";

grant select on table "public"."practice_technologies" to "service_role";

grant trigger on table "public"."practice_technologies" to "service_role";

grant truncate on table "public"."practice_technologies" to "service_role";

grant update on table "public"."practice_technologies" to "service_role";

grant delete on table "public"."practices" to "anon";

grant insert on table "public"."practices" to "anon";

grant references on table "public"."practices" to "anon";

grant select on table "public"."practices" to "anon";

grant trigger on table "public"."practices" to "anon";

grant truncate on table "public"."practices" to "anon";

grant update on table "public"."practices" to "anon";

grant delete on table "public"."practices" to "authenticated";

grant insert on table "public"."practices" to "authenticated";

grant references on table "public"."practices" to "authenticated";

grant select on table "public"."practices" to "authenticated";

grant trigger on table "public"."practices" to "authenticated";

grant truncate on table "public"."practices" to "authenticated";

grant update on table "public"."practices" to "authenticated";

grant delete on table "public"."practices" to "service_role";

grant insert on table "public"."practices" to "service_role";

grant references on table "public"."practices" to "service_role";

grant select on table "public"."practices" to "service_role";

grant trigger on table "public"."practices" to "service_role";

grant truncate on table "public"."practices" to "service_role";

grant update on table "public"."practices" to "service_role";

grant delete on table "public"."providers" to "anon";

grant insert on table "public"."providers" to "anon";

grant references on table "public"."providers" to "anon";

grant select on table "public"."providers" to "anon";

grant trigger on table "public"."providers" to "anon";

grant truncate on table "public"."providers" to "anon";

grant update on table "public"."providers" to "anon";

grant delete on table "public"."providers" to "authenticated";

grant insert on table "public"."providers" to "authenticated";

grant references on table "public"."providers" to "authenticated";

grant select on table "public"."providers" to "authenticated";

grant trigger on table "public"."providers" to "authenticated";

grant truncate on table "public"."providers" to "authenticated";

grant update on table "public"."providers" to "authenticated";

grant delete on table "public"."providers" to "service_role";

grant insert on table "public"."providers" to "service_role";

grant references on table "public"."providers" to "service_role";

grant select on table "public"."providers" to "service_role";

grant trigger on table "public"."providers" to "service_role";

grant truncate on table "public"."providers" to "service_role";

grant update on table "public"."providers" to "service_role";

grant delete on table "public"."review_snapshots" to "anon";

grant insert on table "public"."review_snapshots" to "anon";

grant references on table "public"."review_snapshots" to "anon";

grant select on table "public"."review_snapshots" to "anon";

grant trigger on table "public"."review_snapshots" to "anon";

grant truncate on table "public"."review_snapshots" to "anon";

grant update on table "public"."review_snapshots" to "anon";

grant delete on table "public"."review_snapshots" to "authenticated";

grant insert on table "public"."review_snapshots" to "authenticated";

grant references on table "public"."review_snapshots" to "authenticated";

grant select on table "public"."review_snapshots" to "authenticated";

grant trigger on table "public"."review_snapshots" to "authenticated";

grant truncate on table "public"."review_snapshots" to "authenticated";

grant update on table "public"."review_snapshots" to "authenticated";

grant delete on table "public"."review_snapshots" to "service_role";

grant insert on table "public"."review_snapshots" to "service_role";

grant references on table "public"."review_snapshots" to "service_role";

grant select on table "public"."review_snapshots" to "service_role";

grant trigger on table "public"."review_snapshots" to "service_role";

grant truncate on table "public"."review_snapshots" to "service_role";

grant update on table "public"."review_snapshots" to "service_role";

grant delete on table "public"."sources" to "anon";

grant insert on table "public"."sources" to "anon";

grant references on table "public"."sources" to "anon";

grant select on table "public"."sources" to "anon";

grant trigger on table "public"."sources" to "anon";

grant truncate on table "public"."sources" to "anon";

grant update on table "public"."sources" to "anon";

grant delete on table "public"."sources" to "authenticated";

grant insert on table "public"."sources" to "authenticated";

grant references on table "public"."sources" to "authenticated";

grant select on table "public"."sources" to "authenticated";

grant trigger on table "public"."sources" to "authenticated";

grant truncate on table "public"."sources" to "authenticated";

grant update on table "public"."sources" to "authenticated";

grant delete on table "public"."sources" to "service_role";

grant insert on table "public"."sources" to "service_role";

grant references on table "public"."sources" to "service_role";

grant select on table "public"."sources" to "service_role";

grant trigger on table "public"."sources" to "service_role";

grant truncate on table "public"."sources" to "service_role";

grant update on table "public"."sources" to "service_role";

grant delete on table "public"."technologies" to "anon";

grant insert on table "public"."technologies" to "anon";

grant references on table "public"."technologies" to "anon";

grant select on table "public"."technologies" to "anon";

grant trigger on table "public"."technologies" to "anon";

grant truncate on table "public"."technologies" to "anon";

grant update on table "public"."technologies" to "anon";

grant delete on table "public"."technologies" to "authenticated";

grant insert on table "public"."technologies" to "authenticated";

grant references on table "public"."technologies" to "authenticated";

grant select on table "public"."technologies" to "authenticated";

grant trigger on table "public"."technologies" to "authenticated";

grant truncate on table "public"."technologies" to "authenticated";

grant update on table "public"."technologies" to "authenticated";

grant delete on table "public"."technologies" to "service_role";

grant insert on table "public"."technologies" to "service_role";

grant references on table "public"."technologies" to "service_role";

grant select on table "public"."technologies" to "service_role";

grant trigger on table "public"."technologies" to "service_role";

grant truncate on table "public"."technologies" to "service_role";

grant update on table "public"."technologies" to "service_role";


  create policy "authenticated read"
  on "public"."dsos"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."field_provenance"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."growth_signals"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."owners"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."practice_providers"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."practice_technologies"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."practices"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."providers"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."review_snapshots"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."sources"
  as permissive
  for select
  to authenticated
using (true);



  create policy "authenticated read"
  on "public"."technologies"
  as permissive
  for select
  to authenticated
using (true);


CREATE TRIGGER trg_dsos_updated_at BEFORE UPDATE ON public.dsos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_provenance_updated_at BEFORE UPDATE ON public.field_provenance FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_owners_updated_at BEFORE UPDATE ON public.owners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_practice_providers_updated_at BEFORE UPDATE ON public.practice_providers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_practice_tech_updated_at BEFORE UPDATE ON public.practice_technologies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_practices_updated_at BEFORE UPDATE ON public.practices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_providers_updated_at BEFORE UPDATE ON public.providers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_sources_updated_at BEFORE UPDATE ON public.sources FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_technologies_updated_at BEFORE UPDATE ON public.technologies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


