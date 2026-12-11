import { describe, expect, it } from 'vitest';

import { analyseMarket, classIndex, quantileBreaks } from './analysis';
import type { MarketArea, MarketClinic } from './types';

function area(id: string, pop: number, lng: number, lat: number): MarketArea {
  return { id, pop, dwellings: 0, km2: 1, c: [lng, lat], csd: id };
}

function clinic(id: string, lng: number, lat: number): MarketClinic {
  return { id, name: id, lat, lng, website: null, addr: null };
}

/**
 * Two towns 50 km apart, 10,000 residents each in two areas of 5,000. Town A
 * has four clinics, town B has one, and a park between them has nobody.
 * Market average: 5 clinics per 20,000 residents = 2.5 per 10,000.
 */
const AREAS = [
  area('A1', 5000, -113.5, 53.5),
  area('A2', 5000, -113.51, 53.5),
  area('B1', 5000, -113.5, 53.95),
  area('B2', 5000, -113.51, 53.95),
  area('park', 0, -113.5, 53.7),
];

const CLINICS = [
  clinic('a1', -113.5, 53.5),
  clinic('a2', -113.5, 53.501),
  clinic('a3', -113.505, 53.5),
  clinic('a4', -113.51, 53.5),
  clinic('b1', -113.505, 53.95),
];

/** 3 km in town; rural reach is irrelevant here (the only rural area is empty). */
const CITY_3KM = { urbanKm: 3, ruralKm: 25 };

