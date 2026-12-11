'use client';

import * as React from 'react';

import { useRouter } from 'next/navigation';

import {
  Add01Icon,
  ArrowDown01Icon,
  CheckmarkCircle02Icon,
  CheckmarkSquare04Icon,
  KanbanIcon,
  Message01Icon,
  ViewIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@kit/ui/button';
import { toast } from '@kit/ui/sonner';

import { DataTableSearch } from '~/components/data-table/search';
import { ListEmptyState } from '~/components/list-empty-state';
import { PageTitleBlock } from '~/components/page-title-block';
import {
  Picker,
  type PickerGroup,
  type PickerOption,
} from '~/components/picker';
import { SummaryTiles } from '~/components/summary-tiles';

import {
  DEFAULT_DEV_VIEW,
  type DevShow,
  type DevStatus,
  type DevTicket,
  type DevView,
  devCounts,
  groupByArea,
  ticketVisible,
  withCooperFollowUp,
} from '../_lib/dev-tracker';
import type { DevTicketDraft } from '../_lib/dev-tracker.schema';
import {
  addDevTicketFollowUpAction,
  createDevTicketAction,
  setDevTicketStatusAction,
} from '../_lib/server/dev-tracker.actions';
import { DevTicketCreateDialog } from './dev-ticket-create-dialog';
import { DevTicketRow } from './dev-ticket-row';
import { AREA_PICKER_GROUPS, SHOW_OPTIONS } from './dev-tracker-options';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** The server's list with this page's own changes laid over it: a change
 * stands until the server holds one at least as new. */
function merge(
  server: readonly DevTicket[],
  local: ReadonlyMap<string, DevTicket>,
): DevTicket[] {
  const byId = new Map(server.map((ticket) => [ticket.id, ticket]));
  for (const [id, ticket] of local) {
    const held = byId.get(id);
    if (!held || Date.parse(held.updated_at) < Date.parse(ticket.updated_at)) {
      byId.set(id, ticket);
    }
  }
  return [...byId.values()];
}

/**
 * The Dev Tracker: the tiles (Open, Needs Review, Questions for You, Done)
 * set the Status slice; the toolbar searches and narrows by Status and
 * Area; the tickets sit in one card per area, in Cooper's area order. Every
 * change is optimistic with the server's reason on failure. The page
 * re-reads the tickets whenever the tab comes back into view, so Claude's
 * updates show.
 */
export function DevTrackerBoard({
  tickets: serverTickets,
}: {
  tickets: DevTicket[];
}) {
  const router = useRouter();
  const [local, setLocal] = React.useState<Map<string, DevTicket>>(
    () => new Map(),
  );
  const [view, setView] = React.useState<DevView>(DEFAULT_DEV_VIEW);
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set());
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [creating, setCreating] = React.useState(false);
  // Tickets with a save in flight: their actions wait, so a failed save's
  // rollback never undoes a second change made meanwhile.
  const [pending, setPending] = React.useState<Set<string>>(() => new Set());

  const tickets = React.useMemo(
    () => merge(serverTickets, local),
    [serverTickets, local],
  );
  const counts = devCounts(tickets);
  const sections = groupByArea(tickets.filter((t) => ticketVisible(t, view)));

  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [router]);

  function markPending(id: string, on: boolean) {
    setPending((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function put(ticket: DevTicket) {
    setLocal((current) => new Map(current).set(ticket.id, ticket));
  }

  function restore(previous: DevTicket) {
    setLocal((current) => new Map(current).set(previous.id, previous));
  }

  function patchView(patch: Partial<DevView>) {
    setView((current) => ({ ...current, ...patch }));
  }

  function toggle(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function setStatus(ticket: DevTicket, status: DevStatus) {
    if (pending.has(ticket.id)) return;
    const now = new Date().toISOString();
    put({ ...ticket, status, updated_at: now });
    markPending(ticket.id, true);
    const toastId = toast.loading('Saving...');
    void setDevTicketStatusAction({
      id: ticket.id,
      status,
    })
      .then((result) => {
        if (!result.ok) {
          restore(ticket);
          toast.error(result.error, { id: toastId });
          return;
        }
        put(result.ticket);
        toast.success(
          status === 'Done'
            ? `#${ticket.num} marked done`
            : status === 'Parked'
              ? `#${ticket.num} parked`
              : `#${ticket.num} reopened`,
          { id: toastId },
        );
      })
      .catch((error: unknown) => {
        restore(ticket);
        toast.error(errorMessage(error, "The status didn't save."), {
          id: toastId,
        });
      })
      .finally(() => markPending(ticket.id, false));
  }

  function sendFollowUp(ticket: DevTicket) {
    const text = (drafts[ticket.id] ?? '').trim();
    if (!text || pending.has(ticket.id)) return;
    put(withCooperFollowUp(ticket, text, new Date().toISOString()));
    setDrafts((current) => ({ ...current, [ticket.id]: '' }));
    markPending(ticket.id, true);
    const toastId = toast.loading('Sending...');
    const rollback = (message: string) => {
      restore(ticket);
      setDrafts((current) => ({ ...current, [ticket.id]: text }));
      toast.error(message, { id: toastId });
    };
    void addDevTicketFollowUpAction({ id: ticket.id, text })
      .then((result) => {
        if (!result.ok) {
          rollback(result.error);
          return;
        }
        put(result.ticket);
        toast.success('Follow-up sent', { id: toastId });
      })
      .catch((error: unknown) =>
        rollback(errorMessage(error, "The follow-up didn't send.")),
      )
      .finally(() => markPending(ticket.id, false));
  }

  function create(draft: DevTicketDraft) {
    setCreating(false);
    const toastId = toast.loading('Adding ticket...');
    void createDevTicketAction(draft)
      .then((result) => {
        if (!result.ok) {
          toast.error(result.error, { id: toastId });
          return;
        }
        put(result.ticket);
        setExpanded((current) => new Set(current).add(result.ticket.id));
        toast.success(`Ticket #${result.ticket.num} added`, { id: toastId });
      })
      .catch((error: unknown) =>
        toast.error(errorMessage(error, "The ticket wasn't added."), {
          id: toastId,
        }),
      );
  }

  const tile = (
    key: DevShow,
    label: string,
    icon: typeof KanbanIcon,
    value: number,
    tone: 'default' | 'warning' = 'default',
  ) => ({
    key,
    label,
    icon,
    parts: [{ label, value, tone }],
    note: null,
    active: view.show === key,
    onSelect: () => patchView({ show: view.show === key ? 'open' : key }),
  });

  const narrowed = view.show !== 'open' || !!view.area || !!view.search;

  return (
    <>
      <PageTitleBlock
        title="Dev Tracker"
        actions={
          <Button
            className="cursor-pointer gap-2"
            onClick={() => setCreating(true)}
            data-test="dev-ticket-new"
          >
            <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2} />
            New Ticket
          </Button>
        }
      />

      <SummaryTiles
        columns={4}
        tiles={[
          {
            ...tile('open', 'Open', CheckmarkSquare04Icon, counts.open),
            // Open is the default slice: pressing it again keeps it.
            onSelect: () => patchView({ show: 'open' }),
          },
          tile('review', 'Needs Review', ViewIcon, counts.review),
          tile(
            'questions',
            'Questions for You',
            Message01Icon,
            counts.questions,
            counts.questions > 0 ? 'warning' : 'default',
          ),
          tile('done', 'Done', CheckmarkCircle02Icon, counts.done),
        ]}
      />

      <div className="bg-muted sticky top-[calc(var(--app-header-h)+5.25rem)] z-20 -mx-6 flex flex-wrap items-center gap-2 px-6 pt-2 pb-4">
        <DataTableSearch
          value={view.search}
          onChange={(search) => patchView({ search })}
          placeholder="Search tickets..."
        />
        <FilterPill
          label="Status"
          value={view.show === 'open' ? null : view.show}
          options={SHOW_OPTIONS.filter((option) => option.value !== 'open')}
          onChange={(show) => patchView({ show: (show as DevShow) ?? 'open' })}
          plural="statuses"
        />
        <FilterPill
          label="Area"
          value={view.area}
          groups={AREA_PICKER_GROUPS}
          onChange={(area) => patchView({ area })}
          plural="areas"
        />
        {counts.waiting > 0 ? (
          <span className="text-muted-foreground ml-auto text-sm tabular-nums">
            {counts.waiting === 1
              ? '1 follow-up waiting on Claude'
              : `${counts.waiting} follow-ups waiting on Claude`}
          </span>
        ) : null}
      </div>

      {sections.length === 0 ? (
        <div className="bg-card shadow-card rounded-lg border">
          {narrowed ? (
            <ListEmptyState
              variant="no-match"
              plural="tickets"
              search={view.search}
            />
          ) : (
            <ListEmptyState
              variant="first-run"
              icon={KanbanIcon}
              title="No open tickets"
              hint="Every change you ask for shows up here as a ticket."
            />
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4 pb-6">
          {sections.map((section) => (
            <section
              key={section.area}
              data-test="dev-tracker-area"
              className="bg-card shadow-card rounded-lg border"
            >
              <header className="flex items-baseline gap-2 border-b px-5 py-3">
                <h2 className="text-lg font-semibold">{section.area}</h2>
                <span className="text-muted-foreground text-sm">
                  {section.group}
                </span>
                <span className="text-muted-foreground ml-auto text-sm tabular-nums">
                  {section.tickets.length === 1
                    ? '1 ticket'
                    : `${section.tickets.length} tickets`}
                </span>
              </header>
              <ul className="divide-y">
                {section.tickets.map((ticket) => (
                  <DevTicketRow
                    key={ticket.id}
                    ticket={ticket}
                    open={expanded.has(ticket.id)}
                    saving={pending.has(ticket.id)}
                    onToggle={() => toggle(ticket.id)}
                    draft={drafts[ticket.id] ?? ''}
                    onDraftChange={(value) =>
                      setDrafts((current) => ({
                        ...current,
                        [ticket.id]: value,
                      }))
                    }
                    onFollowUp={() => sendFollowUp(ticket)}
                    onStatus={(status) => setStatus(ticket, status)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <DevTicketCreateDialog
        open={creating}
        onOpenChange={setCreating}
        defaultArea={view.area}
        onCreate={create}
      />
    </>
  );
}

/** A toolbar filter pill (`Area`, `Area: Billing`) on the shared Picker. */
function FilterPill({
  label,
  value,
  options,
  groups,
  onChange,
  plural,
}: {
  label: string;
  value: string | null;
  options?: readonly PickerOption[];
  groups?: readonly PickerGroup[];
  onChange: (value: string | null) => void;
  plural: string;
}) {
  const all = options ?? groups?.flatMap((group) => group.options) ?? [];
  const selected = all.find((option) => option.value === value);

  return (
    <Picker
      value={selected ? selected.value : null}
      onChange={onChange}
      options={options}
      groups={groups}
      searchable={!!groups}
      clearLabel="Clear"
      searchPlaceholder={`Search ${plural}...`}
      emptyMessage={`No ${plural} found.`}
      width="w-72"
      trigger={
        <Button
          variant="outline"
          shape="pill"
          className="h-8 max-w-64 cursor-pointer gap-1.5 px-3 font-medium"
          data-test={`dev-tracker-filter-${label.toLowerCase()}`}
        >
          <span className="truncate">
            {selected ? `${label}: ${selected.label}` : label}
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
  );
}
