'use client';

import * as React from 'react';

import {
  Cancel01Icon,
  Loading03Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Checkbox } from '@kit/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@kit/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@kit/ui/popover';
import { cn } from '@kit/ui/utils';

import {
  type PickerOptionData,
  filterPickerOptions,
  isPickerSearchable,
  nextSinglePickerValue,
  pickerCreateQuery,
} from './picker-options';

/**
 * The ONE value select for the app (DESIGN.md §7, decided 2026-09-23): a
 * checkbox leads every row and is ticked for the current value(s); the
 * search header shows only past seven options (or when the picker can
 * create); an optional clear row (`clearLabel`) and create row
 * (`onCreate` + `createLabel`) bracket the list, or a single select is
 * `deselectable` and ticking off its current row clears it. `Picker` wraps
 * the list in a Popover around the host's own trigger; `PickerList` is the
 * bare body for hosts that own the popover (the tasks table's single hosted
 * editor).
 */

export interface PickerOption extends PickerOptionData {
  /** Avatar, icon or flag before the label. */
  leading?: React.ReactNode;
  /** Replaces the label text (a status badge); `label` still drives search. */
  body?: React.ReactNode;
  /** Right-aligned muted extra (a meter type). */
  trailing?: React.ReactNode;
}

export interface PickerGroup {
  key: string;
  /** Group heading (`Equipment`, `Vehicles`); omit for an unlabelled run. */
  label?: string;
  options: readonly PickerOption[];
}

type SingleValueProps = {
  multiple?: false;
  value: string | null;
  onChange: (value: string | null) => void;
  /** Picking the ticked row clears the value (the Linked Resource picker,
   * whose current row is pinned first, in place of a clear row). */
  deselectable?: boolean;
};

type MultiValueProps = {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
};

type PickerValueProps = SingleValueProps | MultiValueProps;

type PickerListBaseProps = {
  /** Flat options; or pass `groups` for headed runs. */
  options?: readonly PickerOption[];
  groups?: readonly PickerGroup[];
  /** Default: more than seven options, or any picker with `onCreate`. */
  searchable?: boolean;
  /** `Search <plural>...` (`Search or create...` when it can create). */
  searchPlaceholder?: string;
  /** Controlled search (hosts that search on the server). */
  search?: string;
  onSearchChange?: (query: string) => void;
  /**
   * Client-side filter over label + description by default; `false` when
   * the host already narrowed `options` (server results).
   */
  filter?: ((option: PickerOption, query: string) => boolean) | false;
  /** A server search is pending: the empty state says `Searching...`. */
  searching?: boolean;
  /** `No <plural> found.` */
  emptyMessage: React.ReactNode;
  /** A muted first row that sets the value to null (`Remove link`). Shown
   * only while there is a value to clear. */
  clearLabel?: string;
  /** Offers `Add "<query>"` under the `createLabel` heading (`New type`)
   * when the typed query matches no option label. */
  onCreate?: (query: string) => void;
  createLabel?: string;
  /** Rendered between the search and the rows (Select all / Deselect all). */
  header?: React.ReactNode;
  /** Runs after a pick that should close the popover (single picks, the
   * clear and create rows); `Picker` wires it to its own open state. */
  onRequestClose?: () => void;
  className?: string;
  listClassName?: string;
};

export type PickerListProps = PickerListBaseProps & PickerValueProps;

const CLEAR_VALUE = '__picker_clear__';
const CREATE_VALUE = '__picker_create__';

function PickerRow({
  option,
  checked,
  onSelect,
}: {
  option: PickerOption;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <CommandItem
      value={option.value}
      disabled={option.disabled}
      onSelect={onSelect}
      className="min-h-9 cursor-pointer gap-2 px-2 text-sm"
    >
      {/* Visual only: the row handles the pick, so the box must not also
          fire and never takes focus. */}
      <Checkbox
        checked={checked}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none"
      />
      {option.leading}
      {option.body ?? (
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{option.label}</span>
          {option.description ? (
            <span className="text-muted-foreground truncate text-xs">
              {option.description}
            </span>
          ) : null}
        </span>
      )}
      {option.trailing}
    </CommandItem>
  );
}

