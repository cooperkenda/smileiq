import { AdminGuard } from '@kit/admin/components/admin-guard';

import { DevTrackerBoard } from './_components/dev-tracker-board';
import { loadDevTickets } from './_lib/server/dev-tracker.loader';

export const metadata = { title: 'Dev Tracker' };

/**
 * The Dev Tracker: every change Cooper asks for, as a ticket. For an active
 * super admin: anyone else gets a 404, and the database refuses them too
 * (30-dev-tracker.sql). Claude logs tickets through the service role
 * functions `dev_tracker_save` / `dev_tracker_reply`.
 */
async function AdminDevTrackerPage() {
  const tickets = await loadDevTickets();
  return <DevTrackerBoard tickets={tickets} />;
}

export default AdminGuard(AdminDevTrackerPage);
