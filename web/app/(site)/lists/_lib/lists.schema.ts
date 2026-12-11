import { z } from 'zod';

/**
 * What the lead list forms and actions accept, and what the actions answer.
 * Apart from the actions file (a `'use server'` module exports only
 * actions) so a form checks a draft with the schema the server checks it
 * with again. The limits mirror the database's own checks
 * (supabase/schemas/40-lead-lists.sql).
 */

export const LIST_NAME_MAX_LENGTH = 80;
export const LIST_DESCRIPTION_MAX_LENGTH = 500;
/** The most practices one add call takes; a longer selection goes in batches. */
export const LIST_PRACTICES_MAX_PER_CALL = 500;

/**
 * A row id. Any 8-4-4-4-12 hex id passes: `z.uuid()` also checks the
 * version and variant bits, which hand-written seed ids do not carry.
 */
const IdSchema = z.guid();

/** Whether a route segment can be a list id at all (a wrong shape is a 404). */
export function isListId(value: string): boolean {
  return IdSchema.safeParse(value).success;
}

// The messages are i18n keys: `FormMessage` translates them.
const ListNameSchema = z
  .string()
  .trim()
  .min(1, 'lists:errors.nameRequired')
  .max(LIST_NAME_MAX_LENGTH, 'lists:errors.nameTooLong');

const ListDescriptionSchema = z
  .string()
  .trim()
  .max(LIST_DESCRIPTION_MAX_LENGTH, 'lists:errors.descriptionTooLong');

const PracticeIdsSchema = z.array(IdSchema).max(LIST_PRACTICES_MAX_PER_CALL);

/** The New list and Edit list forms. */
export const ListFormSchema = z.object({
  name: ListNameSchema,
  description: ListDescriptionSchema,
});

/** The save buttons' one line "New list" field. */
export const ListNameFormSchema = z.object({
  name: ListNameSchema,
});

/** A new list, optionally created with its first practices in it. */
export const CreateListSchema = ListFormSchema.extend({
  practiceIds: PracticeIdsSchema.optional(),
});

export const UpdateListSchema = ListFormSchema.extend({
  id: IdSchema,
});

export const DeleteListSchema = z.object({
  id: IdSchema,
});

export const AddPracticesToListSchema = z.object({
  listId: IdSchema,
  practiceIds: PracticeIdsSchema.min(1),
});

export const RemovePracticeFromListSchema = z.object({
  listId: IdSchema,
  practiceId: IdSchema,
});

/** The save buttons' read: my lists, and whether each holds this practice. */
export const ListsForPracticeSchema = z.object({
  practiceId: IdSchema.optional(),
});

export type ListFormValues = z.infer<typeof ListFormSchema>;
export type ListNameFormValues = z.infer<typeof ListNameFormSchema>;

/** Why an action did not do what was asked. */
export type ListActionErrorCode =
  /** The user already has a list with that name. */
  | 'duplicate-name'
  /** No such list, or it is somebody else's (the two read the same). */
  | 'list-not-found'
  /** A practice id that is not in the directory. */
  | 'practice-not-found'
  /** Anything else: `message` is the database's own reason. */
  | 'failed';

export interface ListActionError {
  code: ListActionErrorCode;
  /**
   * An i18n key (`lists:errors.duplicateName`) for the known codes, the
   * database's own message for `failed`. Show it through `t` with itself as
   * the default.
   */
  message: string;
  /** The form field the error belongs under, when there is one. */
  field?: 'name';
}

export type ListActionFailure = { ok: false; error: ListActionError };

export type ListActionResult<Data extends object = object> =
  ({ ok: true } & Data) | ListActionFailure;

export interface ListReference {
  id: string;
  name: string;
}

/** How an add went: new rows, and practices the list already held. */
export interface AddedCounts {
  added: number;
  alreadyInList: number;
}

export type CreateListResult = ListActionResult<
  { list: ListReference } & AddedCounts
>;

export type UpdateListResult = ListActionResult<{ list: ListReference }>;

export type AddPracticesResult = ListActionResult<
  { list: ListReference } & AddedCounts
>;

export type RemovePracticeResult = ListActionResult<{ removed: boolean }>;

/** One of the user's lists as the save buttons show it. */
export interface SaveToListOption {
  id: string;
  name: string;
  practiceCount: number;
  /** Whether the list holds the practice asked about (false when none was). */
  containsPractice: boolean;
}

export type SaveToListState =
  { signedIn: false } | { signedIn: true; lists: SaveToListOption[] };
