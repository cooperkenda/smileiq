import { TooltipProvider } from '@kit/ui/tooltip';

import { SiteFooter } from './_components/site-footer';
import { SiteFooterSlot } from './_components/site-footer-slot';
import { SiteHeader } from './_components/site-header';

/**
 * The public site's shell: the sticky header, the page, the footer. `main`
 * carries no width or padding, and it is a flex column that fills the rest
 * of the viewport, so a page can be full-bleed (a map sized
 * `calc(100dvh - var(--site-header-h))`) or wrap itself in `SitePage`.
 */
export default function SiteLayout({ children }: React.PropsWithChildren) {
  return (
    <TooltipProvider delayDuration={150}>
      <div className={'flex min-h-dvh flex-col'}>
        <SiteHeader />

        <main className={'flex flex-1 flex-col'}>{children}</main>

        <SiteFooterSlot>
          <SiteFooter />
        </SiteFooterSlot>
      </div>
    </TooltipProvider>
  );
}
