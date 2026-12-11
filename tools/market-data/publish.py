#!/usr/bin/env python3
"""Install built market files into the app.

Copies <root>/out/<slug>/{areas.geojson,clinics.json} into
web/public/market/<slug>/ and writes web/app/(site)/market/_lib/markets.json
(the registry the /market page reads) from <root>/out/<slug>/meta.json.

Full pipeline, with <root> a scratch directory outside the repo (downloads are
~100 MB and mapshaper is installed under <root>/tools):

    npm install --prefix <root>/tools mapshaper
    python3 -m venv <root>/venv && <root>/venv/bin/pip install duckdb
    python3 -I tools/market-data/build_markets.py fetch 835:edmonton 825:calgary --root <root>
    <root>/venv/bin/python tools/market-data/fetch_overture.py 835:edmonton 825:calgary --root <root>
    python3 -I tools/market-data/build_markets.py build 835:edmonton 825:calgary --root <root>
    python3 -I tools/market-data/validate_and_analyze.py --root <root> edmonton:1420000 calgary:1480000
    python3 -I tools/market-data/publish.py --root <root>

Adding a metro is one more <CMAUID>:<slug> argument to build_markets.py; a whole
province is PR<PRUID>:<slug>, e.g. PR48:alberta.

Modes:
    publish.py --root <root>
        every market in <root>/out: copy files, rebuild the registry from them
        (markets not in <root>/out disappear from the registry).
    publish.py --root <root> --only alberta [--only ...]
        only those markets: copy their files and insert/replace their entries in
        the existing registry; every other entry is kept as it is.
    --no-registry     copy data files only; leave markets.json untouched.
    --entry-out PATH  also write the selected registry entries to PATH (an object
                      for one market, an array for several), e.g. to review them.
"""
import argparse
import json
import os
import shutil

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WEB = os.path.join(REPO, "web")
REGISTRY = os.path.join(WEB, "app", "(site)", "market", "_lib", "markets.json")
DATA_FILES = ("areas.geojson", "clinics.json")
# Registry fields the app reads; the rest of meta.json stays with the build.
META_KEYS = ("slug", "name", "bbox", "population", "areas", "clinics", "sources")


def write_json(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", required=True, help="build directory passed to build_markets.py")
    ap.add_argument("--only", action="append", metavar="SLUG",
                    help="publish only this market (repeatable); other registry entries are kept")
    ap.add_argument("--no-registry", action="store_true", help="do not write markets.json")
    ap.add_argument("--entry-out", metavar="PATH", help="also write the selected registry entries here")
    args = ap.parse_args()

    out = os.path.join(os.path.abspath(args.root), "out")
    available = sorted(s for s in os.listdir(out) if os.path.isfile(os.path.join(out, s, "meta.json")))
    slugs = available
    if args.only:
        missing = [s for s in args.only if s not in available]
        if missing:
            raise SystemExit(f"no built market in {out} for: {', '.join(missing)}")
        slugs = sorted(set(args.only))

    entries = []
    for slug in slugs:
        src = os.path.join(out, slug)
        with open(os.path.join(src, "meta.json"), encoding="utf-8") as f:
            meta = json.load(f)
        dst = os.path.join(WEB, "public", "market", slug)
        os.makedirs(dst, exist_ok=True)
        for name in DATA_FILES:
            shutil.copyfile(os.path.join(src, name), os.path.join(dst, name))
        entries.append({k: meta[k] for k in META_KEYS})
        print(f"published {slug}: {meta['areas']} areas, {meta['clinics']} clinics")

    if args.entry_out:
        write_json(args.entry_out, entries[0] if len(entries) == 1 else entries)
        print(f"wrote registry entries to {args.entry_out}")

    if args.no_registry:
        return
    if args.only:
        with open(REGISTRY, encoding="utf-8") as f:
            registry = [m for m in json.load(f) if m["slug"] not in slugs]
        registry += entries
    else:
        registry = entries
    # Largest market first: it is the page's default.
    registry.sort(key=lambda m: -m["population"])
    write_json(REGISTRY, registry)
    print(f"wrote {REGISTRY}: {', '.join(m['slug'] for m in registry)}")


if __name__ == "__main__":
    main()
