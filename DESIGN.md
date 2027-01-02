---
name: "MotoCockpit Pro TFT"
version: "41.0"
colors:
  night:
    bg: "#000000"
    panelBg: "#080A0E"
    surface1: "#0D1016"
    surface2: "#151A22"
    surface3: "#202733"
    text: "#FFFFFF"
    textSecondary: "#CBD5E1"
    muted: "#94A3B8"
    accent: "#00E5FF"
    accentInk: "#001014"
    ok: "#22C55E"
    warn: "#F59E0B"
    danger: "#F87171"
    navSignal: "#15803D"
    navSignalInk: "#FFFFFF"
    navSignalWarn: "#F59E0B"
    navSignalWarnInk: "#000000"
    navSignalDanger: "#DC2626"
    navSignalDangerInk: "#FFFFFF"
  day:
    bg: "#FFFFFF"
    panelBg: "#FFFFFF"
    surface1: "#FFFFFF"
    surface2: "#F1F5F9"
    surface3: "#E2E8F0"
    text: "#000000"
    textSecondary: "#0F172A"
    muted: "#334155"
    ok: "#047857"
    warn: "#9A3412"
    danger: "#B91C1C"
    navSignal: "#047857"
    navSignalInk: "#FFFFFF"
    navSignalWarn: "#D97706"
    navSignalWarnInk: "#000000"
    navSignalDanger: "#B91C1C"
    navSignalDangerInk: "#FFFFFF"
  rednight:
    bg: "#000000"
    panelBg: "#0D0303"
    surface1: "#120404"
    surface2: "#1C0707"
    surface3: "#2A0B0B"
    text: "#FFD1CC"
    textSecondary: "#FCA5A5"
    muted: "#D4726A"
    accent: "#FF453A"
    accentInk: "#1A0202"
    ok: "#F87171"
    warn: "#FB923C"
    danger: "#FF6B78"
    navSignal: "#991B1B"
    navSignalInk: "#FFE4E6"
    navSignalWarn: "#DC2626"
    navSignalWarnInk: "#FFFFFF"
    navSignalDanger: "#B91C1C"
    navSignalDangerInk: "#FFFFFF"
typography:
  display: "Barlow Condensed"
  ui: "Inter"
  numericFeatures: "tabular-nums slashed-zero"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  pill: "999px"
spacing:
  base: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
motion:
  easeOut: "cubic-bezier(0.22, 1, 0.36, 1)"
  viewTransition: "150ms"
  modalEnter: "180ms"
  popoverEnter: "150ms"
components:
  gloveFabMin: "48x46px"
  glovePopoverTile: "42x42px"
  settingsModal: "680x338px"
---

# MotoCockpit Pro TFT — Official Design System (`DESIGN.md`)

> Single source of truth for visual architecture, color/elevation tokens, typography, component state matrices, riding ergonomics, and `802×360` visual QA on **MotoCockpit Pro TFT v40.0** (Motorola Moto G05 · `802×360` CSS landscape · left camera punch-hole cutout · metallic gray Voge 300DS).

---

## 1. Visual Theme & Atmosphere

MotoCockpit Pro TFT is a **Zero-Slop OEM Motorcycle Instrument Cluster** built for `0.4 s` helmet-visor glanceability under direct Argentine sunlight and OLED night riding:

