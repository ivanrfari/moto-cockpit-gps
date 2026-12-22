// MotoCockpit TFT v9 — Landscape-First Motorcycle Cockpit
// - Google Maps Platform (Vector 3D Navigation Mode: tilt 60° + heading-up + Turn-by-Turn + Spanish Voice)
// - Orientation-compensated Compass (GPS + DeviceOrientationAbsolute/webkitCompassHeading + screen.orientation.angle)
// - Orientation-compensated Lean Angle & Relative Wind Vector Radar

(() => {
  'use strict';

  const STORAGE_KEYS = {
    API_KEY: 'moto_gmaps_key',
    UNIT: 'moto_speed_unit',
    SPEED_LIMIT: 'moto_speed_limit',
    ODO: 'moto_odo_km',
    TRIP_A: 'moto_trip_a',
    TRIP_B: 'moto_trip_b',
    THEME: 'moto_theme',
    LEAN_ZERO: 'moto_lean_zero'
  };

  const state = {
    apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY) || '',
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) || 'kmh',
    speedLimit: Number(localStorage.getItem(STORAGE_KEYS.SPEED_LIMIT) || 110),
    odoKm: Number(localStorage.getItem(STORAGE_KEYS.ODO) || 0),
    tripA: loadTrip(STORAGE_KEYS.TRIP_A),
    tripB: loadTrip(STORAGE_KEYS.TRIP_B),
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'night',
    leanZero: Number(localStorage.getItem(STORAGE_KEYS.LEAN_ZERO) || 0),
    currentLean: 0,

    // Motion & Sensors
    lat: null,
    lng: null,
    speedKmh: 0,
    maxSpeedKmh: 0,
    headingDeg: 0,
    headingSource: 'GPS',
    altitudeM: null,
    lastPos: null,
    lastPosTime: null,
    followMoto: true,
    nav3DMode: false,
    windOverlayEnabled: true,
    voiceEnabled: true,
    demoMode: false,
    demoTimer: null,

    // Weather
    weather: null,
    lastWeatherFetch: 0,
    lastElevFetch: 0,

    // Google Maps & Active Route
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

    activeRoute: null, // { steps, stepIndex, destLatLng, destLabel, totalMeters, totalMs, lastSpokenStep }

    // Music
    playlist: [],
    trackIndex: 0,
    isPlaying: false,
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

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  // Screen orientation angle in degrees (0 = portrait, 90 = landscape-primary, 270/-90 = landscape-secondary)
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
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // Official Google Maps auth failure hook
  window.gm_authFailure = () => {
    state.mapsLoaded = false;
    $('mapPlaceholder').classList.remove('hidden');
    $('mapErrorText').innerHTML =
      '<strong>Google Maps rechazó la API Key.</strong> Verificá que <em>Maps JavaScript API</em> esté activa o usá una Maps Demo Key.';
    showToast('Error de autenticación en Google Maps API Key');
  };

  // ---------------- CLOCK & BATTERY & WAKE LOCK ----------------
  function startClock() {
    const update = () => {
      $('clockDisplay').textContent = new Date().toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    };
    update();
    setInterval(update, 10000);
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

  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      state.wakeLock = await navigator.wakeLock.request('screen');
    } catch (_) {}
  }

  // ---------------- GEO / SPEED / HEADING / ALTITUDE ----------------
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

  function onPositionUpdate(pos) {
    const { latitude, longitude, speed, heading, altitude, accuracy } = pos.coords;
    const now = Date.now();

    state.lat = latitude;
    state.lng = longitude;

    const gpsPill = $('gpsStatus');
    gpsPill.querySelector('.gps-text').textContent = `GPS ±${Math.round(accuracy || 10)}m`;
    gpsPill.className = 'gps-pill ' + ((accuracy || 10) <= 25 ? 'pill-ok' : 'pill-warn');

    let dtSec = 0;
    let deltaKm = 0;
    if (state.lastPos && state.lastPosTime) {
      dtSec = (now - state.lastPosTime) / 1000;
      deltaKm = haversineKm(state.lastPos.lat, state.lastPos.lng, latitude, longitude);
      if (deltaKm > 0.004 && deltaKm < 2) {
        state.odoKm += deltaKm;
        state.tripA.distKm += deltaKm;
        state.tripB.distKm += deltaKm;
      }
    }

    let kmh = 0;
    if (typeof speed === 'number' && !Number.isNaN(speed) && speed >= 0) {
      kmh = speed * 3.6;
    } else if (dtSec > 0.5 && deltaKm > 0.003) {
      kmh = (deltaKm / dtSec) * 3600;
    }
    if (kmh < 1.5) kmh = 0;

    state.speedKmh = kmh;
    if (kmh > state.maxSpeedKmh) state.maxSpeedKmh = kmh;

    if (kmh >= 3 && dtSec > 0 && dtSec < 15) {
      state.tripA.movingSec += dtSec;
      state.tripB.movingSec += dtSec;
    }

    // GPS heading is true geographic bearing (orientation-independent!)
    if (kmh >= 3) {
      if (typeof heading === 'number' && !Number.isNaN(heading)) {
        state.headingDeg = (heading + 360) % 360;
        state.headingSource = 'GPS';
      } else if (state.lastPos && deltaKm > 0.006) {
        state.headingDeg = bearingDeg(state.lastPos.lat, state.lastPos.lng, latitude, longitude);
        state.headingSource = 'GPS';
      }
    }

    if (typeof altitude === 'number' && !Number.isNaN(altitude)) {
      state.altitudeM = Math.round(altitude);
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
      (pos) => {
        if (!state.demoMode) onPositionUpdate(pos);
      },
      () => {
        if (!state.demoMode) {
          $('gpsStatus').querySelector('.gps-text').textContent = 'Sin GPS';
          $('gpsStatus').className = 'gps-pill pill-danger';
        }
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }

  // ---------------- ORIENTATION-COMPENSATED COMPASS & LEAN ANGLE ----------------
  function handleOrientationEvent(ev) {
    const screenAngle = getScreenAngle(); // 0, 90, 180, 270

    // Compass heading when stopped or moving slowly (< 3 km/h)
    if (state.speedKmh < 3 && !state.demoMode) {
      let compass = null;
      if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
        // iOS: webkitCompassHeading is relative to top of device in portrait; compensate for landscape
        compass = (ev.webkitCompassHeading + screenAngle + 360) % 360;
      } else if (typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        // Android / W3C: alpha is CCW from North; convert to CW compass + screenAngle
        compass = (360 - ev.alpha + screenAngle + 360) % 360;
      }
      if (compass !== null) {
        state.headingDeg = compass;
        state.headingSource = 'BRÚJ';
        renderCompassAndWind();
        if (state.nav3DMode && state.map) {
          state.map.setHeading(state.headingDeg);
        }
      }
    }

    // Orientation-compensated Lean Angle (left = negative / 'I', right = positive / 'D')
    let rawLean = null;
    if (screenAngle === 90 && typeof ev.beta === 'number') {
      rawLean = ev.beta;
    } else if ((screenAngle === 270 || screenAngle === -90) && typeof ev.beta === 'number') {
      rawLean = -ev.beta;
    } else if (typeof ev.gamma === 'number') {
      rawLean = ev.gamma;
    }

    if (rawLean !== null && !Number.isNaN(rawLean)) {
      const lean = Math.max(-65, Math.min(65, Math.round(rawLean - state.leanZero)));
      state.currentLean = lean;
      $('leanValue').textContent = `${Math.abs(lean)}°${lean < -2 ? 'I' : lean > 2 ? 'D' : ''}`;
    }
  }

  function initDeviceOrientation() {
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', handleOrientationEvent, true);
    } else {
      window.addEventListener('deviceorientation', handleOrientationEvent, true);
    }
    window.addEventListener('orientationchange', () => {
      renderCompassAndWind();
    });
  }

  async function requestSensorPermission() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res === 'granted') showToast('Sensores de brújula activados');
      } catch (_) {}
    } else {
      showToast(`Rumbo por ${state.headingSource} (${Math.round(state.headingDeg)}°)`);
    }
  }

  // ---------------- OPEN-METEO WEATHER & ELEVATION ----------------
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
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,wind_direction_10m,weather_code&wind_speed_unit=kmh`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.current) {
        state.weather = data.current;
        renderWeather();
      }
    } catch (_) {}
  }

  function weatherLabel(code) {
    if (code === 0) return 'Despejado';
    if (code <= 3) return 'Nublado';
    if (code <= 48) return 'Niebla';
    if (code <= 67) return 'Lluvia';
    if (code <= 77) return 'Nieve';
    return 'Tormenta';
  }

  function renderWeather() {
    const w = state.weather;
    if (!w) return;
    $('tempValue').textContent = `${Math.round(w.temperature_2m)}°C`;
    $('weatherDesc').textContent = weatherLabel(w.weather_code);
    $('windSpeedValue').textContent = `${Math.round(w.wind_speed_10m)} km/h`;
    $('windFromSub').textContent = `Desde ${degToCardinal(w.wind_direction_10m)} (${Math.round(w.wind_direction_10m)}°)`;
    renderCompassAndWind();
  }

  function renderCompassAndWind() {
    const h = Math.round(((state.headingDeg % 360) + 360) % 360);
    $('cardinalDir').textContent = degToCardinal(h);
    $('headingDeg').textContent = `${h}°`;
    $('headingSrc').textContent = state.headingSource;
    $('compassNeedle').style.transform = `rotate(${h}deg)`;

    const w = state.weather;
    if (!w) return;

    // Meteorological wind_direction_10m = direction wind blows FROM (0=N, 90=E)
    // Relative angle to motorcycle nose (0° = straight ahead):
    const rel = ((w.wind_direction_10m - state.headingDeg) % 360 + 360) % 360;
    const arrow = $('windArrowGroup');
    arrow.setAttribute('transform', `translate(60,60) rotate(${rel.toFixed(1)})`);
    arrow.setAttribute('opacity', '1');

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

    updateMapWindChip();
  }

  // ---------------- ANIMATED WIND STREAMLINES OVERLAY ON MAP ----------------
  const windParticles = [];
  let windAnimFrame = null;

  function getWindBlowingToCanvasDeg() {
    if (!state.weather) return 0;
    // wind_direction_10m = direction wind blows FROM (0=N, 90=E).
    // Wind blows TOWARD (wind_direction_10m + 180).
    // If map is rotated to headingDeg (3D heading-up mode), subtract map heading so streamlines align with the map!
    const mapHeading = state.nav3DMode ? state.headingDeg : 0;
    return ((state.weather.wind_direction_10m + 180 - mapHeading) % 360 + 360) % 360;
  }

  function updateMapWindChip() {
    const chip = $('mapWindChip');
    if (!state.weather || !state.windOverlayEnabled || state.activeRoute) {
      chip.classList.add('hidden');
      return;
    }
    chip.classList.remove('hidden');
    const spd = Math.round(state.weather.wind_speed_10m);
    const toDeg = getWindBlowingToCanvasDeg();
    // Arrow glyph '↑' rotated by toDeg points in direction wind is blowing
    $('mapWindArrow').textContent = '↑';
    $('mapWindArrow').style.transform = `rotate(${toDeg.toFixed(0)}deg)`;
    $('mapWindArrow').style.color = spd >= 40 ? 'var(--danger)' : spd >= 20 ? 'var(--warn)' : 'var(--accent)';
    $('mapWindText').textContent = `${spd} km/h · desde ${degToCardinal(state.weather.wind_direction_10m)}`;
  }

  function initWindMapCanvas() {
    const canvas = $('windMapCanvas');
    const ctx = canvas.getContext('2d');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 42; i++) {
      windParticles.push({
        x: Math.random(),
        y: Math.random(),
        age: Math.random() * 60,
        maxAge: 45 + Math.random() * 45
      });
    }

    const draw = () => {
      windAnimFrame = requestAnimationFrame(draw);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      if (!state.windOverlayEnabled || !state.weather || w < 10 || h < 10) return;

      const spdKmh = Math.max(2, state.weather.wind_speed_10m || 0);
      const toDeg = getWindBlowingToCanvasDeg();
      // Canvas angle: 0° = up (-y), 90° = right (+x)
      const rad = ((toDeg - 90) * Math.PI) / 180;
      const stepPx = Math.min(5.2, 0.8 + spdKmh * 0.085);
      const lenPx = Math.min(36, 12 + spdKmh * 0.45);
      const vx = Math.cos(rad) * stepPx;
      const vy = Math.sin(rad) * stepPx;

      const colorBase =
        spdKmh >= 40 ? '239, 68, 68' : spdKmh >= 20 ? '245, 158, 11' : '0, 229, 255';

      ctx.lineWidth = spdKmh >= 35 ? 2.2 : 1.6;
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
        const alpha = Math.min(0.8, (0.28 + spdKmh * 0.01) * life);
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

        // Small directional tip on stronger wind
        if (spdKmh >= 12) {
          ctx.fillStyle = `rgba(${colorBase}, ${(alpha * 0.95).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (!windAnimFrame) draw();
  }

  // ---------------- TELEMETRY RENDER ----------------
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

    $('speedValue').textContent = Math.round(state.speedKmh * factor);
    $('speedUnit').textContent = unitSpeed;
    $('maxSpeedValue').textContent = Math.round(state.maxSpeedKmh * factor);
    const avgKmh = state.tripA.movingSec > 5 ? state.tripA.distKm / (state.tripA.movingSec / 3600) : 0;
    $('avgSpeedValue').textContent = Math.round(avgKmh * factor);

    const ratio = Math.min(1, state.speedKmh / 200);
    $('speedArcFill').style.strokeDashoffset = String(345 * (1 - ratio));

    if (state.altitudeM !== null) {
      $('altitudeValue').textContent = state.altitudeM;
    }

    $('odoValue').textContent = (state.odoKm * factor).toFixed(1);
    $('tripADist').textContent = (state.tripA.distKm * factor).toFixed(1);
    $('tripBDist').textContent = (state.tripB.distKm * factor).toFixed(1);
    document.querySelectorAll('.strip-4 small').forEach((el, idx) => {
      if (idx > 0) el.textContent = unitDist;
    });
    $('tripATime').textContent = formatDuration(state.tripA.movingSec);
    $('tripBTime').textContent = formatDuration(state.tripB.movingSec);

    renderCompassAndWind();
  }

  // ---------------- OFFICIAL GOOGLE MAPS JS BOOTSTRAP + 3D NAV MODE ----------------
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

  async function loadGoogleMaps() {
    if (!state.apiKey || state.mapsLoaded) return;

    bootstrapGoogleMaps(state.apiKey);

    const { Map } = await google.maps.importLibrary('maps');
    const startCenter = state.lat && state.lng ? { lat: state.lat, lng: state.lng } : { lat: -34.6037, lng: -58.3816 };

    state.map = new Map($('mapContainer'), {
      center: startCenter,
      zoom: 16,
      renderingType: 'VECTOR',
      mapId: 'DEMO_MAP_ID',
      internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      colorScheme: state.theme === 'night' ? 'DARK' : 'LIGHT'
    });

    $('mapPlaceholder').classList.add('hidden');
    state.trafficLayer = new google.maps.TrafficLayer();

    try {
      const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
      const motoPin = document.createElement('div');
      motoPin.id = 'motoNavArrow';
      motoPin.innerHTML = `
        <div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 8px #00e5ff);">
          <svg viewBox="0 0 32 32" width="30" height="30">
            <polygon points="16,2 28,28 16,22 4,28" fill="#00e5ff" stroke="#000" stroke-width="2.2" stroke-linejoin="round"/>
          </svg>
        </div>`;
      state.motoMarker = new AdvancedMarkerElement({
        map: state.map,
        position: startCenter,
        content: motoPin,
        title: 'Mi Moto'
      });
    } catch (err) {
      console.warn('Marker error:', err);
    }

    try {
      const { PlaceAutocompleteElement } = await google.maps.importLibrary('places');
      const wrap = $('autocompleteContainer');
      wrap.innerHTML = '';
      const autocomplete = new PlaceAutocompleteElement({ includedRegionCodes: [] });
      autocomplete.placeholder = 'Buscar destino...';
      wrap.appendChild(autocomplete);

      autocomplete.addEventListener('gmp-select', async ({ placePrediction }) => {
        try {
          const place = placePrediction.toPlace();
          await place.fetchFields({ fields: ['displayName', 'location', 'formattedAddress'] });
          if (place.location) {
            computeMotoRoute(place.location, place.displayName || place.formattedAddress || 'Destino');
          }
        } catch (_) {
          showToast('Error al seleccionar destino');
        }
      });
    } catch (err) {
      console.warn('Places autocomplete error:', err);
    }

    state.mapsLoaded = true;
    showToast('Google Maps conectado ✓');
  }

  function setNav3DMode(enabled) {
    state.nav3DMode = enabled;
    $('btnNav3D').classList.toggle('active', enabled);

    if (!state.map) return;

    if (enabled) {
      state.followMoto = true;
      $('btnRecenter').classList.add('active');
      state.map.setZoom(18);
      state.map.setTilt(60);
      state.map.setHeading(state.headingDeg);
      if (state.lat !== null) state.map.panTo({ lat: state.lat, lng: state.lng });
      showToast('Modo Navegación 3D (Rumbo arriba)');
    } else {
      state.map.setTilt(0);
      state.map.setHeading(0);
      state.map.setZoom(15);
    }
    updateMotoArrowRotation();
  }

  function updateMotoArrowRotation() {
    const pin = document.getElementById('motoNavArrow');
    if (!pin) return;
    // In 3D heading-up mode, map rotates to headingDeg so arrow points straight UP (0deg)
    // In 2D North-up mode, arrow rotates to headingDeg
    const deg = state.nav3DMode ? 0 : state.headingDeg;
    pin.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  }

  function updateMapPosition() {
    if (!state.mapsLoaded || !state.map || state.lat === null) return;
    const pos = { lat: state.lat, lng: state.lng };
    if (state.motoMarker) state.motoMarker.position = pos;
    updateMotoArrowRotation();
    if (state.followMoto) {
      state.map.panTo(pos);
      if (state.nav3DMode) {
        state.map.setHeading(state.headingDeg);
      }
    }
  }

  function maneuverSvg(maneuver) {
    const m = String(maneuver || '').toUpperCase();
    if (m.includes('LEFT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>';
    }
    if (m.includes('RIGHT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>';
    }
    if (m.includes('UTURN')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  }

  function updateActiveNavigation() {
    const ar = state.activeRoute;
    if (!ar || !ar.steps.length || state.lat === null) return;

    let step = ar.steps[ar.stepIndex];
    if (!step) return;

    // Advance step if within 35 meters of step's endLocation
    const endLoc = step.endLocation;
    if (endLoc) {
      const endLat = typeof endLoc.lat === 'function' ? endLoc.lat() : endLoc.lat;
      const endLng = typeof endLoc.lng === 'function' ? endLoc.lng() : endLoc.lng;
      const distM = haversineKm(state.lat, state.lng, endLat, endLng) * 1000;

      if (distM < 35 && ar.stepIndex < ar.steps.length - 1) {
        ar.stepIndex += 1;
        step = ar.steps[ar.stepIndex];
      }

      const fmtDist = distM >= 1000 ? `En ${(distM / 1000).toFixed(1)} km` : `En ${Math.max(10, Math.round(distM / 10) * 10)} m`;
      $('navStepDist').textContent = fmtDist;
    }

    const instr = step.navigationInstruction?.instructions || `Rumbo a ${ar.destLabel}`;
    $('navInstruction').textContent = instr;
    $('navManeuverIcon').innerHTML = maneuverSvg(step.navigationInstruction?.maneuver);

    if (ar.lastSpokenStep !== ar.stepIndex && state.nav3DMode) {
      ar.lastSpokenStep = ar.stepIndex;
      speakSpanish(instr);
    }
  }

  async function computeMotoRoute(destinationLatLng, destLabel) {
    if (!state.mapsLoaded) {
      $('settingsModal').classList.remove('hidden');
      return;
    }
    const origin = state.lat && state.lng ? { lat: state.lat, lng: state.lng } : state.map.getCenter();

    try {
      const { Route } = await google.maps.importLibrary('routes');
      const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');

      clearRoute();
      showToast(`Calculando ruta hacia ${destLabel}…`);

      let result;
      let usedMode = 'MOTO';
      try {
        result = await Route.computeRoutes({
          origin,
          destination: destinationLatLng,
          travelMode: 'TWO_WHEELER',
          routingPreference: 'TRAFFIC_AWARE',
          fields: ['path', 'distanceMeters', 'durationMillis', 'legs']
        });
      } catch (_) {
        usedMode = 'RUTA';
        result = await Route.computeRoutes({
          origin,
          destination: destinationLatLng,
          travelMode: 'DRIVING',
          routingPreference: 'TRAFFIC_AWARE',
          fields: ['path', 'distanceMeters', 'durationMillis', 'legs']
        });
      }

      const route = result && result.routes && result.routes[0];
      if (!route) {
        showToast('No se encontró ruta');
        return;
      }

      state.routePolylines = route.createPolylines({
        polylineOptions: { strokeColor: '#00e5ff', strokeWeight: 7, strokeOpacity: 0.92 }
      });
      state.routePolylines.forEach((p) => p.setMap(state.map));

      state.destMarker = new AdvancedMarkerElement({
        map: state.map,
        position: destinationLatLng,
        title: destLabel
      });

      const steps = route.legs?.[0]?.steps || [];
      const km = (route.distanceMeters / 1000).toFixed(1);
      const mins = Math.max(1, Math.round(route.durationMillis / 60000));
      const etaDate = new Date(Date.now() + route.durationMillis);
      const etaStr = etaDate.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

      state.activeRoute = {
        steps,
        stepIndex: 0,
        destLatLng: destinationLatLng,
        destLabel,
        totalMeters: route.distanceMeters,
        totalMs: route.durationMillis,
        lastSpokenStep: -1
      };

      $('routeRemTime').textContent = `${mins} min`;
      $('routeRemDist').textContent = `${km} km`;
      $('routeModeTag').textContent = usedMode;
      $('navEtaBadge').textContent = `Llegada ${etaStr}`;

      const firstStep = steps[0];
      $('navInstruction').textContent = firstStep?.navigationInstruction?.instructions || `Rumbo a ${destLabel}`;
      $('navStepDist').textContent = firstStep?.distanceMeters
        ? firstStep.distanceMeters >= 1000
          ? `En ${(firstStep.distanceMeters / 1000).toFixed(1)} km`
          : `En ${firstStep.distanceMeters} m`
        : `${km} km`;
      $('navManeuverIcon').innerHTML = maneuverSvg(firstStep?.navigationInstruction?.maneuver);

      $('mapSearchOverlay').classList.add('hidden');
      $('navTurnCard').classList.remove('hidden');
      $('routeFooter').classList.remove('hidden');

      // Auto-enter 3D Navigation Mode!
      setNav3DMode(true);
      updateActiveNavigation();
    } catch (err) {
      console.error(err);
      showToast('Error al calcular ruta');
    }
  }

  function clearRoute() {
    state.routePolylines.forEach((p) => p.setMap(null));
    state.routePolylines = [];
    if (state.destMarker) {
      state.destMarker.map = null;
      state.destMarker = null;
    }
    state.activeRoute = null;
    $('navTurnCard').classList.add('hidden');
    $('routeFooter').classList.add('hidden');
    $('mapSearchOverlay').classList.remove('hidden');
    if (state.nav3DMode) setNav3DMode(false);
  }

  async function searchNearbyPOI(type) {
    if (!state.mapsLoaded) {
      $('settingsModal').classList.remove('hidden');
      return;
    }
    const center = state.lat && state.lng ? { lat: state.lat, lng: state.lng } : state.map.getCenter();
    try {
      const { Place } = await google.maps.importLibrary('places');
      const { AdvancedMarkerElement, PinElement } = await google.maps.importLibrary('marker');

      state.poiMarkers.forEach((m) => (m.map = null));
      state.poiMarkers = [];

      const { places } = await Place.searchNearby({
        fields: ['displayName', 'location'],
        locationRestriction: { center, radius: 5000 },
        includedPrimaryTypes: [type],
        maxResultCount: 5
      });

      if (!places || !places.length) {
        showToast('Sin resultados cercanos');
        return;
      }

      places.forEach((pl) => {
        const pin = new PinElement({ background: '#f59e0b', borderColor: '#000', glyphColor: '#000' });
        const marker = new AdvancedMarkerElement({ map: state.map, position: pl.location, content: pin, title: pl.displayName });
        marker.addListener('click', () => computeMotoRoute(pl.location, pl.displayName));
        state.poiMarkers.push(marker);
      });
      showToast(`${places.length} lugares (tocá un pin para navegar)`);
    } catch (_) {
      showToast('Error buscando lugares');
    }
  }

  // ---------------- MUSIC CONTROLLER ----------------
  function initMusic() {
    const audio = $('audioPlayer');

    $('audioFileInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      state.playlist = files.map((f) => ({
        title: f.name.replace(/\.[^/.]+$/, ''),
        url: URL.createObjectURL(f)
      }));
      loadTrack(0, true);
    });

    const loadTrack = (idx, autoPlay = false) => {
      if (!state.playlist.length) return;
      state.trackIndex = (idx + state.playlist.length) % state.playlist.length;
      const track = state.playlist[state.trackIndex];
      audio.src = track.url;
      $('trackTitle').textContent = track.title;
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: 'MotoCockpit' });
      }
      if (autoPlay) playAudio();
    };

    const setPlayIcon = (playing) => {
      $('playIcon').innerHTML = playing
        ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
        : '<polygon points="6 4 20 12 6 20 6 4"/>';
    };

    const playAudio = async () => {
      if (!state.playlist.length) {
        showToast('Cargá MP3 con la carpeta o abrí Spotify');
        return;
      }
      try {
        await audio.play();
        state.isPlaying = true;
        setPlayIcon(true);
      } catch (_) {}
    };

    const pauseAudio = () => {
      audio.pause();
      state.isPlaying = false;
      setPlayIcon(false);
    };

    $('btnPlayPause').addEventListener('click', () => (state.isPlaying ? pauseAudio() : playAudio()));
    $('btnPrevTrack').addEventListener('click', () => loadTrack(state.trackIndex - 1, state.isPlaying));
    $('btnNextTrack').addEventListener('click', () => loadTrack(state.trackIndex + 1, state.isPlaying));

    audio.addEventListener('ended', () => loadTrack(state.trackIndex + 1, true));
    audio.addEventListener('timeupdate', () => {
      const cur = audio.currentTime || 0;
      const dur = audio.duration || 0;
      $('trackTime').textContent = `${formatDuration(cur)} / ${dur ? formatDuration(dur) : '0:00'}`;
      $('musicProgressFill').style.width = dur ? `${(cur / dur) * 100}%` : '0%';
    });

    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', playAudio);
      navigator.mediaSession.setActionHandler('pause', pauseAudio);
      navigator.mediaSession.setActionHandler('previoustrack', () => loadTrack(state.trackIndex - 1, true));
      navigator.mediaSession.setActionHandler('nexttrack', () => loadTrack(state.trackIndex + 1, true));
    }

    $('btnOpenSpotify').addEventListener('click', () => window.open('https://open.spotify.com/', '_blank', 'noopener'));
  }

  // ---------------- DEMO MODE ----------------
  function toggleDemoMode() {
    state.demoMode = !state.demoMode;
    $('btnDemoMode').classList.toggle('active', state.demoMode);

    if (state.demoMode) {
      showToast('Modo Demo activado');
      let simLat = state.lat || -34.6037;
      let simLng = state.lng || -58.3816;
      let tick = 0;

      if (!state.weather) {
        state.weather = { temperature_2m: 23, wind_speed_10m: 28, wind_direction_10m: 135, weather_code: 1 };
        renderWeather();
      }

      state.demoTimer = setInterval(() => {
        tick += 1;
        const speedMs = (78 + Math.sin(tick * 0.2) * 24) / 3.6;
        const heading = (tick * 6) % 360;
        simLat += Math.cos((heading * Math.PI) / 180) * 0.00018;
        simLng += Math.sin((heading * Math.PI) / 180) * 0.00018;

        onPositionUpdate({
          coords: {
            latitude: simLat,
            longitude: simLng,
            speed: speedMs,
            heading,
            altitude: 142 + Math.round(Math.sin(tick * 0.15) * 18),
            accuracy: 6
          }
        });
      }, 1000);
    } else {
      clearInterval(state.demoTimer);
      showToast('Modo Demo desactivado');
    }
  }

  // ---------------- EVENTS ----------------
  function bindEvents() {
    if (state.theme === 'day') document.body.classList.add('theme-day');
    $('btnTheme').addEventListener('click', () => {
      state.theme = state.theme === 'night' ? 'day' : 'night';
      document.body.classList.toggle('theme-day', state.theme === 'day');
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    });

    $('btnFullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        requestWakeLock();
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    $('btnSos').addEventListener('click', async () => {
      if (state.lat === null) {
        showToast('Aún no hay ubicación GPS');
        return;
      }
      const link = `https://maps.google.com/?q=${state.lat.toFixed(6)},${state.lng.toFixed(6)}`;
      const text = `Ubicación MotoCockpit: ${link}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Mi ubicación', text, url: link });
          return;
        } catch (_) {}
      }
      navigator.clipboard?.writeText(text);
      showToast('Enlace SOS copiado');
    });

    $('btnDemoMode').addEventListener('click', toggleDemoMode);
    $('btnCompassPerm').addEventListener('click', requestSensorPermission);

    $('btnCalibrateLean').addEventListener('click', () => {
      state.leanZero = state.leanZero + state.currentLean;
      localStorage.setItem(STORAGE_KEYS.LEAN_ZERO, String(state.leanZero));
      showToast('Inclinómetro calibrado a 0°');
    });

    $('btnResetTripA').addEventListener('click', () => {
      state.tripA = { distKm: 0, movingSec: 0 };
      saveTrips();
      renderTelemetry();
      showToast('Trip A reiniciado');
    });

    $('btnResetTripB').addEventListener('click', () => {
      state.tripB = { distKm: 0, movingSec: 0 };
      saveTrips();
      renderTelemetry();
      showToast('Trip B reiniciado');
    });

    $('btnNav3D').addEventListener('click', () => {
      setNav3DMode(!state.nav3DMode);
      updateMapWindChip();
    });
    $('btnWindOverlay').addEventListener('click', () => {
      state.windOverlayEnabled = !state.windOverlayEnabled;
      $('btnWindOverlay').classList.toggle('active', state.windOverlayEnabled);
      updateMapWindChip();
      showToast(state.windOverlayEnabled ? 'Capa de viento en mapa activada' : 'Capa de viento oculta');
    });
    $('btnStartNav').addEventListener('click', () => setNav3DMode(true));

    $('btnOpenNativeMaps').addEventListener('click', () => {
      if (!state.activeRoute?.destLatLng) return;
      const d = state.activeRoute.destLatLng;
      const lat = typeof d.lat === 'function' ? d.lat() : d.lat;
      const lng = typeof d.lng === 'function' ? d.lng() : d.lng;
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=two-wheeler`, '_blank', 'noopener');
    });

    $('btnVoiceToggle').addEventListener('click', () => {
      state.voiceEnabled = !state.voiceEnabled;
      $('btnVoiceToggle').classList.toggle('active', state.voiceEnabled);
      showToast(state.voiceEnabled ? 'Voz activada' : 'Voz silenciada');
    });

    $('btnRecenter').addEventListener('click', () => {
      state.followMoto = !state.followMoto;
      $('btnRecenter').classList.toggle('active', state.followMoto);
      if (state.followMoto) updateMapPosition();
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

    const openSettings = () => {
      $('apiKeyInput').value = state.apiKey;
      $('speedUnitSelect').value = state.unit;
      $('speedLimitInput').value = state.speedLimit;
      $('odoInput').value = state.odoKm.toFixed(1);
      $('settingsModal').classList.remove('hidden');
    };

    $('btnSearchFallback').addEventListener('click', openSettings);
    $('btnSettings').addEventListener('click', openSettings);
    $('btnOpenKeyModal').addEventListener('click', openSettings);
    $('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));

    $('btnSaveSettings').addEventListener('click', () => {
      const newKey = $('apiKeyInput').value.trim();
      state.unit = $('speedUnitSelect').value;
      state.speedLimit = Number($('speedLimitInput').value || 110);
      state.odoKm = Number($('odoInput').value || 0);

      localStorage.setItem(STORAGE_KEYS.UNIT, state.unit);
      localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(state.speedLimit));
      saveTrips();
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

      $('settingsModal').classList.add('hidden');
      if (state.apiKey && !state.mapsLoaded) {
        loadGoogleMaps().catch((err) => {
          console.error(err);
          showToast(err.message || 'Error al cargar Google Maps');
        });
      } else {
        showToast('Configuración guardada');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    startClock();
    initBattery();
    bindEvents();
    initMusic();
    initWindMapCanvas();
    initDeviceOrientation();
    startGeolocation();
    renderTelemetry();

    if (state.apiKey) {
      loadGoogleMaps().catch((err) => {
        console.error(err);
        showToast(err.message || 'Error al cargar Google Maps');
      });
    }
  });
})();
