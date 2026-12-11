import { Trans } from '@kit/ui/trans';

import { AppLogo } from '~/components/app-logo';
import siteNavigationConfig from '~/config/site-navigation.config';

import { SiteNavLink } from './site-nav-link';

const NAV_LABEL_ID = 'site-nav-label';

/**
 * The public site's header: the wordmark and the navigation
 * (`config/site-navigation.config.ts`). Sticky, solid and exactly
 * `--site-header-h` tall, border included, so a page under it can size
 * itself as `calc(100dvh - var(--site-header-h))`. `z-40`: above every
 * sticky page layer, below portaled overlays.
 *
 * Deliberately not async: the layout must never suspend, or the root
 * `loading.tsx` would flash before every page.
 */
export function SiteHeader() {
  return (
    <header
      className={
        'bg-background sticky top-0 z-40 h-(--site-header-h) shrink-0 border-b'
      }
    >
      <div className={'container flex h-full items-center gap-4'}>
        <AppLogo
          className={
            'hover:text-primary/80 shrink-0 cursor-pointer transition-colors'
          }
        />

        {/* The entries scroll sideways inside their own box on a narrow
            screen, with no scrollbar, and never widen the page. */}
        <nav
          aria-labelledby={NAV_LABEL_ID}
          className={
            'flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden'
          }
        >
          <span id={NAV_LABEL_ID} className={'sr-only'}>
            <Trans i18nKey={'site:nav.ariaLabel'} />
          </span>

          {siteNavigationConfig.map((item) => (
            <SiteNavLink key={item.path} path={item.path} end={item.end}>
              <Trans i18nKey={item.label} />
            </SiteNavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
