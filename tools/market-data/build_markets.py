#!/usr/bin/env python3
"""Build small-area population + dental clinic files for Canadian census metro areas
and whole provinces.

Standard library only. Run with `python3 -I` (isolated mode) because it reads
downloaded, untrusted files.

Usage (all paths are derived from --root, a scratch directory outside the repo;
see publish.py for the full pipeline):

    python3 -I tools/market-data/build_markets.py fetch 835:edmonton 825:calgary --root <root>
    python3 -I tools/market-data/build_markets.py build 835:edmonton 825:calgary --root <root>
    python3 -I tools/market-data/build_markets.py all   835:edmonton 825:calgary --root <root>  # fetch (cached) + build
    python3 -I tools/market-data/build_markets.py fetch PR48:alberta --no-osm --root <root>
    python3 -I tools/market-data/build_markets.py build PR48:alberta --root <root>

Each market argument is <CMAUID>:<slug> (a census metropolitan area, e.g. 835 =
Edmonton) or PR<PRUID>:<slug> (a whole province or territory, e.g. PR48 =
Alberta: every dissemination area in it). `fetch` only downloads what is missing
(use --refresh-osm to re-query Overpass, --no-osm to skip it when clinics come
from Overture). `build` works offline from downloads/.

Province markets use variable simplification: each DA gets a tolerance that
grows with its size, so large rural DAs are simplified much more than small
urban ones. Arcs shared by two DAs keep the finer of the two tolerances, so
borders stay shared (no gaps or slivers).

Inputs (all public):
  * Statistics Canada table 98-10-0015-01 (population and dwelling counts by DA,
    with the PR > CD > CSD > DA hierarchy in its metadata file)
  * Statistics Canada table 98-10-0003-01 (CMA/CA and their member CSDs)
  * Statistics Canada 2021 cartographic boundary file, dissemination areas,
    served by the official ArcGIS REST service (layer lda_000b21s_e)
  * OpenStreetMap via the Overpass API
"""
import argparse
import csv
import datetime
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

USER_AGENT = "data-fetch/1.0 (python-urllib)"

TABLE_DA = "98100015"   # pop + dwellings by CSD and DA
TABLE_CMA = "98100003"  # CMA/CA and member CSDs
TABLE_URL = "https://www150.statcan.gc.ca/n1/tbl/csv/{pid}-eng.zip"
TABLE_PAGE = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid={pid}01"

DA_LAYER = ("https://geo.statcan.gc.ca/geo_wa/rest/services/2021/"
            "Cartographic_boundary_files/MapServer/12")
DA_PAGE_SIZE = 250

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

STATCAN_LICENCE = "Statistics Canada Open Licence (https://www.statcan.gc.ca/en/reference/licence)"
OSM_LICENCE = "ODbL 1.0 (https://www.openstreetmap.org/copyright) (c) OpenStreetMap contributors"
OVERTURE_LICENCE = ("CDLA-Permissive-2.0 and Apache-2.0 (https://docs.overturemaps.org/attribution/) "
                    "(c) Overture Maps Foundation")

# Overture Places filters. Confidence is Overture's own 0-1 score that the place exists.
OVERTURE_MIN_CONFIDENCE = 0.5
OVERTURE_EXCLUDED_CATEGORIES = {"dental_hygiene", "dental_laboratory", "dental_supply_store"}
# One clinic often appears several times (the practice, each dentist, an old name).
# Listings this close that share a phone, website or name are treated as one clinic.
OVERTURE_DEDUPE_METRES = 250.0
# Websites that many unrelated businesses share; never evidence of a duplicate.
SHARED_DOMAINS = {"facebook.com", "m.facebook.com", "instagram.com", "linktr.ee", "google.com",
                  "plus.google.com", "sites.google.com", "business.site", "yellowpages.ca",
                  "yelp.ca", "yelp.com"}
# Denturists make dentures; they are not dental clinics, but Overture files many under one.
OVERTURE_EXCLUDED_NAME = re.compile(r"\bdentur", re.IGNORECASE)

SIZE_TARGET_BYTES = 2_500_000
# Simplification tolerances (metres) tried in order until areas.geojson fits the target.
SIMPLIFY_INTERVALS_M = [0, 3, 5, 8, 12, 16, 20, 25, 30, 40, 50, 65, 80, 100]
DEDUPE_METRES = 25.0

# Province markets: size target, and per-DA tolerance = factor x sqrt(DA land area),
# with the factor tried in order until areas.geojson fits. sqrt(area) is the DA's
# linear size, so the tolerance is a fixed share of it: a 0.2 km2 city DA at
# factor 0.005 gets ~2 m, a 1,000 km2 rural DA ~160 m.
PROVINCE_SIZE_TARGET_BYTES = 4_500_000
PROVINCE_SIMPLIFY_FACTORS = [0.002, 0.003, 0.004, 0.005, 0.006, 0.008, 0.01, 0.0125, 0.015,
                             0.02, 0.025, 0.03, 0.04, 0.05]
PROVINCE_MIN_INTERVAL_M = 1.0    # 5 decimals is ~1 m; below that simplification is moot
PROVINCE_MAX_INTERVAL_M = 1000.0


def log(*a):
    print(*a, file=sys.stderr, flush=True)


# --------------------------------------------------------------------------- paths

