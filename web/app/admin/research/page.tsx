import { AdminGuard } from '@kit/admin/components/admin-guard';

import { ResearchBoard } from './_components/research-board';
import { loadResearchRuns } from './_lib/server/research.loader';

export const metadata = { title: 'Research' };

/**
 * The AI research assistant's admin page: start research on a practice and
 * see past runs. For an active super admin: anyone else gets a 404, and
 * the database refuses them too (31-research-admin.sql). Runs are written
 * by the research-practice edge function with its service role.
 */
async function AdminResearchPage() {
  const runs = await loadResearchRuns();
  return <ResearchBoard runs={runs} />;
}

export default AdminGuard(AdminResearchPage);
