// MotoCockpit Pro TFT v15 — Liquid Glass + Bulletproof Search, Turn-by-Turn & Wind/Heading Fusion
// - Unclipped Liquid Glass Search & POI Engine: Google Places v1 REST + Photon/Overpass automatic fallback
// - Turn-by-Turn Navigation Engine: Google Routes v2 REST (TWO_WHEELER -> DRIVE) + OSRM Spanish fallback
// - Precision Heading & Wind Orientation: 3D tilt-compensated compass (for phones with magnetometer) +
//   high-sensitivity GPS displacement heading (for Moto G05 without magnetometer/gyro) + live map heading sync
// - Cached last location weather preload so wind radar & streamlines activate immediately

(() => {
  'use strict';

  const STORAGE_KEYS = {
    API_KEY: 'moto_gmaps_key',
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
    LAST_POS: 'moto_last_pos'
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
    sos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
  };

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

  const DEFAULT_API_KEY = 'AIzaSyDHAvZiSjX-5-fOo8U00-wiYuCFT119bTU';
  const sensorCaps = detectSensorCaps();
  const savedLastPos = loadLastPos();

  const state = {
    apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY) || DEFAULT_API_KEY,
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) || 'kmh',
    headingMode: localStorage.getItem(STORAGE_KEYS.HEADING_MODE) || 'auto',
    mapOrientMode: localStorage.getItem(STORAGE_KEYS.MAP_ORIENT) || 'heading2d',
    speedLimit: Number(localStorage.getItem(STORAGE_KEYS.SPEED_LIMIT) || 110),
    fuelRangeKm: Number(localStorage.getItem(STORAGE_KEYS.FUEL_RANGE) || 260),
    autoRideMode: localStorage.getItem(STORAGE_KEYS.AUTO_RIDE) !== 'false',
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

    map: null,
    motoMarker: null,
    trafficLayer: null,
    trafficEnabled: false,
    mapTypeSatellite: false,
    routePolylines: [],
    poiMarkers: [],
    destMarker: null,
    mapsLoaded: false,
    mapsBootstrapped: false,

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
      if (c) return { lat: c.lat(), lng: c.lng() };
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

  // Dual-engine destination search: Google Places Text Search v1 -> Photon OSM fallback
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

    // 1. Primary: Google Places API v1 Text Search
    if (state.apiKey) {
      try {
        const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': state.apiKey,
            'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location'
          },
          body: JSON.stringify({
            textQuery: clean,
            languageCode: 'es',
            maxResultCount: 5,
            locationBias: {
              circle: {
                center: { latitude: center.lat, longitude: center.lng },
                radius: 25000.0
              }
            }
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.places) && data.places.length) {
            results = data.places
              .filter((p) => p.location && typeof p.location.latitude === 'number')
              .map((p) => ({
                name: p.displayName?.text || p.formattedAddress || clean,
                address: p.formattedAddress || '',
                lat: p.location.latitude,
                lng: p.location.longitude
              }));
          }
        }
      } catch (err) {
        console.warn('Google Places search fallback:', err);
      }
    }

    // 2. Automatic Fallback: Photon (OpenStreetMap, zero key needed)
    if (!results.length) {
      try {
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&lat=${center.lat.toFixed(5)}&lon=${center.lng.toFixed(5)}&limit=5`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.features)) {
            results = data.features
              .filter((f) => Array.isArray(f.geometry?.coordinates))
              .map((f) => {
                const pr = f.properties || {};
                const title = pr.name || [pr.street, pr.housenumber].filter(Boolean).join(' ') || clean;
                const addr = [pr.street, pr.district || pr.locality, pr.city, pr.state]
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
    }

    if (seq !== state.searchReqSeq) return; // Stale response

    if (autoSelectTop && results.length) {
      const top = results[0];
      setSearchOpen(false);
      computeMotoRoute({ lat: top.lat, lng: top.lng }, top.name);
      return;
    }

    renderSearchResults(results, 'Destinos sugeridos');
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

  function speakSpanish(text) {
    if (!state.voiceEnabled || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-ES';
      u.rate = 1.05;
      u.onstart = () => setIslandSpeaking(true);
      u.onend = () => setIslandSpeaking(false);
      u.onerror = () => setIslandSpeaking(false);
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  window.gm_authFailure = () => {
    state.mapsLoaded = false;
    $('mapPlaceholder').classList.remove('hidden');
    $('mapErrorText').innerHTML =
      '<strong>Google Maps rechazó la API Key.</strong> Verificá que <em>Maps JavaScript API</em> esté activa o usá una Maps Demo Key.';
    showFeedback('API Key rechazada', 'Verificá Google Maps JS API', 'danger', 'warn');
  };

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

    if (now - state.lastWeatherFetch > 180000) {
      fetchWeather(latitude, longitude);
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
    const mapHeading = state.mapsLoaded && state.map
      ? normalizeDeg(state.map.getHeading() || 0)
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
      state.map.setHeading(state.displayHeadingDeg);
    }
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

      const ratio = Math.min(1, state.displaySpeedKmh / 200);
      const arc = $('speedArcFill');
      if (arc) arc.style.strokeDashoffset = (270.2 * (1 - ratio)).toFixed(1);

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
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const limEl = $('speedLimitVal');
    if (limEl) limEl.textContent = String(Math.round(state.speedLimit * factor));

    const tick = $('speedLimitTick');
    if (tick) {
      const ratio = Math.max(0.05, Math.min(0.98, state.speedLimit / 200));
      const theta = Math.PI * (1 - ratio);
      const x1 = 110 + 76 * Math.cos(theta);
      const y1 = 114 - 76 * Math.sin(theta);
      const x2 = 110 + 96 * Math.cos(theta);
      const y2 = 114 - 96 * Math.sin(theta);
      tick.setAttribute('x1', x1.toFixed(1));
      tick.setAttribute('y1', y1.toFixed(1));
      tick.setAttribute('x2', x2.toFixed(1));
      tick.setAttribute('y2', y2.toFixed(1));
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

  // ---------------- GOOGLE MAPS BOOTSTRAP + POLYLINE DECODER + ROUTING ----------------
  function decodePolyline(encoded) {
    const path = [];
    let index = 0;
    let lat = 0;
    let lng = 0;
    while (index < encoded.length) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lat += result & 1 ? ~(result >> 1) : result >> 1;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lng += result & 1 ? ~(result >> 1) : result >> 1;

      path.push({ lat: lat / 1e5, lng: lng / 1e5 });
    }
    return path;
  }

  function bootstrapGoogleMaps(apiKey) {
    if (state.mapsBootstrapped) return;
    state.mapsBootstrapped = true;
    ((g) => {
      var h, a, k, p = 'The Google Maps JavaScript API', c = 'google', l = 'importLibrary', q = '__ib__', m = document, b = window;
      b = b[c] || (b[c] = {});
      var d = b.maps || (b.maps = {}), r = new Set(), e = new URLSearchParams(),
        u = () =>
          h ||
          (h = new Promise(async (f, n) => {
            await (a = m.createElement('script'));
            e.set('libraries', [...r] + '');
            for (k in g) e.set(k.replace(/[A-Z]/g, (t) => '_' + t[0].toLowerCase()), g[k]);
            e.set('callback', c + '.maps.' + q);
            a.src = `https://maps.${c}apis.com/maps/api/js?` + e;
            d[q] = f;
            a.onerror = () => (h = n(Error(p + ' no pudo cargar.')));
            a.nonce = m.querySelector('script[nonce]')?.nonce || '';
            m.head.append(a);
          }));
      d[l] ? console.warn(p + ' only loads once.') : (d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n)));
    })({
      key: apiKey,
      v: 'weekly',
      language: 'es'
    });
  }

  async function mountMapInstance() {
    const { Map } = await google.maps.importLibrary('maps');
    const center = getActiveCenter();
    const zoom = state.map?.getZoom() || 16;

    state.map = new Map($('mapContainer'), {
      center,
      zoom,
      renderingType: 'VECTOR',
      mapId: 'DEMO_MAP_ID',
      internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      colorScheme: state.theme === 'night' ? 'DARK' : 'LIGHT',
      mapTypeId: state.mapTypeSatellite ? 'hybrid' : 'roadmap'
    });

    $('mapPlaceholder').classList.add('hidden');
    state.trafficLayer = new google.maps.TrafficLayer();
    if (state.trafficEnabled) state.trafficLayer.setMap(state.map);

    // Pause follow mode when rider drags the map manually; dismiss results dropdown on tap
    state.map.addListener('dragstart', () => {
      if (state.followMoto) {
        state.followMoto = false;
        $('btnRecenter').classList.remove('active');
      }
    });
    state.map.addListener('click', () => {
      if (state.searchResults.length) hideSearchResults();
    });

    try {
      const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
      const motoPin = document.createElement('div');
      motoPin.id = 'motoNavArrow';
      motoPin.innerHTML = `
        <div style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 8px rgba(0,212,255,0.65));">
          <svg viewBox="0 0 32 32" width="32" height="32">
            <polygon points="16,2 28,28 16,22 4,28" fill="#00d4ff" stroke="#000" stroke-width="2.2" stroke-linejoin="round"/>
          </svg>
        </div>`;
      state.motoMarker = new AdvancedMarkerElement({
        map: state.map,
        position: center,
        content: motoPin,
        title: 'Mi Moto'
      });
    } catch (err) {
      console.warn('Marker error:', err);
    }

    if (state.routePolylines.length) {
      state.routePolylines.forEach((p) => p.setMap(state.map));
    }
    if (state.destMarker) state.destMarker.map = state.map;

    applyMapOrientMode(state.mapOrientMode, false);
  }

  async function loadGoogleMaps() {
    if (!state.apiKey || state.mapsLoaded) return;
    bootstrapGoogleMaps(state.apiKey);
    await mountMapInstance();
    state.mapsLoaded = true;
    showFeedback('Google Maps activo', 'Búsqueda y navegación listas', 'ok', 'nav');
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
      if (mode === 'nav3d') {
        state.followMoto = true;
        $('btnRecenter').classList.add('active');
        state.map.setZoom(18);
        state.map.setTilt(60);
        state.map.setHeading(state.displayHeadingDeg);
        state.lastMapHeadingApplied = state.displayHeadingDeg;
        if (state.lat !== null) state.map.panTo({ lat: state.lat, lng: state.lng });
      } else if (mode === 'heading2d') {
        state.followMoto = true;
        $('btnRecenter').classList.add('active');
        state.map.setTilt(0);
        state.map.setHeading(state.displayHeadingDeg);
        state.lastMapHeadingApplied = state.displayHeadingDeg;
        if (state.lat !== null) state.map.panTo({ lat: state.lat, lng: state.lng });
      } else {
        state.map.setTilt(0);
        state.map.setHeading(0);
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
    const pos = { lat: state.lat, lng: state.lng };
    if (state.motoMarker) state.motoMarker.position = pos;
    updateMotoArrowRotation();
    if (state.followMoto) {
      state.map.panTo(pos);
      applyMapHeadingSmooth(false);
    }
  }

  function maneuverSvg(maneuver) {
    const m = String(maneuver || '').toUpperCase();
    if (m.includes('LEFT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>';
    }
    if (m.includes('RIGHT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>';
    }
    if (m.includes('UTURN')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
    }
    if (m.includes('ROUNDABOUT')) {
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
    if (mod.includes('left')) return `Girá a la izquierda${road}`;
    if (mod.includes('right')) return `Girá a la derecha${road}`;
    if (type === 'depart') return `Iniciá el recorrido${road}`;
    return `Seguí recto${road}`;
  }

  function updateActiveNavigation() {
    const ar = state.activeRoute;
    if (!ar || !ar.steps.length || state.lat === null) return;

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
    $('navEtaBadge').textContent = `Llegada ${etaStr}`;
    ar.etaStr = etaStr;
    updateSpeedContextChip(etaStr);

    if (ar.lastSpokenStep !== ar.stepIndex) {
      ar.lastSpokenStep = ar.stepIndex;
      speakSpanish(`${fmtDist}, ${step.instruction}`);
    }
  }

  // Dual-engine routing: Google Routes API v2 REST (TWO_WHEELER -> DRIVE) + OSRM fallback
  async function computeMotoRoute(destinationLatLng, destLabel) {
    const destLat = typeof destinationLatLng.lat === 'function' ? destinationLatLng.lat() : destinationLatLng.lat;
    const destLng = typeof destinationLatLng.lng === 'function' ? destinationLatLng.lng() : destinationLatLng.lng;
    const origin = getActiveCenter();

    clearRoute();
    hideSearchResults();
    state.poiMarkers.forEach((m) => (m.map = null));
    state.poiMarkers = [];
    showFeedback('Calculando ruta', destLabel, 'default', 'nav');

    let pathCoords = [];
    let totalMeters = 0;
    let totalMs = 0;
    let steps = [];
    let usedMode = 'MOTO';

    // 1. Primary: Google Routes API v2 REST
    if (state.apiKey) {
      const fieldMask = [
        'routes.distanceMeters',
        'routes.duration',
        'routes.polyline.encodedPolyline',
        'routes.legs.steps.distanceMeters',
        'routes.legs.steps.endLocation',
        'routes.legs.steps.navigationInstruction'
      ].join(',');

      for (const mode of ['TWO_WHEELER', 'DRIVE']) {
        try {
          const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': state.apiKey,
              'X-Goog-FieldMask': fieldMask
            },
            body: JSON.stringify({
              origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
              destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
              travelMode: mode,
              routingPreference: 'TRAFFIC_AWARE',
              languageCode: 'es',
              units: 'METRIC'
            })
          });
          if (!res.ok) continue;
          const data = await res.json();
          const route = data.routes?.[0];
          if (route && route.polyline?.encodedPolyline) {
            usedMode = mode === 'TWO_WHEELER' ? 'MOTO' : 'RUTA';
            pathCoords = decodePolyline(route.polyline.encodedPolyline);
            totalMeters = route.distanceMeters || 0;
            const durSec = parseInt(String(route.duration || '0').replace('s', ''), 10) || 60;
            totalMs = durSec * 1000;
            const rawSteps = route.legs?.[0]?.steps || [];
            steps = rawSteps
              .filter((s) => s.endLocation?.latLng)
              .map((s) => ({
                instruction: s.navigationInstruction?.instructions || `Rumbo a ${destLabel}`,
                maneuver: s.navigationInstruction?.maneuver || 'STRAIGHT',
                distanceMeters: s.distanceMeters || 0,
                endLat: s.endLocation.latLng.latitude,
                endLng: s.endLocation.latLng.longitude
              }));
            break;
          }
        } catch (err) {
          console.warn(`Google Routes (${mode}) error:`, err);
        }
      }
    }

    // 2. Automatic Fallback: OSRM (Free OpenStreetMap Turn-by-Turn)
    if (!pathCoords.length) {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const route = data.routes?.[0];
          if (route && Array.isArray(route.geometry?.coordinates)) {
            usedMode = 'OSM';
            pathCoords = route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
            totalMeters = route.distanceMeters || route.distance || 0;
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
        console.warn('OSRM fallback error:', err);
      }
    }

    if (!pathCoords.length) {
      showFeedback('No se encontró ruta', 'Verificá tu conexión a internet', 'danger', 'warn');
      return;
    }

    if (!steps.length) {
      steps = [{ instruction: `Rumbo a ${destLabel}`, maneuver: 'STRAIGHT', distanceMeters: totalMeters, endLat: destLat, endLng: destLng }];
    }

    // Draw high-contrast dual-stroke route on Google Maps
    if (state.mapsLoaded && state.map && window.google?.maps) {
      const casing = new google.maps.Polyline({
        path: pathCoords,
        strokeColor: '#04131c',
        strokeWeight: 10,
        strokeOpacity: 0.78,
        zIndex: 10,
        map: state.map
      });
      const line = new google.maps.Polyline({
        path: pathCoords,
        strokeColor: '#00d4ff',
        strokeWeight: 6,
        strokeOpacity: 0.96,
        zIndex: 11,
        map: state.map
      });
      state.routePolylines = [casing, line];

      try {
        const { AdvancedMarkerElement, PinElement } = await google.maps.importLibrary('marker');
        const destPin = new PinElement({ background: '#30d158', borderColor: '#000', glyphColor: '#000' });
        state.destMarker = new AdvancedMarkerElement({
          map: state.map,
          position: { lat: destLat, lng: destLng },
          content: destPin,
          title: destLabel
        });
      } catch (_) {}

      // Briefly frame full route so rider can see the path, or zoom into 3D nav
      const bounds = new google.maps.LatLngBounds();
      pathCoords.forEach((pt) => bounds.extend(pt));
      state.map.fitBounds(bounds, { top: 88, bottom: 72, left: 28, right: 64 });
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
      lastSpokenStep: -1
    };

    $('routeRemTime').textContent = `${mins} min`;
    $('routeRemDist').textContent = `${km} km`;
    $('routeModeTag').textContent = usedMode;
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
    state.routePolylines.forEach((p) => p.setMap(null));
    state.routePolylines = [];
    if (state.destMarker) {
      state.destMarker.map = null;
      state.destMarker = null;
    }
    state.activeRoute = null;
    setIslandSpeaking(false);
    $('routeFooter').classList.add('hidden');
    $('mapSearchOverlay').classList.remove('hidden');
    $('mapWeatherHud').classList.remove('shifted-up');
    updateSpeedContextChip();
    updateDynamicIsland();
    if (state.mapOrientMode === 'nav3d') applyMapOrientMode('heading2d', false);
  }

  // Dual-engine POI Search: Google Places Nearby v1 REST -> Overpass OSM fallback + clickable list!
  async function searchNearbyPOI(type) {
    const labels = { gas_station: 'Estaciones de servicio', cafe: 'Cafés cercanos', car_repair: 'Talleres cercanos' };
    const titleLabel = labels[type] || 'Lugares cercanos';
    const center = getActiveCenter();

    const panel = $('searchResultsPanel');
    if (panel) {
      panel.innerHTML = `<div class="search-status-row">Buscando ${titleLabel.toLowerCase()}…</div>`;
      panel.classList.remove('hidden');
    }

    let places = [];

    // 1. Primary: Google Places API v1 Nearby Search
    if (state.apiKey) {
      try {
        const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': state.apiKey,
            'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location'
          },
          body: JSON.stringify({
            includedTypes: [type],
            maxResultCount: 6,
            rankPreference: 'DISTANCE',
            languageCode: 'es',
            locationRestriction: {
              circle: {
                center: { latitude: center.lat, longitude: center.lng },
                radius: 6000.0
              }
            }
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.places)) {
            places = data.places
              .filter((p) => p.location && typeof p.location.latitude === 'number')
              .map((p) => ({
                name: p.displayName?.text || titleLabel,
                address: p.formattedAddress || '',
                lat: p.location.latitude,
                lng: p.location.longitude
              }));
          }
        }
      } catch (err) {
        console.warn('Google Nearby POI fallback:', err);
      }
    }

    // 2. Fallback: OpenStreetMap Overpass API
    if (!places.length) {
      try {
        const osmTag =
          type === 'gas_station'
            ? '["amenity"="fuel"]'
            : type === 'cafe'
            ? '["amenity"="cafe"]'
            : '["shop"~"car_repair|motorcycle_repair|motorcycle"]';
        const q = `[out:json][timeout:8];node${osmTag}(around:5000,${center.lat},${center.lng});out 8;`;
        const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          places = (data.elements || [])
            .map((el) => ({
              name: el.tags?.name || el.tags?.brand || titleLabel,
              address: [el.tags?.['addr:street'], el.tags?.['addr:housenumber']].filter(Boolean).join(' ') || 'Cerca de tu ruta',
              lat: el.lat,
              lng: el.lon
            }))
            .sort((a, b) => haversineKm(center.lat, center.lng, a.lat, a.lng) - haversineKm(center.lat, center.lng, b.lat, b.lng))
            .slice(0, 6);
        }
      } catch (err) {
        console.warn('Overpass POI error:', err);
      }
    }

    // Drop pins on Google Map too
    state.poiMarkers.forEach((m) => (m.map = null));
    state.poiMarkers = [];

    if (places.length && state.mapsLoaded && state.map) {
      try {
        const { AdvancedMarkerElement, PinElement } = await google.maps.importLibrary('marker');
        places.forEach((pl) => {
          const pin = new PinElement({ background: '#ff9f0a', borderColor: '#000', glyphColor: '#000' });
          const marker = new AdvancedMarkerElement({
            map: state.map,
            position: { lat: pl.lat, lng: pl.lng },
            content: pin,
            title: pl.name
          });
          marker.addListener('click', () => computeMotoRoute({ lat: pl.lat, lng: pl.lng }, pl.name));
          state.poiMarkers.push(marker);
        });
      } catch (_) {}
    }

    renderSearchResults(places, titleLabel);
  }

  // ---------------- THEME SYNC (UI + GOOGLE MAP COLOR SCHEME) ----------------
  function applyTheme(theme, rebuildMap = false) {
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

    if (rebuildMap && state.mapsLoaded && state.map) {
      mountMapInstance().catch(() => {});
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
    $('apiKeyInput').value = state.apiKey;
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
      const link = `https://maps.google.com/?q=${state.lat.toFixed(6)},${state.lng.toFixed(6)}`;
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
      if (state.map) state.map.setZoom((state.map.getZoom() || 16) + 1);
    });
    $('btnZoomOut').addEventListener('click', () => {
      if (state.map) state.map.setZoom(Math.max(3, (state.map.getZoom() || 16) - 1));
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
      applyMapOrientMode('nav3d', true);
      if (state.activeRoute?.steps?.[0]) {
        state.activeRoute.lastSpokenStep = 0;
        speakSpanish(state.activeRoute.steps[0].instruction);
      }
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
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=two-wheeler`, '_blank', 'noopener');
    });

    $('btnVoiceToggle').addEventListener('click', () => {
      state.voiceEnabled = !state.voiceEnabled;
      $('btnVoiceToggle').classList.toggle('active', state.voiceEnabled);
      if (!state.voiceEnabled) {
        try { window.speechSynthesis?.cancel(); } catch (_) {}
        setIslandSpeaking(false);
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

    $('btnTraffic').addEventListener('click', () => {
      if (!state.trafficLayer || !state.map) return;
      state.trafficEnabled = !state.trafficEnabled;
      state.trafficLayer.setMap(state.trafficEnabled ? state.map : null);
      $('btnTraffic').classList.toggle('active', state.trafficEnabled);
    });

    $('btnMapType').addEventListener('click', () => {
      if (!state.map) return;
      state.mapTypeSatellite = !state.mapTypeSatellite;
      state.map.setMapTypeId(state.mapTypeSatellite ? 'hybrid' : 'roadmap');
      $('btnMapType').classList.toggle('active', state.mapTypeSatellite);
    });

    $('btnClearRoute').addEventListener('click', clearRoute);

    document.querySelectorAll('.poi-chip').forEach((btn) => {
      btn.addEventListener('click', () => searchNearbyPOI(btn.dataset.poi));
    });

    // Settings Sheet Controls
    $('btnSettings').addEventListener('click', openSettingsModal);
    $('btnOpenKeyModal').addEventListener('click', openSettingsModal);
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
        const newKey = $('apiKeyInput').value.trim() || DEFAULT_API_KEY;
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

        saveTrips();
        applyGlassAppearance();
        renderTelemetry();

        const keyChanged = newKey !== state.apiKey;
        if (keyChanged) {
          state.apiKey = newKey;
          localStorage.setItem(STORAGE_KEYS.API_KEY, newKey);
          if (state.mapsBootstrapped) {
            window.location.reload();
            return;
          }
        }

        saveBtn.classList.remove('loading');
        closeSettingsModal(false);

        if (state.apiKey && !state.mapsLoaded) {
          loadGoogleMaps().catch((err) => {
            console.error(err);
            showFeedback('Error Google Maps', err.message || 'No pudo cargar', 'danger', 'warn');
          });
        } else {
          showFeedback('Ajustes guardados', 'Tablero actualizado', 'ok', 'check');
        }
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

    // Immediately preload weather/wind for last known location so wind radar & streamlines start alive
    const initCenter = getActiveCenter();
    fetchWeather(initCenter.lat, initCenter.lng);

    if (state.apiKey) {
      loadGoogleMaps().catch((err) => {
        console.error(err);
        showFeedback('Error Google Maps', err.message || 'No pudo cargar', 'danger', 'warn');
      });
    }
  });
})();
