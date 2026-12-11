import { describe, expect, it } from 'vitest';

import {
  AddPracticesToListSchema,
  CreateListSchema,
  DeleteListSchema,
  LIST_DESCRIPTION_MAX_LENGTH,
  LIST_NAME_MAX_LENGTH,
  LIST_PRACTICES_MAX_PER_CALL,
  ListFormSchema,
  ListNameFormSchema,
  ListsForPracticeSchema,
  RemovePracticeFromListSchema,
  UpdateListSchema,
  isListId,
} from './lists.schema';

const LIST_ID = '61eeec8b-f115-46a1-a5ec-65db0f48a7d7';
const PRACTICE_ID = '685db9b1-1555-4d80-a946-3d47883e60eb';
/** A hand-written seed id: right shape, no version or variant bits. */
const SEED_ID = 'd0000000-0000-0000-0000-000000000001';

function messages(result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('ListFormSchema', () => {
  it('trims the name and the description', () => {
    expect(
      ListFormSchema.parse({
        name: '  Calgary leads  ',
        description: '  First calls \n',
      }),
    ).toEqual({ name: 'Calgary leads', description: 'First calls' });
  });

  it('takes an empty description', () => {
    expect(ListFormSchema.parse({ name: 'Leads', description: '' })).toEqual({
      name: 'Leads',
      description: '',
    });
  });

  it('refuses a blank name with the key the form translates', () => {
    const result = ListFormSchema.safeParse({ name: '   ', description: '' });

    expect(result.success).toBe(false);
    expect(messages(result)).toEqual(['lists:errors.nameRequired']);
  });

  it('holds the name to 80 characters after trimming', () => {
    const longest = 'x'.repeat(LIST_NAME_MAX_LENGTH);

    expect(
      ListFormSchema.safeParse({ name: ` ${longest} `, description: '' })
        .success,
    ).toBe(true);

    const result = ListFormSchema.safeParse({
      name: `${longest}x`,
      description: '',
    });

    expect(result.success).toBe(false);
    expect(messages(result)).toEqual(['lists:errors.nameTooLong']);
  });

  it('holds the description to 500 characters', () => {
    expect(
      ListFormSchema.safeParse({
        name: 'Leads',
        description: 'd'.repeat(LIST_DESCRIPTION_MAX_LENGTH),
      }).success,
    ).toBe(true);

    const result = ListFormSchema.safeParse({
      name: 'Leads',
      description: 'd'.repeat(LIST_DESCRIPTION_MAX_LENGTH + 1),
    });

    expect(result.success).toBe(false);
    expect(messages(result)).toEqual(['lists:errors.descriptionTooLong']);
  });

  it('needs both fields to be text', () => {
    expect(ListFormSchema.safeParse({ name: 'Leads' }).success).toBe(false);
    expect(
      ListFormSchema.safeParse({ name: 42, description: '' }).success,
    ).toBe(false);
  });
});

describe('ListNameFormSchema', () => {
  it('checks the name alone, by the same rules', () => {
    expect(ListNameFormSchema.parse({ name: ' Leads ' })).toEqual({
      name: 'Leads',
    });
    expect(messages(ListNameFormSchema.safeParse({ name: '' }))).toEqual([
      'lists:errors.nameRequired',
    ]);
  });
});

describe('CreateListSchema', () => {
  it('takes a list with no practices', () => {
    expect(CreateListSchema.parse({ name: 'Leads', description: '' })).toEqual({
      name: 'Leads',
      description: '',
    });
  });

  it('takes a list with its first practices', () => {
    expect(
      CreateListSchema.parse({
        name: 'Leads',
        description: '',
        practiceIds: [PRACTICE_ID, SEED_ID],
      }).practiceIds,
    ).toEqual([PRACTICE_ID, SEED_ID]);
  });

  it('refuses more than 500 practices in one call', () => {
    expect(
      CreateListSchema.safeParse({
        name: 'Leads',
        description: '',
        practiceIds: Array.from(
          { length: LIST_PRACTICES_MAX_PER_CALL + 1 },
          () => PRACTICE_ID,
        ),
      }).success,
    ).toBe(false);
  });

  it('refuses a practice id that is not an id', () => {
    expect(
      CreateListSchema.safeParse({
        name: 'Leads',
        description: '',
        practiceIds: ['1; drop table lists'],
      }).success,
    ).toBe(false);
  });
});

describe('UpdateListSchema and DeleteListSchema', () => {
  it('need a list id', () => {
    expect(
      UpdateListSchema.safeParse({ name: 'Leads', description: '' }).success,
    ).toBe(false);
    expect(
      UpdateListSchema.parse({ id: LIST_ID, name: ' Leads ', description: '' }),
    ).toEqual({ id: LIST_ID, name: 'Leads', description: '' });
    expect(DeleteListSchema.safeParse({ id: 'nope' }).success).toBe(false);
    expect(DeleteListSchema.parse({ id: LIST_ID })).toEqual({ id: LIST_ID });
  });
});

describe('AddPracticesToListSchema', () => {
  it('takes 1 to 500 practice ids', () => {
    const ids = (length: number) => Array.from({ length }, () => PRACTICE_ID);

    expect(
      AddPracticesToListSchema.safeParse({ listId: LIST_ID, practiceIds: [] })
        .success,
    ).toBe(false);
    expect(
      AddPracticesToListSchema.safeParse({
        listId: LIST_ID,
        practiceIds: ids(1),
      }).success,
    ).toBe(true);
    expect(
      AddPracticesToListSchema.safeParse({
        listId: LIST_ID,
        practiceIds: ids(LIST_PRACTICES_MAX_PER_CALL),
      }).success,
    ).toBe(true);
    expect(
      AddPracticesToListSchema.safeParse({
        listId: LIST_ID,
        practiceIds: ids(LIST_PRACTICES_MAX_PER_CALL + 1),
      }).success,
    ).toBe(false);
  });

  it('refuses a list id or practice id that is not an id', () => {
    expect(
      AddPracticesToListSchema.safeParse({
        listId: 'my-list',
        practiceIds: [PRACTICE_ID],
      }).success,
    ).toBe(false);
    expect(
      AddPracticesToListSchema.safeParse({
        listId: LIST_ID,
        practiceIds: [PRACTICE_ID, ''],
      }).success,
    ).toBe(false);
  });
});

describe('RemovePracticeFromListSchema', () => {
  it('needs both ids', () => {
    expect(
      RemovePracticeFromListSchema.safeParse({ listId: LIST_ID }).success,
    ).toBe(false);
    expect(
      RemovePracticeFromListSchema.parse({
        listId: LIST_ID,
        practiceId: PRACTICE_ID,
      }),
    ).toEqual({ listId: LIST_ID, practiceId: PRACTICE_ID });
  });
});

describe('ListsForPracticeSchema', () => {
  it('takes a practice id or none', () => {
    expect(ListsForPracticeSchema.parse({})).toEqual({});
    expect(ListsForPracticeSchema.parse({ practiceId: SEED_ID })).toEqual({
      practiceId: SEED_ID,
    });
    expect(
      ListsForPracticeSchema.safeParse({ practiceId: 'abc' }).success,
    ).toBe(false);
  });
});

describe('isListId', () => {
  it('reads the shape of an id, not its version', () => {
    expect(isListId(LIST_ID)).toBe(true);
    expect(isListId(SEED_ID)).toBe(true);
    expect(isListId('export')).toBe(false);
    expect(isListId(`${LIST_ID}0`)).toBe(false);
    expect(isListId('')).toBe(false);
  });
});