class Paths:
    def __init__(self, root):
        self.root = os.path.abspath(root)
        self.downloads = os.path.join(self.root, "downloads")
        self.work = os.path.join(self.root, "work")
        self.out = os.path.join(self.root, "out")
        self.mapshaper = os.path.join(self.root, "tools", "node_modules", ".bin", "mapshaper")

    def table_dir(self, pid):
        return os.path.join(self.downloads, "statcan_" + pid)

    def table_csv(self, pid, meta=False):
        return os.path.join(self.table_dir(pid), "extracted",
                            pid + ("_MetaData.csv" if meta else ".csv"))

    def da_dir(self, cd):
        return os.path.join(self.downloads, "statcan_da_cbf_cd" + cd)

    def osm_dir(self, slug):
        return os.path.join(self.downloads, "osm_overpass_" + slug)

    def overture_dir(self, slug):
        return os.path.join(self.downloads, "overture_places_" + slug)


# --------------------------------------------------------------------------- http

def http_get(url, data=None, timeout=180):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def today():
    return datetime.date.today().isoformat()


def write_json(path, obj, compact=True):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        if compact:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        else:
            json.dump(obj, f, ensure_ascii=False, indent=2)
            f.write("\n")
    os.replace(tmp, path)


def read_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# --------------------------------------------------------------------------- StatCan tables

def fetch_table(paths, pid):
    d = paths.table_dir(pid)
    if os.path.exists(paths.table_csv(pid)) and os.path.exists(paths.table_csv(pid, True)) \
            and os.path.exists(os.path.join(d, "fetch_info.json")):
        log(f"[fetch] table {pid}: cached")
        return
    os.makedirs(os.path.join(d, "extracted"), exist_ok=True)
    url = TABLE_URL.format(pid=pid)
    log(f"[fetch] table {pid}: {url}")
    blob = http_get(url)
    zpath = os.path.join(d, f"{pid}-eng.zip")
    with open(zpath, "wb") as f:
        f.write(blob)
    # Extract only the two expected members, by exact name, to fixed paths.
    with zipfile.ZipFile(zpath) as z:
        for member, dest in ((pid + ".csv", paths.table_csv(pid)),
                             (pid + "_MetaData.csv", paths.table_csv(pid, True))):
            with z.open(member) as src, open(dest, "wb") as dst:
                while True:
                    chunk = src.read(1 << 20)
                    if not chunk:
                        break
                    dst.write(chunk)
    write_json(os.path.join(d, "fetch_info.json"),
               {"url": url, "bytes": len(blob), "retrieved": today()}, compact=False)


def read_table_members(meta_path):
    """Return geography members from a StatCan *_MetaData.csv:
    list of dicts {id, parent, name, code} (code = classification code without brackets)."""
    members = []
    section = None
    with open(meta_path, encoding="utf-8-sig", newline="") as f:
        for row in csv.reader(f):
            if not row:
                section = None
                continue
            if row[0] == "Dimension ID" and len(row) > 4 and row[1] == "Member Name":
                section = "members"
                idx = {name: i for i, name in enumerate(row)}
                continue
            if section == "members":
                if row[0] != "1":      # dimension 1 = geography
                    continue
                members.append({
                    "id": row[idx["Member ID"]],
                    "parent": row[idx["Parent Member ID"]],
                    "name": row[idx["Member Name"]],
                    "code": row[idx["Classification Code"]].strip("[]"),
                })
    return members


def read_table_rows(csv_path):
    """Return {member id (Coordinate): row dict keyed by simplified column name}."""
    out = {}
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        r = csv.reader(f)
        header = next(r)
        cols = {}
        for i, h in enumerate(header):
            if h == "Symbols":
                continue
            m = re.match(r".*?: (.*?) \[\d+\]$", h)
            cols[m.group(1) if m else h] = i
        for row in r:
            if len(row) < len(header):
                continue
            rec = {k: row[i] for k, i in cols.items()}
            out[rec["Coordinate"]] = rec
    return out


def to_int(s):
    """StatCan count -> int, or None when suppressed / not available ('..', 'x', '')."""
    s = (s or "").strip()
    if not s or not re.fullmatch(r"-?\d+", s):
        return None
    return int(s)


def is_province(code):
    return code.startswith("PR")


def add_csd_das(das, notes, csduid, cm, children, da_rows):
    """Add every DA child of CSD member `cm` (table 98-10-0015-01) to `das`."""
    for m in children.get(cm["id"], []):
        row = da_rows[m["id"]]
        if not re.fullmatch(r"\d{8}", m["code"]) or not row["DGUID"].startswith("2021S0512"):
            raise SystemExit(f"unexpected child of CSD {csduid}: {m}")
        pop = to_int(row["Population, 2021"])
        dw = to_int(row["Total private dwellings, 2021"])
        suppressed = pop is None or dw is None
        if suppressed:
            notes.append(m["code"])
        das[m["code"]] = {
            "id": m["code"],
            "pop": pop if pop is not None else 0,
            "dwellings": dw if dw is not None else 0,
            "suppressed": suppressed,
            "csduid": csduid,
            "csd": cm["name"],
            "table_km2": float(row["Land area in square kilometres, 2021"]),
        }


def load_market_definition(paths, code):
    """Return (area, csd_published, das, suppressed DA ids) for a market code:
    a CMAUID ('835') or 'PR' + PRUID ('PR48')."""
    if is_province(code):
        return load_province_definition(paths, code[2:])
    return load_cma_definition(paths, code)