- **Radical Subtraction (Tesla / Ferrari):** UI chrome yields maximum uninterrupted vertical space to the live OpenStreetMap road corridor ahead of the bike. Active navigation avoids full-bleed colored walls in favor of a neutral opaque instrument card anchored by a **4–5 px semantic left edge bar** and a dedicated maneuver tile.
- **Single Chromatic Signal (Ferrari / Linear / Spotify / DJI):** One accent color marks primary orientation/focus (`#btnRecenter`, focused borders, speed fill); media controls stay monochrome; calm wind/ambient telemetry stays neutral; red is reserved strictly for **genuine hazards, excess speed, danger zones, and Hold-to-SOS confirmation**.
- **Precision Hardware Geometry (BMW M / NVIDIA / IBM Carbon):** Tight `0–6 px` automotive radii (circles reserved exclusively for road-sign speed limits, wind compass, and Beeline II dial), `4 px` spacing grid (`--space-1`..`--space-6`), flat opaque tonal elevation with subtle zero-blur top specular hairlines (`inset 0 1px 0`), and crisp orthogonal hairlines.
- **Target Hardware Constraints:** Moto G05 (`802×360` CSS landscape, IPS LCD, Mali-G52 GPU, ~32 px left camera cutout `env(safe-area-inset-left)`). Zero `backdrop-filter`, zero glows/auras, zero emojis in UI (monochrome inline SVG only).

---

## 2. Color Palette & Semantic Roles

### 4-Step Flat Tonal Ladder (Opaque, High-Contrast)
| Role | Token | Night (OLED) | Day (Sunlight IPS) | Red-Night (Aviation) |
| :--- | :--- | :--- | :--- | :--- |
| Void / Canvas | `--bg` | `#000000` | `#FFFFFF` | `#000000` |
| Panel Floor | `--panel-bg` | `#080A0E` | `#FFFFFF` | `#0D0303` |
| Surface 1 (Card/Overlay) | `--surface-1` | `#0D1016` | `#FFFFFF` | `#120404` |
| Surface 2 (Control/Row) | `--surface-2` | `#151A22` | `#F1F5F9` | `#1C0707` |
| Surface 3 (Track/Active) | `--surface-3` | `#202733` | `#E2E8F0` | `#2A0B0B` |
| Hairline Divider | `--divider` | `#232A35` (`1px`) | `#0F172A` (`1.5px`) | `rgba(255,69,58,0.26)` (`1px`) |
| Strong Border | `--hairline-strong` | `#384354` | `#0F172A` | `rgba(255,69,58,0.44)` |
| Primary Ink | `--text` | `#FFFFFF` | `#000000` | `#FFD1CC` |
| Secondary Ink | `--text-secondary` | `#CBD5E1` | `#0F172A` | `#FCA5A5` |
| Muted Label | `--muted` | `#94A3B8` | `#334155` | `#D4726A` |

### Semantic Signal Tokens (WCAG AA/AAA Verified — 57/57 `>= 4.5:1`)
| Signal | Token | Night | Day | Red-Night | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Primary Accent | `--accent` | `#00E5FF` (default) | `#0033FF` | `#FF453A` | `#btnRecenter`, DJI Selected Ring, active tab indicator, speed LEDs |
| Nav Go / Safe | `--nav-signal` | `#15803D` (`#FFFFFF` ink) | `#047857` (`#FFFFFF` ink) | `#991B1B` (`#FFE4E6` ink) | Left maneuver block, 4px nav edge bar, `#btnStartNav`, `.pdb-primary` |
| Nav Turn Soon / Warn | `--nav-signal-warn` | `#F59E0B` (`#000000` ink) | `#D97706` (`#000000` ink) | `#DC2626` (`#FFFFFF` ink) | Turn `<= 120 m`, warn strips, gusts `>= 32 km/h` |
| Nav Danger / Excess | `--nav-signal-danger` | `#DC2626` (`#FFFFFF` ink) | `#B91C1C` (`#FFFFFF` ink) | `#B91C1C` (`#FFFFFF` ink) | Speeding, robbery/danger alert, excess radar, `.dz-chip.active`, Hold-to-SOS fill |
| Warn Text / Border | `--warn` | `#F59E0B` | `#9A3412` | `#FB923C` | Caution badges and strips (`>= 6.38:1` on tint) |
| Danger Text / Border | `--danger` | `#F87171` | `#B91C1C` | `#FF6B78` | Alert text/icons (`>= 5.25:1` across all surfaces) |
| OK | `--ok` | `#22C55E` | `#047857` | `#F87171` | GPS lock dot, tailwind calm dot, safe detour pill |

