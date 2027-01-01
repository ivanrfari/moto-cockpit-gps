#!/usr/bin/env python3
"""
Builds offline AMBA & Argentine highway fuel stations and hospitals pack
from OpenStreetMap Overpass API or optional Overture Maps GeoJSON extracts.

Output: pois-ar.js defining window.AR_OFFLINE_POIS
Format per item: [lat, lng, typeCode, brand, name]
  typeCode: 0 = gas_station (fuel), 1 = hospital / clinic guard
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

BBOXES = [
    ("AMBA / CABA / La Plata", (-35.15, -59.10, -34.25, -57.75)),
    ("Corredor Norte (Panamericana / RN9 / RN8 / Rosario)", (-34.25, -61.20, -32.70, -58.20)),
    ("Corredor Sur / Costa Atlántica (RP2 / RP11 / RN3)", (-38.60, -60.50, -35.15, -56.50)),
    ("Corredor Oeste (Acceso Oeste / RN7 / RN5)", (-35.40, -61.60, -34.25, -59.10)),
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
]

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
    b = clean_text(brand_raw, 18)
    return b


def query_ql(label, ql, required=True):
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
            with urllib.request.urlopen(req, timeout=35) as resp:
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
            time.sleep(3.0)

    if required:
        raise RuntimeError(f"All Overpass attempts failed for {label}: {last_err}")
    print(f"[SKIP] Optional query failed for {label}: {last_err}", flush=True)
    return []


def load_overture_geojson(path):
    """Ingest Overture Maps Places GeoJSON (overturemaps download --type=place -f geojson)."""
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
        cats = props.get("categories") or {}
        primary = str(cats.get("primary") or props.get("category") or "").lower()
        alts = [str(x).lower() for x in (cats.get("alternate") or [])]
        all_cats = " ".join([primary] + alts)
        if any(k in all_cats for k in ("gas_station", "fuel", "petrol", "service_station")):
            type_code = 0
        elif any(k in all_cats for k in ("hospital", "emergency_room", "medical_center", "clinic")):
            type_code = 1
        else:
            continue
        names = props.get("names") or {}
        name_raw = names.get("primary") if isinstance(names, dict) else props.get("name") or ""
        brand_obj = props.get("brand") or {}
        brand_names = brand_obj.get("names") if isinstance(brand_obj, dict) else {}
        brand_raw = brand_names.get("primary") if isinstance(brand_names, dict) else ""
        brand = normalize_brand(brand_raw, name_raw) if type_code == 0 else ""
        name = clean_text(name_raw, 42)
        records.append((lat, lng, type_code, brand, name))
    print(f"[OK] Overture parsed: {len(records)} matching POIs", flush=True)
    return records


def fetch_osm_records():
    records = []
    for idx, (label, (s, w, n, e)) in enumerate(BBOXES):
        is_amba = idx == 0
        fuel_ql = (
            f'[out:json][timeout:22];'
            f'(node["amenity"="fuel"]({s},{w},{n},{e});way["amenity"="fuel"]({s},{w},{n},{e}););'
            f'out center;'
        )
        hosp_ql = (
            f'[out:json][timeout:22];'
            f'(node["amenity"="hospital"]({s},{w},{n},{e});way["amenity"="hospital"]({s},{w},{n},{e}););'
            f'out center;'
        )
        for el in query_ql(f"{label} [fuel]", fuel_ql, required=is_amba):
            lat = el.get("lat") if isinstance(el.get("lat"), (int, float)) else (el.get("center") or {}).get("lat")
            lng = el.get("lon") if isinstance(el.get("lon"), (int, float)) else (el.get("center") or {}).get("lon")
            if lat is None or lng is None:
                continue
            tags = el.get("tags") or {}
            name_raw = tags.get("name") or tags.get("operator") or ""
            brand = normalize_brand(tags.get("brand") or tags.get("operator") or "", name_raw)
            name = clean_text(name_raw, 42)
            records.append((float(lat), float(lng), 0, brand, name))

        time.sleep(2.0)

        for el in query_ql(f"{label} [hospital]", hosp_ql, required=is_amba):
            lat = el.get("lat") if isinstance(el.get("lat"), (int, float)) else (el.get("center") or {}).get("lat")
            lng = el.get("lon") if isinstance(el.get("lon"), (int, float)) else (el.get("center") or {}).get("lon")
            if lat is None or lng is None:
                continue
            tags = el.get("tags") or {}
            name = clean_text(tags.get("name") or tags.get("short_name") or tags.get("operator") or "", 42)
            records.append((float(lat), float(lng), 1, "", name))

        if idx < len(BBOXES) - 1:
            time.sleep(2.0)
    return records


def deduplicate(records):
    # Prioritize entries with brand/name so richer labels survive deduplication
    def score(rec):
        _, _, tcode, brand, name = rec
        return (2 if brand else 0) + (1 if name else 0) + (0 if tcode == 0 else 0)

    ordered = sorted(records, key=score, reverse=True)
    kept = []
    # Spatial hash grid (~0.002 deg ~ 200m) for fast dedup
    grid = {}
    for lat, lng, tcode, brand, name in ordered:
        thresh_m = 65.0 if tcode == 0 else 140.0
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
        # Avoid repeating exact brand inside name to save bytes
        clean_name = name
        if brand and clean_name.lower() == brand.lower():
            clean_name = ""
        idx = len(kept)
        kept.append([round(lat, 5), round(lng, 5), tcode, brand, clean_name])
        grid.setdefault((tcode, gx, gy), []).append(idx)

    # Sort deterministically by type then latitude/longitude
    kept.sort(key=lambda r: (r[2], r[0], r[1]))
    return kept


def write_pack(items, source_label):
    fuel_count = sum(1 for it in items if it[2] == 0)
    hosp_count = sum(1 for it in items if it[2] == 1)
    payload = {
        "meta": {
            "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "fuelCount": fuel_count,
            "hospitalCount": hosp_count,
            "source": source_label,
        },
        "items": items,
    }
    js = (
        "// Auto-generated by scripts/build_ar_pois.py — offline AR fuel & hospital POIs\n"
        "// Format: [lat, lng, typeCode (0=fuel, 1=hospital), brand, name]\n"
        "window.AR_OFFLINE_POIS = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    with open(OUTPUT_PATH, "w", encoding="utf-8") as fh:
        fh.write(js)
    size_kb = os.path.getsize(OUTPUT_PATH) / 1024.0
    print(f"[DONE] Wrote {OUTPUT_PATH} ({size_kb:.1f} KB) — fuel: {fuel_count}, hospitals: {hosp_count}", flush=True)


def main():
    parser = argparse.ArgumentParser(description="Build offline AR fuel stations & hospitals pack (pois-ar.js)")
    parser.add_argument("--overture", help="Optional path to Overture Maps places GeoJSON extract")
    args = parser.parse_args()

    if args.overture:
        raw = load_overture_geojson(args.overture)
        src = "Overture Maps Places AR"
    else:
        raw = fetch_osm_records()
        src = "OSM Overpass AR (Overture-ready)"

    if not raw:
        print("[ERROR] No POI records retrieved.", file=sys.stderr)
        sys.exit(1)

    deduped = deduplicate(raw)
    write_pack(deduped, src)


if __name__ == "__main__":
    main()
