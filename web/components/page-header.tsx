import { cn } from '@kit/ui/utils';

interface PageHeaderProps {
  /** Page title. Usually a string, but accepts a node (a title with a
   * control beside it). */
  title: React.ReactNode;
  description?: string;
  /**
   * Right-aligned header actions (e.g. "New Ticket"). When the action
   * depends on fetched data/permissions, wrap it in its own <Suspense> so the
   * title still paints synchronously while the action streams in.
   */
  actions?: React.ReactNode;
}

/**
 * Shared page header. It renders no async work itself, so pages can mount it
 * synchronously: the title paints on first frame while the page body streams
 * in behind Suspense.
 */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    // With a description the actions align to the TITLE line (items-start),
    // not the center of the two-line block.
    <div
      className={cn(
        'flex justify-between gap-4',
        description ? 'items-start' : 'items-center',
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        </div>

        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
