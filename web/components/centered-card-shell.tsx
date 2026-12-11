import { cn } from '@kit/ui/utils';

type CenteredCardShellProps = React.PropsWithChildren<{
  /**
   * Tailwind max-width class for the inner card (e.g. `max-w-[473px]` for
   * the narrow auth pages).
   */
  maxWidth?: string;
  /**
   * Extra classes appended to the card itself.
   */
  cardClassName?: string;
}>;

/**
 * Shared chrome for the full-screen pages that stand before the app (sign
 * in): the muted page with one card centered on it.
 */
export function CenteredCardShell({
  children,
  maxWidth = 'max-w-[473px]',
  cardClassName,
}: CenteredCardShellProps) {
  return (
    <div className="bg-muted flex min-h-screen w-full flex-col items-center justify-center px-4 py-12">
      <div
        className={cn(
          'bg-card shadow-card flex w-full flex-col gap-y-6 rounded-lg border p-5 sm:p-8',
          maxWidth,
          cardClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