### 5 Authentic Geometric OEM TFT Skins (`body[data-skin]`)
| Skin | Radii (`sm/md/lg`) | Accent (Night / Day) | Surface / Geometric Signature |
| :--- | :--- | :--- | :--- |
| `voge` (base) | `4px / 6px / 8px` | `#00E5FF` / `#0033FF` | Industrial precision neutral ladder for Voge 300DS |
| `bmw` (**BMW M**) | `0px / 0px / 2px` | `#2094FF` / `#0066B1` | Machined `--micro-track: 0.14em` + **3px M tricolor top stripe strictly on `.card-speed-hero::before`** (never on `.cluster-zone` grid or button fills) |
| `ktm` (**KTM**) | `2px / 2px / 4px` | `#FF6600` / `#D94E00` | Pure `#000000` Night void, angular corners, surgical orange velocity/LEDs |
| `retro` | `5px / 8px / 10px` | `#F5B942` / `#9A5B00` | Warm charcoal Night (`#0C0A07`) / warm paper Day (`#FAF7F0`) |
| `corsa` (**Track**) | `2px / 2px / 4px` | `#DA291C` / `#B91C1C` | Pure `#000000` Night void, monochrome white/black LEDs switching `#FFC000` amber → `#DA291C` redline, `--micro-track: 0.13em` |

### Corner Radius Tokens
`--radius-xs: 2px` (badges, road refs, wind pills, exit signposts) · `--radius-sm: 4px` (chips, nav maneuver box, mini buttons, inputs) · `--radius-md: 6px` (nav banner, Wind HUD, media pill, FABs, route footer) · `--radius-lg: 8px` (modals, crash card) · `--radius-pill: 999px` (speed limit sign, switches, progress track).

---

## 3. Typography Rules (`Barlow Condensed` + `Inter`)

Every numeric readout enforces **tabular slashed zeros** (`font-variant-numeric: tabular-nums slashed-zero; font-feature-settings: "tnum" 1, "zero" 1;`) so `0` never reads as `8` or `O` under handlebar vibration.

| Role | Family | Idle (`802×360`) | Riding (`> 15 km/h`) | Weight | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hero Speed (`#speedValue`) | Barlow Condensed | `4.85rem` (`78px`) | `5.9rem` (`94px`) | `800` | `-0.035em` |
| Nav Turn Distance (`.nav-step-dist`) | Barlow Condensed | `2.02rem` (`32px`) | `2.25rem` (`36px`) | `800` | `-0.03em` |
| Lean / Altitude Readouts | Barlow Condensed | `2.02rem` (`32px`) | `2.25rem` (`36px`) | `800` | `-0.025em` |
| Road-Sign Limit (`.sf-val`) | Barlow Condensed | `1.52rem` (`24px`) | `1.52rem` (`24px`) | `800` | `0` |
| Trip Values (`.trip-val`) | Barlow Condensed | `1.44rem` (`23px`) | `1.85rem` (`30px`) | `800` | `0` |
| Nav Instruction (`.nav-instruction`) | Inter | `0.92rem` (`15px`) | `1.08rem` (`17px`) | `700` | `0` |
| Units & Sub-captions (`small`, `.trip-sub`, `.alt-sub`, `.mwh-sub`, `.ios-toggle-copy small`) | Inter | `0.66–0.78rem` | — | `500` | `0` (`0.16em` on `.speed-unit`) |
| Machined Eyebrows (`.micro-lbl`, `.fuel-lbl`, `.settings-group-title`, `.float-label`, `.next-lbl`) | Inter | `0.62–0.68rem` | `0.68rem` | `700–800` uppercase | `var(--micro-track)` (`0.11em–0.14em`) |

---

## 4. Component Stylings & State Matrix

