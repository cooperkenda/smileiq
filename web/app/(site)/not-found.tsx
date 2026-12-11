import Link from 'next/link';

import { SearchRemoveIcon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

import { SITE_PAGE_TITLE_CLASS, SitePage } from './_components/site-page';

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();

  return { title: i18n.t('site:notFound.title') };
};

/**
 * An unknown practice or DSO (`notFound()` in a profile), inside the site
 * shell, with ways back to both lists.
 */
function SiteNotFound() {
  return (
    <SitePage
      className={'items-center justify-center gap-4 py-24 text-center lg:py-24'}
    >
      <span
        aria-hidden
        className={
          'bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full border'
        }
      >
        <HugeiconsIcon icon={SearchRemoveIcon} size={20} strokeWidth={1.5} />
      </span>

      <div className={'flex flex-col gap-2'}>
        <h1 className={SITE_PAGE_TITLE_CLASS}>
          <Trans i18nKey={'site:notFound.title'} />
        </h1>

        <p className={'text-muted-foreground text-sm'}>
          <Trans i18nKey={'site:notFound.description'} />
        </p>
      </div>

      <div className={'flex flex-wrap justify-center gap-2'}>
        <Button asChild variant={'outline'}>
          <Link href={'/practices'} data-test={'not-found-practices-link'}>
            <Trans i18nKey={'site:notFound.browsePractices'} />
          </Link>
        </Button>

        <Button asChild variant={'outline'}>
          <Link href={'/dsos'} data-test={'not-found-dsos-link'}>
            <Trans i18nKey={'site:notFound.browseDsos'} />
          </Link>
        </Button>
      </div>
    </SitePage>
  );
}

export default withI18n(SiteNotFound);
