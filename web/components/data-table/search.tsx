'use client';

import { Search01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Input } from '@kit/ui/input';

interface SearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function DataTableSearch({ value, onChange, placeholder }: SearchProps) {
  return (
    <div className="relative max-w-sm flex-1">
      <HugeiconsIcon
        icon={Search01Icon}
        size={15}
        strokeWidth={1.5}
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
      />
      <Input
        placeholder={placeholder ?? 'Search...'}
        // Pill at the toolbar controls' h-8, to match the filter pills it
        // sits beside.
        className="bg-background h-8 rounded-full pl-9 md:text-[15px]"
        data-test="data-table-search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
