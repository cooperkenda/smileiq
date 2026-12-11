import {
  Building03Icon,
  HierarchySquare01Icon,
  Location01Icon,
  Stethoscope02Icon,
} from '@hugeicons-pro/core-stroke-standard';

import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import { formatNumber, provinceName } from '~/lib/format';

import { DistributionBars } from '../../_components/distribution-bars';
import { SectionCard, SectionEmpty } from '../../_components/section-card';
import { loadOverviewStats } from '../_lib/server/overview-stats.loader';
import { StatCard } from './stat-card';

/**
 * The overview's data: four counts, coverage by province (each bar links to
 * the practices list filtered to that province) with the independent / DSO
 * split, and the PMS distribution.
 */
export async function OverviewStats() {
  const stats = await loadOverviewStats();

  return (
    <div className={'flex flex-col gap-6'}>
      <div className={'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
        <StatCard
          icon={Building03Icon}
          label={<Trans i18nKey={'site:overview.stats.practices'} />}
          value={formatNumber(stats.practices)}
          href={'/practices'}
        />
        <StatCard
          icon={HierarchySquare01Icon}
          label={<Trans i18nKey={'site:overview.stats.dsos'} />}
          value={formatNumber(stats.dsos)}
          href={'/dsos'}
        />
        <StatCard
          icon={Stethoscope02Icon}
          label={<Trans i18nKey={'site:overview.stats.providers'} />}
          value={formatNumber(stats.providers)}
        />
        <StatCard
          icon={Location01Icon}
          label={<Trans i18nKey={'site:overview.stats.provinces'} />}
          value={formatNumber(stats.coverage.length)}
        />
      </div>

      <div className={'grid gap-4 lg:grid-cols-2'}>
        <SectionCard
          title={<Trans i18nKey={'site:overview.coverageTitle'} />}
          description={
            <span className={'tabular-nums'}>
              <Trans
                i18nKey={'site:overview.ownershipSplit'}
                values={{
                  independents: formatNumber(stats.independents),
                  dsoOwned: formatNumber(stats.dsoOwned),
                }}
              />
            </span>
          }
        >
          {stats.coverage.length === 0 ? (
            <SectionEmpty>
              <Trans i18nKey={'site:overview.coverageEmpty'} />
            </SectionEmpty>
          ) : (
            <DistributionBars
              total={stats.practices}
              rows={stats.coverage.map((row) => ({
                key: row.state ?? 'unknown',
                label: row.state ? (
                  provinceName(row.state)
                ) : (
                  <Trans i18nKey={'site:overview.unknownProvince'} />
                ),
                count: row.count,
                href: row.state
                  ? `/practices?state=${encodeURIComponent(row.state)}`
                  : undefined,
              }))}
            />
          )}
        </SectionCard>

        <SectionCard
          title={<Trans i18nKey={'site:overview.pmsTitle'} />}
          description={<Trans i18nKey={'site:overview.pmsDescription'} />}
        >
          {stats.pms.length === 0 ? (
            <SectionEmpty>
              <Trans
                i18nKey={'site:overview.pmsEmpty'}
                components={{ code: <code className={'text-xs'} /> }}
              />
            </SectionEmpty>
          ) : (
            <ul className={'flex flex-wrap gap-2'}>
              {stats.pms.map((row) => (
                <li key={row.name}>
                  <Badge variant={'neutral'}>
                    {row.name}
                    <span className={'text-muted-foreground tabular-nums'}>
                      {formatNumber(row.count)}
                    </span>
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
