'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Logout01Icon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from '@hugeicons-pro/core-stroke-standard';
import {
  AiSearch02Icon,
  CrownIcon,
  KanbanIcon,
} from '@hugeicons-pro/core-twotone-rounded';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

import { useSignOut } from '@kit/supabase/hooks/use-sign-out';
import type { JWTUserData } from '@kit/supabase/types';
import { Button } from '@kit/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@kit/ui/shadcn-sidebar';
import { toast } from '@kit/ui/sonner';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import pathsConfig from '~/config/paths.config';

/**
 * The super admin area's sidebar: the app sidebar's shape (16rem, 18px
 * twotone glyphs, the user block in the footer) carrying the admin gold:
 * the header names the area with a gold crown, and the selected page is the
 * gold tint.
 */

interface AdminNavItem {
  label: string;
  href: string;
  icon: IconSvgElement;
}

/** Each heading is the sidebar's small uppercase label, never folding. */
const SECTIONS: { label: string; items: AdminNavItem[] }[] = [
  {
    label: 'Data',
    items: [
      {
        label: 'Research',
        href: pathsConfig.app.adminResearch,
        icon: AiSearch02Icon,
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        label: 'Dev Tracker',
        href: pathsConfig.app.adminDevTracker,
        icon: KanbanIcon,
      },
    ],
  },
];

// Selected: the gold tint, the label at its normal weight; hover stays the
// neutral sidebar accent.
const activeGold =
  'data-[active=true]:bg-admin-gold/15 data-[active=true]:hover:bg-admin-gold/20 data-[active=true]:font-normal';

const navIconSize = '[&>svg]:size-4.5';

export function AdminSidebar({ user }: { user: JWTUserData }) {
  const pathname = usePathname();
  const signOut = useSignOut();
  const { open, isMobile, toggleSidebar, setOpenMobile } = useSidebar();

  function closeMobile() {
    if (isMobile) setOpenMobile(false);
  }

  // Signing out ends this browser's session; the auth listener
  // (`AuthProvider`) then leaves the admin area with a full page load.
  function requestSignOut() {
    void signOut
      .mutateAsync()
      .then(({ error }) => {
        if (error) toast.error(error.message);
      })
      .catch((error: unknown) => {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : "You weren't signed out.",
        );
      });
  }

  const trigger = (
    <Button
      data-sidebar="trigger"
      data-test="admin-sidebar-toggle"
      variant="ghost"
      size="icon"
      className="h-7 w-7 shrink-0 cursor-pointer"
      onClick={toggleSidebar}
    >
      <HugeiconsIcon
        icon={
          isMobile ? MenuIcon : open ? PanelLeftOpenIcon : PanelLeftCloseIcon
        }
        size={16}
        strokeWidth={1.5}
      />
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-(--app-header-h) justify-center">
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center justify-between gap-0.5">
            {open || isMobile ? (
              <>
                <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                  <HugeiconsIcon
                    icon={CrownIcon}
                    size={20}
                    className="text-admin-gold shrink-0"
                    secondaryColor="currentColor"
                  />
                  <span className="truncate text-sm font-semibold">
                    Super Admin
                  </span>
                </div>
                {trigger}
              </>
            ) : (
              <div className="flex w-full justify-center">{trigger}</div>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="mt-2 gap-1 overflow-y-auto">
        {SECTIONS.map((section) => (
          <SidebarGroup key={section.label} className="px-2 py-1">
            <SidebarGroupLabel className="h-7 font-semibold tracking-wider uppercase">
              {section.label}
            </SidebarGroupLabel>
            <SidebarMenu>
              {section.items.map((item) => {
                // The match needs the slash, so an item never lights on a
                // sibling whose path only starts with its own.
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      className={cn(navIconSize, activeGold)}
                    >
                      <Link
                        href={item.href}
                        onClick={closeMobile}
                        className="cursor-pointer"
                      >
                        <HugeiconsIcon
                          icon={item.icon}
                          className={active ? 'text-admin-gold' : undefined}
                          secondaryColor="currentColor"
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t">
        <SidebarMenu>
          {/* Who is signed in; folded away with the sidebar. */}
          <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
            <p
              className="text-muted-foreground truncate px-2 py-1 text-sm"
              title={user.email}
              data-test="admin-user-email"
            >
              {user.email}
            </p>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Sign Out"
              className={cn(navIconSize, 'cursor-pointer')}
              disabled={signOut.isPending}
              onClick={requestSignOut}
              data-test="admin-sign-out"
            >
              <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.5} />
              <span className="truncate">
                <Trans i18nKey="auth:signOut" />
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
