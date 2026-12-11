import { cn } from '../lib/utils';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        // A soft light-gray base that reads on the cream/white background
        // without looking heavy, plus a moving highlight sweep for motion.
        'bg-muted-foreground/10 relative isolate overflow-hidden rounded-md',
        // Seamless conveyor: the sweep layer is 2x the skeleton's width and
        // carries a REPEATING highlight (one per skeleton-width). Each cycle
        // slides it left by exactly one repeat, so the loop point is
        // invisible: as one highlight exits left the next is already
        // entering right. No dead gap, no snap-back.
        'before:absolute before:inset-y-0 before:left-0 before:w-[200%]',
        'before:animate-shimmer before:bg-gradient-to-r',
        'before:from-transparent before:via-white/70 before:to-transparent',
        'before:bg-[length:50%_100%] before:bg-repeat-x',
        '',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
