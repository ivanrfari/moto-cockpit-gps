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
- **v30.0 Additions:**
  - **Native Android GNSS (`#7`):** 1 Hz `LocationManager` + `GnssStatus` sat count (`GPS X SAT · ±Ym`) + NMEA `$GPGGA/$GNGGA` geoidal MSL altitude (`SNM geoidal`).
  - **Resilient Cache & Fallback (`#11`):** `localStorage` weather/search caching with `429` backoff and Photon → Nominatim → Open-Meteo Geocoding → local fallback chain.
  - **1-Tap Quick POIs (`#21`):** 4-column `.poi-quick-row` (`Nafta`, `Taller`, `Parador`, `Hospital`) sorted by forward detour along active route (relaxes `650 m` → `1500 m` for rural stretches).
  - **Enhanced Free-Ride (`#23`):** `#currentRoadPill` displays highway shield (`.crp-ref`), street/road name (`.crp-name`), and real circular OSM speed limit sign (`.crp-limit`) when riding without a route.
  - **Aerodynamic Wind Streamlines:** 22 curved quadratic Bézier tapered ribbons fading `0 → 0.55 → 1.0` alpha with sleek 4-point filled dart arrowheads and forward-half contrast halo.
  - **Danger Zones:** User-marked polygons (`Inseguridad`, `Calzada / Ripio`, `Cruce peligroso`, radius `250 m–2 km`, optional *Solo de noche*) plus subtle OSM `unpaved`/`rail` zones rendered below routes, with map/route/voice/Beeline alerts and Settings management list.
- **v31.0 / v33.0 Additions (Zonas peligrosas AMBA):**
  - **Bundled Offline Pack (`danger-zones-amba.js`, 68.5 KB):** 263 curated AMBA/CABA features (`danger`: 239 solid red, `robbery`: 21 dashed rose deduplicated, `medium`: 2 dashed orange, `incident`: 1 dark/red dot) rendered strictly below active routes with zoom-gated labels (`minzoom: 10` user/incidents, `minzoom: 12.2` named preset polygons).
  - **2-Pass Smart Route Avoidance:** Valhalla `POST /route` with `exclude_polygons` bounded to `<= 9,000 m` total perimeter (localized `500×500 m` box fallback for polygons `> 4,500 m`), scoring pass-1 alternatives and prepending safer detours with `.route-meta-pill.tone-ok` (`Desvío seguro`).
  - **Exact Polygon Engine & Importer:** Ray-casting `pointInRing`, equirectangular `distanceToRingMeters`, `~120 m` route sampling, per-category toggles (`#dzCategoryToggles`) in Settings Group 4, and in-app `.kml` / `.geojson` importer with 1-tap restore to the default AMBA pack (`Restaurar mapa base`).
- **v32.0 Polish (Safe-Area, Concise Alerts & Layout Fit):**
  - **Cutout-Safe Containment:** `#dynamicIsland`, `#currentRoadPill`, `#mapSearchOverlay`, `#sideFeedbackPill`, `#fuelRouteBanner`, `#restStopBanner`, and `#routeFooter` all respect `env(safe-area-inset-left)` and stay strictly inside `.map-zone`. Idle alerts auto-hide secondary `.cap-sun`/`.cap-bat`/`.cap-therm` chips (`body[data-layout="sport"]` also hides `.cap-sun` idle), and `body.riding-mode` shifts `#currentRoadPill` flush left.
  - **Concise Non-Redundant Alerts & Free-Ride Voice:** Idle `#islandAlertChip` displays uppercase category only (`RIESGO ROBO`, `ZONA PELIGROSA`, `RIESGO MEDIO`, `ROBO`), distinct custom names appear only in wide banners/speech, GPS pill drops `GPS` prefix when satellite count is known (`6 SAT · ±129m`), and `#dangerVoiceFreeRideToggle` (default `false`) gates danger-zone voice alerts outside active navigation.
  - **Telemetry & Layout Fixes:** `maxSpeedKmh` persists with `tripA` across restarts (resetting cleanly on Trip A/`MÁX` reset). Sport layout uses exact `1fr 64px 58px 54px 36px` rows (`padding: 0` on `.card-trips-bar`) and MapFull hides `.fuel-lbl span`/`.load-profile-chip`/`.src-tag` so `100% · 360 km` fits cleanly inside `122px`.
- **v34.0 Additions (Intents, Escudo Nocturno, Radares AR Offline & Radar de Lluvia):**
  - **Android Intents & Direct URL/Coord Parser (`#1`):** `MainActivity` handles `geo:`, Google Maps `https://`, and `ACTION_SEND` (`text/plain`), resolves shortened `maps.app.goo.gl`/`goo.gl/maps`/`g.co/maps` links in background, and delivers parsed destinations via at-most-once `consumePendingIntent()` -> `window.__consumeNativeIncomingDestination()`. `#fallbackSearchInput` also parses pasted coordinates, `geo:`, Google Maps, and OSM links directly.
  - **Escudo Nocturno Estricto (`#6`):** Solar-clock sunset helper (`isSolarNightNow(20)`) widens danger-zone anticipation (`450–500 m` polygons, `550 m` user circles, `350 m` incidents, `padDeg: 0.007`), enables `medium` approach alerts, and includes `medium` polygons (lowest priority `3`) in Valhalla `exclude_polygons` (`Escudo nocturno · evitó N zona(s)`). Toggleable via `#strictNightDangerToggle` (default `true`) in Settings Group 4.
  - **Offline AR Speed Cameras & Tolls (`#8`):** Bundled `radars-ar.js` (26.8 KB, **791 verified OSM items**: 685 speed cameras + 106 deduplicated toll plazas across AMBA, Norte, Sur/Costa, Oeste) generated by `scripts/build_ar_radars.py` (`highway=speed_camera` + `barrier=toll_booth`), merged seamlessly with live Overpass alerts (`maps.mail.ru` first), fast bbox pre-filter, and `minzoom` `10.5`/`11.5`.
  - **Live RainViewer Precipitation Radar (`#9`):** Toggleable via `#btnRainRadar` inside the crisp **2×4 `grid-template-columns: repeat(4, 36px)`** `#mapToolsPopover` (`bottom: 52px; right: 48px; width: max-content;`, clearing `#mediaControlPill`, `#mapWeatherHud`, and `#rainRadarBar`). MapLibre raster source strictly caps **`maxzoom: 7`** (`tileSize: 256`, Universal Blue scheme `2`), inserted below symbol labels/zones/routes, with cutout-safe `#rainRadarBar` (`bottom: +84px`, 6-frame 1h playback, auto-paused in `riding-mode`/Beeline).