| Component | Default | Active / Selected | Pressed (`:active`) | Alert / Danger |
| :--- | :--- | :--- | :--- | :--- |
| **Active Nav Banner** (`#dynamicIsland.island-nav-active`) | `--surface-1`, 4px `--nav-signal` left bar (5px Day), solid maneuver tile | `turn-soon`: `--nav-signal-warn` bar & maneuver tile | — | `island-alert-danger`: `--nav-signal-danger` bar & tile |
| **Map Tool Popover Tiles** (`#mapToolsPopover .map-fab`) | `--surface-2`, 1px `--hairline`, `--muted` icon | **DJI Selected Ring:** `--surface-1`, 2px `--accent` border, `--accent` icon + 5px corner dot (`#btnDangerZones`: `--danger`) | `scale(0.96)`, `--accent` border | — |
| **Recenter FAB** (`#btnRecenter`) | `--surface-1`, `--chrome-border` | Solid `--accent` / `--accent-ink` (single solid map FAB) | `scale(0.96)`, `--accent` border | — |
| **Route Profile / Alt Chips** (`.route-prof-chip`, `.route-alt-chip`) | `--surface-2`, 1px `--hairline` | Selected Ring: `--accent-soft` (`#EFF6FF` Day), 2px `--accent` border | `scale(0.96)`, `--accent` border | — |
| **Route Preview CTA** (`#btnStartNav`) | Solid `--nav-signal`, `#FFFFFF` ink (single bold CTA in footer) | — | `scale(0.97)`, `opacity: 0.92` | — |
| **Media Play Button** (`.media-btn.media-play`) | **Monochrome Playing:** `#FFFFFF/#000000` Night, `#0F172A/#FFFFFF` Day, `#FFD1CC/#1A0202` Red-Night | **Paused (`.is-paused`):** `--surface-2`, 1px `--hairline-strong`, `--text` | `scale(0.95)`, `--accent` border | — |
| **Wind HUD Badge** (`.wind-badge`) | Calm (`<20` lat, `<25` head, `<32` gust): neutral `--surface-2` + gray dot (green dot for calm tailwind) | — | — | Warn (`>=20` lat / `>=25` head / `>=32` gust): `--warn-bg`/`--warn`. Danger (`>=32` lat / `>=42` gust / `>=38` crossGust): solid `#DC2626`/`#FFFFFF` |
| **Thermal Sensation** (`#windChillVal`) | Neutral `--text-secondary` (`600`) | `chill-cold` (`<= 8°C`): `--accent` | — | `chill-hot` (`>= 36°C`): `--danger` |
| **Hold-to-SOS** (`#btnSos`) | Transparent dock cell, `inset 0 2px 0 var(--danger)`, `--danger` text/icon | Short tap shows toast `"Mantené 1s para SOS"` | `.holding`: `#DC2626` fill sweeps 0→100% over 1s, `#FFFFFF` ink | Triggers native share / clipboard at 1s |
| **Docked Utility Cells** (`.action-dock .q-btn`) | Flat full-height cell, hairline right separator | — | `--surface-3` + `inset 0 2px 0 var(--accent)` (zero shrink) | — |
| **2-Column Settings Shell** (`.modal-card-settings`) | Left `152px` rail (`/01 Mapa y Ruta`, `/02 Audio y Voz`, `/03 Moto y TFT`, `/04 Seguridad`), flat borderless right pane | `--surface-1` bg, 3px `--accent` left bar, `--accent` index numeral | `scale(0.98)` | Disabled row coupling: `.toggle-disabled` (`opacity: 0.48`) |

---

## 5. Layout Principles & Viewport Budget (`802×360`)

- **Supporting-Pane Split (Material 3 `60/40`):**
  - `balanced`: `1.48fr 1fr` (`~474px` map / `~320px` seamless right TFT panel), `.cluster-zone` rows `1.82fr 0.88fr auto 42px`.
  - `sport`: `1.25fr 1fr`, exact rows `1fr 64px 58px 54px 36px` (`padding: 0` on `.card-trips-bar`).
  - `mapfull`: `1fr 122px`, rows `1fr 44px` (hides `.fuel-lbl span`, `.load-profile-chip`, `.src-tag`).