describe('analyseMarket', () => {
  const result = analyseMarket(AREAS, CLINICS, CITY_3KM);
  const [a1, , b1, , park] = result.areas;

  it('benchmarks against the population-weighted market average', () => {
    expect(result.population).toBe(20_000);
    expect(result.clinicCount).toBe(5);
    expect(result.marketPer10k).toBeCloseTo(2.5);
  });

  it('gives each area the clinics per resident within reach', () => {
    expect(a1?.access).toBeCloseTo(4);
    expect(a1?.ratio).toBeCloseTo(1.6);
    expect(a1?.clinicsNear).toBe(4);
    expect(b1?.access).toBeCloseTo(1);
    expect(b1?.ratio).toBeCloseTo(0.4);
    expect(b1?.clinicsNear).toBe(1);
  });

  it('leaves areas with no residents out of the comparison', () => {
    expect(park?.ratio).toBeNull();
    expect(park?.unserved).toBe(0);
    expect(park?.density).toBe(0);
  });

  it('counts the residents short of the market average', () => {
    expect(a1?.unserved).toBe(0);
    expect(b1?.unserved).toBeCloseTo(3000);
    expect(result.lowAccessPop).toBe(10_000);
  });

  it('ranks one candidate site per under-supplied catchment', () => {
    expect(result.sites).toHaveLength(1);

    const [site] = result.sites;

    expect(site?.csd).toBe('B1');
    expect(site?.popNear).toBe(10_000);
    expect(site?.clinicsNear).toBe(1);
    expect(site?.unservedNear).toBeCloseTo(6000);
    // Town B needs 2.5 clinics to match the market and has 1.
    expect(site?.clinicGap).toBeCloseTo(1.5);
    // Town B is due north of the population centre, half the 50 km gap away.
    expect(site?.bearing).toBe('N');
    expect(site?.kmFromCentre).toBeCloseTo(24.9, 0);
  });

  it('classes dense areas urban and empty ones rural', () => {
    expect(a1?.setting).toBe('urban');
    expect(a1?.reachKm).toBe(3);
    expect(park?.setting).toBe('rural');
  });

  it('rates each clinic by its share of the residents in reach', () => {
    // Town A's 10,000 residents split over 4 clinics; town B's over 1.
    expect(result.clinics[0]).toMatchObject({
      setting: 'urban',
      popNear: 10_000,
      clinicsNear: 4,
      patientBase: 2500,
      peers: 'all',
    });
    expect(result.clinics[4]).toMatchObject({
      popNear: 10_000,
      clinicsNear: 1,
      patientBase: 10_000,
    });
    // b1 has more residents per clinic than all four in town A.
    expect(result.clinics[4]?.score).toBe(90);
    expect(result.clinics[4]?.level).toBe('veryLow');
    expect(result.clinics[0]?.score).toBe(40);
    expect(result.clinics[0]?.level).toBe('average');
  });

  it('widens the catchment with the radius', () => {
    const wide = analyseMarket(AREAS, CLINICS, {
      urbanKm: 60,
      ruralKm: 60,
    });

    // Everyone reaches every clinic, so every area sits at the average.
    expect(wide.areas[0]?.ratio).toBeCloseTo(1);
    expect(wide.areas[2]?.ratio).toBeCloseTo(1);
    expect(wide.lowAccessPop).toBe(0);
    expect(wide.sites).toHaveLength(0);
  });

  it('rates our practices, on a mapped clinic or as one more clinic', () => {
    const rated = analyseMarket(AREAS, CLINICS, CITY_3KM, [
      // On top of b1 (about 30 m away): takes b1's stats.
      { lat: 53.95, lng: -113.5054 },
      // 1 km west of b1: town B's residents now split over two clinics.
      { lat: 53.95, lng: -113.52 },
    ]);
    const [onB1, nextToB1] = rated.practices;

    expect(onB1).toMatchObject({
      matched: true,
      clinicIndex: 4,
      patientBase: 10_000,
    });
    expect(nextToB1).toMatchObject({
      matched: false,
      popNear: 10_000,
      clinicsNear: 2,
      patientBase: 5000,
      score: 80,
      level: 'veryLow',
    });
  });

  it('uses a known link to a mapped clinic over proximity', () => {
    // Placed 1 km from b1 but known to be b1, as when a practice's address is
    // off or the clinic moved.
    const [linked] = analyseMarket(AREAS, CLINICS, CITY_3KM, [
      { lat: 53.95, lng: -113.52, clinicIndex: 4 },
    ]).practices;

    expect(linked).toMatchObject({ matched: true, clinicIndex: 4 });
  });

  it('lets rural residents reach a clinic in the nearest town', () => {
    // 1,000 people over 100 km², 15 km north of town B: too far for a city
    // catchment, inside a rural one.
    const farms = area('farms', 1000, -113.5, 54.085);

    farms.km2 = 100;

    const withFarms = analyseMarket([...AREAS, farms], CLINICS, CITY_3KM);
    const farmStats = withFarms.areas[5];

    expect(farmStats?.setting).toBe('rural');
    // Nearest clinic (b1) is about 15 km away; reach adds the 3 km city radius.
    expect(farmStats?.reachKm).toBe(18);
    expect(farmStats?.clinicsNear).toBe(1);
    expect(withFarms.clinics[4]?.popNear).toBe(11_000);
    expect(withFarms.clinics[4]?.patientBase).toBe(11_000);
    // Town A's clinics are 65 km away: still out of reach.
    expect(withFarms.clinics[0]?.popNear).toBe(10_000);
  });

  it('handles a market with no clinics', () => {
    const empty = analyseMarket(AREAS, [], CITY_3KM);

    expect(empty.marketPer10k).toBe(0);
    expect(empty.areas[0]?.ratio).toBeNull();
    expect(empty.sites).toHaveLength(0);
  });
});

describe('quantileBreaks', () => {
  it('splits values into equal-sized classes', () => {
    expect(quantileBreaks([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)).toEqual([
      3, 5, 7, 9,
    ]);
  });

  it('collapses duplicate breaks', () => {
    expect(quantileBreaks([1, 1, 1, 1, 1, 9], 5)).toEqual([1]);
  });

  it('returns no breaks for no values', () => {
    expect(quantileBreaks([], 5)).toEqual([]);
  });
});

describe('classIndex', () => {
  it('puts a value on a break into the higher class', () => {
    expect(classIndex(0.49, [0.5, 0.8])).toBe(0);
    expect(classIndex(0.5, [0.5, 0.8])).toBe(1);
    expect(classIndex(2, [0.5, 0.8])).toBe(2);
  });
});
