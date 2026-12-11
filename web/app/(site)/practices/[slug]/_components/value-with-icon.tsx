import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

/** The small glyph before a field's value (a phone, a globe, an envelope). */
export function ValueIcon({ icon }: { icon: IconSvgElement }) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={14}
      strokeWidth={2}
      className={'shrink-0'}
      aria-hidden
    />
  );
}

/** A plain value with its glyph, e.g. a phone number. */
export function ValueWithIcon({
  icon,
  children,
}: React.PropsWithChildren<{ icon: IconSvgElement }>) {
  return (
    <span className={'inline-flex items-center gap-2'}>
      <span className={'text-muted-foreground inline-flex'}>
        <ValueIcon icon={icon} />
      </span>
      {children}
    </span>
  );
}
