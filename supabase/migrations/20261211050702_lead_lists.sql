-- Lead lists (schemas/40-lead-lists.sql): public.lists and
-- public.list_practices, a signed-in user's own named lists of practices.
--
-- Started from `supabase db diff -f lead_lists` and checked against it: the
-- diff proposed only these two tables (nothing dropped, nothing recreated).
-- The body below is the schema file as written, because the diff leaves out
-- what matters most here: the revokes on the new tables (a table made by a
-- migration starts with Supabase's default full grants to anon and
-- authenticated) and the table comments.
--
-- Depends on 20261211043021_database_conventions.sql
-- (public.trigger_set_timestamps()) and on public.practices.

-- =======================================================
-- schemas/40-lead-lists.sql
-- =======================================================
/*
 * -------------------------------------------------------
 * Section: Lead lists
 * A signed-in user saves practices into named lists, opens a list and
 * exports it. A list belongs to one user (auth.users): there are no teams
 * and no sharing. Each user reads and writes only their own lists and the
 * rows in them (the policies below); `anon` holds no grant at all, and the
 * service role keeps full access.
 * -------------------------------------------------------
 */

-- lists: one named list of practices, owned by one user.
create table if not exists
  public.lists (
    id uuid primary key default gen_random_uuid(),
    -- The owner. Filled in from the caller's token, so the app never sends it.
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    -- 1 to 80 characters once trimmed.
    name text not null check (char_length(btrim(name)) between 1 and 80),
    description text check (char_length(description) <= 500),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

comment on table public.lists is 'Lead lists: a user''s named lists of practices. Each user sees only their own.';

-- A user cannot hold two lists with the same name, whatever the letter case.
create unique index if not exists lists_user_id_lower_name_key on public.lists (user_id, lower(name));

create index if not exists lists_user_id_idx on public.lists (user_id);

create trigger lists_set_timestamps
before insert or update on public.lists
for each row execute function public.trigger_set_timestamps();

-- RLS(lists)
alter table public.lists enable row level security;

revoke all on table public.lists from public, anon, authenticated, service_role;

grant select, insert, update, delete on table public.lists to authenticated;

grant all on table public.lists to service_role;

-- SELECT(lists): a user reads their own lists
create policy "lists_read" on public.lists for select
  to authenticated using (user_id = (select auth.uid()));

-- INSERT(lists): a user creates lists for themselves only
create policy "lists_insert" on public.lists for insert
  to authenticated with check (user_id = (select auth.uid()));

-- UPDATE(lists): a user changes their own lists, and cannot hand one to
-- another user
create policy "lists_update" on public.lists for update
  to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- DELETE(lists): a user deletes their own lists
create policy "lists_delete" on public.lists for delete
  to authenticated using (user_id = (select auth.uid()));

-- list_practices: the practices saved in a list, one row per practice.
create table if not exists
  public.list_practices (
    list_id uuid not null references public.lists (id) on delete cascade,
    practice_id uuid not null references public.practices (id) on delete cascade,
    note text check (char_length(note) <= 500),
    added_at timestamptz not null default now(),
    primary key (list_id, practice_id)
  );

comment on table public.list_practices is 'The practices saved in a lead list. Readable and writable only by the list''s owner.';

create index if not exists list_practices_practice_id_idx on public.list_practices (practice_id);

-- No timestamp trigger: the table has added_at only.

-- RLS(list_practices)
alter table public.list_practices enable row level security;

revoke all on table public.list_practices from public, anon, authenticated, service_role;

grant select, insert, update, delete on table public.list_practices to authenticated;

grant all on table public.list_practices to service_role;

-- Every policy asks the same question: is the parent list the caller's?
-- The subquery reads public.lists under its own RLS, so another user's
-- list is never found.

-- SELECT(list_practices): the rows of the user's own lists
create policy "list_practices_read" on public.list_practices for select
  to authenticated using (
    exists (
      select 1
      from public.lists l
      where l.id = list_practices.list_id
        and l.user_id = (select auth.uid())
    )
  );

-- INSERT(list_practices): into the user's own lists only
create policy "list_practices_insert" on public.list_practices for insert
  to authenticated with check (
    exists (
      select 1
      from public.lists l
      where l.id = list_practices.list_id
        and l.user_id = (select auth.uid())
    )
  );

-- UPDATE(list_practices): rows of the user's own lists, and a row cannot
-- be moved into another user's list
create policy "list_practices_update" on public.list_practices for update
  to authenticated using (
    exists (
      select 1
      from public.lists l
      where l.id = list_practices.list_id
        and l.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.lists l
      where l.id = list_practices.list_id
        and l.user_id = (select auth.uid())
    )
  );

-- DELETE(list_practices): rows of the user's own lists
create policy "list_practices_delete" on public.list_practices for delete
  to authenticated using (
    exists (
      select 1
      from public.lists l
      where l.id = list_practices.list_id
        and l.user_id = (select auth.uid())
    )
  );