- **Cutout-Safe Containment:** `#dynamicIsland`, `#currentRoadPill`, `#mapSearchOverlay`, `#sideFeedbackPill`, `#fuelRouteBanner`, `#restStopBanner`, `#rainRadarBar`, and `#routeFooter` respect `env(safe-area-inset-left)` and never escape `.map-zone`.
- **Vertical Map Sightline Budget:** Active nav banner stays compact (`<= 125px` idle, `<= 92px` in `body.riding-mode` with far chained turns `> 350 m` hidden and minor ambient notices collapsed into inline `#navInlineWxBadge`).
- **Route Preview Isolation (`body.route-preview-open`):** Hides `#navNextStepStrip`, `#navRadarStrip`, `#navWaypointBar`, and `#routeProgressBar` while `#routeFooter` is visible (`+20.6 px` clearance); `.route-meta-alerts` wraps cleanly.
- **MapLibre & Beeline II:** Zero CSS filter on map canvas. Day uses 3-layer route sandwich (`#000000` `19px` / `#FFFFFF` `15px` / `#0033FF` `9.5px`). Beeline Moto II is theme-aware (`Day`, `Night OLED`, `Red-Night`) with `196–204px` circular dial.

---

## 6. Depth & Elevation

| Level | Treatment | Usage |
| :--- | :--- | :--- |
| **0 — Floor** | Flat solid `--bg` / `--panel-bg`, no shadow | Root canvas, right TFT cluster base |
| **1 — Hairline Split** | `1px` (`1.5px` Day) `--divider` orthogonal rule | Hero speed, lean/altitude, trips, settings pane rows, action dock |
| **2 — Tonal Surface Lift** | `--surface-2` / `--surface-3` + `1px --hairline` | Popover inactive tiles, chips, nav sub-strips, settings tab rail |
| **3 — Floating Overlay** | `--surface-1` + `--chrome-border` + `0 2px 6px` shadow | `#dynamicIsland`, `#mapWeatherHud`, `#mediaControlPill`, `.zoom-stack`, `#routeFooter`, `#rainRadarBar` |
| **4 — Modal Sheet** | `rgba(0,0,0,0.74)` scrim + `0 12px 32px` shadow | `#settingsModal`, `#tripSummaryModal`, `#refuelModal`, `#dangerZoneModal`, `#crashModal` |

---

## 7. Do's and Don'ts

### Do
- Keep one primary chromatic accent per screen; use DJI Selected Rings (`2px` border + dot) inside `#mapToolsPopover` and chip bars.
- Gate every color alarm (wind, thermal, radar, danger zone) on genuine thresholds — calm telemetry stays neutral.
- Require `1s` hold-to-trigger on destructive or emergency controls (`#btnSos`, Trip A/B reset) and `2s` on Rain Lock unlock.
- Use `tabular-nums slashed-zero` (`"tnum" 1, "zero" 1`) on every numeric readout.
- Render BMW M tricolor strictly as a `3px` top line on `.card-speed-hero::before`.
- Preserve `body.glove-mode` ID specificity (`#mapToolsPopover .map-fab`) and per-layout `.cluster-zone` rules.

### Don't
- **Never** add `backdrop-filter` / blur effects, screen-edge auras (`#peripheralAura`), rainbow conic borders, neon glows, or carbon stripes.
- **Never** add emojis to UI strings (`index.html` / `app.js`) — monochrome inline SVG only.
- **Never** use `!important` outside `.hidden` and `body.reduced-motion`.
- **Never** paint full-screen green/orange nav walls or permanent solid-red SOS blocks.
- **Never** use light `300` display weights, dim silver hero headlines, ghost transparent buttons over maps, or card-inside-card boxes in `#settingsPane`.
- **Never** reintroduce obsolete shift bars, dead SVG arcs, promo banners, `Glass Tint` sliders, or third-party map author usernames.

---

## 8. Responsive Behavior & Ergonomics

