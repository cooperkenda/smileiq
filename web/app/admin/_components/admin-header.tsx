'use client';

import { MenuIcon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@kit/ui/button';
import { useSidebar } from '@kit/ui/shadcn-sidebar';

import { AppLogo } from '~/components/app-logo';

/**
 * The super admin area's app bar: the app header's height, the wordmark
 * (it leaves for the home page) and the phone burger. The gold sidebar says
 * where you are.
 */
export function AdminHeader() {
  const { toggleSidebar } = useSidebar();

  return (
    <header className="bg-background sticky top-0 z-40 flex h-(--app-header-h) shrink-0 items-center gap-3 border-b px-2 lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="flex shrink-0 cursor-pointer lg:hidden"
        onClick={toggleSidebar}
        data-test="admin-sidebar-toggle-mobile"
      >
        <HugeiconsIcon icon={MenuIcon} size={18} strokeWidth={1.5} />
        <span className="sr-only">Toggle Sidebar</span>
      </Button>

      <AppLogo className="hover:text-primary/80 transition-colors" />
    </header>
  );
}
