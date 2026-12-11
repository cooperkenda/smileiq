import type { PickerGroup, PickerOption } from '~/components/picker';

import { DEV_AREA_GROUPS, type DevShow } from '../_lib/dev-tracker';

/** The areas as the picker's groups, in Cooper's order. */
export const AREA_PICKER_GROUPS: PickerGroup[] = DEV_AREA_GROUPS.map(
  ([group, areas]) => ({
    key: group,
    label: group,
    options: areas.map((area) => ({ value: area, label: area })),
  }),
);

/** The Status pill's choices; Open is the default slice. */
export const SHOW_OPTIONS: (PickerOption & { value: DevShow })[] = [
  { value: 'open', label: 'Open' },
  { value: 'review', label: 'Needs Review' },
  { value: 'questions', label: 'Questions for You' },
  { value: 'done', label: 'Done' },
  { value: 'parked', label: 'Parked' },
  { value: 'all', label: 'All' },
];