function PickerListImpl(props: PickerListProps) {
  const {
    options,
    groups,
    searchable,
    searchPlaceholder,
    search: controlledSearch,
    onSearchChange,
    filter,
    searching = false,
    emptyMessage,
    clearLabel,
    onCreate,
    createLabel,
    header,
    onRequestClose,
    className,
    listClassName,
  } = props;

  const [ownSearch, setOwnSearch] = React.useState('');
  const query = controlledSearch ?? ownSearch;
  const setQuery = (next: string) => {
    if (controlledSearch === undefined) setOwnSearch(next);
    onSearchChange?.(next);
  };

  const allGroups: readonly PickerGroup[] = groups ?? [
    { key: 'all', options: options ?? [] },
  ];
  const optionCount = allGroups.reduce((n, g) => n + g.options.length, 0);
  const canCreate = Boolean(onCreate);
  const showSearch = isPickerSearchable({ optionCount, canCreate, searchable });

  const matcher = filter === false ? undefined : filter;
  const visibleGroups =
    filter === false || !showSearch
      ? allGroups
      : allGroups.map((group) => ({
          ...group,
          options: filterPickerOptions(group.options, query, matcher),
        }));
  const visibleCount = visibleGroups.reduce((n, g) => n + g.options.length, 0);

  const allOptions = allGroups.flatMap((g) => g.options);
  const createQuery = canCreate ? pickerCreateQuery(allOptions, query) : null;

  const selectedValues: string[] = props.multiple
    ? props.value
    : props.value === null
      ? []
      : [props.value];
  const hasValue = selectedValues.length > 0;

  function finishPick() {
    setQuery('');
    onRequestClose?.();
  }

  const [highlighted, setHighlighted] = React.useState<string>(
    () => selectedValues[0] ?? '',
  );

  function pick(value: string) {
    if (props.multiple) {
      const current = props.value;
      props.onChange(
        current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      );
      return;
    }
    props.onChange(
      nextSinglePickerValue(props.value, value, props.deselectable),
    );
    finishPick();
  }

  function clear() {
    if (props.multiple) props.onChange([]);
    else props.onChange(null);
    finishPick();
  }

  function create() {
    if (!createQuery || !onCreate) return;
    onCreate(createQuery);
    finishPick();
  }

  return (
    <Command
      shouldFilter={false}
      // Opens with the current value highlighted, like the menus it
      // replaced. The highlight is ours (not cmdk's default) so it clears
      // when the mouse leaves the list (2026-10-12): cmdk otherwise keeps
      // the last hovered row lit. Arrow keys bring it back. Without a
      // search box the root itself takes focus so cmdk's arrow keys and
      // Enter still drive the rows.
      value={highlighted}
      onValueChange={setHighlighted}
      tabIndex={showSearch ? undefined : 0}
      className={cn('outline-hidden', className)}
    >
      {showSearch ? (
        <CommandInput
          placeholder={searchPlaceholder}
          value={query}
          onValueChange={setQuery}
        />
      ) : null}
      {header}
      <CommandList
        className={listClassName}
        onMouseLeave={() => setHighlighted('')}
      >
        {clearLabel && hasValue ? (
          <CommandGroup>
            <CommandItem
              value={CLEAR_VALUE}
              onSelect={clear}
              className="text-muted-foreground min-h-9 cursor-pointer gap-2 px-2 text-sm"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
              {clearLabel}
            </CommandItem>
          </CommandGroup>
        ) : null}

        {visibleGroups.map((group) =>
          group.options.length ? (
            <CommandGroup key={group.key} heading={group.label}>
              {group.options.map((option) => (
                <PickerRow
                  key={option.value}
                  option={option}
                  checked={selectedValues.includes(option.value)}
                  onSelect={() => pick(option.value)}
                />
              ))}
            </CommandGroup>
          ) : null,
        )}

        {createQuery ? (
          <>
            {visibleCount ? <CommandSeparator /> : null}
            <CommandGroup heading={createLabel}>
              <CommandItem
                value={CREATE_VALUE}
                onSelect={create}
                className="min-h-9 cursor-pointer gap-2 px-2 text-sm"
              >
                Add &ldquo;{createQuery}&rdquo;
              </CommandItem>
            </CommandGroup>
          </>
        ) : null}

        {visibleCount === 0 && !createQuery ? (
          <CommandEmpty>
            {searching ? (
              <span className="text-muted-foreground inline-flex items-center gap-2">
                <HugeiconsIcon
                  icon={Loading03Icon}
                  size={14}
                  strokeWidth={2}
                  className="animate-spin"
                />
                Searching...
              </span>
            ) : (
              emptyMessage
            )}
          </CommandEmpty>
        ) : null}
      </CommandList>
    </Command>
  );
}

/**
 * Single and multi shapes are separate overloads (not one union prop type)
 * so `onChange` is contextually typed in JSX even when `multiple` is
 * omitted.
 */
export const PickerList = PickerListImpl as {
  (props: PickerListBaseProps & SingleValueProps): React.JSX.Element;
  (props: PickerListBaseProps & MultiValueProps): React.JSX.Element;
};

type PickerBaseProps = Omit<PickerListBaseProps, 'onRequestClose'> & {
  /** The host's own trigger (badge, pill, chip), rendered `asChild`. */
  trigger: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  /** Width classes; default = the trigger's width, at least `min-w-56`. */
  width?: string;
  /** Inside a Radix Dialog, whose scroll lock otherwise freezes the list. */
  modal?: boolean;
  /** The caret pointing at the trigger, on the rounded-lg panel (the view
   * dropdown's look; the notification panel's type dropdown). */
  arrow?: boolean;
  /** Preferred side; Radix flips it when the other side has more room. */
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Keeps the panel inside an element (the onboarding card) as well as
   * the viewport; with it the panel's height is capped to the room left. */
  collisionBoundary?: Element | null;
  collisionPadding?: number;
};

export type PickerProps = PickerBaseProps & PickerValueProps;

export const Picker = PickerImpl as {
  (props: PickerBaseProps & SingleValueProps): React.JSX.Element;
  (props: PickerBaseProps & MultiValueProps): React.JSX.Element;
};

function PickerImpl({
  trigger,
  open: controlledOpen,
  onOpenChange,
  align = 'start',
  sideOffset,
  width,
  modal,
  arrow,
  side,
  collisionBoundary,
  collisionPadding,
  ...list
}: PickerProps) {
  const [ownOpen, setOwnOpen] = React.useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setOwnOpen(next);
    onOpenChange?.(next);
    // A host-owned search string clears on every close (Escape, outside
    // click), not only after a pick; the list's own search remounts fresh.
    if (!next) list.onSearchChange?.('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={modal}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={sideOffset}
        arrow={arrow}
        side={side}
        collisionBoundary={collisionBoundary ?? undefined}
        collisionPadding={collisionPadding}
        className={cn(
          'p-0',
          arrow && 'rounded-lg',
          width ?? 'w-(--radix-popover-trigger-width) min-w-56',
          // Bounded panels shrink to the room left and the list scrolls.
          collisionBoundary &&
            'flex max-h-(--radix-popover-content-available-height) flex-col overflow-hidden',
        )}
      >
        <PickerListImpl {...list} onRequestClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
