#!/usr/bin/env python3
"""Independent validation + sanity analysis of out/<slug>/{areas.geojson,clinics.json,meta.json}.

    python3 -I tools/market-data/validate_and_analyze.py --root <root> edmonton:1420000 calgary:1480000
    python3 -I tools/market-data/validate_and_analyze.py --root <root> alberta:4262635 edmonton calgary

<root> is the build directory passed to build_markets.py. Each further argument
is <slug>[:<expected population>]. Exits non-zero if any check fails.
When several markets are given, every DA that appears in two of them must have
the same pop, dwellings, km2 and csd in both (e.g. a province and its metros).
Standard library only; shares no code with build_markets.py.
"""
import json
import math
import os
import re
import statistics
import sys

ROOT = os.getcwd()             # overridden by --root
LNG_RANGE = (-120.1, -109.9)   # Alberta, with a small margin
LAT_RANGE = (48.9, 60.1)
SIZE_TARGET = 2_500_000          # metro markets (meta has "cmauid")
SIZE_TARGET_PROVINCE = 5_000_000  # province markets (meta has "pruid")
CATCHMENT_M = 3000.0

AREA_KEYS = ["id", "pop", "dwellings", "km2", "c", "csd"]
CLINIC_KEYS = ["id", "name", "lat", "lng", "website", "addr"]
META_KEYS = ["slug", "name", "cmauid", "bbox", "population", "areas", "clinics", "sources"]
META_KEYS_PROVINCE = ["slug", "name", "pruid", "bbox", "population", "areas", "clinics", "sources"]
SOURCE_KEYS = ["name", "url", "licence", "retrieved", "vintage"]


def is_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def decimals_ok(v, n):
    return abs(round(v, n) - v) < 1e-12


