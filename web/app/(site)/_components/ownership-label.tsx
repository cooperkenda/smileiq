import { Trans } from '@kit/ui/trans';

import type { Database } from '~/lib/database.types';

type OwnershipType = Database['public']['Enums']['ownership_type'];

/** A practice's ownership type as its label: Independent, Group, DSO, Unknown. */
export function OwnershipLabel({ type }: { type: OwnershipType }) {
  return <Trans i18nKey={`site:ownershipType.${type}`} />;
}
