import 'server-only';

import { notFound } from 'next/navigation';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { type DevTicket, readFollowUps } from '../dev-tracker';

/** Postgres `insufficient_privilege`: `kit.require_dev_tracker_owner`
 * raises it for anyone who is not an active super admin. */
const NOT_A_SUPER_ADMIN = '42501';

/**
 * The Dev Tracker's read: every ticket, for an active super admin. The
 * database decides who that is (`kit.require_dev_tracker_owner`,
 * 30-dev-tracker.sql); anyone it refuses gets the 404, as from the page's
 * `AdminGuard`.
 */
export async function loadDevTickets(): Promise<DevTicket[]> {
  const { data, error } =
    await getSupabaseServerClient().rpc('admin_dev_tickets');
  if (error?.code === NOT_A_SUPER_ADMIN) notFound();
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    follow_ups: readFollowUps(row.follow_ups),
  }));
}
