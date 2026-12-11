import { redirect } from 'next/navigation';

import pathsConfig from '~/config/paths.config';

/** `/admin` opens on the Dev Tracker, the area's one page. */
export default function AdminIndexPage() {
  redirect(pathsConfig.app.adminDevTracker);
}
