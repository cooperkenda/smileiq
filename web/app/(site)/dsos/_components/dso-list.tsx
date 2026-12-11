import Link from 'next/link';

import { HierarchySquare01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Badge } from '@kit/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@kit/ui/card';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { formatCityProvince, formatNumber } from '~/lib/format';

import { type DsoListRow, loadDsos } from '../_lib/server/dsos.loader';

export const DSO_GRID_CLASS = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

/** Every DSO as a card: name, headquarters, member count, ownership model. */
export async function DsoList() {
  const dsos = await loadDsos();

  if (dsos.length === 0) {
    return (
      <div
        className={
          'text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm'
        }
      >
        <Trans i18nKey={'dsos:empty'} />
      </div>
    );
  }

  return (
    <ul className={DSO_GRID_CLASS}>
      {dsos.map((dso) => (
        <li key={dso.id}>
          {dso.slug ? (
            <Link
              href={`/dsos/${dso.slug}`}
              className={
                'group focus-visible:ring-ring block h-full cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:outline-hidden'
              }
              data-test={'dso-card-link'}
            >
              <DsoCard dso={dso} linked />
            </Link>
          ) : (
            <DsoCard dso={dso} />
          )}
        </li>
      ))}
    </ul>
  );
}

function DsoCard({ dso, linked }: { dso: DsoListRow; linked?: boolean }) {
  const headquarters = formatCityProvince(
    dso.headquarters_city,
    dso.headquarters_state,
  );

  return (
    <Card
      className={cn(
        'h-full',
        linked && 'group-hover:border-foreground/30 transition-colors',
      )}
    >
      <CardHeader>
        <CardTitle className={'flex items-center gap-2 text-base'}>
          <HugeiconsIcon
            icon={HierarchySquare01Icon}
            size={16}
            strokeWidth={1.5}
            className={'text-muted-foreground shrink-0'}
            aria-hidden
          />
          {dso.name}
        </CardTitle>

        <CardDescription>
          {headquarters || <Trans i18nKey={'dsos:headquartersUnknown'} />}
        </CardDescription>
      </CardHeader>

      <CardContent className={'flex items-center justify-between gap-4'}>
        <Badge variant={'neutral'} className={'tabular-nums'}>
          <Trans
            i18nKey={'dsos:practiceCount'}
            count={dso.memberCount}
            values={{ formatted: formatNumber(dso.memberCount) }}
          />
        </Badge>

        {dso.ownership_model ? (
          <span className={'text-muted-foreground text-xs'}>
            {dso.ownership_model}
          </span>
        ) : null}
      </CardContent>
    </Card>
  );
}