- **Landscape (`802×360`, Moto G05):** Primary target — `balanced` / `sport` / `mapfull`, 2-column `#settingsModal` (`680×338px`, `152px` rail + scrollable flat pane).
- **Riding Mode (`body.riding-mode`, `> 15 km/h`):** Hides `.action-dock`, secondary trips, map tools popover, search, and collapses far next-step (`> 350 m`) + minor ambient strips into `#navInlineWxBadge` while enlarging speed (`5.9rem`) and turn distance (`2.25rem`).
- **Winter Glove Mode (`body.glove-mode`):** Direct-child `48×46px` FABs, `44×44px` media/nav-mini/modal-close, `42×42px` 2×4 `#mapToolsPopover` (`#mapToolsPopover .map-fab` specificity, `right: 62px; bottom: 86px`), `right: 62px` overlays, `50px` settings rail buttons (`>= 48px`, zero scroll), enlarged nav/skip/rain/modal/Beeline buttons, and layout-scoped `.cluster-zone` grids.
- **Portrait / Narrow Fallback (`orientation: portrait` or `<= 680px`):** Stacked map/cluster split, `#settingsModal` stacks horizontal tab rail above content (`3-col` skin grid).

---

## 9. Agent Prompt Guide, Technical Features & Visual QA Gate

### Core Systems Preserved (v30–v41)
- **Cordillera Edition — San Luis · Mendoza · San Rafael · Chile CH-60 → Concón (v41):**
  - **Extended Offline Packs:** `pois-ar.js` (`4,322` fuel, `1,550` hospitals, `1,250` repair, incl. Chilean `Copec`/`Aramco`/`Petrobras`) and `radars-ar.js` cover Cuyo & Chile CH-60 (`-36.2..-31.85 S`, `-71.8..-61.6 W`). New `mountain-passes-cuyo.js` bundles **38** real-world AR/CL landmarks (RN7, Villavicencio, Valle de Uco, San Rafael/Atuel, Paso Pehuenche, Túnel Internacional, Cuesta Caracoles, Concón).
  - **High-Mountain Telemetry & Safety:** Offline `-6.5 °C / 1000 m` temperature lapse-rate (`~°C` + `ESCARCHA ALTURA`), Viento Zonda alert (Cuyo W/NW + dry/baro drop), early mountain sunset (`-45 min` at `>= 1400 m` / dest `>= 1500 m`), hairpin (`>= 115°`) / Caracoles (`3+` curves in `1.2 km`) + suggested speed (`>= 22 km/h`), sustained downhill engine-brake alert (`BAJADA -X% · FRENO MOTOR`), climb-adjusted autonomy & "ÚLTIMA NAFTA" gap warnings (`>= 80 km`), `#liveElevStrip` bike-marker SVG profile, manual/landmark QNH calibration (`#baroCalibBox`), offline GPX 1.1 track recorder/export + `ALT. MÁX`/`DESNIVEL` in `#tripSummaryModal`, `#noRoamingToggle` (`SIN DATOS` chip), and instant manual binational AR/CL Offline Mountain SOS Card (`#crashModal.manual-sos`, `COPIAR COORDS`, `#btnSos` long-press).