def load_province_definition(paths, pruid):
    """Province name, published totals and every DA in it, from table 98-10-0015-01
    alone. Its hierarchy is Canada > PR > CD > CSD > DA; every level is checked."""
    members = read_table_members(paths.table_csv(TABLE_DA, True))
    rows = read_table_rows(paths.table_csv(TABLE_DA))
    top = [m for m in members if m["code"] == pruid and re.fullmatch(r"\d{2}", m["code"])]
    if len(top) != 1:
        raise SystemExit(f"PRUID {pruid}: expected 1 match in table {TABLE_DA}, got {len(top)}")
    top = top[0]
    children = {}
    for m in members:
        children.setdefault(m["parent"], []).append(m)

    def totals(m):
        row = rows[m["id"]]
        return {"name": m["name"],
                "population": to_int(row["Population, 2021"]),
                "dwellings": to_int(row["Total private dwellings, 2021"])}

    prow = rows[top["id"]]
    prov = {
        "pruid": pruid,
        "name": top["name"],
        "dguid": prow["DGUID"],
        "population": to_int(prow["Population, 2021"]),
        "dwellings": to_int(prow["Total private dwellings, 2021"]),
        "land_km2": float(prow["Land area in square kilometres, 2021"]),
        "cd_published": {},
    }
    csd_published = {}
    das, notes = {}, []
    for cd in children.get(top["id"], []):
        if not re.fullmatch(pruid + r"\d{2}", cd["code"]):
            raise SystemExit(f"unexpected child of PR {pruid}: {cd}")
        prov["cd_published"][cd["code"]] = totals(cd)
        for cm in children.get(cd["id"], []):
            if not re.fullmatch(cd["code"] + r"\d{3}", cm["code"]):
                raise SystemExit(f"unexpected child of CD {cd['code']}: {cm}")
            csd_published[cm["code"]] = totals(cm)
            add_csd_das(das, notes, cm["code"], cm, children, rows)
    return prov, csd_published, das, notes


def load_cma_definition(paths, cmauid):
    """Derive CMA name, published totals and the DA list (with pop, dwellings, CSD)
    from the two census tables. DA -> CSD -> CMA comes from the tables' explicit
    parent/child hierarchy, not from geometry."""
    cma_members = read_table_members(paths.table_csv(TABLE_CMA, True))
    cma_rows = read_table_rows(paths.table_csv(TABLE_CMA))
    top = [m for m in cma_members if m["code"] == cmauid and not m["parent"]]
    if len(top) != 1:
        raise SystemExit(f"CMAUID {cmauid}: expected 1 match in table {TABLE_CMA}, got {len(top)}")
    top = top[0]
    csd_members = [m for m in cma_members if m["parent"] == top["id"]]
    cma_row = cma_rows[top["id"]]
    cma = {
        "cmauid": cmauid,
        "name": top["name"],
        "dguid": cma_row["DGUID"],
        "population": to_int(cma_row["Population, 2021"]),
        "dwellings": to_int(cma_row["Total private dwellings, 2021"]),
        "land_km2": float(cma_row["Land area in square kilometres, 2021"]),
    }
    csd_published = {}
    for m in csd_members:
        row = cma_rows[m["id"]]
        csd_published[m["code"]] = {
            "name": m["name"],
            "population": to_int(row["Population, 2021"]),
            "dwellings": to_int(row["Total private dwellings, 2021"]),
        }

    da_members = read_table_members(paths.table_csv(TABLE_DA, True))
    da_rows = read_table_rows(paths.table_csv(TABLE_DA))
    csd_by_code = {}
    children = {}
    for m in da_members:
        children.setdefault(m["parent"], []).append(m)
        if len(m["code"]) == 7:
            csd_by_code[m["code"]] = m
    das = {}
    notes = []
    for csduid, pub in sorted(csd_published.items()):
        cm = csd_by_code.get(csduid)
        if cm is None:
            raise SystemExit(f"CSD {csduid} ({pub['name']}) missing from table {TABLE_DA}")
        add_csd_das(das, notes, csduid, cm, children, da_rows)
    return cma, csd_published, das, notes


# --------------------------------------------------------------------------- boundaries

def fetch_da_boundaries(paths, cd):
    """Download every DA polygon of one census division (DAUID prefix PR+CD) from the
    StatCan cartographic boundary REST layer, as WGS84 GeoJSON pages."""
    d = paths.da_dir(cd)
    info_path = os.path.join(d, "fetch_info.json")
    if os.path.exists(info_path):
        log(f"[fetch] DA boundaries CD {cd}: cached")
        return
    os.makedirs(d, exist_ok=True)
    where = f"DAUID LIKE '{cd}%'"
    q = urllib.parse.urlencode({"where": where, "returnCountOnly": "true", "f": "json"})
    expected = json.loads(http_get(DA_LAYER + "/query?" + q))["count"]
    log(f"[fetch] DA boundaries CD {cd}: {expected} features expected")
    offset, page, total, nbytes, urls = 0, 0, 0, 0, []
    while True:
        q = urllib.parse.urlencode({
            "where": where,
            "outFields": "DAUID,DGUID,LANDAREA",
            "outSR": "4326",
            "orderByFields": "DAUID",
            "resultOffset": offset,
            "resultRecordCount": DA_PAGE_SIZE,
            "f": "geojson",
        })
        url = DA_LAYER + "/query?" + q
        for attempt in range(5):
            try:
                blob = http_get(url)
                fc = json.loads(blob)
                if fc.get("type") != "FeatureCollection":
                    raise ValueError("not a FeatureCollection: " + blob[:200].decode("utf-8", "replace"))
                break
            except (urllib.error.URLError, ValueError, TimeoutError) as e:
                log(f"   retry {attempt + 1}: {e}")
                time.sleep(5 * (attempt + 1))
        else:
            raise SystemExit("DA boundary download failed")
        n = len(fc["features"])
        if n == 0:
            break
        with open(os.path.join(d, f"page_{page:04d}.geojson"), "wb") as f:
            f.write(blob)
        urls.append(url)
        total += n
        nbytes += len(blob)
        log(f"   page {page}: {n} features, {len(blob)} bytes")
        offset += n
        page += 1
        if total >= expected:
            break
        time.sleep(0.5)
    if total != expected:
        raise SystemExit(f"CD {cd}: got {total} features, expected {expected}")
    write_json(info_path, {
        "service": DA_LAYER, "where": where, "outSR": 4326, "features": total,
        "pages": page, "bytes": nbytes, "retrieved": today(), "first_url": urls[0],
    }, compact=False)


