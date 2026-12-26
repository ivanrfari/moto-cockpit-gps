# MotoCockpit Pro TFT — Official Design System (`DESIGN.md`)

> Single source of truth for layout, spacing, color elevation, typography, riding ergonomics, and visual QA on **MotoCockpit Pro TFT** (Motorola Moto G05 · `802×360` CSS landscape · Voge 300DS).

---

## 1. Selected Official Design Foundation

Derived from `@Jackmudr`'s official design-spec methodology without mixing conflicting decorative systems:

- **Apple Human Interface Guidelines (Layout, Safe Areas & CarPlay Glanceability)**
  - Strict **0.4-second helmet-visor glanceability** while riding.
  - Explicit **visual hierarchy** (order by importance top-to-bottom, leading-to-trailing).
  - **Progressive disclosure**: hide secondary map controls and parked-only actions until stopped or explicitly requested.
  - Respect hardware safe areas (`env(safe-area-inset-*)`).
- **Google Material Design 3 (Supporting-Pane Landscape & Tonal Elevation)**
  - Canonical **Supporting-Pane 60/40 landscape split** (`1.48fr 1fr`, `~474px` unobstructed map / `~320px` TFT cluster on `802×360`).
  - **Tonal surface elevation** (`--bg` → `--surface-1` → `--surface-2` → `--surface-3`) with crisp neutral hairlines instead of heavy drop shadows or glowing borders.
  - Outdoor high-contrast Day/Night tokens engineered for IPS LCD under direct sunlight.
  - Glove-friendly `>= 40px` (`44–48px` in Winter Glove Mode) touch targets.
- **IBM Carbon Spacing Scale (4px / 8px Rhythm)**
  - Zero arbitrary margins/padding. Every gap, padding, and control alignment snaps to the spacing scale below.

---

## 2. Canonical Design Tokens

### Spacing Scale (IBM Carbon / 4px base)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--space-1` | `4px` | Micro gaps, tight icon-label pairs, action dock inner padding |
| `--space-2` | `8px` | Grid gutters, card gaps, FAB spacing, outer cluster padding |
| `--space-3` | `12px` | Standard card horizontal padding, popover/banner padding |
| `--space-4` | `16px` | Modals, generous safe margins |
| `--space-6` | `24px` | Major section separation |

### Corner Radii
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--radius-sm` | `8px` | Chips, nested strips, LED blocks, inner tags |
| `--radius-md` | `12px` | Context tiles, action dock, compact HUDs |
| `--radius-lg` | `16px` | Primary TFT cards, navigation banner, route footer, popovers |
| `--radius-pill` | `999px` | Idle status pill, speed-limit sign, zoom stack, toggles |

### Tonal Surface System (Zero Neon/Stripe Noise)
| Token | Night (OLED) | Day (Sunlight IPS) | Red-Night (Aviation) |
| :--- | :--- | :--- | :--- |
| `--bg` | `#000000` | `#DCE3EC` | `#000000` |
| `--surface-1` | `#0E1218` | `#FFFFFF` | `#100404` |
| `--surface-2` | `#171D26` | `#F1F5F9` | `#1C0707` |
| `--surface-3` | `#212936` | `#E2E8F0` | `#290B0B` |
| `--hairline` | `rgba(255,255,255,0.10)` | `rgba(9,13,22,0.16)` | `rgba(255,69,58,0.22)` |
| `--hairline-strong` | `rgba(255,255,255,0.20)` | `rgba(9,13,22,0.28)` | `rgba(255,69,58,0.38)` |
| `--text` | `#FFFFFF` | `#090D16` | `#FFD1CC` |
| `--muted` | `#94A3B8` | `#475569` | `#D4726A` |

**Forbidden Patterns:**
- No diagonal carbon-fiber stripe backgrounds on cards.
- No rainbow conic/glowing borders on idle elements.
- No multi-border clutter inside toolbars or action docks.
- No text crammed inside small SVG arcs where digits shrink below `56px`.

---

## 3. Typography Hierarchy (`Chakra Petch` tabular + `Inter`)

All numeric telemetry enforces `font-variant-numeric: tabular-nums`.

