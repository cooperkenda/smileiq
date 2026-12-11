'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Button } from '@kit/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@kit/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { Input } from '@kit/ui/input';
import { Textarea } from '@kit/ui/textarea';

import {
  FORM_CONTROL_CLASS,
  FormControlBody,
  FormPlaceholder,
} from '~/components/form-field';
import { Picker } from '~/components/picker';

import {
  DevTicketCreateSchema,
  type DevTicketDraft,
} from '../_lib/dev-tracker.schema';
import { AREA_PICKER_GROUPS } from './dev-tracker-options';

/**
 * New Ticket (a super admin adds one): the create form recipe, Area as a
 * framed picker, the title, then what should change; ghost Cancel and a
 * solid `Add Ticket`, off until the area and title are in.
 */
export function DevTicketCreateDialog({
  open,
  onOpenChange,
  defaultArea,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultArea: string | null;
  onCreate: (draft: DevTicketDraft) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-2xl"
      >
        {open ? (
          <CreateForm
            defaultArea={defaultArea}
            onCancel={() => onOpenChange(false)}
            onCreate={onCreate}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/** The red `*` after a required field's label. */
function RequiredMark() {
  return (
    <span aria-hidden className="text-destructive ml-0.5">
      *
    </span>
  );
}

function CreateForm({
  defaultArea,
  onCancel,
  onCreate,
}: {
  defaultArea: string | null;
  onCancel: () => void;
  onCreate: (draft: DevTicketDraft) => void;
}) {
  const form = useForm({
    resolver: zodResolver(DevTicketCreateSchema),
    defaultValues: {
      area: defaultArea ?? '',
      title: '',
      ask: '',
    },
  });

  const [area, title] = useWatch({
    control: form.control,
    name: ['area', 'title'],
  });
  const ready = !!area && !!title.trim();

  return (
    <>
      <DialogHeader className="border-b px-6 py-5">
        <DialogTitle>New Ticket</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onCreate)}
          className="flex min-h-0 flex-1 flex-col"
          data-test="dev-ticket-create-form"
          noValidate
        >
          <div className="flex flex-1 flex-col gap-y-5 overflow-y-auto px-6 py-5">
            <FormField
              control={form.control}
              name="area"
              render={({ field }) => (
                <FormItem className="min-w-0 gap-y-1.5">
                  <FormLabel className="text-sm font-medium">
                    Area
                    <RequiredMark />
                  </FormLabel>
                  <Picker
                    value={field.value || null}
                    onChange={(next) => field.onChange(next ?? '')}
                    groups={AREA_PICKER_GROUPS}
                    searchable
                    searchPlaceholder="Search areas..."
                    emptyMessage="No areas found."
                    modal
                    trigger={
                      <FormControl>
                        <button
                          type="button"
                          className={FORM_CONTROL_CLASS}
                          data-test="dev-ticket-area"
                        >
                          <FormControlBody>
                            {field.value || (
                              <FormPlaceholder>Select an area</FormPlaceholder>
                            )}
                          </FormControlBody>
                        </button>
                      </FormControl>
                    }
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem className="min-w-0 gap-y-1.5">
                  <FormLabel className="text-sm font-medium">
                    Title
                    <RequiredMark />
                  </FormLabel>
                  <FormControl>
                    <Input
                      maxLength={200}
                      placeholder="Enter a short title"
                      autoFocus
                      data-test="dev-ticket-title"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ask"
              render={({ field }) => (
                <FormItem className="min-w-0 gap-y-1.5">
                  <FormLabel className="text-sm font-medium">
                    What should change?
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      maxLength={4000}
                      rows={6}
                      data-test="dev-ticket-ask"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
            <Button
              type="button"
              variant="ghost"
              className="cursor-pointer"
              onClick={onCancel}
              data-test="dev-ticket-create-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="cursor-pointer"
              disabled={!ready}
              data-test="dev-ticket-create-submit"
            >
              Add Ticket
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
