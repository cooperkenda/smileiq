import { cn } from '@kit/ui/utils';

import { PageHeader } from './page-header';

/**
 * A list page's title block: a FIXED-HEIGHT h-21 block pinned flush under
 * the app bar (top-(--app-header-h), z-30) holding `PageHeader` with the
 * page's name as the plain title, an optional control right beside it
 * (`viewMode`) and the page's actions on the right, no description.
 * A toolbar under it pins at header + 5.25rem, so this height and that
 * offset change together. Hook-free, so the live page and its route
 * skeleton draw the SAME block and nothing shifts when the page mounts. A
 * page that pins it lower overrides `top-*` / `h-*` through `className`.
 */
export function PageTitleBlock({
  title,
  viewMode,
  actions,
  className,
}: {
  title: string;
  viewMode?: React.ReactNode;
  actions?: React.ReactNode;
  /** `top-*` / `h-*` overrides through cn(). */
  className?: string;
}) {
  return (
    <div
      className={cn(
        'bg-muted sticky top-(--app-header-h) z-30 -mx-6 flex h-21 flex-col justify-center px-6',
        className,
      )}
    >
      <PageHeader
        title={
          // The control sits beside the title, not in its type: the h1's
          // tight tracking stays on the title only.
          <span className="flex items-center gap-4 tracking-normal">
            <span className="text-2xl font-bold tracking-tight sm:text-3xl">
              {title}
            </span>
            {viewMode}
          </span>
        }
        actions={actions}
      />
    </div>
  );
}
