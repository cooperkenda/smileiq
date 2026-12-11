drop view if exists "public"."practice_overview";


  create table "public"."research_runs" (
    "id" uuid not null default gen_random_uuid(),
    "practice_id" uuid not null,
    "status" text not null default 'running'::text,
    "model" text,
    "research_notes" text,
    "extracted" jsonb,
    "updated_fields" text[] not null default '{}'::text[],
    "error" text,
    "searches_used" integer,
    "input_tokens" integer,
    "output_tokens" integer,
    "duration_ms" integer,
    "started_at" timestamp with time zone not null default now(),
    "finished_at" timestamp with time zone
      );


alter table "public"."research_runs" enable row level security;

CREATE INDEX idx_research_runs_practice ON public.research_runs USING btree (practice_id, started_at DESC);

CREATE INDEX idx_research_runs_status ON public.research_runs USING btree (status);

CREATE UNIQUE INDEX research_runs_pkey ON public.research_runs USING btree (id);

alter table "public"."research_runs" add constraint "research_runs_pkey" PRIMARY KEY using index "research_runs_pkey";

alter table "public"."research_runs" add constraint "research_runs_practice_id_fkey" FOREIGN KEY (practice_id) REFERENCES public.practices(id) ON DELETE CASCADE not valid;

alter table "public"."research_runs" validate constraint "research_runs_practice_id_fkey";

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


grant delete on table "public"."research_runs" to "anon";

grant insert on table "public"."research_runs" to "anon";

grant references on table "public"."research_runs" to "anon";

grant select on table "public"."research_runs" to "anon";

grant trigger on table "public"."research_runs" to "anon";

grant truncate on table "public"."research_runs" to "anon";

grant update on table "public"."research_runs" to "anon";

grant delete on table "public"."research_runs" to "authenticated";

grant insert on table "public"."research_runs" to "authenticated";

grant references on table "public"."research_runs" to "authenticated";

grant select on table "public"."research_runs" to "authenticated";

grant trigger on table "public"."research_runs" to "authenticated";

grant truncate on table "public"."research_runs" to "authenticated";

grant update on table "public"."research_runs" to "authenticated";

grant delete on table "public"."research_runs" to "service_role";

grant insert on table "public"."research_runs" to "service_role";

grant references on table "public"."research_runs" to "service_role";

grant select on table "public"."research_runs" to "service_role";

grant trigger on table "public"."research_runs" to "service_role";

grant truncate on table "public"."research_runs" to "service_role";

grant update on table "public"."research_runs" to "service_role";


  create policy "public read"
  on "public"."research_runs"
  as permissive
  for select
  to anon, authenticated
using (true);



