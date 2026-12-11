'use client';

import { useTransition } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  ArrowLeft02Icon,
  ArrowReloadHorizontalIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';

import pathsConfig from '~/config/paths.config';

export function ErrorPageContent({
  statusCode,
  heading,
  subtitle,
  reset,
  backLink = pathsConfig.app.home,
  backLabel = 'common:backToHomePage',
}: {
  statusCode: string;
  heading: string;
  subtitle: string;
  reset?: () => void;
  backLink?: string;
  backLabel?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleReset = () => {
    startTransition(() => {
      // Invalidate the router cache before re-rendering the segment,
      // otherwise reset() replays the same failed fetch and re-throws.
      router.refresh();
      reset?.();
    });
  };

  return (
    <div
      className={
        'relative flex w-full flex-1 flex-col items-center justify-center overflow-hidden px-4'
      }
    >
      <span
        aria-hidden="true"
        className={
          'font-heading pointer-events-none absolute top-1/2 left-1/2 z-0 -translate-x-1/2 -translate-y-1/2 text-[16rem] leading-none font-extrabold tracking-tighter opacity-[0.02] select-none sm:text-[22rem] lg:text-[28rem]'
        }
      >
        <Trans i18nKey={statusCode} />
      </span>

      <div
        className={
          'relative z-10 flex max-w-md flex-col items-center text-center'
        }
      >
        <h1
          className={
            'font-heading text-2xl font-semibold tracking-tight sm:text-3xl'
          }
        >
          <Trans i18nKey={heading} />
        </h1>

        <p
          className={
            'text-muted-foreground mt-3 max-w-sm text-sm leading-relaxed'
          }
        >
          <Trans i18nKey={subtitle} />
        </p>

        <div className={'mt-8 flex items-center gap-3'}>
          {reset ? (
            <Button onClick={handleReset} disabled={isPending}>
              <HugeiconsIcon
                icon={ArrowReloadHorizontalIcon}
                size={16}
                strokeWidth={2}
                className={'mr-1'}
              />
              <Trans i18nKey={backLabel} />
            </Button>
          ) : (
            <Button asChild>
              <Link href={backLink}>
                <HugeiconsIcon
                  icon={ArrowLeft02Icon}
                  size={16}
                  strokeWidth={2}
                  className={'mr-1'}
                />
                <Trans i18nKey={backLabel} />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
