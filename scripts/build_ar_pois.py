#!/usr/bin/env python3
"""
Builds offline AMBA & Argentine highway fuel stations, hospitals, and
motorcycle/tire repair shops pack from OpenStreetMap Overpass API and/or
Overture Maps Places S3 Parquet (via build-time DuckDB predicate pushdown).

Output: pois-ar.js defining window.AR_OFFLINE_POIS
Format per item: [lat, lng, typeCode, brand, name]
  typeCode: 0 = gas_station (fuel), 1 = hospital / clinic guard, 2 = moto/tire repair
"""

import argparse
import datetime
import json
import math
import os
import re
import sys
import time
import urllib.parse
import urllib.request

OVERPASS_URL = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
FALLBACK_URLS = [
    OVERPASS_URL,
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]

DEFAULT_OVERTURE_RELEASE = "2026-12-16.0"

BBOXES = [
    ("AMBA / CABA / La Plata", (-35.15, -59.10, -34.25, -57.75)),
    ("Corredor Norte (Panamericana / RN9 / RN8 / Rosario)", (-34.25, -61.20, -32.70, -58.20)),
    ("Corredor Sur / Costa Atlántica (RP2 / RP11 / RN3)", (-38.60, -60.50, -35.15, -56.50)),
    ("Corredor Oeste (Acceso Oeste / RN7 / RN5)", (-35.40, -61.60, -34.25, -59.10)),
    ("San Luis / Villa Mercedes / Sierras / Merlo (RN7 / RN146 / RN188)", (-35.50, -67.35, -31.85, -61.60)),
    ("Mendoza / Valle de Uco / San Rafael / Alta Montaña (RN7 / RN40 / RN143)", (-36.20, -70.10, -32.10, -67.35)),
    ("Chile CH-60 / Los Libertadores / Caracoles / Los Andes / Concón", (-33.55, -71.80, -32.45, -70.05)),
]

AR_BRANDS = [
    (re.compile(r"\bypf\b", re.I), "YPF"),
    (re.compile(r"\bshell\b", re.I), "Shell"),
    (re.compile(r"\baxion\b|\besso\b", re.I), "Axion"),
    (re.compile(r"\bpuma\b", re.I), "Puma"),
    (re.compile(r"\bgulf\b", re.I), "Gulf"),
    (re.compile(r"\bvoy\b", re.I), "Voy"),
    (re.compile(r"\brefinor\b", re.I), "Refinor"),
    (re.compile(r"\bdapsa\b", re.I), "Dapsa"),
    (re.compile(r"\bcopec\b", re.I), "Copec"),
    (re.compile(r"\baramco\b", re.I), "Aramco"),
    (re.compile(r"\bpetrobras\b", re.I), "Petrobras"),
]

VET_EXCLUDE_RE = re.compile(r"\b(veterinar|mascota|animal|canin|felin|pet\s*shop)\b", re.I)

FUEL_TAXONOMY = ("gas_station", "fueling_station", "fuel", "petrol_station", "service_station")
HOSP_TAXONOMY = ("hospital", "emergency_department", "emergency_room", "urgent_care_clinic")
REPAIR_HIGH_TAXONOMY = ("motorcycle_repair", "tire_dealer_and_repair", "tire_shop", "tire_repair_shop", "emergency_roadside_service")
REPAIR_LOW_TAXONOMY = ("motorcycle_dealer", "automotive_repair", "auto_repair", "mechanic")

OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "pois-ar.js")


def haversine_m(lat1, lng1, lat2, lng2):
    r = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, a)))


def clean_text(raw, max_len=42):
    if not raw:
        return ""
    s = " ".join(str(raw).replace("\r", " ").replace("\n", " ").split()).strip()
    if len(s) > max_len:
        s = s[: max_len - 1].rstrip() + "…"
    return s


def normalize_brand(brand_raw, name_raw):
    combined = f"{brand_raw or ''} {name_raw or ''}".strip()
    for pat, label in AR_BRANDS:
        if pat.search(combined):
            return label
    return clean_text(brand_raw, 18)


