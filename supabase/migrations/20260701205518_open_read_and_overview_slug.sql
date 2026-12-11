drop policy "authenticated read" on "public"."dsos";

drop policy "authenticated read" on "public"."field_provenance";

drop policy "authenticated read" on "public"."growth_signals";

drop policy "authenticated read" on "public"."owners";

drop policy "authenticated read" on "public"."practice_providers";

drop policy "authenticated read" on "public"."practice_technologies";

drop policy "authenticated read" on "public"."practices";

drop policy "authenticated read" on "public"."providers";

drop policy "authenticated read" on "public"."review_snapshots";

drop policy "authenticated read" on "public"."sources";

drop policy "authenticated read" on "public"."technologies";

drop view if exists "public"."practice_overview";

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



  create policy "public read"
  on "public"."dsos"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."field_provenance"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."growth_signals"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."owners"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."practice_providers"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."practice_technologies"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."practices"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."providers"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."review_snapshots"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."sources"
  as permissive
  for select
  to anon, authenticated
using (true);



  create policy "public read"
  on "public"."technologies"
  as permissive
  for select
  to anon, authenticated
using (true);



