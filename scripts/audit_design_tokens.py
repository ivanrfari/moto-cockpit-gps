#!/usr/bin/env python3
"""
MotoCockpit Pro TFT v38.0 — Automated Design Token, WCAG AA, Zero-Slop, HTML A11y & PNG Pixel-Contrast Auditor.
Uses pure Python stdlib only (no PyYAML or Pillow required).

Usage:
  python3 scripts/audit_design_tokens.py
  python3 scripts/audit_design_tokens.py --screenshots shot_day.png shot_night.png
"""

from __future__ import annotations

import argparse
import html
import re
import struct
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DESIGN_MD = ROOT / "DESIGN.md"
STYLES_CSS = ROOT / "styles.css"
INDEX_HTML = ROOT / "index.html"


# -------------------- Color & Contrast Helpers --------------------
def hex_to_rgb(h: str) -> tuple[int, int, int]:
    s = h.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def parse_color(val: str, base_bg: str | None = None) -> tuple[int, int, int] | None:
    v = val.strip()
    if re.fullmatch(r"#[0-9a-fA-F]{3,6}", v):
        return hex_to_rgb(v)
    m = re.fullmatch(
        r"rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)",
        v,
    )
    if m:
        r, g, b = float(m.group(1)), float(m.group(2)), float(m.group(3))
        a = float(m.group(4)) if m.group(4) is not None else 1.0
        if a < 1.0 and base_bg:
            br, bg, bb = hex_to_rgb(base_bg)
            return (
                int(round(r * a + br * (1.0 - a))),
                int(round(g * a + bg * (1.0 - a))),
                int(round(b * a + bb * (1.0 - a))),
            )
        return int(round(r)), int(round(g)), int(round(b))
    return None


def rel_luminance(rgb: tuple[int, int, int]) -> float:
    out = []
    for ch in rgb:
        c = ch / 255.0
        out.append(c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2]


def contrast_ratio(c1: tuple[int, int, int], c2: tuple[int, int, int]) -> float:
    l1, l2 = rel_luminance(c1), rel_luminance(c2)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


# -------------------- Minimal YAML Front-Matter Parser --------------------
def parse_front_matter(text: str) -> dict[str, dict[str, str]]:
    """Extracts dotted key -> scalar value map from DESIGN.md YAML front matter."""
    if not text.startswith("---\n"):
        return {}
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}
    raw = text[4:end].splitlines()
    stack: list[tuple[int, str]] = []
    flat: dict[str, str] = {}
    for line in raw:
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        indent = len(line) - len(line.lstrip(" "))
        if ":" not in stripped:
            continue
        key, val = stripped.split(":", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        while stack and stack[-1][0] >= indent:
            stack.pop()
        stack.append((indent, key))
        if val != "":
            flat[".".join(k for _, k in stack)] = val
    return {"flat": flat}


def extract_css_theme_block(css: str, selector: str) -> dict[str, str]:
    pattern = re.escape(selector) + r"\s*\{(.*?)\}"
    m = re.search(pattern, css, re.S)
    if not m:
        return {}
    tokens: dict[str, str] = {}
    for vm in re.finditer(r"(--[a-z0-9-]+)\s*:\s*([^;]+);", m.group(1)):
        tokens[vm.group(1).strip()] = vm.group(2).strip()
    return tokens


# -------------------- Pure-Python PNG Decoder (8-bit RGB/RGBA) --------------------
def paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    if pb <= pc:
        return b
    return c


def decode_png(path: Path) -> tuple[int, int, int, bytes]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"{path} is not a PNG file")
    pos = 8
    width = height = bit_depth = color_type = 0
    idat = bytearray()
    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        ctype = data[pos + 4 : pos + 8]
        chunk = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
            if bit_depth != 8 or color_type not in (2, 6) or interlace != 0:
                raise ValueError(
                    f"{path}: unsupported PNG format (bit_depth={bit_depth}, color_type={color_type}, interlace={interlace})"
                )
        elif ctype == b"IDAT":
            idat.extend(chunk)
        elif ctype == b"IEND":
            break
    bpp = 3 if color_type == 2 else 4
    stride = width * bpp
    raw = zlib.decompress(bytes(idat))
    out = bytearray(height * stride)
    for y in range(height):
        f_type = raw[y * (stride + 1)]
        row_src = raw[y * (stride + 1) + 1 : (y + 1) * (stride + 1)]
        row_off = y * stride
        prev_off = (y - 1) * stride
        for x in range(stride):
            left = out[row_off + x - bpp] if x >= bpp else 0
            up = out[prev_off + x] if y > 0 else 0
            up_left = out[prev_off + x - bpp] if (y > 0 and x >= bpp) else 0
            v = row_src[x]
            if f_type == 0:
                out[row_off + x] = v
            elif f_type == 1:
                out[row_off + x] = (v + left) & 0xFF
            elif f_type == 2:
                out[row_off + x] = (v + up) & 0xFF
            elif f_type == 3:
                out[row_off + x] = (v + ((left + up) >> 1)) & 0xFF
            elif f_type == 4:
                out[row_off + x] = (v + paeth(left, up, up_left)) & 0xFF
            else:
                raise ValueError(f"{path}: invalid PNG filter {f_type}")
    return width, height, bpp, bytes(out)


