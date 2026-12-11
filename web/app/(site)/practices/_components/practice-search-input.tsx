'use client';

import {
  Cancel01Icon,
  Loading03Icon,
  Search01Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Input } from '@kit/ui/input';
import { cn } from '@kit/ui/utils';

/**
 * The name or city search box. Controlled: the host owns the text and
 * decides when it reaches the URL. While `pending`, the search glyph turns
 * into a quiet spinner.
 */
export function PracticeSearchInput({
  value,
  onChange,
  pending = false,
  size = 'default',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  pending?: boolean;
  /** `lg` for the map's floating search panel, `default` in a toolbar. */
  size?: 'default' | 'lg';
  className?: string;
}) {
  const { t } = useTranslation('practices');

  return (
    <div className={cn('relative', className)} role={'search'}>
      <HugeiconsIcon
        icon={pending ? Loading03Icon : Search01Icon}
        size={16}
        strokeWidth={2}
        className={cn(
          'text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2',
          pending && 'animate-spin',
        )}
      />

      <Input
        type={'search'}
        name={'q'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t('practices:search.label')}
        placeholder={t('practices:search.placeholder')}
        autoComplete={'off'}
        enterKeyHint={'search'}
        maxLength={100}
        className={cn(
          'bg-background rounded-full pr-9 pl-9 text-base md:text-[15px] [&::-webkit-search-cancel-button]:appearance-none',
          size === 'lg' ? 'h-10' : 'h-8',
        )}
        data-test={'practices-search-input'}
      />

      {value ? (
        <button
          type={'button'}
          onClick={() => onChange('')}
          aria-label={t('practices:search.clear')}
          className={
            'text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring absolute top-1/2 right-1 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-1 focus-visible:outline-hidden'
          }
          data-test={'practices-search-clear'}
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );
}
