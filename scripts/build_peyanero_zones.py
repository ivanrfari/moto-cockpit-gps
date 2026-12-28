#!/usr/bin/env python3
"""Fetch and build the offline bundled Peyanero AMBA danger zones dataset.

Source: ZONAS PELIGROSAS - PEYANERO (Google My Maps)
mid=1LvJeZTmmzS0CGXn3jPtqTloEhWBM2-U
"""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

MID = "1LvJeZTmmzS0CGXn3jPtqTloEhWBM2-U"
KML_URL = f"https://www.google.com/maps/d/kml?mid={MID}&forcekml=1"
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(REPO_ROOT, "peyanero-zones.js")

NS = {"k": "http://www.opengis.net/kml/2.2"}
GENERIC_NAME_RE = re.compile(r"^(Pol[íi]gono|L[íi]nea)\s*\d*$", re.IGNORECASE)


def clean_name(raw: str | None) -> str:
    name = (raw or "").strip()
    if not name or GENERIC_NAME_RE.match(name):
        return ""
    return name


def parse_coords(text: str | None) -> list[list[float]]:
    pts: list[list[float]] = []
    if not text:
        return pts
    for tok in text.strip().split():
        parts = tok.split(",")
        if len(parts) < 2:
            continue
        try:
            lng = round(float(parts[0]), 5)
            lat = round(float(parts[1]), 5)
        except ValueError:
            continue
        if not pts or pts[-1][0] != lng or pts[-1][1] != lat:
            pts.append([lng, lat])
    return pts


def close_ring(pts: list[list[float]]) -> list[list[float]]:
    if len(pts) < 3:
        return []
    ring = list(pts)
    if ring[0][0] != ring[-1][0] or ring[0][1] != ring[-1][1]:
        ring.append([ring[0][0], ring[0][1]])
    return ring if len(ring) >= 4 else []


def vertex_set_4(ring: list[list[float]]) -> set[tuple[float, float]]:
    return {(round(p[0], 4), round(p[1], 4)) for p in ring}


def map_folder_category(folder_name: str) -> str:
    fn = folder_name.strip().lower()
    if "riesgo por robo" in fn:
        return "robbery"
    if "riesgo medio" in fn:
        return "medium"
    if fn == "robos" or "incidente" in fn:
        return "incident"
    return "danger"


def extract_polygons_from_el(el: ET.Element) -> list[list[list[float]]]:
    rings: list[list[list[float]]] = []
    for pg in el.findall("k:Polygon", NS):
        coord_el = pg.find("k:outerBoundaryIs/k:LinearRing/k:coordinates", NS)
        if coord_el is None:
            coord_el = pg.find(".//k:coordinates", NS)
        ring = close_ring(parse_coords(coord_el.text if coord_el is not None else ""))
        if ring:
            rings.append(ring)
    mg = el.find("k:MultiGeometry", NS)
    if mg is not None:
        rings.extend(extract_polygons_from_el(mg))
    return rings


def extract_linestrings_from_el(el: ET.Element) -> list[list[list[float]]]:
    lines: list[list[list[float]]] = []
    for ls in el.findall("k:LineString", NS):
        coord_el = ls.find("k:coordinates", NS)
        pts = parse_coords(coord_el.text if coord_el is not None else "")
        if pts:
            lines.append(pts)
    mg = el.find("k:MultiGeometry", NS)
    if mg is not None:
        lines.extend(extract_linestrings_from_el(mg))
    return lines


def extract_points_from_el(el: ET.Element) -> list[list[float]]:
    points: list[list[float]] = []
    for pt in el.findall("k:Point", NS):
        coord_el = pt.find("k:coordinates", NS)
        pts = parse_coords(coord_el.text if coord_el is not None else "")
        if pts:
            points.append(pts[0])
    mg = el.find("k:MultiGeometry", NS)
    if mg is not None:
        points.extend(extract_points_from_el(mg))
    return points


def build_zones(xml_bytes: bytes) -> dict:
    root = ET.fromstring(xml_bytes)
    doc = root.find("k:Document", NS)
    if doc is None:
        raise RuntimeError("KML missing <Document>")

    doc_name = (doc.findtext("k:name", "", NS) or "ZONAS PELIGROSAS - PEYANERO").strip()
    zones: list[dict] = []
    counts = {"danger": 0, "robbery": 0, "medium": 0, "incident": 0}
    prefix_map = {"danger": "py_d", "robbery": "py_r", "medium": "py_m", "incident": "py_i"}

    folders = doc.findall("k:Folder", NS)
    for folder in folders:
        fname = (folder.findtext("k:name", "", NS) or "").strip()
        cat = map_folder_category(fname)
        placemarks = folder.findall("k:Placemark", NS)

        folder_poly_sets: list[set[tuple[float, float]]] = []
        pending_lines: list[tuple[str, list[list[float]]]] = []

        for pm in placemarks:
            name = clean_name(pm.findtext("k:name", "", NS))

            # Polygons (including MultiGeometry splits)
            poly_rings = extract_polygons_from_el(pm)
            for ring in poly_rings:
                idx = counts[cat]
                counts[cat] += 1
                zones.append({
                    "id": f"{prefix_map[cat]}_{idx}",
                    "cat": cat,
                    "n": name,
                    "r": ring,
                })
                folder_poly_sets.append(vertex_set_4(ring))

            # LineStrings (defer dedup against polygons in the same folder)
            for line_pts in extract_linestrings_from_el(pm):
                pending_lines.append((name, line_pts))

            # Points (incidents)
            for pt in extract_points_from_el(pm):
                idx = counts["incident"]
                counts["incident"] += 1
                zones.append({
                    "id": f"{prefix_map['incident']}_{idx}",
                    "cat": "incident",
                    "n": name,
                    "p": pt,
                })

        # Add closed LineStrings that are not duplicates of polygons in same folder
        for name, line_pts in pending_lines:
            ring = close_ring(line_pts)
            if not ring:
                continue
            lset = vertex_set_4(ring)
            is_dup = False
            for pset in folder_poly_sets:
                union = len(lset | pset)
                if union and (len(lset & pset) / union) > 0.7:
                    is_dup = True
                    break
            if is_dup:
                continue
            idx = counts[cat]
            counts[cat] += 1
            zones.append({
                "id": f"{prefix_map[cat]}_{idx}",
                "cat": cat,
                "n": name,
                "r": ring,
            })
            folder_poly_sets.append(lset)

    updated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "meta": {
            "name": doc_name,
            "mid": MID,
            "updatedAt": updated_at,
            "counts": counts,
        },
        "zones": zones,
    }


def main() -> int:
    req = urllib.request.Request(KML_URL, headers={"User-Agent": "MotoCockpitProTFT/31.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read()
    if len(raw) < 500:
        raise RuntimeError(f"Unexpectedly small KML response: {len(raw)} bytes")

    dataset = build_zones(raw)
    total = len(dataset["zones"])
    if total == 0:
        raise RuntimeError("Parsed 0 zones from KML")

    payload = json.dumps(dataset, ensure_ascii=False, separators=(",", ":"))
    header = (
        "// Auto-generated by scripts/build_peyanero_zones.py — do not edit manually.\n"
        f"// Source: {dataset['meta']['name']} (Google My Maps mid={MID})\n"
    )
    with open(OUT_PATH, "w", encoding="utf-8") as fh:
        fh.write(f"{header}window.PEYANERO_DANGER_ZONES = {payload};\n")

    size_kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Wrote {OUT_PATH} ({size_kb:.1f} KB)")
    print(f"Counts: {dataset['meta']['counts']} | total={total}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