def region_luminance_stats(width: int, bpp: int, pixels: bytes, x0: int, y0: int, x1: int, y1: int) -> tuple[float, float, float]:
    lums: list[float] = []
    stride = width * bpp
    for y in range(max(0, y0), max(0, y1)):
        row = y * stride
        for x in range(max(0, x0), max(0, x1)):
            idx = row + x * bpp
            lums.append(rel_luminance((pixels[idx], pixels[idx + 1], pixels[idx + 2])))
    lums.sort()
    n = len(lums)
    p05 = lums[int(n * 0.05)]
    p95 = lums[int(n * 0.95)]
    ratio = (p95 + 0.05) / (p05 + 0.05)
    return p05, p95, ratio


# -------------------- Audit Stages --------------------
def audit_design_yaml_and_wcag(design_text: str, css_text: str) -> int:
    errors = 0
    fm = parse_front_matter(design_text).get("flat", {})
    if not fm:
        print("[FAIL] DESIGN.md missing valid YAML front matter")
        return 1
    required_keys = ["name", "version", "typography.display", "typography.ui", "spacing.base", "motion.easeOut"]
    for k in required_keys:
        if k not in fm:
            print(f"[FAIL] DESIGN.md YAML missing key: {k}")
            errors += 1

    css_themes = {
        "night": extract_css_theme_block(css_text, ":root"),
        "day": extract_css_theme_block(css_text, "body.theme-day"),
        "rednight": extract_css_theme_block(css_text, "body.theme-rednight"),
    }

    yaml_map = {
        "bg": "--bg",
        "panelBg": "--panel-bg",
        "surface1": "--surface-1",
        "surface2": "--surface-2",
        "surface3": "--surface-3",
        "text": "--text",
        "textSecondary": "--text-secondary",
        "muted": "--muted",
        "accent": "--accent",
        "accentInk": "--accent-ink",
        "ok": "--ok",
        "warn": "--warn",
        "danger": "--danger",
        "navSignal": "--nav-signal",
        "navSignalInk": "--nav-signal-ink",
        "navSignalWarn": "--nav-signal-warn",
        "navSignalWarnInk": "--nav-signal-warn-ink",
        "navSignalDanger": "--nav-signal-danger",
        "navSignalDangerInk": "--nav-signal-danger-ink",
    }

    print("=== 1. DESIGN.md YAML <-> styles.css Sync ===")
    synced = 0
    for theme_key, css_tokens in css_themes.items():
        for yk, ck in yaml_map.items():
            full_yk = f"colors.{theme_key}.{yk}"
            yv = fm.get(full_yk)
            cv = css_tokens.get(ck)
            if yv is None:
                # Day inherits accent from body.theme-day[data-accent="cyan"]
                if theme_key == "day" and yk in ("accent", "accentInk"):
                    continue
                print(f"  [FAIL] Missing YAML token {full_yk}")
                errors += 1
                continue
            if cv is None:
                if theme_key == "day" and yk in ("accent", "accentInk"):
                    continue
                print(f"  [FAIL] Missing CSS token {ck} in {theme_key}")
                errors += 1
                continue
            if yv.upper() != cv.upper():
                print(f"  [FAIL] Drift {full_yk}: YAML={yv} vs CSS={cv}")
                errors += 1
            else:
                synced += 1
    print(f"  Verified {synced} synced color tokens across night/day/rednight.")

    print("=== 2. WCAG AA Contrast Matrix (57 pairs, >= 4.5:1) ===")
    pair_count = 0
    wcag_fail = 0
    # Pull Day accent explicitly from cyan/blue override
    day_accent_m = re.search(r'body\.theme-day\[data-accent="blue"\]\s*\{([^}]+)\}', css_text)
    if day_accent_m:
        for vm in re.finditer(r"(--[a-z0-9-]+)\s*:\s*([^;]+);", day_accent_m.group(1)):
            css_themes["day"][vm.group(1).strip()] = vm.group(2).strip()

    for tname, tk in css_themes.items():
        s1 = tk["--surface-1"]
        pairs = [
            ("text/s1", tk["--text"], s1),
            ("text2/s2", tk["--text-secondary"], tk["--surface-2"]),
            ("muted/s1", tk["--muted"], s1),
            ("muted/s2", tk["--muted"], tk["--surface-2"]),
            ("muted/s3", tk["--muted"], tk["--surface-3"]),
            ("accent/s1", tk["--accent"], s1),
            ("accent/s2", tk["--accent"], tk["--surface-2"]),
            ("accent_ink/accent", tk["--accent-ink"], tk["--accent"]),
            ("ok/s1", tk["--ok"], s1),
            ("warn/s1", tk["--warn"], s1),
            ("warn/s2", tk["--warn"], tk["--surface-2"]),
            ("warn/warn_bg", tk["--warn"], tk["--warn-bg"]),
            ("danger/s1", tk["--danger"], s1),
            ("danger/s2", tk["--danger"], tk["--surface-2"]),
            ("danger/s3", tk["--danger"], tk["--surface-3"]),
            ("danger/danger_bg", tk["--danger"], tk["--danger-bg"]),
            ("nav_ink/nav", tk["--nav-signal-ink"], tk["--nav-signal"]),
            ("nav_warn_ink/nav_warn", tk["--nav-signal-warn-ink"], tk["--nav-signal-warn"]),
            ("nav_danger_ink/nav_danger", tk["--nav-signal-danger-ink"], tk["--nav-signal-danger"]),
        ]
        for label, fg_raw, bg_raw in pairs:
            bg_rgb = parse_color(bg_raw, s1)
            fg_rgb = parse_color(fg_raw, s1)
            if not bg_rgb or not fg_rgb:
                print(f"  [FAIL] Could not parse colors for {tname} {label}: {fg_raw} / {bg_raw}")
                errors += 1
                wcag_fail += 1
                continue
            ratio = contrast_ratio(fg_rgb, bg_rgb)
            pair_count += 1
            if ratio < 4.5:
                print(f"  [FAIL] {tname:8s} {label:26s} {fg_raw} on {bg_raw} = {ratio:.2f}:1 (<4.5)")
                errors += 1
                wcag_fail += 1
    print(f"  Checked {pair_count} contrast pairs ({wcag_fail} failures).")
    return errors


