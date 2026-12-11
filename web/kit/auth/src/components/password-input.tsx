'use client';

import { useState } from 'react';

import {
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Input } from '@kit/ui/input';
import { cn } from '@kit/ui/utils';

export function PasswordInput({
  className,
  ...props
}: React.ComponentProps<'input'>) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={showPassword ? 'text' : 'password'}
        className={cn('pr-10', className)}
      />

      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        data-test="password-visibility-toggle"
        className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 transition-colors"
      >
        <HugeiconsIcon
          icon={showPassword ? ViewOffSlashIcon : ViewIcon}
          size={16}
          strokeWidth={1.5}
        />
      </button>
    </div>
  );
}
