/**
 * Rate every practice in our database for local competition and store the
 * result in public.practice_competition.
 *
 * It runs the Market Map's own analysis (web/app/(site)/market/_lib/analysis.ts)
 * over the census areas and open-data clinics in the database, so a stored
 * rating always matches what the map shows for the same catchment. One region
 * (province or state) is one market: a practice is rated against every
 * clinic in its region in the same setting (urban or rural).
 *
 * Usage, from the repo root (Node 23.6 or later strips the types itself):
 *
 *   node --experimental-strip-types tools/market-data/rate_practices.mts \
 *     --region CA-AB [--catchment standard] [--apply]
 *
 * Reads the database at $DATABASE_URL (default: the local Supabase stack).
 * Writes supabase/seeds/60-practice-competition-<country>-<region>.sql, keyed
 * on practice slug so it survives a local reset; --apply also runs it with
 * psql. Never point DATABASE_URL at a hosted project without being asked.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CATCHMENT_PRESETS,
  type CatchmentKey,
  type PracticeInput,
  analyseMarket,
  isCatchmentKey,
} from '../../web/app/(site)/market/_lib/analysis.ts';
import type {
  MarketArea,
  MarketClinic,
} from '../../web/app/(site)/market/_lib/types.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOCAL_DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

function parseArgs(argv: string[]) {
  let region = '';
  let catchment: CatchmentKey = 'standard';
  let apply = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '--region') region = argv[++i] ?? '';
    else if (arg === '--catchment') {
      const value = argv[++i] ?? '';

      if (!isCatchmentKey(value)) throw new Error(`Unknown catchment "${value}"`);

      catchment = value;
    } else if (arg === '--apply') apply = true;
    else throw new Error(`Unknown argument "${arg}"`);
  }

  const match = /^([A-Z]{2})-([A-Z]{2})$/.exec(region);

  if (!match) throw new Error('--region must look like CA-AB or US-WA');

  return { country: match[1]!, region: match[2]!, catchment, apply };
}

function psql(db: string, args: string[]): string {
  return execFileSync('psql', [db, '-X', '-v', 'ON_ERROR_STOP=1', ...args], {
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
  });
}

/** Run a query that returns one json value and parse it. */
function queryJson<T>(db: string, sql: string): T {
  return JSON.parse(psql(db, ['-At', '-c', sql]).trim()) as T;
}

/** A SQL string literal; '' doubled. */
function lit(value: string | number | null): string {
  if (value === null) return 'null';
  if (typeof value === 'number') return String(value);

  return `'${value.replace(/'/g, "''")}'`;
}

interface PracticeRow {
  slug: string;
  lat: number;
  lng: number;
  clinic_source_id: string | null;
}

interface ClinicRow extends MarketClinic {
  source_id: string;
}