def audit_zero_slop_css(css_text: str) -> int:
    print("=== 3. Zero-Slop CSS Rules ===")
    errors = 0
    # Strip /* ... */ comments while preserving line numbers
    stripped_css = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), css_text, flags=re.S)
    for ln_no, ln in enumerate(stripped_css.splitlines(), 1):
        if "backdrop-filter" in ln:
            print(f"  [FAIL] backdrop-filter found at styles.css:{ln_no}: {ln.strip()}")
            errors += 1
        if re.search(r"transition\s*:\s*all\b", ln):
            print(f"  [FAIL] transition: all found at styles.css:{ln_no}: {ln.strip()}")
            errors += 1
        if re.search(r"\b100vw\b", ln):
            print(f"  [FAIL] 100vw found at styles.css:{ln_no} (use 100dvw): {ln.strip()}")
            errors += 1
        if "!important" in ln:
            allowed = ("display: none !important;" in ln) or ("animation-duration: 0.01ms !important;" in ln) or ("transition-duration: 0.01ms !important;" in ln)
            if not allowed:
                print(f"  [FAIL] Disallowed !important at styles.css:{ln_no}: {ln.strip()}")
                errors += 1
    print(f"  Zero-Slop CSS errors: {errors}")
    return errors


def audit_html_a11y(html_text: str) -> int:
    print("=== 4. HTML Accessibility Audit ===")
    errors = 0
    unlabeled = 0
    missing_type = 0
    for m in re.finditer(r"<button\b([^>]*)>(.*?)</button>", html_text, re.S):
        attrs, inner = m.group(1), m.group(2)
        text = re.sub(r"<[^>]+>", " ", inner)
        text = re.sub(r"\s+", " ", html.unescape(text)).strip()
        has_aria = "aria-label=" in attrs
        has_type = "type=" in attrs
        bid = re.search(r'id="([^"]+)"', attrs)
        bid_s = bid.group(1) if bid else "(no-id)"
        if not text and not has_aria:
            print(f"  [FAIL] Unlabeled icon-only button: {bid_s}")
            unlabeled += 1
            errors += 1
        if not has_type:
            print(f"  [FAIL] Button missing type=: {bid_s}")
            missing_type += 1
            errors += 1

    modal_errors = 0
    for m in re.finditer(r"<div\b([^>]*)>", html_text):
        attrs = m.group(1)
        cm = re.search(r'class="([^"]+)"', attrs)
        if not cm:
            continue
        classes = set(cm.group(1).split())
        if not (classes & {"modal", "crash-modal", "rain-lock-overlay"}):
            continue
        bid = re.search(r'id="([^"]+)"', attrs)
        bid_s = bid.group(1) if bid else "(no-id)"
        has_role = re.search(r'role="(dialog|alertdialog)"', attrs)
        has_aria_modal = 'aria-modal="true"' in attrs
        if not has_role or not has_aria_modal:
            print(f"  [FAIL] Modal/dialog {bid_s} missing role=dialog|alertdialog or aria-modal=true")
            modal_errors += 1
            errors += 1

    print(f"  Unlabeled buttons: {unlabeled}, missing type=: {missing_type}, modal ARIA errors: {modal_errors}")
    return errors


