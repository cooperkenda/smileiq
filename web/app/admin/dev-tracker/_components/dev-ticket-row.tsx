'use client';

import * as React from 'react';

import {
  ArrowDown01Icon,
  ArrowTurnBackwardIcon,
  PauseIcon,
  Tick02Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Badge } from '@kit/ui/badge';
import { Button } from '@kit/ui/button';
import { Textarea } from '@kit/ui/textarea';
import { cn } from '@kit/ui/utils';

import { AdminTime } from '../../_components/admin-time';
import {
  type DevStatus,
  type DevTicket,
  parseTicketText,
  questionsForCooper,
  statusDotClass,
  waitingFollowUps,
} from '../_lib/dev-tracker';

/**
 * One ticket in its area's card: a row that unfolds in place (the number,
 * the title, the status pill; under it when it was asked and changed, and
 * what waits on whom), then what was asked, what changed, how to check it,
 * the follow-ups, a box for a new one and the actions.
 */
export function DevTicketRow({
  ticket,
  open,
  saving,
  onToggle,
  draft,
  onDraftChange,
  onFollowUp,
  onStatus,
}: {
  ticket: DevTicket;
  open: boolean;
  /** A save is in flight: the actions wait for it. */
  saving: boolean;
  onToggle: () => void;
  draft: string;
  onDraftChange: (value: string) => void;
  onFollowUp: () => void;
  onStatus: (status: DevStatus) => void;
}) {
  const questions = questionsForCooper(ticket);
  const waiting = waitingFollowUps(ticket);
  const bodyId = `dev-ticket-${ticket.id}`;

  return (
    <li data-test="dev-ticket" data-ticket-id={ticket.id}>
      <button
        type="button"
        data-test="dev-ticket-toggle"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={bodyId}
        className="hover:bg-muted/60 flex w-full cursor-pointer items-start gap-3 px-5 py-3 text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-base font-medium">
            <span className="text-muted-foreground mr-2 font-semibold tabular-nums">
              {ticket.step != null ? `Step ${ticket.step}` : `#${ticket.num}`}
            </span>
            {ticket.title}
          </span>
          <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {ticket.step != null ? <span>Ticket #{ticket.num}</span> : null}
            <span>
              Asked <AdminTime value={ticket.created_at} />
            </span>
            {ticket.updated_at !== ticket.created_at ? (
              <span>
                Updated <AdminTime value={ticket.updated_at} />
              </span>
            ) : null}
            {ticket.owner ? (
              <span>
                {ticket.owner === 'Both' ? 'Cooper & Claude' : ticket.owner}
              </span>
            ) : null}
            {questions > 0 ? (
              <Badge variant="warning" className="text-foreground">
                {questions === 1
                  ? 'Question for you'
                  : `${questions} questions for you`}
              </Badge>
            ) : null}
            {waiting > 0 ? (
              <Badge variant="neutral" dot="bg-brand-progress">
                {waiting === 1
                  ? 'Waiting on Claude'
                  : `${waiting} waiting on Claude`}
              </Badge>
            ) : null}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <Badge
            variant="neutral"
            dot={statusDotClass(ticket.status)}
            data-test="dev-ticket-status"
          >
            {ticket.status}
          </Badge>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={16}
            strokeWidth={2}
            className={cn(
              'text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
          />
        </span>
      </button>

      {open ? (
        <div id={bodyId} className="flex flex-col gap-4 px-5 pt-1 pb-5">
          <TicketText
            label="What you asked"
            text={ticket.ask}
            empty="Nothing written."
          />
          <TicketText
            label="What changed"
            text={ticket.changed}
            empty="Nothing yet."
          />
          <TicketText
            label="How to check it"
            text={ticket.check_steps}
            empty="Claude adds this when it's built."
          />

          {ticket.follow_ups.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Follow-ups</h3>
              <ol className="flex flex-col gap-3">
                {ticket.follow_ups.map((followUp, index) => (
                  <li
                    key={`${followUp.at}-${index}`}
                    data-test="dev-ticket-follow-up"
                    className="bg-muted rounded-lg px-3 py-2"
                  >
                    <p className="text-muted-foreground text-xs font-medium">
                      {followUp.by}
                      {followUp.at ? (
                        <>
                          {' · '}
                          <AdminTime value={followUp.at} withTime />
                        </>
                      ) : null}
                    </p>
                    <p className="max-w-[72ch] text-sm whitespace-pre-wrap">
                      {followUp.text}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <div className="flex flex-col gap-2">
            <Textarea
              value={draft}
              onChange={(event) => onDraftChange(event.target.value)}
              rows={2}
              maxLength={4000}
              placeholder="Ask a follow-up or describe what needs changing"
              aria-label={`Follow-up for ticket ${ticket.num}`}
              data-test="dev-ticket-follow-up-input"
              className="bg-card max-w-3xl"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                shape="pill"
                className="cursor-pointer"
                disabled={saving || !draft.trim()}
                onClick={onFollowUp}
                data-test="dev-ticket-follow-up-send"
              >
                Send Follow-up
              </Button>
              {ticket.status !== 'Done' ? (
                <Button
                  size="sm"
                  shape="pill"
                  variant="outline"
                  className="cursor-pointer gap-1.5"
                  disabled={saving}
                  onClick={() => onStatus('Done')}
                  data-test="dev-ticket-done"
                >
                  <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2} />
                  Looks Good
                </Button>
              ) : null}
              {ticket.status === 'Done' || ticket.status === 'Parked' ? (
                <Button
                  size="sm"
                  shape="pill"
                  variant="outline"
                  className="cursor-pointer gap-1.5"
                  disabled={saving}
                  onClick={() => onStatus('Requested')}
                  data-test="dev-ticket-reopen"
                >
                  <HugeiconsIcon
                    icon={ArrowTurnBackwardIcon}
                    size={14}
                    strokeWidth={2}
                  />
                  Reopen
                </Button>
              ) : (
                <Button
                  size="sm"
                  shape="pill"
                  variant="outline"
                  className="cursor-pointer gap-1.5"
                  disabled={saving}
                  onClick={() => onStatus('Parked')}
                  data-test="dev-ticket-park"
                >
                  <HugeiconsIcon icon={PauseIcon} size={14} strokeWidth={2} />
                  Park
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** A labelled block of the ticket's text: `## ` headings, `### ` steps and
 * `- ` bullets (light formatting), plain text always. */
function TicketText({
  label,
  text,
  empty,
}: {
  label: string;
  text: string;
  empty: string;
}) {
  const blocks = text.trim() ? parseTicketText(text) : [];
  return (
    <section className="flex max-w-[72ch] flex-col gap-1">
      <h3 className="text-sm font-semibold">{label}</h3>
      {blocks.length === 0 ? (
        <p className="text-muted-foreground text-sm">{empty}</p>
      ) : (
        blocks.map((block, index) => {
          switch (block.kind) {
            case 'heading':
              return (
                <h4 key={index} className="mt-2 text-base font-semibold">
                  {block.text}
                </h4>
              );
            case 'step':
              return (
                <h5 key={index} className="mt-1 text-sm font-semibold">
                  {block.text}
                </h5>
              );
            case 'list':
              return (
                <ul
                  key={index}
                  className="marker:text-muted-foreground flex list-disc flex-col gap-0.5 pl-5 text-sm"
                >
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              );
            default:
              return (
                <p key={index} className="text-sm whitespace-pre-wrap">
                  {block.text}
                </p>
              );
          }
        })
      )}
    </section>
  );
}
