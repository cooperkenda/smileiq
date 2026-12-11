import { z } from 'zod';

import { DEV_STATUSES } from './dev-tracker';

/**
 * What the Dev Tracker's actions accept. Apart from the actions file (a
 * `'use server'` module exports only actions) so the New Ticket form
 * checks a draft with the schema the server checks it with again.
 */

export const DevTicketStatusSchema = z.object({
  id: z.string().min(1).max(100),
  status: z.enum(DEV_STATUSES),
});

export const DevTicketFollowUpSchema = z.object({
  id: z.string().min(1).max(100),
  text: z.string().trim().min(1).max(4000),
});

export const DevTicketCreateSchema = z.object({
  area: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  ask: z.string().trim().max(4000),
});

export type DevTicketDraft = z.infer<typeof DevTicketCreateSchema>;
