'use client';

import Link from 'next/link';

import { useTranslation } from 'react-i18next';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@kit/ui/table';
import { cn } from '@kit/ui/utils';

import { EMPTY_VALUE } from '~/lib/format';

import { AdminTime } from '../../_components/admin-time';
import {
  type ResearchRun,
  errorPreview,
  formatDuration,
} from '../_lib/research';
import {
  ResearchModeBadge,
  ResearchStatusBadge,
} from './research-status-badge';

const NUMBER = new Intl.NumberFormat('en-US');

function Head({ className, ...props }: React.ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn(
        'text-foreground h-10 px-3 text-sm font-semibold whitespace-nowrap first:pl-5 last:pr-5',
        className,
      )}
      {...props}
    />
  );
}

function Cell({ className, ...props }: React.ComponentProps<typeof TableCell>) {
  return (
    <TableCell
      className={cn('h-12 px-3 py-2.5 first:pl-5 last:pr-5', className)}
      {...props}
    />
  );
}

/** The empty-value mark, as `EmptyValue` draws it (DESIGN.md §5). */
function Empty() {
  return (
    <span className="text-muted-foreground/50 text-sm">{EMPTY_VALUE}</span>
  );
}

/**
 * The recent runs on the table recipe (a white 40px header in semibold
 * text over a 2px rule, 48px rows). A row opens the run's detail; the
 * practice name is its own link to the practice page.
 */
export function ResearchRunsTable({
  runs,
  onOpen,
}: {
  runs: readonly ResearchRun[];
  onOpen: (run: ResearchRun) => void;
}) {
  const { t } = useTranslation('common');

  return (
    <Table>
      <TableHeader className="[&_tr]:border-b-2">
        <TableRow className="hover:bg-transparent">
          <Head>{t('adminResearch.columns.practice')}</Head>
          <Head>{t('adminResearch.columns.mode')}</Head>
          <Head>{t('adminResearch.columns.status')}</Head>
          <Head>{t('adminResearch.columns.started')}</Head>
          <Head className="text-right">
            {t('adminResearch.columns.duration')}
          </Head>
          <Head className="text-right">
            {t('adminResearch.columns.searches')}
          </Head>
          <Head className="text-right">
            {t('adminResearch.columns.fields')}
          </Head>
          <Head>{t('adminResearch.columns.error')}</Head>
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((run) => {
          const duration = formatDuration(run.duration_ms);
          const error = errorPreview(run.error);
          return (
            <TableRow
              key={run.id}
              data-test="research-run-row"
              tabIndex={0}
              className="cursor-pointer"
              onClick={() => onOpen(run)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpen(run);
                }
              }}
            >
              <Cell className="max-w-72">
                <div className="flex min-w-0 flex-col">
                  {run.practice_slug ? (
                    <Link
                      href={`/practices/${run.practice_slug}`}
                      onClick={(event) => event.stopPropagation()}
                      className="truncate font-medium hover:underline"
                    >
                      {run.practice_name}
                    </Link>
                  ) : (
                    <span className="truncate font-medium">
                      {run.practice_name}
                    </span>
                  )}
                  {run.practice_city || run.practice_state ? (
                    <span className="text-muted-foreground truncate text-xs">
                      {[run.practice_city, run.practice_state]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  ) : null}
                </div>
              </Cell>
              <Cell>
                <ResearchModeBadge mode={run.mode} />
              </Cell>
              <Cell>
                <ResearchStatusBadge status={run.status} />
              </Cell>
              <Cell className="whitespace-nowrap">
                <AdminTime value={run.started_at} withTime />
              </Cell>
              <Cell className="text-right tabular-nums">
                {duration ?? <Empty />}
              </Cell>
              <Cell className="text-right tabular-nums">
                {run.searches_used == null ? (
                  <Empty />
                ) : (
                  NUMBER.format(run.searches_used)
                )}
              </Cell>
              <Cell className="text-right tabular-nums">
                {run.status === 'succeeded' ? (
                  NUMBER.format(run.updated_fields.length)
                ) : (
                  <Empty />
                )}
              </Cell>
              <Cell className="text-muted-foreground max-w-80">
                {error ? (
                  <span className="block truncate">{error}</span>
                ) : (
                  <Empty />
                )}
              </Cell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
