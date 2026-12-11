import { Suspense } from 'react';

import { ExplorerSkeleton } from '~/(site)/practices/_components/explorer-skeleton';
import { PracticesExplorer } from '~/(site)/practices/_components/practices-explorer';
import {
  parseExplorerViewState,
  parsePracticeFilters,
} from '~/(site)/practices/_lib/practice-filters';
import {
  loadPracticeFacets,
  loadPracticePoints,
} from '~/(site)/practices/_lib/server/practices.loader';
import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

type SearchParams = Record<string, string | string[] | undefined>;

interface PracticesPageProps {
  searchParams: Promise<SearchParams>;
}

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();

  return {
    title: i18n.t('practices:title'),
    description: i18n.t('practices:description'),
  };
};

/**
 * The practices explorer: every practice matching the filters in the URL,
 * as a table, a map or both. The skeleton paints at once and the explorer
 * streams in behind it; a later filter change swaps the data in place
 * without the skeleton.
 */
function PracticesPage({ searchParams }: PracticesPageProps) {
  return (
    <Suspense fallback={<ExplorerSkeleton />}>
      <PracticesExplorerData searchParams={searchParams} />
    </Suspense>
  );
}

async function PracticesExplorerData({ searchParams }: PracticesPageProps) {
  const raw = await searchParams;
  const filters = parsePracticeFilters(raw);

  const [result, facets] = await Promise.all([
    loadPracticePoints(filters),
    loadPracticeFacets(filters),
  ]);

  return (
    <PracticesExplorer
      result={result}
      facets={facets}
      filters={filters}
      viewState={parseExplorerViewState(raw)}
    />
  );
}

export default withI18n(PracticesPage);