def query_ql(label, ql, required=True, timeout_sec=35):
    body = urllib.parse.urlencode({"data": ql}).encode("utf-8")
    urls = [OVERPASS_URL, OVERPASS_URL, "https://overpass.private.coffee/api/interpreter", "https://overpass-api.de/api/interpreter"]

    last_err = None
    for attempt, url in enumerate(urls):
        try:
            req = urllib.request.Request(
                url,
                data=body,
                headers={
                    "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
                    "User-Agent": "curl/8.5.0",
                },
            )
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
            if not raw.strip().startswith("{"):
                raise ValueError(f"Non-JSON response from {url}")
            data = json.loads(raw)
            elems = data.get("elements")
            if isinstance(elems, list):
                print(f"[OK] {label}: {len(elems)} elements via {url}", flush=True)
                return elems
            raise ValueError(f"Missing elements from {url}")
        except Exception as exc:
            last_err = exc
            print(f"[WARN] {label} attempt {attempt + 1} failed ({url}): {exc}", flush=True)
            time.sleep(2.5)

    if required:
        raise RuntimeError(f"All Overpass attempts failed for {label}: {last_err}")
    print(f"[SKIP] Optional query failed for {label}: {last_err}", flush=True)
    return []


def fetch_overture_s3_records(release=DEFAULT_OVERTURE_RELEASE):
    """Query Overture Maps Places S3 Parquet directly via DuckDB bbox pushdown."""
    import duckdb

    t0 = time.time()
    print(f"[INFO] Querying Overture Maps Places S3 ({release}) via DuckDB...", flush=True)
    con = duckdb.connect()
    try:
        con.execute("LOAD httpfs;")
    except Exception:
        con.execute("INSTALL httpfs; LOAD httpfs;")
    try:
        con.execute("LOAD spatial;")
    except Exception:
        con.execute("INSTALL spatial; LOAD spatial;")
    con.execute("SET s3_region='us-west-2';")

    min_s = min(b[0] for _, b in BBOXES)
    min_w = min(b[1] for _, b in BBOXES)
    max_n = max(b[2] for _, b in BBOXES)
    max_e = max(b[3] for _, b in BBOXES)
    bbox_clauses = " OR ".join(
        f"(bbox.ymin >= {s} AND bbox.ymax <= {n} AND bbox.xmin >= {w} AND bbox.xmax <= {e})"
        for _, (s, w, n, e) in BBOXES
    )
    all_cats = FUEL_TAXONOMY + HOSP_TAXONOMY + REPAIR_HIGH_TAXONOMY + REPAIR_LOW_TAXONOMY
    cat_list_sql = ", ".join(f"'{c}'" for c in all_cats)
    path = f"s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*.parquet"

    sql = f"""
        SELECT
            (bbox.ymin + bbox.ymax) * 0.5 AS lat,
            (bbox.xmin + bbox.xmax) * 0.5 AS lng,
            taxonomy.primary AS cat,
            COALESCE(confidence, 0.0) AS conf,
            COALESCE(brand.names.primary, '') AS brand_name,
            COALESCE(names.primary, '') AS place_name
        FROM read_parquet('{path}', hive_partitioning=1)
        WHERE bbox.ymin >= {min_s} AND bbox.ymax <= {max_n}
          AND bbox.xmin >= {min_w} AND bbox.xmax <= {max_e}
          AND ({bbox_clauses})
          AND (operating_status IS NULL OR operating_status != 'permanently_closed')
          AND taxonomy.primary IN ({cat_list_sql})
    """
    rows = con.execute(sql).fetchall()
    records = []
    counts = {0: 0, 1: 0, 2: 0}
    for lat, lng, cat, conf, brand_raw, name_raw in rows:
        if lat is None or lng is None:
            continue
        cat_l = str(cat or "").lower()
        name = clean_text(name_raw, 42)
        if cat_l in FUEL_TAXONOMY:
            type_code = 0
            brand = normalize_brand(brand_raw, name_raw)
            priority = 3 if brand else (2 if conf >= 0.72 else 1)
        elif cat_l in HOSP_TAXONOMY:
            if conf < 0.72 or VET_EXCLUDE_RE.search(name):
                continue
            type_code = 1
            brand = ""
            priority = 3 if conf >= 0.85 else 2
        elif cat_l in REPAIR_HIGH_TAXONOMY:
            type_code = 2
            brand = "Motos" if "motorcycle" in cat_l else ("Gomería" if "tire" in cat_l else "Auxilio")
            priority = 4 if "motorcycle_repair" in cat_l else 3
        else:
            # Skip generic auto repair unless very high confidence and only as lower priority fill
            if cat_l == "motorcycle_dealer":
                if conf < 0.75:
                    continue
                type_code = 2
                brand = "Motos"
                priority = 2
            else:
                if conf < 0.86:
                    continue
                type_code = 2
                brand = "Taller"
                priority = 1
        records.append((float(lat), float(lng), type_code, brand, name, priority, "overture"))
        counts[type_code] += 1

    print(
        f"[OK] Overture S3 parsed in {time.time() - t0:.1f}s: "
        f"fuel={counts[0]}, hospital={counts[1]}, repair={counts[2]}",
        flush=True,
    )
    return records


