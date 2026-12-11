'use client';

import * as React from 'react';

import {
  AiSearch02Icon,
  ArrowDown01Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Label } from '@kit/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@kit/ui/tabs';

import { Picker, type PickerOption } from '~/components/picker';

import {
  RESEARCH_MODES,
  type ResearchMode,
  type ResearchPracticeOption,
} from '../_lib/research';
import { searchResearchPracticesAction } from '../_lib/server/research.actions';

/** Waits this long after the last keystroke before searching. */
const SEARCH_DELAY_MS = 250;

function placeLine(practice: ResearchPracticeOption): string | undefined {
  return (
    [practice.city, practice.state].filter(Boolean).join(', ') || undefined
  );
}

/**
 * The Run Research card: find a practice by name (a server search over the
 * public practices read), choose Quick or Full, then Run Research. The
 * host starts the run and owns the in-flight state.
 */
export function ResearchRunControl({
  starting,
  onStart,
}: {
  starting: boolean;
  onStart: (practice: ResearchPracticeOption, mode: ResearchMode) => void;
}) {
  const { t } = useTranslation('common');
  const [practice, setPractice] = React.useState<ResearchPracticeOption | null>(
    null,
  );
  const [mode, setMode] = React.useState<ResearchMode>('quick');
  const [search, setSearch] = React.useState('');
  const [results, setResults] = React.useState<ResearchPracticeOption[]>([]);
  const [searching, setSearching] = React.useState(true);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  // A server search per settled query; a stale answer never replaces a
  // newer one.
  React.useEffect(() => {
    let current = true;
    const timer = window.setTimeout(() => {
      void searchResearchPracticesAction({ query: search })
        .then((result) => {
          if (!current) return;
          if (result.ok) {
            setResults(result.practices);
            setSearchError(null);
          } else {
            setResults([]);
            setSearchError(result.error);
          }
        })
        .catch((error: unknown) => {
          if (!current) return;
          setResults([]);
          setSearchError(
            error instanceof Error ? error.message : String(error),
          );
        })
        .finally(() => {
          if (current) setSearching(false);
        });
    }, SEARCH_DELAY_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  // The picked practice stays offered while a search hides it.
  const offered =
    practice && !results.some((row) => row.id === practice.id)
      ? [practice, ...results]
      : results;
  const options: PickerOption[] = offered.map((row) => ({
    value: row.id,
    label: row.name,
    description: placeLine(row),
  }));

  return (
    <section
      data-test="research-run-control"
      className="bg-card shadow-card mb-4 rounded-lg border p-4"
    >
      <h2 className="mb-3 text-base font-semibold">
        {t('adminResearch.run.card')}
      </h2>
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex min-w-0 flex-col gap-1.5 sm:w-80">
          <Label>{t('adminResearch.run.practice')}</Label>
          <Picker
            value={practice?.id ?? null}
            onChange={(id) =>
              setPractice(offered.find((row) => row.id === id) ?? null)
            }
            options={options}
            searchable
            search={search}
            onSearchChange={(query) => {
              setSearching(true);
              setSearch(query);
            }}
            filter={false}
            searching={searching}
            searchPlaceholder={t('adminResearch.run.searchPractices')}
            emptyMessage={searchError ?? t('adminResearch.run.noPractices')}
            width="w-80"
            trigger={
              <Button
                variant="outline"
                className="w-full cursor-pointer justify-between gap-2 font-normal"
                data-test="research-practice-picker"
              >
                <span
                  className={
                    practice ? 'truncate' : 'text-muted-foreground truncate'
                  }
                >
                  {practice?.name ?? t('adminResearch.run.pickPractice')}
                </span>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={14}
                  strokeWidth={2}
                  className="text-muted-foreground shrink-0"
                />
              </Button>
            }
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{t('adminResearch.run.mode')}</Label>
          <Tabs
            value={mode}
            onValueChange={(value) => setMode(value as ResearchMode)}
          >
            <TabsList variant="pill">
              {RESEARCH_MODES.map((value) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  data-test={`research-mode-${value}`}
                >
                  {t(`adminResearch.modes.${value}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <Button
          className="cursor-pointer gap-2 font-semibold"
          disabled={!practice || starting}
          onClick={() => {
            if (practice) onStart(practice, mode);
          }}
          data-test="research-start"
        >
          <HugeiconsIcon icon={AiSearch02Icon} size={16} strokeWidth={2} />
          {t('adminResearch.run.start')}
        </Button>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">
        {t(`adminResearch.modes.${mode}Hint`)}
      </p>
    </section>
  );
}