| Role | Font | Idle Size | Riding Size (`>15 km/h`) | Weight |
| :--- | :--- | :--- | :--- | :--- |
| Hero Speed (`#speedValue`) | Chakra Petch | `4.5rem` (`72px`) | `5.5rem` (`88px`) | `700` |
| Nav Turn Distance (`.nav-step-dist`) | Chakra Petch | `1.65rem` (`26px`) | `1.85rem` (`30px`) | `700` |
| Road-Sign Limit (`.sf-val`) | Chakra Petch | `1.12rem` (`18px`) | `1.12rem` (`18px`) | `700` |
| Secondary Telemetry (Lean / Alt) | Chakra Petch | `1.45rem` (`23px`) | `1.7rem` (`27px`) | `700` |
| Nav Instruction (`.nav-instruction`) | Inter | `0.95rem` (`15px`) | `1rem` (`16px`) | `700` |
| Micro Labels (`.micro-lbl`) | Inter | `0.69rem` (`11px`) | `0.69rem` (`11px`) | `600` uppercase |

---

## 4. Glanceability & Progressive Disclosure Rules

1. **Max 3 Primary Anchors While Riding (`body.riding-mode`):**
   - Giant Speed (`88px`) + circular physical-style **Road-Sign Speed Limit** (`52×52px`) + 24-LED horizontal bar.
   - Solid automotive-fill **Navigation Turn Banner** (`#14532D` Night / `#15803D` Day, bold `#B45309` Amber `< 150m`) over an unobstructed map.
   - Autonomy (`Fuel`) + `Lean / Altitude` + single-line `TRIP A`.
2. **Riding Mode (`> 15 km/h`) Auto-Simplification:**
   - Hides `.action-dock`, `.trip-secondary` (`Trip B` and `ODO`), `.speed-mini-stats` secondary counters (`MÁX`/`PROM`), `#btnMapTools`, and `#mapToolsPopover`.
   - Expands hero speed to `88px` and turn distance to `30px`.
   - Specificity MUST beat base `.voge-sport-cluster` rules (`body.riding-mode .voge-sport-cluster .speed-num`).
3. **Map Chrome Discipline:**
   - Right edge shows only **3 primary FAB controls**: Zoom stack (`+ / −`), Recenter, and Map Tools (`#btnMapTools`).
   - Secondary map tools (`R↑`, `Wind`, `Radars`, `Dim`, `Sat`) live inside `#mapToolsPopover`.
   - **Zero Stacked Bottom Cards:** When `#routeFooter` is open, `#mapWeatherHud` cleanly hides (`.shifted-up`).
   - **Zero Top Banner Collision:** Feedback toast (`#sideFeedbackPill`) slides up centered at the **bottom** of the map pane, never over `#dynamicIsland`.
4. **High-Contrast Map Route:**
   - Night: `#38BDF8` route line (`7.5px`) over `#000000` casing (`13px`), crisp `#070B12` background and `#CBD5E1`/`#94A3B8` primary roads.
   - Day: `#0055FF` route line (`7.5px`) over `#FFFFFF` casing (`13.5px`).
   - Red-Night: `#FF3B30` route line over `#1A0000` casing.

---

## 5. Responsive Breakpoints

- **Primary target:** Motorola Moto G05 landscape (`802×360`, `max-height: 430px and orientation: landscape`).
- **Standard landscape / tablet:** `grid-template-columns: 1.48fr 1fr`, `gap: var(--space-2)`.
- **Portrait fallback:** Single-column stack (`minmax(260px, 1.15fr) auto`).
- **Layouts preserved:** `balanced` (default OEM 60/40), `sport` (wider cluster + G-force/0-100 card), `mapfull` (max map + compact speed strip).
- **TFT Skins preserved:** `voge` (default), `bmw`, `ktm`, `retro` — all styling `--accent`, `.voge-model-badge`, and horizontal 24-LED `#sportSpeedBar`.

---

## 6. Mandatory Visual QA Gate (`802×360`)

Before shipping ANY frontend change to MotoCockpit Pro TFT:
1. Render in browser strictly at **`802×360`**.
2. Verify **0 uncaught JS errors** and **all existing DOM IDs preserved**.
3. Visually inspect screenshots for alignment, whitespace, contrast, and zero overlap across:
   - **Night Idle + Map Tools Popover + Route Preview** (`#routeFooter` visible, `#mapWeatherHud` hidden, `#speedValue >= 64px`).
   - **Day Sunlight Mode + Active Navigation** (solid green banner, crisp `#090D16` text on `#FFFFFF` cards, toast never overlaps nav banner).
   - **Night Active Navigation + `riding-mode`** (`.action-dock` & `.trip-secondary` hidden, `#speedValue >= 80px`, zero clipping).
   - **Beeline Moto II** toggle sanity check.
