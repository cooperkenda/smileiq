import { Suspense } from 'react';

import { Trans } from '@kit/ui/trans';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

import { SitePage } from '../_components/site-page';
import { MarketExplorer } from './_components/market-explorer';
import { MarketTitle } from './_components/market-layout';
import { MarketSkeleton } from './_components/market-skeleton';
import { MARKETS, resolveMarket } from './_lib/markets';
import { loadTrackedPractices } from './_lib/server/market.loader';

interface MarketPageProps {
  searchParams: Promise<{ m?: string | string[] }>;
}

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();

  return { title: i18n.t('market:title') };
};

/**
 * The market map: dental clinics against the residents around them, by small
 * census area. The frame and title paint at once; the market's practices
 * stream in behind the skeleton, and the census areas and clinics load in
 * the browser from static files.
 */
function MarketPage({ searchParams }: MarketPageProps) {
  if (MARKETS.length === 0) {
    return (
      <SitePage>
        <MarketTitle />

        <p className={'text-muted-foreground text-sm'}>
          <Trans i18nKey={'market:empty'} />
        </p>
      </SitePage>
    );
  }

  return (
    <Suspense fallback={<MarketSkeleton />}>
      <Market searchParams={searchParams} />
    </Suspense>
  );
}

async function Market({ searchParams }: MarketPageProps) {
  const { m } = await searchParams;
  const market = resolveMarket(Array.isArray(m) ? m[0] : m);

  if (!market) return null;

  const tracked = await loadTrackedPractices(market.slug);

  return (
    <MarketExplorer
      // Remount on a market change so no state from the last market leaks in.
      key={market.slug}
      markets={MARKETS.map(({ slug, name }) => ({ slug, name }))}
      market={market}
      tracked={tracked}
    />
  );
}

export default withI18n(MarketPage);
