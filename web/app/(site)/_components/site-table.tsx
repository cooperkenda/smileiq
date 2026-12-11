import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@kit/ui/table';
import { cn } from '@kit/ui/utils';

/**
 * The public pages' read-only table, on the design system's table recipe: a
 * white 40px header in semibold foreground text over a 2px rule, 48px rows.
 * It scrolls sideways inside its own box on a narrow screen.
 */
export function SiteTable({
  head,
  children,
}: React.PropsWithChildren<{ head: React.ReactNode }>) {
  return (
    <Table>
      <TableHeader className={'[&_tr]:border-b-2'}>
        <TableRow className={'hover:bg-transparent'}>{head}</TableRow>
      </TableHeader>

      <TableBody>{children}</TableBody>
    </Table>
  );
}

export function SiteTableHead({
  className,
  ...props
}: React.ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn(
        'text-foreground h-10 px-3 text-sm font-semibold whitespace-nowrap first:pl-0 last:pr-0',
        className,
      )}
      {...props}
    />
  );
}

export function SiteTableCell({
  className,
  ...props
}: React.ComponentProps<typeof TableCell>) {
  return (
    <TableCell
      className={cn('h-12 px-3 py-2.5 first:pl-0 last:pr-0', className)}
      {...props}
    />
  );
}

export { TableRow as SiteTableRow };