def load_overture_geojson(path):
    """Ingest local Overture Maps Places GeoJSON (supports taxonomy & legacy categories)."""
    print(f"[INFO] Loading Overture GeoJSON: {path}", flush=True)
    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    feats = data.get("features") or []
    records = []
    for f in feats:
        geom = f.get("geometry") or {}
        if geom.get("type") != "Point":
            continue
        coords = geom.get("coordinates") or []
        if len(coords) < 2:
            continue
        lng, lat = float(coords[0]), float(coords[1])
        props = f.get("properties") or {}
        tax = props.get("taxonomy") or props.get("categories") or {}
        primary = str(tax.get("primary") or props.get("category") or "").lower()
        alts = [str(x).lower() for x in (tax.get("alternates") or tax.get("alternate") or [])]
        all_cats = " ".join([primary] + alts)
        names = props.get("names") or {}
        name_raw = names.get("primary") if isinstance(names, dict) else props.get("name") or ""
        brand_obj = props.get("brand") or {}
        brand_names = brand_obj.get("names") if isinstance(brand_obj, dict) else {}
        brand_raw = brand_names.get("primary") if isinstance(brand_names, dict) else ""
        name = clean_text(name_raw, 42)
        if any(k in all_cats for k in FUEL_TAXONOMY):
            type_code = 0
            brand = normalize_brand(brand_raw, name_raw)
            priority = 3 if brand else 2
        elif any(k in all_cats for k in ("hospital", "emergency_room", "emergency_department", "urgent_care")):
            if VET_EXCLUDE_RE.search(name):
                continue
            type_code = 1
            brand = ""
            priority = 2
        elif any(k in all_cats for k in ("motorcycle_repair", "tire_dealer_and_repair", "tire_shop", "tire_repair")):
            type_code = 2
            brand = "Motos" if "motorcycle" in all_cats else "Gomería"
            priority = 3
        else:
            continue
        records.append((lat, lng, type_code, brand, name, priority, "overture"))
    print(f"[OK] Overture GeoJSON parsed: {len(records)} matching POIs", flush=True)
    return records