- **v35.0 Additions (Navegación Ciudad/Ruta, Guantes XL y Voz Libre Desactivable):**
  - **Heading-Aware Valhalla Motorcycle Routing (`#2`):** `computeMotoRoute()` uses Valhalla `POST /route` for **all** profiles (including `fast`, with `alternates: 1` when no waypoints), passing `heading` + `heading_tolerance: 55` when moving (`>= 12 km/h`) with automatic retry without heading and OSRM `bearings=` fallback.
  - **Zero False-Alarm Speed-Aware Radars (`#4`, `#5`):** Route-corridor projection (`<= 35 m` radars, `<= 55 m` tolls) on active routes and narrow forward heading cone (`±28°` / `±45°`, lateral `<= 38 m`) in free-ride. Excess speed (`>= 3 km/h`) renders `RADAR 80 · -14 km/h` (`danger`) with deceleration prompt; within a known camera limit renders `RADAR 350m · 80` silently (no voice spam).
  - **Garmin/TomTom Route Progress Bar (`#6`):** `#routeProgressBar` inside `#dynamicIsland` displays fill, bike pip, and upcoming color-coded ticks (waypoints, danger/robbery/medium zones, on-route radars/tolls, next fuel stop).
  - **Highway Exit Signposts & Dual Auto-Zoom (`#7`):** Parses Valhalla `m.sign` (`exit_number`/`exit_branch`/`exit_toward`) and OSRM `destinations`/`exits` into `#navExitSign` (visible `<= 1.8 km`), triggers early voice warnings (`1.5 km` / `600 m` at `>= 50 km/h`), and zooms to `16.4` on highway exits/forks (`<= 450 m` / `260 m`) vs `17.6` on roundabouts (`<= 180 m`).
  - **Directional Crosswind Gust Alert (`#8`):** Detects lateral gusts (`>= 35 km/h` or sustained `>= 28 km/h` at `50°–130°` / `230°–310°`) as `RÁFAGA DER/IZQ XX km/h`, surfaces weather hazards inside `#navRadarStrip` with matching rain/wind/warn SVG icons, and warns by voice above `45 km/h`.
  - **Next On-Route Fuel Station (`#9`):** Batched Overpass query projects stations within `<= 450 m` of the route to display exact `km` and arrival tank `%` in `#fuelPlanBanner` + cyan tick on `#routeProgressBar` (1-tap `+ Parada`). Also fixed stale argless `checkLowFuelDetour()` call and `cumDistM`-based remaining distance.
  - **Waypoint ETA & 1-Tap Skip (`#10`):** `#navWaypointBar` shows `PARADA i/n · nombre · km · ETA` with `#btnSkipWaypoint`; `#routeWaypointsRow` renders removable stop chips in route preview.
  - **Complete Free-Ride Voice Silence Audit:** Centralized `canSpeakCategory()` gates ALL 18 `speakSpanish()` call sites (`'nav'`, `'freeride'`, `'danger'`, `'sos'`, `'test'`). New `#freeRideVoiceToggle` (default `false` = **silencio total sin ruta activa**) couples live with `#dangerVoiceFreeRideToggle` (`#dangerVoiceFreeRideRow.toggle-disabled`), and `VOICE_ENABLED` persists across reloads.
  - **Layout-Safe Winter Glove Mode (`body.glove-mode`):** Direct-child `46×44px` FABs, `42×42px` 2×4 `#mapToolsPopover` (`right: 54px; bottom: 56px;`), `right: 60px` right-adjacent overlays, enlarged nav/skip/rain/modal/Beeline buttons, and layout-scoped `.cluster-zone` grid rules for `balanced`, `sport`, and `mapfull` (plus `.riding-mode`).
  - **Route Preview Isolation (`body.route-preview-open`):** Hides `#navNextStepStrip`, `#navRadarStrip`, `#navWaypointBar`, and `#routeProgressBar` while `#routeFooter` is open so `#dynamicIsland` stays compact (`+20.6 px` clearance above `#routeFooter`), and wraps `.route-meta-alerts` pills cleanly without truncation.
- **Layouts & Skins preserved:** `balanced`, `sport`, `mapfull` and `voge`, `bmw`, `ktm`, `retro`.

---

## 5. Mandatory Visual QA Gate (`802×360`)

1. Run `node --check radars-ar.js && node --check danger-zones-amba.js && node --check app.js`.
2. Serve locally and inspect screenshots strictly at **`802×360`** across Day Balanced (including open 2×4 `#mapToolsPopover` + `#rainRadarBar`), Glove Mode (Balanced, Sport, MapFull), Route Preview (`body.route-preview-open`), Active 3D Navigation (`#routeProgressBar`), and Settings Groups 2 & 4 (`#freeRideVoiceToggle` coupling), confirming `0` uncaught JS exceptions and zero clipping/overlap.
