/*
 * -------------------------------------------------------
 * Section: Shared trigger functions
 * Functions every table file can use. SmileIQ has no config table (the
 * reference repo keeps its feature flags here); this file holds the
 * shared timestamp trigger only.
 * -------------------------------------------------------
 */

-- Automatically set timestamps on tables when a row is inserted or updated
create
or replace function public.trigger_set_timestamps () returns trigger
set
  search_path = '' as $$
begin
    if TG_OP = 'INSERT' then
        new.created_at = now();

        new.updated_at = now();

    else
        new.updated_at = now();

        new.created_at = old.created_at;

    end if;

    return NEW;

end
$$ language plpgsql;
