/*
 * -------------------------------------------------------
 * Section: Views
 * Cross-entity read models. Defined after every table they read:
 * practices, owners, dsos, technologies, practice_technologies.
 * -------------------------------------------------------
 */

-- practice_overview: a practice with its owner / DSO names and current PMS.
-- security_invoker: the view reads with the caller's own grants and RLS
-- (as its owner it would skip the tables' RLS).
create or replace view
  public.practice_overview
with
  (security_invoker = true) as
select
  p.id,
  p.slug,
  p.name,
  p.city,
  p.state,
  p.ownership_type,
  p.status,
  o.name as owner_name,
  d.name as dso_name,
  (
    select t.name
    from public.practice_technologies pt
    join public.technologies t on t.id = pt.technology_id
    where pt.practice_id = p.id and t.category = 'pms' and pt.is_current
    order by pt.last_detected_at desc nulls last
    limit 1
  ) as current_pms,
  p.last_verified_at
from public.practices p
left join public.owners o on o.id = p.owner_id
left join public.dsos d on d.id = p.dso_id;

comment on view public.practice_overview is 'A practice with its owner and DSO names and its current practice management system';

revoke all on public.practice_overview from public, anon, authenticated, service_role;

grant select on public.practice_overview to anon, authenticated, service_role;
