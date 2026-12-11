import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import type { OwnershipType } from '~/(site)/practices/_lib/practice-point';

/**
 * How an ownership type is drawn outside the map: its dot colour and its
 * label. The colour never stands alone; every dot sits beside the label.
 */
export const OWNERSHIP_DOT_CLASS: Record<OwnershipType, string> = {
  independent: 'bg-ownership-independent',
  group: 'bg-ownership-group',
  dso: 'bg-ownership-dso',
  unknown: 'bg-ownership-unknown',
};

export const OWNERSHIP_LABEL_KEY: Record<OwnershipType, string> = {
  independent: 'practices:ownership.independent',
  group: 'practices:ownership.group',
  dso: 'practices:ownership.dso',
  unknown: 'practices:ownership.unknown',
};

export function OwnershipDot({
  type,
  className,
}: {
  type: OwnershipType;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'size-2 shrink-0 rounded-full',
        OWNERSHIP_DOT_CLASS[type],
        className,
      )}
    />
  );
}

export function OwnershipLabel({ type }: { type: OwnershipType }) {
  return <Trans i18nKey={OWNERSHIP_LABEL_KEY[type]} />;
}
