'use client';

import { Toaster as Sonner, toast } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // The web app is light only (2026-10-13).
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton:
            'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton:
            'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
          success:
            'group-[.toaster]:!bg-primary group-[.toaster]:!text-primary-foreground group-[.toaster]:!border-primary [&_[data-icon]]:!text-primary-foreground [&_[data-description]]:!text-primary-foreground/90',
          error:
            'group-[.toaster]:!bg-destructive group-[.toaster]:!text-destructive-foreground group-[.toaster]:!border-destructive [&_[data-icon]]:!text-destructive-foreground',
          // Done in part, or done with a catch (2026-11-02: a bulk link the
          // plan cap cut short read as a green success).
          warning:
            'group-[.toaster]:!bg-warning group-[.toaster]:!text-warning-foreground group-[.toaster]:!border-warning [&_[data-icon]]:!text-warning-foreground [&_[data-description]]:!text-warning-foreground/90',
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
