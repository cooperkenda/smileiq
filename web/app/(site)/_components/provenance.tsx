import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { EMPTY_VALUE, formatDate } from '~/lib/format';

import { externalHref } from '../_lib/external-href';
import {
  type FieldProvenance,
  provenanceSourceUrl,
  toConfidenceLevel,
} from '../_lib/provenance';
import { ConfidenceBadge } from './confidence-badge';
import { HoverPopover } from './hover-popover';

export interface FieldProps {
  label: React.ReactNode;
  /**
   * The value. Null, undefined, an empty string or the `EMPTY_VALUE`
   * placeholder draw the empty mark; an unknown boolean is passed as null
   * (`formatBool`), never as "No".
   */
  value: React.ReactNode;
  /** Field-level provenance, when recorded. */
  provenance?: FieldProvenance | null;
  /** The record's `last_verified_at`, shown when the field has no provenance. */
  fallbackVerifiedAt?: string | null;
  className?: string;
}

function isEmptyValue(value: React.ReactNode): boolean {
  return (
    value == null || value === false || value === '' || value === EMPTY_VALUE
  );
}

/** The muted mark every empty value shows, the same weight everywhere. */
export function EmptyValue() {
  return (
    <span className={'text-muted-foreground/50 text-sm'}>{EMPTY_VALUE}</span>
  );
}

/**
 * A labelled value with its provenance: the source, confidence and verified
 * date from `field_provenance` when recorded, otherwise the record's last
 * verified date. An empty value shows the empty mark and no badge. Place it
 * inside a `<dl>`.
 */
export function Field({
  label,
  value,
  provenance,
  fallbackVerifiedAt,
  className,
}: FieldProps) {
  const empty = isEmptyValue(value);

  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <dt className={'text-muted-foreground text-xs font-medium'}>{label}</dt>

      <dd className={'flex min-w-0 flex-wrap items-center gap-2 text-sm'}>
        {empty ? (
          <EmptyValue />
        ) : (
          <>
            <span className={'max-w-full min-w-0 break-words'}>{value}</span>

            <ProvenanceMark
              provenance={provenance}
              fallbackVerifiedAt={fallbackVerifiedAt}
            />
          </>
        )}
      </dd>
    </div>
  );
}

/**
 * The badge beside a value. With field provenance: the confidence level,
 * and on hover, focus or a tap the source's name, the verified date and the
 * source link. Without it: "as of" the record's last verified date. Neither:
 * nothing. The details open on a tap too (`HoverPopover`), so a phone
 * reaches them.
 */
export function ProvenanceMark({
  provenance,
  fallbackVerifiedAt,
}: {
  provenance?: FieldProvenance | null;
  fallbackVerifiedAt?: string | null;
}) {
  if (provenance) {
    const sourceUrl = provenanceSourceUrl(provenance);
    const sourceHref = externalHref(sourceUrl);

    return (
      <HoverPopover
        trigger={
          <ConfidenceBadge
            level={toConfidenceLevel(provenance.confidence)}
            tabIndex={0}
            className={'shrink-0 cursor-help'}
            data-test={'provenance-badge'}
          />
        }
        className={'flex max-w-xs flex-col gap-1'}
      >
        <div className={'font-medium'}>
          {provenance.source?.name ? (
            <Trans
              i18nKey={'site:provenance.source'}
              values={{ name: provenance.source.name }}
            />
          ) : (
            <Trans i18nKey={'site:provenance.sourceUnknown'} />
          )}
        </div>

        {provenance.verified_at ? (
          <div>
            <Trans
              i18nKey={'site:provenance.verified'}
              values={{ date: formatDate(provenance.verified_at) }}
            />
          </div>
        ) : null}

        {sourceUrl ? (
          sourceHref ? (
            <a
              href={sourceHref}
              target={'_blank'}
              rel={'noreferrer'}
              className={
                'cursor-pointer break-all underline underline-offset-2 hover:no-underline'
              }
            >
              {sourceUrl}
            </a>
          ) : (
            <div className={'break-all'}>{sourceUrl}</div>
          )
        ) : null}
      </HoverPopover>
    );
  }

  // No per-field provenance yet: surface the record's freshness.
  if (fallbackVerifiedAt) {
    const date = formatDate(fallbackVerifiedAt);

    return (
      <HoverPopover
        trigger={
          <Badge
            variant={'outline'}
            tabIndex={0}
            className={
              'text-muted-foreground shrink-0 cursor-help font-normal whitespace-nowrap'
            }
            data-test={'provenance-as-of'}
          >
            <Trans i18nKey={'site:provenance.asOf'} values={{ date }} />
          </Badge>
        }
        className={'max-w-xs'}
      >
        <Trans i18nKey={'site:provenance.recordVerified'} values={{ date }} />
      </HoverPopover>
    );
  }

  return null;
}
