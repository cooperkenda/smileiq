import { Badge } from '@kit/ui/badge';

/**
 * A wrapping row of categorical labels (specialties, services, languages)
 * as a `Field` value. A plain function, not a component: it returns null
 * for an empty list, which `Field` reads as empty and draws its empty mark.
 */
export function badgeList(
  items: string[] | null | undefined,
  format: (item: string) => string = (item) => item,
): React.ReactNode {
  if (!items || items.length === 0) return null;

  return (
    <span className={'flex flex-wrap gap-2'}>
      {items.map((item) => (
        <Badge key={item} variant={'neutral'}>
          {format(item)}
        </Badge>
      ))}
    </span>
  );
}