def load_da_features(paths, cds, wanted):
    """Read the cached boundary pages; return {DAUID: (geometry, LANDAREA)} for wanted DAs."""
    feats = {}
    for cd in sorted(cds):
        d = paths.da_dir(cd)
        pages = sorted(p for p in os.listdir(d) if re.fullmatch(r"page_\d{4}\.geojson", p))
        if not pages:
            raise SystemExit(f"no boundary pages in {d}; run `fetch` first")
        for p in pages:
            fc = read_json(os.path.join(d, p))
            for ft in fc["features"]:
                dauid = ft["properties"]["DAUID"]
                if dauid in wanted:
                    if dauid in feats:
                        raise SystemExit(f"duplicate DA {dauid} in boundary pages")
                    feats[dauid] = (ft["geometry"], ft["properties"]["LANDAREA"])
    return feats


# --------------------------------------------------------------------------- geometry helpers

def polygons_of(geom):
    if geom["type"] == "Polygon":
        return [geom["coordinates"]]
    if geom["type"] == "MultiPolygon":
        return geom["coordinates"]
    raise ValueError("unexpected geometry type " + geom["type"])


def geom_bbox(geom):
    xs, ys = [], []
    for poly in polygons_of(geom):
        for x, y in poly[0]:
            xs.append(x)
            ys.append(y)
    return (min(xs), min(ys), max(xs), max(ys))


def ring_area(ring):
    """Signed planar area (degrees^2); > 0 when counter-clockwise."""
    s = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i]
        x2, y2 = ring[i + 1]
        s += x1 * y2 - x2 * y1
    return s / 2.0


def ring_centroid(ring):
    a = cx = cy = 0.0
    x0, y0 = ring[0]  # work relative to first vertex for numeric stability
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0] - x0, ring[i][1] - y0
        x2, y2 = ring[i + 1][0] - x0, ring[i + 1][1] - y0
        cr = x1 * y2 - x2 * y1
        a += cr
        cx += (x1 + x2) * cr
        cy += (y1 + y2) * cr
    if a == 0:
        return None
    return (x0 + cx / (3 * a), y0 + cy / (3 * a))


def point_in_ring(x, y, ring):
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def point_in_polygon(x, y, poly):
    if not point_in_ring(x, y, poly[0]):
        return False
    return not any(point_in_ring(x, y, hole) for hole in poly[1:])


def point_in_geom(x, y, geom):
    return any(point_in_polygon(x, y, poly) for poly in polygons_of(geom))


def scanline_candidates(poly, fractions=(0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9)):
    """Interior candidate points: for several horizontal lines, the midpoint of each
    interior span, widest spans first."""
    ys = [p[1] for p in poly[0]]
    y0, y1 = min(ys), max(ys)
    cands = []
    for fr in fractions:
        y = y0 + (y1 - y0) * fr
        xs = []
        for ring in poly:
            for i in range(len(ring) - 1):
                xa, ya = ring[i]
                xb, yb = ring[i + 1]
                if (ya > y) != (yb > y):
                    xs.append(xa + (xb - xa) * (y - ya) / (yb - ya))
        xs.sort()
        for k in range(0, len(xs) - 1, 2):
            cands.append((xs[k + 1] - xs[k], (xs[k] + xs[k + 1]) / 2.0, y))
    cands.sort(reverse=True)
    return [(x, y) for _, x, y in cands]


def interior_point(geom, also_inside=None):
    """Representative point (5 dp) strictly inside `geom` (and inside `also_inside`,
    the unsimplified geometry, when possible). Centroid of the largest part when it
    qualifies, otherwise the midpoint of the widest horizontal interior span."""
    polys = sorted(polygons_of(geom), key=lambda p: -abs(ring_area(p[0])))
    def ok(pt, strict=True):
        x, y = round(pt[0], 5), round(pt[1], 5)
        if not point_in_geom(x, y, geom):
            return None
        if strict and also_inside is not None and not point_in_geom(x, y, also_inside):
            return None
        return [x, y]
    for strict in (True, False):
        for poly in polys:
            c = ring_centroid(poly[0])
            cands = ([c] if c else []) + scanline_candidates(poly)
            for pt in cands:
                r = ok(pt, strict)
                if r:
                    return r, ("centroid" if pt is c else "scanline") + ("" if strict else "-simplified-only")
    raise ValueError("no interior point found")


def metres_between(lng1, lat1, lng2, lat2):
    r = 6371008.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


# --------------------------------------------------------------------------- OSM

def overpass_query(bbox):
    w, s, e, n = bbox
    bb = f"{s:.5f},{w:.5f},{n:.5f},{e:.5f}"
    return ("[out:json][timeout:180];\n"
            "(\n"
            f'  nwr["amenity"="dentist"]({bb});\n'
            f'  nwr["healthcare"="dentist"]({bb});\n'
            ");\n"
            "out center tags;\n")