function main() {
  const { country, region, catchment, apply } = parseArgs(process.argv.slice(2));
  const db = process.env.DATABASE_URL ?? LOCAL_DB;
  const where = `country = ${lit(country)} and region = ${lit(region)}`;

  const vintage = queryJson<number | null>(
    db,
    `select to_json(max(vintage)) from public.census_areas where ${where}`,
  );

  if (vintage === null) throw new Error(`No census areas for ${country}-${region}`);

  const areas = queryJson<MarketArea[]>(
    db,
    `select coalesce(json_agg(json_build_object(
        'id', geo_id, 'pop', population, 'dwellings', dwellings,
        'km2', land_km2, 'csd', municipality,
        'c', json_build_array(
          round(st_x(centroid::extensions.geometry)::numeric, 6),
          round(st_y(centroid::extensions.geometry)::numeric, 6))
      ) order by geo_id), '[]')
     from public.census_areas where ${where} and vintage = ${vintage}`,
  ).map((area) => ({ ...area, km2: Number(area.km2) }));

  const clinics = queryJson<ClinicRow[]>(
    db,
    `select coalesce(json_agg(json_build_object(
        'id', source || '/' || source_id, 'source_id', source_id,
        'name', name, 'website', website, 'addr', address,
        'lat', st_y(location::extensions.geometry),
        'lng', st_x(location::extensions.geometry)
      ) order by source, source_id), '[]')
     from public.market_clinics where ${where}`,
  );

  const release = queryJson<string | null>(
    db,
    `select to_json(max(source_release)) from public.market_clinics where ${where}`,
  );

  // Practices in the region with a location and a slug (the seed's key).
  // country is stored as ISO alpha-2 on practices too; state holds the
  // province or state code.
  const practices = queryJson<PracticeRow[]>(
    db,
    `select coalesce(json_agg(json_build_object(
        'slug', p.slug, 'lat', p.latitude, 'lng', p.longitude,
        'clinic_source_id', (
          select mc.source_id from public.market_clinics mc
          where mc.practice_id = p.id
          order by mc.source_id limit 1)
      ) order by p.slug), '[]')
     from public.practices p
     where p.country = ${lit(country)} and p.state = ${lit(region)}
       and p.latitude is not null and p.longitude is not null
       and p.slug is not null`,
  );

  const clinicIndex = new Map(clinics.map((clinic, i) => [clinic.source_id, i]));
  const inputs: PracticeInput[] = practices.map((practice) => {
    const linked =
      practice.clinic_source_id === null
        ? undefined
        : clinicIndex.get(practice.clinic_source_id);

    return linked === undefined
      ? { lat: practice.lat, lng: practice.lng }
      : { lat: practice.lat, lng: practice.lng, clinicIndex: linked };
  });

  const preset = CATCHMENT_PRESETS[catchment];
  const started = performance.now();
  const analysis = analyseMarket(areas, clinics, preset, inputs);
  const elapsed = Math.round(performance.now() - started);

  const rows = practices.map((practice, i) => {
    const rating = analysis.practices[i]!;
    const matched =
      rating.clinicIndex === null ? null : clinics[rating.clinicIndex]!.source_id;

    return `  (${[
      lit(practice.slug),
      lit(rating.setting),
      lit(rating.reachKm),
      lit(Math.round(rating.popNear)),
      lit(rating.clinicsNear),
      lit(Math.round(rating.patientBase * 10) / 10),
      lit(rating.score),
      lit(rating.peers),
      lit(rating.level),
      lit(matched),
    ].join(', ')})`;
  });

  const file = join(
    ROOT,
    'supabase',
    'seeds',
    `60-practice-competition-${country.toLowerCase()}-${region.toLowerCase()}.sql`,
  );

  const sql = `-- ============================================================================
-- Seed: competition ratings for ${rows.length} practices in ${country}-${region}
-- Generated by tools/market-data/rate_practices.mts on ${new Date().toISOString().slice(0, 10)}. Do not edit by
-- hand: re-run the script after the census areas, the open clinic data or
-- the practices change.
-- Inputs: ${areas.length} census areas (vintage ${vintage}), ${clinics.length} open-data clinics
--   (release ${release ?? 'unknown'}), catchment "${catchment}" (${preset.urbanKm} km urban,
--   up to ${preset.ruralKm} km rural).
-- Keyed on practice slug and the clinic's source id, so it survives a local
-- reset as long as it loads after the practice and market clinic seeds.
-- ============================================================================

insert into public.practice_competition (
  practice_id, catchment, urban_km, rural_km, setting, reach_km,
  residents_in_reach, clinics_nearby, residents_per_clinic, score,
  peer_group, level, matched_clinic_id, census_vintage, clinic_release,
  computed_at
)
select
  p.id, ${lit(catchment)}, ${preset.urbanKm}, ${preset.ruralKm}, v.setting, v.reach_km,
  v.residents_in_reach, v.clinics_nearby, v.residents_per_clinic, v.score,
  v.peer_group, v.level, mc.id, ${vintage}, ${lit(release)},
  now()
from (values
${rows.join(',\n')}
) as v(slug, setting, reach_km, residents_in_reach, clinics_nearby,
       residents_per_clinic, score, peer_group, level, clinic_source_id)
join public.practices p on p.slug = v.slug
left join public.market_clinics mc
  on mc.source = 'overture' and mc.source_id = v.clinic_source_id
on conflict (practice_id) do update set
  catchment = excluded.catchment,
  urban_km = excluded.urban_km,
  rural_km = excluded.rural_km,
  setting = excluded.setting,
  reach_km = excluded.reach_km,
  residents_in_reach = excluded.residents_in_reach,
  clinics_nearby = excluded.clinics_nearby,
  residents_per_clinic = excluded.residents_per_clinic,
  score = excluded.score,
  peer_group = excluded.peer_group,
  level = excluded.level,
  matched_clinic_id = excluded.matched_clinic_id,
  census_vintage = excluded.census_vintage,
  clinic_release = excluded.clinic_release,
  computed_at = excluded.computed_at;
`;

  if (rows.length === 0) {
    console.log(`No practices with a location in ${country}-${region}; nothing written.`);

    return;
  }

  writeFileSync(file, sql);

  const levels = new Map<string, number>();

  for (const rating of analysis.practices) {
    levels.set(rating.level, (levels.get(rating.level) ?? 0) + 1);
  }

  console.log(
    `${country}-${region}: ${areas.length} areas, ${clinics.length} clinics, ` +
      `${practices.length} practices rated in ${elapsed} ms ` +
      `(${analysis.practices.filter((r) => r.matched).length} on a mapped clinic).`,
  );
  console.log('Levels:', Object.fromEntries(levels));
  console.log(`Wrote ${file}`);

  if (apply) {
    process.stdout.write(psql(db, ['-q', '-f', file]));
    console.log('Applied.');
  }
}

main();