def audit_screenshots(paths: list[str]) -> int:
    print("=== 5. Rendered PNG Pixel-Contrast Audit (802x360 HUD regions) ===")
    errors = 0
    for p_str in paths:
        p = Path(p_str)
        if not p.exists():
            print(f"  [FAIL] Screenshot not found: {p}")
            errors += 1
            continue
        w, h, bpp, pixels = decode_png(p)
        sx, sy = w / 802.0, h / 360.0
        regions = {
            "speed_hero": (int(485 * sx), int(25 * sy), int(795 * sx), int(165 * sy)),
            "action_dock": (int(485 * sx), int(318 * sy), int(798 * sx), int(358 * sy)),
            "wind_hud": (int(8 * sx), int(275 * sy), int(212 * sx), int(352 * sy)),
        }
        print(f"  [{p.name}] {w}x{h}")
        for rname, (x0, y0, x1, y1) in regions.items():
            p05, p95, ratio = region_luminance_stats(w, bpp, pixels, x0, y0, x1, y1)
            ok = ratio >= 4.5
            print(f"    {rname:12s}: p05={p05:.3f} p95={p95:.3f} contrast={ratio:5.2f}:1 [{'PASS' if ok else 'FAIL'}]")
            if not ok:
                errors += 1
    return errors


def main() -> int:
    ap = argparse.ArgumentParser(description="Audit MotoCockpit Pro TFT design tokens, WCAG AA, Zero-Slop CSS & HTML a11y.")
    ap.add_argument("--screenshots", nargs="*", default=[], help="Optional PNG screenshots to check rendered HUD contrast.")
    args = ap.parse_args()

    design_text = DESIGN_MD.read_text(encoding="utf-8")
    css_text = STYLES_CSS.read_text(encoding="utf-8")
    html_text = INDEX_HTML.read_text(encoding="utf-8")

    total_errors = 0
    total_errors += audit_design_yaml_and_wcag(design_text, css_text)
    total_errors += audit_zero_slop_css(css_text)
    total_errors += audit_html_a11y(html_text)
    if args.screenshots:
        total_errors += audit_screenshots(args.screenshots)

    print(f"\nAUDIT COMPLETE — TOTAL FAILURES: {total_errors}")
    return 0 if total_errors == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
