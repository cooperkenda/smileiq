import { describe, expect, it } from 'vitest';

import {
  PICKER_SEARCH_THRESHOLD,
  filterPickerOptions,
  isPickerSearchable,
  matchesPickerQuery,
  nextSinglePickerValue,
  pickerCreateQuery,
} from './picker-options';

const people = [
  { value: '1', label: 'Ada Lovelace', description: 'ada@smileiq.test' },
  { value: '2', label: 'Grace Hopper', description: 'grace@smileiq.test' },
  { value: '3', label: 'Linus Torvalds' },
];

describe('isPickerSearchable', () => {
  it('shows the search only past seven options', () => {
    expect(PICKER_SEARCH_THRESHOLD).toBe(7);
    expect(isPickerSearchable({ optionCount: 3 })).toBe(false);
    expect(isPickerSearchable({ optionCount: 7 })).toBe(false);
    expect(isPickerSearchable({ optionCount: 8 })).toBe(true);
  });

  it('always shows it when the picker can create from the query', () => {
    expect(isPickerSearchable({ optionCount: 2, canCreate: true })).toBe(true);
  });

  it('lets an explicit flag win', () => {
    expect(isPickerSearchable({ optionCount: 50, searchable: false })).toBe(
      false,
    );
    expect(isPickerSearchable({ optionCount: 1, searchable: true })).toBe(true);
  });
});

describe('matchesPickerQuery / filterPickerOptions', () => {
  it('matches the label case-insensitively', () => {
    expect(matchesPickerQuery(people[0]!, 'ADA')).toBe(true);
    expect(matchesPickerQuery(people[0]!, 'grace')).toBe(false);
  });

  it('also matches the description (a member email)', () => {
    expect(filterPickerOptions(people, 'grace@').map((p) => p.value)).toEqual([
      '2',
    ]);
  });

  it('returns every option for a blank query and none for a miss', () => {
    expect(filterPickerOptions(people, '   ')).toHaveLength(3);
    expect(filterPickerOptions(people, 'zzz')).toHaveLength(0);
  });

  it('takes a host matcher', () => {
    const byValue = filterPickerOptions(
      people,
      '3',
      (option, q) => option.value === q,
    );
    expect(byValue.map((p) => p.label)).toEqual(['Linus Torvalds']);
  });
});

describe('pickerCreateQuery', () => {
  const types = [{ label: 'General' }, { label: 'Repair' }];

  it('offers the trimmed query when no option carries that label', () => {
    expect(pickerCreateQuery(types, '  Harvest ')).toBe('Harvest');
  });

  it('offers nothing for a blank query or an existing label', () => {
    expect(pickerCreateQuery(types, '')).toBeNull();
    expect(pickerCreateQuery(types, 'repair')).toBeNull();
  });
});

describe('nextSinglePickerValue', () => {
  it('takes the picked row', () => {
    expect(nextSinglePickerValue(null, 'a')).toBe('a');
    expect(nextSinglePickerValue('a', 'b')).toBe('b');
  });

  it('keeps the current row on a plain single select', () => {
    expect(nextSinglePickerValue('a', 'a')).toBe('a');
  });

  it('clears when a deselectable picker ticks off its current row', () => {
    expect(nextSinglePickerValue('a', 'a', true)).toBeNull();
    expect(nextSinglePickerValue('a', 'b', true)).toBe('b');
    expect(nextSinglePickerValue(null, 'a', true)).toBe('a');
  });
});
