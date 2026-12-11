import { z } from 'zod';

import { RESEARCH_MODES } from './research';

/**
 * What the Research page's actions accept. Apart from the actions file (a
 * `'use server'` module exports only actions) so the page and the server
 * check with one schema.
 */

/** A practice by id or by slug, and how much research to do. */
export const StartResearchSchema = z
  .object({
    practiceId: z.uuid().optional(),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    mode: z.enum(RESEARCH_MODES),
  })
  .refine((value) => Boolean(value.practiceId) !== Boolean(value.slug), {
    message: 'Pick one practice.',
  });

export type StartResearchInput = z.infer<typeof StartResearchSchema>;

export const ResearchRunIdSchema = z.object({
  id: z.uuid(),
});

export const PracticeSearchSchema = z.object({
  query: z.string().trim().max(100),
});
