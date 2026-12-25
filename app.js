// MotoCockpit Pro TFT v18 — 100% OpenStreetMap (MapLibre GL JS) + OSM Speed Camera Radars
// - Zero API Keys: MapLibre GL JS vector maps (OpenFreeMap Dark/Liberty + Carto fallback + Esri Satellite Hybrid)
// - Search & POI Engine: Photon + Nominatim fallback + multi-mirror Overpass POI search (Nafta/Café/Taller)
// - Turn-by-Turn Navigation Engine: OSRM Spanish turn-by-turn routing with 2-line glanceable banners
// - OSM Speed Cameras (Radares): multi-mirror Overpass highway=speed_camera layer + local cache + Dynamic Island & voice alerts
// - Precision Heading & Wind Orientation: 3D tilt-compensated compass + Moto G05 GPS displacement heading

(() => {
  'use strict';

  const STORAGE_KEYS = {
    UNIT: 'moto_speed_unit',
    HEADING_MODE: 'moto_heading_mode',
    MAP_ORIENT: 'moto_map_orient',
    SPEED_LIMIT: 'moto_speed_limit',
    FUEL_RANGE: 'moto_fuel_range_km',
    AUTO_RIDE: 'moto_auto_ride',
    ODO: 'moto_odo_km',
    TRIP_A: 'moto_trip_a',
    TRIP_B: 'moto_trip_b',
    THEME: 'moto_theme',
    LEAN_ZERO: 'moto_lean_zero',
    GLASS_TINT: 'moto_glass_tint',
    ACCENT: 'moto_accent',
    REDUCED_MOTION: 'moto_reduced_motion',
    LAST_POS: 'moto_last_pos',
    RADARS_ENABLED: 'moto_radars_enabled',
    RADAR_CACHE: 'moto_radar_cache'
  };

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
    voiceOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2"/></svg>',
    nav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
    wind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>',
    fuel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M15 10h2a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2v0a2 2 0 0 0 2-2V9.8a2 2 0 0 0-.6-1.4L19 5"/><path d="M6 10h6"/></svg>',
    radar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    sos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
  };

  const OVERPASS_MIRRORS = [
    'https://overpass.private.coffee/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter'
  ];

  function detectSensorCaps() {
    if (window.AndroidCockpit && typeof window.AndroidCockpit.getSensorCaps === 'function') {
      try {
        return JSON.parse(window.AndroidCockpit.getSensorCaps());
      } catch (_) {}
    }
    return { native: false, hasCompass: null, hasGyro: null, hasAccel: null };
  }

  function loadLastPos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LAST_POS);
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.lat === 'number' && typeof p.lng === 'number') return p;
      }
    } catch (_) {}
    return null;
  }

  function loadCachedRadars() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RADAR_CACHE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.items)) return parsed.items;
      }
    } catch (_) {}
    return [];
  }

  const sensorCaps = detectSensorCaps();
  const savedLastPos = loadLastPos();

  const state = {
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) || 'kmh',
    headingMode: localStorage.getItem(STORAGE_KEYS.HEADING_MODE) || 'auto',
    mapOrientMode: localStorage.getItem(STORAGE_KEYS.MAP_ORIENT) || 'heading2d',
    speedLimit: Number(localStorage.getItem(STORAGE_KEYS.SPEED_LIMIT) || 110),
    fuelRangeKm: Number(localStorage.getItem(STORAGE_KEYS.FUEL_RANGE) || 260),
    autoRideMode: localStorage.getItem(STORAGE_KEYS.AUTO_RIDE) !== 'false',
    radarsEnabled: localStorage.getItem(STORAGE_KEYS.RADARS_ENABLED) !== 'false',
    odoKm: Number(localStorage.getItem(STORAGE_KEYS.ODO) || 0),
    tripA: loadTrip(STORAGE_KEYS.TRIP_A),
    tripB: loadTrip(STORAGE_KEYS.TRIP_B),
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'night',
    leanZero: Number(localStorage.getItem(STORAGE_KEYS.LEAN_ZERO) || 0),
    glassTint: Number(localStorage.getItem(STORAGE_KEYS.GLASS_TINT) || 78),
    accent: localStorage.getItem(STORAGE_KEYS.ACCENT) || 'cyan',
    reducedMotion: localStorage.getItem(STORAGE_KEYS.REDUCED_MOTION) === 'true',

    // Hardware sensor capabilities
    nativeSensors: Boolean(sensorCaps.native),
    hasCompassSensor: sensorCaps.hasCompass === true,
    hasAccelSensor: sensorCaps.hasAccel === true,
    hasGyroSensor: sensorCaps.hasGyro === true,

    // Lean state
    rawLeanDeg: 0,
    currentLean: 0,
    maxLeanDeg: 0,
    gravitySmooth: null,

    // GPS & Heading Fusion state
    lat: null,
    lng: null,
    fallbackCenter: savedLastPos || { lat: -34.6037, lng: -58.3816 },
    gpsAccuracyM: null,
    speedKmh: 0,
    displaySpeedKmh: 0,
    maxSpeedKmh: 0,
    targetHeadingDeg: 0,
    displayHeadingDeg: 0,
    mapVisualHeadingDeg: 0,
    headingInitialized: false,
    headingSource: 'GPS',
    lastGpsHeadingTime: 0,
    gpsAnchorPos: null,
    lastMapHeadingApplied: null,
    lastMapHeadingTime: 0,

    altitudeM: null,
    prevAltM: null,
    gradePct: 0,
    lastPos: null,
    lastPosTime: null,
    isRidingUI: false,
    slowSince: 0,

    followMoto: true,
    windOverlayEnabled: true,
    voiceEnabled: true,
    isSpeaking: false,
    searchOpen: false,
    searchResults: [],
    searchReqSeq: 0,

    weather: null,
    hazardState: null,
    sunsetIso: null,
    lastWeatherFetch: 0,
    lastElevFetch: 0,

    // OSM Speed Cameras / Radars state
    radars: loadCachedRadars(),
    lastRadarFetchCenter: null,
    lastRadarFetchTime: 0,
    radarFetching: false,
    activeRadarAlert: null,
    radarSpokenAt: {},

    // MapLibre GL JS Map state
    map: null,
    motoMarker: null,
    mapTypeSatellite: false,
    styleFallbackActive: false,
    activeRouteGeoJson: null,
    poiMarkers: [],
    destMarker: null,
    mapsLoaded: false,

    activeRoute: null,
    wakeLock: null
  };

  function loadTrip(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { distKm: 0, movingSec: 0 };
  }

  function saveTrips() {
    localStorage.setItem(STORAGE_KEYS.ODO, state.odoKm.toFixed(3));
    localStorage.setItem(STORAGE_KEYS.TRIP_A, JSON.stringify(state.tripA));
    localStorage.setItem(STORAGE_KEYS.TRIP_B, JSON.stringify(state.tripB));
  }

  const $ = (id) => document.getElementById(id);

  function normalizeDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function shortestAngleDelta(fromDeg, toDeg) {
    return ((toDeg - fromDeg + 540) % 360) - 180;
  }

  function isMapHeadingUp() {
    return state.mapOrientMode === 'heading2d' || state.mapOrientMode === 'nav3d';
  }

  function getActiveCenter() {
    if (state.lat !== null && state.lng !== null) return { lat: state.lat, lng: state.lng };
    if (state.map) {
      const c = state.map.getCenter();
      if (c && typeof c.lat === 'number' && typeof c.lng === 'number') {
        return { lat: c.lat, lng: c.lng };
      }
    }
    return state.fallbackCenter;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------------- HARDWARE-COUPLED SIDE FEEDBACK PILL ----------------
  function showFeedback(title, sub = '', tone = 'default', iconKey = 'check') {
    const pill = $('sideFeedbackPill');
    if (!pill) return;
    $('sideFeedbackIcon').innerHTML = ICONS[iconKey] || ICONS.check;
    $('sideFeedbackTitle').textContent = title;
    $('sideFeedbackSub').textContent = sub;

    pill.classList.remove('tone-ok', 'tone-warn', 'tone-danger', 'visible');
    if (tone === 'ok') pill.classList.add('tone-ok');
    if (tone === 'warn') pill.classList.add('tone-warn');
    if (tone === 'danger') pill.classList.add('tone-danger');

    void pill.offsetWidth;
    pill.classList.add('visible');

    clearTimeout(showFeedback._t);
    showFeedback._t = setTimeout(() => {
      pill.classList.remove('visible');
    }, 2800);
  }

  // ---------------- DYNAMIC ISLAND STATE MACHINE ----------------
  let glowAngle = 0;
  let glowRaf = null;

  function tickIridescentGlow() {
    if (!state.isSpeaking || state.reducedMotion || document.hidden) {
      glowRaf = null;
      return;
    }
    glowAngle = (glowAngle + 2.4) % 360;
    const island = $('dynamicIsland');
    if (island) island.style.setProperty('--glow-angle', `${glowAngle}deg`);
    glowRaf = requestAnimationFrame(tickIridescentGlow);
  }

  function setIslandSpeaking(active) {
    state.isSpeaking = active;
    const island = $('dynamicIsland');
    const wave = $('voiceWave');
    if (island) island.classList.toggle('island-speaking', active);
    if (wave) wave.classList.toggle('hidden', !active);
    if (active && !glowRaf && !state.reducedMotion) {
      tickIridescentGlow();
    }
  }

  function updateDynamicIsland() {
    const island = $('dynamicIsland');
    const compact = island?.querySelector('.island-compact');
    const nav = $('navTurnCard');
    const chip = $('islandAlertChip');
    const navRadar = $('navRadarStrip');
    const navRadarText = $('navRadarText');
    const navRadarLimit = $('navRadarLimit');
    if (!island) return;

    const navActive = Boolean(state.activeRoute);
    island.classList.toggle('island-nav-active', navActive);
    if (compact) compact.classList.toggle('hidden', navActive);
    if (nav) nav.classList.toggle('hidden', !navActive);

    let alertInfo = null;
    if (state.speedKmh > state.speedLimit) {
      const factor = state.unit === 'mph' ? 0.621371 : 1;
      const limitLabel = Math.round(state.speedLimit * factor);
      alertInfo = { text: `LÍMITE ${limitLabel}`, level: 'danger' };
    } else if (state.activeRadarAlert) {
      alertInfo = { text: state.activeRadarAlert.text, level: state.activeRadarAlert.level };
    } else if (state.hazardState) {
      alertInfo = state.hazardState;
    }

    island.classList.remove('island-alert-warn', 'island-alert-danger');
    if (alertInfo) {
      island.classList.add(alertInfo.level === 'danger' ? 'island-alert-danger' : 'island-alert-warn');
      if (chip) {
        chip.textContent = alertInfo.text;
        chip.className = `island-alert-chip ${alertInfo.level === 'danger' ? 'chip-danger' : ''}`;
      }
    } else if (chip) {
      chip.classList.add('hidden');
    }

    // Show dedicated radar strip beneath Turn-by-Turn card while navigating
    if (navRadar) {
      if (navActive && state.activeRadarAlert) {
        navRadar.classList.remove('hidden');
        navRadar.classList.toggle('radar-danger', state.activeRadarAlert.level === 'danger');
        if (navRadarText) {
          navRadarText.textContent = `RADAR A ${state.activeRadarAlert.distM} m`;
        }
        if (navRadarLimit) {
          if (state.activeRadarAlert.maxspeed) {
            navRadarLimit.textContent = String(state.activeRadarAlert.maxspeed);
            navRadarLimit.classList.remove('hidden');
          } else {
            navRadarLimit.classList.add('hidden');
          }
        }
      } else {
        navRadar.classList.add('hidden');
      }
    }
  }

  // ---------------- MORPHING LIQUID SEARCH BAR & UNCLIPPED RESULTS PANEL ----------------
  function hideSearchResults() {
    const panel = $('searchResultsPanel');
    if (!panel) return;
    panel.classList.add('hidden');
    panel.innerHTML = '';
    state.searchResults = [];
  }

  function renderSearchResults(items, headerLabel = 'Resultados') {
    const panel = $('searchResultsPanel');
    if (!panel) return;
    state.searchResults = items;

    if (!items || !items.length) {
      panel.innerHTML = `<div class="search-status-row">Sin resultados para esa búsqueda</div>`;
      panel.classList.remove('hidden');
      return;
    }

    const origin = getActiveCenter();
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const unitDist = state.unit === 'mph' ? 'mi' : 'km';

    let html = `
      <div class="search-results-head">
        <span>${escapeHtml(headerLabel)}</span>
        <button type="button" class="search-results-close" data-close-results="1" aria-label="Cerrar resultados">✕</button>
      </div>`;

    items.forEach((item, idx) => {
      const distKm = haversineKm(origin.lat, origin.lng, item.lat, item.lng);
      const distVal = distKm * factor;
      const distStr = distVal < 1 ? `${Math.round(distKm * 1000)} m` : `${distVal.toFixed(1)} ${unitDist}`;
      html += `
        <button type="button" class="search-result-item" role="option" data-result-idx="${idx}">
          <div class="sr-copy">
            <span class="sr-title">${escapeHtml(item.name)}</span>
            <span class="sr-sub">${escapeHtml(item.address || '')}</span>
          </div>
          <span class="sr-dist">${distStr}</span>
        </button>`;
    });

    panel.innerHTML = html;
    panel.classList.remove('hidden');
  }

  function setSearchOpen(open) {
    state.searchOpen = open;
    const bar = $('liquidBar');
    const trigger = $('btnToggleSearch');
    if (!bar) return;

    bar.classList.toggle('search-open', open);
    if (trigger) trigger.setAttribute('aria-expanded', String(open));

    if (open) {
      setTimeout(() => {
        const input = $('fallbackSearchInput');
        if (input) input.focus();
      }, 150);
    } else {
      hideSearchResults();
      const input = $('fallbackSearchInput');
      if (input) input.blur();
    }
  }

  // 100% OpenStreetMap destination search: Photon (fast geo-biased) -> Nominatim fallback
  async function searchPlacesByQuery(query, autoSelectTop = false) {
    const clean = (query || '').trim();
    if (clean.length < 2) {
      hideSearchResults();
      return;
    }

    const seq = ++state.searchReqSeq;
    const panel = $('searchResultsPanel');
    if (panel) {
      panel.innerHTML = `<div class="search-status-row">Buscando "${escapeHtml(clean)}"…</div>`;
      panel.classList.remove('hidden');
    }

    const center = getActiveCenter();
    let results = [];

    // 1. Primary: Photon (OpenStreetMap, fast autocomplete biased near bike)
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&lat=${center.lat.toFixed(5)}&lon=${center.lng.toFixed(5)}&limit=6`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.features)) {
          results = data.features
            .filter((f) => Array.isArray(f.geometry?.coordinates))
            .map((f) => {
              const pr = f.properties || {};
              const streetFull = [pr.street, pr.housenumber].filter(Boolean).join(' ');
              const title = pr.name || streetFull || clean;
              const addr = [pr.name ? streetFull : '', pr.district || pr.locality, pr.city, pr.state]
                .filter(Boolean)
                .join(', ');
              return {
                name: title,
                address: addr || pr.country || '',
                lat: f.geometry.coordinates[1],
                lng: f.geometry.coordinates[0]
              };
            });
        }
      }
    } catch (err) {
      console.warn('Photon search error:', err);
    }

    // 2. Automatic Fallback: Nominatim OpenStreetMap (great for exact street addresses & numbers)
    if (!results.length) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(clean)}&limit=6&addressdetails=1&accept-language=es`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            results = data
              .filter((item) => item.lat && item.lon)
              .map((item) => {
                const parts = String(item.display_name || '').split(',').map((s) => s.trim());
                return {
                  name: item.name || parts[0] || clean,
                  address: parts.slice(1, 4).join(', '),
                  lat: Number(item.lat),
                  lng: Number(item.lon)
                };
              });
          }
        }
      } catch (err) {
        console.warn('Nominatim search error:', err);
      }
    }

    if (seq !== state.searchReqSeq) return; // Stale response

    if (autoSelectTop && results.length) {
      const top = results[0];
      setSearchOpen(false);
      computeMotoRoute({ lat: top.lat, lng: top.lng }, top.name);
      return;
    }

    renderSearchResults(results, 'Destinos OpenStreetMap');
  }

  // ---------------- ADAPTIVE LIQUID GLASS TINT, ACCENT & MOTION ----------------
  function applyGlassAppearance() {
    const alpha = Math.max(0.45, Math.min(0.96, state.glassTint / 100));
    document.documentElement.style.setProperty('--glass-alpha', alpha.toFixed(2));
    document.body.dataset.accent = state.accent;
    document.body.classList.toggle('reduced-motion', state.reducedMotion);

    const valEl = $('glassTintValue');
    if (valEl) valEl.textContent = `${Math.round(alpha * 100)}%`;

    document.querySelectorAll('.accent-swatches .swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.accent === state.accent);
    });
  }

  function updateSegmentedUI(containerId, attrName, value) {
    const seg = $(containerId);
    if (!seg) return;
    seg.dataset.selected = value;
    seg.querySelectorAll('.seg-opt').forEach((btn) => {
      const isAct = btn.dataset[attrName] === value;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-checked', String(isAct));
    });
  }

  function updateSensorStatusHint() {
    const el = $('sensorStatusHint');
    if (!el) return;
    if (state.nativeSensors) {
      if (state.hasCompassSensor) {
        el.textContent = state.hasGyroSensor
          ? 'Sensores activos: GPS + Brújula 3D + Giroscopio.'
          : 'Sensores activos: GPS + Brújula geomagnética + Acelerómetro.';
      } else {
        el.textContent = 'Sin brújula física (Moto G05): el mapa y el viento giran automáticamente al desplazarte (>3 m por GPS).';
      }
    } else if (state.hasCompassSensor) {
      el.textContent = 'Brújula absoluta activa; al rodar (>3 km/h) prioriza rumbo GPS.';
    } else {
      el.textContent = 'Sin brújula física detectada: el mapa y el viento se orientan automáticamente al desplazarte por GPS.';
    }
  }

  function getScreenAngle() {
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') {
      return window.screen.orientation.angle;
    }
    if (typeof window.orientation === 'number') {
      return (window.orientation + 360) % 360;
    }
    return 0;
  }

  window.__onNativeTtsState = (speaking) => {
    setIslandSpeaking(Boolean(speaking));
  };

  function stopSpeech() {
    try {
      if (window.AndroidCockpit && typeof window.AndroidCockpit.stopSpeaking === 'function') {
        window.AndroidCockpit.stopSpeaking();
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
    setIslandSpeaking(false);
  }

  function speakSpanish(text) {
    if (!state.voiceEnabled || !text) return;
    if (window.AndroidCockpit && typeof window.AndroidCockpit.speak === 'function') {
      try {
        window.AndroidCockpit.speak(String(text));
        return;
      } catch (_) {}
    }
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'es-AR';
      u.rate = 1.04;
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const esVoice = voices.find((v) => /es[-_](AR|419|MX|US|ES)/i.test(v.lang)) || voices.find((v) => /^es/i.test(v.lang));
      if (esVoice) u.voice = esVoice;
      u.onstart = () => setIslandSpeaking(true);
      u.onend = () => setIslandSpeaking(false);
      u.onerror = () => setIslandSpeaking(false);
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // ---------------- CLOCK, SUNSET COUNTDOWN, BATTERY & SILENT WAKE LOCK ----------------
  function updateSunsetBadge() {
    const el = $('sunsetDisplay');
    if (!state.sunsetIso) {
      el.classList.add('hidden');
      return;
    }
    const diffMin = Math.round((new Date(state.sunsetIso).getTime() - Date.now()) / 60000);
    el.classList.remove('hidden');
    if (diffMin > 0 && diffMin <= 720) {
      const h = Math.floor(diffMin / 60);
      const m = diffMin % 60;
      el.textContent = h > 0 ? `☀ ${h}h${String(m).padStart(2, '0')}` : `☀ ${m}m`;
      el.classList.toggle('soon', diffMin <= 45);
    } else {
      el.textContent = '🌙 Noche';
      el.classList.remove('soon');
    }
  }

  function startClock() {
    const update = () => {
      $('clockDisplay').textContent = new Date().toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      updateSunsetBadge();
    };
    update();
    setInterval(update, 15000);
  }

  async function initBattery() {
    if (!('getBattery' in navigator)) return;
    try {
      const bat = await navigator.getBattery();
      const render = () => {
        const pct = Math.round(bat.level * 100);
        $('batteryDisplay').textContent = `${bat.charging ? '⚡' : ''}${pct}%`;
      };
      render();
      bat.addEventListener('levelchange', render);
      bat.addEventListener('chargingchange', render);
    } catch (_) {}
  }

  async function requestWakeLockSilent() {
    if (state.nativeSensors || !('wakeLock' in navigator) || document.hidden) return;
    try {
      state.wakeLock = await navigator.wakeLock.request('screen');
    } catch (_) {}
  }

  // ---------------- PRECISION HEADING FUSION (GPS COURSE + TILT-COMPENSATED COMPASS) ----------------
  function setTargetHeading(deg, source) {
    if (typeof deg !== 'number' || Number.isNaN(deg)) return;
    const norm = normalizeDeg(deg);
    state.targetHeadingDeg = norm;
    state.headingSource = source;
    if (!state.headingInitialized) {
      state.displayHeadingDeg = norm;
      state.headingInitialized = true;
      renderCompassAndWind();
      applyMapHeadingSmooth(true);
    }
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function bearingDeg(lat1, lon1, lat2, lon2) {
    const f1 = (lat1 * Math.PI) / 180;
    const f2 = (lat2 * Math.PI) / 180;
    const dl = ((lon2 - lon1) * Math.PI) / 180;
    const y = Math.sin(dl) * Math.cos(f2);
    const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  function degToCardinal(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
    const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16;
    return dirs[idx];
  }

  function updateAutoRidingMode(kmh, now) {
    if (!state.autoRideMode) {
      if (state.isRidingUI) {
        state.isRidingUI = false;
        document.body.classList.remove('riding-mode');
      }
      return;
    }
    if (kmh >= 15) {
      state.slowSince = 0;
      if (!state.isRidingUI) {
        state.isRidingUI = true;
        if (state.searchOpen) setSearchOpen(false);
        hideSearchResults();
        document.body.classList.add('riding-mode');
      }
    } else if (kmh < 5) {
      if (!state.slowSince) state.slowSince = now;
      if (state.isRidingUI && now - state.slowSince > 4000) {
        state.isRidingUI = false;
        document.body.classList.remove('riding-mode');
      }
    }
  }

  function onPositionUpdate(pos) {
    const { latitude, longitude, speed, heading, altitude, accuracy } = pos.coords;
    const now = Date.now();
    const accM = typeof accuracy === 'number' && !Number.isNaN(accuracy) ? accuracy : 15;

    state.lat = latitude;
    state.lng = longitude;
    state.fallbackCenter = { lat: latitude, lng: longitude };
    state.gpsAccuracyM = accM;
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_POS, JSON.stringify({ lat: latitude, lng: longitude }));
    } catch (_) {}

    const gpsPill = $('gpsStatus');
    gpsPill.querySelector('.gps-text').textContent = `GPS ±${Math.round(accM)}m`;
    gpsPill.className = 'gps-pill ' + (accM <= 25 ? 'pill-ok' : 'pill-warn');

    let dtSec = 0;
    let deltaKm = 0;
    if (state.lastPos && state.lastPosTime) {
      dtSec = (now - state.lastPosTime) / 1000;
      deltaKm = haversineKm(state.lastPos.lat, state.lastPos.lng, latitude, longitude);
      if (deltaKm > 0.004 && deltaKm < 2 && accM <= 50) {
        state.odoKm += deltaKm;
        state.tripA.distKm += deltaKm;
        state.tripB.distKm += deltaKm;
      }
    }

    let kmh = 0;
    if (typeof speed === 'number' && !Number.isNaN(speed) && speed >= 0) {
      kmh = speed * 3.6;
    } else if (dtSec > 0.5 && deltaKm > 0.003 && accM <= 35) {
      kmh = (deltaKm / dtSec) * 3600;
    }
    if (kmh < 1.5) kmh = 0;

    state.speedKmh = kmh;
    if (kmh > state.maxSpeedKmh) state.maxSpeedKmh = kmh;
    updateAutoRidingMode(kmh, now);

    if (kmh >= 3 && dtSec > 0 && dtSec < 15) {
      state.tripA.movingSec += dtSec;
      state.tripB.movingSec += dtSec;
    }

    // High-sensitivity GPS Course Heading (responsive even walking or turning slowly on Moto G05)
    if (!state.gpsAnchorPos) {
      state.gpsAnchorPos = { lat: latitude, lng: longitude };
    }
    const anchorDistM = haversineKm(state.gpsAnchorPos.lat, state.gpsAnchorPos.lng, latitude, longitude) * 1000;
    const minAnchorStepM = accM <= 20 ? 3.0 : 5.0;

    let gpsHeading = null;
    const hasDopplerHeading =
      typeof heading === 'number' && !Number.isNaN(heading) && heading >= 0 && heading <= 360;

    if (kmh >= 2.2 && hasDopplerHeading && accM <= 45) {
      gpsHeading = heading;
      if (anchorDistM >= minAnchorStepM) {
        state.gpsAnchorPos = { lat: latitude, lng: longitude };
      }
    } else if (anchorDistM >= minAnchorStepM && accM <= 45) {
      gpsHeading = bearingDeg(state.gpsAnchorPos.lat, state.gpsAnchorPos.lng, latitude, longitude);
      state.gpsAnchorPos = { lat: latitude, lng: longitude };
    }

    if (gpsHeading !== null) {
      state.lastGpsHeadingTime = now;
      setTargetHeading(gpsHeading, 'GPS');
    }

    if (typeof altitude === 'number' && !Number.isNaN(altitude)) {
      const newAlt = Math.round(altitude);
      if (state.prevAltM !== null && deltaKm > 0.02) {
        const rawGrade = ((newAlt - state.prevAltM) / (deltaKm * 1000)) * 100;
        state.gradePct = Math.max(-25, Math.min(25, Math.round(rawGrade)));
      }
      state.prevAltM = newAlt;
      state.altitudeM = newAlt;
    } else if (now - state.lastElevFetch > 30000) {
      fetchFallbackElevation(latitude, longitude);
    }

    state.lastPos = { lat: latitude, lng: longitude };
    state.lastPosTime = now;

    saveTrips();
    renderTelemetry();
    updateMapPosition();
    updateActiveNavigation();
    evaluateRadarProximity();

    if (now - state.lastWeatherFetch > 180000) {
      fetchWeather(latitude, longitude);
    }
    if (state.radarsEnabled) {
      fetchSpeedCameras(latitude, longitude, false);
    }
  }

  function startGeolocation() {
    if (!('geolocation' in navigator)) {
      $('gpsStatus').querySelector('.gps-text').textContent = 'Sin GPS';
      $('gpsStatus').className = 'gps-pill pill-danger';
      return;
    }
    navigator.geolocation.watchPosition(
      (pos) => onPositionUpdate(pos),
      () => {
        $('gpsStatus').querySelector('.gps-text').textContent = 'Sin GPS';
        $('gpsStatus').className = 'gps-pill pill-danger';
      },
      { enableHighAccuracy: true, maximumAge: 500, timeout: 10000 }
    );
  }

  // ---------------- TILT-COMPENSATED 3D COMPASS & LEAN ANGLE ----------------
  function renderLeanVisual(lean) {
    const absLean = Math.abs(lean);
    if (absLean > state.maxLeanDeg) {
      state.maxLeanDeg = absLean;
      const peakEl = $('leanPeakTag');
      if (peakEl) peakEl.textContent = `MÁX ${state.maxLeanDeg}°`;
    }

    $('leanValue').textContent = `${absLean}°${lean < -2 ? 'I' : lean > 2 ? 'D' : ''}`;
    const pct = 50 + (lean / 60) * 44;
    const dot = $('leanBarIndicator');
    dot.style.left = `${pct.toFixed(1)}%`;

    const color = absLean >= 42 ? 'var(--danger)' : absLean >= 28 ? 'var(--warn)' : 'var(--accent)';
    dot.style.borderColor = color;

    const fill = $('leanBarFill');
    const absLen = Math.abs(pct - 50);
    fill.style.left = `${Math.min(50, pct).toFixed(1)}%`;
    fill.style.width = `${absLen.toFixed(1)}%`;
    fill.style.background = color;
  }

  function acceptCompassAzimuth(azimuthDeg) {
    if (typeof azimuthDeg !== 'number' || Number.isNaN(azimuthDeg)) return;
    state.hasCompassSensor = true;

    if (state.headingMode !== 'auto') return;
    const now = Date.now();
    if (state.speedKmh >= 4 || (now - state.lastGpsHeadingTime < 2200 && state.speedKmh >= 2.2)) {
      return;
    }
    setTargetHeading(azimuthDeg, 'BRÚJ');
  }

  function applyRawLean(rawDeg) {
    if (typeof rawDeg !== 'number' || Number.isNaN(rawDeg)) return;
    state.rawLeanDeg = rawDeg;
    const lean = Math.max(-60, Math.min(60, Math.round(rawDeg - state.leanZero)));
    state.currentLean = lean;
    renderLeanVisual(lean);
  }

  window.__onNativeSensors = (azimuthDeg, leanDeg) => {
    if (typeof azimuthDeg === 'number' && !Number.isNaN(azimuthDeg)) {
      acceptCompassAzimuth(azimuthDeg);
    }
    if (typeof leanDeg === 'number' && !Number.isNaN(leanDeg)) {
      applyRawLean(leanDeg);
    }
  };

  function computeWebTiltCompensatedHeading(alphaDeg, betaDeg, gammaDeg, screenAngle) {
    const a = (alphaDeg * Math.PI) / 180;
    const b = (betaDeg * Math.PI) / 180;
    const g = (gammaDeg * Math.PI) / 180;

    const cA = Math.cos(a), sA = Math.sin(a);
    const cB = Math.cos(b), sB = Math.sin(b);
    const cG = Math.cos(g), sG = Math.sin(g);

    const r00 = cA * cG - sA * sB * sG;
    const r10 = sA * cG + cA * sB * sG;
    const r01 = -cB * sA;
    const r11 = cA * cB;
    const r02 = cA * sG + sA * sB * cG;
    const r12 = sA * sG - cA * sB * cG;
    const r22 = cB * cG;

    let east, north;
    if (Math.abs(r22) < 0.78) {
      east = -r02;
      north = -r12;
    } else {
      const rot = ((screenAngle % 360) + 360) % 360;
      if (rot === 90) {
        east = r00;
        north = r10;
      } else if (rot === 270) {
        east = -r00;
        north = -r10;
      } else if (rot === 180) {
        east = -r01;
        north = -r11;
      } else {
        east = r01;
        north = r11;
      }
    }

    if (east * east + north * north < 0.01) return null;
    return normalizeDeg((Math.atan2(east, north) * 180) / Math.PI);
  }

  function handleWebOrientationEvent(ev) {
    if (state.nativeSensors) return;
    const screenAngle = getScreenAngle();
    let compass = null;

    if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
      compass = normalizeDeg(ev.webkitCompassHeading + screenAngle);
    } else if (
      (ev.type === 'deviceorientationabsolute' || ev.absolute === true) &&
      typeof ev.alpha === 'number' &&
      typeof ev.beta === 'number' &&
      typeof ev.gamma === 'number'
    ) {
      compass = computeWebTiltCompensatedHeading(ev.alpha, ev.beta, ev.gamma, screenAngle);
    }

    if (compass !== null) {
      acceptCompassAzimuth(compass);
    }

    if (!state.gravitySmooth) {
      let rawLean = null;
      if (screenAngle === 90 && typeof ev.beta === 'number') rawLean = ev.beta;
      else if ((screenAngle === 270 || screenAngle === -90) && typeof ev.beta === 'number') rawLean = -ev.beta;
      else if (typeof ev.gamma === 'number') rawLean = ev.gamma;
      if (rawLean !== null) applyRawLean(rawLean);
    }
  }

  function handleWebDeviceMotion(ev) {
    if (state.nativeSensors) return;
    const acc = ev.accelerationIncludingGravity;
    if (!acc || typeof acc.x !== 'number' || typeof acc.y !== 'number') return;

    const alpha = 0.22;
    if (!state.gravitySmooth) {
      state.gravitySmooth = { x: acc.x, y: acc.y, z: acc.z || 0 };
    } else {
      state.gravitySmooth.x += alpha * (acc.x - state.gravitySmooth.x);
      state.gravitySmooth.y += alpha * (acc.y - state.gravitySmooth.y);
      state.gravitySmooth.z += alpha * ((acc.z || 0) - state.gravitySmooth.z);
    }

    const screenAngle = ((getScreenAngle() % 360) + 360) % 360;
    const gx = state.gravitySmooth.x;
    const gy = state.gravitySmooth.y;
    let leanRad;
    if (screenAngle === 90) leanRad = Math.atan2(gy, gx);
    else if (screenAngle === 270) leanRad = Math.atan2(-gy, -gx);
    else if (screenAngle === 180) leanRad = Math.atan2(gx, -gy);
    else leanRad = Math.atan2(-gx, gy);

    applyRawLean((leanRad * 180) / Math.PI);
  }

  function initWebSensors() {
    if (state.nativeSensors) return;
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', handleWebOrientationEvent, true);
    }
    window.addEventListener('deviceorientation', handleWebOrientationEvent, true);
    window.addEventListener('devicemotion', handleWebDeviceMotion, true);
    window.addEventListener('orientationchange', () => renderCompassAndWind());
  }

  async function onHeadingPillClick() {
    if (!state.nativeSensors && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        await DeviceOrientationEvent.requestPermission();
      } catch (_) {}
    }

    if (state.nativeSensors && !state.hasCompassSensor) {
      showFeedback('Rumbo por GPS', 'Sin brújula física · gira al moverte (>3m)', 'default', 'nav');
      return;
    }

    state.headingMode = state.headingMode === 'auto' ? 'gps' : 'auto';
    localStorage.setItem(STORAGE_KEYS.HEADING_MODE, state.headingMode);
    if (state.headingMode === 'gps') {
      state.headingSource = 'GPS';
      renderCompassAndWind();
      showFeedback('Rumbo Solo GPS', 'Ignora imanes del manubrio', 'ok', 'nav');
    } else {
      showFeedback('Rumbo Automático', 'GPS en marcha · Brújula detenido', 'ok', 'nav');
    }
  }

  // ---------------- OPEN-METEO WEATHER, SUNSET & RELATIVE WIND ----------------
  async function fetchFallbackElevation(lat, lng) {
    state.lastElevFetch = Date.now();
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`);
      const data = await res.json();
      if (Array.isArray(data.elevation) && typeof data.elevation[0] === 'number') {
        state.altitudeM = Math.round(data.elevation[0]);
        $('altitudeValue').textContent = state.altitudeM;
      }
    } catch (_) {}
  }

  async function fetchWeather(lat, lng) {
    state.lastWeatherFetch = Date.now();
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code&daily=sunset&timezone=auto&forecast_days=1&wind_speed_unit=kmh`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.current) {
        state.weather = data.current;
        state.sunsetIso = data.daily?.sunset?.[0] || null;
        updateSunsetBadge();
        renderWeather();
      }
    } catch (_) {}
  }

  // Year-round riding thermal sensation:
  // - Cold (<=18°C): NWS Wind Chill using real apparent airspeed
  // - Hot & Humid (>=26°C): NOAA Rothfusz Heat Index + realistic airflow relief (below skin temp)
  // - Mild (18–26°C): Open-Meteo apparent temperature gently modulated by riding airflow
  function computeThermalSensation(tempC, humidityPct, airspeedKmh, apparentC) {
    if (tempC <= 18) {
      if (airspeedKmh < 10) return Math.round(tempC);
      const vPow = Math.pow(airspeedKmh, 0.16);
      return Math.round(13.12 + 0.6215 * tempC - 11.37 * vPow + 0.3965 * tempC * vPow);
    }

    const rh = typeof humidityPct === 'number' && !Number.isNaN(humidityPct) ? humidityPct : 50;
    if (tempC >= 26 && rh >= 40) {
      const tF = (tempC * 9) / 5 + 32;
      let hiF =
        -42.379 +
        2.04901523 * tF +
        10.14333127 * rh -
        0.22475541 * tF * rh -
        0.00683783 * tF * tF -
        0.05481717 * rh * rh +
        0.00122874 * tF * tF * rh +
        0.00085282 * tF * rh * rh -
        0.00000199 * tF * tF * rh * rh;

      if (rh < 13 && tF >= 80 && tF <= 112) {
        hiF -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(tF - 95)) / 17);
      } else if (rh > 85 && tF >= 80 && tF <= 87) {
        hiF += ((rh - 85) / 10) * ((87 - tF) / 5);
      }
      let hiC = ((hiF - 32) * 5) / 9;
      // Evaporative cooling from open-air riding below skin temperature (~36°C)
      if (tempC < 36 && airspeedKmh >= 20) {
        const coolFactor = Math.min(2.4, (airspeedKmh - 15) * 0.025) * (1 - Math.max(0, tempC - 26) / 12);
        hiC -= Math.max(0, coolFactor);
      }
      return Math.round(hiC);
    }

    const base = typeof apparentC === 'number' && !Number.isNaN(apparentC) ? apparentC : tempC;
    const mildCool = airspeedKmh >= 25 ? Math.min(2.0, (airspeedKmh - 20) * 0.022) : 0;
    return Math.round(base - mildCool);
  }

  function renderWeather() {
    const w = state.weather;
    if (!w) return;
    $('tempValue').textContent = `${Math.round(w.temperature_2m)}°C`;
    $('windSpeedValue').textContent = `${Math.round(w.wind_speed_10m)} km/h`;
    $('windFromSub').textContent = `Desde ${degToCardinal(w.wind_direction_10m)} (${Math.round(w.wind_direction_10m)}°)`;
    renderCompassAndWind();
  }

  function renderCompassAndWind() {
    const h = Math.round(normalizeDeg(state.displayHeadingDeg));
    $('cardinalDir').textContent = degToCardinal(h);
    $('headingDeg').textContent = `${h}°`;
    $('headingSrc').textContent = state.headingMode === 'gps' ? 'GPS' : state.headingSource;
    $('compassNeedle').style.transform = `rotate(${h}deg)`;

    const w = state.weather;
    if (!w) {
      updateDynamicIsland();
      return;
    }

    const rel = normalizeDeg(w.wind_direction_10m - state.displayHeadingDeg);
    const rad = (rel * Math.PI) / 180;
    const spd = w.wind_speed_10m || 0;
    const gusts = w.wind_gusts_10m || spd;
    const headwind = spd * Math.cos(rad);
    const crosswind = Math.abs(spd * Math.sin(rad));

    const arrow = $('windArrowGroup');
    arrow.setAttribute('transform', `translate(60,60) rotate(${rel.toFixed(1)})`);
    arrow.setAttribute('opacity', '1');

    const apparentAir = Math.max(spd, state.speedKmh + headwind);
    const feelsLike = computeThermalSensation(
      w.temperature_2m,
      w.relative_humidity_2m,
      apparentAir,
      w.apparent_temperature
    );
    $('windChillVal').textContent = Math.abs(feelsLike - Math.round(w.temperature_2m)) >= 1 ? `ST ${feelsLike}°` : '';

    const badge = $('windTypeBadge');
    let label = '';
    let cls = 'crosswind';

    if (rel <= 35 || rel >= 325) {
      label = 'CONTRA';
      cls = 'headwind';
    } else if (rel >= 145 && rel <= 215) {
      label = 'A FAVOR';
      cls = 'tailwind';
    } else if (rel > 35 && rel < 145) {
      label = 'LAT. DER';
      cls = 'crosswind';
    } else {
      label = 'LAT. IZQ';
      cls = 'crosswind';
    }

    badge.textContent = label;
    badge.className = `wind-badge ${cls}`;

    const hud = $('mapWeatherHud');
    hud.classList.remove('wind-safe', 'wind-warn', 'wind-danger');
    if (gusts >= 42 || crosswind >= 32) {
      hud.classList.add('wind-danger');
    } else if (crosswind >= 18 || (cls === 'headwind' && spd >= 25)) {
      hud.classList.add('wind-warn');
    } else if (cls === 'tailwind') {
      hud.classList.add('wind-safe');
    }

    if (w.temperature_2m <= 4) {
      state.hazardState = { text: `❄ HIELO ${Math.round(w.temperature_2m)}°C`, level: 'danger' };
    } else if (feelsLike >= 38) {
      state.hazardState = { text: `🔥 CALOR ${feelsLike}°C`, level: 'danger' };
    } else if (gusts >= 42 || crosswind >= 32) {
      state.hazardState = { text: `⚠ RÁFAGAS ${Math.round(gusts)} km/h`, level: 'warn' };
    } else if (w.weather_code >= 51) {
      state.hazardState = { text: w.weather_code >= 95 ? '⛈ TORMENTA' : '🌧 LLUVIA', level: 'warn' };
    } else {
      state.hazardState = null;
    }

    updateSpeedContextChip();
    updateDynamicIsland();
  }

  // ---------------- ANIMATED WIND STREAMLINES ON MAP ----------------
  const windParticles = [];
  let windAnimFrame = null;

  function getWindBlowingToCanvasDeg() {
    if (!state.weather) return 0;
    const mapHeading = state.mapsLoaded && state.map && typeof state.map.getBearing === 'function'
      ? normalizeDeg(state.map.getBearing() || 0)
      : (isMapHeadingUp() ? state.displayHeadingDeg : 0);
    return normalizeDeg(state.weather.wind_direction_10m + 180 - mapHeading);
  }

  function initWindMapCanvas() {
    const canvas = $('windMapCanvas');
    const ctx = canvas.getContext('2d');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 36; i++) {
      windParticles.push({ x: Math.random(), y: Math.random(), age: Math.random() * 60, maxAge: 45 + Math.random() * 45 });
    }

    const draw = () => {
      windAnimFrame = requestAnimationFrame(draw);
      if (document.hidden) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      if (!state.windOverlayEnabled || !state.weather || w < 10 || h < 10) return;

      const spdKmh = Math.max(2, state.weather.wind_speed_10m || 0);
      const toDeg = getWindBlowingToCanvasDeg();
      const rad = ((toDeg - 90) * Math.PI) / 180;
      const stepPx = (state.reducedMotion ? 0.35 : 1) * Math.min(5.0, 0.8 + spdKmh * 0.08);
      const lenPx = Math.min(36, 12 + spdKmh * 0.42);
      const vx = Math.cos(rad) * stepPx;
      const vy = Math.sin(rad) * stepPx;

      const isDay = state.theme === 'day';
      const colorBase =
        spdKmh >= 40
          ? '255, 69, 58'
          : spdKmh >= 20
          ? isDay
            ? '217, 119, 6'
            : '255, 159, 10'
          : isDay
          ? '0, 122, 255'
          : '0, 212, 255';

      ctx.lineWidth = spdKmh >= 35 ? 2.1 : 1.6;
      ctx.lineCap = 'round';

      for (const p of windParticles) {
        p.x += vx / w;
        p.y += vy / h;
        p.age += 1;

        if (p.age > p.maxAge || p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) {
          p.x = Math.random();
          p.y = Math.random();
          p.age = 0;
        }

        const life = Math.sin((p.age / p.maxAge) * Math.PI);
        const alpha = Math.min(0.78, (0.28 + spdKmh * 0.009) * life);
        const px = p.x * w;
        const py = p.y * h;
        const tx = px - Math.cos(rad) * lenPx;
        const ty = py - Math.sin(rad) * lenPx;

        const grad = ctx.createLinearGradient(tx, ty, px, py);
        grad.addColorStop(0, `rgba(${colorBase}, 0)`);
        grad.addColorStop(1, `rgba(${colorBase}, ${alpha.toFixed(2)})`);
        ctx.strokeStyle = grad;

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        if (spdKmh >= 12) {
          ctx.fillStyle = `rgba(${colorBase}, ${(alpha * 0.92).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (!windAnimFrame) draw();
  }

  // ---------------- SMOOTH 60FPS SPEED & CIRCULAR HEADING INTERPOLATION ----------------
  let smoothRaf = null;

  function applyMapHeadingSmooth(force = false) {
    if (!state.mapsLoaded || !state.map) return;
    updateMotoArrowRotation();

    if (!state.followMoto || !isMapHeadingUp()) return;
    const now = performance.now();
    const delta = state.lastMapHeadingApplied === null
      ? 999
      : Math.abs(shortestAngleDelta(state.lastMapHeadingApplied, state.displayHeadingDeg));

    if (force || (delta >= 1.0 && now - state.lastMapHeadingTime >= 110)) {
      state.lastMapHeadingApplied = state.displayHeadingDeg;
      state.lastMapHeadingTime = now;
      state.map.setBearing(state.displayHeadingDeg);
    }
  }

  const GAUGE_CX = 130;
  const GAUGE_CY = 108;
  const GAUGE_R = 88;
  const GAUGE_START_DEG = 200;
  const GAUGE_SWEEP_DEG = 220;
  const GAUGE_LEN = 337.9;
  let lastGaugeUnit = null;

  function gaugeAngleRad(ratio) {
    return ((GAUGE_START_DEG - ratio * GAUGE_SWEEP_DEG) * Math.PI) / 180;
  }

  function renderSpeedGaugeTicks() {
    const group = $('speedGaugeTicks');
    if (!group || lastGaugeUnit === state.unit) return;
    lastGaugeUnit = state.unit;
    let html = '';
    for (let i = 0; i <= 20; i++) {
      const ratio = i / 20;
      const rad = gaugeAngleRad(ratio);
      const isMajor = i % 2 === 0;
      const rIn = 96.5;
      const rOut = isMajor ? 105.5 : 101.5;
      const x1 = (GAUGE_CX + rIn * Math.cos(rad)).toFixed(1);
      const y1 = (GAUGE_CY - rIn * Math.sin(rad)).toFixed(1);
      const x2 = (GAUGE_CX + rOut * Math.cos(rad)).toFixed(1);
      const y2 = (GAUGE_CY - rOut * Math.sin(rad)).toFixed(1);
      html += `<line class="${isMajor ? 'tick-major' : 'tick-minor'}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
    }
    group.innerHTML = html;
  }

  function startSmoothTelemetryLoop() {
    const tick = () => {
      smoothRaf = requestAnimationFrame(tick);
      if (document.hidden) return;

      const speedDiff = state.speedKmh - state.displaySpeedKmh;
      if (state.reducedMotion || Math.abs(speedDiff) < 0.25) {
        state.displaySpeedKmh = state.speedKmh;
      } else {
        state.displaySpeedKmh += speedDiff * 0.14;
      }

      const factor = state.unit === 'mph' ? 0.621371 : 1;
      const shown = Math.round(state.displaySpeedKmh * factor);
      const speedEl = $('speedValue');
      if (speedEl && speedEl.textContent !== String(shown)) {
        speedEl.textContent = String(shown);
      }

      const ratio = Math.max(0, Math.min(1, state.displaySpeedKmh / 200));
      const offsetStr = (GAUGE_LEN * (1 - ratio)).toFixed(1);
      const arc = $('speedArcFill');
      if (arc) arc.style.strokeDashoffset = offsetStr;
      const glow = $('speedArcGlow');
      if (glow) glow.style.strokeDashoffset = offsetStr;

      const dot = $('speedArcDot');
      if (dot) {
        const rad = gaugeAngleRad(ratio);
        dot.setAttribute('cx', (GAUGE_CX + GAUGE_R * Math.cos(rad)).toFixed(1));
        dot.setAttribute('cy', (GAUGE_CY - GAUGE_R * Math.sin(rad)).toFixed(1));
      }

      if (state.headingInitialized) {
        const hDelta = shortestAngleDelta(state.displayHeadingDeg, state.targetHeadingDeg);
        if (Math.abs(hDelta) >= 0.2) {
          if (state.reducedMotion || Math.abs(hDelta) < 0.4) {
            state.displayHeadingDeg = state.targetHeadingDeg;
          } else {
            const gain = Math.abs(hDelta) > 22 ? 0.24 : 0.14;
            state.displayHeadingDeg = normalizeDeg(state.displayHeadingDeg + hDelta * gain);
          }
          renderCompassAndWind();
          applyMapHeadingSmooth(false);
        }
      }
    };
    if (!smoothRaf) tick();
  }

  function updateSpeedLimitVisuals() {
    renderSpeedGaugeTicks();
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const limEl = $('speedLimitVal');
    if (limEl) limEl.textContent = String(Math.round(state.speedLimit * factor));

    const ratio = Math.max(0.05, Math.min(0.98, state.speedLimit / 200));
    const tick = $('speedLimitTick');
    if (tick) {
      const rad = gaugeAngleRad(ratio);
      const x1 = GAUGE_CX + 78 * Math.cos(rad);
      const y1 = GAUGE_CY - 78 * Math.sin(rad);
      const x2 = GAUGE_CX + 98 * Math.cos(rad);
      const y2 = GAUGE_CY - 98 * Math.sin(rad);
      tick.setAttribute('x1', x1.toFixed(1));
      tick.setAttribute('y1', y1.toFixed(1));
      tick.setAttribute('x2', x2.toFixed(1));
      tick.setAttribute('y2', y2.toFixed(1));
    }

    const zone = $('speedLimitZone');
    if (zone) {
      const startLen = ratio * GAUGE_LEN;
      const redLen = Math.max(0, GAUGE_LEN - startLen);
      zone.style.strokeDasharray = `0 ${startLen.toFixed(1)} ${redLen.toFixed(1)} 400`;
    }
  }

  function updateSpeedContextChip(etaOverride = null) {
    const chip = $('speedContextChip');
    const lbl = $('speedCtxLbl');
    const val = $('speedCtxVal');
    if (!chip || !lbl || !val) return;

    chip.classList.remove('chip-eta', 'chip-cold', 'chip-warm', 'chip-hot');

    if (state.activeRoute) {
      const etaText = etaOverride || state.activeRoute.etaStr || '--:--';
      lbl.textContent = 'ETA';
      val.textContent = etaText;
      chip.classList.add('chip-eta');
      return;
    }

    lbl.textContent = 'TÉRM';
    const w = state.weather;
    if (!w) {
      val.textContent = '--°';
      return;
    }
    const rel = normalizeDeg(w.wind_direction_10m - state.displayHeadingDeg);
    const spd = w.wind_speed_10m || 0;
    const headwind = spd * Math.cos((rel * Math.PI) / 180);
    const apparentAir = Math.max(spd, state.speedKmh + headwind);
    const feelsLike = computeThermalSensation(
      w.temperature_2m,
      w.relative_humidity_2m,
      apparentAir,
      w.apparent_temperature
    );
    val.textContent = `${feelsLike}°`;

    if (feelsLike <= 8) chip.classList.add('chip-cold');
    else if (feelsLike >= 37) chip.classList.add('chip-hot');
    else if (feelsLike >= 31) chip.classList.add('chip-warm');
  }

  function formatDuration(sec) {
    const s = Math.floor(sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) return `${hrs}h${String(mins).padStart(2, '0')}`;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderTelemetry() {
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const unitSpeed = state.unit === 'mph' ? 'mph' : 'km/h';
    const unitDist = state.unit === 'mph' ? 'mi' : 'km';

    $('speedUnit').textContent = unitSpeed;
    $('maxSpeedValue').textContent = Math.round(state.maxSpeedKmh * factor);
    const avgKmh = state.tripA.movingSec > 5 ? state.tripA.distKm / (state.tripA.movingSec / 3600) : 0;
    $('avgSpeedValue').textContent = Math.round(avgKmh * factor);
    updateSpeedLimitVisuals();

    const speedCard = $('speedCard');
    speedCard.classList.remove('speed-warn', 'speed-danger');
    if (state.speedKmh > state.speedLimit) {
      speedCard.classList.add('speed-danger');
    } else if (state.speedKmh >= state.speedLimit * 0.9) {
      speedCard.classList.add('speed-warn');
    }

    const remainKm = Math.max(0, state.fuelRangeKm - state.tripA.distKm);
    const fuelPct = Math.max(0, Math.min(100, (remainKm / Math.max(1, state.fuelRangeKm)) * 100));
    $('fuelFill').style.width = `${fuelPct.toFixed(0)}%`;
    $('fuelRemainText').textContent = `${Math.round(fuelPct)}% · ${Math.round(remainKm * factor)} ${unitDist}`;
    const fuelWrap = $('fuelBarWrap');
    fuelWrap.classList.remove('fuel-warn', 'fuel-low');
    if (fuelPct <= 15 || remainKm <= 35) {
      fuelWrap.classList.add('fuel-low');
    } else if (fuelPct <= 30) {
      fuelWrap.classList.add('fuel-warn');
    }

    if (state.altitudeM !== null) {
      $('altitudeValue').textContent = state.altitudeM;
      const gradeEl = $('gradeBadge');
      const altSub = $('altTrendSub');
      if (Math.abs(state.gradePct) >= 2 && state.speedKmh >= 10) {
        gradeEl.textContent = `${state.gradePct > 0 ? '+' : ''}${state.gradePct}%`;
        gradeEl.classList.remove('hidden');
        if (altSub) {
          altSub.textContent =
            state.gradePct >= 6
              ? 'Subida pronunciada'
              : state.gradePct > 0
              ? 'Ascenso suave'
              : state.gradePct <= -6
              ? 'Bajada pronunciada'
              : 'Descenso suave';
        }
      } else {
        gradeEl.classList.add('hidden');
        if (altSub) altSub.textContent = 'Nivel de ruta';
      }
    }

    $('odoValue').textContent = (state.odoKm * factor).toFixed(1);
    $('tripADist').textContent = (state.tripA.distKm * factor).toFixed(1);
    $('tripBDist').textContent = (state.tripB.distKm * factor).toFixed(1);
    document.querySelectorAll('.card-trips-bar small').forEach((el) => (el.textContent = unitDist));
    $('tripATime').textContent = formatDuration(state.tripA.movingSec);
    $('tripBTime').textContent = formatDuration(state.tripB.movingSec);

    renderCompassAndWind();
  }

  // ---------------- LONG-PRESS (1s) GLOVE-SAFE RESET ----------------
  function attachLongPress(el, onConfirm) {
    let timer = null;
    const start = (e) => {
      e.preventDefault();
      el.classList.add('holding');
      timer = setTimeout(() => {
        el.classList.remove('holding');
        if (navigator.vibrate) navigator.vibrate(40);
        onConfirm();
      }, 1000);
    };
    const cancel = () => {
      clearTimeout(timer);
      el.classList.remove('holding');
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointerleave', cancel);
    el.addEventListener('pointercancel', cancel);
  }

  // ---------------- OPENSTREETMAP + MAPLIBRE GL JS ENGINE (ZERO API KEYS) ----------------
  async function queryOverpass(ql, timeoutMs = 9500) {
    for (const mirror of OVERPASS_MIRRORS) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(mirror, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: 'data=' + encodeURIComponent(ql),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const text = await res.text();
        if (!text || text.trim()[0] !== '{') continue;
        const data = JSON.parse(text);
        if (data && Array.isArray(data.elements)) return data;
      } catch (_) {
        clearTimeout(timer);
      }
    }
    return null;
  }

  function ensureMapLibreLoaded() {
    if (window.maplibregl) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js';
      s.onload = () => (window.maplibregl ? resolve() : reject(new Error('MapLibre no inicializó')));
      s.onerror = () => reject(new Error('No se pudo cargar MapLibre GL JS'));
      document.head.appendChild(s);
    });
  }

  function buildSatelliteHybridStyle() {
    return {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: {
        esriSat: {
          type: 'raster',
          tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
          tileSize: 256,
          maxzoom: 19,
          attribution: '© Esri · © OpenStreetMap'
        },
        cartoLabels: {
          type: 'raster',
          tiles: ['https://a.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}@2x.png'],
          tileSize: 256,
          maxzoom: 19
        }
      },
      layers: [
        { id: 'esri-sat', type: 'raster', source: 'esriSat' },
        { id: 'carto-labels', type: 'raster', source: 'cartoLabels' }
      ]
    };
  }

  function getMapStyle() {
    if (state.mapTypeSatellite) return buildSatelliteHybridStyle();
    if (state.styleFallbackActive) {
      return state.theme === 'day'
        ? 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
        : 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
    }
    return state.theme === 'day'
      ? 'https://tiles.openfreemap.org/styles/liberty'
      : 'https://tiles.openfreemap.org/styles/dark';
  }

  function getActiveStyleFont() {
    try {
      const st = state.map?.getStyle();
      const glyphs = String(st?.glyphs || '');
      if (glyphs.includes('cartocdn')) return ['Open Sans Bold'];
    } catch (_) {}
    return ['Noto Sans Bold'];
  }

  function buildRadarsGeoJson() {
    return {
      type: 'FeatureCollection',
      features: (state.radars || []).map((r) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
        properties: {
          id: r.id,
          maxspeed: r.maxspeed || 0,
          hasLimit: Boolean(r.maxspeed),
          label: r.maxspeed ? String(r.maxspeed) : 'R',
          name: r.name || ''
        }
      }))
    };
  }

  let contrastBoostAppliedFor = '';

  function enhanceOsmMapContrast() {
    const map = state.map;
    if (!map || state.mapTypeSatellite) return;
    const style = map.getStyle();
    if (!style || !Array.isArray(style.layers)) return;
    const key = `${state.theme}:${state.styleFallbackActive ? 'carto' : 'ofm'}:${style.layers.length}`;
    if (contrastBoostAppliedFor === key) return;
    contrastBoostAppliedFor = key;

    const isDay = state.theme === 'day';
    for (const layer of style.layers) {
      const id = String(layer.id || '');
      const low = id.toLowerCase();
      if (id === 'route-casing' || id === 'route-line' || id.startsWith('radars-')) continue;

      try {
        if (layer.type === 'background') {
          map.setPaintProperty(id, 'background-color', isDay ? '#eef3f9' : '#060a12');
          continue;
        }

        if (layer.type === 'fill' && low.includes('water')) {
          map.setPaintProperty(id, 'fill-color', isDay ? '#93c5fd' : '#0b1d36');
          continue;
        }

        if (layer.type === 'line') {
          if (isDay) {
            if (low.includes('casing')) {
              map.setPaintProperty(id, 'line-color', low.includes('motorway') || low.includes('trunk') || low.includes('primary') ? '#1e293b' : '#475569');
            } else if (low.includes('motorway')) {
              map.setPaintProperty(id, 'line-color', '#ea580c');
            } else if (low.includes('trunk') || low.includes('primary')) {
              map.setPaintProperty(id, 'line-color', '#f59e0b');
            } else if (low.includes('secondary') || low.includes('tertiary') || low.includes('major')) {
              map.setPaintProperty(id, 'line-color', '#fef08a');
            } else if (low.includes('minor') || low.includes('street') || low.includes('service')) {
              map.setPaintProperty(id, 'line-color', '#ffffff');
            }
          } else {
            if (low.includes('casing')) {
              map.setPaintProperty(id, 'line-color', '#02050c');
            } else if (low.includes('motorway')) {
              map.setPaintProperty(id, 'line-color', low.includes('subtle') ? '#38bdf8' : '#60a5fa');
            } else if (low.includes('major') || low.includes('trunk') || low.includes('primary')) {
              map.setPaintProperty(id, 'line-color', low.includes('subtle') ? '#64748b' : '#94a3b8');
            } else if (low.includes('secondary') || low.includes('tertiary')) {
              map.setPaintProperty(id, 'line-color', '#64748b');
            } else if (low.includes('minor') || low.includes('street')) {
              map.setPaintProperty(id, 'line-color', '#3e4f68');
            }
          }
          continue;
        }

        if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
          if (isDay) {
            map.setPaintProperty(id, 'text-color', '#000000');
            map.setPaintProperty(id, 'text-halo-color', '#ffffff');
            map.setPaintProperty(id, 'text-halo-width', 2.2);
          } else {
            map.setPaintProperty(id, 'text-color', '#f1f5f9');
            map.setPaintProperty(id, 'text-halo-color', '#02050c');
            map.setPaintProperty(id, 'text-halo-width', 2.0);
          }
        }
      } catch (_) {}
    }
  }

  function applyMapStyle(style) {
    if (!state.map) return;
    contrastBoostAppliedFor = '';
    state.map.setStyle(style, { diff: false });
    state.map.once('style.load', () => ensureCustomMapLayers());
    state.map.once('idle', () => {
      if (state.map && (!state.map.getSource('route-source') || !state.map.getSource('radars-source'))) {
        ensureCustomMapLayers();
      }
    });
  }

  function ensureCustomMapLayers() {
    const map = state.map;
    if (!map) return;

    try {
      enhanceOsmMapContrast();

      // 1. Active Route GeoJSON source + theme-tuned high-contrast dual-stroke layers
      const isDay = state.theme === 'day' && !state.mapTypeSatellite;
      const casingColor = isDay ? '#001a4d' : '#02101a';
      const lineColor = isDay ? '#0055ff' : '#00e5ff';

      const routeData = state.activeRouteGeoJson || { type: 'FeatureCollection', features: [] };
      if (!map.getSource('route-source')) {
        map.addSource('route-source', { type: 'geojson', data: routeData });
      } else {
        map.getSource('route-source').setData(routeData);
      }

      if (!map.getLayer('route-casing')) {
        map.addLayer({
          id: 'route-casing',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': casingColor, 'line-width': 11, 'line-opacity': 0.88 }
        });
      }
      if (!map.getLayer('route-line')) {
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': lineColor, 'line-width': 6.4, 'line-opacity': 0.98 }
        });
      }

      // 2. OSM Speed Cameras / Radars GeoJSON source + 60fps GPU layers
      const radarData = buildRadarsGeoJson();
      if (!map.getSource('radars-source')) {
        map.addSource('radars-source', { type: 'geojson', data: radarData });
      } else {
        map.getSource('radars-source').setData(radarData);
      }

      const vis = state.radarsEnabled ? 'visible' : 'none';
      if (!map.getLayer('radars-halo')) {
        map.addLayer({
          id: 'radars-halo',
          type: 'circle',
          source: 'radars-source',
          layout: { visibility: vis },
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 10, 14, 15, 17, 19],
            'circle-color': 'rgba(255, 59, 48, 0.28)',
            'circle-blur': 0.35
          }
        });
      }
      if (!map.getLayer('radars-circle')) {
        map.addLayer({
          id: 'radars-circle',
          type: 'circle',
          source: 'radars-source',
          layout: { visibility: vis },
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 7, 14, 10.5, 17, 13],
            'circle-color': ['case', ['get', 'hasLimit'], '#ffffff', '#ff3b30'],
            'circle-stroke-color': ['case', ['get', 'hasLimit'], '#ff3b30', '#ffffff'],
            'circle-stroke-width': ['case', ['get', 'hasLimit'], 3.2, 2.2]
          }
        });
      }
      if (!map.getLayer('radars-label')) {
        map.addLayer({
          id: 'radars-label',
          type: 'symbol',
          source: 'radars-source',
          layout: {
            visibility: vis,
            'text-field': ['get', 'label'],
            'text-font': getActiveStyleFont(),
            'text-size': ['interpolate', ['linear'], ['zoom'], 11, 8.5, 15, 10.5, 17, 12],
            'text-allow-overlap': true,
            'text-ignore-placement': true
          },
          paint: {
            'text-color': ['case', ['get', 'hasLimit'], '#0a0a0a', '#ffffff']
          }
        });
      }
    } catch (_) {
      // Style still transitioning; styledata / style.load will re-invoke cleanly
    }
  }

  function syncRadarsLayer() {
    const map = state.map;
    if (!map || !map.isStyleLoaded()) return;
    if (!map.getSource('radars-source')) {
      ensureCustomMapLayers();
      return;
    }
    map.getSource('radars-source').setData(buildRadarsGeoJson());
    const vis = state.radarsEnabled ? 'visible' : 'none';
    ['radars-halo', 'radars-circle', 'radars-label'].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
    });
  }

  // ---------------- OSM SPEED CAMERAS / RADARS ENGINE ----------------
  function parseMaxSpeed(raw) {
    if (!raw) return 0;
    const m = String(raw).match(/\d+/);
    if (!m) return 0;
    const val = Number(m[0]);
    if (val >= 20 && val <= 160) return val;
    return 0;
  }

  async function fetchSpeedCameras(lat, lng, force = false) {
    if (!state.radarsEnabled || state.radarFetching) return;
    const now = Date.now();
    if (!force && state.lastRadarFetchCenter) {
      const movedKm = haversineKm(state.lastRadarFetchCenter.lat, state.lastRadarFetchCenter.lng, lat, lng);
      if (movedKm < 5 && now - state.lastRadarFetchTime < 600000) return;
      if (now - state.lastRadarFetchTime < 45000) return;
    }

    state.radarFetching = true;
    try {
      const ql = `[out:json][timeout:10];node["highway"="speed_camera"](around:12000,${lat.toFixed(5)},${lng.toFixed(5)});out body 120;`;
      const data = await queryOverpass(ql, 9500);
      if (data && Array.isArray(data.elements)) {
        state.radars = data.elements
          .filter((el) => typeof el.lat === 'number' && typeof el.lon === 'number')
          .map((el) => ({
            id: String(el.id),
            lat: el.lat,
            lng: el.lon,
            maxspeed: parseMaxSpeed(el.tags?.maxspeed),
            name: el.tags?.name || el.tags?.ref || ''
          }));
        state.lastRadarFetchCenter = { lat, lng };
        state.lastRadarFetchTime = Date.now();
        try {
          localStorage.setItem(STORAGE_KEYS.RADAR_CACHE, JSON.stringify({ lat, lng, ts: now, items: state.radars }));
        } catch (_) {}
        syncRadarsLayer();
        evaluateRadarProximity();
      }
    } finally {
      state.radarFetching = false;
    }
  }

  function evaluateRadarProximity() {
    if (!state.radarsEnabled || !state.radars.length || state.lat === null || state.lng === null) {
      if (state.activeRadarAlert) {
        state.activeRadarAlert = null;
        updateDynamicIsland();
      }
      return;
    }

    let closest = null;
    let bestScore = Infinity;

    for (const r of state.radars) {
      const distM = haversineKm(state.lat, state.lng, r.lat, r.lng) * 1000;
      if (distM > 550) continue;

      if (state.speedKmh >= 10 && distM > 140) {
        const brg = bearingDeg(state.lat, state.lng, r.lat, r.lng);
        const diff = Math.abs(shortestAngleDelta(state.displayHeadingDeg, brg));
        if (diff > 75) continue;
      }

      if (distM < bestScore) {
        bestScore = distM;
        closest = { ...r, distM };
      }
    }

    if (!closest) {
      if (state.activeRadarAlert) {
        state.activeRadarAlert = null;
        updateDynamicIsland();
      }
      return;
    }

    const roundedDist = Math.max(10, Math.round(closest.distM / 10) * 10);
    const overLimit = closest.maxspeed
      ? state.speedKmh > closest.maxspeed + 3
      : state.speedKmh > state.speedLimit;
    const level = overLimit || roundedDist <= 180 ? 'danger' : 'warn';
    const text = closest.maxspeed
      ? `RADAR ${roundedDist}m · MÁX ${closest.maxspeed}`
      : `RADAR ${roundedDist}m`;

    state.activeRadarAlert = {
      id: closest.id,
      distM: roundedDist,
      maxspeed: closest.maxspeed,
      level,
      text
    };
    updateDynamicIsland();

    const now = Date.now();
    const lastSpoken = state.radarSpokenAt[closest.id] || 0;
    if (roundedDist <= 450 && state.speedKmh >= 15 && now - lastSpoken > 90000) {
      state.radarSpokenAt[closest.id] = now;
      const limitPhrase = closest.maxspeed ? `, máxima ${closest.maxspeed}` : '';
      speakSpanish(`Atención, radar de velocidad a ${roundedDist} metros${limitPhrase}`);
    }
  }

  function setRadarsEnabled(enabled, notify = true) {
    state.radarsEnabled = Boolean(enabled);
    localStorage.setItem(STORAGE_KEYS.RADARS_ENABLED, String(state.radarsEnabled));
    $('btnRadars')?.classList.toggle('active', state.radarsEnabled);
    syncRadarsLayer();
    if (state.radarsEnabled) {
      const c = getActiveCenter();
      fetchSpeedCameras(c.lat, c.lng, true);
      evaluateRadarProximity();
      if (notify) {
        const countStr = state.radars.length ? `${state.radars.length} cámaras en zona` : 'Buscando radares OSM…';
        showFeedback('Radares activos', countStr, 'ok', 'radar');
      }
    } else {
      state.activeRadarAlert = null;
      updateDynamicIsland();
      if (notify) showFeedback('Radares ocultos', 'Alertas de cámara desactivadas', 'default', 'radar');
    }
  }

  async function initOsmMap() {
    if (state.map) return;
    try {
      await ensureMapLibreLoaded();
    } catch (err) {
      $('mapErrorText').innerHTML = '<strong>No se pudo cargar OpenStreetMap.</strong> Verificá tu conexión a internet.';
      $('btnRetryMap')?.classList.remove('hidden');
      showFeedback('Error de mapa', 'Verificá tu conexión', 'danger', 'warn');
      return;
    }

    const center = getActiveCenter();
    const initPitch = state.mapOrientMode === 'nav3d' ? 58 : 0;
    const initBearing = isMapHeadingUp() ? state.displayHeadingDeg : 0;

    state.map = new maplibregl.Map({
      container: 'mapContainer',
      style: getMapStyle(),
      center: [center.lng, center.lat],
      zoom: 15.6,
      pitch: initPitch,
      bearing: initBearing,
      maxPitch: 65,
      antialias: true,
      attributionControl: false
    });

    state.map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    const motoEl = document.createElement('div');
    motoEl.className = 'moto-map-pin';
    motoEl.innerHTML = `
      <div id="motoNavArrow" class="moto-map-pin-inner">
        <svg viewBox="0 0 32 32" width="32" height="32">
          <polygon points="16,2 28,28 16,22 4,28" fill="#00d4ff" stroke="#000" stroke-width="2.2" stroke-linejoin="round"/>
        </svg>
      </div>`;
    state.motoMarker = new maplibregl.Marker({ element: motoEl, anchor: 'center' })
      .setLngLat([center.lng, center.lat])
      .addTo(state.map);

    state.map.on('style.load', () => {
      state.mapsLoaded = true;
      $('mapPlaceholder')?.classList.add('hidden');
      ensureCustomMapLayers();
    });

    state.map.on('styledata', () => {
      if (state.map && state.map.isStyleLoaded() && (!state.map.getSource('route-source') || !state.map.getSource('radars-source'))) {
        ensureCustomMapLayers();
      }
    });

    state.map.on('load', () => {
      state.mapsLoaded = true;
      $('mapPlaceholder')?.classList.add('hidden');
      const attrib = document.querySelector('.maplibregl-ctrl-attrib');
      if (attrib) {
        attrib.classList.remove('maplibregl-compact-show');
        attrib.removeAttribute('open');
      }
      ensureCustomMapLayers();
      applyMapOrientMode(state.mapOrientMode, false);
      if (state.radarsEnabled) {
        fetchSpeedCameras(center.lat, center.lng, false);
      }
      showFeedback('OpenStreetMap listo', 'Sin API Keys · Radares OSM activos', 'ok', 'nav');
    });

    state.map.on('error', (ev) => {
      if (!state.mapsLoaded && !state.styleFallbackActive && !state.mapTypeSatellite) {
        console.warn('OpenFreeMap style fallback to Carto:', ev?.error);
        state.styleFallbackActive = true;
        applyMapStyle(getMapStyle());
      }
    });

    state.map.on('dragstart', () => {
      if (state.followMoto) {
        state.followMoto = false;
        $('btnRecenter')?.classList.remove('active');
      }
    });

    state.map.on('click', (e) => {
      if (state.searchResults.length) hideSearchResults();
      if (state.radarsEnabled && state.map.getLayer('radars-circle')) {
        const feats = state.map.queryRenderedFeatures(e.point, { layers: ['radars-circle', 'radars-halo'] });
        if (feats && feats.length) {
          const props = feats[0].properties || {};
          const coords = feats[0].geometry?.coordinates;
          const origin = getActiveCenter();
          const distM = coords ? Math.round(haversineKm(origin.lat, origin.lng, coords[1], coords[0]) * 1000) : null;
          const distLabel = distM !== null ? (distM >= 1000 ? `a ${(distM / 1000).toFixed(1)} km` : `a ${distM} m`) : '';
          const title = props.maxspeed ? `Radar · Máx ${props.maxspeed} km/h` : 'Radar de velocidad (OSM)';
          showFeedback(title, [props.name, distLabel].filter(Boolean).join(' · ') || 'Cámara de control', 'warn', 'radar');
        }
      }
    });
  }

  function applyMapOrientMode(mode, notify = true) {
    state.mapOrientMode = mode;
    localStorage.setItem(STORAGE_KEYS.MAP_ORIENT, mode);

    const btn = $('btnNav3D');
    if (btn) {
      if (mode === 'nav3d') {
        btn.textContent = '3D';
        btn.classList.add('active');
      } else if (mode === 'heading2d') {
        btn.textContent = 'R↑';
        btn.classList.add('active');
      } else {
        btn.textContent = 'N↑';
        btn.classList.remove('active');
      }
    }

    if (state.map) {
      const dur = state.reducedMotion ? 0 : 380;
      const anchor = state.lat !== null ? { lat: state.lat, lng: state.lng } : state.fallbackCenter;
      const targetCenter = anchor ? [anchor.lng, anchor.lat] : undefined;
      if (mode === 'nav3d') {
        state.followMoto = true;
        $('btnRecenter')?.classList.add('active');
        state.map.easeTo({
          center: targetCenter,
          zoom: Math.max(state.map.getZoom(), 16.4),
          pitch: 56,
          bearing: state.displayHeadingDeg,
          duration: dur
        });
        state.lastMapHeadingApplied = state.displayHeadingDeg;
      } else if (mode === 'heading2d') {
        state.followMoto = true;
        $('btnRecenter')?.classList.add('active');
        state.map.easeTo({
          center: targetCenter,
          pitch: 0,
          bearing: state.displayHeadingDeg,
          duration: dur
        });
        state.lastMapHeadingApplied = state.displayHeadingDeg;
      } else {
        state.map.easeTo({ pitch: 0, bearing: 0, duration: dur });
        state.lastMapHeadingApplied = 0;
      }
    }

    updateMotoArrowRotation();

    if (notify) {
      if (mode === 'nav3d') showFeedback('Mapa 3D Rumbo', 'Perspectiva inclinada siguiendo giro', 'ok', 'nav');
      else if (mode === 'heading2d') showFeedback('Mapa 2D Rumbo', 'Gira según tu dirección (fluido)', 'ok', 'nav');
      else showFeedback('Mapa 2D Norte', 'Norte siempre arriba', 'default', 'nav');
    }
  }

  function updateMotoArrowRotation() {
    const pin = document.getElementById('motoNavArrow');
    if (!pin) return;
    const deg = isMapHeadingUp() ? 0 : state.displayHeadingDeg;
    pin.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  }

  function updateMapPosition() {
    if (!state.mapsLoaded || !state.map || state.lat === null) return;
    const lngLat = [state.lng, state.lat];
    if (state.motoMarker) state.motoMarker.setLngLat(lngLat);
    updateMotoArrowRotation();
    if (state.followMoto) {
      if (state.reducedMotion) {
        state.map.jumpTo({ center: lngLat });
      } else {
        state.map.easeTo({ center: lngLat, duration: 280 });
      }
      applyMapHeadingSmooth(false);
    }
  }

  function maneuverSvg(maneuver) {
    const m = String(maneuver || '').toUpperCase();
    if (m.includes('UTURN')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
    }
    if (m.includes('LEFT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>';
    }
    if (m.includes('RIGHT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>';
    }
    if (m.includes('ROUNDABOUT') || m.includes('ROTARY')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 7V3m0 0l-2.5 2.5M12 3l2.5 2.5"/><path d="M12 21v-4"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  }

  function formatOsrmStepSpanish(step, destLabel) {
    const type = step.maneuver?.type || '';
    const mod = step.maneuver?.modifier || '';
    const road = step.name ? ` por ${step.name}` : '';

    if (type === 'arrive') return `Llegaste a ${destLabel}`;
    if (type === 'roundabout' || type === 'rotary') {
      const exit = step.maneuver?.exit ? `tomá la ${step.maneuver.exit}ª salida` : 'continuá';
      return `En la rotonda, ${exit}${road}`;
    }
    if (mod.includes('uturn')) return `Girá en U${road}`;
    if (type === 'on ramp' || type === 'off ramp') {
      const side = mod.includes('left') ? 'a la izquierda' : mod.includes('right') ? 'a la derecha' : '';
      return `Tomá la salida ${side}${road}`.replace(/\s+/g, ' ').trim();
    }
    if (type === 'fork') {
      const side = mod.includes('left') ? 'la izquierda' : 'la derecha';
      return `Mantenete a ${side}${road}`;
    }
    if (type === 'merge') return `Incorporáte${road}`;
    if (mod === 'slight left') return `Mantenete a la izquierda${road}`;
    if (mod === 'slight right') return `Mantenete a la derecha${road}`;
    if (mod.includes('left')) return `Girá a la izquierda${road}`;
    if (mod.includes('right')) return `Girá a la derecha${road}`;
    if (type === 'depart') return `Iniciá el recorrido${road}`;
    return `Seguí recto${road}`;
  }

  function startActiveNavigation(speakNow = true) {
    const ar = state.activeRoute;
    if (!ar) return;
    ar.navStarted = true;
    $('routeFooter')?.classList.add('hidden');
    $('mapWeatherHud')?.classList.remove('shifted-up');

    const km = (ar.totalMeters / 1000).toFixed(1);
    const mins = Math.max(1, Math.round(ar.totalMs / 60000));
    $('navEtaBadge').textContent = `${mins} min · ${km} km · ${ar.etaStr || '--:--'}`;

    applyMapOrientMode('nav3d', false);
    showFeedback('Navegación 3D activa', `Llegada ${ar.etaStr || '--:--'} · Voz en español`, 'ok', 'nav');

    if (speakNow && ar.steps?.[ar.stepIndex]) {
      const step = ar.steps[ar.stepIndex];
      ar.lastSpokenStep = ar.stepIndex;
      const d = step.distanceMeters || 0;
      const distPhrase = d >= 1000
        ? `En ${(d / 1000).toFixed(1)} kilómetros, `
        : d >= 30
        ? `En ${Math.round(d / 10) * 10} metros, `
        : '';
      speakSpanish(`Iniciando recorrido. ${distPhrase}${step.instruction}`);
    }
  }

  function updateActiveNavigation() {
    const ar = state.activeRoute;
    if (!ar || !ar.steps.length || state.lat === null) return;

    // Auto-dismiss "Iniciar 3D" banner once the bike starts rolling
    if (!ar.navStarted && state.speedKmh >= 10) {
      startActiveNavigation(true);
    }

    let step = ar.steps[ar.stepIndex];
    if (!step) return;

    const distToStepEndM = haversineKm(state.lat, state.lng, step.endLat, step.endLng) * 1000;

    if (distToStepEndM < 35 && ar.stepIndex < ar.steps.length - 1) {
      ar.stepIndex += 1;
      step = ar.steps[ar.stepIndex];
    }

    const activeDistM = haversineKm(state.lat, state.lng, step.endLat, step.endLng) * 1000;
    const fmtDist = activeDistM >= 1000
      ? `En ${(activeDistM / 1000).toFixed(1)} km`
      : `En ${Math.max(10, Math.round(activeDistM / 10) * 10)} m`;

    $('navStepDist').textContent = fmtDist;
    $('navInstruction').textContent = step.instruction;
    $('navManeuverIcon').innerHTML = maneuverSvg(step.maneuver);
    $('navTurnCard')?.classList.toggle('turn-soon', activeDistM <= 120);

    // Dynamically update total remaining distance & ETA
    let remMeters = activeDistM;
    for (let i = ar.stepIndex + 1; i < ar.steps.length; i++) {
      remMeters += ar.steps[i].distanceMeters || 0;
    }
    const avgMsPerM = ar.totalMeters > 0 ? ar.totalMs / ar.totalMeters : 100;
    const remMs = Math.max(60000, remMeters * avgMsPerM);
    const remKm = (remMeters / 1000).toFixed(1);
    const remMins = Math.max(1, Math.round(remMs / 60000));
    const etaStr = new Date(Date.now() + remMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

    $('routeRemDist').textContent = `${remKm} km`;
    $('routeRemTime').textContent = `${remMins} min`;
    $('navEtaBadge').textContent = ar.navStarted ? `${remMins} min · ${remKm} km · ${etaStr}` : `Llegada ${etaStr}`;
    ar.etaStr = etaStr;
    updateSpeedContextChip(etaStr);

    // 2-stage natural GPS voice guidance (advance notice + 85m final turn call)
    const spokenDist = activeDistM >= 1000
      ? `En ${(activeDistM / 1000).toFixed(1)} kilómetros`
      : `En ${Math.max(20, Math.round(activeDistM / 10) * 10)} metros`;

    if (ar.lastSpokenStep !== ar.stepIndex && (activeDistM <= 350 || ar.stepIndex === 0)) {
      ar.lastSpokenStep = ar.stepIndex;
      speakSpanish(`${spokenDist}, ${step.instruction}`);
    } else if (ar.lastFinalSpokenStep !== ar.stepIndex && activeDistM <= 85 && activeDistM >= 15) {
      ar.lastFinalSpokenStep = ar.stepIndex;
      speakSpanish(`${spokenDist}, ${step.instruction}`);
    }
  }

  function clearPoiMarkers() {
    state.poiMarkers.forEach((m) => m.remove());
    state.poiMarkers = [];
  }

  // 100% OpenStreetMap Turn-by-Turn Routing via OSRM (zero API key)
  async function computeMotoRoute(destinationLatLng, destLabel) {
    const destLat = typeof destinationLatLng.lat === 'function' ? destinationLatLng.lat() : destinationLatLng.lat;
    const destLng = typeof destinationLatLng.lng === 'function' ? destinationLatLng.lng() : destinationLatLng.lng;
    const origin = getActiveCenter();

    clearRoute();
    hideSearchResults();
    clearPoiMarkers();
    showFeedback('Calculando ruta', destLabel, 'default', 'nav');

    let pathLngLat = [];
    let totalMeters = 0;
    let totalMs = 0;
    let steps = [];

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const route = data.routes?.[0];
        if (route && Array.isArray(route.geometry?.coordinates)) {
          pathLngLat = route.geometry.coordinates;
          totalMeters = route.distance || 0;
          totalMs = (route.duration || 60) * 1000;
          const rawSteps = route.legs?.[0]?.steps || [];
          steps = rawSteps.map((s) => {
            const loc = s.maneuver?.location || [destLng, destLat];
            return {
              instruction: formatOsrmStepSpanish(s, destLabel),
              maneuver: `${s.maneuver?.type || ''} ${s.maneuver?.modifier || ''}`.toUpperCase(),
              distanceMeters: Math.round(s.distance || 0),
              endLat: loc[1],
              endLng: loc[0]
            };
          });
        }
      }
    } catch (err) {
      console.warn('OSRM routing error:', err);
    }

    if (!pathLngLat.length) {
      showFeedback('No se encontró ruta', 'Verificá tu conexión a internet', 'danger', 'warn');
      return;
    }

    if (!steps.length) {
      steps = [{ instruction: `Rumbo a ${destLabel}`, maneuver: 'STRAIGHT', distanceMeters: totalMeters, endLat: destLat, endLng: destLng }];
    }

    state.activeRouteGeoJson = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: pathLngLat }, properties: {} }]
    };

    if (state.map) {
      if (state.map.isStyleLoaded()) {
        ensureCustomMapLayers();
      }
      const destEl = document.createElement('div');
      destEl.className = 'dest-map-pin';
      destEl.title = destLabel;
      state.destMarker = new maplibregl.Marker({ element: destEl, anchor: 'bottom' })
        .setLngLat([destLng, destLat])
        .addTo(state.map);

      const bounds = new maplibregl.LngLatBounds();
      pathLngLat.forEach((pt) => bounds.extend(pt));
      state.map.fitBounds(bounds, {
        padding: { top: 118, bottom: 78, left: 30, right: 64 },
        duration: state.reducedMotion ? 0 : 480
      });
    }

    const km = (totalMeters / 1000).toFixed(1);
    const mins = Math.max(1, Math.round(totalMs / 60000));
    const etaStr = new Date(Date.now() + totalMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

    state.activeRoute = {
      steps,
      stepIndex: 0,
      destLatLng: { lat: destLat, lng: destLng },
      destLabel,
      totalMeters,
      totalMs,
      etaStr,
      navStarted: false,
      lastSpokenStep: -1,
      lastFinalSpokenStep: -1
    };

    $('routeRemTime').textContent = `${mins} min`;
    $('routeRemDist').textContent = `${km} km`;
    $('routeModeTag').textContent = 'OSM';
    $('navEtaBadge').textContent = `Llegada ${etaStr}`;
    updateSpeedContextChip(etaStr);

    const first = steps[0];
    $('navInstruction').textContent = first.instruction;
    $('navStepDist').textContent = first.distanceMeters >= 1000
      ? `En ${(first.distanceMeters / 1000).toFixed(1)} km`
      : first.distanceMeters > 0
      ? `En ${first.distanceMeters} m`
      : `${km} km`;
    $('navManeuverIcon').innerHTML = maneuverSvg(first.maneuver);
    $('navTurnCard')?.classList.toggle('turn-soon', first.distanceMeters > 0 && first.distanceMeters <= 120);

    $('mapSearchOverlay').classList.add('hidden');
    $('routeFooter').classList.remove('hidden');
    $('mapWeatherHud').classList.add('shifted-up');

    updateDynamicIsland();
    showFeedback(`Ruta lista (${km} km)`, `Llegada ${etaStr} · Tocá Iniciar 3D`, 'ok', 'nav');
  }

  function clearRoute() {
    state.activeRouteGeoJson = null;
    if (state.map && state.map.getSource('route-source')) {
      state.map.getSource('route-source').setData({ type: 'FeatureCollection', features: [] });
    }
    if (state.destMarker) {
      state.destMarker.remove();
      state.destMarker = null;
    }
    state.activeRoute = null;
    stopSpeech();
    $('routeFooter').classList.add('hidden');
    $('mapSearchOverlay').classList.remove('hidden');
    $('mapWeatherHud').classList.remove('shifted-up');
    updateSpeedContextChip();
    updateDynamicIsland();
    if (state.mapOrientMode === 'nav3d') applyMapOrientMode('heading2d', false);
  }

  // 100% OpenStreetMap POI Search via Multi-Mirror Overpass (Nafta / Café / Taller)
  async function searchNearbyPOI(type) {
    const labels = { gas_station: 'Estaciones de servicio', cafe: 'Cafés cercanos', car_repair: 'Talleres cercanos' };
    const badges = { gas_station: 'N', cafe: 'C', car_repair: 'T' };
    const titleLabel = labels[type] || 'Lugares cercanos';
    const center = getActiveCenter();

    const panel = $('searchResultsPanel');
    if (panel) {
      panel.innerHTML = `<div class="search-status-row">Buscando ${titleLabel.toLowerCase()}…</div>`;
      panel.classList.remove('hidden');
    }

    const osmTag =
      type === 'gas_station'
        ? '["amenity"="fuel"]'
        : type === 'cafe'
        ? '["amenity"="cafe"]'
        : '["shop"~"car_repair|motorcycle_repair|motorcycle"]';

    const ql = `[out:json][timeout:10];(node${osmTag}(around:6000,${center.lat.toFixed(5)},${center.lng.toFixed(5)});way${osmTag}(around:6000,${center.lat.toFixed(5)},${center.lng.toFixed(5)}););out center 14;`;
    const data = await queryOverpass(ql, 9500);

    let places = [];
    if (data && Array.isArray(data.elements)) {
      places = data.elements
        .map((el) => {
          const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
          const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
          if (typeof lat !== 'number' || typeof lng !== 'number') return null;
          return {
            name: el.tags?.name || el.tags?.brand || titleLabel,
            address: [el.tags?.['addr:street'], el.tags?.['addr:housenumber']].filter(Boolean).join(' ') || el.tags?.brand || 'Cerca de tu ruta',
            lat,
            lng
          };
        })
        .filter(Boolean)
        .sort((a, b) => haversineKm(center.lat, center.lng, a.lat, a.lng) - haversineKm(center.lat, center.lng, b.lat, b.lng))
        .slice(0, 6);
    }

    clearPoiMarkers();
    if (places.length && state.map && window.maplibregl) {
      places.forEach((pl) => {
        const el = document.createElement('div');
        el.className = 'poi-map-pin';
        el.textContent = badges[type] || '•';
        el.title = pl.name;
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          computeMotoRoute({ lat: pl.lat, lng: pl.lng }, pl.name);
        });
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([pl.lng, pl.lat])
          .addTo(state.map);
        state.poiMarkers.push(marker);
      });
    }

    renderSearchResults(places, titleLabel);
  }

  // ---------------- THEME SYNC (UI + MAPLIBRE OSM STYLE) ----------------
  function applyTheme(theme, updateMapStyle = false) {
    state.theme = theme;
    document.body.classList.toggle('theme-day', theme === 'day');
    document.body.classList.toggle('theme-night', theme !== 'day');
    localStorage.setItem(STORAGE_KEYS.THEME, theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'day' ? '#ebeff5' : '#000000');

    const themeLbl = $('themeLabel');
    if (themeLbl) themeLbl.textContent = theme === 'day' ? 'Noche' : 'Día';

    $('themeIcon').innerHTML =
      theme === 'day'
        ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
        : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';

    if (updateMapStyle && state.map && !state.mapTypeSatellite) {
      applyMapStyle(getMapStyle());
    }
  }

  // ---------------- SETTINGS SHEET OPEN / CLOSE ----------------
  let pendingUnit = state.unit;
  let pendingHeadingMode = state.headingMode;
  let settingsSnapshot = null;

  function openSettingsModal() {
    pendingUnit = state.unit;
    pendingHeadingMode = state.headingMode;
    settingsSnapshot = {
      glassTint: state.glassTint,
      accent: state.accent,
      reducedMotion: state.reducedMotion
    };
    if ($('radarsToggle')) $('radarsToggle').checked = state.radarsEnabled;
    $('speedLimitInput').value = state.speedLimit;
    $('fuelRangeInput').value = state.fuelRangeKm;
    $('odoInput').value = state.odoKm.toFixed(1);
    $('autoRideToggle').checked = state.autoRideMode;
    $('glassTintSlider').value = String(state.glassTint);
    $('reduceMotionToggle').checked = state.reducedMotion;

    updateSegmentedUI('unitSegmented', 'unit', pendingUnit);
    updateSegmentedUI('headingSegmented', 'heading', pendingHeadingMode);
    updateSensorStatusHint();
    applyGlassAppearance();

    const modal = $('settingsModal');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeSettingsModal(revertPreview = true) {
    if (revertPreview && settingsSnapshot) {
      state.glassTint = settingsSnapshot.glassTint;
      state.accent = settingsSnapshot.accent;
      state.reducedMotion = settingsSnapshot.reducedMotion;
      applyGlassAppearance();
    }
    settingsSnapshot = null;
    const modal = $('settingsModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  // ---------------- EVENTS ----------------
  function bindEvents() {
    applyTheme(state.theme, false);
    applyGlassAppearance();
    applyMapOrientMode(state.mapOrientMode, false);
    $('btnRadars')?.classList.toggle('active', state.radarsEnabled);

    $('btnTheme').addEventListener('click', () => {
      const next = state.theme === 'night' ? 'day' : 'night';
      applyTheme(next, true);
      showFeedback(next === 'day' ? 'Tema Día' : 'Tema Noche', 'Superficie Liquid Glass adaptada', 'default', 'theme');
    });

    $('btnSos').addEventListener('click', async () => {
      if (state.lat === null) {
        showFeedback('Sin señal GPS', 'Esperando ubicación actual', 'warn', 'sos');
        return;
      }
      const link = `https://www.openstreetmap.org/?mlat=${state.lat.toFixed(6)}&mlon=${state.lng.toFixed(6)}#map=17/${state.lat.toFixed(6)}/${state.lng.toFixed(6)}`;
      const text = `Ubicación MotoCockpit: ${link}`;
      if (window.AndroidCockpit && typeof window.AndroidCockpit.share === 'function') {
        window.AndroidCockpit.share('Ubicación SOS MotoCockpit', text);
        return;
      }
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Mi ubicación', text, url: link });
          return;
        } catch (_) {}
      }
      navigator.clipboard?.writeText(text);
      showFeedback('Ubicación SOS copiada', 'Lista para compartir', 'danger', 'sos');
    });

    $('btnCompassPerm').addEventListener('click', onHeadingPillClick);

    // Morphing Liquid Search + Live Debounced Search + Enter/Ir
    $('btnToggleSearch').addEventListener('click', () => setSearchOpen(!state.searchOpen));
    $('btnCloseSearch').addEventListener('click', () => setSearchOpen(false));

    let searchDebounce = null;
    const searchInput = $('fallbackSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounce);
        const val = searchInput.value.trim();
        if (val.length < 2) {
          hideSearchResults();
          return;
        }
        searchDebounce = setTimeout(() => searchPlacesByQuery(val, false), 320);
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          clearTimeout(searchDebounce);
          if (state.searchResults.length) {
            const top = state.searchResults[0];
            setSearchOpen(false);
            computeMotoRoute({ lat: top.lat, lng: top.lng }, top.name);
          } else {
            searchPlacesByQuery(searchInput.value, true);
          }
        }
      });
    }

    $('btnSearchFallback').addEventListener('click', () => {
      clearTimeout(searchDebounce);
      const q = searchInput ? searchInput.value.trim() : '';
      if (!q) {
        searchInput?.focus();
        return;
      }
      if (state.searchResults.length) {
        const top = state.searchResults[0];
        setSearchOpen(false);
        computeMotoRoute({ lat: top.lat, lng: top.lng }, top.name);
      } else {
        searchPlacesByQuery(q, true);
      }
    });

    // Tapping a result in the unclipped Liquid Glass results panel
    $('searchResultsPanel').addEventListener('click', (e) => {
      if (e.target.closest('[data-close-results]')) {
        hideSearchResults();
        return;
      }
      const itemEl = e.target.closest('[data-result-idx]');
      if (!itemEl) return;
      const idx = Number(itemEl.dataset.resultIdx);
      const picked = state.searchResults[idx];
      if (!picked) return;
      setSearchOpen(false);
      computeMotoRoute({ lat: picked.lat, lng: picked.lng }, picked.name);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('settingsModal').classList.contains('open')) closeSettingsModal(true);
        else if (state.searchOpen) setSearchOpen(false);
        else hideSearchResults();
      }
    });

    $('btnCalibrateLean').addEventListener('click', () => {
      state.leanZero = state.rawLeanDeg;
      state.maxLeanDeg = 0;
      localStorage.setItem(STORAGE_KEYS.LEAN_ZERO, String(state.leanZero));
      const peakEl = $('leanPeakTag');
      if (peakEl) peakEl.textContent = '0°';
      renderLeanVisual(0);
      showFeedback('Inclinómetro a 0°', 'Memoria máx reiniciada', 'ok', 'check');
    });

    $('btnQuickLimit')?.addEventListener('click', () => {
      const presetsKmh = [60, 80, 100, 110, 130];
      const next = presetsKmh.find((p) => p > state.speedLimit) || presetsKmh[0];
      state.speedLimit = next;
      localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(next));
      renderTelemetry();
      const factor = state.unit === 'mph' ? 0.621371 : 1;
      const unitLbl = state.unit === 'mph' ? 'mph' : 'km/h';
      showFeedback(`Límite ${Math.round(next * factor)} ${unitLbl}`, 'Alerta visual actualizada', 'default', 'check');
    });

    $('btnResetMaxSpeed')?.addEventListener('click', () => {
      state.maxSpeedKmh = 0;
      renderTelemetry();
      showFeedback('Máxima reiniciada', 'Nuevo registro desde 0', 'default', 'check');
    });

    attachLongPress($('tripACell'), () => {
      state.tripA = { distKm: 0, movingSec: 0 };
      saveTrips();
      renderTelemetry();
      showFeedback('Trip A reiniciado', 'Autonomía restablecida al 100%', 'ok', 'fuel');
    });

    attachLongPress($('tripBCell'), () => {
      state.tripB = { distKm: 0, movingSec: 0 };
      saveTrips();
      renderTelemetry();
      showFeedback('Trip B reiniciado', 'Parcial en 0.0', 'ok', 'check');
    });

    $('fuelBarWrap').addEventListener('click', () => searchNearbyPOI('gas_station'));

    $('btnZoomIn').addEventListener('click', () => {
      if (state.map) state.map.zoomIn({ duration: state.reducedMotion ? 0 : 220 });
    });
    $('btnZoomOut').addEventListener('click', () => {
      if (state.map) state.map.zoomOut({ duration: state.reducedMotion ? 0 : 220 });
    });

    $('btnNav3D').addEventListener('click', () => {
      const next =
        state.mapOrientMode === 'heading2d'
          ? 'nav3d'
          : state.mapOrientMode === 'nav3d'
          ? 'north'
          : 'heading2d';
      applyMapOrientMode(next, true);
    });

    $('btnStartNav').addEventListener('click', () => {
      startActiveNavigation(true);
    });

    $('btnWindOverlay').addEventListener('click', () => {
      state.windOverlayEnabled = !state.windOverlayEnabled;
      $('btnWindOverlay').classList.toggle('active', state.windOverlayEnabled);
      $('mapWeatherHud').classList.toggle('hidden', !state.windOverlayEnabled);
      showFeedback(
        state.windOverlayEnabled ? 'Capa de viento' : 'Viento oculto',
        state.windOverlayEnabled ? 'HUD y partículas activos' : 'Mapa limpio',
        'default',
        'wind'
      );
    });

    $('btnOpenNativeMaps').addEventListener('click', () => {
      if (!state.activeRoute?.destLatLng) return;
      const { lat, lng } = state.activeRoute.destLatLng;
      const label = encodeURIComponent(state.activeRoute.destLabel || 'Destino');
      if (state.nativeSensors) {
        window.open(`geo:${lat},${lng}?q=${lat},${lng}(${label})`, '_blank', 'noopener');
        return;
      }
      const origin = getActiveCenter();
      window.open(
        `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin.lat}%2C${origin.lng}%3B${lat}%2C${lng}`,
        '_blank',
        'noopener'
      );
    });

    $('btnVoiceToggle').addEventListener('click', () => {
      state.voiceEnabled = !state.voiceEnabled;
      $('btnVoiceToggle').classList.toggle('active', state.voiceEnabled);
      if (!state.voiceEnabled) {
        stopSpeech();
      } else {
        speakSpanish('Guía por voz activada');
      }
      showFeedback(
        state.voiceEnabled ? 'Voz activada' : 'Silencio',
        state.voiceEnabled ? 'Indicaciones en español' : 'Guía solo visual',
        state.voiceEnabled ? 'ok' : 'warn',
        state.voiceEnabled ? 'voice' : 'voiceOff'
      );
    });

    $('btnRecenter').addEventListener('click', () => {
      state.followMoto = !state.followMoto;
      $('btnRecenter').classList.toggle('active', state.followMoto);
      if (state.followMoto) {
        updateMapPosition();
        applyMapHeadingSmooth(true);
      }
      showFeedback(
        state.followMoto ? 'Siguiendo moto' : 'Mapa libre',
        state.followMoto ? 'Centrado y rumbo activos' : 'Desplazamiento manual',
        'default',
        'nav'
      );
    });

    $('btnRadars')?.addEventListener('click', () => {
      setRadarsEnabled(!state.radarsEnabled, true);
    });

    $('btnMapType').addEventListener('click', () => {
      if (!state.map) return;
      state.mapTypeSatellite = !state.mapTypeSatellite;
      applyMapStyle(getMapStyle());
      $('btnMapType').classList.toggle('active', state.mapTypeSatellite);
      showFeedback(
        state.mapTypeSatellite ? 'Vista Satélite' : 'Mapa Vectorial',
        state.mapTypeSatellite ? 'Esri Satélite + calles' : 'OpenStreetMap 3D',
        'default',
        'nav'
      );
    });

    $('btnRetryMap')?.addEventListener('click', () => {
      $('btnRetryMap').classList.add('hidden');
      $('mapErrorText').innerHTML = 'Cargando mapa vectorial <strong>OpenStreetMap</strong> sin API Keys…';
      initOsmMap();
    });

    $('btnClearRoute').addEventListener('click', clearRoute);

    document.querySelectorAll('.poi-chip').forEach((btn) => {
      btn.addEventListener('click', () => searchNearbyPOI(btn.dataset.poi));
    });

    // Settings Sheet Controls
    $('btnSettings').addEventListener('click', openSettingsModal);
    $('btnCloseSettings').addEventListener('click', () => closeSettingsModal(true));
    $('btnCancelSettings').addEventListener('click', () => closeSettingsModal(true));
    $('settingsModal').addEventListener('click', (e) => {
      if (e.target === $('settingsModal')) closeSettingsModal(true);
    });

    $('unitSegmented').addEventListener('click', (e) => {
      const opt = e.target.closest('.seg-opt');
      if (!opt) return;
      pendingUnit = opt.dataset.unit;
      updateSegmentedUI('unitSegmented', 'unit', pendingUnit);
    });

    $('headingSegmented').addEventListener('click', (e) => {
      const opt = e.target.closest('.seg-opt');
      if (!opt) return;
      pendingHeadingMode = opt.dataset.heading;
      updateSegmentedUI('headingSegmented', 'heading', pendingHeadingMode);
    });

    $('glassTintSlider').addEventListener('input', (e) => {
      state.glassTint = Number(e.target.value);
      applyGlassAppearance();
    });

    document.querySelectorAll('.accent-swatches .swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.accent = btn.dataset.accent;
        applyGlassAppearance();
      });
    });

    $('reduceMotionToggle').addEventListener('change', (e) => {
      state.reducedMotion = e.target.checked;
      applyGlassAppearance();
    });

    $('btnSaveSettings').addEventListener('click', () => {
      const saveBtn = $('btnSaveSettings');
      saveBtn.classList.add('loading');

      setTimeout(() => {
        const nextRadars = $('radarsToggle') ? $('radarsToggle').checked : state.radarsEnabled;
        state.unit = pendingUnit;
        state.headingMode = pendingHeadingMode;
        if (state.headingMode === 'gps') state.headingSource = 'GPS';
        state.speedLimit = Number($('speedLimitInput').value || 110);
        state.fuelRangeKm = Number($('fuelRangeInput').value || 260);
        state.odoKm = Number($('odoInput').value || 0);
        state.autoRideMode = $('autoRideToggle').checked;
        state.glassTint = Number($('glassTintSlider').value || 78);
        state.reducedMotion = $('reduceMotionToggle').checked;

        localStorage.setItem(STORAGE_KEYS.UNIT, state.unit);
        localStorage.setItem(STORAGE_KEYS.HEADING_MODE, state.headingMode);
        localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(state.speedLimit));
        localStorage.setItem(STORAGE_KEYS.FUEL_RANGE, String(state.fuelRangeKm));
        localStorage.setItem(STORAGE_KEYS.AUTO_RIDE, String(state.autoRideMode));
        localStorage.setItem(STORAGE_KEYS.GLASS_TINT, String(state.glassTint));
        localStorage.setItem(STORAGE_KEYS.ACCENT, state.accent);
        localStorage.setItem(STORAGE_KEYS.REDUCED_MOTION, String(state.reducedMotion));

        if (nextRadars !== state.radarsEnabled) {
          setRadarsEnabled(nextRadars, false);
        }

        saveTrips();
        applyGlassAppearance();
        renderTelemetry();

        saveBtn.classList.remove('loading');
        closeSettingsModal(false);
        showFeedback('Ajustes guardados', 'Tablero actualizado', 'ok', 'check');
      }, state.reducedMotion ? 30 : 240);
    });

    document.addEventListener('pointerdown', requestWakeLockSilent, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) requestWakeLockSilent();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    startClock();
    initBattery();
    bindEvents();
    initWindMapCanvas();
    initWebSensors();
    startGeolocation();
    startSmoothTelemetryLoop();
    renderTelemetry();

    // Immediately preload weather/wind & OpenStreetMap vector map (zero API keys)
    const initCenter = getActiveCenter();
    fetchWeather(initCenter.lat, initCenter.lng);
    initOsmMap();
  });
})();
