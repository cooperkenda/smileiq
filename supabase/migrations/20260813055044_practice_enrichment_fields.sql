drop view if exists "public"."practice_overview";

alter table "public"."practice_technologies" add column "deployment" text;

alter table "public"."practice_technologies" add column "detected_via" text;

alter table "public"."practice_technologies" add column "evidence_url" text;

alter table "public"."practices" add column "accepting_new_patients" boolean;

alter table "public"."practices" add column "accepting_new_patients_verified_at" timestamp with time zone;

alter table "public"."practices" add column "accepts_walk_ins" boolean;

alter table "public"."practices" add column "address_normalized" text;

alter table "public"."practices" add column "booking_url" text;

alter table "public"."practices" add column "cdcp_participating" boolean;

alter table "public"."practices" add column "direct_billing" boolean;

alter table "public"."practices" add column "domain" text;

alter table "public"."practices" add column "domain_created_at" date;

alter table "public"."practices" add column "domain_expires_at" date;

alter table "public"."practices" add column "fax" text;

alter table "public"."practices" add column "fee_guide_aligned" boolean;

alter table "public"."practices" add column "hours" jsonb;

alter table "public"."practices" add column "insurance_plans" text[] not null default '{}'::text[];

alter table "public"."practices" add column "languages" text[] not null default '{}'::text[];

alter table "public"."practices" add column "last_crawled_at" timestamp with time zone;

alter table "public"."practices" add column "open_evenings" boolean;

alter table "public"."practices" add column "open_saturdays" boolean;

alter table "public"."practices" add column "open_sundays" boolean;

alter table "public"."practices" add column "parking_type" text;

alter table "public"."practices" add column "provider_count_admin" integer;

alter table "public"."practices" add column "provider_count_assistants" integer;

alter table "public"."practices" add column "provider_count_dentists" integer;

alter table "public"."practices" add column "provider_count_hygienists" integer;

alter table "public"."practices" add column "published_pricing" boolean;

alter table "public"."practices" add column "record_completeness_score" numeric(3,2);

alter table "public"."practices" add column "services" text[] not null default '{}'::text[];

alter table "public"."practices" add column "transit_accessible" boolean;

alter table "public"."practices" add column "weekly_open_hours" numeric(4,1);

alter table "public"."practices" add column "wheelchair_accessible" boolean;

alter table "public"."review_snapshots" add column "first_review_at" date;

alter table "public"."review_snapshots" add column "most_recent_review_at" date;

CREATE INDEX idx_practices_accepting ON public.practices USING btree (accepting_new_patients);

CREATE INDEX idx_practices_domain ON public.practices USING btree (domain);

CREATE INDEX idx_practices_services ON public.practices USING gin (services);

alter table "public"."practices" add constraint "practices_record_completeness_score_check" CHECK (((record_completeness_score >= (0)::numeric) AND (record_completeness_score <= (1)::numeric))) not valid;

alter table "public"."practices" validate constraint "practices_record_completeness_score_check";

create or replace view "public"."practice_overview" as  SELECT p.id,
    p.slug,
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



