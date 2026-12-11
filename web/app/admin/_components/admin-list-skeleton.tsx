import { Skeleton } from '@kit/ui/skeleton';
import { cn } from '@kit/ui/utils';

/** The admin toolbar as a skeleton: the round search, the filter pills and
 * the pager, at the live toolbar's positions. */
export function AdminToolbarSkeleton({
  filters = 0,
  sticky = true,
  pager = true,
}: {
  filters?: number;
  sticky?: boolean;
  /** Off for a page whose toolbar has no pager (the Dev Tracker). */
  pager?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 pb-4',
        sticky &&
          'bg-muted sticky top-[calc(var(--app-header-h)+5.25rem)] z-20 -mx-6 px-6 pt-2',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Skeleton className="h-8 w-full max-w-sm rounded-full" />
        {Array.from({ length: filters }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      {pager ? (
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="size-8 rounded-full" />
        </div>
      ) : null}
    </div>
  );
}
