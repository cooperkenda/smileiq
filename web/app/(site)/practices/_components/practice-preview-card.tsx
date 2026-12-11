'use client';

import { type ReactNode, useEffect } from 'react';

import Link from 'next/link';

import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  Call02Icon,
  Cancel01Icon,
  Location01Icon,
  StarIcon,
  UserIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@kit/ui/badge';
import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { PracticeFavicon } from '~/(site)/_components/practice-favicon';
import type { PracticePoint } from '~/(site)/practices/_lib/practice-point';
import { formatDate, formatNumber, titleCase } from '~/lib/format';

import { OwnershipDot, OwnershipLabel } from './practice-ownership';

export interface PracticePreviewCardProps {
  point: PracticePoint;
  onClose: () => void;
  /** The card's lead action ("Save lead"), drawn first in the action row. */
  actions?: ReactNode;
  className?: string;
}

interface Fact {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** A long value takes the full row. */
  wide?: boolean;
}

/** Only http and https links leave the app; anything else is dropped. */
function toExternalHref(website: string): string | null {
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(website)
    ? website
    : `https://${website}`;

  try {
    const url = new URL(candidate);

    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function toTelHref(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, '');

  return digits ? `tel:${digits}` : null;
}

/** The facts worth a row, in display order. A missing fact has no row. */
function buildFacts(point: PracticePoint): Fact[] {
  const facts: Fact[] = [];

  if (point.dentistCount !== null) {
    facts.push({
      key: 'dentists',
      label: <Trans i18nKey={'practices:card.dentists'} />,
      value: formatNumber(point.dentistCount),
    });
  }

  if (point.operatoryCount !== null) {
    facts.push({
      key: 'operatories',
      label: <Trans i18nKey={'practices:card.operatories'} />,
      value: formatNumber(point.operatoryCount),
    });
  }

  if (point.openedYear !== null) {
    facts.push({
      key: 'opened',
      label: <Trans i18nKey={'practices:card.openedYear'} />,
      value: String(point.openedYear),
    });
  }

  if (point.acceptingNewPatients !== null) {
    facts.push({
      key: 'new-patients',
      label: <Trans i18nKey={'practices:card.newPatients'} />,
      value: (
        <Trans
          i18nKey={
            point.acceptingNewPatients
              ? 'practices:card.newPatientsYes'
              : 'practices:card.newPatientsNo'
          }
        />
      ),
    });
  }

  if (point.currentPms) {
    facts.push({
      key: 'pms',
      label: <Trans i18nKey={'practices:card.pms'} />,
      value: point.currentPms,
    });
  }

  if (point.latestSignal) {
    const { type, title, occurredAt } = point.latestSignal;
    const occurred = occurredAt ? formatDate(occurredAt, '') : '';

    facts.push({
      key: 'signal',
      label: <Trans i18nKey={'practices:card.latestSignal'} />,
      value: (
        <>
          {title ?? titleCase(type)}

          {occurred ? (
            <span className={'text-muted-foreground block font-normal'}>
              {occurred}
            </span>
          ) : null}
        </>
      ),
      wide: true,
    });
  }

  const verified = point.lastVerifiedAt
    ? formatDate(point.lastVerifiedAt, '')
    : '';

  if (verified) {
    facts.push({
      key: 'verified',
      label: <Trans i18nKey={'practices:card.lastVerified'} />,
      value: verified,
    });
  }

  return facts;
}

/**
 * A short preview of one practice: who it is and where, its rating and the
 * actions on one line, the key contact, then the facts. It shows only what
 * is known: a practice with nothing but a name, an address and an owner
 * still reads as finished, and a missing fact leaves no label behind.
 * Escape closes it.
 */
export function PracticePreviewCard({
  point,
  onClose,
  actions,
  className,
}: PracticePreviewCardProps) {
  const { t } = useTranslation('practices');

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // An open picker or menu takes Escape first and marks it handled.
      if (event.key === 'Escape' && !event.defaultPrevented) onClose();
    }

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const street = point.addressLine1;
  const region = [point.state, point.postalCode].filter(Boolean).join(' ');
  const address = [street, point.city, region].filter(Boolean).join(', ');
  const facts = buildFacts(point);
  const websiteHref = point.website ? toExternalHref(point.website) : null;
  const telHref = point.phone ? toTelHref(point.phone) : null;
  const rating = point.rating?.rating ?? null;
  const reviewCount = point.rating?.reviewCount ?? null;
  const contact = point.keyContact;
  const contactRole = contact
    ? (contact.role ?? (contact.isOwner ? t('practices:card.owner') : null))
    : null;
  const statusKey =
    point.status === 'closed'
      ? 'practices:card.statusClosed'
      : point.status === 'inactive'
        ? 'practices:card.statusInactive'
        : null;
  const hasActionRow = rating !== null || Boolean(actions || websiteHref);

  return (
    <article
      aria-label={point.name}
      className={cn(
        'bg-card text-card-foreground shadow-card flex flex-col rounded-lg border',
        className,
      )}
      data-test={'practice-preview-card'}
    >
      <header className={'flex items-start gap-3 p-4 pb-3'}>
        <PracticeFavicon
          domain={point.domain}
          size={40}
          className={'size-10 border object-contain'}
        />

        <div className={'flex min-w-0 flex-1 flex-col gap-1'}>
          <h2 className={'text-base leading-5 font-semibold text-pretty'}>
            {point.name}
          </h2>

          <p
            className={
              'text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm'
            }
            data-test={'practice-preview-type'}
          >
            <span className={'inline-flex items-center gap-1.5'}>
              <OwnershipDot type={point.ownershipType} />
              <OwnershipLabel type={point.ownershipType} />
            </span>

            {point.dso ? (
              <>
                <span aria-hidden>{'·'}</span>

                {point.dso.slug ? (
                  <Link
                    href={`/dsos/${point.dso.slug}`}
                    className={
                      'text-foreground focus-visible:ring-ring min-w-0 cursor-pointer truncate rounded-md font-medium underline-offset-4 hover:underline focus-visible:ring-1 focus-visible:outline-hidden'
                    }
                    data-test={'practice-preview-dso-link'}
                  >
                    {point.dso.name}
                  </Link>
                ) : (
                  <span className={'text-foreground min-w-0 truncate'}>
                    {point.dso.name}
                  </span>
                )}
              </>
            ) : null}

            {statusKey ? (
              <Badge variant={'neutral'} dot={false} className={'ml-1'}>
                <Trans i18nKey={statusKey} />
              </Badge>
            ) : null}
          </p>
        </div>

        <Button
          variant={'ghost'}
          size={'icon'}
          shape={'pill'}
          className={'-mt-1 -mr-1 h-8 w-8 shrink-0'}
          onClick={onClose}
          aria-label={t('practices:card.close')}
          data-test={'practice-preview-close'}
        >
          <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
        </Button>
      </header>

      {address || telHref ? (
        <div className={'flex flex-col gap-2 px-4 pb-4 text-sm'}>
          {address ? (
            <div className={'flex items-start gap-2'}>
              <HugeiconsIcon
                icon={Location01Icon}
                size={16}
                strokeWidth={1.5}
                className={'text-muted-foreground mt-0.5 shrink-0'}
              />

              <address className={'min-w-0 not-italic'}>{address}</address>
            </div>
          ) : null}

          {telHref && point.phone ? (
            <div className={'flex items-center gap-2'}>
              <HugeiconsIcon
                icon={Call02Icon}
                size={16}
                strokeWidth={1.5}
                className={'text-muted-foreground shrink-0'}
              />

              <a
                href={telHref}
                aria-label={t('practices:card.phone', { phone: point.phone })}
                className={
                  'focus-visible:ring-ring cursor-pointer rounded-md tabular-nums underline-offset-4 hover:underline focus-visible:ring-1 focus-visible:outline-hidden'
                }
                data-test={'practice-preview-phone-link'}
              >
                {point.phone}
              </a>
            </div>
          ) : null}
        </div>
      ) : null}

      {hasActionRow ? (
        <div
          className={'flex flex-wrap items-center gap-2 border-t px-4 py-3'}
          data-test={'practice-preview-actions'}
        >
          {rating !== null ? (
            <p
              className={'flex items-center gap-1.5 text-sm tabular-nums'}
              data-test={'practice-preview-rating'}
            >
              <HugeiconsIcon
                icon={StarIcon}
                size={16}
                strokeWidth={2}
                className={'text-foreground'}
              />

              <span className={'font-semibold'}>{rating.toFixed(1)}</span>

              {reviewCount !== null ? (
                <span className={'text-muted-foreground'}>
                  <Trans
                    i18nKey={'practices:card.reviewCount'}
                    count={reviewCount}
                    values={{ formatted: formatNumber(reviewCount) }}
                  />
                </span>
              ) : null}
            </p>
          ) : null}

          <div className={'ml-auto flex items-center gap-2'}>
            {actions}

            {websiteHref ? (
              <Button
                asChild
                variant={'ghost'}
                size={'sm'}
                className={'gap-1.5 text-sm'}
              >
                <a
                  href={websiteHref}
                  target={'_blank'}
                  rel={'noopener noreferrer'}
                  data-test={'practice-preview-website-link'}
                >
                  <Trans i18nKey={'practices:card.website'} />
                  <HugeiconsIcon
                    icon={ArrowUpRight01Icon}
                    size={14}
                    strokeWidth={2}
                  />
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {contact ? (
        <div
          className={'flex items-center gap-2 border-t px-4 py-3 text-sm'}
          data-test={'practice-preview-contact'}
        >
          <HugeiconsIcon
            icon={UserIcon}
            size={16}
            strokeWidth={1.5}
            className={'text-muted-foreground shrink-0'}
          />

          <p className={'min-w-0 truncate'}>
            <span className={'font-medium'}>{contact.name}</span>

            {contactRole ? (
              <span className={'text-muted-foreground'}>
                {' · '}
                {contactRole}
              </span>
            ) : null}
          </p>
        </div>
      ) : null}

      {facts.length > 0 ? (
        <dl
          className={'grid grid-cols-2 gap-x-4 gap-y-3 border-t px-4 py-4'}
          data-test={'practice-preview-facts'}
        >
          {facts.map((fact) => (
            <div
              key={fact.key}
              className={cn(
                'flex min-w-0 flex-col gap-0.5',
                fact.wide && 'col-span-2',
              )}
            >
              <dt className={'text-muted-foreground text-xs'}>{fact.label}</dt>
              <dd className={'text-sm font-medium'}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {point.slug ? (
        <div className={'border-t p-3'}>
          <Button
            asChild
            variant={'outline'}
            size={'sm'}
            className={'w-full gap-1.5 text-sm'}
          >
            <Link
              href={`/practices/${point.slug}`}
              data-test={'practice-preview-profile-link'}
            >
              <Trans i18nKey={'practices:card.viewProfile'} />
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={14}
                strokeWidth={2}
              />
            </Link>
          </Button>
        </div>
      ) : null}
    </article>
  );
}