def fetch_osm_records():
    records = []
    for idx, (label, (s, w, n, e)) in enumerate(BBOXES):
        is_amba = idx == 0
        ql_timeout = 28 if "Oeste" in label else 22
        http_timeout = 42 if "Oeste" in label else 35

        fuel_ql = (
            f'[out:json][timeout:{ql_timeout}];'
            f'(node["amenity"="fuel"]({s},{w},{n},{e});way["amenity"="fuel"]({s},{w},{n},{e}););'
            f'out center;'
        )
        hosp_ql = (
            f'[out:json][timeout:{ql_timeout}];'
            f'(node["amenity"="hospital"]({s},{w},{n},{e});way["amenity"="hospital"]({s},{w},{n},{e}););'
            f'out center;'
        )
        repair_ql = (
            f'[out:json][timeout:{ql_timeout}];'
            f'(node["shop"~"motorcycle_repair|tyres"]({s},{w},{n},{e});way["shop"~"motorcycle_repair|tyres"]({s},{w},{n},{e}););'
            f'out center;'
        )

        for el in query_ql(f"{label} [fuel]", fuel_ql, required=is_amba, timeout_sec=http_timeout):
            lat = el.get("lat") if isinstance(el.get("lat"), (int, float)) else (el.get("center") or {}).get("lat")
            lng = el.get("lon") if isinstance(el.get("lon"), (int, float)) else (el.get("center") or {}).get("lon")
            if lat is None or lng is None:
                continue
            tags = el.get("tags") or {}
            name_raw = tags.get("name") or tags.get("operator") or ""
            brand = normalize_brand(tags.get("brand") or tags.get("operator") or "", name_raw)
            name = clean_text(name_raw, 42)
            records.append((float(lat), float(lng), 0, brand, name, 4 if brand else 3, "osm"))

        time.sleep(1.5)

        for el in query_ql(f"{label} [hospital]", hosp_ql, required=is_amba, timeout_sec=http_timeout):
            lat = el.get("lat") if isinstance(el.get("lat"), (int, float)) else (el.get("center") or {}).get("lat")
            lng = el.get("lon") if isinstance(el.get("lon"), (int, float)) else (el.get("center") or {}).get("lon")
            if lat is None or lng is None:
                continue
            tags = el.get("tags") or {}
            name = clean_text(tags.get("name") or tags.get("short_name") or tags.get("operator") or "", 42)
            if VET_EXCLUDE_RE.search(name):
                continue
            records.append((float(lat), float(lng), 1, "", name, 4 if name else 3, "osm"))

        time.sleep(1.5)

        for el in query_ql(f"{label} [moto/tyres]", repair_ql, required=False, timeout_sec=http_timeout):
            lat = el.get("lat") if isinstance(el.get("lat"), (int, float)) else (el.get("center") or {}).get("lat")
            lng = el.get("lon") if isinstance(el.get("lon"), (int, float)) else (el.get("center") or {}).get("lon")
            if lat is None or lng is None:
                continue
            tags = el.get("tags") or {}
            shop_kind = str(tags.get("shop") or "").lower()
            brand = "Motos" if "motorcycle" in shop_kind else "Gomería"
            name = clean_text(tags.get("name") or tags.get("operator") or "", 42)
            records.append((float(lat), float(lng), 2, brand, name, 5 if "motorcycle" in shop_kind else 4, "osm"))

        if idx < len(BBOXES) - 1:
            time.sleep(1.5)
    return records


def deduplicate(records, max_repair=900, max_hospital=1200):
    def score(rec):
        _, _, tcode, brand, name, priority, src = rec
        # Prefer higher semantic priority (OSM + moto repair + branded stations), then rich labels
        return (priority * 10) + (4 if src == "osm" else 0) + (3 if brand else 0) + (2 if name else 0) + (0 if tcode == 0 else 0)

    ordered = sorted(records, key=score, reverse=True)
    kept = []
    counts = {0: 0, 1: 0, 2: 0}
    grid = {}
    for lat, lng, tcode, brand, name, _, _ in ordered:
        if tcode == 2 and max_repair > 0 and counts[2] >= max_repair:
            continue
        if tcode == 1 and max_hospital > 0 and counts[1] >= max_hospital:
            continue
        thresh_m = 65.0 if tcode == 0 else (140.0 if tcode == 1 else 90.0)
        gx = int(round(lng * 500))
        gy = int(round(lat * 500))
        dup = False
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for idx in grid.get((tcode, gx + dx, gy + dy), ()):
                    klat, klng = kept[idx][0], kept[idx][1]
                    if haversine_m(lat, lng, klat, klng) <= thresh_m:
                        dup = True
                        break
                if dup:
                    break
            if dup:
                break
        if dup:
            continue
        clean_name = name
        if brand and clean_name.lower() == brand.lower():
            clean_name = ""
        idx = len(kept)
        kept.append([round(lat, 5), round(lng, 5), tcode, brand, clean_name])
        counts[tcode] += 1
        grid.setdefault((tcode, gx, gy), []).append(idx)

    kept.sort(key=lambda r: (r[2], r[0], r[1]))
    return kept


