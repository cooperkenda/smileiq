/*
 * -------------------------------------------------------
 * Section: Super Admin
 * We create the functions to enforce super admin access
 *
 * SmileIQ has no accounts or teams. A super admin is an auth user whose
 * app_metadata holds "role": "super-admin". app_metadata is written only
 * with the service role (the auth admin API, or SQL on auth.users), never
 * by the user. There is no email allow-list and no multi-factor step-up
 * (the reference repo dropped its aal2 requirement on 2026-10-12).
 * -------------------------------------------------------
 */

/*
* public.is_super_admin
* Check if the user is a super admin: the 'super-admin' role in the
* app_metadata of their token.
*/
create
    or replace function public.is_super_admin() returns boolean
    set
        search_path = '' as
$$
declare
    is_super_admin boolean;
begin
    select (auth.jwt() ->> 'app_metadata')::jsonb ->> 'role' = 'super-admin'
      into is_super_admin;

    return coalesce(is_super_admin, false);
end
$$ language plpgsql;

-- Grant access to the function to authenticated users
grant execute on function public.is_super_admin() to authenticated;

/*
 * Whether the caller is a super admin NOW: the role in their token AND
 * still on their auth user. A removed super admin's token keeps the role
 * until it refreshes; this closes the admin pages to them at once, and a
 * new one waits for a fresh sign in (the token must carry the role too).
 */
create or replace function public.is_active_super_admin () returns boolean
language sql
stable
security definer
set
  search_path = '' as $$
  select public.is_super_admin ()
    and exists (
      select 1
      from auth.users u
      where u.id = (select auth.uid ())
        and u.raw_app_meta_data ->> 'role' = 'super-admin'
    );
$$;

comment on function public.is_active_super_admin () is 'The caller is a super admin in their token and on their auth user (the admin pages'' gate)';

revoke all on function public.is_active_super_admin () from public, anon;

grant execute on function public.is_active_super_admin () to authenticated;

-- Raises for anyone who is not an active super admin.
create or replace function kit.require_super_admin () returns void
language plpgsql
stable
security definer
set
  search_path = '' as $$
begin
  if not public.is_active_super_admin () then
    raise exception 'Only super admins can see this.'
      using errcode = '42501';
  end if;
end;
$$;

revoke all on function kit.require_super_admin () from public, anon, authenticated;
