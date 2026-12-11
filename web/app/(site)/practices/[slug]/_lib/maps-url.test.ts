import { describe, expect, it } from 'vitest';

import { practiceMapsUrl } from './maps-url';

const MAPS = 'https://www.google.com/maps/search/?api=1&query=';

const none = {
  latitude: null,
  longitude: null,
  address_line1: null,
  city: null,
  state: null,
};

describe('practiceMapsUrl', () => {
  it('searches the coordinates when both are known', () => {
    expect(
      practiceMapsUrl({
        ...none,
        latitude: 52.3809204,
        longitude: -113.7883606,
        address_line1: '#4, 5025 Parkwood Road',
        city: 'Blackfalds',
        state: 'AB',
      }),
    ).toBe(`${MAPS}52.3809204%2C-113.7883606`);
  });

  it('falls back to the address when a coordinate is missing', () => {
    expect(
      practiceMapsUrl({
        ...none,
        latitude: 53.5,
        address_line1: '3761 17 St NW',
        city: 'Edmonton',
        state: 'AB',
      }),
    ).toBe(`${MAPS}3761%2017%20St%20NW%2C%20Edmonton%2C%20AB`);
  });

  it('uses whichever address parts exist', () => {
    expect(practiceMapsUrl({ ...none, city: 'Edmonton', state: 'AB' })).toBe(
      `${MAPS}Edmonton%2C%20AB`,
    );
  });

  it('keeps a coordinate of zero', () => {
    expect(practiceMapsUrl({ ...none, latitude: 0, longitude: 0 })).toBe(
      `${MAPS}0%2C0`,
    );
  });

  it('returns null with nothing to search for', () => {
    expect(practiceMapsUrl(none)).toBeNull();
  });
});