def write_pack(items, source_label):
    fuel_count = sum(1 for it in items if it[2] == 0)
    hosp_count = sum(1 for it in items if it[2] == 1)
    repair_count = sum(1 for it in items if it[2] == 2)
    payload = {
        "meta": {
            "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "fuelCount": fuel_count,
            "hospitalCount": hosp_count,
            "repairCount": repair_count,
            "source": source_label,
        },
        "items": items,
    }
    js = (
        "// Auto-generated by scripts/build_ar_pois.py — offline AR fuel, hospital & moto/tire repair POIs\n"
        "// Format: [lat, lng, typeCode (0=fuel, 1=hospital, 2=repair), brand, name]\n"
        "window.AR_OFFLINE_POIS = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    with open(OUTPUT_PATH, "w", encoding="utf-8") as fh:
        fh.write(js)
    size_kb = os.path.getsize(OUTPUT_PATH) / 1024.0
    print(
        f"[DONE] Wrote {OUTPUT_PATH} ({size_kb:.1f} KB) — "
        f"fuel: {fuel_count}, hospitals: {hosp_count}, repair: {repair_count}",
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser(description="Build offline AR fuel, hospital & moto/tire repair pack (pois-ar.js)")
    parser.add_argument("--overture", help="Optional path to local Overture Maps places GeoJSON extract")
    parser.add_argument("--overture-s3", action="store_true", help="Fetch Overture Maps Places directly from S3 Parquet via DuckDB")
    parser.add_argument("--merge-overture", action="store_true", help="Fetch & merge both Overture Maps S3 Parquet and OSM Overpass")
    parser.add_argument("--release", default=DEFAULT_OVERTURE_RELEASE, help="Overture S3 release version")
    parser.add_argument("--max-repair", type=int, default=1250, help="Maximum deduplicated moto/tire repair POIs")
    parser.add_argument("--max-hospital", type=int, default=1550, help="Maximum deduplicated hospital POIs")
    args = parser.parse_args()

    raw = []
    sources = []

    if args.overture:
        raw.extend(load_overture_geojson(args.overture))
        sources.append("Overture GeoJSON")

    if args.overture_s3 or args.merge_overture:
        try:
            ov_recs = fetch_overture_s3_records(release=args.release)
            raw.extend(ov_recs)
            sources.append(f"Overture Maps {args.release}")
        except Exception as exc:
            print(f"[WARN] Overture S3 fetch failed: {exc}", file=sys.stderr, flush=True)
            if not args.merge_overture and not raw:
                raise

    if args.merge_overture or (not args.overture and not args.overture_s3):
        try:
            raw.extend(fetch_osm_records())
            sources.append("OSM Overpass AR")
        except Exception as exc:
            print(f"[WARN] OSM Overpass fetch failed: {exc}", file=sys.stderr, flush=True)
            if not raw:
                raise

    if not raw:
        print("[ERROR] No POI records retrieved.", file=sys.stderr)
        sys.exit(1)

    deduped = deduplicate(raw, max_repair=args.max_repair, max_hospital=args.max_hospital)
    write_pack(deduped, " + ".join(sources))


if __name__ == "__main__":
    main()
