import { Skeleton } from '@kit/ui/skeleton';

/**
 * Skeleton placeholders for the auth cards. Each skeleton mirrors the exact
 * structure (field count, input heights, gaps) of its real form so the card
 * occupies the same size before and after loading — no layout shift.
 */

function FieldSkeleton() {
  return (
    <div className="flex flex-col gap-y-1.5">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}

/**
 * Heading + subheading (two lines) — matches the `flex flex-col gap-y-1`
 * heading block every auth page renders, so the card doesn't grow by one line
 * when the real heading replaces the skeleton.
 */
function HeadingSkeleton() {
  return (
    <div className="flex flex-col gap-y-1">
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-5 w-60" />
    </div>
  );
}

/**
 * Generic auth-card skeleton used for auth routes without a route-specific
 * skeleton.
 */
export function GenericAuthCardSkeleton() {
  return (
    <>
      <HeadingSkeleton />

      <div className="flex w-full flex-col gap-y-6">
        <div className="flex flex-col gap-y-3">
          <FieldSkeleton />
        </div>

        <Skeleton className="h-10 w-full rounded-full" />
      </div>
    </>
  );
}

export function SignInCardSkeleton() {
  return (
    <>
      <HeadingSkeleton />

      <div className="flex w-full flex-col gap-y-6">
        <div className="flex flex-col gap-y-3">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>

        <Skeleton className="h-10 w-full rounded-full" />
      </div>
    </>
  );
}
