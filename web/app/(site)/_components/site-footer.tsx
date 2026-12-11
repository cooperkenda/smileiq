import { Trans } from '@kit/ui/trans';

import appConfig from '~/config/app.config';

export function SiteFooter() {
  return (
    <footer className={'shrink-0 border-t'}>
      <div
        className={
          'text-muted-foreground container flex items-center justify-center gap-2 py-6 text-xs'
        }
      >
        <span className={'text-foreground font-medium'}>{appConfig.name}</span>
        <span aria-hidden>·</span>
        <Trans i18nKey={'site:footer.tagline'} />
      </div>
    </footer>
  );
}
