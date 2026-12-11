#!/usr/bin/env python3
"""Download dental clinics for built markets from Overture Maps Places.

Overture Places is the clinic universe for the market map: in Alberta it lists
about four times as many dental clinics as OpenStreetMap, and its licences
(CDLA-Permissive-2.0 / Apache-2.0) allow commercial reuse without share-alike.

Needs DuckDB, so run it with a Python that has it — not `python3 -I`:

    python3 -m venv <root>/venv && <root>/venv/bin/pip install duckdb
    <root>/venv/bin/python tools/market-data/fetch_overture.py 835:edmonton 825:calgary --root <root>
    <root>/venv/bin/python tools/market-data/fetch_overture.py PR48:alberta --root <root>   # whole province

Run it after `build_markets.py fetch` (it needs the area boundaries to know each
market's extent) and before `build_markets.py build --clinics overture`.
Writes <root>/downloads/overture_places_<slug>/{places.json,fetch_info.json}.
"""
import argparse
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_markets as bm  # noqa: E402

import duckdb  # noqa: E402

# Overture publishes monthly; see https://docs.overturemaps.org/release/latest/
DEFAULT_RELEASE = "2026-11-18.0"
S3_PATH = "s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*"


def market_bbox(paths, cmauid):
    _, _, das, _ = bm.load_market_definition(paths, cmauid)
    cds = sorted({i[:4] for i in das})
    raw = bm.load_da_features(paths, cds, set(das))
    boxes = [bm.geom_bbox(g) for g, _ in raw.values()]
    return (min(b[0] for b in boxes), min(b[1] for b in boxes),
            max(b[2] for b in boxes), max(b[3] for b in boxes))


def fetch(con, release, bbox):
    w, s, e, n = bbox
    src = f"read_parquet('{S3_PATH.format(release=release)}', hive_partitioning=1)"
    rows = con.execute(f"""
        SELECT id,
               names.primary                  AS name,
               taxonomy.primary               AS category,
               confidence,
               operating_status,
               websites[1]                    AS website,
               phones[1]                      AS phone,
               addresses[1].freeform          AS addr,
               addresses[1].locality          AS locality,
               bbox.xmin                      AS lng,
               bbox.ymin                      AS lat,
               list_distinct([x.dataset FOR x IN sources]) AS datasets
        FROM {src}
        WHERE bbox.xmin BETWEEN ? AND ? AND bbox.ymin BETWEEN ? AND ?
          AND basic_category = 'dental_clinic'
        ORDER BY id
    """, [w, e, s, n]).fetchall()
    keys = ("id", "name", "category", "confidence", "operating_status", "website",
            "phone", "addr", "locality", "lng", "lat", "datasets")
    return [dict(zip(keys, r)) for r in rows]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("markets", nargs="+", type=bm.parse_market, metavar="CMAUID:slug|PRxx:slug")
    ap.add_argument("--root", required=True, help="build directory passed to build_markets.py")
    ap.add_argument("--release", default=DEFAULT_RELEASE, help=f"Overture release (default {DEFAULT_RELEASE})")
    args = ap.parse_args()
    paths = bm.Paths(args.root)

    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
    for cmauid, slug in args.markets:
        bbox = market_bbox(paths, cmauid)
        places = fetch(con, args.release, bbox)
        d = paths.overture_dir(slug)
        os.makedirs(d, exist_ok=True)
        bm.write_json(os.path.join(d, "places.json"), places)
        bm.write_json(os.path.join(d, "fetch_info.json"), {
            "release": args.release, "bbox": list(bbox), "places": len(places),
            "retrieved": datetime.date.today().isoformat(),
        }, compact=False)
        print(f"[fetch] Overture dental clinics {slug}: {len(places)} places")


if __name__ == "__main__":
    main()