- **Spatial Corridor, Overture POIs, Offline Glyphs, 3D Buildings, Circle Draw & Native MapLibre Viz (v40):**
  - **Zero-dep spatial math:** `simplifyPolylineMeters()` (Douglas-Peucker inside `simplifyRingForValhalla()` & long `ROUTE_CACHE` saves), `computeForwardCorridorScore()` (ahead-of-you POI ranking with `Adelante`/`Atrás` labels when riding `>= 12 km/h`), `populateOfflineNextFuelOnRoute()` (instant offline fuel tick on `#routeProgressBar`), and `closestPointOnRingMeters()` heading-away suppression (`> 160 m` & `> 105°` off edge bearing) in `evaluateDangerZoneProximity()`.
  - **Overture Maps + OSM Offline POIs (`pois-ar.js`):** Built via `scripts/build_ar_pois.py --merge-overture` (DuckDB S3 Parquet pushdown on Overture `2026-12-16.0` + OSM Overpass across AR & Cuyo/Chile corridors, `typeCode: 0/1/2`).
  - **100% Offline PMTiles Glyphs & Optional 3D Buildings:** Local `fonts/NotoSansBold/` (`0-255.pbf`, `8192-8447.pbf`) via `getOfflineGlyphsUrl()` bundled in APK `'fonts/**'`. Optional `fill-extrusion` 3D buildings (`#buildings3dToggle`, default off) activate only at `z >= 15` in `nav3d`.
  - **Circle-by-Radius Draw Mode:** Compact 2-row `#polyDrawBar` (`.pdb-top`/`.pdb-bottom`) adds `#btnPolyMode` (`Círculo`/`Polígono`) and `#polyRadiusRow` (`250m`/`500m`/`1km`/`2km`, `--nav-signal-danger` active chip, `40px` Glove Mode height) for 1-tap danger circles.
  - **Route Risk/Slope `line-gradient` & Clustered Map POIs:** `route-source` uses `lineMetrics: true` to paint active danger/medium zones & steep slopes (`>= 6%`) on `route-line` (solid in Red-Night). Native Supercluster `pois-map-source` (`#btnMapPois`, `#mapPoisToggle`, default off) clusters offline POIs on GPU with click-to-expand and click-to-route/waypoint.
- **BLE Barometer Bridge & Subtle `hPa` Readout (v39):** Companion app `android/baro-bridge` (`MotoCockpit Baro`, S24 FE) broadcasts `TYPE_PRESSURE` via connectionless BLE (`0000F0C7-0000-1000-8000-00805F9B34FB`, 8-byte `'M','C'` + uint32 LE centi-hPa + seq + battery). `MainActivity.java` scans via hardware UUID filter (`SCAN_MODE_LOW_POWER`, `BLUETOOTH_SCAN` `neverForLocation`) with automatic local `TYPE_PRESSURE` fallback. Subtle `.baro-tag` (`#baroPressureVal`, muted `1013 hPa`) sits in `.card-alt` header when flat (hidden when `#gradeBadge` shows slope) and `#altTrendSub` shows `Baro · 1013.2 hPa` / `Presión bajando · 1013.2 hPa` (turns `--warn` on `>= 1.8 hPa` drop in `>= 12 min` without climbing). QNH seeds from Open-Meteo `pressure_msl` and blends slowly from accurate GPS fixes (`<= 25 m`). Controlled via `#bleBaroToggle` in `/03 Moto y TFT`.
- **Modern Web CSS, A11y & Lifecycle (v38):** Official YAML front matter synced with `styles.css` (57/57 WCAG AA/AAA pairs `>= 4.5:1`), zero-blur top specular hairlines (`--chrome-shadow`, `--modal-shadow`), `@media (prefers-contrast: more)`, `@media (prefers-reduced-motion: reduce)`, `100dvw`/`100dvh`, `touch-action: none` on `.map-container`/`.bl2-canvas`, `container-type: inline-size` (`mapzone`/`cluster`) + fluid `dvh`/`cqi` `.speed-num` clamp, `@starting-style` entrance transitions, `content-visibility: auto`, `runWithViewTransition()` (theme/layout/Beeline II), `syncModalInertState()` (`inert` on `#cockpitMain`), zero-idle-RAF `syncWindAnimLoop()`, flattened `.dz-settings-box`, `role="radio"`/`aria-checked`/`aria-label` on accent swatches, and Glove Mode `48×46px` FABs / `44×44px` media & modal-close / `42×42px` popover / `42px` `#polyDrawBar` buttons (`right: 62px`).
- **Zero API Keys & MapLibre 5 Engine (v37):** MapLibre GL JS `5.24.2` + `protomaps/PMTiles` (`pmtiles.min.js` `4.5.0`, local `.pmtiles` file picker + HTTP Range URL, theme-aware OpenMapTiles/Protomaps/raster styling) + Valhalla (`POST /route` heading-aware for all profiles, `alternates: 1`, `heading_tolerance: 55`, OSRM `bearings=` fallback) + Open-Meteo + Overpass (`maps.mail.ru` first) + RainViewer (`maxzoom: 7`, `tileSize: 256`, Universal Blue scheme `2`).
- **Offline Argentina Packs (v37):** `danger-zones-amba.js` (263 neutral features, 2-pass Valhalla `exclude_polygons <= 9,000 m`, `#strictNightDangerToggle`, KML/GeoJSON importer), `radars-ar.js` (OSM items with native MapLibre **Supercluster** clustering at `z <= 12`, `clusterRadius: 42`, click-to-expand via v5 Promise `getClusterExpansionZoom`, route-corridor projection `<= 35 m`/`55 m`, tight free-ride heading cone), and `pois-ar.js` (offline-first in `searchNearbyPOI`, `fetchNextOnRouteFuelStation`, `findFuelStopOnRoute`).
- **Interactive Danger-Zone Polygons (v37):** `#polyDrawBar` (`body.poly-draw-active`, hides Weather/Media overlays, Glove Mode enlarged buttons), live `poly-draw-source` fill/line/vertices overlay (3–24 vertices, Undo/Cancel/Finish), full custom `z.ring` support across GeoJSON rendering, route intersection, proximity alerts, Valhalla `exclude_polygons`, `#dangerZoneModal` (`#dzPolySummary`), and `/04 Seguridad` management list.
- **Navigation & Riding Aids:** `#routeProgressBar` ticks (waypoints, danger/robbery/medium, radars, tolls, fuel), `#navExitSign` (1.5 km/600 m voice + `16.4` exit / `17.6` roundabout auto-zoom), directional crosswind gust alert (`RÁFAGA DER/IZQ XX km/h`), next on-route fuel station (`<= 450 m`, exact `km` + arrival `%`), `#navWaypointBar` 1-tap Skip, `#currentRoadPill`, 4-col `#routeWeatherTimeline`, 1-tap quick POIs, native Android GNSS/NMEA altitude, and incoming `geo:` / Google Maps / `ACTION_SEND` intents (`#fallbackSearchInput`).
- **Complete Free-Ride Voice Silence:** Centralized `canSpeakCategory()` gates all `speakSpanish()` call sites (`'nav'|'freeride'|'danger'|'sos'|'test'`). `#freeRideVoiceToggle` (default `false`) couples live to `#dangerVoiceFreeRideToggle` (`#dangerVoiceFreeRideRow.toggle-disabled`).

