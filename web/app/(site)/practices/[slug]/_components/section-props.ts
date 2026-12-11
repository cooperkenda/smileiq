import type { ProvenanceByField } from '../../../_lib/provenance';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/** What every section of the practice profile receives. */
export interface PracticeSectionProps {
  practice: PracticeProfile;
  /** The practice's field-level provenance, keyed by column name. */
  provenance: ProvenanceByField;
}
