// MotoCockpit GPS — Dashboard web para motocicleta
// Usa Google Maps JavaScript API (importLibrary, AdvancedMarkerElement, Route.computeRoutes, PlaceAutocompleteElement)
// y Open-Meteo API para clima, viento y elevación de respaldo.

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

    // Google Maps objects
    map: null,
    motoMarker: null,
    trafficLayer: null,
    trafficEnabled: false,
    mapTypeSatellite: false,
    routePolylines: [],
    poiMarkers: [],
    destMarker: null,
    mapsLoaded: false,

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

  // DOM helpers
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
      const now = new Date();
      $('clockDisplay').textContent = now.toLocaleTimeString('es-AR', {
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
        const icon = bat.charging ? '⚡' : '🔋';
        const el = $('batteryDisplay');
        el.textContent = `${icon} ${pct}%`;
        el.className = 'pill ' + (pct <= 20 && !bat.charging ? 'pill-danger' : 'pill-neutral');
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
      $('wakeLockBadge').className = 'pill pill-ok';
      $('wakeLockBadge').textContent = '☀️ Activa';
      state.wakeLock.addEventListener('release', () => {
        $('wakeLockBadge').className = 'pill pill-neutral';
        $('wakeLockBadge').textContent = '☀️ Pantalla';
      });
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
    gpsPill.className = 'pill ' + ((accuracy || 10) <= 25 ? 'pill-ok' : 'pill-warn');

    // Distance & speed calculation
    let dtSec = 0;
    let deltaKm = 0;
    if (state.lastPos && state.lastPosTime) {
      dtSec = (now - state.lastPosTime) / 1000;
      deltaKm = haversineKm(state.lastPos.lat, state.lastPos.lng, latitude, longitude);
      // Filter GPS jitter when stationary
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
      $('altitudeSource').textContent = 'GPS directo';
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
      $('gpsStatus').className = 'pill pill-danger';
      return;
    }
    navigator.geolocation.watchPosition(
      (pos) => {
        if (!state.demoMode) onPositionUpdate(pos);
      },
      (err) => {
        if (!state.demoMode) {
          $('gpsStatus').textContent = 'GPS bloqueado';
          $('gpsStatus').className = 'pill pill-danger';
          console.warn('Geolocation error:', err.message);
        }
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }

  // ---------------- COMPASS & LEAN ANGLE ----------------
  function initDeviceOrientation() {
    const handler = (ev) => {
      // Compass heading when stopped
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
      // Lean angle (gamma for portrait/landscape approximation)
      if (typeof ev.gamma === 'number') {
        const raw = window.innerWidth > window.innerHeight ? ev.beta : ev.gamma;
        if (typeof raw === 'number') {
          const lean = Math.max(-65, Math.min(65, Math.round(raw - state.leanZero)));
          state.currentLean = lean;
          if (lean < 0 && Math.abs(lean) > state.maxLeanLeft) state.maxLeanLeft = Math.abs(lean);
          if (lean > 0 && lean > state.maxLeanRight) state.maxLeanRight = lean;
          $('leanValue').textContent = `${Math.abs(lean)}°${lean < -2 ? 'I' : lean > 2 ? 'D' : ''}`;
          $('leanMax').textContent = `Máx: ${state.maxLeanLeft}°I / ${state.maxLeanRight}°D`;
        }
      }
    };
    window.addEventListener('deviceorientation', handler, true);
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
        $('altitudeSource').textContent = 'Modelo digital (DEM)';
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
    } catch (err) {
      console.warn('Weather fetch failed:', err);
    }
  }

  function weatherCodeInfo(code) {
    if (code === 0) return ['☀️', 'Despejado'];
    if (code <= 3) return ['⛅', 'Parcial nublado'];
    if (code <= 48) return ['🌫️', 'Niebla'];
    if (code <= 67) return ['🌧️', 'Lluvia'];
    if (code <= 77) return ['❄️', 'Nieve'];
    if (code <= 82) return ['🌦️', 'Chaparrones'];
    return ['⛈️', 'Tormenta'];
  }

  function renderWeather() {
    const w = state.weather;
    if (!w) return;
    $('tempValue').textContent = `${Math.round(w.temperature_2m)}°C`;
    $('feelsLikeValue').textContent = `Sensación: ${Math.round(w.apparent_temperature)}°C`;
    const [emoji, desc] = weatherCodeInfo(w.weather_code);
    $('weatherEmoji').textContent = emoji;
    $('weatherDesc').textContent = desc;

    $('windSpeedValue').textContent = `${Math.round(w.wind_speed_10m)} km/h`;
    $('windGustValue').textContent = `${Math.round(w.wind_gusts_10m)} km/h`;
    $('windFromDir').textContent = `${degToCardinal(w.wind_direction_10m)} (${Math.round(w.wind_direction_10m)}°)`;

    // Alerts for riders
    const alertEl = $('weatherAlertBanner');
    if (w.wind_gusts_10m >= 40) {
      alertEl.textContent = `⚠️ Ráfagas fuertes (${Math.round(w.wind_gusts_10m)} km/h) — Precaución en ruta`;
      alertEl.classList.remove('hidden');
    } else if (w.temperature_2m <= 5) {
      alertEl.textContent = `❄️ Baja temperatura (${Math.round(w.temperature_2m)}°C) — Posible hielo en calzada`;
      alertEl.classList.remove('hidden');
    } else {
      alertEl.classList.add('hidden');
    }

    renderCompassAndWind();
  }

  function renderCompassAndWind() {
    const h = Math.round(state.headingDeg);
    $('cardinalDir').textContent = degToCardinal(h);
    $('headingDeg').textContent = `${h}°`;
    $('compassNeedle').style.transform = `rotate(${h}deg)`;

    const w = state.weather;
    if (!w) return;

    // Relative wind angle: where wind is coming FROM relative to motorcycle nose (0 = front)
    const rel = ((w.wind_direction_10m - state.headingDeg) % 360 + 360) % 360;
    const rad = (rel * Math.PI) / 180;
    const speed = w.wind_speed_10m;

    const headwind = Math.round(speed * Math.cos(rad)); // + = en contra, - = a favor
    const crosswind = Math.round(speed * Math.sin(rad)); // + = derecha, - = izquierda

    const arrow = $('windArrowGroup');
    arrow.setAttribute('transform', `translate(60,60) rotate(${rel.toFixed(1)})`);
    arrow.setAttribute('opacity', '1');

    const badge = $('windTypeBadge');
    let label = '';
    let cls = 'crosswind';

    if (rel <= 35 || rel >= 325) {
      label = 'EN CONTRA';
      cls = 'headwind';
    } else if (rel >= 145 && rel <= 215) {
      label = 'A FAVOR';
      cls = 'tailwind';
    } else if (rel > 35 && rel < 145) {
      label = rel < 65 ? 'DIAG. DERECHA' : rel > 115 ? 'COLA DERECHA' : 'LATERAL DER.';
      cls = 'crosswind';
    } else {
      label = rel > 295 ? 'DIAG. IZQ.' : rel < 245 ? 'COLA IZQ.' : 'LATERAL IZQ.';
      cls = 'crosswind';
    }

    badge.textContent = label;
    badge.className = `wind-badge ${cls}`;

    const hwText = headwind >= 0 ? `${headwind} contra` : `${Math.abs(headwind)} favor`;
    const cwText = Math.abs(crosswind) > 2 ? ` · ${Math.abs(crosswind)} ${crosswind > 0 ? 'der' : 'izq'}` : '';
    $('windComponentText').textContent = `${hwText}${cwText} km/h`;
  }

  // ---------------- TELEMETRY RENDER ----------------
  function formatDuration(sec) {
    const s = Math.floor(sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderTelemetry() {
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const unitSpeed = state.unit === 'mph' ? 'mph' : 'km/h';
    const unitDist = state.unit === 'mph' ? 'mi' : 'km';

    const dispSpeed = Math.round(state.speedKmh * factor);
    const dispMax = Math.round(state.maxSpeedKmh * factor);
    const avgKmh = state.tripA.movingSec > 5 ? (state.tripA.distKm / (state.tripA.movingSec / 3600)) : 0;
    const dispAvg = Math.round(avgKmh * factor);

    $('speedValue').textContent = dispSpeed;
    $('speedUnit').textContent = unitSpeed;
    $('maxSpeedValue').textContent = dispMax;
    $('avgSpeedValue').textContent = dispAvg;

    // SVG Arc (max 200 km/h)
    const maxArcSpeed = 200;
    const ratio = Math.min(1, state.speedKmh / maxArcSpeed);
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

    // Trips
    $('odoValue').textContent = (state.odoKm * factor).toFixed(1);
    $('tripADist').textContent = (state.tripA.distKm * factor).toFixed(1);
    $('tripBDist').textContent = (state.tripB.distKm * factor).toFixed(1);
    document.querySelectorAll('.trip-dist small').forEach((el) => (el.textContent = unitDist));

    $('tripATime').textContent = formatDuration(state.tripA.movingSec);
    $('tripBTime').textContent = formatDuration(state.tripB.movingSec);

    const avgA = state.tripA.movingSec > 5 ? Math.round((state.tripA.distKm / (state.tripA.movingSec / 3600)) * factor) : 0;
    const avgB = state.tripB.movingSec > 5 ? Math.round((state.tripB.distKm / (state.tripB.movingSec / 3600)) * factor) : 0;
    $('tripAAvg').textContent = `${avgA} ${unitSpeed}`;
    $('tripBAvg').textContent = `${avgB} ${unitSpeed}`;

    renderCompassAndWind();
  }

  // ---------------- GOOGLE MAPS PLATFORM INTEGRATION ----------------
  async function loadGoogleMaps() {
    if (!state.apiKey || state.mapsLoaded) return;

    // Bootstrap loader for Google Maps JavaScript API
    await new Promise((resolve, reject) => {
      if (window.google && window.google.maps && window.google.maps.importLibrary) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(state.apiKey)}&v=weekly&language=es&libraries=maps,marker,routes,places&loading=async`;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error('No se pudo cargar Google Maps JS API'));
      document.head.appendChild(script);
    });

    const { Map } = await google.maps.importLibrary('maps');
    const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
    const { PlaceAutocompleteElement } = await google.maps.importLibrary('places');

    $('mapPlaceholder').classList.add('hidden');

    const startCenter = state.lat && state.lng ? { lat: state.lat, lng: state.lng } : { lat: -34.6037, lng: -58.3816 };

    state.map = new Map($('mapContainer'), {
      center: startCenter,
      zoom: 16,
      mapId: 'DEMO_MAP_ID', // Requerido para AdvancedMarkerElement
      internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
      disableDefaultUI: true,
      zoomControl: false,
      gestureHandling: 'greedy',
      colorScheme: state.theme === 'night' ? 'DARK' : 'LIGHT'
    });

    // Custom motorcycle marker
    const motoPin = document.createElement('div');
    motoPin.innerHTML = `<div style="width:28px;height:28px;border-radius:50%;background:#00e5ff;border:3px solid #07090d;box-shadow:0 0 14px #00e5ff;display:flex;align-items:center;justify-content:center;font-size:14px;">🏍️</div>`;
    state.motoMarker = new AdvancedMarkerElement({
      map: state.map,
      position: startCenter,
      content: motoPin,
      title: 'Mi Moto'
    });

    state.trafficLayer = new google.maps.TrafficLayer();

    // Mount modern PlaceAutocompleteElement
    const wrap = $('autocompleteContainer');
    wrap.innerHTML = '';
    const autocomplete = new PlaceAutocompleteElement({
      includedRegionCodes: []
    });
    autocomplete.placeholder = 'Buscar destino en moto...';
    wrap.appendChild(autocomplete);

    autocomplete.addEventListener('gmp-select', async ({ placePrediction }) => {
      try {
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ['displayName', 'location', 'formattedAddress'] });
        if (place.location) {
          computeMotoRoute(place.location, place.displayName || place.formattedAddress || 'Destino');
        }
      } catch (err) {
        showToast('Error al obtener destino');
        console.error(err);
      }
    });

    state.mapsLoaded = true;
    showToast('Google Maps conectado ✓');
  }

  function updateMapPosition() {
    if (!state.mapsLoaded || !state.map || state.lat === null) return;
    const pos = { lat: state.lat, lng: state.lng };
    if (state.motoMarker) state.motoMarker.position = pos;
    if (state.followMoto) {
      state.map.panTo(pos);
    }
  }

  async function computeMotoRoute(destinationLatLng, destLabel) {
    if (!state.mapsLoaded) {
      showToast('Configurá tu Google Maps API Key primero');
      return;
    }
    const origin = state.lat && state.lng ? { lat: state.lat, lng: state.lng } : state.map.getCenter();

    try {
      const { Route } = await google.maps.importLibrary('routes');
      const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');

      clearRoute();
      $('routeBanner').classList.remove('hidden');
      $('routeInstruction').textContent = `Calculando ruta en moto hacia ${destLabel}…`;
      $('routeMeta').textContent = '--';

      let result;
      try {
        result = await Route.computeRoutes({
          origin,
          destination: destinationLatLng,
          travelMode: 'TWO_WHEELER',
          routingPreference: 'TRAFFIC_AWARE',
          fields: ['path', 'distanceMeters', 'durationMillis', 'legs']
        });
      } catch (_) {
        // Fallback to DRIVING if TWO_WHEELER is not supported in this country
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
        $('routeBanner').classList.add('hidden');
        return;
      }

      state.routePolylines = route.createPolylines({
        polylineOptions: {
          strokeColor: '#00e5ff',
          strokeWeight: 6,
          strokeOpacity: 0.9
        }
      });
      state.routePolylines.forEach((p) => p.setMap(state.map));

      state.destMarker = new AdvancedMarkerElement({
        map: state.map,
        position: destinationLatLng,
        title: destLabel
      });

      const km = (route.distanceMeters / 1000).toFixed(1);
      const mins = Math.round(route.durationMillis / 60000);
      const firstStep = route.legs?.[0]?.steps?.[0]?.navigationInstruction?.instructions || `Rumbo a ${destLabel}`;

      $('routeInstruction').textContent = firstStep;
      $('routeMeta').textContent = `${km} km · ${mins} min (Moto)`;
      state.followMoto = false;
      $('btnRecenter').classList.remove('active');
    } catch (err) {
      console.error('Route error:', err);
      showToast('Error al calcular ruta');
      $('routeBanner').classList.add('hidden');
    }
  }

  function clearRoute() {
    state.routePolylines.forEach((p) => p.setMap(null));
    state.routePolylines = [];
    if (state.destMarker) {
      state.destMarker.map = null;
      state.destMarker = null;
    }
    $('routeBanner').classList.add('hidden');
  }

  async function searchNearbyPOI(type) {
    if (!state.mapsLoaded) {
      showToast('Configurá tu API Key para buscar lugares');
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
        showToast('No se encontraron lugares cercanos');
        return;
      }

      places.forEach((pl) => {
        const pin = new PinElement({ background: '#ffb300', borderColor: '#07090d', glyphColor: '#07090d' });
        const marker = new AdvancedMarkerElement({
          map: state.map,
          position: pl.location,
          content: pin,
          title: pl.displayName
        });
        marker.addListener('click', () => computeMotoRoute(pl.location, pl.displayName));
        state.poiMarkers.push(marker);
      });

      // Route to closest one if user taps
      showToast(`${places.length} lugares encontrados (tocá un pin para ir)`);
    } catch (err) {
      console.error('Nearby error:', err);
      showToast('Error buscando lugares cercanos');
    }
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
      state.trackIndex = 0;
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
        showToast('Cargá tus MP3 con 📁 Cargar o abrí Spotify');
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

  // ---------------- DEMO / SIMULATION MODE ----------------
  function toggleDemoMode() {
    state.demoMode = !state.demoMode;
    $('btnDemoMode').classList.toggle('active', state.demoMode);

    if (state.demoMode) {
      showToast('Modo Demo activado: simulando viaje en moto');
      let simLat = state.lat || -34.6037;
      let simLng = state.lng || -58.3816;
      let tick = 0;

      // Seed simulated weather if none
      if (!state.weather) {
        state.weather = {
          temperature_2m: 23,
          apparent_temperature: 21,
          wind_speed_10m: 28,
          wind_direction_10m: 135,
          wind_gusts_10m: 42,
          weather_code: 1
        };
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

  // ---------------- UI EVENTS & SETTINGS ----------------
  function bindEvents() {
    // Theme
    if (state.theme === 'day') document.body.classList.add('theme-day');
    $('btnTheme').addEventListener('click', () => {
      state.theme = state.theme === 'night' ? 'day' : 'night';
      document.body.classList.toggle('theme-day', state.theme === 'day');
      $('btnTheme').textContent = state.theme === 'night' ? '🌙' : '☀️';
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    });

    // Fullscreen
    $('btnFullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        requestWakeLock();
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    // SOS Share
    $('btnSos').addEventListener('click', async () => {
      if (state.lat === null) {
        showToast('Aún no hay ubicación GPS');
        return;
      }
      const link = `https://maps.google.com/?q=${state.lat.toFixed(6)},${state.lng.toFixed(6)}`;
      const text = `🏍️ Ubicación desde mi MotoCockpit GPS: ${link}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Mi ubicación en moto', text, url: link });
          return;
        } catch (_) {}
      }
      navigator.clipboard?.writeText(text);
      showToast('Enlace de ubicación copiado al portapapeles');
    });

    // Demo
    $('btnDemoMode').addEventListener('click', toggleDemoMode);

    // Calibrate lean
    $('btnCalibrateLean').addEventListener('click', () => {
      state.leanZero = state.leanZero + state.currentLean;
      state.maxLeanLeft = 0;
      state.maxLeanRight = 0;
      localStorage.setItem(STORAGE_KEYS.LEAN_ZERO, String(state.leanZero));
      showToast('Inclinómetro calibrado a 0°');
    });

    // Trip resets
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

    // Map controls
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

    // Fallback search when no Maps key yet
    $('btnSearchFallback').addEventListener('click', () => {
      if (!state.mapsLoaded) {
        $('settingsModal').classList.remove('hidden');
      }
    });

    // Settings modal
    const openSettings = () => {
      $('apiKeyInput').value = state.apiKey;
      $('speedUnitSelect').value = state.unit;
      $('speedLimitInput').value = state.speedLimit;
      $('odoInput').value = state.odoKm.toFixed(1);
      $('settingsModal').classList.remove('hidden');
    };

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

      if (newKey !== state.apiKey) {
        state.apiKey = newKey;
        localStorage.setItem(STORAGE_KEYS.API_KEY, newKey);
        if (newKey && !state.mapsLoaded) {
          loadGoogleMaps().catch((err) => showToast(err.message));
        }
      }
      $('settingsModal').classList.add('hidden');
      showToast('Configuración guardada');
    });
  }

  // ---------------- BOOTSTRAP ----------------
  function init() {
    startClock();
    initBattery();
    bindEvents();
    initMusic();
    initDeviceOrientation();
    startGeolocation();
    renderTelemetry();

    if (state.apiKey) {
      loadGoogleMaps().catch((err) => {
        console.error(err);
        showToast('Revisá tu API Key de Google Maps');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
