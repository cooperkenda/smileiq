import type { Database } from '~/lib/database.types';

export type ConfidenceLevel = Database['public']['Enums']['confidence_level'];

/**
 * One field's provenance: where the value came from, how sure we are and
 * when it was last verified (`field_provenance` joined to `sources`).
 */
export interface FieldProvenance {
  field_name: string;
  confidence: ConfidenceLevel;
  verified_at: string | null;
  source_url: string | null;
  source: {
    name: string;
    url: string | null;
    reliability: ConfidenceLevel;
  } | null;
}

/** A record's provenance rows keyed by field name. */
export type ProvenanceByField = Map<string, FieldProvenance>;

/**
 * The badge dot for each confidence level (tokens in
 * `styles/shadcn-ui.css`). Whole class names, so Tailwind sees them.
 */
export const CONFIDENCE_DOT_CLASS: Record<ConfidenceLevel, string> = {
  confirmed: 'bg-confidence-confirmed',
  estimated: 'bg-confidence-estimated',
  inferred: 'bg-confidence-inferred',
  unverified: 'bg-confidence-unverified',
};

const CONFIDENCE_LEVELS = Object.keys(CONFIDENCE_DOT_CLASS);

/** A stored confidence value as a known level; anything else is unverified. */
export function toConfidenceLevel(
  value: string | null | undefined,
): ConfidenceLevel {
  return value && CONFIDENCE_LEVELS.includes(value)
    ? (value as ConfidenceLevel)
    : 'unverified';
}

/** The address a provenance row points at: its own, else the source's. */
export function provenanceSourceUrl(
  provenance: FieldProvenance,
): string | null {
  return provenance.source_url ?? provenance.source?.url ?? null;
}
