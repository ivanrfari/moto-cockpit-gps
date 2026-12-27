# MotoCockpit Pro TFT — Official Design System (`DESIGN.md`)

> Single source of truth for layout, spacing, color elevation, typography, riding ergonomics, and visual QA on **MotoCockpit Pro TFT** (Motorola Moto G05 · `802×360` CSS landscape · Voge 300DS).

---

## 1. v29.0 Zero-Slop OEM Instrument Foundation

- **Apple HIG Glanceability & Progressive Disclosure:** strict `0.4s` helmet-visor readability, hardware safe-area support, secondary controls hidden while riding (`> 15 km/h`).
- **Material Design 3 Supporting-Pane (`60/40`):** `1.48fr 1fr` landscape split (`~474px` unobstructed map / `~320px` seamless right OEM TFT panel on `802×360`), flat solid opaque elevation, `40–48px` touch targets.
- **IBM Carbon 4px Spacing Scale:** `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-6` (`24px`).

**Zero-Slop Rules (enforced):**
- Zero `backdrop-filter` / blur effects (protects Mali-G52 GPU & prevents outdoor washout).
- Zero screen-edge auras (`#peripheralAura`), rainbow conic borders, carbon stripes, or neon glows.
- Zero emojis in UI — monochrome inline SVG icon system only.
- Seamless unified right TFT panel separated by crisp orthogonal hairlines (no floating cards, no box-inside-box bottom action dock).
- Single horizontal 24-block speed bar (`#sportSpeedBar`) — no duplicate top shift bar or dead hidden SVG arcs.
- Minimal `!important` (strictly `.hidden` and `body.reduced-motion`).

---

## 2. Canonical Tokens

### Corner Radii
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--radius-sm` | `6px` | Chips, route profile pills, weather timeline nodes, form fields, modal buttons |
| `--radius-md` | `10px` | Status/nav banner, Wind HUD, media control, FABs, route footer, Beeline cards |
| `--radius-lg` | `12px` | Modals, loading overlay |
| `--radius-pill` | `999px` | Circular road-sign speed limit, switches, circular buttons |

### Tonal Surfaces (Opaque, High-Contrast)
| Token | Night (OLED) | Day (Sunlight IPS) | Red-Night (Aviation) |
| :--- | :--- | :--- | :--- |
| `--bg` | `#000000` | `#FFFFFF` | `#000000` |
| `--panel-bg` | `#0A0D12` | `#FFFFFF` | `#0D0303` |
| `--surface-1` | `#0D1117` | `#FFFFFF` | `#120404` |
| `--surface-2` | `#161C24` | `#EEF2F6` | `#1C0707` |
| `--surface-3` | `#222B38` | `#DCE3EC` | `#2A0B0B` |
| `--divider` | `rgba(255,255,255,0.14)` (`1px`) | `#0F172A` (`1.5px`) | `rgba(255,69,58,0.26)` (`1px`) |
| `--text` | `#FFFFFF` | `#000000` | `#FFD1CC` |
| `--muted` | `#94A3B8` | `#334155` | `#D4726A` |

---

## 3. Typography (`Barlow Condensed` tabular + `Inter`)

All numeric telemetry enforces `font-variant-numeric: tabular-nums`.

| Role | Font | Idle (`802×360`) | Riding (`> 15 km/h`) | Weight |
| :--- | :--- | :--- | :--- | :--- |
| Hero Speed (`#speedValue`) | Barlow Condensed | `4.85rem` (`78px`) | `5.9rem` (`94px`) | `800` |
| Nav Turn Distance (`.nav-step-dist`) | Barlow Condensed | `2.05rem` (`33px`) | `2.25rem` (`36px`) | `800` |
| Road-Sign Limit (`.sf-val`) | Barlow Condensed | `1.52rem` (`24px`) | `1.52rem` (`24px`) | `800` |
| Lean / Altitude Readouts | Barlow Condensed | `2.02rem` (`32px`) | `2.25rem` (`36px`) | `800` |
| Trip Values (`.trip-val`) | Barlow Condensed | `1.44rem` (`23px`) | `1.85rem` (`30px`) | `800` |
| Nav Instruction (`.nav-instruction`) | Inter | `0.96rem` (`15px`) | `1.08rem` (`17px`) | `700` |
| Micro Labels (`.micro-lbl`) | Inter | `0.68rem` (`11px`) | `0.68rem` (`11px`) | `700` uppercase |

---

## 4. Map, Route, Wind & Beeline II

- **High-Contrast MapLibre (zero CSS filter on canvas):**
  - **Night (OLED):** `#020408` land, `#071D3B` water, `#061E14` parks, `#111A2B` buildings, `#F59E0B` amber highways, `#00E5FF` route (`8.5px`) over `#000000` casing (`15.5px`).
  - **Day (Sunlight IPS):** `#E8EEF5` land, `#DFE7F0` landuse, `#1D4ED8` water, `#86EFAC` parks, `#CBD5E1`/`#B8C7D9` buildings (`0.62` 3D opacity), `#000000`/`#0F172A` casings, `#DC2626`/`#EA580C`/`#F59E0B`/`#FFFFFF` roads, `#000000` text (`3.2` white halo). **3-layer route sandwich:** `#0033FF` (`9.5px`) over `#FFFFFF` (`15px`) over `#000000` outer casing (`19px`).
- **Route Preview Footer (`#routeFooter`):** vertical stack with **4-column grid** for `#routeWeatherTimeline` (`25%`, `50%`, `75%`, `100%`) so all four weather nodes fit cleanly at `802×360` without clipping.
- **Beeline Moto II:** Theme-aware (`Day`, `Night OLED`, `Red-Night`) 2-column layout with `196–204px` circular dial, `.bl2-next-strip` cleanly 2-line clamped via `border-bottom: 4px solid transparent`, and `#FEE2E2`/`#B91C1C` Day stop button.
- **Settings Sheet:** 4 clean `.settings-group` cards (*Navegación y Mapa*, *Audio y Conducción*, *Moto y Tablero*, *Seguridad y Sistema*). No promotional banner, no obsolete `Glass Tint` slider.
- **Layouts & Skins preserved:** `balanced`, `sport`, `mapfull` and `voge`, `bmw`, `ktm`, `retro`.

---

## 5. Mandatory Visual QA Gate (`802×360`)

1. Run `node --check app.js`.
2. Serve locally and inspect screenshots strictly at **`802×360`** across Day Active Nav + `#routeFooter`, Beeline II Day, Night OLED Active Nav, and grouped `#settingsModal`, confirming `0` uncaught JS exceptions and zero clipping/overlap.