def fetch_osm(paths, slug, bbox, refresh=False):
    d = paths.osm_dir(slug)
    info_path = os.path.join(d, "fetch_info.json")
    if os.path.exists(info_path) and not refresh:
        log(f"[fetch] OSM dentists {slug}: cached")
        return
    os.makedirs(d, exist_ok=True)
    query = overpass_query(bbox)
    body = urllib.parse.urlencode({"data": query}).encode()
    delay = 10
    for attempt in range(8):
        endpoint = OVERPASS_ENDPOINTS[attempt % len(OVERPASS_ENDPOINTS)]
        log(f"[fetch] OSM dentists {slug}: {endpoint} (attempt {attempt + 1})")
        try:
            blob = http_get(endpoint, data=body, timeout=240)
            doc = json.loads(blob)
            if "elements" not in doc:
                raise ValueError("no elements in response")
            if doc.get("remark"):
                raise ValueError("overpass remark: " + str(doc["remark"])[:200])
            break
        except urllib.error.HTTPError as e:
            log(f"   HTTP {e.code}; backing off {delay}s")
        except (urllib.error.URLError, ValueError, TimeoutError) as e:
            log(f"   {e}; backing off {delay}s")
        time.sleep(delay)
        delay = min(delay * 2, 120)
    else:
        raise SystemExit("Overpass query failed on all attempts")
    with open(os.path.join(d, "dentists.json"), "wb") as f:
        f.write(blob)
    with open(os.path.join(d, "query.overpassql"), "w", encoding="utf-8") as f:
        f.write(query)
    write_json(info_path, {
        "endpoint": endpoint, "bbox": list(bbox), "bytes": len(blob),
        "elements": len(doc["elements"]), "retrieved": today(),
        "osm_base": doc.get("osm3s", {}).get("timestamp_osm_base"),
    }, compact=False)
    time.sleep(3)   # be polite between consecutive market queries


def norm_name(name):
    if not name:
        return ""
    return re.sub(r"[^a-z0-9]+", " ", name.casefold()).strip()


def build_clinics(paths, slug, raw_feats):
    doc = read_json(os.path.join(paths.osm_dir(slug), "dentists.json"))
    index = [(geom_bbox(g), g) for g, _ in raw_feats.values()]
    stats = {"osm_elements": len(doc["elements"]), "no_coords": 0, "outside_areas": 0,
             "deduped": 0, "dedupe_pairs": []}
    cands = []
    for el in doc["elements"]:
        tags = el.get("tags") or {}
        if tags.get("amenity") != "dentist" and tags.get("healthcare") != "dentist":
            continue
        if el["type"] == "node":
            lat, lng = el.get("lat"), el.get("lon")
        else:
            c = el.get("center") or {}
            lat, lng = c.get("lat"), c.get("lon")
        if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
            stats["no_coords"] += 1
            continue
        if not any(b[0] <= lng <= b[2] and b[1] <= lat <= b[3] and point_in_geom(lng, lat, g)
                   for b, g in index):
            stats["outside_areas"] += 1
            continue
        def clean(v):
            v = (v or "").strip()
            return v or None
        hn, st = clean(tags.get("addr:housenumber")), clean(tags.get("addr:street"))
        addr = " ".join(x for x in (hn, st) if x) or None
        cands.append({
            "id": f"osm/{el['type']}/{el['id']}",
            "name": clean(tags.get("name")),
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "website": clean(tags.get("website")) or clean(tags.get("contact:website")),
            "addr": addr,
        })
    # De-duplicate: same normalised name (two unnamed features count as the same name)
    # and closer than DEDUPE_METRES. Keep the record with the most detail; ties go to
    # node < way < relation, then lowest id, so the result is deterministic.
    type_rank = {"node": 0, "way": 1, "relation": 2}
    def pref(c):
        t, i = c["id"].split("/")[1:]
        detail = sum(1 for k in ("name", "website", "addr") if c[k])
        return (-detail, type_rank[t], int(i))
    cands.sort(key=pref)
    kept = []
    for c in cands:
        dup = None
        for k in kept:
            if norm_name(k["name"]) == norm_name(c["name"]) and \
                    metres_between(k["lng"], k["lat"], c["lng"], c["lat"]) < DEDUPE_METRES:
                dup = k
                break
        if dup:
            stats["deduped"] += 1
            stats["dedupe_pairs"].append([c["id"], dup["id"], c["name"]])
        else:
            kept.append(c)
    kept.sort(key=lambda c: (type_rank[c["id"].split("/")[1]], int(c["id"].split("/")[2])))
    return kept, stats


def domain_of(url):
    if not url:
        return ""
    host = urllib.parse.urlparse(url if "://" in url else "//" + url).hostname or ""
    host = host.casefold()
    return host[4:] if host.startswith("www.") else host


def phone_key(phone):
    digits = re.sub(r"\D", "", phone or "")
    return digits[-10:] if len(digits) >= 10 else ""


