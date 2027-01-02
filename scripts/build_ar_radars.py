#!/usr/bin/env python3
"""
Builds offline AMBA & Argentine highway fixed speed cameras and toll plazas pack
from OpenStreetMap via Overpass API.

Output: radars-ar.js defining window.AR_OFFLINE_RADARS
Format per item: [lat, lng, maxspeed, typeCode, label]
  typeCode: 0 = speed_camera / enforcement=maxspeed, 1 = toll_booth plaza
"""

import datetime
import json
import math
import os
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
    ("Corredor Norte (Panamericana / RN9 / RN8)", (-34.25, -61.20, -32.70, -58.20)),
    ("Corredor Sur / Costa Atlántica (RP2 / RP11 / RN3)", (-38.60, -60.50, -35.15, -56.50)),
    ("Corredor Oeste (Acceso Oeste / RN7 / RN5)", (-35.40, -61.60, -34.25, -59.10)),
    ("San Luis / Villa Mercedes / Sierras / Merlo (RN7 / RN146 / RN188)", (-35.50, -67.35, -31.85, -61.60)),
    ("Mendoza / Valle de Uco / San Rafael / Alta Montaña (RN7 / RN40 / RN143)", (-36.20, -70.10, -32.10, -67.35)),
    ("Chile CH-60 / Los Libertadores / Caracoles / Los Andes / Concón", (-33.55, -71.80, -32.45, -70.05)),
]

OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "radars-ar.js")


def haversine_m(lat1, lng1, lat2, lng2):
    r = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, a)))


def parse_maxspeed(raw):
    if not raw:
        return 0
    digits = []
    for ch in str(raw):
        if ch.isdigit():
            digits.append(ch)
        elif digits:
            break
    if not digits:
        return 0
    val = int("".join(digits))
    return val if 20 <= val <= 160 else 0


def clean_label(tags):
    for key in ("ref", "name", "operator"):
        val = tags.get(key)
        if not val:
            continue
        s = " ".join(str(val).replace("\r", " ").replace("\n", " ").split()).strip()
        if not s:
            continue
        if len(s) > 44:
            s = s[:43].rstrip() + "…"
        return s
    return ""


def query_ql(label, ql, required=True):
    body = urllib.parse.urlencode({"data": ql}).encode("utf-8")
    urls = [OVERPASS_URL, OVERPASS_URL, OVERPASS_URL, "https://overpass.private.coffee/api/interpreter"]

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
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
            if not raw.strip().startswith("{"):
                raise ValueError(f"Non-JSON response from {url}")
            data = json.loads(raw)
            elems = data.get("elements")
            if isinstance(elems, list):
                print(f"[OK] {label}: {len(elems)} nodes via {url}", flush=True)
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


def query_bbox(label, bbox):
    s, w, n, e = bbox
    is_amba = "AMBA" in label
    radars_ql = f'[out:json][timeout:18];node["highway"="speed_camera"]({s},{w},{n},{e});out body;'
    tolls_ql = f'[out:json][timeout:18];node["barrier"="toll_booth"]({s},{w},{n},{e});out body;'
    elems = query_ql(f"{label} [radars]", radars_ql, required=is_amba)
    time.sleep(2.0)
    elems.extend(query_ql(f"{label} [tolls]", tolls_ql, required=is_amba))
    return elems


def dedupe_items(raw_items):
    # Sort so richer entries (non-empty label, maxspeed > 0) come first and survive dedupe
    radars = [it for it in raw_items if it[3] == 0]
    tolls = [it for it in raw_items if it[3] == 1]

    radars.sort(key=lambda x: (0 if x[2] > 0 else 1, 0 if x[4] else 1, x[0], x[1]))
    kept_radars = []
    for it in radars:
        lat, lng, spd, _tc, lbl = it
        dup = False
        for prev in kept_radars:
            if abs(prev[0] - lat) > 0.0003 or abs(prev[1] - lng) > 0.0004:
                continue
            if prev[2] == spd and haversine_m(lat, lng, prev[0], prev[1]) <= 20.0:
                dup = True
                if not prev[4] and lbl:
                    prev[4] = lbl
                break
        if not dup:
            kept_radars.append([lat, lng, spd, 0, lbl])

    tolls.sort(key=lambda x: (0 if x[4] else 1, x[0], x[1]))
    kept_tolls = []
    for it in tolls:
        lat, lng, _spd, _tc, lbl = it
        dup = False
        for prev in kept_tolls:
            if abs(prev[0] - lat) > 0.002 or abs(prev[1] - lng) > 0.0025:
                continue
            if haversine_m(lat, lng, prev[0], prev[1]) <= 120.0:
                dup = True
                if not prev[4] and lbl:
                    prev[4] = lbl
                break
        if not dup:
            kept_tolls.append([lat, lng, 0, 1, lbl])

    return kept_radars, kept_tolls


def main():
    seen_ids = set()
    raw_items = []
    for i, (label, bbox) in enumerate(BBOXES):
        if i > 0:
            time.sleep(1.5)
        elems = query_bbox(label, bbox)
        for el in elems:
            nid = el.get("id")
            if nid in seen_ids:
                continue
            seen_ids.add(nid)
            lat = el.get("lat")
            lng = el.get("lon")
            if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
                continue
            tags = el.get("tags") or {}
            is_toll = tags.get("barrier") == "toll_booth"
            type_code = 1 if is_toll else 0
            maxspeed = 0 if is_toll else parse_maxspeed(tags.get("maxspeed"))
            lbl = clean_label(tags)
            raw_items.append([round(lat, 5), round(lng, 5), maxspeed, type_code, lbl])

    kept_radars, kept_tolls = dedupe_items(raw_items)
    combined = kept_radars + kept_tolls
    combined.sort(key=lambda x: (x[3], round(x[0], 3), round(x[1], 3)))

    updated = datetime.date.today().isoformat()
    payload = {
        "meta": {
            "name": "Radares y peajes (AMBA y Rutas AR)",
            "updated": updated,
            "count": len(combined),
            "radarCount": len(kept_radars),
            "tollCount": len(kept_tolls),
        },
        "items": combined,
    }

    js_lines = [
        "// MotoCockpit Pro TFT — Offline AMBA & Argentine highway speed cameras and toll plazas",
        "// Source: OpenStreetMap (ODbL) via Overpass API. Generated by scripts/build_ar_radars.py",
        "// Item schema: [lat, lng, maxspeed, typeCode (0=radar, 1=toll), label]",
        "window.AR_OFFLINE_RADARS = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";",
        "",
    ]
    content = "\n".join(js_lines)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as fh:
        fh.write(content)

    size_kb = os.path.getsize(OUTPUT_PATH) / 1024.0
    print(
        f"[DONE] Wrote {OUTPUT_PATH}: {len(combined)} items "
        f"({len(kept_radars)} radars, {len(kept_tolls)} tolls), {size_kb:.1f} KB"
    )
    if len(combined) < 500 or len(kept_radars) == 0 or len(kept_tolls) == 0:
        print("[ERROR] Unexpectedly low counts!", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
