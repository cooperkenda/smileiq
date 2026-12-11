import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import { CONFIDENCE_DOT_CLASS, type ConfidenceLevel } from '../_lib/provenance';

/**
 * A confidence level as the gray pill with the level's dot: confirmed,
 * estimated, inferred or unverified.
 */
export function ConfidenceBadge({
  level,
  ...props
}: { level: ConfidenceLevel } & Omit<
  React.ComponentProps<typeof Badge>,
  'variant' | 'dot' | 'children'
>) {
  return (
    <Badge variant={'neutral'} dot={CONFIDENCE_DOT_CLASS[level]} {...props}>
      <Trans i18nKey={`site:confidence.${level}`} />
    </Badge>
  );
}