def build_overture_clinics(paths, slug, raw_feats):
    places = read_json(os.path.join(paths.overture_dir(slug), "places.json"))
    index = [(geom_bbox(g), g) for g, _ in raw_feats.values()]
    stats = {"overture_places": len(places), "low_confidence": 0, "closed": 0,
             "excluded_category": 0, "outside_areas": 0, "deduped": 0}
    cands = []
    for p in places:
        lat, lng = p.get("lat"), p.get("lng")
        if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
            continue
        if (p.get("confidence") or 0) < OVERTURE_MIN_CONFIDENCE:
            stats["low_confidence"] += 1
            continue
        if "closed" in (p.get("operating_status") or ""):
            stats["closed"] += 1
            continue
        if p.get("category") in OVERTURE_EXCLUDED_CATEGORIES or \
                OVERTURE_EXCLUDED_NAME.search(p.get("name") or ""):
            stats["excluded_category"] += 1
            continue
        if not any(b[0] <= lng <= b[2] and b[1] <= lat <= b[3] and point_in_geom(lng, lat, g)
                   for b, g in index):
            stats["outside_areas"] += 1
            continue
        def clean(v):
            v = (v or "").strip()
            return v or None
        cands.append({
            "id": "overture/" + p["id"],
            "name": clean(p.get("name")),
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "website": clean(p.get("website")),
            "addr": clean(p.get("addr")),
            "_confidence": p.get("confidence") or 0,
            "_phone": phone_key(p.get("phone")),
            "_domain": domain_of(p.get("website")),
        })
    # Highest-confidence listing wins; ties broken by id so the result is deterministic.
    cands.sort(key=lambda c: (-c["_confidence"], c["id"]))
    kept = []
    for c in cands:
        def same_clinic(k):
            if metres_between(k["lng"], k["lat"], c["lng"], c["lat"]) >= OVERTURE_DEDUPE_METRES:
                return False
            if c["_phone"] and c["_phone"] == k["_phone"]:
                return True
            if c["_domain"] and c["_domain"] not in SHARED_DOMAINS and c["_domain"] == k["_domain"]:
                return True
            return bool(norm_name(c["name"])) and norm_name(c["name"]) == norm_name(k["name"])
        if any(same_clinic(k) for k in kept):
            stats["deduped"] += 1
        else:
            kept.append(c)
    kept.sort(key=lambda c: c["id"])
    return [{k: v for k, v in c.items() if not k.startswith("_")} for c in kept], stats


# --------------------------------------------------------------------------- build

