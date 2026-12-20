// MotoCockpit GPS — Dashboard web para motocicleta (OpenStreetMap + Leaflet + OSRM + Open-Meteo)
// Sin API Keys requeridas: funciona directo al abrir.

(() => {
  'use strict';

  const STORAGE_KEYS = {
    UNIT: 'moto_speed_unit',
    SPEED_LIMIT: 'moto_speed_limit',
    ODO: 'moto_odo_km',
    TRIP_A: 'moto_trip_a',
    TRIP_B: 'moto_trip_b',
    THEME: 'moto_theme',
    LEAN_ZERO: 'moto_lean_zero'
  };

  const state = {
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) || 'kmh',
    speedLimit: Number(localStorage.getItem(STORAGE_KEYS.SPEED_LIMIT) || 110),
    odoKm: Number(localStorage.getItem(STORAGE_KEYS.ODO) || 0),
    tripA: loadTrip(STORAGE_KEYS.TRIP_A),
    tripB: loadTrip(STORAGE_KEYS.TRIP_B),
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'night',
    leanZero: Number(localStorage.getItem(STORAGE_KEYS.LEAN_ZERO) || 0),
    maxLeanLeft: 0,
    maxLeanRight: 0,
    currentLean: 0,

    // Live GPS & Motion
    lat: null,
    lng: null,
    speedKmh: 0,
    maxSpeedKmh: 0,
    headingDeg: 0,
    altitudeM: null,
    lastPos: null,
    lastPosTime: null,
    followMoto: true,
    demoMode: false,
    demoTimer: null,

    // Weather
    weather: null,
    lastWeatherFetch: 0,
    lastElevFetch: 0,

    // Leaflet Map objects
    map: null,
    tileLayer: null,
    motoMarker: null,
    routeLine: null,
    destMarker: null,
    poiMarkers: [],
    mapTypeSatellite: false,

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
    showToast._t = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  // ---------------- CLOCK & BATTERY & WAKE LOCK ----------------
  function startClock() {
    const update = () => {
      $('clockDisplay').textContent = new Date().toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit'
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
        $('batteryDisplay').textContent = `${bat.charging ? '⚡' : '🔋'}${pct}%`;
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
      $('wakeLockBadge').classList.remove('hidden');
      state.wakeLock.addEventListener('release', () => $('wakeLockBadge').classList.add('hidden'));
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
    gpsPill.textContent = `GPS ±${Math.round(accuracy || 10)}m`;
    gpsPill.className = 'status-dot ' + ((accuracy || 10) <= 25 ? 'pill-ok' : 'pill-warn');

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

    if (typeof heading === 'number' && !Number.isNaN(heading) && kmh >= 3) {
      state.headingDeg = (heading + 360) % 360;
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

    if (now - state.lastWeatherFetch > 180000) {
      fetchWeather(latitude, longitude);
    }
  }

  function startGeolocation() {
    if (!('geolocation' in navigator)) {
      $('gpsStatus').textContent = 'Sin GPS';
      $('gpsStatus').className = 'status-dot pill-danger';
      return;
    }
    navigator.geolocation.watchPosition(
      (pos) => {
        if (!state.demoMode) onPositionUpdate(pos);
      },
      () => {
        if (!state.demoMode) {
          $('gpsStatus').textContent = 'Sin GPS';
          $('gpsStatus').className = 'status-dot pill-danger';
        }
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }

  // ---------------- COMPASS & LEAN ANGLE ----------------
  function initDeviceOrientation() {
    window.addEventListener(
      'deviceorientation',
      (ev) => {
        if (state.speedKmh < 3 && !state.demoMode) {
          let heading = null;
          if (typeof ev.webkitCompassHeading === 'number') {
            heading = ev.webkitCompassHeading;
          } else if (typeof ev.alpha === 'number') {
            heading = 360 - ev.alpha;
          }
          if (heading !== null && !Number.isNaN(heading)) {
            state.headingDeg = (heading + 360) % 360;
            renderCompassAndWind();
          }
        }
        if (typeof ev.gamma === 'number') {
          const raw = window.innerWidth > window.innerHeight ? ev.beta : ev.gamma;
          if (typeof raw === 'number') {
            const lean = Math.max(-65, Math.min(65, Math.round(raw - state.leanZero)));
            state.currentLean = lean;
            if (lean < 0 && Math.abs(lean) > state.maxLeanLeft) state.maxLeanLeft = Math.abs(lean);
            if (lean > 0 && lean > state.maxLeanRight) state.maxLeanRight = lean;
            $('leanValue').textContent = `${Math.abs(lean)}°${lean < -2 ? 'I' : lean > 2 ? 'D' : ''}`;
          }
        }
      },
      true
    );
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
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code&wind_speed_unit=kmh`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.current) {
        state.weather = data.current;
        renderWeather();
      }
    } catch (_) {}
  }

  function weatherCodeEmoji(code) {
    if (code === 0) return '☀️';
    if (code <= 3) return '⛅';
    if (code <= 48) return '🌫️';
    if (code <= 67) return '🌧️';
    if (code <= 77) return '❄️';
    if (code <= 82) return '🌦️';
    return '⛈️';
  }

  function renderWeather() {
    const w = state.weather;
    if (!w) return;
    $('tempValue').textContent = `${Math.round(w.temperature_2m)}°C`;
    $('weatherEmoji').textContent = weatherCodeEmoji(w.weather_code);
    $('windSpeedValue').textContent = `${Math.round(w.wind_speed_10m)} km/h`;
    renderCompassAndWind();
  }

  function renderCompassAndWind() {
    const h = Math.round(state.headingDeg);
    $('cardinalDir').textContent = degToCardinal(h);
    $('headingDeg').textContent = `${h}°`;
    $('compassNeedle').style.transform = `rotate(${h}deg)`;

    const w = state.weather;
    if (!w) return;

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
    const totalLen = 320;
    const arcEl = $('speedArcFill');
    arcEl.style.strokeDashoffset = String(totalLen * (1 - ratio));
    arcEl.style.stroke =
      state.speedKmh > state.speedLimit
        ? 'var(--danger)'
        : state.speedKmh > state.speedLimit * 0.85
        ? 'var(--warn)'
        : 'var(--accent)';

    if (state.altitudeM !== null) {
      $('altitudeValue').textContent = state.altitudeM;
    }

    $('odoValue').textContent = (state.odoKm * factor).toFixed(1);
    $('tripADist').textContent = (state.tripA.distKm * factor).toFixed(1);
    $('tripBDist').textContent = (state.tripB.distKm * factor).toFixed(1);
    document.querySelectorAll('.card-trips small').forEach((el) => (el.textContent = unitDist));
    $('tripATime').textContent = formatDuration(state.tripA.movingSec);
    $('tripBTime').textContent = formatDuration(state.tripB.movingSec);

    renderCompassAndWind();
  }

  // ---------------- LEAFLET + OPENSTREETMAP + OSRM ----------------
  function getTileUrl() {
    if (state.mapTypeSatellite) {
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }
    if (state.theme === 'day') {
      return 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    }
    return 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  }

  function initMap() {
    const start = [-34.6037, -58.3816];
    state.map = L.map('mapContainer', {
      center: start,
      zoom: 15,
      zoomControl: false
    });

    state.tileLayer = L.tileLayer(getTileUrl(), {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(state.map);

    state.tileLayer.on('tileerror', () => {
      if (!state.tileLayer._fallbackUsed) {
        state.tileLayer._fallbackUsed = true;
        state.tileLayer.setUrl('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
      }
    });

    setTimeout(() => state.map && state.map.invalidateSize(), 300);
    window.addEventListener('resize', () => state.map && state.map.invalidateSize());

    const motoIcon = L.divIcon({
      className: 'moto-pin-wrap',
      html: `<div style="width:26px;height:26px;border-radius:50%;background:#00e5ff;border:3px solid #05070b;box-shadow:0 0 12px #00e5ff;display:flex;align-items:center;justify-content:center;font-size:13px;">🏍️</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });

    state.motoMarker = L.marker(start, { icon: motoIcon }).addTo(state.map);
  }

  function refreshMapTiles() {
    if (!state.map || !state.tileLayer) return;
    state.tileLayer.setUrl(getTileUrl());
  }

  function updateMapPosition() {
    if (!state.map || state.lat === null) return;
    const pos = [state.lat, state.lng];
    if (state.motoMarker) state.motoMarker.setLatLng(pos);
    if (state.followMoto) {
      state.map.panTo(pos, { animate: true });
    }
  }

  async function searchDestination(query) {
    const q = query.trim();
    if (!q) return;
    const resultsEl = $('searchResults');
    resultsEl.innerHTML = '<div class="search-result-item">Buscando…</div>';
    resultsEl.classList.remove('hidden');

    try {
      let url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`;
      if (state.lat !== null) {
        const d = 0.6;
        url += `&viewbox=${state.lng - d},${state.lat + d},${state.lng + d},${state.lat - d}`;
      }
      const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
      const items = await res.json();

      if (!items.length) {
        resultsEl.innerHTML = '<div class="search-result-item">Sin resultados</div>';
        return;
      }

      resultsEl.innerHTML = '';
      items.forEach((item) => {
        const div = document.createElement('div');
        div.className = 'search-result-item';
        div.textContent = item.display_name;
        div.addEventListener('click', () => {
          resultsEl.classList.add('hidden');
          computeRoute(Number(item.lat), Number(item.lon), item.display_name.split(',')[0]);
        });
        resultsEl.appendChild(div);
      });
    } catch (_) {
      resultsEl.classList.add('hidden');
      showToast('Error al buscar destino');
    }
  }

  async function computeRoute(destLat, destLng, label) {
    const origin = state.lat !== null ? [state.lat, state.lng] : [state.map.getCenter().lat, state.map.getCenter().lng];
    clearRoute();
    $('routeBanner').classList.remove('hidden');
    $('routeInstruction').textContent = `Calculando ruta a ${label}…`;
    $('routeMeta').textContent = '--';

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(url);
      const data = await res.json();

      if (!data.routes || !data.routes.length) {
        showToast('No se encontró ruta');
        $('routeBanner').classList.add('hidden');
        return;
      }

      const route = data.routes[0];
      const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      state.routeLine = L.polyline(coords, { color: '#00e5ff', weight: 5, opacity: 0.9 }).addTo(state.map);
      state.destMarker = L.marker([destLat, destLng]).addTo(state.map).bindPopup(label);

      state.followMoto = false;
      $('btnRecenter').classList.remove('active');
      state.map.fitBounds(state.routeLine.getBounds(), { padding: [36, 36] });

      const km = (route.distance / 1000).toFixed(1);
      const mins = Math.round(route.duration / 60);
      const firstStep = route.legs?.[0]?.steps?.[0]?.name || label;

      $('routeInstruction').textContent = `Rumbo: ${firstStep}`;
      $('routeMeta').textContent = `${km} km · ${mins} min`;
    } catch (_) {
      showToast('Error al calcular ruta');
      $('routeBanner').classList.add('hidden');
    }
  }

  function clearRoute() {
    if (state.routeLine) {
      state.map.removeLayer(state.routeLine);
      state.routeLine = null;
    }
    if (state.destMarker) {
      state.map.removeLayer(state.destMarker);
      state.destMarker = null;
    }
    $('routeBanner').classList.add('hidden');
  }

  // ---------------- MUSIC CONTROLLER + MEDIA SESSION ----------------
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

    const playAudio = async () => {
      if (!state.playlist.length) {
        showToast('Cargá tus MP3 con 📁 o abrí Spotify con 🎧');
        return;
      }
      try {
        await audio.play();
        state.isPlaying = true;
        $('btnPlayPause').textContent = '⏸';
      } catch (_) {}
    };

    const pauseAudio = () => {
      audio.pause();
      state.isPlaying = false;
      $('btnPlayPause').textContent = '▶';
    };

    $('btnPlayPause').addEventListener('click', () => (state.isPlaying ? pauseAudio() : playAudio()));
    $('btnPrevTrack').addEventListener('click', () => loadTrack(state.trackIndex - 1, state.isPlaying));
    $('btnNextTrack').addEventListener('click', () => loadTrack(state.trackIndex + 1, state.isPlaying));
    $('btnVolDown').addEventListener('click', () => {
      audio.volume = Math.max(0, audio.volume - 0.15);
      showToast(`Volumen: ${Math.round(audio.volume * 100)}%`);
    });
    $('btnVolUp').addEventListener('click', () => {
      audio.volume = Math.min(1, audio.volume + 0.15);
      showToast(`Volumen: ${Math.round(audio.volume * 100)}%`);
    });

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

    $('btnOpenSpotify').addEventListener('click', () => {
      window.open('https://open.spotify.com/', '_blank', 'noopener');
    });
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
        const speedMs = (75 + Math.sin(tick * 0.2) * 25) / 3.6;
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
      $('btnTheme').textContent = state.theme === 'night' ? '🌙' : '☀️';
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
      refreshMapTiles();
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
      const text = `🏍️ Ubicación desde MotoCockpit GPS: ${link}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Mi ubicación en moto', text, url: link });
          return;
        } catch (_) {}
      }
      navigator.clipboard?.writeText(text);
      showToast('Enlace SOS copiado');
    });

    $('btnDemoMode').addEventListener('click', toggleDemoMode);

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

    $('btnRecenter').addEventListener('click', () => {
      state.followMoto = !state.followMoto;
      $('btnRecenter').classList.toggle('active', state.followMoto);
      if (state.followMoto) updateMapPosition();
    });

    $('btnMapType').addEventListener('click', () => {
      state.mapTypeSatellite = !state.mapTypeSatellite;
      $('btnMapType').classList.toggle('active', state.mapTypeSatellite);
      refreshMapTiles();
    });

    $('btnClearRoute').addEventListener('click', clearRoute);

    $('btnSearch').addEventListener('click', () => searchDestination($('searchInput').value));
    $('searchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') searchDestination($('searchInput').value);
    });

    document.querySelectorAll('.poi-btn').forEach((btn) => {
      btn.addEventListener('click', () => searchDestination(btn.dataset.poi));
    });

    // Settings
    $('btnSettings').addEventListener('click', () => {
      $('speedUnitSelect').value = state.unit;
      $('speedLimitInput').value = state.speedLimit;
      $('odoInput').value = state.odoKm.toFixed(1);
      $('settingsModal').classList.remove('hidden');
    });
    $('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));

    $('btnSaveSettings').addEventListener('click', () => {
      state.unit = $('speedUnitSelect').value;
      state.speedLimit = Number($('speedLimitInput').value || 110);
      state.odoKm = Number($('odoInput').value || 0);
      localStorage.setItem(STORAGE_KEYS.UNIT, state.unit);
      localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(state.speedLimit));
      saveTrips();
      renderTelemetry();
      $('settingsModal').classList.add('hidden');
      showToast('Configuración guardada');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    startClock();
    initBattery();
    initMap();
    bindEvents();
    initMusic();
    initDeviceOrientation();
    startGeolocation();
    renderTelemetry();
  });
})();
