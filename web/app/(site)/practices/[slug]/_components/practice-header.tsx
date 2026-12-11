import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import type { Database } from '~/lib/database.types';
import {
  formatCityProvince,
  formatDate,
  formatVerified,
  titleCase,
} from '~/lib/format';

import { OwnershipLabel } from '../../../_components/ownership-label';
import { PracticeFavicon } from '../../../_components/practice-favicon';
import { SITE_PAGE_TITLE_CLASS } from '../../../_components/site-page';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

type PracticeStatus = Database['public']['Enums']['practice_status'];

/** The status badge's dot: only states that differ get one. */
const STATUS_DOT_CLASS: Record<PracticeStatus, string | false> = {
  active: 'bg-brand-success',
  inactive: 'bg-muted-foreground',
  closed: 'bg-destructive',
  unknown: false,
};

/**
 * The profile's title block: favicon, name, the ownership, status and
 * accepting-patients badges, the trading name, then the city and province
 * with the last verified and last crawled dates.
 */
export function PracticeHeader({ practice }: { practice: PracticeProfile }) {
  const location = formatCityProvince(practice.city, practice.state);

  return (
    <header className={'flex flex-col gap-2'}>
      <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
        <div className={'flex min-w-0 items-center gap-2'}>
          <PracticeFavicon
            domain={practice.domain ?? practice.website}
            size={28}
          />

          <h1 className={SITE_PAGE_TITLE_CLASS}>{practice.name}</h1>
        </div>

        <div className={'flex flex-wrap items-center gap-2'}>
          <Badge variant={'neutral'}>
            <OwnershipLabel type={practice.ownership_type} />
          </Badge>

          <Badge variant={'neutral'} dot={STATUS_DOT_CLASS[practice.status]}>
            {titleCase(practice.status)}
          </Badge>

          {practice.accepting_new_patients != null ? (
            <Badge
              variant={
                practice.accepting_new_patients ? 'success' : 'destructive'
              }
            >
              <Trans
                i18nKey={
                  practice.accepting_new_patients
                    ? 'practice:header.accepting'
                    : 'practice:header.notAccepting'
                }
              />
            </Badge>
          ) : null}
        </div>
      </div>

      {practice.dba && practice.dba !== practice.name ? (
        <p className={'text-muted-foreground text-sm'}>
          <Trans
            i18nKey={'practice:header.doingBusinessAs'}
            values={{ name: practice.dba }}
          />
        </p>
      ) : null}

      {/* One line from `sm`, with dots between the parts; stacked on a
          phone, where a dot would dangle at the end of a wrapped line. */}
      <p
        className={
          'text-muted-foreground flex flex-col gap-x-2 gap-y-1 text-sm sm:flex-row sm:flex-wrap sm:items-center'
        }
      >
        {location ? (
          <>
            <span>{location}</span>
            <MetaDot />
          </>
        ) : null}

        <span>
          <Trans
            i18nKey={'practice:header.lastVerified'}
            values={{ date: formatVerified(practice.last_verified_at) }}
          />
        </span>

        {practice.last_crawled_at ? (
          <>
            <MetaDot />
            <span>
              <Trans
                i18nKey={'practice:header.lastCrawled'}
                values={{ date: formatDate(practice.last_crawled_at) }}
              />
            </span>
          </>
        ) : null}
      </p>
    </header>
  );
}

function MetaDot() {
  return (
    <span aria-hidden className={'hidden sm:inline'}>
      ·
    </span>
  );
}