def run_mapshaper(paths, src, dst, interval_m):
    """interval_m: one tolerance in metres for every DA, or "si" to read each DA's
    tolerance from its `si` property (variable simplification; an arc shared by
    two DAs gets the smaller of their two tolerances)."""
    cmd = [paths.mapshaper, "-i", src]
    if interval_m == "si":
        cmd += ["-simplify", "variable", "weighted", "interval=si", "keep-shapes"]
    elif interval_m > 0:
        # Topological (shared-arc) simplification; keep-shapes stops small DAs vanishing.
        cmd += ["-simplify", "weighted", f"interval={interval_m}", "keep-shapes"]
    cmd += ["-o", dst, "format=geojson", "precision=0.00001", "rfc7946", "force"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(dst):
        raise SystemExit("mapshaper failed: " + r.stderr)
    return r.stderr.strip()


def round_geom(geom):
    def rr(ring):
        return [[round(x, 5), round(y, 5)] for x, y in ring]
    if geom["type"] == "Polygon":
        return {"type": "Polygon", "coordinates": [rr(r) for r in geom["coordinates"]]}
    return {"type": "MultiPolygon",
            "coordinates": [[rr(r) for r in poly] for poly in geom["coordinates"]]}


def area_features(das, raw, geoms):
    """Output features (sorted by DA id) and a count of interior-point methods."""
    features = []
    methods = {}
    for i in sorted(das):
        d = das[i]
        c, how = interior_point(geoms[i], also_inside=raw[i][0])
        methods[how] = methods.get(how, 0) + 1
        features.append({
            "type": "Feature",
            "properties": {
                "id": i,
                "pop": d["pop"],
                "dwellings": d["dwellings"],
                "km2": round(raw[i][1], 3),
                "c": c,
                "csd": d["csd"],
            },
            "geometry": geoms[i],
        })
    return features, methods


def simplified_geoms(paths, slug, raw_path, simp_path, interval, das):
    run_mapshaper(paths, raw_path, simp_path, interval)
    simp = read_json(simp_path)
    geoms = {}
    for ft in simp["features"]:
        if ft.get("geometry") is None:
            continue
        geoms[ft["properties"]["id"]] = round_geom(ft["geometry"])
    lost = sorted(set(das) - set(geoms))
    if lost:
        raise SystemExit(f"{slug}: simplification dropped {len(lost)} DAs, e.g. {lost[:5]}")
    return geoms


def province_interval_m(km2, factor):
    """Per-DA simplification tolerance (metres) for province markets."""
    si = factor * math.sqrt(max(km2, 0.0)) * 1000.0
    return round(min(max(si, PROVINCE_MIN_INTERVAL_M), PROVINCE_MAX_INTERVAL_M), 2)


def build_market(paths, cmauid, slug, clinic_source="overture"):
    t0 = time.time()
    province = is_province(cmauid)
    level = "province" if province else "CMA"
    cma, csd_published, das, suppressed = load_market_definition(paths, cmauid)
    name = cma["name"] if province else f"{cma['name']} CMA"
    log(f"[build] {slug}: {name}, {len(das)} DAs in {len(csd_published)} CSDs")
    report = {"slug": slug, ("pruid" if province else "cmauid"): cma.get("pruid", cmauid),
              "warnings": []}
    warn = report["warnings"].append

    # --- consistency of the table-derived hierarchy against published totals
    pop_sum = sum(d["pop"] for d in das.values())
    dw_sum = sum(d["dwellings"] for d in das.values())
    report[f"published_{level.lower()}_population"] = cma["population"]
    report["sum_da_population"] = pop_sum
    report[f"published_{level.lower()}_dwellings"] = cma["dwellings"]
    report["sum_da_dwellings"] = dw_sum
    if pop_sum != cma["population"]:
        warn(f"sum of DA population {pop_sum} != published {level} population {cma['population']}")
    if dw_sum != cma["dwellings"]:
        warn(f"sum of DA dwellings {dw_sum} != published {level} dwellings {cma['dwellings']}")
    csd_mismatch = []
    for csduid, pub in csd_published.items():
        s = sum(d["pop"] for d in das.values() if d["csduid"] == csduid)
        if pub["population"] is not None and s != pub["population"]:
            csd_mismatch.append((csduid, pub["name"], s, pub["population"]))
    report["csd_population_mismatches"] = csd_mismatch
    if csd_mismatch:
        warn(f"{len(csd_mismatch)} CSDs whose DA population sum differs from the published CSD count")
    if province:
        cd_mismatch = []
        for cduid, pub in sorted(cma["cd_published"].items()):
            s = sum(d["pop"] for d in das.values() if d["id"][:4] == cduid)
            if pub["population"] is not None and s != pub["population"]:
                cd_mismatch.append((cduid, pub["name"], s, pub["population"]))
        report["cd_count"] = len(cma["cd_published"])
        report["cd_population_mismatches"] = cd_mismatch
        if cd_mismatch:
            warn(f"{len(cd_mismatch)} CDs whose DA population sum differs from the published CD count")
        report["das_pop_zero_enumerated"] = sum(1 for d in das.values()
                                                if d["pop"] == 0 and not d["suppressed"])
    if suppressed:
        csds = sorted({das[i]["csd"] for i in suppressed})
        warn(f"{len(suppressed)} DAs have no published 2021 counts (incompletely enumerated: "
             f"{', '.join(csds)}); written with pop 0 / dwellings 0")
    report["suppressed_das"] = suppressed

    # --- boundaries
    cds = {i[:4] for i in das}
    raw = load_da_features(paths, cds, set(das))
    missing = sorted(set(das) - set(raw))
    if missing:
        raise SystemExit(f"{slug}: {len(missing)} DAs have no boundary polygon, e.g. {missing[:5]}")
    land_sum = sum(la for _, la in raw.values())
    report["sum_da_landarea_km2"] = round(land_sum, 4)
    report[f"published_{level.lower()}_landarea_km2"] = cma["land_km2"]
    if abs(land_sum - cma["land_km2"]) > 0.05:
        warn(f"sum of DA land area {land_sum:.2f} != published {level} land area {cma['land_km2']}")
    bad_la = [i for i in das if abs(raw[i][1] - das[i]["table_km2"]) > 0.0051]
    if bad_la:
        warn(f"{len(bad_la)} DAs whose boundary-file LANDAREA differs from the table land area")

    wdir = os.path.join(paths.work, slug)
    os.makedirs(wdir, exist_ok=True)
    raw_path = os.path.join(wdir, "da_raw.geojson")

    def write_raw(factor=None):
        def props(i):
            if factor is None:
                return {"id": i}
            return {"id": i, "si": province_interval_m(raw[i][1], factor)}
        write_json(raw_path, {"type": "FeatureCollection", "features": [
            {"type": "Feature", "properties": props(i), "geometry": raw[i][0]} for i in sorted(raw)]})

    odir = os.path.join(paths.out, slug)
    os.makedirs(odir, exist_ok=True)
    areas_path = os.path.join(odir, "areas.geojson")
    simp_path = os.path.join(wdir, "da_simplified.geojson")
    chosen = None
    if province:
        # Per-DA tolerance proportional to the DA's linear size (see PROVINCE_SIMPLIFY_FACTORS).
        target = PROVINCE_SIZE_TARGET_BYTES
        for factor in PROVINCE_SIMPLIFY_FACTORS:
            write_raw(factor)
            geoms = simplified_geoms(paths, slug, raw_path, simp_path, "si", das)
            features, methods = area_features(das, raw, geoms)
            write_json(areas_path, {"type": "FeatureCollection", "features": features})
            size = os.path.getsize(areas_path)
            log(f"   simplify factor={factor} (tolerance {factor * 1000:g} m per km of DA size, "
                f"{PROVINCE_MIN_INTERVAL_M:g}-{PROVINCE_MAX_INTERVAL_M:g} m) -> {size} bytes")
            chosen = factor
            if size <= target:
                break
        else:
            warn(f"areas.geojson is {size} bytes, above the {target} target even at factor={chosen}")
        report["simplify_factor"] = chosen
        ivals = sorted(province_interval_m(raw[i][1], chosen) for i in das)
        report["simplify_interval_m_min_median_max"] = [ivals[0], ivals[len(ivals) // 2], ivals[-1]]
    else:
        write_raw()
        target = SIZE_TARGET_BYTES
        for interval in SIMPLIFY_INTERVALS_M:
            geoms = simplified_geoms(paths, slug, raw_path, simp_path, interval, das)
            features, methods = area_features(das, raw, geoms)
            write_json(areas_path, {"type": "FeatureCollection", "features": features})
            size = os.path.getsize(areas_path)
            log(f"   simplify interval={interval} m -> {size} bytes")
            chosen = interval
            if size <= target:
                break
        else:
            warn(f"areas.geojson is {size} bytes, above the {target} target even at "
                 f"interval={chosen} m")
        report["simplify_interval_m"] = chosen
    report["areas_bytes"] = size
    report["interior_point_methods"] = methods
    report["vertices"] = sum(len(r) for g in geoms.values() for p in polygons_of(g) for r in p)
    report["multipolygon_das"] = sum(1 for g in geoms.values() if g["type"] == "MultiPolygon")

    xs0, ys0, xs1, ys1 = zip(*(geom_bbox(g) for g in geoms.values()))
    bbox = [min(xs0), min(ys0), max(xs1), max(ys1)]

    # --- clinics
    if clinic_source == "overture":
        clinics, cstats = build_overture_clinics(paths, slug, raw)
    else:
        clinics, cstats = build_clinics(paths, slug, raw)
    write_json(os.path.join(odir, "clinics.json"), clinics)
    report["clinics"] = cstats
    report["clinics_kept"] = len(clinics)

    # --- meta
    def info(d):
        return read_json(os.path.join(d, "fetch_info.json"))
    da_infos = [info(paths.da_dir(cd)) for cd in sorted(cds)]
    if clinic_source == "overture":
        ov_info = info(paths.overture_dir(slug))
        clinic_meta = {
            "name": "Overture Maps Foundation, Places theme, dental clinics",
            "url": "https://docs.overturemaps.org/guides/places/",
            "licence": OVERTURE_LICENCE,
            "retrieved": ov_info["retrieved"],
            "vintage": "Overture release " + ov_info["release"],
        }
    else:
        osm_info = info(paths.osm_dir(slug))
        clinic_meta = {
            "name": "OpenStreetMap contributors, amenity=dentist / healthcare=dentist "
                    "via Overpass API",
            "url": osm_info["endpoint"],
            "licence": OSM_LICENCE,
            "retrieved": osm_info["retrieved"],
            "vintage": "OSM data as of " + (osm_info.get("osm_base") or osm_info["retrieved"]),
        }
    sources = [
        {
            "name": "Statistics Canada, 2021 Census - Dissemination area cartographic "
                    "boundary file (lda_000b21, via ArcGIS REST layer lda_000b21s_e)",
            "url": DA_LAYER,
            "licence": STATCAN_LICENCE,
            "retrieved": max(i["retrieved"] for i in da_infos),
            "vintage": "2021 Census",
        },
        {
            "name": "Statistics Canada, Table 98-10-0015-01 Population and dwelling counts: "
                    "Canada, provinces and territories, census subdivisions and "
                    "dissemination areas",
            "url": TABLE_PAGE.format(pid=TABLE_DA),
            "licence": STATCAN_LICENCE,
            "retrieved": info(paths.table_dir(TABLE_DA))["retrieved"],
            "vintage": "2021 Census",
        },
    ]
    if not province:   # the CMA definition comes from table 98-10-0003-01
        sources.append({
            "name": "Statistics Canada, Table 98-10-0003-01 Population and dwelling counts: "
                    "Census metropolitan areas, census agglomerations and census "
                    "subdivisions (municipalities)",
            "url": TABLE_PAGE.format(pid=TABLE_CMA),
            "licence": STATCAN_LICENCE,
            "retrieved": info(paths.table_dir(TABLE_CMA))["retrieved"],
            "vintage": "2021 Census",
        })
    sources.append(clinic_meta)
    meta = {
        "slug": slug,
        "name": name,
        # Province markets carry "pruid" ("48") where metro markets carry "cmauid".
        ("pruid" if province else "cmauid"): cma["pruid"] if province else cmauid,
        "bbox": bbox,
        "population": pop_sum,
        "areas": len(features),
        "clinics": len(clinics),
        "sources": sources,
    }
    write_json(os.path.join(odir, "meta.json"), meta, compact=False)
    report["seconds"] = round(time.time() - t0, 1)
    write_json(os.path.join(wdir, "build_report.json"), report, compact=False)
    for w in report["warnings"]:
        log(f"   WARNING: {w}")
    log(f"[build] {slug}: {len(features)} areas, pop {pop_sum}, {len(clinics)} clinics, "
        f"{size} bytes, {report['seconds']} s")
    return report


def fetch_market(paths, cmauid, slug, refresh_osm=False, osm=True):
    fetch_table(paths, TABLE_DA)
    fetch_table(paths, TABLE_CMA)
    cma, _, das, _ = load_market_definition(paths, cmauid)
    cds = sorted({i[:4] for i in das})
    for cd in cds:
        fetch_da_boundaries(paths, cd)
    if not osm:
        return
    raw = load_da_features(paths, cds, set(das))
    boxes = [geom_bbox(g) for g, _ in raw.values()]
    bbox = (min(b[0] for b in boxes), min(b[1] for b in boxes),
            max(b[2] for b in boxes), max(b[3] for b in boxes))
    fetch_osm(paths, slug, bbox, refresh=refresh_osm)


def parse_market(arg):
    m = re.fullmatch(r"(\d{3}|PR\d{2}):([a-z0-9][a-z0-9-]*)", arg)
    if not m:
        raise argparse.ArgumentTypeError(f"expected <CMAUID>:<slug> or PR<PRUID>:<slug>, e.g. "
                                         f"835:edmonton or PR48:alberta (got {arg!r})")
    return m.group(1), m.group(2)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["fetch", "build", "all"])
    ap.add_argument("markets", nargs="+", type=parse_market, metavar="CMAUID:slug|PRxx:slug")
    ap.add_argument("--root", required=True,
                    help="build directory for downloads, work files and output; keep it outside the repo")
    ap.add_argument("--refresh-osm", action="store_true", help="re-query Overpass even if cached")
    ap.add_argument("--no-osm", action="store_true",
                    help="fetch: skip the OpenStreetMap query (not needed for --clinics overture)")
    ap.add_argument("--clinics", choices=["overture", "osm"], default="overture",
                    help="clinic source for build: Overture Places (default; run fetch_overture.py "
                         "first) or OpenStreetMap (about a quarter as complete)")
    args = ap.parse_args()
    paths = Paths(args.root)
    t0 = time.time()
    if args.command in ("fetch", "all"):
        for cmauid, slug in args.markets:
            fetch_market(paths, cmauid, slug, refresh_osm=args.refresh_osm, osm=not args.no_osm)
    if args.command in ("build", "all"):
        if not os.path.exists(paths.mapshaper):
            raise SystemExit(f"mapshaper not found at {paths.mapshaper}; run "
                             f"`npm install --prefix {os.path.join(paths.root, 'tools')} mapshaper`")
        for cmauid, slug in args.markets:
            build_market(paths, cmauid, slug, clinic_source=args.clinics)
    log(f"done in {time.time() - t0:.1f} s")


if __name__ == "__main__":
    main()