### Mandatory Automated & Visual QA Gate (`802×360`)
1. Run `node --check pmtiles.min.js && node --check radars-ar.js && node --check danger-zones-amba.js && node --check pois-ar.js && node --check mountain-passes-cuyo.js && node --check app.js`.
2. Run `python3 scripts/audit_design_tokens.py` (must report `TOTAL FAILURES: 0`: YAML sync, 57 WCAG AA pairs, Zero-Slop CSS, HTML a11y).
3. Serve locally and inspect screenshots strictly at **`802×360`** across:
   - Day & Night Balanced (specular top hairline on Night overlays, Day high-contrast tokens).
   - Layout cycling (`Balanced` → `Sport` → `MapFull` → `Balanced`) and Beeline II mode toggle (View Transitions + `@container` resize).
   - 2-column `#settingsModal` (`inert` on `#cockpitMain`, flat `/04 Seguridad`, `/03 Moto y TFT` accent radio `aria-label`/`aria-checked`).
   - Glove Mode (`48×46` FABs, `44×44` media/close, `42×42` popover, `#polyDrawBar` in Balanced + Sport).
   - Cordillera v41 modals (`#crashModal.manual-sos`, `#tripSummaryModal` 8 tiles + GPX export, `?qaNoRoaming=1` `SIN DATOS` badge).
4. Run `python3 scripts/audit_design_tokens.py --screenshots <day_shot> <night_shot>` to verify rendered HUD pixel contrast, and confirm `0` uncaught JS exceptions and zero clipping/overlap before merging or building APK.
