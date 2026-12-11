import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@kit/ui/card';

/** A titled card: one section of a profile or of the overview. */
export function SectionCard({
  title,
  description,
  className,
  children,
}: React.PropsWithChildren<{
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}>) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className={'text-base'}>{title}</CardTitle>

        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>

      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** The one line a section shows when it has nothing recorded. */
export function SectionEmpty({ children }: React.PropsWithChildren) {
  return (
    <p className={'text-muted-foreground py-4 text-center text-sm'}>
      {children}
    </p>
  );
}
