'use client';

import * as React from 'react';

import { useRouter } from 'next/navigation';

import {
  AiSearch02Icon,
  Alert02Icon,
  Calendar03Icon,
  Loading03Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { useTranslation } from 'react-i18next';

import { toast } from '@kit/ui/sonner';

import { ListEmptyState } from '~/components/list-empty-state';
import { PageTitleBlock } from '~/components/page-title-block';
import { SummaryTiles } from '~/components/summary-tiles';
import { SummaryTilesSkeleton } from '~/components/summary-tiles-skeleton';

import {
  type ResearchMode,
  type ResearchPracticeOption,
  type ResearchRun,
  hasRunningRun,
  researchSummary,
} from '../_lib/research';
import { startResearchAction } from '../_lib/server/research.actions';
import { ResearchRunControl } from './research-run-control';
import { ResearchRunDialog } from './research-run-dialog';
import { ResearchRunsTable } from './research-runs-table';

/** How often the page re-reads the runs while one is running. */
const POLL_MS = 5_000;

const MINUTE_MS = 60_000;

/** The current minute in the browser, null on the server and in the
 * hydration pass: "today" is the viewer's own day, which the server cannot
 * know. Ticks each minute so the day rolls over on an open page. */
function subscribeMinute(onChange: () => void) {
  const timer = window.setInterval(onChange, MINUTE_MS);
  return () => window.clearInterval(timer);
}
const minuteNow = () => Math.floor(Date.now() / MINUTE_MS);
const noMinute = () => null;

/**
 * /admin/research: start research on a practice and follow past runs. The
 * Run Research card starts a run through the edge function; the summary
 * tiles count today's runs, the running ones and today's failures; the
 * table lists the latest runs and a row opens its detail. While any run is
 * running (or one was just started) the page re-reads every few seconds,
 * so a run's row flips to its result without a reload.
 */
export function ResearchBoard({ runs }: { runs: ResearchRun[] }) {
  const { t } = useTranslation('common');
  const router = useRouter();
  const minute = React.useSyncExternalStore(
    subscribeMinute,
    minuteNow,
    noMinute,
  );
  const [starting, setStarting] = React.useState(false);
  // A run just started that the list has not shown yet: keep polling for it.
  const [awaiting, setAwaiting] = React.useState<string | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);

  const awaitingShown = awaiting
    ? runs.some((run) => run.id === awaiting)
    : false;
  const poll = hasRunningRun(runs) || (awaiting !== null && !awaitingShown);

  React.useEffect(() => {
    if (!poll) return;
    const timer = window.setInterval(() => router.refresh(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [poll, router]);

  // The dialog follows the list's copy of its run, so its status updates.
  const openRun = openId
    ? (runs.find((run) => run.id === openId) ?? null)
    : null;

  function start(practice: ResearchPracticeOption, mode: ResearchMode) {
    setStarting(true);
    const toastId = toast.loading(t('adminResearch.run.starting'));
    void startResearchAction({ practiceId: practice.id, mode })
      .then((result) => {
        if (!result.ok) {
          toast.error(result.error, { id: toastId });
          return;
        }
        toast.success(
          t('adminResearch.run.started', { name: result.practiceName }),
          { id: toastId },
        );
        setAwaiting(result.runId);
        router.refresh();
      })
      .catch((error: unknown) => {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : t('adminResearch.run.startFailed'),
          { id: toastId },
        );
      })
      .finally(() => setStarting(false));
  }

  const summary =
    minute === null
      ? null
      : researchSummary(runs, new Date(minute * MINUTE_MS));

  return (
    <>
      <PageTitleBlock title={t('adminResearch.title')} />

      <ResearchRunControl starting={starting} onStart={start} />

      {summary ? (
        <SummaryTiles
          columns={3}
          tiles={[
            {
              key: 'today',
              label: t('adminResearch.tiles.today'),
              icon: Calendar03Icon,
              parts: [
                {
                  label: t('adminResearch.tiles.today'),
                  value: summary.today,
                  tone: 'default',
                },
              ],
              note: null,
              active: false,
            },
            {
              key: 'running',
              label: t('adminResearch.tiles.runningNow'),
              icon: Loading03Icon,
              parts: [
                {
                  label: t('adminResearch.tiles.runningNow'),
                  value: summary.running,
                  tone: 'default',
                },
              ],
              note: null,
              active: false,
            },
            {
              key: 'failed',
              label: t('adminResearch.tiles.failedToday'),
              icon: Alert02Icon,
              parts: [
                {
                  label: t('adminResearch.tiles.failedToday'),
                  value: summary.failedToday,
                  tone: summary.failedToday > 0 ? 'destructive' : 'default',
                },
              ],
              note: null,
              active: false,
            },
          ]}
        />
      ) : (
        <div className="mb-4">
          <SummaryTilesSkeleton columns={3} />
        </div>
      )}

      <div className="bg-card shadow-card mb-6 overflow-hidden rounded-lg border">
        {runs.length === 0 ? (
          <ListEmptyState
            variant="first-run"
            icon={AiSearch02Icon}
            title={t('adminResearch.empty.title')}
            hint={t('adminResearch.empty.hint')}
            className="min-h-0"
          />
        ) : (
          <ResearchRunsTable runs={runs} onOpen={(run) => setOpenId(run.id)} />
        )}
      </div>

      <ResearchRunDialog
        run={openRun}
        onOpenChange={(open) => {
          if (!open) setOpenId(null);
        }}
      />
    </>
  );
}
