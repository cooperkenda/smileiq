import { cookies } from 'next/headers';

import { AdminGuard } from '@kit/admin/components/admin-guard';
import { Page, PageNavigation } from '@kit/ui/page';
import { SidebarProvider } from '@kit/ui/shadcn-sidebar';

import { AdminHeader } from '~/admin/_components/admin-header';
import { AdminSidebar } from '~/admin/_components/admin-sidebar';
import appConfig from '~/config/app.config';
import { withI18n } from '~/lib/i18n/with-i18n';
import { requireUserInServerComponent } from '~/lib/server/require-user-in-server-component';

// A plain string title would drop the root title template for every admin
// page, so the template is restated here.
export const metadata = {
  title: {
    default: `Super Admin`,
    template: `%s | ${appConfig.name}`,
  },
};

export const dynamic = 'force-dynamic';

/**
 * The super admin area: the app shell (the 16rem sidebar, the app bar, the
 * muted page) with the admin gold. Guarded here and on every page
 * (`AdminGuard`), in the proxy, and again in every RPC the pages call.
 */
async function AdminLayout({ children }: React.PropsWithChildren) {
  const [cookieStore, user] = await Promise.all([
    cookies(),
    requireUserInServerComponent(),
  ]);

  // The sidebar writes its state before the toggle lands, so the cookie
  // reads inverted.
  const sidebarCookie = cookieStore.get('sidebar:state');
  const open = sidebarCookie ? sidebarCookie.value === 'false' : true;

  return (
    <SidebarProvider
      defaultOpen={open}
      style={{ '--sidebar-width': '16rem' } as React.CSSProperties}
    >
      <Page
        style={'sidebar'}
        contentContainerClassName="mx-auto flex min-h-screen w-full min-w-0 flex-1 flex-col bg-muted"
      >
        <PageNavigation>
          <AdminSidebar user={user} />
        </PageNavigation>
        {/* One child: Page keeps only the last non-navigation child. */}
        <>
          <AdminHeader />
          {/* No top padding: the title block brings its own 24px above. */}
          <div className="px-6 pb-4 lg:px-6 lg:pb-8">{children}</div>
        </>
      </Page>
    </SidebarProvider>
  );
}

export default withI18n(AdminGuard(AdminLayout));
