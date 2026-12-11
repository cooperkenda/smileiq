'use client';

import * as React from 'react';

import Link from 'next/link';

import { ArrowUpRight01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@kit/ui/dialog';
import { Skeleton } from '@kit/ui/skeleton';

import { EMPTY_VALUE } from '~/lib/format';

import { AdminTime } from '../../_components/admin-time';
import {
  type ResearchRun,
  type ResearchRunDetail,
  formatDuration,
} from '../_lib/research';
import { loadResearchRunAction } from '../_lib/server/research.actions';
import {
  ResearchModeBadge,
  ResearchStatusBadge,
} from './research-status-badge';

const NUMBER = new Intl.NumberFormat('en-US');

type Loaded =
  | { state: 'loading' }
  | { state: 'ready'; run: ResearchRunDetail }
  | { state: 'error'; message: string };

function summaryOf(extracted: unknown): string | null {
  if (!extracted || typeof extracted !== 'object') return null;
  const summary = (extracted as { summary?: unknown }).summary;
  return typeof summary === 'string' && summary.trim() ? summary : null;
}

function Section({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-sm break-words tabular-nums">{value}</span>
    </div>
  );
}

/**
 * One run in full: its facts, the fields it wrote, the error, the model's
 * summary, the raw research notes and the extracted JSON. The list row
 * opens it at once; the large parts load through `admin_research_run`, and
 * again when the run's status changes while it is open.
 */
export function ResearchRunDialog({
  run,
  onOpenChange,
}: {
  run: ResearchRun | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('common');
  const [loaded, setLoaded] = React.useState<Loaded>({ state: 'loading' });
  const runId = run?.id ?? null;
  const status = run?.status ?? null;

  React.useEffect(() => {
    if (!runId) return;
    let current = true;
    setLoaded({ state: 'loading' });
    void loadResearchRunAction({ id: runId })
      .then((result) => {
        if (!current) return;
        setLoaded(
          result.ok
            ? { state: 'ready', run: result.run }
            : { state: 'error', message: result.error },
        );
      })
      .catch((error: unknown) => {
        if (!current) return;
        setLoaded({
          state: 'error',
          message: error instanceof Error ? error.message : String(error),
        });
      });
    return () => {
      current = false;
    };
  }, [runId, status]);

  const detail = loaded.state === 'ready' ? loaded.run : null;
  const summary = summaryOf(detail?.extracted);

  return (
    <Dialog open={!!run} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-3xl">
        {run ? (
          <>
            <DialogHeader className="border-b px-6 py-5 pr-12">
              <DialogTitle className="truncate">
                {run.practice_name}
              </DialogTitle>
              <DialogDescription asChild>
                <div className="flex flex-wrap items-center gap-2">
                  <ResearchStatusBadge status={run.status} />
                  <ResearchModeBadge mode={run.mode} />
                  {run.practice_slug ? (
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="ml-auto cursor-pointer gap-1.5"
                    >
                      <Link href={`/practices/${run.practice_slug}`}>
                        {t('adminResearch.detail.openPractice')}
                        <HugeiconsIcon
                          icon={ArrowUpRight01Icon}
                          size={14}
                          strokeWidth={2}
                        />
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </DialogDescription>
            </DialogHeader>

            <div
              className="flex flex-col gap-5 overflow-y-auto px-6 py-5"
              data-test="research-run-detail"
            >
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                <Fact
                  label={t('adminResearch.detail.started')}
                  value={<AdminTime value={run.started_at} withTime />}
                />
                <Fact
                  label={t('adminResearch.detail.duration')}
                  value={formatDuration(run.duration_ms) ?? EMPTY_VALUE}
                />
                <Fact
                  label={t('adminResearch.detail.searches')}
                  value={
                    run.searches_used == null
                      ? EMPTY_VALUE
                      : NUMBER.format(run.searches_used)
                  }
                />
                <Fact
                  label={t('adminResearch.detail.tokens')}
                  value={
                    detail?.input_tokens != null && detail.output_tokens != null
                      ? t('adminResearch.detail.tokensValue', {
                          input: NUMBER.format(detail.input_tokens),
                          output: NUMBER.format(detail.output_tokens),
                        })
                      : EMPTY_VALUE
                  }
                />
                <Fact
                  label={t('adminResearch.detail.model')}
                  value={run.model ?? EMPTY_VALUE}
                />
              </div>

              {run.error ? (
                <Section title={t('adminResearch.detail.error')}>
                  <p className="bg-card rounded-md border p-3 text-sm break-words whitespace-pre-wrap">
                    {run.error}
                  </p>
                </Section>
              ) : null}

              {loaded.state === 'error' ? (
                <p className="bg-card rounded-md border p-3 text-sm">
                  {t('adminResearch.detail.loadFailed')} {loaded.message}
                </p>
              ) : null}

              {loaded.state === 'loading' ? (
                <div
                  className="flex flex-col gap-3"
                  data-test="research-run-loading"
                >
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-40 w-full" />
                </div>
              ) : null}

              {detail ? (
                <>
                  {summary ? (
                    <Section title={t('adminResearch.detail.summary')}>
                      <p className="text-sm">{summary}</p>
                    </Section>
                  ) : null}

                  <Section title={t('adminResearch.detail.fields')}>
                    {detail.updated_fields.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {detail.updated_fields.map((field) => (
                          <code
                            key={field}
                            className="bg-muted rounded-md px-1.5 py-0.5 text-xs"
                          >
                            {field}
                          </code>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        {t('adminResearch.detail.noFields')}
                      </p>
                    )}
                  </Section>

                  <Section title={t('adminResearch.detail.notes')}>
                    {detail.research_notes ? (
                      <pre className="bg-muted max-h-80 overflow-auto rounded-md p-3 text-xs break-words whitespace-pre-wrap">
                        {detail.research_notes}
                      </pre>
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        {t('adminResearch.detail.noNotes')}
                      </p>
                    )}
                  </Section>

                  <Section title={t('adminResearch.detail.extracted')}>
                    {detail.extracted != null ? (
                      <pre className="bg-muted max-h-80 overflow-auto rounded-md p-3 text-xs">
                        {JSON.stringify(detail.extracted, null, 2)}
                      </pre>
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        {t('adminResearch.detail.noExtracted')}
                      </p>
                    )}
                  </Section>
                </>
              ) : null}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