def in_ring(x, y, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def polys(geom):
    return [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]


def in_geom(x, y, geom):
    for p in polys(geom):
        if in_ring(x, y, p[0]) and not any(in_ring(x, y, h) for h in p[1:]):
            return True
    return False


def signed_area(ring):
    return sum(ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
               for i in range(len(ring) - 1)) / 2


def haversine(lng1, lat1, lng2, lat2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = (math.sin((p2 - p1) / 2) ** 2
         + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2)
    return 2 * 6371008.8 * math.asin(math.sqrt(a))


def check_market(slug, expected_pop):
    d = os.path.join(ROOT, "out", slug)
    fails, notes = [], []

    def check(cond, msg):
        if not cond:
            fails.append(msg)
        return cond

    with open(os.path.join(d, "areas.geojson"), encoding="utf-8") as f:
        areas = json.load(f)
    with open(os.path.join(d, "clinics.json"), encoding="utf-8") as f:
        clinics = json.load(f)
    with open(os.path.join(d, "meta.json"), encoding="utf-8") as f:
        meta = json.load(f)
    size = os.path.getsize(os.path.join(d, "areas.geojson"))
    province = "pruid" in meta
    size_target = SIZE_TARGET_PROVINCE if province else SIZE_TARGET

    # ---- areas
    check(areas.get("type") == "FeatureCollection", "areas: not a FeatureCollection")
    feats = areas["features"]
    ids = set()
    bad_props = bad_types = bad_coords = bad_c = c_outside_poly = bad_rings = bad_prec = 0
    cw_exterior = ccw_exterior = 0
    gx0 = gy0 = float("inf")
    gx1 = gy1 = float("-inf")
    nverts = 0
    for ft in feats:
        p = ft.get("properties") or {}
        if ft.get("type") != "Feature" or list(p.keys()) != AREA_KEYS:
            bad_props += 1
            continue
        ok = (isinstance(p["id"], str) and re.fullmatch(r"\d{8}", p["id"]) is not None
              and is_int(p["pop"]) and p["pop"] >= 0
              and is_int(p["dwellings"]) and p["dwellings"] >= 0
              and is_num(p["km2"]) and p["km2"] >= 0 and decimals_ok(p["km2"], 3)
              and isinstance(p["c"], list) and len(p["c"]) == 2 and all(is_num(v) for v in p["c"])
              and all(decimals_ok(v, 5) for v in p["c"])
              and isinstance(p["csd"], str) and p["csd"].strip() != "")
        if not ok:
            bad_types += 1
            continue
        ids.add(p["id"])
        g = ft.get("geometry") or {}
        if g.get("type") not in ("Polygon", "MultiPolygon"):
            bad_rings += 1
            continue
        x0 = y0 = float("inf")
        x1 = y1 = float("-inf")
        for poly in polys(g):
            for k, ring in enumerate(poly):
                if len(ring) < 4 or ring[0] != ring[-1]:
                    bad_rings += 1
                if k == 0:
                    if signed_area(ring) > 0:
                        ccw_exterior += 1
                    else:
                        cw_exterior += 1
                for pt in ring:
                    nverts += 1
                    x, y = pt[0], pt[1]
                    if len(pt) != 2 or not (LNG_RANGE[0] <= x <= LNG_RANGE[1]
                                            and LAT_RANGE[0] <= y <= LAT_RANGE[1]):
                        bad_coords += 1
                    if not (decimals_ok(x, 5) and decimals_ok(y, 5)):
                        bad_prec += 1
                    x0, y0, x1, y1 = min(x0, x), min(y0, y), max(x1, x), max(y1, y)
        cx, cy = p["c"]
        if not (x0 <= cx <= x1 and y0 <= cy <= y1):
            bad_c += 1
        elif not in_geom(cx, cy, g):
            c_outside_poly += 1
        gx0, gy0, gx1, gy1 = min(gx0, x0), min(gy0, y0), max(gx1, x1), max(gy1, y1)

    pop = sum(ft["properties"]["pop"] for ft in feats)
    check(bad_props == 0, f"areas: {bad_props} features whose properties are not exactly {AREA_KEYS}")
    check(bad_types == 0, f"areas: {bad_types} features with wrong property types")
    check(len(ids) == len(feats), f"areas: ids not unique ({len(ids)} ids / {len(feats)} features)")
    check(bad_rings == 0, f"areas: {bad_rings} invalid geometries/rings")
    check(bad_coords == 0, f"areas: {bad_coords} coordinates outside lng {LNG_RANGE} / lat {LAT_RANGE}")
    check(bad_prec == 0, f"areas: {bad_prec} coordinates with more than 5 decimals")
    check(bad_c == 0, f"areas: {bad_c} 'c' points outside their feature bbox")
    check(c_outside_poly == 0, f"areas: {c_outside_poly} 'c' points inside bbox but outside the polygon")
    check(size <= size_target, f"areas: file is {size} bytes (> {size_target})")
    if expected_pop:
        check(abs(pop - expected_pop) / expected_pop < 0.01,
              f"areas: population {pop} not within 1% of expected {expected_pop}")

    # ---- clinics
    check(isinstance(clinics, list), "clinics: not an array")
    cids = set()
    bad_clinic = clinic_out = 0
    for c in clinics:
        ok = (isinstance(c, dict) and list(c.keys()) == CLINIC_KEYS
              and isinstance(c["id"], str)
              and re.fullmatch(r"osm/(node|way|relation)/\d+|overture/[0-9a-f-]+", c["id"]) is not None
              and is_num(c["lat"]) and is_num(c["lng"])
              and decimals_ok(c["lat"], 6) and decimals_ok(c["lng"], 6)
              and all(c[k] is None or (isinstance(c[k], str) and c[k].strip() != "")
                      for k in ("name", "website", "addr")))
        if not ok:
            bad_clinic += 1
            continue
        cids.add(c["id"])
        if not (gx0 <= c["lng"] <= gx1 and gy0 <= c["lat"] <= gy1
                and LNG_RANGE[0] <= c["lng"] <= LNG_RANGE[1]
                and LAT_RANGE[0] <= c["lat"] <= LAT_RANGE[1]):
            clinic_out += 1
    check(bad_clinic == 0, f"clinics: {bad_clinic} records with wrong keys/types")
    check(len(cids) == len(clinics), "clinics: ids not unique")
    check(clinic_out == 0, f"clinics: {clinic_out} outside the areas bbox / Alberta range")

    # ---- meta
    keys = META_KEYS_PROVINCE if province else META_KEYS
    check(list(meta.keys()) == keys, f"meta: keys are {list(meta.keys())}")
    check(meta.get("slug") == slug, "meta: slug mismatch")
    check(isinstance(meta.get(keys[2]), str), f"meta: {keys[2]} is not a string")
    check(meta.get("population") == pop, "meta: population != sum of area pop")
    check(meta.get("areas") == len(feats), "meta: areas != feature count")
    check(meta.get("clinics") == len(clinics), "meta: clinics != clinic count")
    mb = meta.get("bbox") or []
    check(len(mb) == 4 and all(abs(a - b) < 1e-9 for a, b in zip(mb, (gx0, gy0, gx1, gy1))),
          f"meta: bbox {mb} != computed {(gx0, gy0, gx1, gy1)}")
    for s in meta.get("sources", []):
        check(list(s.keys()) == SOURCE_KEYS and all(isinstance(v, str) and v for v in s.values()),
              f"meta: bad source entry {s.get('name')}")
        check(re.fullmatch(r"\d{4}-\d{2}-\d{2}", s.get("retrieved", "")) is not None,
              "meta: source 'retrieved' not an ISO date")
    check(len(meta.get("sources", [])) >= 2, "meta: fewer than 2 sources")

    zero_pop = sum(1 for ft in feats if ft["properties"]["pop"] == 0)
    notes.append(f"areas.geojson {size:,} bytes, {len(feats)} features, {nverts:,} vertices, "
                 f"{sum(1 for ft in feats if ft['geometry']['type'] == 'MultiPolygon')} MultiPolygon")
    notes.append(f"exterior ring winding: {ccw_exterior} counter-clockwise, {cw_exterior} clockwise")
    notes.append(f"population {pop:,}; dwellings "
                 f"{sum(ft['properties']['dwellings'] for ft in feats):,}; "
                 f"land area {sum(ft['properties']['km2'] for ft in feats):,.1f} km2; "
                 f"{zero_pop} DAs with pop 0")
    notes.append(f"bbox {[gx0, gy0, gx1, gy1]}")
    notes.append(f"clinics {len(clinics)}: {sum(1 for c in clinics if c['name'])} named, "
                 f"{sum(1 for c in clinics if c['website'])} with website, "
                 f"{sum(1 for c in clinics if c['addr'])} with addr; by type "
                 + ", ".join(f"{t} {sum(1 for c in clinics if c['id'].split('/')[1] == t)}"
                             for t in ("node", "way", "relation")))
    return feats, clinics, meta, fails, notes


def analyze(feats, clinics):
    props = [ft["properties"] for ft in feats]
    pop = sum(p["pop"] for p in props)
    out = {"das": len(props), "population": pop, "clinics": len(clinics),
           "clinics_per_10k": len(clinics) / pop * 10000}

    # Two-step floating catchment, 3 km, DA demand located at point "c".
    ratios = []
    no_demand = 0
    for c in clinics:
        demand = sum(p["pop"] for p in props
                     if haversine(c["lng"], c["lat"], p["c"][0], p["c"][1]) <= CATCHMENT_M)
        if demand > 0:
            ratios.append(1.0 / demand)
        else:
            ratios.append(0.0)
            no_demand += 1
    scores = []
    for p in props:
        s = sum(r for c, r in zip(clinics, ratios)
                if haversine(c["lng"], c["lat"], p["c"][0], p["c"][1]) <= CATCHMENT_M)
        scores.append(s * 10000)
    out["clinics_with_no_pop_in_3km"] = no_demand
    out["median_score_all_das"] = statistics.median(scores)
    pos = [s for s, p in zip(scores, props) if p["pop"] > 0]
    out["median_score_populated_das"] = statistics.median(pos)
    # population-weighted median
    acc, half, wmed = 0, pop / 2, None
    for s, p in sorted(zip(scores, [p["pop"] for p in props])):
        acc += p
        if acc >= half:
            wmed = s
            break
    out["median_score_pop_weighted"] = wmed
    out["max_score"] = max(scores)
    zero_pop = sum(p["pop"] for s, p in zip(scores, props) if s == 0)
    out["das_score_zero"] = sum(1 for s in scores if s == 0)
    out["pop_share_score_zero"] = zero_pop / pop
    # mass check: population-weighted mean score * pop / 10000 == clinics that have demand
    out["mass_check_clinics"] = sum(s * p["pop"] for s, p in zip(scores, props)) / 10000

    # Residents per clinic for the 5 most populous municipalities. A clinic belongs to
    # the CSD of the DA polygon that contains it.
    boxes = []
    for ft in feats:
        xs = [pt[0] for poly in polys(ft["geometry"]) for pt in poly[0]]
        ys = [pt[1] for poly in polys(ft["geometry"]) for pt in poly[0]]
        boxes.append((min(xs), min(ys), max(xs), max(ys)))
    csd_pop, csd_clin, unassigned = {}, {}, 0
    for p in props:
        csd_pop[p["csd"]] = csd_pop.get(p["csd"], 0) + p["pop"]
    for c in clinics:
        hit = None
        for ft, b in zip(feats, boxes):
            if b[0] <= c["lng"] <= b[2] and b[1] <= c["lat"] <= b[3] \
                    and in_geom(c["lng"], c["lat"], ft["geometry"]):
                hit = ft["properties"]["csd"]
                break
        if hit is None:
            unassigned += 1
        else:
            csd_clin[hit] = csd_clin.get(hit, 0) + 1
    out["clinics_not_inside_any_output_polygon"] = unassigned
    top5 = sorted(csd_pop, key=lambda k: -csd_pop[k])[:5]
    rows = [(k, csd_pop[k], csd_clin.get(k, 0),
             (csd_pop[k] / csd_clin[k]) if csd_clin.get(k) else float("inf")) for k in top5]
    out["top5_csd_by_residents_per_clinic"] = sorted(rows, key=lambda r: r[3])
    out["csd_count"] = len(csd_pop)
    return out


def main():
    global ROOT
    args = sys.argv[1:]
    if args[:1] == ["--root"] and len(args) >= 2:
        ROOT = os.path.abspath(args[1])
        args = args[2:]
    rc = 0
    loaded = {}
    for arg in args:
        slug, _, exp = arg.partition(":")
        feats, clinics, meta, fails, notes = check_market(slug, int(exp) if exp else None)
        loaded[slug] = {ft["properties"]["id"]: ft["properties"] for ft in feats}
        print(f"=== {slug} ({meta.get('name')}) ===")
        print("VALIDATION:", "PASS" if not fails else f"FAIL ({len(fails)})")
        for f in fails:
            print("  FAIL:", f)
        for n in notes:
            print("  ", n)
        a = analyze(feats, clinics)
        print("ANALYSIS:")
        for k, v in a.items():
            if k == "top5_csd_by_residents_per_clinic":
                print("  5 most populous CSDs, ranked by residents per clinic:")
                for name, p, c, r in v:
                    print(f"     {name:22s} pop {p:>9,}  clinics {c:>4}  residents/clinic "
                          + (f"{r:,.0f}" if math.isfinite(r) else "n/a (0 clinics)"))
            elif isinstance(v, float):
                print(f"  {k}: {v:.4f}")
            else:
                print(f"  {k}: {v}")
        if fails:
            rc = 1

    # ---- markets that share DAs (a province and its metros) must agree on them
    slugs = list(loaded)
    for i, a in enumerate(slugs):
        for b in slugs[i + 1:]:
            shared = loaded[a].keys() & loaded[b].keys()
            if not shared:
                continue
            diff = [k for k in shared
                    if any(loaded[a][k][f] != loaded[b][k][f] for f in ("pop", "dwellings", "km2", "csd"))]
            small, big = sorted((a, b), key=lambda s: len(loaded[s]))
            missing = len(loaded[small]) - len(shared)
            pop = sum(loaded[small][k]["pop"] for k in shared)
            ok = not diff
            print(f"=== overlap {a} / {b}: {len(shared)} shared DAs (pop {pop:,}); "
                  f"{missing} DAs of {small} not in {big}; {len(diff)} differ -> "
                  + ("PASS" if ok else "FAIL"))
            for k in diff[:10]:
                print(f"  FAIL: DA {k}: {a} {loaded[a][k]} vs {b} {loaded[b][k]}")
            if not ok:
                rc = 1
    sys.exit(rc)


if __name__ == "__main__":
    main()
