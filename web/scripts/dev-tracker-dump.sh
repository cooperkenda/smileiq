#!/bin/sh
# Saves the local Dev Tracker tickets to supabase/seeds/95-dev-tickets.sql so a
# local `supabase db reset` brings them back. `pnpm supabase:reset` runs this
# first. Local only: until the tracker lives in production, the local database
# is the only copy of the tickets, and a reset empties it.
#
# The seed file is rewritten whole each time. Each ticket is one line, and
# `on conflict do nothing` makes it safe to run twice.
set -eu

container=supabase_db_smileiq
out="$(cd "$(dirname "$0")/../.." && pwd)/supabase/seeds/95-dev-tickets.sql"

if ! docker exec "$container" pg_isready -U postgres >/dev/null 2>&1; then
  echo "Local database is not running; tickets not saved (nothing to lose)."
  exit 0
fi

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

{
  echo "-- Local Dev Tracker tickets, saved by web/scripts/dev-tracker-dump.sh."
  echo "-- Do not edit by hand and never run against production."
  docker exec "$container" psql -U postgres -At -v ON_ERROR_STOP=1 -c "
    select 'insert into public.dev_tickets select * from jsonb_populate_record(null::public.dev_tickets, '
           || quote_literal(to_jsonb(t)::text)
           || '::jsonb) on conflict (id) do nothing;'
      from public.dev_tickets t
     order by t.num, t.id;"
} > "$tmp"

count="$(grep -c '^insert into public.dev_tickets' "$tmp" || true)"
mv "$tmp" "$out"
trap - EXIT
echo "Saved $count Dev Tracker tickets to supabase/seeds/95-dev-tickets.sql"
