import { Trans } from '@kit/ui/trans';

import { SitePageTitle } from '../../_components/site-page';

/**
 * The market map's frame: a scrolling panel beside a map that fills the rest
 * of the viewport under the site header. Below `lg` the map sits on top and
 * the page scrolls as one.
 */
export function MarketLayout({
  panel,
  map,
}: {
  panel: React.ReactNode;
  map: React.ReactNode;
}) {
  return (
    <div
      className={
        'flex flex-1 flex-col lg:h-[calc(100dvh-var(--site-header-h))] lg:flex-none lg:flex-row'
      }
    >
      <section
        className={
          'bg-background order-last flex flex-col gap-6 p-6 lg:order-first lg:w-[34rem] lg:shrink-0 lg:overflow-y-auto lg:border-r xl:w-[36rem]'
        }
      >
        {panel}
      </section>

      <div className={'h-[60dvh] min-h-96 lg:h-auto lg:min-w-0 lg:flex-1'}>
        {map}
      </div>
    </div>
  );
}

/** The static title block: paints before any data arrives. */
export function MarketTitle() {
  return (
    <SitePageTitle
      title={<Trans i18nKey={'market:title'} />}
      description={<Trans i18nKey={'market:description'} />}
    />
  );
}
