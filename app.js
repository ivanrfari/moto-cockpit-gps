// MotoCockpit Pro TFT v41.0 — Cordillera Edition (San Luis · Mendoza · San Rafael · Chile CH-60 -> Concon)
// - v40.0: Spatial Corridor, Overture POIs, Offline Glyphs, 3D Bldgs, Circle Draw & Risk Gradient
// - v39.0: BLE Barometer Bridge (S24 FE -> Moto G05), Subtle hPa & Barometric Altitude
// - Beeline Moto II Overhaul (B1-B8): Day/Night/Red-Night, 2-col layout, peripheral turn-soon ring,
//   dynamic zoom & real junction angles, hazard bar, auto-reroute in Route mode, voice/stop controls, compass w/o dest
// - Navigation Engine (#1-#6, #9, #11, #12, #15-#18): Look-Ahead camera padding, polyline projection & trimming,
//   lane guidance & shields, speed-adaptive voice & tap-repeat, waypoint-aware reroute + offline guide,
//   Valhalla motorcycle profiles, long-press map menu, route overview & junction fly-through, forward POIs,
//   current road pill, tunnel dead reckoning, pace-calibrated ETA
// - Hardware & Touring (#19, #24, #27, #28): Volume keys control, TYPE_LIGHT ambient sensor, JSON backup, rest banner

(() => {
  'use strict';

  const STORAGE_KEYS = {
    UNIT: 'moto_speed_unit',
    HEADING_MODE: 'moto_heading_mode',
    MAP_ORIENT: 'moto_map_orient',
    SPEED_LIMIT: 'moto_speed_limit',
    FUEL_RANGE: 'moto_fuel_range_km',
    TANK_LITERS: 'moto_tank_liters',
    AVG_KMPL: 'moto_avg_kmpl',
    AUTO_RIDE: 'moto_auto_ride',
    AUTO_THEME: 'moto_auto_theme',
    AUTO_ZOOM: 'moto_auto_zoom',
    MEDIA_BAR: 'moto_media_bar',
    LAYOUT: 'moto_layout_mode',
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
    RADAR_CACHE: 'moto_radar_cache',
    FAVORITES: 'moto_favorites_v20',
    RECENTS: 'moto_recents_v20',
    ROUTE_CACHE: 'moto_route_cache_v20',
    AUTO_SPEED_LIMIT: 'moto_auto_speed_limit',
    ECO_THERMAL: 'moto_eco_thermal',
    TTS_PAUSE_MUSIC: 'moto_tts_pause_music',
    MAP_DIM: 'moto_map_dim',
    BRIGHTNESS_IDX: 'moto_brightness_idx',
    BEELINE_SUBMODE: 'moto_beeline_submode',
    SKIN: 'moto_tft_skin',
    GLOVE_MODE: 'moto_glove_mode',
    AUTO_VOLUME: 'moto_auto_volume',
    CRASH_DETECT: 'moto_crash_detect',
    EMERGENCY_PHONE: 'moto_emergency_phone',
    LOAD_PROFILE: 'moto_load_profile',
    ROUTE_PROFILE: 'moto_route_profile',
    VOLUME_BUTTONS: 'moto_volume_buttons',
    LIGHT_SENSOR: 'moto_light_sensor',
    REST_REMINDER: 'moto_rest_reminder',
    PACE_FACTORS: 'moto_pace_factors',
    WEATHER_CACHE: 'moto_weather_cache_v30',
    SEARCH_CACHE: 'moto_search_cache_v30',
    DANGER_ZONES: 'moto_danger_zones_v30',
    DANGER_ZONES_ENABLED: 'moto_danger_zones_enabled',
    DANGER_CATS: 'moto_danger_cats_v31',
    AVOID_DANGER_ZONES: 'moto_avoid_danger_zones_v31',
    DANGER_VOICE_FREE_RIDE: 'moto_danger_voice_free_ride_v32',
    CUSTOM_DANGER_PACK: 'moto_custom_danger_pack_v31',
    STRICT_NIGHT_DANGER: 'moto_strict_night_danger_v34',
    RAIN_RADAR: 'moto_rain_radar_v34',
    FREE_RIDE_VOICE: 'moto_free_ride_voice_v35',
    VOICE_ENABLED: 'moto_voice_enabled_v35',
    PMTILES_URL: 'moto_pmtiles_url_v37',
    BLE_BARO: 'moto_ble_baro_v39',
    BUILDINGS_3D: 'moto_buildings_3d_v40',
    MAP_POIS_LAYER: 'moto_map_pois_layer_v40',
    NO_ROAMING: 'moto_no_roaming_v41',
    GPX_TRACK: 'moto_gpx_track_v41',
    GPX_RECORDING: 'moto_gpx_rec_v41'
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
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    sos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>',
    work: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    layoutBal: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="13" y1="4" x2="13" y2="20"/></svg>',
    layoutSport: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l5-5 4 4 7-9"/></svg>',
    layoutMap: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
    wxSun: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2"/></svg>',
    wxCloud: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
    wxFog: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="6" y1="14" x2="18" y2="14"/><line x1="4" y1="19" x2="20" y2="19"/></svg>',
    wxRain: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 13v8M12 15v6M8 13v8M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/></svg>',
    wxStorm: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"/><polyline points="13 11 9 17 15 17 11 23"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    cafe: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>',
    hospital: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    dangerZone: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>'
  };

  const OVERPASS_MIRRORS = [
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass-api.de/api/interpreter'
  ];

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return fallback;
  }

  function detectSensorCaps() {
    if (window.AndroidCockpit && typeof window.AndroidCockpit.getSensorCaps === 'function') {
      try {
        return JSON.parse(window.AndroidCockpit.getSensorCaps());
      } catch (_) {}
    }
    return { native: false, hasCompass: null, hasGyro: null, hasAccel: null };
  }

  function loadLastPos() {
    const p = loadJson(STORAGE_KEYS.LAST_POS, null);
    return p && typeof p.lat === 'number' && typeof p.lng === 'number' ? p : null;
  }

  function loadCachedRadars() {
    const parsed = loadJson(STORAGE_KEYS.RADAR_CACHE, null);
    return parsed && Array.isArray(parsed.items) ? parsed.items : [];
  }

  // #26 Differentiated Haptic Feedback (Native Android Waveform -> Web Vibrate fallback)
  function triggerHaptic(type = 'tap') {
    try {
      if (window.AndroidCockpit && typeof window.AndroidCockpit.vibratePattern === 'function') {
        window.AndroidCockpit.vibratePattern(type);
        return;
      }
      if (navigator.vibrate) {
        if (type === 'danger') navigator.vibrate([60, 50, 60, 50, 90]);
        else if (type === 'warn') navigator.vibrate([45, 55, 45]);
        else if (type === 'confirm') navigator.vibrate(45);
        else navigator.vibrate(18);
      }
    } catch (_) {}
  }

  const sensorCaps = detectSensorCaps();
  const savedLastPos = loadLastPos();

  const state = {
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) || 'kmh',
    headingMode: localStorage.getItem(STORAGE_KEYS.HEADING_MODE) || 'auto',
    mapOrientMode: localStorage.getItem(STORAGE_KEYS.MAP_ORIENT) || 'heading2d',
    speedLimit: Number(localStorage.getItem(STORAGE_KEYS.SPEED_LIMIT) || 110),
    fuelRangeKm: Number(localStorage.getItem(STORAGE_KEYS.FUEL_RANGE) || 360),
    tankLiters: Number(localStorage.getItem(STORAGE_KEYS.TANK_LITERS) || 16),
    avgKmPerL: Number(localStorage.getItem(STORAGE_KEYS.AVG_KMPL) || 0),
    autoRideMode: localStorage.getItem(STORAGE_KEYS.AUTO_RIDE) !== 'false',
    autoTheme: localStorage.getItem(STORAGE_KEYS.AUTO_THEME) !== 'false',
    autoZoom: localStorage.getItem(STORAGE_KEYS.AUTO_ZOOM) !== 'false',
    autoSpeedLimit: localStorage.getItem(STORAGE_KEYS.AUTO_SPEED_LIMIT) !== 'false',
    ecoThermalEnabled: localStorage.getItem(STORAGE_KEYS.ECO_THERMAL) !== 'false',
    ecoThermalActive: false,
    batteryTempC: null,
    ttsPauseMusic: localStorage.getItem(STORAGE_KEYS.TTS_PAUSE_MUSIC) === 'true',
    mapDimLevel: Number(localStorage.getItem(STORAGE_KEYS.MAP_DIM) || 0),
    brightnessIdx: Number(localStorage.getItem(STORAGE_KEYS.BRIGHTNESS_IDX) || 0),
    beelineSubmode: localStorage.getItem(STORAGE_KEYS.BEELINE_SUBMODE) || 'route',
    skin: localStorage.getItem(STORAGE_KEYS.SKIN) || 'voge',
    gloveMode: localStorage.getItem(STORAGE_KEYS.GLOVE_MODE) === 'true',
    autoVolume: localStorage.getItem(STORAGE_KEYS.AUTO_VOLUME) !== 'false',
    crashDetect: localStorage.getItem(STORAGE_KEYS.CRASH_DETECT) !== 'false',
    emergencyPhone: localStorage.getItem(STORAGE_KEYS.EMERGENCY_PHONE) || '',
    loadProfile: localStorage.getItem(STORAGE_KEYS.LOAD_PROFILE) || 'solo',
    routeProfile: localStorage.getItem(STORAGE_KEYS.ROUTE_PROFILE) || 'fast',
    volumeButtonsEnabled: localStorage.getItem(STORAGE_KEYS.VOLUME_BUTTONS) === 'true',
    lightSensorEnabled: localStorage.getItem(STORAGE_KEYS.LIGHT_SENSOR) !== 'false',
    bleBaroEnabled: localStorage.getItem(STORAGE_KEYS.BLE_BARO) !== 'false',
    baroPressureHpa: null,
    baroSource: '',
    baroRssi: null,
    baroPeerBat: null,
    baroUpdatedAt: 0,
    baroQnhHpa: null,
    baroQnhCalibratedByGps: false,
    baroHistory: [],
    baroDropWarn: false,
    lastBaroAltPos: null,
    restReminderEnabled: localStorage.getItem(STORAGE_KEYS.REST_REMINDER) !== 'false',
    paceFactors: loadJson(STORAGE_KEYS.PACE_FACTORS, { city: 1.0, highway: 1.0 }),
    lastMovingTime: 0,
    crashImpactTime: 0,
    crashModalOpen: false,
    lastCrosswindSpokenAt: 0,
    lastIceSpokenAt: 0,
    lastFogSpokenAt: 0,
    lastAutoVolSteps: 0,
    fuelPlanMidPt: null,
    lastRoadLimitFetchTime: 0,
    lastRoadLimitCenter: null,
    manualLimitUntil: 0,
    roundaboutZoomActive: false,
    offlineDownloading: false,
    mediaBarEnabled: localStorage.getItem(STORAGE_KEYS.MEDIA_BAR) !== 'false',
    mediaPlaying: true,
    layoutMode: localStorage.getItem(STORAGE_KEYS.LAYOUT) || 'balanced',
    radarsEnabled: localStorage.getItem(STORAGE_KEYS.RADARS_ENABLED) !== 'false',
    odoKm: Number(localStorage.getItem(STORAGE_KEYS.ODO) || 0),
    tripA: loadTrip(STORAGE_KEYS.TRIP_A),
    tripB: loadTrip(STORAGE_KEYS.TRIP_B),
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'night',
    manualThemeOverride: false,
    leanZero: Number(localStorage.getItem(STORAGE_KEYS.LEAN_ZERO) || 0),
    glassTint: Number(localStorage.getItem(STORAGE_KEYS.GLASS_TINT) || 84),
    accent: localStorage.getItem(STORAGE_KEYS.ACCENT) || 'cyan',
    reducedMotion: localStorage.getItem(STORAGE_KEYS.REDUCED_MOTION) === 'true',

    // Hardware sensor capabilities
    nativeSensors: Boolean(sensorCaps.native),
    hasCompassSensor: sensorCaps.hasCompass === true,
    hasAccelSensor: sensorCaps.hasAccel === true,
    hasGyroSensor: sensorCaps.hasGyro === true,

    // Lean & G-Force & Sprint Performance (#33)
    rawLeanDeg: 0,
    currentLean: 0,
    maxLeanLeft: 0,
    maxLeanRight: 0,
    gravitySmooth: null,
    longG: 0,
    maxBrakeG: 0,
    maxAccelG: 0,
    sprintArmed: true,
    sprintStartMs: 0,
    best0to60: null,
    best0to100: null,

    // GPS & Heading Fusion state
    lat: null,
    lng: null,
    displayLat: null,
    displayLng: null,
    mapInteracting: false,
    fallbackCenter: savedLastPos || { lat: -34.6037, lng: -58.3816 },
    gpsAccuracyM: null,
    speedKmh: 0,
    displaySpeedKmh: 0,
    maxSpeedKmh: Number(loadTrip(STORAGE_KEYS.TRIP_A)?.maxSpeedKmh || 0),
    targetHeadingDeg: 0,
    displayHeadingDeg: 0,
    mapVisualHeadingDeg: 0,
    headingInitialized: false,
    headingSource: 'GPS',
    lastGpsHeadingTime: 0,
    gpsAnchorPos: null,
    lastMapHeadingApplied: null,
    lastMapHeadingTime: 0,
    lastManualZoomTime: 0,
    lastAutoZoomBucket: null,

    altitudeM: null,
    prevAltM: null,
    gradePct: 0,
    lastPos: null,
    lastPosTime: null,
    isRidingUI: false,
    isStoppedUI: false,
    slowSince: 0,
    stoppedSince: 0,
    continuousRideSec: 0,
    restReminded: false,
    rainLocked: false,
    needleSweeping: false,

    followMoto: true,
    windOverlayEnabled: true,
    voiceEnabled: localStorage.getItem(STORAGE_KEYS.VOICE_ENABLED) !== 'false',
    freeRideVoice: localStorage.getItem(STORAGE_KEYS.FREE_RIDE_VOICE) === 'true',
    isSpeaking: false,
    beelineMode: false,
    isOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
    searchOpen: false,
    searchResults: [],
    searchReqSeq: 0,
    favorites: loadJson(STORAGE_KEYS.FAVORITES, { home: null, work: null }),
    recents: loadJson(STORAGE_KEYS.RECENTS, []),

    weather: null,
    rain2hChip: '',
    hazardState: null,
    sunriseIso: null,
    sunsetIso: null,
    lastWeatherFetch: 0,
    lastElevFetch: 0,

    // OSM Road Hazards (Offline AR Pack + Live Overpass) & Sharp Curves (#8, #9, #10, #11)
    liveRadars: loadCachedRadars(),
    offlineRadars: [],
    offlinePois: [],
    radars: loadCachedRadars(),
    lastRadarFetchCenter: null,
    lastRadarFetchTime: 0,
    radarFetching: false,
    activeRadarAlert: null,
    sharpCurveAlert: null,
    radarSpokenAt: {},

    // PMTiles Single-File Offline Map & Custom Danger-Zone Polygon / Circle Draw (v37/v40)
    pmtilesProtocol: null,
    pmtilesActive: null,
    polyDrawActive: false,
    polyDrawMode: 'polygon',
    polyDrawPoints: [],
    polyDrawCircleCenter: null,
    polyDrawCircleRadiusM: 500,
    pendingDangerRing: null,
    buildings3dEnabled: localStorage.getItem(STORAGE_KEYS.BUILDINGS_3D) === 'true',
    mapPoisLayerEnabled: localStorage.getItem(STORAGE_KEYS.MAP_POIS_LAYER) === 'true',

    // Live RainViewer Precipitation Radar (#9)
    rainRadarEnabled: localStorage.getItem(STORAGE_KEYS.RAIN_RADAR) === 'true',
    rainRadarHost: 'https://tilecache.rainviewer.com',
    rainRadarFrames: [],
    rainRadarIdx: 0,
    rainRadarPlaying: false,
    rainRadarLastFetch: 0,
    rainRadarTimer: null,

    // Low-Fuel Detour Suggestion (#28)
    fuelDetourStation: null,
    lastFuelSearchTime: 0,

    // Off-route Auto-Reroute (#1) & Alternative Routes (#2)
    offRouteCount: 0,
    lastRerouteTime: 0,
    rerouting: false,
    candidateRoutes: [],
    selectedRouteIdx: 0,
    routeMetaAlerts: [],

    // MapLibre GL JS Map state
    map: null,
    motoMarker: null,
    mapTypeSatellite: false,
    styleFallbackActive: false,
    activeRouteGeoJson: null,
    traveledRouteGeoJson: null,
    offRouteGuideGeoJson: null,
    offRouteReturnHint: null,
    altRoutesGeoJson: null,
    poiMarkers: [],
    destMarker: null,
    lpMarker: null,
    mapsLoaded: false,

    // v27 runtime trackers
    routeOverviewActive: false,
    lastAppliedPaddingTop: -1,
    lastSplitTime: 0,
    lastSplitPos: null,
    // v30 native GNSS, resilient cache, free-ride & danger zones
    nativeGps: false,
    nativeGpsAvailable: Boolean(sensorCaps?.hasNativeGps),
    gpsSatUsed: 0,
    gpsSatTotal: 0,
    gpsAltIsMsl: false,
    weatherBackoffUntil: 0,
    weatherFromCache: false,
    weatherCachedAt: 0,
    currentRoadName: '',
    currentRoadRef: '',
    osmRoadMaxSpeed: 0,
    dangerZones: loadJson(STORAGE_KEYS.DANGER_ZONES, []),
    dangerZonesEnabled: localStorage.getItem(STORAGE_KEYS.DANGER_ZONES_ENABLED) !== 'false',
    dangerCats: loadJson(STORAGE_KEYS.DANGER_CATS, { danger: true, robbery: true, medium: true, incident: true }),
    avoidDangerZones: localStorage.getItem(STORAGE_KEYS.AVOID_DANGER_ZONES) !== 'false',
    dangerVoiceFreeRide: localStorage.getItem(STORAGE_KEYS.DANGER_VOICE_FREE_RIDE) === 'true',
    strictNightDanger: localStorage.getItem(STORAGE_KEYS.STRICT_NIGHT_DANGER) !== 'false',
    customDangerPack: loadJson(STORAGE_KEYS.CUSTOM_DANGER_PACK, null),
    presetDangerZones: [],
    presetPackMeta: null,
    activeDangerZoneAlert: null,
    dangerZoneSpokenAt: {},
    editingDangerZoneId: null,
    pendingDangerLatLng: null,
    lastRoadQueryAt: 0,
    lastRoadQueryPos: null,
    deadReckoningActive: false,
    lastRealGpsTime: 0,
    lastDrTickTime: 0,
    lightDarkSince: 0,
    lightBrightSince: 0,
    manualThemeUntil: 0,
    longPressTarget: null,
    junctionList: [],
    junctionPreviewIdx: 0,
    nextRestRemindSec: 5400,
    paceWindowStartDistKm: 0,
    paceWindowStartSec: 0,

    activeRoute: null,
    wakeLock: null,

    // v41.0 Cordillera Edition state (San Luis · Mendoza · San Rafael · Chile CH-60 -> Concón)
    noRoamingMode: localStorage.getItem(STORAGE_KEYS.NO_ROAMING) === 'true',
    gpxRecordingEnabled: localStorage.getItem(STORAGE_KEYS.GPX_RECORDING) !== 'false',
    gpxPoints: loadJson(STORAGE_KEYS.GPX_TRACK, []),
    gpxLastSavedAt: 0,
    gpxLastPtTime: 0,
    weatherRefAltM: null,
    climbFuelMult: 1.0,
    downhillAccumM: 0,
    downhillAlert: null,
    lastDownhillSpokenAt: 0,
    lastZondaSpokenAt: 0,
    lastLastFuelSpokenId: '',
    landmarkAnnouncedAt: {},
    baroLastLandmarkCalibId: '',
    crashCountdownActive: false,
    manualSosOpen: false
  };

  function loadTrip(key) {
    const t = loadJson(key, { distKm: 0, movingSec: 0 });
    return {
      distKm: Number(t?.distKm || 0),
      movingSec: Number(t?.movingSec || 0),
      maxSpeedKmh: Number(t?.maxSpeedKmh || 0),
      maxAltM: typeof t?.maxAltM === 'number' ? t.maxAltM : null,
      elevGainM: Number(t?.elevGainM || 0),
      elevLossM: Number(t?.elevLossM || 0),
      lastTrackedAltM: typeof t?.lastTrackedAltM === 'number' ? t.lastTrackedAltM : null
    };
  }

  function saveTrips() {
    localStorage.setItem(STORAGE_KEYS.ODO, state.odoKm.toFixed(3));
    localStorage.setItem(STORAGE_KEYS.TRIP_A, JSON.stringify(state.tripA));
    localStorage.setItem(STORAGE_KEYS.TRIP_B, JSON.stringify(state.tripB));
  }

  // ---------------- v41.0 CORDILLERA ENGINE (ITEMS #2–#16) ----------------
  function syncOfflineMode(notify = false) {
    const netOffline = typeof navigator !== 'undefined' ? !navigator.onLine : false;
    state.isOffline = Boolean(state.noRoamingMode || netOffline);
    if ($('noRoamingToggle')) $('noRoamingToggle').checked = state.noRoamingMode;
    updateDynamicIsland();
    if (notify) {
      showFeedback(
        state.noRoamingMode ? 'Modo Sin Roaming activo' : (netOffline ? 'Sin señal móvil' : 'Modo online activo'),
        state.noRoamingMode ? '100% offline · packs locales y GPS' : 'Tráfico de datos permitido',
        state.noRoamingMode ? 'warn' : 'ok',
        state.noRoamingMode ? 'lock' : 'check'
      );
    }
  }

  function stripAccents(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function getMountainPasses() {
    return window.CUYO_MOUNTAIN_PASSES && Array.isArray(window.CUYO_MOUNTAIN_PASSES.items)
      ? window.CUYO_MOUNTAIN_PASSES.items
      : [];
  }

  function findNearestMountainPass(lat, lng) {
    const list = getMountainPasses();
    if (!list.length || typeof lat !== 'number' || typeof lng !== 'number') return null;
    let best = null;
    let bestKm = Infinity;
    for (const p of list) {
      const d = haversineKm(lat, lng, p.lat, p.lng);
      if (d < bestKm) {
        bestKm = d;
        best = p;
      }
    }
    if (!best) return null;
    const brg = bearingDeg(best.lat, best.lng, lat, lng);
    return { pass: best, distKm: bestKm, bearingFromPass: brg, cardinalFromPass: degToCardinal(brg) };
  }

  function searchOfflineMountainPasses(query) {
    const q = stripAccents(query).trim();
    if (q.length < 2) return [];
    const hits = [];
    for (const p of getMountainPasses()) {
      const hay = stripAccents(`${p.name} ${p.route} ${p.note} ${p.country === 'CL' ? 'chile' : 'argentina'}`);
      if (!hay.includes(q)) continue;
      hits.push({
        name: p.name,
        address: `${p.altM} m · ${p.route} · ${p.country === 'CL' ? 'CL' : 'AR'} · Offline`,
        lat: p.lat,
        lng: p.lng,
        altM: p.altM,
        passOffline: true
      });
    }
    return hits.slice(0, 6);
  }

  function getBinationalCountry(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number') return 'AR';
    if (lat < -37.5 || lat > -30.5) return 'AR';
    // Approximate Andean watershed divide AR/CL (San Juan -> Mendoza -> Neuquén)
    const pts = [
      [-30.5, -70.40],
      [-31.5, -70.55],
      [-32.5, -70.12],
      [-32.825, -70.072],
      [-33.5, -69.85],
      [-34.5, -70.05],
      [-35.9, -70.40],
      [-37.5, -71.10]
    ];
    let borderLng = -70.072;
    for (let i = 1; i < pts.length; i++) {
      const [lat0, lng0] = pts[i - 1];
      const [lat1, lng1] = pts[i];
      if (lat <= lat0 && lat >= lat1) {
        const t = (lat0 - lat) / Math.max(1e-6, lat0 - lat1);
        borderLng = lng0 + t * (lng1 - lng0);
        break;
      }
    }
    return lng < borderLng ? 'CL' : 'AR';
  }

  function buildOfflineMountainSosInfo(lat, lng, altM = state.altitudeM) {
    const hasFix = typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng);
    const country = hasFix ? getBinationalCountry(lat, lng) : 'AR';
    const emergencyLine = country === 'CL'
      ? 'CHILE · Carabineros 133 · SAMU 131 · Bomberos 132'
      : 'ARGENTINA · 911 · SAME 107 · Gendarmería';
    const coordsStr = hasFix ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'Sin GPS';
    const altStr = typeof altM === 'number' && Number.isFinite(altM) ? `${Math.round(altM)} msnm` : '-- m';
    let refStr = 'Sin referencia cercana';
    if (hasFix) {
      const near = findNearestMountainPass(lat, lng);
      if (near && near.distKm <= 160) {
        refStr = near.distKm < 0.8
          ? `${near.pass.route} · En ${near.pass.name} (${near.pass.altM} m)`
          : `${near.pass.route} · ${near.distKm.toFixed(1)} km al ${near.cardinalFromPass} de ${near.pass.name}`;
      }
    }
    const mapLink = hasFix
      ? `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=16/${lat.toFixed(6)}/${lng.toFixed(6)}`
      : '';
    const shareBody = `SOS MotoCockpit (${country}): ${coordsStr} · ${altStr}. Ref: ${refStr}.${mapLink ? ' ' + mapLink : ''}`;
    return { country, emergencyLine, coordsStr, altStr, refStr, shareBody, mapLink };
  }

  function renderCrashMountainCard() {
    const c = state.lat !== null && state.lng !== null ? { lat: state.lat, lng: state.lng } : getActiveCenter();
    const info = buildOfflineMountainSosInfo(state.lat !== null ? state.lat : c.lat, state.lng !== null ? state.lng : c.lng, state.altitudeM);
    if ($('crashCountryBadge')) $('crashCountryBadge').textContent = info.emergencyLine;
    if ($('crashCoordsLine')) $('crashCoordsLine').textContent = `${info.coordsStr} · ${info.altStr}`;
    if ($('crashRefLine')) $('crashRefLine').textContent = info.refStr;
    return info;
  }

  function calibrateBaroToAltitude(targetAltM, label = '') {
    const alt = Number(targetAltM);
    if (!Number.isFinite(alt) || alt < -100 || alt > 6000) {
      showFeedback('Cota inválida', 'Ingresá una altura entre -100 y 6000 m', 'warn', 'warn');
      return false;
    }
    if (isBaroFresh() && state.baroPressureHpa !== null) {
      const denom = Math.pow(1 - alt / 44330, 5.255);
      if (denom > 0.3) {
        const qnh = state.baroPressureHpa / denom;
        if (qnh >= 940 && qnh <= 1065) {
          state.baroQnhHpa = qnh;
          state.baroQnhCalibratedByGps = true;
          state.altitudeM = Math.round(alt);
          state.prevAltM = Math.round(alt);
          renderBarometerUI();
          renderTelemetry();
          showFeedback('Barómetro calibrado', `${Math.round(alt)} m${label ? ' · ' + label : ''} (QNH ${qnh.toFixed(1)})`, 'ok', 'check');
          return true;
        }
      }
    }
    state.altitudeM = Math.round(alt);
    state.prevAltM = Math.round(alt);
    renderTelemetry();
    showFeedback('Cota fijada', `${Math.round(alt)} m${label ? ' · ' + label : ''}`, 'ok', 'check');
    return true;
  }

  function evaluateMountainLandmarks(lat, lng) {
    const near = findNearestMountainPass(lat, lng);
    if (!near || near.distKm > 0.38) return;
    const p = near.pass;
    const now = Date.now();
    const last = state.landmarkAnnouncedAt[p.id] || 0;
    if (now - last > 600000) {
      state.landmarkAnnouncedAt[p.id] = now;
      if (p.kind === 'caracoles') {
        showFeedback(p.name, `${p.altM} m · ${p.note}`, 'warn', 'warn');
        if (canSpeakCategory('freeride')) {
          speakSpanish(`Atención, ${p.name}, ${p.altM} metros. ${p.note}.`, 'freeride');
        }
      } else {
        showFeedback(`${p.name} · ${p.altM} m`, `${p.route} · ${p.note}`, 'ok', 'nav');
        if (p.kind === 'pass' && canSpeakCategory('freeride')) {
          speakSpanish(`${p.name}, ${p.altM} metros sobre el nivel del mar.`, 'freeride');
        }
      }
    }
    if (near.distKm <= 0.25 && isBaroFresh() && state.isOffline && state.baroLastLandmarkCalibId !== p.id) {
      state.baroLastLandmarkCalibId = p.id;
      calibrateBaroToAltitude(p.altM, p.name);
    }
  }

  function getEffectiveMountainTempC() {
    const w = state.weather;
    if (!w || typeof w.temperature_2m !== 'number') return null;
    const staleOrOffline = state.isOffline || (Date.now() - state.weatherCachedAt > 600000);
    if (
      staleOrOffline &&
      typeof state.altitudeM === 'number' &&
      typeof state.weatherRefAltM === 'number' &&
      state.altitudeM - state.weatherRefAltM >= 250
    ) {
      const dropC = ((state.altitudeM - state.weatherRefAltM) / 1000) * 6.5;
      return { tempC: w.temperature_2m - dropC, estimated: true };
    }
    return { tempC: w.temperature_2m, estimated: false };
  }

  function getEffectiveSunsetInfo(destAltM = null) {
    let sunriseMs = state.sunriseIso ? new Date(state.sunriseIso).getTime() : 0;
    let sunsetMs = state.sunsetIso ? new Date(state.sunsetIso).getTime() : 0;
    if (!sunsetMs) {
      const c = getActiveCenter();
      const now = new Date();
      const rad = Math.PI / 180;
      const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
      const decl = -23.44 * Math.cos(rad * (360 / 365) * (dayOfYear + 10));
      const cosH = Math.max(-1, Math.min(1, -Math.tan(c.lat * rad) * Math.tan(decl * rad)));
      const halfDayHrs = (Math.acos(cosH) / rad) / 15;
      const noonUtcHrs = 12 - c.lng / 15;
      const dayStartUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      sunriseMs = dayStartUtc + (noonUtcHrs - halfDayHrs) * 3600000;
      sunsetMs = dayStartUtc + (noonUtcHrs + halfDayHrs) * 3600000;
    }
    const isMountain =
      (typeof state.altitudeM === 'number' && state.altitudeM >= 1400) ||
      (typeof destAltM === 'number' && destAltM >= 1500);
    const effectiveSunsetMs = isMountain ? sunsetMs - 45 * 60000 : sunsetMs;
    return { sunriseMs, sunsetMs: effectiveSunsetMs, rawSunsetMs: sunsetMs, isMountain };
  }

  function getEffectiveFuelMult() {
    const base = getLoadProfileMult();
    const climb = Number.isFinite(state.climbFuelMult) ? state.climbFuelMult : 1.0;
    return Math.min(1.45, Math.max(base, base * Math.min(1.32, climb)));
  }

  function syncGpxStatsUI() {
    const el = $('gpxTrackStats');
    if (!el) return;
    const count = Array.isArray(state.gpxPoints) ? state.gpxPoints.length : 0;
    const kb = ((count * 38) / 1024).toFixed(1);
    el.textContent = count > 0 ? `${count} pts · ~${kb} KB` : '0 pts grabados';
  }

  function recordGpxPoint(lat, lng, altM, speedKmh) {
    if (!state.gpxRecordingEnabled || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const pts = Array.isArray(state.gpxPoints) ? state.gpxPoints : (state.gpxPoints = []);
    if (pts.length) {
      const prev = pts[pts.length - 1];
      const movedM = haversineKm(prev[0], prev[1], lat, lng) * 1000;
      if (movedM < 35 && nowSec - (prev[3] || 0) < 15) return;
    }
    pts.push([
      Number(lat.toFixed(5)),
      Number(lng.toFixed(5)),
      typeof altM === 'number' && Number.isFinite(altM) ? Math.round(altM) : null,
      nowSec,
      Math.round(speedKmh || 0)
    ]);
    if (pts.length > 3000) {
      const asLngLat = pts.map((p) => [p[1], p[0], p]);
      const simp = simplifyPolylineMeters(asLngLat, 12);
      state.gpxPoints = simp.map((c) => c[2]);
    }
    const nowMs = Date.now();
    if (nowMs - state.gpxLastSavedAt > 20000) {
      state.gpxLastSavedAt = nowMs;
      try {
        localStorage.setItem(STORAGE_KEYS.GPX_TRACK, JSON.stringify(state.gpxPoints));
      } catch (_) {}
      syncGpxStatsUI();
    }
  }

  function exportGpxTrack() {
    const pts = Array.isArray(state.gpxPoints) ? state.gpxPoints : [];
    if (!pts.length) {
      showFeedback('Track vacío', 'Rodá unos metros para grabar puntos GPX', 'warn', 'warn');
      return;
    }
    const dStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const trkpts = pts
      .map((p) => {
        const ele = p[2] !== null && p[2] !== undefined ? `<ele>${p[2]}</ele>` : '';
        const tIso = p[3] ? new Date(p[3] * 1000).toISOString() : '';
        const tm = tIso ? `<time>${tIso}</time>` : '';
        return `    <trkpt lat="${p[0]}" lon="${p[1]}">${ele}${tm}</trkpt>`;
      })
      .join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="MotoCockpit Pro TFT v41.0" xmlns="http://www.topografix.com/GPX/1/1">\n  <trk>\n    <name>Voge 300DS · ${dStr}</name>\n    <trkseg>\n${trkpts}\n    </trkseg>\n  </trk>\n</gpx>\n`;
    const fileName = `MotoCockpit-Voge300DS-${dStr}.gpx`;
    if (window.AndroidCockpit && typeof window.AndroidCockpit.share === 'function') {
      window.AndroidCockpit.share(fileName, xml);
      showFeedback('GPX enviado', `${pts.length} puntos exportados`, 'ok', 'check');
      return;
    }
    try {
      const blob = new Blob([xml], { type: 'application/gpx+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showFeedback('GPX descargado', `${fileName} (${pts.length} pts)`, 'ok', 'check');
    } catch (_) {
      showFeedback('Error al exportar GPX', 'No se pudo generar el archivo', 'danger', 'warn');
    }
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
  function setIslandSpeaking(active) {
    state.isSpeaking = active;
    const island = $('dynamicIsland');
    if (island) island.classList.toggle('island-speaking', active);
  }

  // Peripheral edge glow removed in v29.0 zero-slop OEM design (kept as no-op for call-site safety)
  function updatePeripheralAura() {}

  function updateDynamicIsland() {
    const island = $('dynamicIsland');
    const compact = island?.querySelector('.island-compact');
    const nav = $('navTurnCard');
    const chip = $('islandAlertChip');
    const navRadar = $('navRadarStrip');
    const navRadarText = $('navRadarText');
    const navRadarLimit = $('navRadarLimit');
    const nextStrip = $('navNextStepStrip');
    if (!island) return;

    const navActive = Boolean(state.activeRoute);
    const footerVisible = Boolean($('routeFooter') && !$('routeFooter').classList.contains('hidden'));
    document.body.classList.toggle('route-preview-open', navActive && footerVisible);
    island.classList.toggle('island-nav-active', navActive);
    if (compact) compact.classList.toggle('hidden', navActive);
    if (nav) nav.classList.toggle('hidden', !navActive);
    if (!navActive && nextStrip) nextStrip.classList.add('hidden');
    if (!navActive) $('navLanesStrip')?.classList.add('hidden');
    $('btnRouteOverview')?.classList.toggle('hidden', !navActive);
    renderCurrentRoadPill();

    const activeRoadAlert = state.activeDangerZoneAlert || state.activeRadarAlert || state.sharpCurveAlert || state.downhillAlert || state.offRouteReturnHint;

    let alertInfo = null;
    if (state.speedKmh > state.speedLimit) {
      const factor = state.unit === 'mph' ? 0.621371 : 1;
      const limitLabel = Math.round(state.speedLimit * factor);
      alertInfo = { text: `LÍMITE ${limitLabel}`, level: 'danger' };
    } else if (activeRoadAlert) {
      alertInfo = { text: activeRoadAlert.text, level: activeRoadAlert.level };
    } else if (state.restReminded && state.restReminderEnabled) {
      alertInfo = { text: 'PAUSA · 1h30 rodando', level: 'warn' };
    } else if (state.noRoamingMode) {
      alertInfo = { text: 'SIN DATOS', level: 'warn' };
    } else if (state.isOffline && navActive) {
      alertInfo = { text: 'SIN SEÑAL · CACHÉ', level: 'warn' };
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

    // Show dedicated hazard strip beneath Turn-by-Turn card while navigating (#9, #10, #11, #15)
    const inlineWx = $('navInlineWxBadge');
    if (navRadar) {
      const stripAlert = activeRoadAlert || (state.hazardState ? { text: state.hazardState.text, bannerText: state.hazardState.bannerText || state.hazardState.text, level: state.hazardState.level, maxspeed: 0 } : null) || (state.restReminded && state.restReminderEnabled ? { text: 'PAUSA · 1h30 RODANDO', level: 'warn', maxspeed: 0 } : null);
      const isMinorAmbient = Boolean(stripAlert && !activeRoadAlert && stripAlert.level !== 'danger');
      if (navActive && stripAlert) {
        navRadar.classList.remove('hidden');
        navRadar.classList.toggle('radar-danger', stripAlert.level === 'danger');
        navRadar.classList.toggle('radar-minor', isMinorAmbient);
        if (inlineWx) {
          if (isMinorAmbient) {
            inlineWx.textContent = String(stripAlert.text || '').slice(0, 14);
            inlineWx.classList.remove('hidden');
          } else {
            inlineWx.classList.add('hidden');
          }
        }
        const iconEl = $('navRadarIcon');
        if (iconEl) {
          const isRadar = Boolean(state.activeRadarAlert && stripAlert === state.activeRadarAlert && stripAlert.type === 'radar');
          const isWindOrRain = !activeRoadAlert && Boolean(state.hazardState);
          const sTxt = String(stripAlert.bannerText || stripAlert.text || '').toUpperCase();
          iconEl.innerHTML = isRadar
            ? ICONS.radar
            : isWindOrRain && (sTxt.includes('LLUVIA') || sTxt.includes('TORMENTA'))
            ? ICONS.wxRain
            : isWindOrRain && (sTxt.includes('RÁFAGA') || sTxt.includes('VIENTO'))
            ? ICONS.wind
            : ICONS.warn;
        }
        if (navRadarText) {
          navRadarText.textContent = stripAlert.bannerText || stripAlert.text;
        }
        if (navRadarLimit) {
          if (stripAlert.maxspeed) {
            navRadarLimit.textContent = String(stripAlert.maxspeed);
            navRadarLimit.classList.remove('hidden');
          } else {
            navRadarLimit.classList.add('hidden');
          }
        }
      } else {
        navRadar.classList.add('hidden');
        navRadar.classList.remove('radar-minor');
        if (inlineWx) inlineWx.classList.add('hidden');
      }
    } else if (inlineWx) {
      inlineWx.classList.add('hidden');
    }

    updatePeripheralAura();
  }

  // ---------------- FAVORITES (#7), RECENTS, WAYPOINTS (#3) & MORPHING LIQUID SEARCH ----------------
  function saveFavorites() {
    try {
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites));
    } catch (_) {}
  }

  function recordRecentDestination(item) {
    if (!item || typeof item.lat !== 'number' || typeof item.lng !== 'number') return;
    const cleaned = state.recents.filter((r) => r.name !== item.name);
    cleaned.unshift({ name: item.name, address: item.address || '', lat: item.lat, lng: item.lng });
    state.recents = cleaned.slice(0, 5);
    try {
      localStorage.setItem(STORAGE_KEYS.RECENTS, JSON.stringify(state.recents));
    } catch (_) {}
  }

  function setFavoriteSlot(slot, place) {
    if (slot !== 'home' && slot !== 'work') return;
    state.favorites[slot] = { name: place.name, address: place.address || '', lat: place.lat, lng: place.lng };
    saveFavorites();
    triggerHaptic('confirm');
    showFeedback(slot === 'home' ? 'Casa guardada' : 'Trabajo guardado', place.name, 'ok', 'check');
  }

  function hideSearchResults() {
    const panel = $('searchResultsPanel');
    if (!panel) return;
    panel.classList.add('hidden');
    panel.innerHTML = '';
    state.searchResults = [];
  }

  function buildFavoritesQuickHtml() {
    const hasHome = Boolean(state.favorites?.home);
    const hasWork = Boolean(state.favorites?.work);
    return `
      <div class="fav-quick-row">
        <button type="button" class="fav-quick-btn ${hasHome ? 'is-set' : ''}" data-fav-slot="home">
          ${ICONS.home}<span>${hasHome ? 'Casa' : '+ Casa'}</span>
        </button>
        <button type="button" class="fav-quick-btn ${hasWork ? 'is-set' : ''}" data-fav-slot="work">
          ${ICONS.work}<span>${hasWork ? 'Trabajo' : '+ Trabajo'}</span>
        </button>
      </div>
      <div class="poi-quick-row" role="group" aria-label="Búsqueda rápida de servicios">
        <button type="button" class="poi-quick-btn" data-poi-quick="gas_station">${ICONS.fuel}<span>Nafta</span></button>
        <button type="button" class="poi-quick-btn" data-poi-quick="car_repair">${ICONS.wrench}<span>Taller</span></button>
        <button type="button" class="poi-quick-btn" data-poi-quick="cafe">${ICONS.cafe}<span>Parador</span></button>
        <button type="button" class="poi-quick-btn" data-poi-quick="hospital">${ICONS.hospital}<span>Hospital</span></button>
      </div>`;
  }

  function renderFavoritesAndRecents() {
    const panel = $('searchResultsPanel');
    if (!panel) return;
    const recents = state.recents || [];
    state.searchResults = recents;

    const origin = getActiveCenter();
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const unitDist = state.unit === 'mph' ? 'mi' : 'km';

    let html = `
      <div class="search-results-head">
        <span>Favoritos y recientes</span>
        <button type="button" class="search-results-close" data-close-results="1" aria-label="Cerrar">${ICONS.close}</button>
      </div>
      ${buildFavoritesQuickHtml()}`;

    if (recents.length) {
      recents.forEach((item, idx) => {
        const distKm = haversineKm(origin.lat, origin.lng, item.lat, item.lng);
        const distVal = distKm * factor;
        const distStr = distVal < 1 ? `${Math.round(distKm * 1000)} m` : `${distVal.toFixed(1)} ${unitDist}`;
        html += `
          <div class="sr-row-wrap">
            <button type="button" class="search-result-item" role="option" data-result-idx="${idx}">
              <div class="sr-copy">
                <span class="sr-title">${escapeHtml(item.name)}</span>
                <span class="sr-sub">${escapeHtml(item.address || 'Destino reciente')}</span>
              </div>
              <span class="sr-dist">${distStr}</span>
            </button>
            ${state.activeRoute ? `<div class="sr-side-actions"><button type="button" class="sr-mini-act wp-btn" data-wp-idx="${idx}">+ Parada</button></div>` : ''}
          </div>`;
      });
    } else {
      html += `<div class="search-status-row">Tocá Casa/Trabajo para guardar tu ubicación o buscá un destino</div>`;
    }

    panel.innerHTML = html;
    panel.classList.remove('hidden');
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
    const hasRoute = Boolean(state.activeRoute);

    let html = `
      <div class="search-results-head">
        <span>${escapeHtml(headerLabel)}</span>
        <button type="button" class="search-results-close" data-close-results="1" aria-label="Cerrar resultados">${ICONS.close}</button>
      </div>`;

    items.forEach((item, idx) => {
      const distKm = haversineKm(origin.lat, origin.lng, item.lat, item.lng);
      const distVal = distKm * factor;
      const distStr = distVal < 1 ? `${Math.round(distKm * 1000)} m` : `${distVal.toFixed(1)} ${unitDist}`;
      html += `
        <div class="sr-row-wrap">
          <button type="button" class="search-result-item" role="option" data-result-idx="${idx}">
            <div class="sr-copy">
              <span class="sr-title">${escapeHtml(item.name)}</span>
              <span class="sr-sub">${escapeHtml(item.address || '')}</span>
            </div>
            <span class="sr-dist">${distStr}</span>
          </button>
          <div class="sr-side-actions">
            ${hasRoute ? `<button type="button" class="sr-mini-act wp-btn" data-wp-idx="${idx}" title="Sumar como parada">+ Parada</button>` : ''}
            <button type="button" class="sr-mini-act" data-save-home-idx="${idx}" title="Guardar como Casa" aria-label="Guardar como Casa">${ICONS.home}</button>
            <button type="button" class="sr-mini-act" data-save-work-idx="${idx}" title="Guardar como Trabajo" aria-label="Guardar como Trabajo">${ICONS.work}</button>
          </div>
        </div>`;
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
      const input = $('fallbackSearchInput');
      if (!input || !input.value.trim()) {
        renderFavoritesAndRecents();
      }
      setTimeout(() => {
        if (input) input.focus();
      }, 150);
    } else {
      hideSearchResults();
      const input = $('fallbackSearchInput');
      if (input) input.blur();
    }
    renderCurrentRoadPill();
  }

  // Resilient multi-provider geocoding: Photon -> Nominatim -> Open-Meteo -> Local Cache
  function saveSearchCache(queryKey, items) {
    try {
      const cache = loadJson(STORAGE_KEYS.SEARCH_CACHE, {});
      cache[queryKey] = { ts: Date.now(), items: items.slice(0, 6) };
      const keys = Object.keys(cache).sort((a, b) => (cache[b].ts || 0) - (cache[a].ts || 0)).slice(0, 25);
      const pruned = {};
      keys.forEach((k) => { pruned[k] = cache[k]; });
      localStorage.setItem(STORAGE_KEYS.SEARCH_CACHE, JSON.stringify(pruned));
    } catch (_) {}
  }

  function lookupLocalSearchFallback(clean) {
    const q = clean.toLowerCase();
    const out = [];
    const seen = new Set();
    const pushUnique = (item) => {
      if (!item || typeof item.lat !== 'number' || typeof item.lng !== 'number') return;
      const key = `${item.name}_${item.lat.toFixed(4)}_${item.lng.toFixed(4)}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    };
    ['home', 'work'].forEach((slot) => {
      const f = state.favorites?.[slot];
      if (f && (`${slot === 'home' ? 'casa' : 'trabajo'} ${f.name} ${f.address || ''}`).toLowerCase().includes(q)) {
        pushUnique({ name: f.name, address: slot === 'home' ? 'Favorito · Casa' : 'Favorito · Trabajo', lat: f.lat, lng: f.lng });
      }
    });
    (state.recents || []).forEach((r) => {
      if (`${r.name} ${r.address || ''}`.toLowerCase().includes(q)) {
        pushUnique({ name: r.name, address: r.address || 'Reciente', lat: r.lat, lng: r.lng });
      }
    });
    const cache = loadJson(STORAGE_KEYS.SEARCH_CACHE, {});
    const now = Date.now();
    Object.entries(cache).forEach(([k, entry]) => {
      if (!entry || now - (entry.ts || 0) > 7 * 86400000 || !Array.isArray(entry.items)) return;
      if (k.includes(q)) {
        entry.items.forEach((it) => pushUnique({ ...it, address: `${it.address || 'Guardado'} · caché` }));
      } else {
        entry.items.forEach((it) => {
          if (`${it.name} ${it.address || ''}`.toLowerCase().includes(q)) {
            pushUnique({ ...it, address: `${it.address || 'Guardado'} · caché` });
          }
        });
      }
    });
    return out.slice(0, 6);
  }

  // #1 Incoming Android Intents & Google Maps / geo: / Coordinates URL parser
  function parseDestinationFromText(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;

    const validLatLng = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    const decodeClean = (v) => {
      try { return decodeURIComponent(String(v || '').replace(/\+/g, ' ')).trim(); }
      catch (_) { return String(v || '').replace(/\+/g, ' ').trim(); }
    };

    const extractLabel = (txt) => {
      const pm = txt.match(/\/place\/([^/@?#]+)/i);
      if (pm) {
        const d = decodeClean(pm[1]);
        if (d && !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(d)) return d;
      }
      const gm = txt.match(/\(([^)]+)\)/);
      if (gm) {
        const d = decodeClean(gm[1]);
        if (d) return d;
      }
      return '';
    };

    // 1. Direct coordinates: "-34.6037, -58.3816" or "-34.6037 -58.3816"
    const direct = s.match(/^(-?\d{1,3}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);
    if (direct) {
      const lat = Number(direct[1]);
      const lng = Number(direct[2]);
      if (validLatLng(lat, lng)) {
        return { lat, lng, label: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
      }
    }

    // 2. Google Maps pin (!3d..!4d..)
    const m3d = s.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/i);
    if (m3d) {
      const lat = Number(m3d[1]);
      const lng = Number(m3d[2]);
      if (validLatLng(lat, lng)) {
        return { lat, lng, label: extractLabel(s) || 'Destino compartido' };
      }
    }

    // 3. Query param coords (?q=lat,lng, ll=, query=, destination=, daddr=)
    const mq = s.match(/[?&](?:q|ll|query|destination|daddr)=(-?\d{1,3}\.\d+)(?:,|%2C|\+|\s)+(-?\d{1,3}\.\d+)/i);
    if (mq) {
      const lat = Number(mq[1]);
      const lng = Number(mq[2]);
      if (validLatLng(lat, lng)) {
        return { lat, lng, label: extractLabel(s) || 'Destino compartido' };
      }
    }

    // 4. OpenStreetMap URL (#map=z/lat/lng or mlat=/mlon=)
    const mOsm = s.match(/#map=\d+(?:\.\d+)?\/(-?\d{1,3}\.\d+)\/(-?\d{1,3}\.\d+)/i);
    if (mOsm) {
      const lat = Number(mOsm[1]);
      const lng = Number(mOsm[2]);
      if (validLatLng(lat, lng)) return { lat, lng, label: 'Destino OSM' };
    }
    const mLat = s.match(/[?&#]mlat=(-?\d{1,3}\.\d+)/i);
    const mLon = s.match(/[?&#]mlon=(-?\d{1,3}\.\d+)/i);
    if (mLat && mLon) {
      const lat = Number(mLat[1]);
      const lng = Number(mLon[1]);
      if (validLatLng(lat, lng)) return { lat, lng, label: 'Destino OSM' };
    }

    // 5. Google Maps /@lat,lng
    const mAt = s.match(/\/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/i);
    if (mAt) {
      const lat = Number(mAt[1]);
      const lng = Number(mAt[2]);
      if (validLatLng(lat, lng)) {
        return { lat, lng, label: extractLabel(s) || 'Destino compartido' };
      }
    }

    // 6. geo: URI
    const mGeo = s.match(/geo:(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/i);
    if (mGeo) {
      const lat = Number(mGeo[1]);
      const lng = Number(mGeo[2]);
      if (validLatLng(lat, lng) && !(Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001)) {
        return { lat, lng, label: extractLabel(s) || 'Destino compartido' };
      }
    }

    // 7. Non-coordinate URL with /place/ or q= query
    const lbl = extractLabel(s);
    if (lbl) return { query: lbl };
    if (/^(https?:|geo:)/i.test(s)) {
      const qParam = s.match(/[?&](?:q|query|destination)=([^&#]+)/i);
      if (qParam) {
        const qVal = decodeClean(qParam[1]).replace(/\([^)]*\)/g, '').trim();
        if (qVal) return { query: qVal };
      }
    }
    return null;
  }

  function handleIncomingDestinationPayload(payload) {
    if (!payload || typeof payload !== 'object') return false;
    const lat = Number(payload.lat);
    const lng = Number(payload.lng);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    const label = String(payload.label || '').trim() || 'Destino compartido';
    const query = String(payload.query || '').trim();
    if (!hasCoords && !query) return false;

    // Close open sheets/overlays so user sees the calculated route right away
    ['settingsModal', 'dangerZoneModal', 'turnListModal', 'tripSummaryModal', 'refuelModal'].forEach((id) => {
      const el = $(id);
      if (el && !el.classList.contains('hidden')) {
        el.classList.remove('open');
        el.setAttribute('aria-hidden', 'true');
      }
    });
    if (state.beelineMode) setBeelineMode(false, false);
    setSearchOpen(false);
    hideSearchResults();

    if (hasCoords) {
      triggerHaptic('confirm');
      showFeedback('Destino recibido', label, 'ok', 'nav');
      computeMotoRoute({ lat, lng }, label);
      return true;
    }

    const parsed = parseDestinationFromText(query);
    if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
      const finalLbl = (payload.label && String(payload.label).trim()) || parsed.label || 'Destino compartido';
      triggerHaptic('confirm');
      showFeedback('Destino recibido', finalLbl, 'ok', 'nav');
      computeMotoRoute({ lat: parsed.lat, lng: parsed.lng }, finalLbl);
      return true;
    }
    const cleanQ = (parsed && parsed.query) || query;
    const inp = $('fallbackSearchInput');
    if (inp) inp.value = cleanQ;
    setSearchOpen(true);
    searchPlacesByQuery(cleanQ, true);
    showFeedback('Buscando destino compartido', cleanQ, 'default', 'nav');
    return true;
  }

  window.__onNativeIncomingDestination = handleIncomingDestinationPayload;
  window.__consumeNativeIncomingDestination = () => {
    try {
      if (!window.AndroidCockpit || typeof window.AndroidCockpit.consumePendingIntent !== 'function') return;
      const raw = window.AndroidCockpit.consumePendingIntent();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      handleIncomingDestinationPayload(parsed);
    } catch (_) {}
  };

  async function searchPlacesByQuery(query, autoSelectTop = false) {
    let clean = (query || '').trim();
    if (clean.length < 2) {
      hideSearchResults();
      return;
    }

    const directDest = parseDestinationFromText(clean);
    if (directDest && typeof directDest.lat === 'number' && typeof directDest.lng === 'number') {
      if (autoSelectTop) {
        setSearchOpen(false);
        hideSearchResults();
        computeMotoRoute({ lat: directDest.lat, lng: directDest.lng }, directDest.label || 'Destino');
        return;
      }
      renderSearchResults(
        [{ name: directDest.label || 'Destino exacto', address: `${directDest.lat.toFixed(5)}, ${directDest.lng.toFixed(5)}`, lat: directDest.lat, lng: directDest.lng }],
        'Coordenadas / enlace detectado'
      );
      return;
    }
    if (directDest && directDest.query) {
      clean = directDest.query;
    }

    const qKey = clean.toLowerCase();
    const seq = ++state.searchReqSeq;
    const panel = $('searchResultsPanel');
    if (panel) {
      panel.innerHTML = `<div class="search-status-row">Buscando "${escapeHtml(clean)}"…</div>`;
      panel.classList.remove('hidden');
    }

    const center = getActiveCenter();
    let results = [];
    let sourceLabel = 'Destinos OpenStreetMap';

    // 1. Primary: Photon (OpenStreetMap, fast autocomplete biased near bike)
    if (!state.isOffline) {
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

      // 2. Fallback: Nominatim OpenStreetMap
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

      // 3. Fallback: Open-Meteo Geocoding (reliable for cities/towns when Photon/Nominatim fail)
      if (!results.length) {
        try {
          const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=6&language=es&format=json`;
          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.results)) {
              results = data.results
                .filter((it) => typeof it.latitude === 'number' && typeof it.longitude === 'number')
                .map((it) => ({
                  name: it.name,
                  address: [it.admin2, it.admin1, it.country].filter(Boolean).join(', '),
                  lat: it.latitude,
                  lng: it.longitude
                }));
              if (results.length) sourceLabel = 'Localidades (fallback)';
            }
          }
        } catch (_) {}
      }

      if (results.length) saveSearchCache(qKey, results);
    }

    // 4. Offline mountain passes pack (San Luis · Mendoza · San Rafael · Chile CH-60) + local fallback
    const passHits = searchOfflineMountainPasses(clean);
    if (!results.length) {
      const localHits = lookupLocalSearchFallback(clean);
      results = [...passHits, ...localHits].slice(0, 6);
      if (passHits.length) sourceLabel = localHits.length ? 'Hitos Cordillera y guardados' : 'Hitos Cordillera (offline)';
      else if (localHits.length) sourceLabel = 'Guardados y caché local';
    } else if (passHits.length) {
      const seenPass = new Set(passHits.map((p) => p.name.toLowerCase()));
      results = [...passHits, ...results.filter((r) => !seenPass.has(String(r.name || '').toLowerCase()))].slice(0, 6);
    }

    if (seq !== state.searchReqSeq) return; // Stale response

    if (autoSelectTop && results.length) {
      const top = results[0];
      setSearchOpen(false);
      computeMotoRoute({ lat: top.lat, lng: top.lng }, top.name);
      return;
    }

    renderSearchResults(results, sourceLabel);
  }

  // ---------------- ACCENT & REDUCED MOTION ----------------
  function applyGlassAppearance() {
    document.body.dataset.accent = state.accent;
    document.body.classList.toggle('reduced-motion', state.reducedMotion);

    document.querySelectorAll('.accent-swatches .swatch').forEach((btn) => {
      const isAct = btn.dataset.accent === state.accent;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-checked', String(isAct));
    });
  }

  function runWithViewTransition(fn) {
    const reduced = state.reducedMotion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!reduced && typeof document.startViewTransition === 'function') {
      try {
        return document.startViewTransition(() => { fn(); });
      } catch (_) {}
    }
    fn();
    return null;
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

  function canSpeakCategory(category = 'nav') {
    if (category === 'sos' || category === 'test') return true;
    const isNavigating = Boolean(state.activeRoute?.navStarted);
    if (category === 'nav') return Boolean(state.voiceEnabled);
    if (category === 'freeride') {
      return isNavigating ? Boolean(state.voiceEnabled) : Boolean(state.freeRideVoice && state.voiceEnabled);
    }
    if (category === 'danger') {
      return isNavigating
        ? Boolean(state.voiceEnabled)
        : Boolean(state.freeRideVoice && state.dangerVoiceFreeRide && state.voiceEnabled && state.speedKmh >= 5);
    }
    return Boolean(state.voiceEnabled);
  }

  function speakSpanish(text, category = 'nav') {
    if (!text || !canSpeakCategory(category)) return;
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
  // #30 Remaining Daylight Countdown (SOL Xh Ym / NOCHE — with offline solar math fallback)
  function updateSunsetBadge() {
    const el = $('sunsetDisplay');
    if (!el) return;
    const nowMs = Date.now();
    const { sunriseMs, sunsetMs, isMountain } = getEffectiveSunsetInfo();

    const diffMin = Math.round((sunsetMs - nowMs) / 60000);
    el.classList.remove('hidden');
    if (nowMs >= sunriseMs && diffMin > 0 && diffMin <= 960) {
      const h = Math.floor(diffMin / 60);
      const m = diffMin % 60;
      const prefix = isMountain ? 'LUZ MT ' : 'SOL ';
      el.textContent = h > 0 ? `${prefix}${h}h ${String(m).padStart(2, '0')}m` : `${prefix}${m}m`;
      el.classList.toggle('soon', diffMin <= 45);
    } else {
      el.textContent = 'NOCHE';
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
        $('batteryDisplay').textContent = `${pct}%${bat.charging ? ' +' : ''}`;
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
    // #25 Traffic-Light Stopped Mode (<2 km/h for >=4s)
    if (kmh < 2) {
      if (!state.stoppedSince) state.stoppedSince = now;
      if (!state.isStoppedUI && now - state.stoppedSince >= 4000) {
        state.isStoppedUI = true;
        document.body.classList.add('stopped-mode');
      }
      // Reset continuous riding timer after 5 min stopped (#15)
      if (state.stoppedSince && now - state.stoppedSince >= 300000) {
        state.continuousRideSec = 0;
        if (state.restReminded) {
          state.restReminded = false;
          updateDynamicIsland();
        }
      }
    } else {
      state.stoppedSince = 0;
      if (state.isStoppedUI) {
        state.isStoppedUI = false;
        document.body.classList.remove('stopped-mode');
      }
    }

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
        const pop = $('mapToolsPopover');
        if (pop && !pop.classList.contains('hidden')) {
          pop.classList.add('hidden');
          const tBtn = $('btnMapTools');
          if (tBtn) {
            tBtn.classList.remove('active');
            tBtn.setAttribute('aria-expanded', 'false');
          }
        }
        document.body.classList.add('riding-mode');
        stopRainRadarPlayback();
      }
    } else if (kmh < 5) {
      if (!state.slowSince) state.slowSince = now;
      if (state.isRidingUI && now - state.slowSince > 4000) {
        state.isRidingUI = false;
        document.body.classList.remove('riding-mode');
      }
    }
  }

  // #33 Automatic GPS 0-60 & 0-100 km/h Sprint Timers
  function updateSprintTimers(kmh, now) {
    if (kmh < 2) {
      state.sprintArmed = true;
      state.sprintStartMs = 0;
      return;
    }
    if (state.sprintArmed && kmh >= 3 && !state.sprintStartMs) {
      state.sprintStartMs = now;
    }
    if (state.sprintStartMs > 0) {
      const elapsed = (now - state.sprintStartMs) / 1000;
      if (elapsed > 30) {
        state.sprintStartMs = 0;
        state.sprintArmed = false;
        return;
      }
      if (kmh >= 60 && (state.best0to60 === null || elapsed < state.best0to60)) {
        state.best0to60 = elapsed;
        const el60 = $('sprint60Val');
        if (el60) el60.textContent = `${elapsed.toFixed(1)} s`;
      }
      if (kmh >= 100) {
        if (state.best0to100 === null || elapsed < state.best0to100) {
          state.best0to100 = elapsed;
          const el100 = $('sprint100Val');
          if (el100) el100.textContent = `${elapsed.toFixed(1)} s`;
        }
        state.sprintStartMs = 0;
        state.sprintArmed = false;
      }
    }
  }

  // #33 Longitudinal G-Force Gauge (Braking negative / Acceleration positive)
  function updateGForce(longG) {
    if (typeof longG !== 'number' || Number.isNaN(longG)) return;
    const clamped = Math.max(-1.5, Math.min(1.5, longG));
    state.longG = clamped;
    if (clamped < state.maxBrakeG) state.maxBrakeG = clamped;
    if (clamped > state.maxAccelG) state.maxAccelG = clamped;

    const liveEl = $('gLiveVal');
    if (liveEl) liveEl.textContent = `${clamped >= 0 ? '+' : ''}${clamped.toFixed(2)} G`;

    const peakEl = $('gPeakTag');
    if (peakEl) {
      const best = Math.max(Math.abs(state.maxBrakeG), Math.abs(state.maxAccelG));
      peakEl.textContent = `${best.toFixed(1)}G`;
    }

    const fill = $('gBarFill');
    if (fill) {
      const pct = Math.min(50, (Math.abs(clamped) / 1.2) * 50);
      if (clamped >= 0) {
        fill.style.left = '50%';
        fill.style.width = `${pct.toFixed(1)}%`;
        fill.style.background = 'var(--ok)';
      } else {
        fill.style.left = `${(50 - pct).toFixed(1)}%`;
        fill.style.width = `${pct.toFixed(1)}%`;
        fill.style.background = 'var(--danger)';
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
    state.lastRealGpsTime = now;
    state.deadReckoningActive = false;
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_POS, JSON.stringify({ lat: latitude, lng: longitude }));
    } catch (_) {}

    const gpsPill = $('gpsStatus');
    gpsPill.querySelector('.gps-text').textContent = state.gpsSatUsed > 0
      ? `${state.gpsSatUsed} SAT · ±${Math.round(accM)}m`
      : `GPS ±${Math.round(accM)}m`;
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
    if (kmh > state.maxSpeedKmh) {
      state.maxSpeedKmh = kmh;
      if (state.tripA) state.tripA.maxSpeedKmh = state.maxSpeedKmh;
    }
    updateAutoRidingMode(kmh, now);
    updateSprintTimers(kmh, now);

    if (kmh >= 3 && dtSec > 0 && dtSec < 15) {
      state.tripA.movingSec += dtSec;
      state.tripB.movingSec += dtSec;
      updatePaceCalibration();
      if (kmh >= 15) {
        state.continuousRideSec += dtSec;
        // #28 Rest / Fatigue Reminder (90 min initial, then every 45 min)
        if (state.restReminderEnabled && state.continuousRideSec >= state.nextRestRemindSec) {
          state.restReminded = true;
          state.nextRestRemindSec = state.continuousRideSec + 2700;
          triggerHaptic('warn');
          speakSpanish('Llevás una hora y media rodando. Considerá hacer una pausa.', 'freeride');
          $('restStopBanner')?.classList.remove('hidden');
          updateDynamicIsland();
        }
      }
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
      if (isBaroFresh()) {
        if ((accuracy === undefined || accuracy === null || accuracy <= 25) && altitude >= -100 && altitude <= 6000) {
          const denom = Math.pow(1 - altitude / 44330, 5.255);
          if (denom > 0.3) {
            const impliedQnh = state.baroPressureHpa / denom;
            if (impliedQnh >= 940 && impliedQnh <= 1065) {
              state.baroQnhHpa =
                state.baroQnhHpa === null || !state.baroQnhCalibratedByGps
                  ? impliedQnh
                  : state.baroQnhHpa + 0.05 * (impliedQnh - state.baroQnhHpa);
              state.baroQnhCalibratedByGps = true;
            }
          }
        }
      } else {
        const newAlt = Math.round(altitude);
        if (state.prevAltM !== null && deltaKm > 0.02) {
          const rawGrade = ((newAlt - state.prevAltM) / (deltaKm * 1000)) * 100;
          state.gradePct = Math.max(-25, Math.min(25, Math.round(rawGrade)));
        }
        state.prevAltM = newAlt;
        state.altitudeM = newAlt;
      }
    } else if (!isBaroFresh() && now - state.lastElevFetch > 30000) {
      fetchFallbackElevation(latitude, longitude);
    }

    if (typeof state.altitudeM === 'number' && Number.isFinite(state.altitudeM)) {
      if (state.tripA.maxAltM === null || state.altitudeM > state.tripA.maxAltM) {
        state.tripA.maxAltM = state.altitudeM;
      }
      if (state.tripA.lastTrackedAltM === null) {
        state.tripA.lastTrackedAltM = state.altitudeM;
      } else {
        const dAlt = state.altitudeM - state.tripA.lastTrackedAltM;
        if (Math.abs(dAlt) >= 8) {
          if (dAlt > 0) state.tripA.elevGainM = (state.tripA.elevGainM || 0) + dAlt;
          else state.tripA.elevLossM = (state.tripA.elevLossM || 0) + Math.abs(dAlt);
          state.tripA.lastTrackedAltM = state.altitudeM;
        }
      }
    }

    // Climb & headwind fuel consumption correction (#2)
    let targetFuelMult = state.gradePct >= 7 ? 1.26 : state.gradePct >= 4 ? 1.18 : 1.0;
    if (state.weather && typeof state.weather.wind_speed_10m === 'number') {
      const wRel = normalizeDeg((state.weather.wind_direction_10m || 0) - state.displayHeadingDeg);
      const headW = state.weather.wind_speed_10m * Math.cos((wRel * Math.PI) / 180);
      if (headW >= 30) targetFuelMult = Math.min(1.35, targetFuelMult + 0.08);
    }
    state.climbFuelMult = state.climbFuelMult + 0.08 * (targetFuelMult - state.climbFuelMult);

    // Sustained downhill engine-brake alert (#6)
    if (state.gradePct <= -6 && deltaKm > 0) {
      state.downhillAccumM = Math.min(5000, (state.downhillAccumM || 0) + deltaKm * 1000);
    } else if (state.gradePct > -3) {
      state.downhillAccumM = Math.max(0, (state.downhillAccumM || 0) - Math.max(80, deltaKm * 1000));
    }
    if (state.downhillAccumM >= 550 && state.gradePct <= -6 && kmh >= 20) {
      state.downhillAlert = {
        text: `BAJADA ${state.gradePct}% · FRENO MOTOR`,
        bannerText: `BAJADA PROLONGADA ${state.gradePct}% · USAR FRENO MOTOR`,
        level: state.gradePct <= -9 ? 'danger' : 'warn',
        maxspeed: 0
      };
      if (now - state.lastDownhillSpokenAt > 480000) {
        state.lastDownhillSpokenAt = now;
        speakSpanish('Bajada prolongada. Usá freno motor para cuidar los frenos.', 'freeride');
      }
    } else if (state.downhillAlert) {
      state.downhillAlert = null;
    }

    state.lastPos = { lat: latitude, lng: longitude };
    state.lastPosTime = now;

    recordGpxPoint(latitude, longitude, state.altitudeM, kmh);
    evaluateMountainLandmarks(latitude, longitude);
    saveTrips();
    renderTelemetry();
    updateMapPosition();
    updateActiveNavigation();
    updateBeelineView();
    evaluateDangerZoneProximity();
    evaluateRadarProximity();

    if (now - state.lastWeatherFetch > 180000) {
      fetchWeather(latitude, longitude);
    }
    if (state.radarsEnabled) {
      fetchSpeedCameras(latitude, longitude, false);
    }
    fetchRoadSpeedLimit(latitude, longitude);
    updateCurrentRoadName();
  }

  // #7 Native Android GNSS bridge (1Hz GPS + satellites + NMEA MSL altitude)
  window.__onNativeGps = (lat, lng, speedMs, headingDeg, altM, accM, satUsed, satTotal, isMsl) => {
    if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) return;
    state.nativeGps = true;
    state.gpsSatUsed = typeof satUsed === 'number' ? Math.max(0, satUsed) : 0;
    state.gpsSatTotal = typeof satTotal === 'number' ? Math.max(0, satTotal) : 0;
    state.gpsAltIsMsl = Boolean(isMsl);
    onPositionUpdate({
      coords: {
        latitude: lat,
        longitude: lng,
        speed: typeof speedMs === 'number' && !Number.isNaN(speedMs) ? speedMs : null,
        heading: typeof headingDeg === 'number' && !Number.isNaN(headingDeg) ? headingDeg : null,
        altitude: typeof altM === 'number' && !Number.isNaN(altM) ? altM : null,
        accuracy: typeof accM === 'number' && !Number.isNaN(accM) ? accM : 15
      }
    });
  };

  function startGeolocation() {
    if (!('geolocation' in navigator)) {
      if (!state.nativeGps) {
        $('gpsStatus').querySelector('.gps-text').textContent = 'Sin GPS';
        $('gpsStatus').className = 'gps-pill pill-danger';
      }
      return;
    }
    navigator.geolocation.watchPosition(
      (pos) => {
        if (state.nativeGps) return;
        onPositionUpdate(pos);
      },
      () => {
        if (state.nativeGps) return;
        $('gpsStatus').querySelector('.gps-text').textContent = 'Sin GPS';
        $('gpsStatus').className = 'gps-pill pill-danger';
      },
      { enableHighAccuracy: true, maximumAge: 500, timeout: 10000 }
    );
  }

  // ---------------- TILT-COMPENSATED 3D COMPASS, DUAL LEAN PEAK & G-FORCE ----------------
  function renderLeanVisual(lean) {
    const absLean = Math.abs(lean);
    let peakChanged = false;
    if (lean < 0 && absLean > state.maxLeanLeft) {
      state.maxLeanLeft = absLean;
      peakChanged = true;
    } else if (lean > 0 && absLean > state.maxLeanRight) {
      state.maxLeanRight = absLean;
      peakChanged = true;
    }
    if (peakChanged) {
      const peakEl = $('leanPeakTag');
      if (peakEl) peakEl.textContent = `${state.maxLeanLeft}°I·${state.maxLeanRight}°D`;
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

  window.__onNativeSensors = (azimuthDeg, leanDeg, longG, peakTotalG) => {
    if (typeof azimuthDeg === 'number' && !Number.isNaN(azimuthDeg)) {
      acceptCompassAzimuth(azimuthDeg);
    }
    if (typeof leanDeg === 'number' && !Number.isNaN(leanDeg)) {
      applyRawLean(leanDeg);
    }
    if (typeof longG === 'number' && !Number.isNaN(longG)) {
      updateGForce(longG);
    }
    if (typeof peakTotalG === 'number' && !Number.isNaN(peakTotalG)) {
      evaluateCrashSensor(peakTotalG);
    }
  };

  // ---------------- BLE BAROMETER BRIDGE (v39: S24 FE -> Moto G05 + local fallback) ----------------
  function isBaroFresh() {
    return (
      state.baroPressureHpa !== null &&
      Number.isFinite(state.baroPressureHpa) &&
      state.baroUpdatedAt > 0 &&
      Date.now() - state.baroUpdatedAt < 25000
    );
  }

  function syncBleBaroNative() {
    if (window.AndroidCockpit && typeof window.AndroidCockpit.setBleBaroEnabled === 'function') {
      try {
        window.AndroidCockpit.setBleBaroEnabled(Boolean(state.bleBaroEnabled));
      } catch (_) {}
    }
    renderBarometerUI();
  }

  function renderBarometerUI(gradeVisible = false) {
    const live = isBaroFresh();
    const tagEl = $('baroPressureVal');
    if (tagEl) {
      const showTag = live && !gradeVisible;
      tagEl.classList.toggle('hidden', !showTag);
      tagEl.classList.toggle('baro-drop-warn', live && state.baroDropWarn);
      if (live) {
        tagEl.textContent = `${Math.round(state.baroPressureHpa)} hPa`;
        const srcTxt = state.baroSource === 'local' ? 'Barómetro interno' : 'S24 FE BLE';
        tagEl.title = `${srcTxt} · ${state.baroPressureHpa.toFixed(1)} hPa`;
      }
    }

    const altSub = $('altTrendSub');
    if (altSub && !live && altSub.textContent.startsWith('Baro ·')) {
      altSub.textContent = state.gpsAltIsMsl ? 'SNM geoidal' : 'Nivel de ruta';
    } else if (altSub && !live && altSub.textContent.startsWith('Presión bajando')) {
      altSub.textContent = state.gpsAltIsMsl ? 'SNM geoidal' : 'Nivel de ruta';
    }

    const statusSub = $('bleBaroStatusSub');
    if (statusSub) {
      if (!state.bleBaroEnabled) {
        statusSub.textContent = 'Desactivado';
      } else if (live) {
        const srcLbl = state.baroSource === 'local' ? 'Barómetro interno' : 'S24 FE';
        const rssiPart = state.baroSource === 'ble' && Number.isFinite(state.baroRssi) ? ` · ${state.baroRssi} dBm` : '';
        statusSub.textContent = `${srcLbl} · ${state.baroPressureHpa.toFixed(1)} hPa${rssiPart}`;
      } else if (window.AndroidCockpit && typeof window.AndroidCockpit.getBleBaroStatus === 'function') {
        try {
          const st = JSON.parse(window.AndroidCockpit.getBleBaroStatus() || '{}');
          if (!st.btOn) statusSub.textContent = 'Activá Bluetooth para recibir del S24 FE';
          else if (!st.permitted) statusSub.textContent = 'Falta permiso de escaneo Bluetooth';
          else statusSub.textContent = 'Esperando MotoCockpit Baro por BLE';
        } catch (_) {
          statusSub.textContent = 'Esperando MotoCockpit Baro por BLE';
        }
      } else {
        statusSub.textContent = 'Recibe presión en hPa y altura barométrica';
      }
    }
  }

  function handleBarometerReading(pressureHpa, source = 'ble', rssi = null, peerBat = null) {
    if (!Number.isFinite(pressureHpa) || pressureHpa < 300 || pressureHpa > 1150) return;
    if (source === 'ble' && !state.bleBaroEnabled) return;

    const now = Date.now();
    const freshBefore = isBaroFresh();
    state.baroPressureHpa = freshBefore
      ? state.baroPressureHpa + 0.35 * (pressureHpa - state.baroPressureHpa)
      : pressureHpa;
    state.baroSource = source === 'local' ? 'local' : 'ble';
    state.baroRssi = typeof rssi === 'number' && Number.isFinite(rssi) ? Math.round(rssi) : null;
    state.baroPeerBat = typeof peerBat === 'number' && peerBat >= 0 && peerBat <= 100 ? Math.round(peerBat) : null;
    state.baroUpdatedAt = now;

    // Seed baro history (every >= 30s, keep last 30 min) for storm-drop detection
    const lastHist = state.baroHistory.length ? state.baroHistory[state.baroHistory.length - 1] : null;
    if (!lastHist || now - lastHist.ts >= 30000) {
      state.baroHistory.push({ ts: now, hPa: state.baroPressureHpa, altM: state.altitudeM });
      const cutoff = now - 30 * 60 * 1000;
      while (state.baroHistory.length && state.baroHistory[0].ts < cutoff) {
        state.baroHistory.shift();
      }
      const refSample = state.baroHistory.find((s) => now - s.ts >= 12 * 60 * 1000);
      if (refSample) {
        const dropHpa = refSample.hPa - state.baroPressureHpa;
        const climbedM =
          state.altitudeM !== null && refSample.altM !== null ? state.altitudeM - refSample.altM : 0;
        state.baroDropWarn = dropHpa >= 1.8 && climbedM < 12;
      } else {
        state.baroDropWarn = false;
      }
    }

    if (state.baroQnhHpa !== null && Number.isFinite(state.baroQnhHpa)) {
      const baroAlt = Math.round(44330 * (1 - Math.pow(state.baroPressureHpa / state.baroQnhHpa, 0.190295)));
      if (Number.isFinite(baroAlt) && baroAlt >= -450 && baroAlt <= 9000) {
        if (state.prevAltM !== null && state.lastBaroAltPos && state.lastPos) {
          const dKm = haversineKm(state.lastBaroAltPos.lat, state.lastBaroAltPos.lng, state.lastPos.lat, state.lastPos.lng);
          if (dKm > 0.025) {
            const rawGrade = ((baroAlt - state.prevAltM) / (dKm * 1000)) * 100;
            state.gradePct = Math.max(-25, Math.min(25, Math.round(rawGrade)));
            state.prevAltM = baroAlt;
            state.lastBaroAltPos = { lat: state.lastPos.lat, lng: state.lastPos.lng };
          }
        } else {
          state.prevAltM = baroAlt;
          if (state.lastPos) state.lastBaroAltPos = { lat: state.lastPos.lat, lng: state.lastPos.lng };
        }
        state.altitudeM = baroAlt;
      }
    }

    renderTelemetry();
  }

  window.__onNativeBarometer = (hPa, source, rssi, peerBat) => {
    handleBarometerReading(Number(hPa), source || 'ble', Number(rssi), Number(peerBat));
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

  function checkAutoThemeBySun() {
    if (!state.autoTheme || state.manualThemeOverride || state.theme === 'rednight') return;
    if (!state.sunriseIso || !state.sunsetIso) return;
    const nowMs = Date.now();
    const { sunriseMs: riseMs, sunsetMs: setMs } = getEffectiveSunsetInfo();
    if (Number.isNaN(riseMs) || Number.isNaN(setMs)) return;
    const shouldBeDay = nowMs >= riseMs && nowMs < setMs;
    const target = shouldBeDay ? 'day' : 'night';
    if (state.theme !== target) {
      applyTheme(target, true);
    }
  }

  // #11 Hydrate last valid weather snapshot so --°C never flashes on weak signal / 429
  function hydrateCachedWeather() {
    try {
      const cached = loadJson(STORAGE_KEYS.WEATHER_CACHE, null);
      if (!cached || !cached.current || !cached.ts) return;
      if (Date.now() - cached.ts > 60 * 60 * 1000) return;
      const c = getActiveCenter();
      if (typeof cached.lat === 'number' && typeof cached.lng === 'number' && haversineKm(c.lat, c.lng, cached.lat, cached.lng) > 80) {
        return;
      }
      state.weather = cached.current;
      state.weatherRefAltM = typeof cached.refAltM === 'number' ? cached.refAltM : null;
      state.sunriseIso = cached.sunriseIso || null;
      state.sunsetIso = cached.sunsetIso || null;
      state.rain2hChip = cached.rain2hChip || '';
      state.weatherFromCache = true;
      state.weatherCachedAt = cached.ts;
      const rainEl = $('rainForecastChip');
      if (rainEl) {
        rainEl.textContent = state.rain2hChip;
        rainEl.classList.toggle('hidden', !state.rain2hChip);
      }
      updateSunsetBadge();
      checkAutoThemeBySun();
      renderWeather();
    } catch (_) {}
  }

  async function fetchWeather(lat, lng) {
    if (state.isOffline) return;
    const now = Date.now();
    if (now < state.weatherBackoffUntil) return;
    state.lastWeatherFetch = now;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,visibility,pressure_msl&hourly=precipitation_probability&daily=sunrise,sunset&timezone=auto&forecast_days=1&wind_speed_unit=kmh`;
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 429 || res.status >= 500) {
          state.weatherBackoffUntil = now + 300000;
        }
        return;
      }
      const data = await res.json();
      if (data && data.current) {
        state.weather = data.current;
        state.weatherRefAltM = typeof data.elevation === 'number'
          ? data.elevation
          : (typeof state.altitudeM === 'number' ? state.altitudeM : null);
        if (Number.isFinite(data.current.pressure_msl) && data.current.pressure_msl >= 940 && data.current.pressure_msl <= 1065 && !state.baroQnhCalibratedByGps) {
          state.baroQnhHpa = data.current.pressure_msl;
        }
        state.sunriseIso = data.daily?.sunrise?.[0] || null;
        state.sunsetIso = data.daily?.sunset?.[0] || null;
        state.weatherFromCache = false;
        state.weatherCachedAt = now;

        state.rain2hChip = '';
        if (Array.isArray(data.hourly?.time) && Array.isArray(data.hourly?.precipitation_probability)) {
          const nowMs = Date.now();
          let maxProb = 0;
          let peakHrs = 1;
          for (let i = 0; i < data.hourly.time.length; i++) {
            const tMs = new Date(data.hourly.time[i]).getTime();
            const diffH = (tMs - nowMs) / 3600000;
            if (diffH >= 0 && diffH <= 2.2) {
              const p = Number(data.hourly.precipitation_probability[i] || 0);
              if (p > maxProb) {
                maxProb = p;
                peakHrs = Math.max(1, Math.round(diffH));
              }
            }
          }
          if (maxProb >= 35) {
            state.rain2hChip = `Lluvia ${Math.round(maxProb)}% · ${peakHrs}h`;
          }
        }
        const rainEl = $('rainForecastChip');
        if (rainEl) {
          rainEl.textContent = state.rain2hChip;
          rainEl.classList.toggle('hidden', !state.rain2hChip);
        }

        try {
          localStorage.setItem(STORAGE_KEYS.WEATHER_CACHE, JSON.stringify({
            lat,
            lng,
            ts: now,
            refAltM: state.weatherRefAltM,
            current: state.weather,
            sunriseIso: state.sunriseIso,
            sunsetIso: state.sunsetIso,
            rain2hChip: state.rain2hChip
          }));
        } catch (_) {}

        updateSunsetBadge();
        checkAutoThemeBySun();
        renderWeather();
      }
    } catch (_) {
      state.weatherBackoffUntil = now + 60000;
    }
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
    const eff = getEffectiveMountainTempC();
    const effTempC = eff ? eff.tempC : w.temperature_2m;
    $('tempValue').textContent = eff?.estimated ? `~${Math.round(effTempC)}°C` : `${Math.round(effTempC)}°C`;
    $('windSpeedValue').textContent = `${Math.round(w.wind_speed_10m)} km/h`;
    const staleSuffix = state.weatherFromCache && Date.now() - state.weatherCachedAt > 900000 ? ' · caché' : '';
    const altEstSuffix = eff?.estimated && typeof state.altitudeM === 'number' ? ` · est. ${Math.round(state.altitudeM)}m` : '';
    $('windFromSub').textContent = `Desde ${degToCardinal(w.wind_direction_10m)} (${Math.round(w.wind_direction_10m)}°)${staleSuffix}${altEstSuffix}`;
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

    const eff = getEffectiveMountainTempC();
    const effTempC = eff ? eff.tempC : w.temperature_2m;
    const rel = normalizeDeg(w.wind_direction_10m - state.displayHeadingDeg);
    const rad = (rel * Math.PI) / 180;
    const spd = w.wind_speed_10m || 0;
    const gusts = w.wind_gusts_10m || spd;
    const headwind = spd * Math.cos(rad);
    const crosswind = Math.abs(spd * Math.sin(rad));
    const crossGust = Math.abs(gusts * Math.sin(rad));

    const arrow = $('windArrowGroup');
    arrow.setAttribute('transform', `translate(60,60) rotate(${rel.toFixed(1)})`);
    arrow.setAttribute('opacity', '1');

    const apparentAir = Math.max(spd, state.speedKmh + headwind);
    const feelsLike = computeThermalSensation(
      effTempC,
      w.relative_humidity_2m,
      apparentAir,
      eff?.estimated ? effTempC : w.apparent_temperature
    );
    const chillEl = $('windChillVal');
    if (chillEl) {
      chillEl.textContent = Math.abs(feelsLike - Math.round(effTempC)) >= 1 ? `ST ${feelsLike}°` : '';
      chillEl.classList.toggle('chill-cold', feelsLike <= 8);
      chillEl.classList.toggle('chill-hot', feelsLike >= 36);
    }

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

    let windSev = 'wind-sev-calm';
    if (gusts >= 42 || crosswind >= 32 || crossGust >= 38) {
      windSev = 'wind-sev-danger';
    } else if (crosswind >= 20 || (cls === 'headwind' && spd >= 25) || gusts >= 32) {
      windSev = 'wind-sev-warn';
    }

    badge.textContent = label;
    badge.className = `wind-badge ${cls} ${windSev}`;

    const hud = $('mapWeatherHud');
    hud.classList.remove('wind-safe', 'wind-warn', 'wind-danger');
    if (gusts >= 42 || crosswind >= 32 || crossGust >= 38) {
      hud.classList.add('wind-danger');
    } else if (crosswind >= 18 || (cls === 'headwind' && spd >= 25)) {
      hud.classList.add('wind-warn');
    } else if (cls === 'tailwind') {
      hud.classList.add('wind-safe');
    }

    const nowMs = Date.now();
    const visM = typeof w.visibility === 'number' ? w.visibility : 10000;
    const isDenseFog = visM < 1000 || w.weather_code === 45 || w.weather_code === 48;
    const isMountainFrost = Boolean(eff?.estimated && typeof state.altitudeM === 'number' && state.altitudeM >= 1400 && effTempC <= 4);
    const isFrostRisk = effTempC <= 3 || feelsLike <= -2 || isMountainFrost;
    const cNow = getActiveCenter();
    const isCuyo = cNow.lat >= -36.5 && cNow.lat <= -31.0 && cNow.lng >= -70.6 && cNow.lng <= -65.5;
    const wDir = normalizeDeg(w.wind_direction_10m || 0);
    const isWestWind = wDir >= 225 && wDir <= 335;
    const rh = typeof w.relative_humidity_2m === 'number' ? w.relative_humidity_2m : 50;
    const isZonda = isCuyo && isWestWind && (gusts >= 42 || spd >= 32) && (rh <= 28 || state.baroDropWarn);
    const isCrossAngle = (rel >= 50 && rel <= 130) || (rel >= 230 && rel <= 310);
    const peakCross = Math.round(Math.max(crosswind, crossGust));
    const isStrongCrosswind = isCrossAngle && (crossGust >= 35 || crosswind >= 28);
    const sunGlare = checkLowSunGlare();

    if (isFrostRisk) {
      state.hazardState = {
        text: isMountainFrost ? `ESCARCHA ALTURA ${Math.round(effTempC)}°C` : `ESCARCHA ${Math.round(effTempC)}°C`,
        level: 'danger'
      };
      if (state.speedKmh >= 18 && nowMs - state.lastIceSpokenAt > 600000) {
        state.lastIceSpokenAt = nowMs;
        speakSpanish(
          isMountainFrost
            ? 'Atención, temperatura baja estimada en altura. Posible escarcha o hielo en la calzada.'
            : 'Atención, temperatura muy baja. Posible escarcha o hielo en la calzada.',
          'freeride'
        );
      }
    } else if (isDenseFog) {
      const visLbl = visM < 1000 ? ` ${Math.round(visM)}m` : '';
      state.hazardState = { text: `NIEBLA${visLbl}`, level: 'danger' };
      if (state.speedKmh >= 15 && nowMs - state.lastFogSpokenAt > 600000) {
        state.lastFogSpokenAt = nowMs;
        speakSpanish('Precaución, niebla densa y visibilidad reducida.', 'freeride');
      }
    } else if (isZonda) {
      state.hazardState = {
        text: `ALERTA ZONDA ${Math.round(gusts)} km/h`,
        bannerText: `VIENTO ZONDA · RÁFAGAS ${Math.round(gusts)} km/h`,
        level: 'danger'
      };
      if (state.speedKmh >= 15 && nowMs - state.lastZondaSpokenAt > 600000) {
        state.lastZondaSpokenAt = nowMs;
        speakSpanish(`Alerta viento Zonda del oeste con ráfagas de ${Math.round(gusts)} kilómetros por hora.`, 'freeride');
      }
    } else if (isStrongCrosswind) {
      const sideShort = rel <= 180 ? 'DER' : 'IZQ';
      const sideFull = rel <= 180 ? 'derecha' : 'izquierda';
      state.hazardState = {
        text: `RÁFAGA ${sideShort} ${peakCross} km/h`,
        bannerText: `RÁFAGA LATERAL ${sideShort} · ${peakCross} km/h`,
        level: crossGust >= 45 || crosswind >= 36 ? 'danger' : 'warn'
      };
      if (state.speedKmh >= 45 && nowMs - state.lastCrosswindSpokenAt > 300000) {
        state.lastCrosswindSpokenAt = nowMs;
        speakSpanish(`Cuidado, ráfaga lateral fuerte por la ${sideFull}, ${peakCross} kilómetros por hora.`, 'freeride');
      }
    } else if (feelsLike >= 38) {
      state.hazardState = { text: `CALOR ${feelsLike}°C`, level: 'danger' };
    } else if (gusts >= 42 || crosswind >= 32) {
      state.hazardState = { text: `RÁFAGAS ${Math.round(gusts)} km/h`, level: 'warn' };
    } else if (w.weather_code >= 51) {
      state.hazardState = { text: w.weather_code >= 95 ? 'TORMENTA' : 'LLUVIA', level: 'warn' };
    } else if (sunGlare) {
      state.hazardState = { text: 'SOL DE FRENTE', level: 'warn' };
    } else {
      state.hazardState = null;
    }

    updateSpeedContextChip();
    updateDynamicIsland();
  }

  // ---------------- ANIMATED WIND STREAMLINES ON MAP ----------------
  const windParticles = [];
  let windAnimFrame = null;
  let windDrawFn = null;
  let windCanvasRef = null;
  let windCtxRef = null;

  function isAnyModalOpen() {
    const modalIds = ['settingsModal', 'tripSummaryModal', 'refuelModal', 'dangerZoneModal', 'turnListModal'];
    if (modalIds.some((id) => $(id)?.classList.contains('open'))) return true;
    const crash = $('crashModal');
    if (crash && !crash.classList.contains('hidden')) return true;
    const rain = $('rainLockOverlay');
    if (rain && !rain.classList.contains('hidden')) return true;
    return false;
  }

  function shouldRunWindAnim() {
    return Boolean(
      windDrawFn &&
      !document.hidden &&
      !state.beelineMode &&
      !state.rainLocked &&
      !state.ecoThermalActive &&
      state.windOverlayEnabled &&
      !isAnyModalOpen()
    );
  }

  function syncWindAnimLoop() {
    if (!state.windOverlayEnabled && windCtxRef && windCanvasRef) {
      windCtxRef.clearRect(0, 0, windCanvasRef.width, windCanvasRef.height);
    }
    if (shouldRunWindAnim()) {
      if (!windAnimFrame && windDrawFn) {
        windAnimFrame = requestAnimationFrame(windDrawFn);
      }
    } else if (windAnimFrame) {
      cancelAnimationFrame(windAnimFrame);
      windAnimFrame = null;
    }
  }

  function syncModalInertState() {
    const modalOpen = isAnyModalOpen();
    const mainEl = $('cockpitMain');
    if (mainEl) mainEl.inert = modalOpen;
    const blEl = $('beelineOverlay');
    if (blEl) blEl.inert = !state.beelineMode;
    syncWindAnimLoop();
  }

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
    windCanvasRef = canvas;
    windCtxRef = ctx;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // DPR=1 on wind streamlines cuts Mali-G52 GPU compositing load by ~3-4x
      canvas.width = Math.max(1, Math.floor(rect.width));
      canvas.height = Math.max(1, Math.floor(rect.height));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const resetParticle = (p, randomAge = false) => {
      p.x = Math.random();
      p.y = Math.random();
      p.maxAge = 46 + Math.random() * 42;
      p.age = randomAge ? Math.random() * p.maxAge : 0;
      p.phase = Math.random() * Math.PI * 2;
      p.amp = 2.5 + Math.random() * 5.0;
      p.lenScale = 0.78 + Math.random() * 0.44;
      p.speedScale = 0.85 + Math.random() * 0.30;
    };
    for (let i = 0; i < 22; i++) {
      const p = {};
      resetParticle(p, true);
      windParticles.push(p);
    }

    let lastWindFrame = 0;
    const draw = (now) => {
      if (!shouldRunWindAnim()) {
        windAnimFrame = null;
        if (!state.windOverlayEnabled) ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      windAnimFrame = requestAnimationFrame(draw);
      if (state.mapInteracting) return;
      if (now - lastWindFrame < 33) return;
      lastWindFrame = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (!state.weather || w < 10 || h < 10) return;

      const spdKmh = Math.max(2, state.weather.wind_speed_10m || 0);
      const toDeg = getWindBlowingToCanvasDeg();
      const rad = ((toDeg - 90) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const normX = -sinR;
      const normY = cosR;
      const baseStep = (state.reducedMotion ? 0.55 : 1.55) * Math.min(4.6, 0.78 + spdKmh * 0.075);
      const baseLen = Math.min(62, 26 + spdKmh * 0.65);

      const isDay = state.theme === 'day';
      const colorBase =
        spdKmh >= 40
          ? isDay ? '185, 28, 28' : '248, 113, 113'
          : spdKmh >= 20
          ? isDay ? '194, 65, 12' : '251, 191, 36'
          : isDay ? '2, 72, 214' : '56, 189, 248';
      const casingBase = isDay ? '255, 255, 255' : '0, 0, 0';
      const casingAlphaMul = isDay ? 0.85 : 0.65;
      const strokeW = isDay ? (spdKmh >= 30 ? 2.8 : 2.2) : (spdKmh >= 30 ? 2.4 : 1.9);
      const headLen = isDay ? 9 : 8;
      const headNotch = headLen * 0.52;
      const headWing = 0.42;

      const h1x = Math.cos(rad + Math.PI - headWing) * headLen;
      const h1y = Math.sin(rad + Math.PI - headWing) * headLen;
      const h2x = Math.cos(rad + Math.PI + headWing) * headLen;
      const h2y = Math.sin(rad + Math.PI + headWing) * headLen;
      const hnx = -cosR * headNotch;
      const hny = -sinR * headNotch;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < windParticles.length; i++) {
        const p = windParticles[i];
        const stepPx = baseStep * p.speedScale;
        p.x += (cosR * stepPx) / w;
        p.y += (sinR * stepPx) / h;
        p.age += 1;

        if (p.age > p.maxAge || p.x < -0.08 || p.x > 1.08 || p.y < -0.08 || p.y > 1.08) {
          resetParticle(p, false);
        }

        const life = Math.sin((p.age / p.maxAge) * Math.PI);
        const alpha = Math.min(isDay ? 0.94 : 0.88, (isDay ? 0.58 : 0.46) * (0.7 + spdKmh * 0.015) * life);
        if (alpha < 0.06) continue;

        const lenPx = baseLen * p.lenScale;
        const px = p.x * w;
        const py = p.y * h;
        const tx = px - cosR * lenPx;
        const ty = py - sinR * lenPx;
        const curveOff = Math.sin(p.phase + p.age * 0.08) * p.amp;
        const cx = (px + tx) * 0.5 + normX * curveOff;
        const cy = (py + ty) * 0.5 + normY * curveOff;
        // Forward-half midpoint for crisp halo only near the arrow head
        const mx = 0.25 * tx + 0.5 * cx + 0.25 * px;
        const my = 0.25 * ty + 0.5 * cy + 0.25 * py;

        // Subtle forward contrast halo
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.quadraticCurveTo((cx + px) * 0.5, (cy + py) * 0.5, px, py);
        ctx.lineWidth = strokeW + 2.0;
        ctx.strokeStyle = `rgba(${casingBase}, ${(alpha * casingAlphaMul).toFixed(2)})`;
        ctx.stroke();

        // Tapered laminar streamline ribbon fading from 0 -> 0.55 -> 1.0
        const grad = ctx.createLinearGradient(tx, ty, px, py);
        grad.addColorStop(0, `rgba(${colorBase}, 0)`);
        grad.addColorStop(0.55, `rgba(${colorBase}, ${(alpha * 0.55).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${colorBase}, ${alpha.toFixed(2)})`);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(cx, cy, px, py);
        ctx.lineWidth = strokeW;
        ctx.strokeStyle = grad;
        ctx.stroke();

        // Sleek 4-point filled aerodynamic dart arrowhead
        const tipX = px + cosR * 2.0;
        const tipY = py + sinR * 2.0;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + h1x, tipY + h1y);
        ctx.lineTo(tipX + hnx, tipY + hny);
        ctx.lineTo(tipX + h2x, tipY + h2y);
        ctx.closePath();
        ctx.fillStyle = `rgba(${colorBase}, ${alpha.toFixed(2)})`;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${casingBase}, ${(alpha * casingAlphaMul).toFixed(2)})`;
        ctx.stroke();
      }
    };

    windDrawFn = draw;
    syncWindAnimLoop();
  }

  // ---------------- SMOOTH 60FPS SPEED, GPS & CIRCULAR HEADING INTERPOLATION ----------------
  let smoothRaf = null;

  function applyMapHeadingSmooth(force = false) {
    if (!state.mapsLoaded || !state.map) return;
    updateMotoArrowRotation();
    if (!state.followMoto || state.mapInteracting || !isMapHeadingUp()) return;
    if (force) {
      state.lastMapHeadingApplied = state.displayHeadingDeg;
      state.map.jumpTo({
        center: state.displayLng !== null ? [state.displayLng, state.displayLat] : undefined,
        bearing: state.displayHeadingDeg
      });
    }
  }

  const GAUGE_CX = 130;
  const GAUGE_CY = 130;
  const GAUGE_R = 101;
  const GAUGE_START_DEG = 138;
  const GAUGE_SWEEP_DEG = 96;
  const GAUGE_LEN = 169.2; // 101 * (96 * PI / 180)
  const MAX_GAUGE_KMH = 180; // Tuned for Voge 300DS (dramatic sweep across 40-145 km/h)
  const SEG_COUNT = 28;
  const SPORT_LED_COUNT = 24;
  const SHIFT_LED_COUNT = 12;
  let lastGaugeUnit = null;
  let speedSegNodes = [];
  let sportLedNodes = [];
  let shiftLedNodes = [];

  function gaugeAngleRad(ratio) {
    return ((GAUGE_START_DEG - ratio * GAUGE_SWEEP_DEG) * Math.PI) / 180;
  }

  function segmentZoneClass(ratio) {
    if (ratio >= 0.84) return 'zone-red';
    if (ratio >= 0.68) return 'zone-amber';
    if (ratio >= 0.44) return 'zone-green';
    return 'zone-cyan';
  }

  function buildVogeSpeedCluster() {
    // Single 24-block horizontal OEM speed bar
    const sportBar = $('sportSpeedBar');
    if (sportBar && !sportLedNodes.length) {
      let html = '';
      for (let i = 0; i < SPORT_LED_COUNT; i++) {
        const ratio = i / (SPORT_LED_COUNT - 1);
        const zCls = segmentZoneClass(ratio);
        html += `<span class="sled ${zCls}"></span>`;
      }
      sportBar.innerHTML = html;
      sportLedNodes = Array.from(sportBar.querySelectorAll('.sled'));
    }
  }

  function renderSpeedGaugeTicks() {
    buildVogeSpeedCluster();
    lastGaugeUnit = state.unit;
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
      if (!state.needleSweeping) {
        const shown = Math.round(state.displaySpeedKmh * factor);
        const speedEl = $('speedValue');
        if (speedEl && speedEl.textContent !== String(shown)) {
          speedEl.textContent = String(shown);
        }

        const ratio = Math.max(0, Math.min(1, state.displaySpeedKmh / MAX_GAUGE_KMH));
        setSpeedArcVisual(ratio);
      }

      let headingMoved = false;
      if (state.headingInitialized) {
        const hDelta = shortestAngleDelta(state.displayHeadingDeg, state.targetHeadingDeg);
        if (Math.abs(hDelta) >= 0.18) {
          if (state.reducedMotion || Math.abs(hDelta) < 0.35) {
            state.displayHeadingDeg = state.targetHeadingDeg;
          } else {
            const gain = Math.abs(hDelta) > 22 ? 0.22 : 0.14;
            state.displayHeadingDeg = normalizeDeg(state.displayHeadingDeg + hDelta * gain);
          }
          renderCompassAndWind();
          updateMotoArrowRotation();
          headingMoved = true;
        }
      }

      // Unified 60fps GPS Position + Bearing Camera Glide (zero easeTo/setBearing fights!)
      let posMoved = false;
      if (state.lat !== null && state.lng !== null) {
        if (state.displayLat === null || state.displayLng === null) {
          state.displayLat = state.lat;
          state.displayLng = state.lng;
          posMoved = true;
        } else {
          const dLat = state.lat - state.displayLat;
          const dLng = state.lng - state.displayLng;
          const sq = dLat * dLat + dLng * dLng;
          if (sq > 1e-12) {
            if (state.reducedMotion || sq > 2.5e-5 || sq < 2e-11) {
              state.displayLat = state.lat;
              state.displayLng = state.lng;
            } else {
              state.displayLat += dLat * 0.12;
              state.displayLng += dLng * 0.12;
            }
            posMoved = true;
          }
        }
      }

      if (state.mapsLoaded && state.map && (posMoved || headingMoved)) {
        if (state.beelineMode) {
          updateBeelineView();
        } else {
          if (posMoved && state.motoMarker && state.displayLng !== null) {
            state.motoMarker.setLngLat([state.displayLng, state.displayLat]);
          }
          if (state.followMoto && !state.mapInteracting && state.displayLng !== null) {
            const camOpts = { center: [state.displayLng, state.displayLat] };
            if (isMapHeadingUp()) {
              camOpts.bearing = state.displayHeadingDeg;
              state.lastMapHeadingApplied = state.displayHeadingDeg;
            }
            const pad = getNavCameraPadding();
            if (pad.top !== state.lastAppliedPaddingTop) {
              camOpts.padding = pad;
              state.lastAppliedPaddingTop = pad.top;
            }
            state.map.jumpTo(camOpts);
          }
        }
      }
    };
    if (!smoothRaf) tick();
  }

  function setSpeedArcVisual(ratio) {
    const clamped = Math.max(0, Math.min(1, ratio));
    const litSport = clamped <= 0.005 ? 0 : Math.min(SPORT_LED_COUNT, Math.ceil(clamped * SPORT_LED_COUNT));
    for (let i = 0; i < sportLedNodes.length; i++) {
      sportLedNodes[i].classList.toggle('lit', i < litSport);
    }
  }

  // #24 Superbike Ignition Needle Sweep (0 -> 180 -> 0 in 760ms)
  function runNeedleSweep() {
    buildVogeSpeedCluster();
    if (state.reducedMotion) return;
    state.needleSweeping = true;
    const start = performance.now();
    const dur = 760;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const wave = Math.sin(t * Math.PI); // 0 -> 1 -> 0 smoothly
      setSpeedArcVisual(wave);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        state.needleSweeping = false;
        setSpeedArcVisual(Math.min(1, state.displaySpeedKmh / MAX_GAUGE_KMH));
      }
    };
    requestAnimationFrame(step);
  }

  function updateSpeedLimitVisuals() {
    renderSpeedGaugeTicks();
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const limEl = $('speedLimitVal');
    if (limEl) limEl.textContent = String(Math.round(state.speedLimit * factor));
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

    if (state.speedKmh >= 20) state.lastMovingTime = Date.now();
    updateAutoVolumeBySpeed(state.speedKmh);

    const loadMult = getEffectiveFuelMult();
    const effectiveRangeKm = Math.max(40, state.fuelRangeKm / loadMult);
    const remainKm = Math.max(0, effectiveRangeKm - state.tripA.distKm);
    const fuelPct = Math.max(0, Math.min(100, (remainKm / Math.max(1, effectiveRangeKm)) * 100));
    $('fuelFill').style.width = `${fuelPct.toFixed(0)}%`;
    $('fuelRemainText').textContent = `${Math.round(fuelPct)}% · ${Math.round(remainKm * factor)} ${unitDist}`;
    const fuelWrap = $('fuelBarWrap');
    fuelWrap.classList.remove('fuel-warn', 'fuel-low');
    if (fuelPct <= 15 || remainKm <= 35) {
      fuelWrap.classList.add('fuel-low');
    } else if (fuelPct <= 30) {
      fuelWrap.classList.add('fuel-warn');
    }
    checkLowFuelDetour(fuelPct, remainKm);

    const baroLive = isBaroFresh();
    if (state.altitudeM !== null) {
      $('altitudeValue').textContent = state.altitudeM;
    }
    const gradeEl = $('gradeBadge');
    const altSub = $('altTrendSub');
    const showGrade = state.altitudeM !== null && Math.abs(state.gradePct) >= 2 && state.speedKmh >= 10;
    if (gradeEl) {
      if (showGrade) {
        gradeEl.textContent = `${state.gradePct > 0 ? '+' : ''}${state.gradePct}%`;
        gradeEl.classList.remove('hidden');
      } else {
        gradeEl.classList.add('hidden');
      }
    }
    if (altSub) {
      if (showGrade) {
        const slopeLbl =
          state.gradePct >= 6
            ? 'Subida pronunciada'
            : state.gradePct > 0
            ? 'Ascenso suave'
            : state.gradePct <= -6
            ? 'Bajada pronunciada'
            : 'Descenso suave';
        const slopeShort =
          state.gradePct >= 6 ? 'Subida' : state.gradePct > 0 ? 'Ascenso' : state.gradePct <= -6 ? 'Bajada' : 'Descenso';
        altSub.textContent = baroLive ? `${slopeShort} · ${state.baroPressureHpa.toFixed(1)} hPa` : slopeLbl;
      } else if (baroLive) {
        altSub.textContent = state.baroDropWarn
          ? `Presión bajando · ${state.baroPressureHpa.toFixed(1)} hPa`
          : `Baro · ${state.baroPressureHpa.toFixed(1)} hPa`;
      } else if (state.altitudeM !== null) {
        altSub.textContent = state.gpsAltIsMsl ? 'SNM geoidal' : 'Nivel de ruta';
      }
    }
    renderBarometerUI(showGrade);

    $('odoValue').textContent = (state.odoKm * factor).toFixed(1);
    $('tripADist').textContent = (state.tripA.distKm * factor).toFixed(1);
    $('tripBDist').textContent = (state.tripB.distKm * factor).toFixed(1);
    document.querySelectorAll('.card-trips-bar small').forEach((el) => (el.textContent = unitDist));
    $('tripATime').textContent = formatDuration(state.tripA.movingSec);
    $('tripBTime').textContent = formatDuration(state.tripB.movingSec);

    renderCompassAndWind();
  }

  // ---------------- LONG-PRESS GLOVE-SAFE ACTION (1s Trip Reset / 2s Rain Unlock) ----------------
  function attachLongPress(el, onConfirm, durationMs = 1000, onShortTap = null) {
    if (!el) return;
    let timer = null;
    let active = false;
    let confirmed = false;
    const start = (e) => {
      e.preventDefault();
      active = true;
      confirmed = false;
      el.classList.add('holding');
      clearTimeout(timer);
      timer = setTimeout(() => {
        confirmed = true;
        active = false;
        el.classList.remove('holding');
        triggerHaptic('confirm');
        onConfirm();
      }, durationMs);
    };
    const end = () => {
      const wasShort = active && !confirmed;
      active = false;
      clearTimeout(timer);
      el.classList.remove('holding');
      if (wasShort && typeof onShortTap === 'function') onShortTap();
    };
    const cancel = () => {
      active = false;
      clearTimeout(timer);
      el.classList.remove('holding');
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointerleave', cancel);
    el.addEventListener('pointercancel', cancel);
  }

  // ---------------- OPENSTREETMAP + MAPLIBRE GL JS ENGINE (ZERO API KEYS) ----------------
  async function queryOverpass(ql, timeoutMs = 9500) {
    if (state.isOffline) return null;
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
      s.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js';
      s.onload = () => (window.maplibregl ? resolve() : reject(new Error('MapLibre no inicializó')));
      s.onerror = () => reject(new Error('No se pudo cargar MapLibre GL JS'));
      document.head.appendChild(s);
    });
  }

  // ---------------- PMTILES SINGLE-FILE OFFLINE MAP ENGINE (v37) ----------------
  function registerPmtilesProtocol() {
    if (!window.maplibregl || !window.pmtiles || state.pmtilesProtocol) return Boolean(state.pmtilesProtocol);
    try {
      const proto = new window.pmtiles.Protocol({ metadata: true });
      window.maplibregl.addProtocol('pmtiles', proto.tile);
      state.pmtilesProtocol = proto;
      return true;
    } catch (err) {
      console.warn('PMTiles protocol init error:', err);
      return false;
    }
  }

  function detectPmtilesSchema(header, meta) {
    if (!window.pmtiles || header?.tileType !== window.pmtiles.TileType.Mvt) return 'raster';
    const names = new Set(((meta && meta.vector_layers) || []).map((l) => String(l.id || '').toLowerCase()));
    if (names.has('roads') || names.has('earth') || names.has('physical_place')) return 'protomaps';
    return 'openmaptiles';
  }

  function getOfflineGlyphsUrl() {
    try {
      return new URL('./fonts/{fontstack}/{range}.pbf', window.location.href).href;
    } catch (_) {
      return './fonts/{fontstack}/{range}.pbf';
    }
  }

  function buildPmtilesMapStyle(active) {
    const isDay = state.theme === 'day';
    const isRed = state.theme === 'rednight';
    const pmUrl = `pmtiles://${active.srcKey}`;
    const minz = Number.isFinite(active.minZoom) ? active.minZoom : 0;
    const maxz = Number.isFinite(active.maxZoom) ? active.maxZoom : 15;
    const glyphsUrl = getOfflineGlyphsUrl();

    if (active.schema === 'raster') {
      return {
        version: 8,
        glyphs: glyphsUrl,
        sources: { pmRaster: { type: 'raster', url: pmUrl, tileSize: 256, minzoom: minz, maxzoom: maxz } },
        layers: [{ id: 'pm-raster-layer', type: 'raster', source: 'pmRaster' }]
      };
    }

    const bgCol = isDay ? '#E8EEF5' : isRed ? '#090202' : '#020408';
    const parkCol = isDay ? '#86EFAC' : isRed ? '#1A0505' : '#061E14';
    const landCol = isDay ? '#DFE7F0' : isRed ? '#120404' : '#0A0F18';
    const waterCol = isDay ? '#1D4ED8' : isRed ? '#220606' : '#071D3B';
    const bldgCol = isDay ? '#CBD5E1' : isRed ? '#1E0606' : '#111A2B';
    const bldg3dCol = isDay ? '#B8C7D9' : isRed ? '#260707' : '#162236';
    const caseCol = isDay ? '#0F172A' : isRed ? '#2B0808' : '#000000';
    const hwyCol = isDay ? '#DC2626' : isRed ? '#B91C1C' : '#F59E0B';
    const priCol = isDay ? '#EA580C' : isRed ? '#991B1B' : '#CBD5E1';
    const secCol = isDay ? '#F59E0B' : isRed ? '#7F1D1D' : '#64748B';
    const minCol = isDay ? '#FFFFFF' : isRed ? '#450A0A' : '#334155';
    const txtCol = isDay ? '#000000' : isRed ? '#FCA5A5' : '#E2E8F0';
    const haloCol = isDay ? '#FFFFFF' : isRed ? '#0D0303' : '#020408';
    const bldg3dVis = state.buildings3dEnabled && state.mapOrientMode === 'nav3d' ? 'visible' : 'none';

    const vectorSrc = { type: 'vector', url: pmUrl, minzoom: minz, maxzoom: maxz };

    if (active.schema === 'protomaps') {
      return {
        version: 8,
        glyphs: glyphsUrl,
        sources: { pmVec: vectorSrc },
        layers: [
          { id: 'pm-bg', type: 'background', paint: { 'background-color': bgCol } },
          { id: 'pm-earth', type: 'fill', source: 'pmVec', 'source-layer': 'earth', paint: { 'fill-color': bgCol } },
          { id: 'pm-landuse', type: 'fill', source: 'pmVec', 'source-layer': 'landuse', paint: { 'fill-color': ['match', ['get', 'kind'], ['park', 'forest', 'garden', 'grass', 'nature_reserve'], parkCol, landCol] } },
          { id: 'pm-water', type: 'fill', source: 'pmVec', 'source-layer': 'water', paint: { 'fill-color': waterCol } },
          { id: 'pm-bldg', type: 'fill', source: 'pmVec', 'source-layer': 'buildings', minzoom: 13, paint: { 'fill-color': bldgCol, 'fill-opacity': isDay ? 0.72 : 0.9 } },
          {
            id: 'pm-bldg-3d',
            type: 'fill-extrusion',
            source: 'pmVec',
            'source-layer': 'buildings',
            minzoom: 15,
            layout: { visibility: bldg3dVis },
            paint: {
              'fill-extrusion-color': bldg3dCol,
              'fill-extrusion-height': ['coalesce', ['get', 'height'], ['get', 'render_height'], 12],
              'fill-extrusion-base': ['coalesce', ['get', 'min_height'], ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': isDay ? 0.56 : 0.68
            }
          },
          { id: 'pm-rd-case', type: 'line', source: 'pmVec', 'source-layer': 'roads', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': caseCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.5, 14, 7, 17, 14] } },
          { id: 'pm-rd-minor', type: 'line', source: 'pmVec', 'source-layer': 'roads', filter: ['in', ['get', 'kind'], ['literal', ['minor_road', 'other', 'service']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': minCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, 3.5, 17, 7] } },
          { id: 'pm-rd-med', type: 'line', source: 'pmVec', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'medium_road'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': secCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 14, 4.5, 17, 9] } },
          { id: 'pm-rd-maj', type: 'line', source: 'pmVec', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'major_road'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': priCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.8, 14, 5.5, 17, 10.5] } },
          { id: 'pm-rd-hwy', type: 'line', source: 'pmVec', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'highway'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': hwyCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.4, 12, 4, 16, 10] } },
          { id: 'pm-rd-lbl', type: 'symbol', source: 'pmVec', 'source-layer': 'roads', minzoom: 13, layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['NotoSansBold'], 'text-size': 11 }, paint: { 'text-color': txtCol, 'text-halo-color': haloCol, 'text-halo-width': isDay ? 2.6 : 1.6 } },
          { id: 'pm-place', type: 'symbol', source: 'pmVec', 'source-layer': 'places', minzoom: 8, layout: { 'text-field': ['get', 'name'], 'text-font': ['NotoSansBold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 14, 14] }, paint: { 'text-color': txtCol, 'text-halo-color': haloCol, 'text-halo-width': isDay ? 2.8 : 1.8 } }
        ]
      };
    }

    return {
      version: 8,
      glyphs: glyphsUrl,
      sources: { pmVec: vectorSrc },
      layers: [
        { id: 'pm-bg', type: 'background', paint: { 'background-color': bgCol } },
        { id: 'pm-landuse', type: 'fill', source: 'pmVec', 'source-layer': 'landuse', paint: { 'fill-color': landCol } },
        { id: 'pm-park', type: 'fill', source: 'pmVec', 'source-layer': 'park', paint: { 'fill-color': parkCol } },
        { id: 'pm-water', type: 'fill', source: 'pmVec', 'source-layer': 'water', paint: { 'fill-color': waterCol } },
        { id: 'pm-waterway', type: 'line', source: 'pmVec', 'source-layer': 'waterway', paint: { 'line-color': waterCol, 'line-width': 2 } },
        { id: 'pm-bldg', type: 'fill', source: 'pmVec', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': bldgCol, 'fill-opacity': isDay ? 0.72 : 0.9 } },
        {
          id: 'pm-bldg-3d',
          type: 'fill-extrusion',
          source: 'pmVec',
          'source-layer': 'building',
          minzoom: 15,
          layout: { visibility: bldg3dVis },
          paint: {
            'fill-extrusion-color': bldg3dCol,
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], ['get', 'height'], 12],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], ['get', 'min_height'], 0],
            'fill-extrusion-opacity': isDay ? 0.56 : 0.68
          }
        },
        { id: 'pm-rd-case', type: 'line', source: 'pmVec', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'street']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': caseCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.5, 14, 7, 17, 14] } },
        { id: 'pm-rd-min', type: 'line', source: 'pmVec', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['minor', 'street', 'service']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': minCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, 3.5, 17, 7] } },
        { id: 'pm-rd-sec', type: 'line', source: 'pmVec', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': secCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 14, 4.5, 17, 9] } },
        { id: 'pm-rd-pri', type: 'line', source: 'pmVec', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'primary'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': priCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.8, 14, 5.5, 17, 10.5] } },
        { id: 'pm-rd-hwy', type: 'line', source: 'pmVec', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': hwyCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.4, 12, 4, 16, 10] } },
        { id: 'pm-rd-lbl', type: 'symbol', source: 'pmVec', 'source-layer': 'transportation_name', minzoom: 13, layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:es'], ['get', 'name']], 'text-font': ['NotoSansBold'], 'text-size': 11 }, paint: { 'text-color': txtCol, 'text-halo-color': haloCol, 'text-halo-width': isDay ? 2.6 : 1.6 } },
        { id: 'pm-place', type: 'symbol', source: 'pmVec', 'source-layer': 'place', minzoom: 8, layout: { 'text-field': ['coalesce', ['get', 'name:es'], ['get', 'name']], 'text-font': ['NotoSansBold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 14, 14] }, paint: { 'text-color': txtCol, 'text-halo-color': haloCol, 'text-halo-width': isDay ? 2.8 : 1.8 } }
      ]
    };
  }

  function syncPmtilesSettingsUI() {
    const valEl = $('pmtilesStatusVal');
    const clearBtn = $('btnClearPmtiles');
    const a = state.pmtilesActive;
    if (valEl) {
      if (a) {
        const sizeTxt = a.sizeMb ? ` · ${a.sizeMb.toFixed(1)} MB` : '';
        valEl.textContent = `${a.label}${sizeTxt}`;
      } else {
        valEl.textContent = 'Online';
      }
    }
    clearBtn?.classList.toggle('hidden', !a);
  }

  async function loadPmtilesFromFile(file) {
    if (!file) return;
    if (!window.pmtiles || !registerPmtilesProtocol()) {
      showFeedback('PMTiles no disponible', 'No se pudo inicializar el motor offline', 'warn', 'warn');
      return;
    }
    try {
      const archive = new window.pmtiles.PMTiles(new window.pmtiles.FileSource(file));
      const header = await archive.getHeader();
      const meta = await archive.getMetadata().catch(() => ({}));
      if (!header || !Number.isFinite(header.minZoom)) throw new Error('Archivo PMTiles inválido');
      state.pmtilesProtocol.add(archive);
      const srcKey = archive.source.getKey();
      const schema = detectPmtilesSchema(header, meta);
      state.pmtilesActive = {
        srcKey,
        label: file.name,
        schema,
        tileType: header.tileType,
        minZoom: header.minZoom,
        maxZoom: header.maxZoom,
        bounds: [header.minLon, header.minLat, header.maxLon, header.maxLat],
        sizeMb: file.size / (1024 * 1024),
        isUrl: false
      };
      localStorage.removeItem(STORAGE_KEYS.PMTILES_URL);
      syncPmtilesSettingsUI();
      if (state.map && !state.mapTypeSatellite) {
        applyMapStyle(getMapStyle());
      }
      triggerHaptic('confirm');
      showFeedback('PMTiles activo', `${file.name} · ${state.pmtilesActive.sizeMb.toFixed(1)} MB · Offline`, 'ok', 'check');
    } catch (err) {
      console.warn('PMTiles file load error:', err);
      showFeedback('Error PMTiles', 'Verificá que el archivo .pmtiles sea válido', 'danger', 'warn');
    }
  }

  async function loadPmtilesFromUrl(rawUrl, persist = true) {
    const url = String(rawUrl || '').trim();
    if (!/^https?:\/\/\S+/i.test(url)) {
      showFeedback('URL inválida', 'Ingresá un link https://… .pmtiles', 'warn', 'warn');
      return;
    }
    if (!window.pmtiles || !registerPmtilesProtocol()) {
      showFeedback('PMTiles no disponible', 'No se pudo inicializar el motor offline', 'warn', 'warn');
      return;
    }
    try {
      const archive = new window.pmtiles.PMTiles(url);
      const header = await archive.getHeader();
      const meta = await archive.getMetadata().catch(() => ({}));
      if (!header || !Number.isFinite(header.minZoom)) throw new Error('PMTiles remoto inválido');
      state.pmtilesProtocol.add(archive);
      const schema = detectPmtilesSchema(header, meta);
      const shortLabel = url.split('/').pop().split('?')[0] || 'Remoto .pmtiles';
      state.pmtilesActive = {
        srcKey: archive.source.getKey(),
        label: shortLabel.slice(0, 28),
        schema,
        tileType: header.tileType,
        minZoom: header.minZoom,
        maxZoom: header.maxZoom,
        bounds: [header.minLon, header.minLat, header.maxLon, header.maxLat],
        sizeMb: 0,
        isUrl: true
      };
      if (persist) localStorage.setItem(STORAGE_KEYS.PMTILES_URL, url);
      syncPmtilesSettingsUI();
      $('pmtilesUrlRow')?.classList.add('hidden');
      if (state.map && !state.mapTypeSatellite) {
        applyMapStyle(getMapStyle());
      }
      if (persist) {
        triggerHaptic('confirm');
        showFeedback('PMTiles conectado', state.pmtilesActive.label, 'ok', 'check');
      }
    } catch (err) {
      console.warn('PMTiles URL load error:', err);
      if (persist) showFeedback('Error PMTiles URL', 'No se pudo leer el encabezado HTTP Range', 'danger', 'warn');
    }
  }

  function clearPmtilesArchive() {
    state.pmtilesActive = null;
    localStorage.removeItem(STORAGE_KEYS.PMTILES_URL);
    syncPmtilesSettingsUI();
    if (state.map && !state.mapTypeSatellite) {
      applyMapStyle(getMapStyle());
    }
    triggerHaptic('tap');
    showFeedback('Mapa online activo', 'Volviste a OpenFreeMap vectorial', 'default', 'check');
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
    if (state.pmtilesActive) return buildPmtilesMapStyle(state.pmtilesActive);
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
      const localFontsBase = getOfflineGlyphsUrl().split('{fontstack}')[0];
      if (state.pmtilesActive || (localFontsBase && glyphs.startsWith(localFontsBase))) return ['NotoSansBold'];
      if (glyphs.includes('cartocdn')) return ['Open Sans Bold'];
    } catch (_) {}
    return ['Noto Sans Bold'];
  }

  function sync3dBuildingsVisibility() {
    const map = state.map;
    if (!map || !map.isStyleLoaded()) return;
    const style = map.getStyle();
    if (!style || !Array.isArray(style.layers)) return;
    const show = Boolean(state.buildings3dEnabled && state.mapOrientMode === 'nav3d' && !state.mapTypeSatellite);
    const isDay = state.theme === 'day';
    const isRed = state.theme === 'rednight';
    for (const layer of style.layers) {
      if (layer.type !== 'fill-extrusion') continue;
      const id = String(layer.id || '');
      const low = id.toLowerCase();
      if (!low.includes('building') && !low.includes('bldg')) continue;
      try {
        map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
        if (show) {
          map.setPaintProperty(id, 'fill-extrusion-color', isDay ? '#B8C7D9' : isRed ? '#260707' : '#162236');
          map.setPaintProperty(id, 'fill-extrusion-opacity', isDay ? 0.56 : 0.68);
        }
      } catch (_) {}
    }
  }

  function buildRadarsGeoJson() {
    return {
      type: 'FeatureCollection',
      features: (state.radars || []).map((r) => {
        const type = r.type || 'radar';
        const label =
          type === 'toll'
            ? '$'
            : type === 'rail'
            ? 'X'
            : type === 'bump'
            ? 'B'
            : type === 'unpaved'
            ? '~'
            : type === 'school'
            ? 'E'
            : r.maxspeed
            ? String(r.maxspeed)
            : 'R';
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
          properties: {
            id: r.id,
            type,
            maxspeed: r.maxspeed || 0,
            hasLimit: type === 'radar' && Boolean(r.maxspeed),
            label,
            name: r.name || ''
          }
        };
      })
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
    const isRed = state.theme === 'rednight';
    for (const layer of style.layers) {
      const id = String(layer.id || '');
      const low = id.toLowerCase();
      if (id === 'route-outer-casing' || id === 'route-casing' || id === 'route-line' || id === 'route-alt-line' || id === 'route-traveled-line' || id === 'offroute-guide-line' || id.startsWith('radars-') || id.startsWith('pois-')) continue;

      try {
        if (layer.type === 'background') {
          map.setPaintProperty(id, 'background-color', isDay ? '#E8EEF5' : isRed ? '#050000' : '#020408');
          continue;
        }

        if (layer.type === 'fill') {
          if (low.includes('water')) {
            map.setPaintProperty(id, 'fill-color', isDay ? '#1D4ED8' : isRed ? '#180404' : '#071D3B');
            continue;
          }
          if (low.includes('park') || low.includes('grass') || low.includes('wood') || low.includes('forest') || low.includes('green') || low.includes('cemetery') || low.includes('meadow')) {
            map.setPaintProperty(id, 'fill-color', isDay ? '#86EFAC' : isRed ? '#120303' : '#061E14');
            continue;
          }
          if (isDay && (low.includes('landcover') || low.includes('landuse') || low.includes('residential') || low.includes('commercial') || low.includes('industrial') || low.includes('pedestrian') || low.includes('sand') || low.includes('farmland') || low.includes('aeroway'))) {
            map.setPaintProperty(id, 'fill-color', '#DFE7F0');
            continue;
          }
          if (low.includes('building')) {
            map.setPaintProperty(id, 'fill-color', isDay ? '#CBD5E1' : isRed ? '#1E0606' : '#111A2B');
            if (isDay) {
              try {
                map.setPaintProperty(id, 'fill-outline-color', '#64748B');
              } catch (_) {}
            }
            continue;
          }
        }

        if (layer.type === 'fill-extrusion' && (low.includes('building') || low.includes('bldg'))) {
          const show3d = Boolean(state.buildings3dEnabled && state.mapOrientMode === 'nav3d');
          map.setLayoutProperty(id, 'visibility', show3d ? 'visible' : 'none');
          map.setPaintProperty(id, 'fill-extrusion-color', isDay ? '#B8C7D9' : isRed ? '#260707' : '#162236');
          try {
            map.setPaintProperty(id, 'fill-extrusion-opacity', isDay ? 0.56 : 0.68);
          } catch (_) {}
          continue;
        }

        if (layer.type === 'line') {
          if (isDay) {
            if (low.includes('casing')) {
              map.setPaintProperty(id, 'line-color', low.includes('motorway') || low.includes('trunk') || low.includes('primary') ? '#000000' : '#0F172A');
              try {
                map.setPaintProperty(id, 'line-opacity', 1);
              } catch (_) {}
            } else if (low.includes('rail')) {
              map.setPaintProperty(id, 'line-color', '#1E293B');
            } else if (low.includes('motorway')) {
              map.setPaintProperty(id, 'line-color', '#DC2626');
            } else if (low.includes('trunk') || low.includes('primary')) {
              map.setPaintProperty(id, 'line-color', '#EA580C');
            } else if (low.includes('secondary') || low.includes('tertiary') || low.includes('major')) {
              map.setPaintProperty(id, 'line-color', '#F59E0B');
            } else if (low.includes('minor') || low.includes('street') || low.includes('service')) {
              map.setPaintProperty(id, 'line-color', '#FFFFFF');
            }
          } else if (isRed) {
            if (low.includes('casing')) {
              map.setPaintProperty(id, 'line-color', '#0a0000');
            } else if (low.includes('motorway')) {
              map.setPaintProperty(id, 'line-color', '#ef4444');
            } else if (low.includes('major') || low.includes('trunk') || low.includes('primary')) {
              map.setPaintProperty(id, 'line-color', '#b91c1c');
            } else if (low.includes('secondary') || low.includes('tertiary')) {
              map.setPaintProperty(id, 'line-color', '#7f1d1d');
            } else if (low.includes('minor') || low.includes('street')) {
              map.setPaintProperty(id, 'line-color', '#450a0a');
            }
          } else {
            if (low.includes('casing')) {
              map.setPaintProperty(id, 'line-color', '#000000');
            } else if (low.includes('motorway')) {
              map.setPaintProperty(id, 'line-color', '#F59E0B');
            } else if (low.includes('major') || low.includes('trunk') || low.includes('primary')) {
              map.setPaintProperty(id, 'line-color', '#E2E8F0');
            } else if (low.includes('secondary') || low.includes('tertiary')) {
              map.setPaintProperty(id, 'line-color', '#94A3B8');
            } else if (low.includes('minor') || low.includes('street') || low.includes('service')) {
              map.setPaintProperty(id, 'line-color', '#64748B');
            }
          }
          continue;
        }

        if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
          if (isDay) {
            map.setPaintProperty(id, 'text-color', '#000000');
            map.setPaintProperty(id, 'text-halo-color', '#FFFFFF');
            map.setPaintProperty(id, 'text-halo-width', 3.2);
            try {
              map.setPaintProperty(id, 'text-opacity', 1);
            } catch (_) {}
          } else if (isRed) {
            map.setPaintProperty(id, 'text-color', '#fca5a5');
            map.setPaintProperty(id, 'text-halo-color', '#0a0000');
            map.setPaintProperty(id, 'text-halo-width', 2.2);
          } else {
            map.setPaintProperty(id, 'text-color', '#FFFFFF');
            map.setPaintProperty(id, 'text-halo-color', '#000000');
            map.setPaintProperty(id, 'text-halo-width', 2.6);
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

      // 0. Alternative OSRM Routes GeoJSON source (#2)
      const altData = state.altRoutesGeoJson || { type: 'FeatureCollection', features: [] };
      if (!map.getSource('route-alt-source')) {
        map.addSource('route-alt-source', { type: 'geojson', data: altData });
      } else {
        map.getSource('route-alt-source').setData(altData);
      }
      if (!map.getLayer('route-alt-line')) {
        map.addLayer({
          id: 'route-alt-line',
          type: 'line',
          source: 'route-alt-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': state.theme === 'day' ? '#1E293B' : state.theme === 'rednight' ? '#7f1d1d' : '#94a3b8',
            'line-width': state.theme === 'day' ? 5.5 : 5.2,
            'line-opacity': state.theme === 'day' ? 0.78 : 0.58,
            'line-dasharray': [2, 1.4]
          }
        });
      }

      // 0b. Traveled Route Dimmed Layer (#2)
      const traveledData = state.traveledRouteGeoJson || { type: 'FeatureCollection', features: [] };
      if (!map.getSource('route-traveled-source')) {
        map.addSource('route-traveled-source', { type: 'geojson', data: traveledData });
      } else {
        map.getSource('route-traveled-source').setData(traveledData);
      }
      if (!map.getLayer('route-traveled-line')) {
        map.addLayer({
          id: 'route-traveled-line',
          type: 'line',
          source: 'route-traveled-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': state.theme === 'day' ? '#475569' : state.theme === 'rednight' ? '#450A0A' : '#334155',
            'line-width': state.theme === 'day' ? 6.5 : 6,
            'line-opacity': state.theme === 'day' ? 0.72 : 0.55
          }
        });
      }

      // 0. Danger Zones (AMBA/KML categories + user-marked + OSM unpaved/rail risk) rendered UNDER routes
      const isDzDay = state.theme === 'day' && !state.mapTypeSatellite;
      const dzData = buildDangerZonesGeoJson();
      if (!map.getSource('danger-zones-source')) {
        map.addSource('danger-zones-source', { type: 'geojson', data: dzData });
      } else {
        map.getSource('danger-zones-source').setData(dzData);
      }
      const dzVis = state.dangerZonesEnabled ? 'visible' : 'none';
      if (!map.getLayer('danger-zones-fill')) {
        map.addLayer({
          id: 'danger-zones-fill',
          type: 'fill',
          source: 'danger-zones-source',
          filter: ['==', ['geometry-type'], 'Polygon'],
          layout: { visibility: dzVis },
          paint: {
            'fill-color': [
              'case',
              ['==', ['get', 'sourceKind'], 'osm-road'], '#D97706',
              ['==', ['get', 'category'], 'danger'], isDzDay ? '#DC2626' : '#EF4444',
              ['==', ['get', 'category'], 'robbery'], isDzDay ? '#E11D48' : '#F43F5E',
              ['==', ['get', 'category'], 'medium'], isDzDay ? '#EA580C' : '#F59E0B',
              ['==', ['get', 'category'], 'road'], '#EA580C',
              ['==', ['get', 'category'], 'crossing'], '#F59E0B',
              '#DC2626'
            ],
            'fill-opacity': [
              'case',
              ['!', ['get', 'activeNow']], 0.08,
              ['==', ['get', 'sourceKind'], 'osm-road'], 0.14,
              ['==', ['get', 'category'], 'danger'], isDzDay ? 0.26 : 0.30,
              ['==', ['get', 'category'], 'robbery'], isDzDay ? 0.17 : 0.20,
              ['==', ['get', 'category'], 'medium'], isDzDay ? 0.10 : 0.12,
              isDzDay ? 0.22 : 0.26
            ]
          }
        });
      }
      if (!map.getLayer('danger-zones-outline-solid')) {
        map.addLayer({
          id: 'danger-zones-outline-solid',
          type: 'line',
          source: 'danger-zones-source',
          filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'category'], 'danger']],
          layout: { visibility: dzVis },
          paint: {
            'line-color': isDzDay ? '#991B1B' : '#F87171',
            'line-width': isDzDay ? 2.0 : 1.8,
            'line-opacity': 0.92
          }
        });
      }
      if (!map.getLayer('danger-zones-outline-dashed')) {
        map.addLayer({
          id: 'danger-zones-outline-dashed',
          type: 'line',
          source: 'danger-zones-source',
          filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['!=', ['get', 'category'], 'danger']],
          layout: { visibility: dzVis },
          paint: {
            'line-color': [
              'case',
              ['==', ['get', 'sourceKind'], 'osm-road'], '#D97706',
              ['==', ['get', 'category'], 'robbery'], isDzDay ? '#BE123C' : '#FB7185',
              ['==', ['get', 'category'], 'medium'], isDzDay ? '#C2410C' : '#FBBF24',
              ['==', ['get', 'category'], 'road'], '#EA580C',
              ['==', ['get', 'category'], 'crossing'], '#F59E0B',
              '#DC2626'
            ],
            'line-width': ['case', ['==', ['get', 'sourceKind'], 'osm-road'], 1.5, 2.2],
            'line-dasharray': [4, 2],
            'line-opacity': ['case', ['get', 'activeNow'], 0.92, 0.40]
          }
        });
      }
      if (!map.getLayer('danger-incidents-circle')) {
        map.addLayer({
          id: 'danger-incidents-circle',
          type: 'circle',
          source: 'danger-zones-source',
          filter: ['==', ['get', 'category'], 'incident'],
          layout: { visibility: dzVis },
          paint: {
            'circle-radius': 7,
            'circle-color': '#111827',
            'circle-stroke-color': '#EF4444',
            'circle-stroke-width': 2.5
          }
        });
      }
      if (!map.getLayer('danger-zones-label')) {
        map.addLayer({
          id: 'danger-zones-label',
          type: 'symbol',
          source: 'danger-zones-source',
          minzoom: 10,
          filter: [
            'all',
            ['==', ['get', 'isCenter'], true],
            ['!=', ['get', 'label'], ''],
            ['any', ['==', ['get', 'sourceKind'], 'user'], ['==', ['get', 'category'], 'incident']]
          ],
          layout: {
            visibility: dzVis,
            'text-field': ['get', 'label'],
            'text-font': getActiveStyleFont(),
            'text-size': ['interpolate', ['linear'], ['zoom'], 10, 9.5, 14, 11.5],
            'text-offset': [0, 1.15],
            'text-anchor': 'top',
            'text-allow-overlap': false
          },
          paint: {
            'text-color': isDzDay ? '#7F1D1D' : '#FECACA',
            'text-halo-color': isDzDay ? '#FFFFFF' : '#000000',
            'text-halo-width': 2.0
          }
        });
      }
      if (!map.getLayer('danger-zones-preset-label')) {
        map.addLayer({
          id: 'danger-zones-preset-label',
          type: 'symbol',
          source: 'danger-zones-source',
          minzoom: 12.2,
          filter: [
            'all',
            ['==', ['get', 'isCenter'], true],
            ['!=', ['get', 'label'], ''],
            ['any', ['==', ['get', 'sourceKind'], 'preset'], ['==', ['get', 'sourceKind'], 'kml']],
            ['!=', ['get', 'category'], 'incident']
          ],
          layout: {
            visibility: dzVis,
            'text-field': ['get', 'label'],
            'text-font': getActiveStyleFont(),
            'text-size': ['interpolate', ['linear'], ['zoom'], 12.2, 9.5, 14.5, 11.5],
            'text-allow-overlap': false
          },
          paint: {
            'text-color': isDzDay ? '#7F1D1D' : '#FECACA',
            'text-halo-color': isDzDay ? '#FFFFFF' : '#000000',
            'text-halo-width': 2.0
          }
        });
      }

      // 1. Active Route GeoJSON source + 3-layer Sunlight Sandwich (Black -> White -> Electric Blue in Day)
      const isDay = state.theme === 'day' && !state.mapTypeSatellite;
      const isRed = state.theme === 'rednight' && !state.mapTypeSatellite;
      const casingColor = isDay ? '#FFFFFF' : isRed ? '#1A0000' : '#000000';
      const casingWidth = isDay ? 15 : isRed ? 15 : 15.5;
      const lineColor = isDay ? '#0033FF' : isRed ? '#FF3B30' : '#00E5FF';
      const lineWidth = isDay ? 9.5 : 8.5;

      const routeData = state.activeRouteGeoJson || { type: 'FeatureCollection', features: [] };
      if (!map.getSource('route-source')) {
        map.addSource('route-source', { type: 'geojson', lineMetrics: true, data: routeData });
      } else {
        map.getSource('route-source').setData(routeData);
      }

      if (!map.getLayer('route-outer-casing')) {
        map.addLayer({
          id: 'route-outer-casing',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#000000',
            'line-width': 19,
            'line-opacity': isDay ? 0.95 : 0
          }
        });
      }
      if (!map.getLayer('route-casing')) {
        map.addLayer({
          id: 'route-casing',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': casingColor, 'line-width': casingWidth, 'line-opacity': isDay ? 1 : 0.96 }
        });
      }
      if (!map.getLayer('route-line')) {
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': lineColor, 'line-width': lineWidth, 'line-opacity': 1 }
        });
      }
      syncRouteRiskGradient();

      // 1b. Offline Return-to-Route Guide Line (#5)
      const guideData = state.offRouteGuideGeoJson || { type: 'FeatureCollection', features: [] };
      if (!map.getSource('offroute-guide-source')) {
        map.addSource('offroute-guide-source', { type: 'geojson', data: guideData });
      } else {
        map.getSource('offroute-guide-source').setData(guideData);
      }
      if (!map.getLayer('offroute-guide-line')) {
        map.addLayer({
          id: 'offroute-guide-line',
          type: 'line',
          source: 'offroute-guide-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isDay ? '#B45309' : '#F59E0B',
            'line-width': isDay ? 5.5 : 4.5,
            'line-dasharray': [2, 1.8],
            'line-opacity': 0.95
          }
        });
      }

      // 2. OSM Speed Cameras, Tolls, Rail Crossings, Speed Bumps & Unpaved (#4) GPU layers with Supercluster (v37)
      const radarData = buildRadarsGeoJson();
      if (!map.getSource('radars-source')) {
        map.addSource('radars-source', {
          type: 'geojson',
          data: radarData,
          cluster: true,
          clusterMaxZoom: 12,
          clusterRadius: 42
        });
      } else {
        map.getSource('radars-source').setData(radarData);
      }

      const vis = state.radarsEnabled ? 'visible' : 'none';
      const unclusteredFilter = ['!', ['has', 'point_count']];
      if (!map.getLayer('radars-cluster-circle')) {
        map.addLayer({
          id: 'radars-cluster-circle',
          type: 'circle',
          source: 'radars-source',
          filter: ['has', 'point_count'],
          minzoom: 7,
          maxzoom: 13,
          layout: { visibility: vis },
          paint: {
            'circle-color': '#DC2626',
            'circle-radius': ['step', ['get', 'point_count'], 12, 10, 15, 30, 18],
            'circle-stroke-color': state.theme === 'day' ? '#0F172A' : '#FFFFFF',
            'circle-stroke-width': 2
          }
        });
      }
      if (!map.getLayer('radars-cluster-count')) {
        map.addLayer({
          id: 'radars-cluster-count',
          type: 'symbol',
          source: 'radars-source',
          filter: ['has', 'point_count'],
          minzoom: 7,
          maxzoom: 13,
          layout: {
            visibility: vis,
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': getActiveStyleFont(),
            'text-size': 11,
            'text-allow-overlap': true,
            'text-ignore-placement': true
          },
          paint: {
            'text-color': '#FFFFFF'
          }
        });
      }
      if (!map.getLayer('radars-halo')) {
        map.addLayer({
          id: 'radars-halo',
          type: 'circle',
          source: 'radars-source',
          filter: unclusteredFilter,
          minzoom: 10.5,
          layout: { visibility: vis },
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10.5, 9, 14, 15, 17, 19],
            'circle-color': [
              'match',
              ['get', 'type'],
              'toll', 'rgba(245, 158, 11, 0.28)',
              'rail', 'rgba(249, 115, 22, 0.28)',
              'bump', 'rgba(234, 179, 8, 0.26)',
              'unpaved', 'rgba(180, 83, 9, 0.28)',
              'rgba(255, 59, 48, 0.28)'
            ],
            'circle-blur': 0.35
          }
        });
      }
      if (!map.getLayer('radars-circle')) {
        map.addLayer({
          id: 'radars-circle',
          type: 'circle',
          source: 'radars-source',
          filter: unclusteredFilter,
          minzoom: 10.5,
          layout: { visibility: vis },
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10.5, 6.5, 14, 10.5, 17, 13],
            'circle-color': [
              'case',
              ['==', ['get', 'type'], 'toll'], '#f59e0b',
              ['==', ['get', 'type'], 'rail'], '#f97316',
              ['==', ['get', 'type'], 'bump'], '#eab308',
              ['==', ['get', 'type'], 'unpaved'], '#b45309',
              ['get', 'hasLimit'], '#ffffff',
              '#ff3b30'
            ],
            'circle-stroke-color': [
              'case',
              ['==', ['get', 'type'], 'toll'], '#111827',
              ['==', ['get', 'type'], 'bump'], '#111827',
              ['==', ['get', 'type'], 'rail'], '#ffffff',
              ['==', ['get', 'type'], 'unpaved'], '#fde68a',
              ['get', 'hasLimit'], '#ff3b30',
              '#ffffff'
            ],
            'circle-stroke-width': ['case', ['get', 'hasLimit'], 3.2, 2.2]
          }
        });
      }
      if (!map.getLayer('radars-label')) {
        map.addLayer({
          id: 'radars-label',
          type: 'symbol',
          source: 'radars-source',
          filter: unclusteredFilter,
          minzoom: 11.5,
          layout: {
            visibility: vis,
            'text-field': ['get', 'label'],
            'text-font': getActiveStyleFont(),
            'text-size': ['interpolate', ['linear'], ['zoom'], 11.5, 8.5, 15, 10.5, 17, 12],
            'text-allow-overlap': true,
            'text-ignore-placement': true
          },
          paint: {
            'text-color': [
              'case',
              ['==', ['get', 'type'], 'toll'], '#0a0a0a',
              ['==', ['get', 'type'], 'bump'], '#0a0a0a',
              ['get', 'hasLimit'], '#0a0a0a',
              '#ffffff'
            ]
          }
        });
      }

      // 2a. Offline AR Fuel / Hospital / Moto-Tire Repair POIs with native Supercluster (v40)
      const poiMapVis = state.mapPoisLayerEnabled ? 'visible' : 'none';
      const poiMapData = state.mapPoisLayerEnabled ? buildOfflinePoisGeoJson() : { type: 'FeatureCollection', features: [] };
      if (!map.getSource('pois-map-source')) {
        map.addSource('pois-map-source', {
          type: 'geojson',
          data: poiMapData,
          cluster: true,
          clusterMaxZoom: 12,
          clusterRadius: 46
        });
      } else {
        map.getSource('pois-map-source').setData(poiMapData);
      }
      if (!map.getLayer('pois-cluster-circle')) {
        map.addLayer({
          id: 'pois-cluster-circle',
          type: 'circle',
          source: 'pois-map-source',
          filter: ['has', 'point_count'],
          minzoom: 6,
          maxzoom: 13,
          layout: { visibility: poiMapVis },
          paint: {
            'circle-color': isDay ? '#0F766E' : '#0D9488',
            'circle-radius': ['step', ['get', 'point_count'], 11, 15, 14, 50, 17],
            'circle-stroke-color': isDay ? '#0F172A' : '#FFFFFF',
            'circle-stroke-width': 1.8
          }
        });
      }
      if (!map.getLayer('pois-cluster-count')) {
        map.addLayer({
          id: 'pois-cluster-count',
          type: 'symbol',
          source: 'pois-map-source',
          filter: ['has', 'point_count'],
          minzoom: 6,
          maxzoom: 13,
          layout: {
            visibility: poiMapVis,
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': getActiveStyleFont(),
            'text-size': 10.5,
            'text-allow-overlap': true,
            'text-ignore-placement': true
          },
          paint: { 'text-color': '#FFFFFF' }
        });
      }
      if (!map.getLayer('pois-unclustered-circle')) {
        map.addLayer({
          id: 'pois-unclustered-circle',
          type: 'circle',
          source: 'pois-map-source',
          filter: unclusteredFilter,
          minzoom: 12.2,
          layout: { visibility: poiMapVis },
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.2, 6.5, 14.5, 9.5, 17, 11.5],
            'circle-color': [
              'match',
              ['get', 'type'],
              'gas_station', '#059669',
              'car_repair', '#D97706',
              'hospital', '#DC2626',
              '#0D9488'
            ],
            'circle-stroke-color': isDay ? '#0F172A' : '#FFFFFF',
            'circle-stroke-width': 1.8
          }
        });
      }
      if (!map.getLayer('pois-unclustered-label')) {
        map.addLayer({
          id: 'pois-unclustered-label',
          type: 'symbol',
          source: 'pois-map-source',
          filter: unclusteredFilter,
          minzoom: 12.5,
          layout: {
            visibility: poiMapVis,
            'text-field': ['get', 'badge'],
            'text-font': getActiveStyleFont(),
            'text-size': ['interpolate', ['linear'], ['zoom'], 12.5, 8.5, 15.5, 10],
            'text-allow-overlap': true,
            'text-ignore-placement': true
          },
          paint: { 'text-color': '#FFFFFF' }
        });
      }

      // 2b. Custom Danger-Zone Polygon Drawing Overlay (v37/v40)
      const polyData = buildPolyDrawGeoJson();
      if (!map.getSource('poly-draw-source')) {
        map.addSource('poly-draw-source', { type: 'geojson', data: polyData });
      } else {
        map.getSource('poly-draw-source').setData(polyData);
      }
      if (!map.getLayer('poly-draw-fill')) {
        map.addLayer({
          id: 'poly-draw-fill',
          type: 'fill',
          source: 'poly-draw-source',
          filter: ['==', ['geometry-type'], 'Polygon'],
          paint: { 'fill-color': '#DC2626', 'fill-opacity': 0.24 }
        });
      }
      if (!map.getLayer('poly-draw-line')) {
        map.addLayer({
          id: 'poly-draw-line',
          type: 'line',
          source: 'poly-draw-source',
          filter: ['in', ['geometry-type'], ['literal', ['LineString', 'Polygon']]],
          paint: { 'line-color': '#EF4444', 'line-width': 2.6, 'line-dasharray': [2, 1.5] }
        });
      }
      if (!map.getLayer('poly-draw-vertices')) {
        map.addLayer({
          id: 'poly-draw-vertices',
          type: 'circle',
          source: 'poly-draw-source',
          filter: ['==', ['geometry-type'], 'Point'],
          paint: {
            'circle-radius': 6,
            'circle-color': '#FFFFFF',
            'circle-stroke-color': '#DC2626',
            'circle-stroke-width': 2.5
          }
        });
      }

      // 3. Live RainViewer Precipitation Radar (#9) below symbol labels/zones/routes
      syncRainRadarLayer();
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
    ['radars-cluster-circle', 'radars-cluster-count', 'radars-halo', 'radars-circle', 'radars-label'].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
    });
    syncDangerZonesLayer();
  }

  // ---------------- OFFLINE AR SPEED CAMERAS & TOLLS (#8) ----------------
  function initOfflineRadarsPack() {
    const raw = window.AR_OFFLINE_RADARS;
    const items = raw && Array.isArray(raw.items) ? raw.items : [];
    state.offlineRadars = items
      .filter((it) => Array.isArray(it) && it.length >= 4 && typeof it[0] === 'number' && typeof it[1] === 'number')
      .map((it, i) => ({
        id: `ar_off_${i}`,
        type: it[3] === 1 ? 'toll' : 'radar',
        lat: it[0],
        lng: it[1],
        maxspeed: it[3] === 1 ? 0 : Number(it[2]) || 0,
        name: String(it[4] || ''),
        offline: true
      }));
    rebuildMergedRadars();
  }

  function rebuildMergedRadars() {
    const live = Array.isArray(state.liveRadars) ? state.liveRadars : [];
    const offline = Array.isArray(state.offlineRadars) ? state.offlineRadars : [];
    if (!offline.length) {
      state.radars = live.slice();
      return;
    }
    const merged = live.slice();
    const livePoints = live.filter((r) => r.type === 'radar' || r.type === 'toll');
    for (const off of offline) {
      const threshM = off.type === 'toll' ? 180 : 80;
      const dLatMax = off.type === 'toll' ? 0.0022 : 0.0011;
      const dLngMax = off.type === 'toll' ? 0.0028 : 0.0014;
      let dup = false;
      for (const lp of livePoints) {
        if (lp.type !== off.type) continue;
        if (Math.abs(lp.lat - off.lat) > dLatMax || Math.abs(lp.lng - off.lng) > dLngMax) continue;
        if (haversineKm(lp.lat, lp.lng, off.lat, off.lng) * 1000 <= threshM) {
          dup = true;
          break;
        }
      }
      if (!dup) merged.push(off);
    }
    state.radars = merged;
  }

  // ---------------- SPATIAL CORRIDOR, DOUGLAS-PEUCKER, RISK GRADIENT & CLUSTERED POIS (v40) ----------------
  let cachedOfflinePoisGeoJson = null;

  function simplifyPolylineMeters(coords, toleranceM = 8) {
    if (!Array.isArray(coords) || coords.length <= 2) return Array.isArray(coords) ? coords.slice() : [];
    const n = coords.length;
    const keep = new Uint8Array(n);
    keep[0] = 1;
    keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
      const [start, end] = stack.pop();
      if (end - start <= 1) continue;
      let maxDist = -1;
      let maxIdx = -1;
      const a = coords[start];
      const b = coords[end];
      for (let i = start + 1; i < end; i++) {
        const pt = coords[i];
        const d = distanceToSegmentMeters(pt[1], pt[0], a[0], a[1], b[0], b[1]);
        if (d > maxDist) {
          maxDist = d;
          maxIdx = i;
        }
      }
      if (maxDist > toleranceM && maxIdx > start) {
        keep[maxIdx] = 1;
        stack.push([start, maxIdx], [maxIdx, end]);
      }
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (keep[i]) out.push(coords[i]);
    }
    return out;
  }

  function computeForwardCorridorScore(originLat, originLng, headingDeg, speedKmh, itemLat, itemLng) {
    const distKm = haversineKm(originLat, originLng, itemLat, itemLng);
    const hasHeading = typeof speedKmh === 'number' && speedKmh >= 12 && typeof headingDeg === 'number' && Number.isFinite(headingDeg);
    if (!hasHeading) {
      return { distKm, relDeg: 0, isAhead: true, hasHeading: false, score: distKm };
    }
    const brg = bearingDeg(originLat, originLng, itemLat, itemLng);
    const relDeg = Math.abs(shortestAngleDelta(headingDeg, brg));
    const isAhead = relDeg <= 68;
    const lateralKm = distKm * Math.sin((relDeg * Math.PI) / 180);
    const score = isAhead ? distKm + lateralKm * 0.45 : distKm + 6.5;
    return { distKm, relDeg, isAhead, hasHeading: true, score };
  }

  function buildOfflinePoisGeoJson() {
    if (cachedOfflinePoisGeoJson) return cachedOfflinePoisGeoJson;
    const pool = state.offlinePois || [];
    cachedOfflinePoisGeoJson = {
      type: 'FeatureCollection',
      features: pool.map((it, idx) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [it.lng, it.lat] },
        properties: {
          idx,
          type: it.type,
          badge: it.type === 'hospital' ? 'H' : it.type === 'car_repair' ? 'T' : 'N',
          name: it.displayName
        }
      }))
    };
    return cachedOfflinePoisGeoJson;
  }

  function setMapPoisLayerEnabled(enabled, notify = false) {
    state.mapPoisLayerEnabled = Boolean(enabled);
    localStorage.setItem(STORAGE_KEYS.MAP_POIS_LAYER, String(state.mapPoisLayerEnabled));
    $('btnMapPois')?.classList.toggle('active', state.mapPoisLayerEnabled);
    if ($('mapPoisToggle')) $('mapPoisToggle').checked = state.mapPoisLayerEnabled;

    const map = state.map;
    if (map && map.isStyleLoaded()) {
      const src = map.getSource('pois-map-source');
      if (!src) {
        ensureCustomMapLayers();
      } else {
        src.setData(
          state.mapPoisLayerEnabled
            ? buildOfflinePoisGeoJson()
            : { type: 'FeatureCollection', features: [] }
        );
        const vis = state.mapPoisLayerEnabled ? 'visible' : 'none';
        ['pois-cluster-circle', 'pois-cluster-count', 'pois-unclustered-circle', 'pois-unclustered-label'].forEach((id) => {
          if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
        });
      }
    }
    if (notify) {
      const count = (state.offlinePois || []).length;
      showFeedback(
        state.mapPoisLayerEnabled ? 'POIs offline visibles' : 'POIs offline ocultos',
        state.mapPoisLayerEnabled ? `${count} puntos agrupados en mapa` : 'Capa desactivada',
        state.mapPoisLayerEnabled ? 'ok' : 'default',
        'nav'
      );
    }
  }

  function interpolateElevAtFrac(elevSamples, frac) {
    if (!Array.isArray(elevSamples) || elevSamples.length < 2) return null;
    const f = Math.max(0, Math.min(1, frac));
    for (let i = 1; i < elevSamples.length; i++) {
      const prev = elevSamples[i - 1];
      const cur = elevSamples[i];
      if (f <= cur.alongFrac) {
        const span = Math.max(1e-6, cur.alongFrac - prev.alongFrac);
        const t = (f - prev.alongFrac) / span;
        return prev.elevM + (cur.elevM - prev.elevM) * t;
      }
    }
    return elevSamples[elevSamples.length - 1].elevM;
  }

  function buildRouteRiskGradient(coords, elevSamples = null, startFrac = 0) {
    if (state.theme === 'rednight' && !state.mapTypeSatellite) return null;
    if (!Array.isArray(coords) || coords.length < 2) return null;

    const cum = [0];
    let totalM = 0;
    for (let i = 1; i < coords.length; i++) {
      totalM += haversineKm(coords[i - 1][1], coords[i - 1][0], coords[i][1], coords[i][0]) * 1000;
      cum.push(totalM);
    }
    if (totalM < 150) return null;

    const isDay = state.theme === 'day' && !state.mapTypeSatellite;
    const palette = {
      base: isDay ? '#0033FF' : '#00E5FF',
      danger: isDay ? '#B91C1C' : '#FF3B30',
      medium: isDay ? '#D97706' : '#F59E0B',
      steep: isDay ? '#C2410C' : '#FB923C'
    };

    // Pre-filter active danger polygons overlapping the route bbox
    let rMinLng = Infinity, rMaxLng = -Infinity, rMinLat = Infinity, rMaxLat = -Infinity;
    for (const pt of coords) {
      if (pt[0] < rMinLng) rMinLng = pt[0];
      if (pt[0] > rMaxLng) rMaxLng = pt[0];
      if (pt[1] < rMinLat) rMinLat = pt[1];
      if (pt[1] > rMaxLat) rMaxLat = pt[1];
    }

    const activeUserZones = [];
    const activePresetZones = [];
    if (state.dangerZonesEnabled) {
      for (const z of state.dangerZones || []) {
        if (!isDangerZoneActiveNow(z)) continue;
        if (Array.isArray(z.ring) && z.ring.length >= 4) {
          const bbox = z.bbox || computeRingStats(z.ring).bbox;
          if (bbox[2] < rMinLng || bbox[0] > rMaxLng || bbox[3] < rMinLat || bbox[1] > rMaxLat) continue;
          activeUserZones.push({ ...z, bbox });
        } else {
          activeUserZones.push(z);
        }
      }
      for (const z of getActivePresetDangerZones()) {
        if (z.cat === 'incident' || !Array.isArray(z.r) || !z.bbox) continue;
        if (z.bbox[2] < rMinLng || z.bbox[0] > rMaxLng || z.bbox[3] < rMinLat || z.bbox[1] > rMaxLat) continue;
        activePresetZones.push(z);
      }
    }

    const hasElev = Array.isArray(elevSamples) && elevSamples.length >= 2 && (state.activeRoute?.totalMeters || 0) >= 200;
    const origTotalM = hasElev ? Math.max(totalM, state.activeRoute.totalMeters) : totalM;
    if (!activeUserZones.length && !activePresetZones.length && !hasElev) return null;

    const samplePointAtDist = (targetM) => {
      for (let i = 1; i < cum.length; i++) {
        if (cum[i] >= targetM) {
          const segLen = Math.max(0.01, cum[i] - cum[i - 1]);
          const t = (targetM - cum[i - 1]) / segLen;
          return [
            coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * t,
            coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * t
          ];
        }
      }
      return coords[coords.length - 1];
    };

    const classifyPoint = (lng, lat, localFrac) => {
      if (state.dangerZonesEnabled) {
        for (const z of activeUserZones) {
          if (Array.isArray(z.ring) && z.ring.length >= 4) {
            const b = z.bbox;
            if (lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3] && pointInRing(lng, lat, z.ring)) {
              return (z.category || 'security') === 'security' ? 'danger' : 'medium';
            }
          } else {
            const rad = Math.max(100, Number(z.radiusM) || 500);
            if (haversineKm(lat, lng, z.lat, z.lng) * 1000 <= rad) {
              return (z.category || 'security') === 'security' ? 'danger' : 'medium';
            }
          }
        }
        for (const z of activePresetZones) {
          const b = z.bbox;
          if (lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3] && pointInRing(lng, lat, z.r)) {
            if (z.cat === 'danger' || z.cat === 'robbery') return 'danger';
            return 'medium';
          }
        }
      }
      if (hasElev) {
        const gFrac = startFrac + localFrac * (1 - startFrac);
        const df = Math.min(0.06, Math.max(0.015, 220 / origTotalM));
        const e0 = interpolateElevAtFrac(elevSamples, gFrac - df);
        const e1 = interpolateElevAtFrac(elevSamples, gFrac + df);
        if (e0 !== null && e1 !== null) {
          const spanM = Math.max(120, (Math.min(1, gFrac + df) - Math.max(0, gFrac - df)) * origTotalM);
          if ((Math.abs(e1 - e0) / spanM) * 100 >= 6) return 'steep';
        }
      }
      return 'base';
    };

    const segCount = Math.min(40, Math.max(12, Math.round(totalM / 250)));
    const classes = [];
    let anySpecial = false;
    for (let i = 0; i < segCount; i++) {
      const f = (i + 0.5) / segCount;
      const pt = samplePointAtDist(f * totalM);
      const cls = classifyPoint(pt[0], pt[1], f);
      if (cls !== 'base') anySpecial = true;
      classes.push(cls);
    }
    if (!anySpecial) return null;

    const expr = ['interpolate', ['linear'], ['line-progress']];
    let prevCol = palette[classes[0]];
    expr.push(0, prevCol);
    let lastT = 0;
    for (let i = 1; i < segCount; i++) {
      const col = palette[classes[i]];
      if (col === prevCol) continue;
      const rawT = i / segCount;
      const t = Math.min(0.996, Math.max(lastT + 0.002, rawT));
      const tEnd = Math.min(0.998, t + 0.002);
      if (tEnd <= lastT) continue;
      expr.push(Number(t.toFixed(4)), prevCol);
      expr.push(Number(tEnd.toFixed(4)), col);
      lastT = tEnd;
      prevCol = col;
    }
    if (lastT < 1) {
      expr.push(1, prevCol);
    }
    return expr.length >= 6 ? expr : null;
  }

  function syncRouteRiskGradient(coordsOverride = null, startFrac = 0) {
    const map = state.map;
    if (!map || !map.isStyleLoaded() || !map.getLayer('route-line')) return;
    const coords = Array.isArray(coordsOverride)
      ? coordsOverride
      : state.activeRouteGeoJson?.features?.[0]?.geometry?.coordinates;
    const expr = coords?.length >= 2
      ? buildRouteRiskGradient(coords, state.activeRoute?.elevSamples || null, startFrac)
      : null;
    try {
      map.setPaintProperty('route-line', 'line-gradient', expr);
    } catch (_) {}
  }

  function populateOfflineNextFuelOnRoute(ar) {
    if (!ar || !Array.isArray(ar.pathLngLat) || ar.pathLngLat.length < 2 || !Array.isArray(ar.cumDistM)) return;
    const pool = state.offlinePois || [];
    if (!pool.length) return;
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const pt of ar.pathLngLat) {
      if (pt[1] < minLat) minLat = pt[1];
      if (pt[1] > maxLat) maxLat = pt[1];
      if (pt[0] < minLng) minLng = pt[0];
      if (pt[0] > maxLng) maxLng = pt[0];
    }
    const pad = 0.015;
    const hits = [];
    for (const item of pool) {
      if (item.type !== 'gas_station') continue;
      if (item.lat < minLat - pad || item.lat > maxLat + pad || item.lng < minLng - pad || item.lng > maxLng + pad) continue;
      const proj = projectPointToPolyline(item.lat, item.lng, ar.pathLngLat, ar.cumDistM, -1);
      if (proj.distM > 800 || proj.alongM < 400) continue;
      hits.push({
        name: item.displayName,
        lat: item.lat,
        lng: item.lng,
        alongM: proj.alongM,
        isLastFuel: false,
        gapAfterKm: 0
      });
    }
    hits.sort((a, b) => a.alongM - b.alongM);
    const list = [];
    for (const st of hits) {
      if (list.length && st.alongM - list[list.length - 1].alongM < 300) continue;
      list.push(st);
    }
    const totalM = ar.cumDistM[ar.cumDistM.length - 1] || ar.totalMeters || 0;
    for (let i = 0; i < list.length; i++) {
      const nextAlongM = i + 1 < list.length ? list[i + 1].alongM : totalM;
      const gapKm = Math.max(0, (nextAlongM - list[i].alongM) / 1000);
      list[i].gapAfterKm = Math.round(gapKm);
      list[i].isLastFuel = gapKm >= 80 || (i === list.length - 1 && (totalM - list[i].alongM) / 1000 >= 45);
    }
    ar.routeFuelStations = list;
    ar.nextFuelStation = list[0] || null;
  }

  // ---------------- OFFLINE AR FUEL, HOSPITALS & MOTO/TIRE REPAIR PACK (v37/v40) ----------------
  function initOfflinePoisPack() {
    const raw = window.AR_OFFLINE_POIS;
    const items = raw && Array.isArray(raw.items) ? raw.items : [];
    state.offlinePois = items
      .filter((it) => Array.isArray(it) && it.length >= 3 && typeof it[0] === 'number' && typeof it[1] === 'number')
      .map((it) => {
        const type = it[2] === 1 ? 'hospital' : it[2] === 2 ? 'car_repair' : 'gas_station';
        const brand = String(it[3] || '').trim();
        const name = String(it[4] || '').trim();
        const fallback = type === 'hospital' ? 'Hospital' : type === 'car_repair' ? 'Taller / Gomería' : 'Estación de servicio';
        const displayName =
          brand && name && !name.toLowerCase().includes(brand.toLowerCase())
            ? `${brand} · ${name}`
            : name || brand || fallback;
        return { lat: it[0], lng: it[1], type, brand, name, displayName };
      });
    cachedOfflinePoisGeoJson = null;
  }

  function queryOfflinePois(type, center, ar = null, curAlongM = 0) {
    if (type !== 'gas_station' && type !== 'hospital' && type !== 'car_repair') return [];
    const pool = state.offlinePois || [];
    if (!pool.length) return [];

    const onRoute = Boolean(ar?.pathLngLat?.length > 2 && ar.cumDistM?.length === ar.pathLngLat.length);
    if (onRoute) {
      let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
      for (const pt of ar.pathLngLat) {
        if (pt[1] < minLat) minLat = pt[1];
        if (pt[1] > maxLat) maxLat = pt[1];
        if (pt[0] < minLng) minLng = pt[0];
        if (pt[0] > maxLng) maxLng = pt[0];
      }
      const pad = 0.02;
      const inBox = pool.filter(
        (p) =>
          p.type === type &&
          p.lat >= minLat - pad &&
          p.lat <= maxLat + pad &&
          p.lng >= minLng - pad &&
          p.lng <= maxLng + pad
      );
      const collect = (maxDetourM) => {
        const hits = [];
        for (const item of inBox) {
          const proj = projectPointToPolyline(item.lat, item.lng, ar.pathLngLat, ar.cumDistM, -1);
          const aheadM = proj.alongM - curAlongM;
          if (aheadM < -80 || proj.distM > maxDetourM) continue;
          const aheadKm = Math.max(0.1, aheadM / 1000).toFixed(1);
          const detourM = Math.round(proj.distM);
          hits.push({
            name: item.displayName,
            address: `En ${aheadKm} km · +${detourM}m desvío · Offline`,
            lat: item.lat,
            lng: item.lng,
            sortKey: Math.max(0, aheadM),
            offline: true
          });
        }
        return hits;
      };
      let res = collect(650);
      if (!res.length) res = collect(1500);
      res.sort((a, b) => a.sortKey - b.sortKey);
      return res.slice(0, 6);
    }

    const latPad = 0.14;
    const lngPad = 0.17;
    const hits = [];
    for (const item of pool) {
      if (item.type !== type) continue;
      if (Math.abs(item.lat - center.lat) > latPad || Math.abs(item.lng - center.lng) > lngPad) continue;
      const corr = computeForwardCorridorScore(center.lat, center.lng, state.displayHeadingDeg, state.speedKmh, item.lat, item.lng);
      if (corr.distKm > 14) continue;
      const distTxt = corr.distKm < 1 ? `${Math.round(corr.distKm * 1000)} m` : `${corr.distKm.toFixed(1)} km`;
      const dirTxt = corr.hasHeading ? (corr.isAhead ? `Adelante · ${distTxt}` : `Atrás · ${distTxt}`) : (item.brand || 'Offline AR');
      hits.push({
        name: item.displayName,
        address: corr.hasHeading ? `${dirTxt} · Offline` : `${dirTxt}${item.brand ? ' · Offline AR' : ''}`,
        lat: item.lat,
        lng: item.lng,
        sortKey: corr.score,
        offline: true
      });
    }
    hits.sort((a, b) => a.sortKey - b.sortKey);
    return hits.slice(0, 6);
  }

  // ---------------- LIVE RAINVIEWER PRECIPITATION RADAR (#9) ----------------
  function getRainRadarTileUrl(frame) {
    if (!frame || !frame.path) return '';
    return `${state.rainRadarHost}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
  }

  function formatRadarFrameTime(unixSec) {
    if (!unixSec) return '--:--';
    try {
      return new Date(unixSec * 1000).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (_) {
      return '--:--';
    }
  }

  function renderRainRadarBar() {
    const bar = $('rainRadarBar');
    if (!bar) return;
    const footerOpen = Boolean($('routeFooter') && !$('routeFooter').classList.contains('hidden'));
    const show = Boolean(state.rainRadarEnabled && state.rainRadarFrames.length && !state.beelineMode);
    bar.classList.toggle('hidden', !show);
    bar.classList.toggle('shifted-up', footerOpen);
    $('btnRainRadar')?.classList.toggle('active', state.rainRadarEnabled);
    if (!show) return;

    const frame = state.rainRadarFrames[state.rainRadarIdx] || state.rainRadarFrames[state.rainRadarFrames.length - 1];
    const isLatest = state.rainRadarIdx >= state.rainRadarFrames.length - 1;
    const timeEl = $('rainRadarTime');
    if (timeEl) {
      timeEl.textContent = frame
        ? `LLUVIA ${formatRadarFrameTime(frame.time)}${isLatest ? ' · VIVO' : ''}`
        : 'LLUVIA --:--';
    }
    const playBtn = $('btnRainRadarPlay');
    if (playBtn) {
      playBtn.classList.toggle('playing', state.rainRadarPlaying);
      playBtn.innerHTML = state.rainRadarPlaying
        ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>'
        : '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    }
    const dotsEl = $('rainRadarDots');
    if (dotsEl) {
      dotsEl.innerHTML = state.rainRadarFrames
        .map((_, idx) => `<span class="rrb-dot${idx === state.rainRadarIdx ? ' active' : ''}"></span>`)
        .join('');
    }
  }

  function stopRainRadarPlayback() {
    if (state.rainRadarTimer) {
      clearInterval(state.rainRadarTimer);
      state.rainRadarTimer = null;
    }
    if (state.rainRadarPlaying) {
      state.rainRadarPlaying = false;
      renderRainRadarBar();
    }
  }

  function toggleRainRadarPlay() {
    if (!state.rainRadarEnabled || state.rainRadarFrames.length < 2) return;
    if (state.rainRadarPlaying) {
      stopRainRadarPlayback();
      return;
    }
    state.rainRadarPlaying = true;
    renderRainRadarBar();
    state.rainRadarTimer = setInterval(() => {
      if (document.hidden || !state.rainRadarEnabled || state.rainRadarFrames.length < 2) {
        stopRainRadarPlayback();
        return;
      }
      state.rainRadarIdx = (state.rainRadarIdx + 1) % state.rainRadarFrames.length;
      syncRainRadarLayer();
    }, 900);
  }

  function syncRainRadarLayer() {
    renderRainRadarBar();
    const map = state.map;
    if (!map || !map.isStyleLoaded()) return;

    const frame = state.rainRadarEnabled && state.rainRadarFrames.length
      ? (state.rainRadarFrames[state.rainRadarIdx] || state.rainRadarFrames[state.rainRadarFrames.length - 1])
      : null;

    if (!frame) {
      if (map.getLayer('rain-radar-layer')) {
        map.setLayoutProperty('rain-radar-layer', 'visibility', 'none');
      }
      return;
    }

    const tileUrl = getRainRadarTileUrl(frame);
    const opacity = state.theme === 'day' ? 0.58 : state.theme === 'rednight' ? 0.36 : 0.62;

    try {
      const existingSrc = map.getSource('rain-radar-source');
      if (existingSrc && typeof existingSrc.setTiles === 'function') {
        existingSrc.setTiles([tileUrl]);
        if (map.getLayer('rain-radar-layer')) {
          map.setLayoutProperty('rain-radar-layer', 'visibility', 'visible');
          map.setPaintProperty('rain-radar-layer', 'raster-opacity', opacity);
        }
        return;
      }
      if (map.getLayer('rain-radar-layer')) map.removeLayer('rain-radar-layer');
      if (existingSrc) map.removeSource('rain-radar-source');

      // Insert strictly below first symbol/label layer (or danger zones/routes) so streets & routes stay crisp
      let beforeId = undefined;
      const layers = map.getStyle()?.layers || [];
      for (const lyr of layers) {
        if (lyr.type === 'symbol' || lyr.id === 'danger-zones-fill' || lyr.id === 'route-outer-casing') {
          beforeId = lyr.id;
          break;
        }
      }

      map.addSource('rain-radar-source', {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        maxzoom: 7,
        attribution: 'RainViewer'
      });
      map.addLayer(
        {
          id: 'rain-radar-layer',
          type: 'raster',
          source: 'rain-radar-source',
          layout: { visibility: 'visible' },
          paint: {
            'raster-opacity': opacity,
            'raster-fade-duration': 0,
            'raster-resampling': 'linear'
          }
        },
        beforeId
      );
    } catch (_) {}
  }

  async function fetchRainViewerMeta(force = false) {
    if (state.isOffline) return false;
    const now = Date.now();
    if (!force && state.rainRadarFrames.length && now - state.rainRadarLastFetch < 600000) {
      syncRainRadarLayer();
      return true;
    }
    try {
      const ctrl = new AbortController();
      const tmr = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', { signal: ctrl.signal });
      clearTimeout(tmr);
      if (!res.ok) return false;
      const data = await res.json();
      const past = Array.isArray(data?.radar?.past) ? data.radar.past : [];
      if (!past.length) return false;
      state.rainRadarHost = String(data.host || 'https://tilecache.rainviewer.com').replace(/\/+$/, '');
      state.rainRadarFrames = past.slice(-6).filter((f) => f && f.path && f.time);
      state.rainRadarIdx = Math.max(0, state.rainRadarFrames.length - 1);
      state.rainRadarLastFetch = now;
      syncRainRadarLayer();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function setRainRadarEnabled(enabled, notify = true) {
    state.rainRadarEnabled = Boolean(enabled);
    localStorage.setItem(STORAGE_KEYS.RAIN_RADAR, String(state.rainRadarEnabled));
    $('btnRainRadar')?.classList.toggle('active', state.rainRadarEnabled);
    if (!state.rainRadarEnabled) {
      stopRainRadarPlayback();
      syncRainRadarLayer();
      if (notify) showFeedback('Radar de lluvia oculto', 'Mapa despejado', 'default', 'wxRain');
      return;
    }
    const ok = await fetchRainViewerMeta(true);
    if (!ok) {
      if (notify) showFeedback('Radar sin conexión', 'No se pudo cargar RainViewer', 'warn', 'wxRain');
      renderRainRadarBar();
      return;
    }
    if (notify) {
      showFeedback('Radar de lluvia activo', 'Última hora en vivo (RainViewer)', 'ok', 'wxRain');
    }
  }

  // ---------------- OSM ROAD HAZARDS ENGINE: RADARS + TOLLS + RAIL + BUMPS + UNPAVED (#4) ----------------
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
      const latS = lat.toFixed(5);
      const lngS = lng.toFixed(5);
      const ql = `[out:json][timeout:11];(node["highway"="speed_camera"](around:12000,${latS},${lngS});node["barrier"="toll_booth"](around:12000,${latS},${lngS});node["railway"="level_crossing"](around:8000,${latS},${lngS});node["traffic_calming"~"bump|hump|table|dip"](around:3500,${latS},${lngS});way["highway"]["surface"~"unpaved|gravel|dirt|sand"](around:3500,${latS},${lngS});node["amenity"="school"](around:2500,${latS},${lngS}););out center 240;`;
      const data = await queryOverpass(ql, 10500);
      if (data && Array.isArray(data.elements)) {
        state.liveRadars = data.elements
          .map((el) => {
            const elLat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
            const elLng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
            if (typeof elLat !== 'number' || typeof elLng !== 'number') return null;
            const tags = el.tags || {};
            const type =
              tags.barrier === 'toll_booth'
                ? 'toll'
                : tags.railway === 'level_crossing'
                ? 'rail'
                : tags.traffic_calming
                ? 'bump'
                : tags.surface
                ? 'unpaved'
                : tags.amenity === 'school'
                ? 'school'
                : 'radar';
            return {
              id: `${type}_${el.id}`,
              type,
              lat: elLat,
              lng: elLng,
              maxspeed: type === 'radar' ? parseMaxSpeed(tags.maxspeed) : 0,
              name: tags.name || tags.operator || tags.ref || tags.surface || ''
            };
          })
          .filter(Boolean);
        state.lastRadarFetchCenter = { lat, lng };
        state.lastRadarFetchTime = Date.now();
        try {
          localStorage.setItem(STORAGE_KEYS.RADAR_CACHE, JSON.stringify({ lat, lng, ts: now, items: state.liveRadars }));
        } catch (_) {}
        rebuildMergedRadars();
        syncRadarsLayer();
        evaluateRadarProximity();
      }
    } finally {
      state.radarFetching = false;
    }
  }

  // #9 / #23 Automatic OSM Road MaxSpeed + Free-Ride Street/Shield Detection
  async function fetchRoadSpeedLimit(lat, lng) {
    if (state.isOffline) return;
    const now = Date.now();
    if (now - state.lastRoadLimitFetchTime < 25000) return;
    if (state.lastRoadLimitCenter && haversineKm(state.lastRoadLimitCenter.lat, state.lastRoadLimitCenter.lng, lat, lng) < 0.35) {
      return;
    }
    state.lastRoadLimitFetchTime = now;
    state.lastRoadLimitCenter = { lat, lng };

    try {
      const ql = `[out:json][timeout:6];way["highway"](around:45,${lat.toFixed(5)},${lng.toFixed(5)});out tags 6;`;
      const data = await queryOverpass(ql, 5500);
      if (data && Array.isArray(data.elements) && data.elements.length) {
        let bestLim = 0;
        let bestName = '';
        let bestRef = '';
        for (const el of data.elements) {
          const tags = el.tags || {};
          if (!bestName && (tags.name || tags['name:es'])) bestName = tags.name || tags['name:es'];
          if (!bestRef && tags.ref) bestRef = String(tags.ref).split(';')[0].trim();
          if (!bestLim && tags.maxspeed) {
            const lim = parseMaxSpeed(tags.maxspeed);
            if (lim >= 20 && lim <= 140) bestLim = lim;
          }
        }
        if (bestName) state.currentRoadName = bestName;
        if (bestRef) state.currentRoadRef = bestRef;
        if (bestLim > 0) {
          state.osmRoadMaxSpeed = bestLim;
          if (state.autoSpeedLimit && now >= state.manualLimitUntil) {
            if (bestLim !== state.speedLimit) {
              state.speedLimit = bestLim;
              localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(bestLim));
              renderTelemetry();
              $('btnQuickLimit')?.classList.add('auto-limit');
              showFeedback(`Máxima OSM: ${bestLim} km/h`, bestName || 'Límite de vía actualizado', 'default', 'check');
            } else {
              $('btnQuickLimit')?.classList.add('auto-limit');
            }
          }
        }
        renderCurrentRoadPill();
      }
    } catch (_) {}
  }

  function evaluateRadarProximity() {
    if (!state.radarsEnabled || !state.radars.length || state.lat === null || state.lng === null) {
      if (state.activeRadarAlert) {
        state.activeRadarAlert = null;
        updateDynamicIsland();
      }
      return;
    }

    // #4 Route-corridor filtering when riding an active route
    const ar = state.activeRoute;
    const hasRouteLine = Boolean(ar && Array.isArray(ar.pathLngLat) && ar.pathLngLat.length >= 2 && Array.isArray(ar.cumDistM) && ar.cumDistM.length === ar.pathLngLat.length);
    const bikeProj = hasRouteLine
      ? projectPointToPolyline(state.lat, state.lng, ar.pathLngLat, ar.cumDistM, typeof ar.progressIdx === 'number' ? ar.progressIdx : -1)
      : null;
    const useRouteFilter = Boolean(bikeProj && bikeProj.distM <= 90);

    let closest = null;
    let bestScore = Infinity;

    for (const r of state.radars) {
      if (Math.abs(r.lat - state.lat) > 0.015 || Math.abs(r.lng - state.lng) > 0.018) continue;
      const type = r.type || 'radar';
      const maxRangeM =
        type === 'toll'
          ? 800
          : type === 'rail'
          ? 260
          : type === 'bump'
          ? 160
          : type === 'unpaved'
          ? 300
          : type === 'school'
          ? 220
          : 550;

      let effDistM = haversineKm(state.lat, state.lng, r.lat, r.lng) * 1000;
      if (effDistM > maxRangeM + 100) continue;

      if (useRouteFilter) {
        const rProj = projectPointToPolyline(r.lat, r.lng, ar.pathLngLat, ar.cumDistM, Math.max(0, bikeProj.segIdx - 3));
        const maxCrossM = type === 'toll' ? 55 : 35;
        if (rProj.distM > maxCrossM) continue;
        const deltaM = rProj.alongM - bikeProj.alongM;
        if (deltaM < -15 || deltaM > maxRangeM) continue;
        effDistM = Math.max(0, deltaM);
      } else {
        if (effDistM > maxRangeM) continue;
        if (state.speedKmh >= 12 && effDistM > 60) {
          const brg = bearingDeg(state.lat, state.lng, r.lat, r.lng);
          const diff = Math.abs(shortestAngleDelta(state.displayHeadingDeg, brg));
          const maxCone = type === 'toll' ? 45 : 28;
          if (diff > maxCone) continue;
          if (type === 'radar' && state.speedKmh >= 18 && effDistM > 90) {
            const lateralM = Math.abs(effDistM * Math.sin((diff * Math.PI) / 180));
            if (lateralM > 38) continue;
          }
        }
      }

      const priorityScore = effDistM + (type === 'radar' ? 0 : type === 'bump' ? 120 : type === 'school' ? 160 : 80);
      if (priorityScore < bestScore) {
        bestScore = priorityScore;
        closest = { ...r, type, distM: effDistM };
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
    const prevId = state.activeRadarAlert?.id;
    let level = 'warn';
    let text = '';
    let bannerText = '';
    let speech = '';

    if (closest.type === 'toll') {
      level = roundedDist <= 220 ? 'danger' : 'warn';
      text = `PEAJE ${roundedDist}m`;
      bannerText = text;
      speech = `Atención, cabina de peaje a ${roundedDist} metros`;
    } else if (closest.type === 'rail') {
      level = roundedDist <= 120 ? 'danger' : 'warn';
      text = `VÍAS TREN ${roundedDist}m`;
      bannerText = text;
      speech = `Precaución, paso a nivel con vías de tren a ${roundedDist} metros`;
    } else if (closest.type === 'bump') {
      level = roundedDist <= 70 ? 'danger' : 'warn';
      text = `LOMO BURRO ${roundedDist}m`;
      bannerText = text;
      speech = `Lomo de burro a ${roundedDist} metros`;
    } else if (closest.type === 'unpaved') {
      level = roundedDist <= 120 ? 'danger' : 'warn';
      text = `RIPIO / TIERRA ${roundedDist}m`;
      bannerText = text;
      speech = `Precaución, fin de asfalto o ripio a ${roundedDist} metros`;
    } else if (closest.type === 'school') {
      level = 'warn';
      text = `ZONA ESCOLAR ${roundedDist}m`;
      bannerText = text;
      speech = `Precaución, zona escolar a ${roundedDist} metros`;
    } else {
      // #5 Speed-aware radar excess alert (silent voice when safely within known camera limit)
      const limit = closest.maxspeed || 0;
      const refLimit = limit || state.speedLimit;
      const excess = Math.round(state.speedKmh - refLimit);
      const isOver = excess >= 3;
      if (isOver) {
        level = 'danger';
        text = limit ? `RADAR ${limit} · -${excess} km/h` : `RADAR ${roundedDist}m · -${excess}`;
        bannerText = `RADAR ${roundedDist}m · BAJÁ ${excess} km/h`;
        speech = limit
          ? `Atención, radar de máxima ${limit} a ${roundedDist} metros. Bajá ${excess} kilómetros por hora.`
          : `Atención, radar de velocidad a ${roundedDist} metros. Bajá la velocidad.`;
      } else {
        level = 'warn';
        text = limit ? `RADAR ${roundedDist}m · ${limit}` : `RADAR ${roundedDist}m`;
        bannerText = limit ? `RADAR ${roundedDist}m · EN REGLA` : `RADAR ${roundedDist}m`;
        speech = limit ? '' : `Atención, radar de velocidad a ${roundedDist} metros`;
      }
    }

    state.activeRadarAlert = {
      id: closest.id,
      type: closest.type,
      distM: roundedDist,
      maxspeed: closest.maxspeed,
      level,
      text,
      bannerText
    };
    updateDynamicIsland();

    if (prevId !== closest.id && state.speedKmh >= 12) {
      triggerHaptic(level === 'danger' ? 'danger' : 'warn');
    }

    if (speech) {
      const now = Date.now();
      const lastSpoken = state.radarSpokenAt[closest.id] || 0;
      const speakRange =
        closest.type === 'toll' ? 650 : closest.type === 'rail' ? 240 : closest.type === 'bump' ? 130 : closest.type === 'unpaved' ? 260 : 450;
      if (roundedDist <= speakRange && state.speedKmh >= 15 && now - lastSpoken > 90000) {
        state.radarSpokenAt[closest.id] = now;
        speakSpanish(speech, 'freeride');
      }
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
        const countStr = state.radars.length ? `${state.radars.length} alertas en zona` : 'Buscando radares, peajes y vías…';
        showFeedback('Alertas viales activas', countStr, 'ok', 'radar');
      }
    } else {
      state.activeRadarAlert = null;
      updateDynamicIsland();
      if (notify) showFeedback('Alertas ocultas', 'Radares, peajes y vías desactivados', 'default', 'radar');
    }
  }

  async function initOsmMap() {
    if (state.map) return;
    try {
      await ensureMapLibreLoaded();
      registerPmtilesProtocol();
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
      antialias: false,
      fadeDuration: 0,
      renderWorldCopies: false,
      maxTileCacheSize: 24,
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
      if (state.map && state.map.isStyleLoaded() && (!state.map.getSource('route-source') || !state.map.getSource('radars-source') || !state.map.getSource('danger-zones-source') || !state.map.getSource('poly-draw-source'))) {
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
      setTimeout(() => { updateCurrentRoadName(); }, 600);
      showFeedback('OpenStreetMap listo', 'Sin API Keys · Alertas y zonas activas', 'ok', 'nav');
    });

    state.map.on('error', (ev) => {
      if (!state.mapsLoaded && !state.styleFallbackActive && !state.mapTypeSatellite && !state.pmtilesActive) {
        console.warn('OpenFreeMap style fallback to Carto:', ev?.error);
        state.styleFallbackActive = true;
        applyMapStyle(getMapStyle());
      }
    });

    state.map.on('dragstart', () => {
      state.mapInteracting = true;
      if (state.followMoto) {
        state.followMoto = false;
        $('btnRecenter')?.classList.remove('active');
      }
    });
    state.map.on('dragend', () => {
      state.mapInteracting = false;
    });
    state.map.on('zoomstart', () => {
      state.mapInteracting = true;
    });
    state.map.on('zoomend', () => {
      state.mapInteracting = false;
    });

    state.map.on('click', async (e) => {
      if (state.polyDrawActive) {
        addPolyDrawVertex(e.lngLat);
        return;
      }
      if (state.searchResults.length) hideSearchResults();

      // Expand radar cluster on tap (MapLibre v5 Promise API)
      if (state.radarsEnabled && state.map.getLayer('radars-cluster-circle')) {
        const clFeats = state.map.queryRenderedFeatures(e.point, { layers: ['radars-cluster-circle'] });
        if (clFeats && clFeats.length) {
          const feat = clFeats[0];
          const clusterId = feat.properties?.cluster_id;
          const src = state.map.getSource('radars-source');
          if (src && clusterId !== undefined && typeof src.getClusterExpansionZoom === 'function') {
            try {
              const expZoom = await src.getClusterExpansionZoom(clusterId);
              state.map.easeTo({
                center: feat.geometry.coordinates,
                zoom: Math.min(14.5, (Number(expZoom) || 12) + 0.5),
                duration: state.reducedMotion ? 0 : 400
              });
            } catch (_) {}
            return;
          }
        }
      }

      // Expand offline POI cluster or route/add-waypoint on tap (v40)
      if (state.mapPoisLayerEnabled) {
        if (state.map.getLayer('pois-cluster-circle')) {
          const pClFeats = state.map.queryRenderedFeatures(e.point, { layers: ['pois-cluster-circle'] });
          if (pClFeats && pClFeats.length) {
            const feat = pClFeats[0];
            const clusterId = feat.properties?.cluster_id;
            const src = state.map.getSource('pois-map-source');
            if (src && clusterId !== undefined && typeof src.getClusterExpansionZoom === 'function') {
              try {
                const expZoom = await src.getClusterExpansionZoom(clusterId);
                state.map.easeTo({
                  center: feat.geometry.coordinates,
                  zoom: Math.min(14.5, (Number(expZoom) || 12) + 0.5),
                  duration: state.reducedMotion ? 0 : 400
                });
              } catch (_) {}
              return;
            }
          }
        }
        if (state.map.getLayer('pois-unclustered-circle')) {
          const pFeats = state.map.queryRenderedFeatures(e.point, { layers: ['pois-unclustered-circle'] });
          if (pFeats && pFeats.length) {
            const f = pFeats[0];
            const coords = f.geometry?.coordinates;
            if (Array.isArray(coords) && coords.length >= 2) {
              const pl = { lng: Number(coords[0]), lat: Number(coords[1]), name: String(f.properties?.name || 'Punto') };
              if (state.activeRoute) addWaypointToRoute(pl);
              else computeMotoRoute({ lat: pl.lat, lng: pl.lng }, pl.name);
              return;
            }
          }
        }
      }

      // Tap user-marked or AMBA/KML danger zone polygon or incident point
      if (state.dangerZonesEnabled) {
        const dzLayers = ['danger-incidents-circle', 'danger-zones-fill'].filter((id) => state.map.getLayer(id));
        if (dzLayers.length) {
          const dzFeats = state.map.queryRenderedFeatures(e.point, { layers: dzLayers });
          const userDz = dzFeats?.find((f) => f.properties?.sourceKind === 'user' && f.properties?.id);
          if (userDz) {
            const found = state.dangerZones.find((z) => z.id === userDz.properties.id);
            if (found) {
              openDangerZoneModal(found.lat, found.lng, found.name, found);
              return;
            }
          }
          const presetDz = dzFeats?.find((f) => f.properties?.sourceKind === 'preset' || f.properties?.sourceKind === 'kml');
          if (presetDz) {
            const props = presetDz.properties || {};
            const packShort = props.sourceKind === 'kml' ? (state.presetPackMeta?.name || 'Mapa KML') : 'Mapa AMBA';
            const catTitle = getDangerCategoryLabel(props.category);
            const sub = props.customName ? props.customName : packShort;
            const tone = props.category === 'medium' ? 'warn' : 'danger';
            showFeedback(catTitle, sub, tone, 'warn');
            return;
          }
        }
      }

      // Tap alternative route polyline to switch route (#2)
      if (state.candidateRoutes.length > 1 && state.map.getLayer('route-alt-line')) {
        const altFeats = state.map.queryRenderedFeatures(e.point, { layers: ['route-alt-line'] });
        if (altFeats && altFeats.length) {
          const idx = Number(altFeats[0].properties?.routeIdx);
          if (!Number.isNaN(idx) && idx !== state.selectedRouteIdx) {
            selectCandidateRoute(idx);
            return;
          }
        }
      }

      if (state.radarsEnabled && state.map.getLayer('radars-circle')) {
        const feats = state.map.queryRenderedFeatures(e.point, { layers: ['radars-circle', 'radars-halo'] });
        if (feats && feats.length) {
          const props = feats[0].properties || {};
          const coords = feats[0].geometry?.coordinates;
          const origin = getActiveCenter();
          const distM = coords ? Math.round(haversineKm(origin.lat, origin.lng, coords[1], coords[0]) * 1000) : null;
          const distLabel = distM !== null ? (distM >= 1000 ? `a ${(distM / 1000).toFixed(1)} km` : `a ${distM} m`) : '';
          let title = 'Radar de velocidad (OSM)';
          let fallbackSub = 'Cámara de control';
          if (props.type === 'toll') {
            title = 'Cabina de Peaje (OSM)';
            fallbackSub = 'Prepará pago o TelePASE';
          } else if (props.type === 'rail') {
            title = 'Paso a nivel / Vías (OSM)';
            fallbackSub = 'Cruzar perpendicular';
          } else if (props.maxspeed) {
            title = `Radar · Máx ${props.maxspeed} km/h`;
          }
          showFeedback(title, [props.name, distLabel].filter(Boolean).join(' · ') || fallbackSub, 'warn', 'radar');
        }
      }
    });
  }

  // #1 Look-Ahead Camera Padding (pushes moto into lower third so nav banner never covers upcoming road)
  function getNavCameraPadding() {
    if (state.activeRoute?.navStarted && !state.routeOverviewActive && isMapHeadingUp()) {
      return { top: 150, bottom: 20, left: 0, right: 0 };
    }
    return { top: 0, bottom: 0, left: 0, right: 0 };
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
      const dur = state.reducedMotion ? 0 : 340;
      const anchor = state.lat !== null ? { lat: state.lat, lng: state.lng } : state.fallbackCenter;
      const targetCenter = anchor ? [anchor.lng, anchor.lat] : undefined;
      const pad = getNavCameraPadding();
      state.lastAppliedPaddingTop = pad.top;
      if (mode === 'nav3d') {
        state.followMoto = true;
        state.routeOverviewActive = false;
        $('btnRecenter')?.classList.add('active');
        state.map.easeTo({
          center: targetCenter,
          zoom: Math.max(state.map.getZoom(), 16.4),
          pitch: 56,
          bearing: state.displayHeadingDeg,
          padding: pad,
          duration: dur
        });
        state.lastMapHeadingApplied = state.displayHeadingDeg;
      } else if (mode === 'heading2d') {
        state.followMoto = true;
        state.routeOverviewActive = false;
        $('btnRecenter')?.classList.add('active');
        state.map.easeTo({
          center: targetCenter,
          pitch: 0,
          bearing: state.displayHeadingDeg,
          padding: pad,
          duration: dur
        });
        state.lastMapHeadingApplied = state.displayHeadingDeg;
      } else {
        state.map.easeTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: dur });
        state.lastAppliedPaddingTop = 0;
        state.lastMapHeadingApplied = 0;
      }
    }

    sync3dBuildingsVisibility();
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
    if (state.beelineMode) updateBeelineView();
    if (!state.mapsLoaded || !state.map || state.lat === null) return;
    // First GPS fix snaps display coordinates immediately; subsequent fixes glide at 60fps in startSmoothTelemetryLoop
    if (state.displayLat === null || state.displayLng === null) {
      state.displayLat = state.lat;
      state.displayLng = state.lng;
      const lngLat = [state.lng, state.lat];
      if (state.motoMarker) state.motoMarker.setLngLat(lngLat);
      if (state.followMoto && !state.mapInteracting) {
        const pad = getNavCameraPadding();
        state.lastAppliedPaddingTop = pad.top;
        state.map.jumpTo({
          center: lngLat,
          padding: pad,
          bearing: isMapHeadingUp() ? state.displayHeadingDeg : undefined
        });
      }
    }
    updateMotoArrowRotation();

    // #5 Speed-based dynamic Auto-Zoom (paused 5s after manual +/- tap)
    if (state.followMoto && !state.mapInteracting && !state.routeOverviewActive && state.autoZoom && Date.now() - state.lastManualZoomTime > 5000) {
      const bucket = state.speedKmh > 85 ? 'fast' : state.speedKmh >= 45 ? 'mid' : 'slow';
      if (bucket !== state.lastAutoZoomBucket) {
        state.lastAutoZoomBucket = bucket;
        const targetZoom = bucket === 'fast' ? 14.6 : bucket === 'mid' ? 16.0 : 17.2;
        if (state.reducedMotion) state.map.setZoom(targetZoom);
        else state.map.zoomTo(targetZoom, { duration: 600 });
      }
    }
  }

  // #3 Detailed Maneuver Icons with Roundabout Exit Badge
  function maneuverSvg(maneuver, exitNum = 0) {
    const m = String(maneuver || '').toUpperCase();
    if (m.includes('ARRIVE')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V4h11l-2 4 2 4H4"/></svg>';
    }
    if (m.includes('UTURN')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
    }
    if (m.includes('ROUNDABOUT') || m.includes('ROTARY')) {
      const ex = Number(exitNum) > 0 ? `<text x="12" y="15.8" text-anchor="middle" font-size="9.5" font-weight="800" fill="currentColor" stroke="none" font-family="Inter, sans-serif">${Number(exitNum)}</text>` : '';
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6.5"/><path d="M12 5.5V2m0 0L9.5 4.5M12 2l2.5 2.5"/><path d="M12 22v-3.5"/>${ex}</svg>`;
    }
    if (m.includes('SHARP LEFT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 20V7L6 18"/><path d="M12 18H6v-6"/></svg>';
    }
    if (m.includes('SHARP RIGHT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20V7l11 11"/><path d="M12 18h6v-6"/></svg>';
    }
    if (m.includes('SLIGHT LEFT') || m.includes('FORK LEFT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 20v-6L7 6"/><path d="M13 6H7v6"/></svg>';
    }
    if (m.includes('SLIGHT RIGHT') || m.includes('FORK RIGHT') || m.includes('OFF RAMP')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20v-6l8-8"/><path d="M11 6h6v6"/></svg>';
    }
    if (m.includes('MERGE')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4m-4 4l4-4 4 4"/><path d="M6 19l6-6"/></svg>';
    }
    if (m.includes('LEFT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>';
    }
    if (m.includes('RIGHT')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  }

  // #3 Compact Lane Guidance Arrows Renderer
  function laneArrowChar(indications) {
    const list = Array.isArray(indications) ? indications : [];
    const s = list.join(' ').toLowerCase();
    if (s.includes('uturn')) return '↶';
    if (s.includes('sharp left')) return '↙';
    if (s.includes('sharp right')) return '↘';
    if (s.includes('slight left')) return '↖';
    if (s.includes('slight right')) return '↗';
    if (s.includes('left')) return '↰';
    if (s.includes('right')) return '↱';
    return '↑';
  }

  function renderLanesHtml(lanes) {
    if (!Array.isArray(lanes) || lanes.length < 2) return '';
    return lanes
      .slice(0, 7)
      .map((l) => `<span class="lane-pill ${l.valid ? 'valid' : ''}">${laneArrowChar(l.indications)}</span>`)
      .join('');
  }

  function syncRoadRefChip(elId, refText) {
    const el = $(elId);
    if (!el) return;
    const clean = String(refText || '').split(';')[0].trim();
    if (clean) {
      el.textContent = clean;
      el.classList.remove('hidden');
    } else {
      el.textContent = '';
      el.classList.add('hidden');
    }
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
    if (mod === 'sharp left') return `Girá cerrado a la izquierda${road}`;
    if (mod === 'sharp right') return `Girá cerrado a la derecha${road}`;
    if (mod.includes('left')) return `Girá a la izquierda${road}`;
    if (mod.includes('right')) return `Girá a la derecha${road}`;
    if (type === 'depart') return `Iniciá el recorrido${road}`;
    return `Seguí recto${road}`;
  }

  function maneuverMiniArrow(maneuver) {
    const m = String(maneuver || '').toUpperCase();
    if (m.includes('UTURN')) return '↶';
    if (m.includes('ROUNDABOUT') || m.includes('ROTARY')) return '↻';
    if (m.includes('SLIGHT LEFT')) return '↖';
    if (m.includes('SLIGHT RIGHT')) return '↗';
    if (m.includes('LEFT')) return '↰';
    if (m.includes('RIGHT')) return '↱';
    return '↑';
  }

  // #4 Tap to Repeat Current Instruction via BT Intercom
  function repeatCurrentInstruction() {
    const ar = state.activeRoute;
    if (!ar || !ar.steps?.length) return;
    const step = ar.steps[ar.stepIndex];
    if (!step) return;
    const origin = getActiveCenter();
    const dM = typeof ar.lastActiveDistM === 'number'
      ? ar.lastActiveDistM
      : haversineKm(origin.lat, origin.lng, step.endLat, step.endLng) * 1000;
    const distPhrase = dM >= 1000
      ? `En ${(dM / 1000).toFixed(1)} kilómetros, `
      : dM >= 25
      ? `En ${Math.round(dM / 10) * 10} metros, `
      : '';
    speakSpanish(`${distPhrase}${step.instruction}`, 'test');
    triggerHaptic('tap');
    showFeedback('Repitiendo indicación', step.instruction, 'ok', 'voice');
  }

  // #4 Chained Next Maneuver strip beneath Turn-by-Turn
  function updateChainedNextStep(ar) {
    const strip = $('navNextStepStrip');
    if (!strip || !ar || !ar.steps) {
      strip?.classList.add('hidden');
      return;
    }
    const next = ar.steps[ar.stepIndex + 1];
    if (!next || ar.stepIndex >= ar.steps.length - 1) {
      strip.classList.add('hidden');
      return;
    }
    const d = next.distanceMeters || 0;
    const distTag = d >= 1000 ? `${(d / 1000).toFixed(1)} km` : d >= 20 ? `${Math.round(d / 10) * 10} m` : '';
    $('navNextArrow').textContent = maneuverMiniArrow(next.maneuver);
    $('navNextText').textContent = distTag ? `${next.instruction} (${distTag})` : next.instruction;
    strip.classList.toggle('next-step-far', d > 350);
    strip.classList.remove('hidden');
  }

  // AUTHENTIC BEELINE MOTO II 2-COLUMN DAY/NIGHT/RED-NIGHT INSTRUMENT (B1-B8)
  function syncBeelineVoiceBtn() {
    const btn = $('btnBeelineVoice');
    if (!btn) return;
    btn.classList.toggle('active', state.voiceEnabled);
    btn.innerHTML = state.voiceEnabled ? ICONS.voice : ICONS.voiceOff;
  }

  function syncVoiceButtons() {
    const navBtn = $('btnVoiceToggle');
    if (navBtn) {
      navBtn.classList.toggle('active', state.voiceEnabled);
      navBtn.innerHTML = state.voiceEnabled ? ICONS.voice : ICONS.voiceOff;
    }
    syncBeelineVoiceBtn();
  }

  function syncFreeRideVoiceSettingsUI() {
    const master = $('freeRideVoiceToggle');
    const dzRow = $('dangerVoiceFreeRideRow');
    const dzToggle = $('dangerVoiceFreeRideToggle');
    const allowed = Boolean(master ? master.checked : state.freeRideVoice);
    if (dzToggle) {
      dzToggle.disabled = !allowed;
      if (!allowed) dzToggle.checked = false;
    }
    if (dzRow) {
      dzRow.classList.toggle('toggle-disabled', !allowed);
    }
  }

  function setBeelineSubmode(mode, notify = true) {
    const hasRoute = Boolean(state.activeRoute?.destLatLng);
    state.beelineSubmode = (!hasRoute || mode === 'compass') ? 'compass' : 'route';
    localStorage.setItem(STORAGE_KEYS.BEELINE_SUBMODE, state.beelineSubmode);
    const btn = $('btnBeelineSubmode');
    if (btn) {
      btn.textContent = state.beelineSubmode === 'compass' ? 'Brújula' : 'Ruta';
      btn.classList.toggle('active', state.beelineSubmode === 'compass');
      btn.disabled = !hasRoute;
    }
    if (state.beelineMode) updateBeelineView();
    if (notify) {
      triggerHaptic('tap');
      showFeedback(
        state.beelineSubmode === 'compass' ? 'Beeline II · Brújula' : 'Beeline II · Ruta',
        state.beelineSubmode === 'compass' ? 'Flecha libre directa al destino' : 'Cruces esquemáticos y progreso',
        'ok',
        'nav'
      );
    }
  }

  // B8: Works BOTH with active route AND without destination (compass + anti-heat mode)
  function setBeelineMode(active, notify = true) {
    state.beelineMode = Boolean(active);
    const applyDom = () => {
      document.body.classList.toggle('beeline-active', state.beelineMode);
      $('beelineOverlay')?.classList.toggle('hidden', !state.beelineMode);
      $('btnBeelineToggle')?.classList.toggle('active', state.beelineMode);
      $('btnBeelineTool')?.classList.toggle('active', state.beelineMode);
      $('btnBeelineStop')?.classList.toggle('hidden', !state.activeRoute);
      syncBeelineVoiceBtn();
      setBeelineSubmode(state.activeRoute ? state.beelineSubmode : 'compass', false);
    };
    if (notify) runWithViewTransition(applyDom);
    else applyDom();
    syncModalInertState();
    if (state.beelineMode) {
      stopRainRadarPlayback();
      updateBeelineView();
      if (notify) {
        showFeedback(
          'Beeline Moto II activo',
          state.activeRoute ? '2 columnas · Alto contraste' : 'Brújula libre · Menos calor y batería',
          'ok',
          'nav'
        );
      }
    } else if (notify) {
      showFeedback('Vista Mapa activa', 'Volviendo a OpenStreetMap', 'default', 'nav');
    }
    renderRainRadarBar();
    updateDynamicIsland();
  }

  function renderBeeline2Canvas(ar, origin, step, activeDistM, relDestDeg) {
    const canvas = $('beeline2Canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    ctx.clearRect(0, 0, W, H);

    // B1: Theme-aware high-contrast palette (v28 Direct Sunlight Day boost)
    const isDay = state.theme === 'day';
    const isRed = state.theme === 'rednight';
    const ribbonMain = isDay ? '#0033FF' : isRed ? '#FF453A' : '#FFFFFF';
    const ribbonShoulder = isDay ? 'rgba(0, 0, 0, 0.24)' : isRed ? 'rgba(255, 69, 58, 0.22)' : 'rgba(255, 255, 255, 0.2)';
    const stubColor = isDay ? 'rgba(0, 0, 0, 0.38)' : isRed ? 'rgba(255, 110, 100, 0.34)' : 'rgba(255, 255, 255, 0.28)';
    const riderFill = isDay ? '#000000' : isRed ? '#FF6961' : '#00E5FF';
    const riderStroke = isDay ? '#FFFFFF' : '#000000';
    const compassFill = isDay ? '#000000' : isRed ? '#FFD1CC' : '#FFFFFF';
    const compassStroke = isDay ? '#C2410C' : '#FF5A1F';

    // Sub-mode 1: Compass Arrow (with or without destination, B8)
    if (!ar || state.beelineSubmode === 'compass' || !ar.pathLngLat || ar.pathLngLat.length < 2) {
      const arrowDeg = ar ? relDestDeg : normalizeDeg(-state.displayHeadingDeg);
      ctx.save();
      ctx.translate(cx, cy - 12);
      ctx.rotate((arrowDeg * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.lineTo(30, 34);
      ctx.lineTo(0, 16);
      ctx.lineTo(-30, 34);
      ctx.closePath();
      ctx.fillStyle = compassFill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = compassStroke;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Sub-mode 2: Dynamic-Zoom Beeline II Schematic Junction / Route Geometry (B4)
    const coords = ar.pathLngLat;
    const startIdx = Math.max(0, typeof ar.progressIdx === 'number' ? ar.progressIdx : findNearestPathVertex(origin.lat, origin.lng, coords).idx);
    const headRad = (state.displayHeadingDeg * Math.PI) / 180;
    const cosH = Math.cos(headRad);
    const sinH = Math.sin(headRad);
    const cosLat = Math.cos((origin.lat * Math.PI) / 180);

    // B4: Adaptive lookahead based on distance to next turn and current speed
    const lookAheadM = Math.max(85, Math.min(480, Math.max(activeDistM * 1.35, state.speedKmh * 3.8, 110)));
    const scalePxPerM = 76 / lookAheadM;
    const riderX = cx;
    const riderY = cy + 16;

    const toScreen = (lat, lng) => {
      const northM = (lat - origin.lat) * 111320;
      const eastM = (lng - origin.lng) * 111320 * cosLat;
      const fwdM = northM * cosH + eastM * sinH;
      const rightM = eastM * cosH - northM * sinH;
      return [riderX + rightM * scalePxPerM, riderY - fwdM * scalePxPerM];
    };

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.clip();

    // Collect trailing & upcoming route vertices
    const pts = [];
    const backIdx = Math.max(0, startIdx - 3);
    for (let i = backIdx; i < coords.length; i++) {
      const pt = toScreen(coords[i][1], coords[i][0]);
      pts.push(pt);
      if (i > startIdx + 2 && Math.hypot(pt[0] - riderX, pt[1] - riderY) > 120) break;
    }

    // B4: Real incoming-angle junction stub or proportional roundabout ring
    if (step) {
      const mPt = toScreen(step.endLat, step.endLng);
      const m = String(step.maneuver || '').toUpperCase();
      ctx.save();
      ctx.strokeStyle = stubColor;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      if (m.includes('ROUNDABOUT') || m.includes('ROTARY')) {
        ctx.beginPath();
        ctx.arc(mPt[0], mPt[1], Math.max(15, Math.min(24, 18 * (180 / lookAheadM))), 0, Math.PI * 2);
        ctx.stroke();
      } else if (m.includes('LEFT') || m.includes('RIGHT') || m.includes('FORK')) {
        const vIdx = typeof step.vertexIdx === 'number' ? step.vertexIdx : startIdx + 1;
        const pPrev = coords[Math.max(0, vIdx - 2)];
        const pAt = coords[Math.min(coords.length - 1, vIdx)];
        if (pPrev && pAt && (pPrev[0] !== pAt[0] || pPrev[1] !== pAt[1])) {
          const inBrg = bearingDeg(pPrev[1], pPrev[0], pAt[1], pAt[0]);
          const relRad = ((inBrg - state.displayHeadingDeg - 90) * Math.PI) / 180;
          ctx.beginPath();
          ctx.moveTo(mPt[0], mPt[1]);
          ctx.lineTo(mPt[0] + Math.cos(relRad) * 44, mPt[1] + Math.sin(relRad) * 44);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Active route ribbon
    if (pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = ribbonShoulder;
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = ribbonMain;
      ctx.lineWidth = isDay ? 9.5 : 8.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Orange maneuver waypoint dot
    if (step) {
      const mPt = toScreen(step.endLat, step.endLng);
      if (Math.hypot(mPt[0] - cx, mPt[1] - cy) <= 84) {
        ctx.beginPath();
        ctx.arc(mPt[0], mPt[1], 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#EA580C';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }
    }

    // Crisp rider chevron
    ctx.beginPath();
    ctx.moveTo(riderX, riderY - 13);
    ctx.lineTo(riderX + 11, riderY + 9);
    ctx.lineTo(riderX, riderY + 3);
    ctx.lineTo(riderX - 11, riderY + 9);
    ctx.closePath();
    ctx.fillStyle = riderFill;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = riderStroke;
    ctx.stroke();

    ctx.restore();
  }

  function updateBeelineView() {
    if (!state.beelineMode) return;
    const ar = state.activeRoute;
    const alertBar = $('bl2AlertBar');
    const dial = $('bl2Dial');
    const turnCard = $('bl2TurnCard');
    const factor = state.unit === 'mph' ? 0.621371 : 1;
    const unitDist = state.unit === 'mph' ? 'mi' : 'km';

    $('btnBeelineStop')?.classList.toggle('hidden', !ar);
    syncBeelineVoiceBtn();

    // B5: Active Hazard / Off-Route / Rest Strip inside Beeline II
    const activeAlert = state.activeDangerZoneAlert || state.activeRadarAlert || state.sharpCurveAlert || state.offRouteReturnHint ||
      (state.restReminded && state.restReminderEnabled ? { text: 'PAUSA · 1h30 RODANDO', level: 'warn' } : null);
    if (alertBar) {
      if (activeAlert) {
        alertBar.textContent = activeAlert.bannerText || activeAlert.text;
        alertBar.classList.toggle('alert-danger', activeAlert.level === 'danger');
        alertBar.classList.remove('hidden');
      } else {
        alertBar.classList.add('hidden');
      }
    }

    // B8: Destination-free Compass / Anti-Heat Mode
    if (!ar || !ar.destLatLng) {
      dial?.classList.remove('turn-soon', 'turn-imminent');
      turnCard?.classList.remove('turn-soon');
      $('bl2OrbitGroup')?.setAttribute('transform', `rotate(${normalizeDeg(-state.displayHeadingDeg).toFixed(1)} 110 110)`);
      const progArc = $('bl2ProgressArc');
      if (progArc) progArc.style.strokeDashoffset = '603.2';
      renderBeeline2Canvas(null, null, null, 0, 0);
      if ($('beelineDist')) $('beelineDist').textContent = `${Math.round(state.displayHeadingDeg)}°`;
      if ($('bl2TurnTag')) $('bl2TurnTag').textContent = 'BRÚJULA · LIBRE';
      if ($('bl2ManeuverIcon')) $('bl2ManeuverIcon').innerHTML = maneuverSvg('STRAIGHT');
      syncRoadRefChip('bl2RoadRef', '');
      if ($('beelineDest')) $('beelineDest').textContent = state.currentRoadName || `Rumbo ${degToCardinal(state.displayHeadingDeg)}`;
      if ($('bl2LanesRow')) $('bl2LanesRow').classList.add('hidden');
      if ($('bl2NextStrip')) $('bl2NextStrip').classList.add('hidden');
      const nowStr = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
      const wxTemp = state.weather ? `${Math.round(state.weather.temperature_2m)}°C · ` : '';
      if ($('bl2Eta')) $('bl2Eta').textContent = nowStr;
      if ($('bl2Rem')) $('bl2Rem').textContent = `${wxTemp}${degToCardinal(state.displayHeadingDeg)} · Eco`;
      return;
    }

    const origin = getActiveCenter();
    const step = ar.steps?.[ar.stepIndex] || null;
    const isRouteSub = state.beelineSubmode === 'route' && Boolean(step);
    const targetLat = isRouteSub ? step.endLat : ar.destLatLng.lat;
    const targetLng = isRouteSub ? step.endLng : ar.destLatLng.lng;

    const activeDistM = isRouteSub && typeof ar.lastActiveDistM === 'number'
      ? ar.lastActiveDistM
      : haversineKm(origin.lat, origin.lng, targetLat, targetLng) * 1000;
    const destDistKm = haversineKm(origin.lat, origin.lng, ar.destLatLng.lat, ar.destLatLng.lng);
    const brg = bearingDeg(origin.lat, origin.lng, targetLat, targetLng);
    const relDeg = normalizeDeg(brg - state.displayHeadingDeg);

    $('bl2OrbitGroup')?.setAttribute('transform', `rotate(${relDeg.toFixed(1)} 110 110)`);

    const progArc = $('bl2ProgressArc');
    if (progArc) {
      const stepTotal = Math.max(120, step?.distanceMeters || 400);
      const frac = Math.max(0.05, Math.min(1, 1 - activeDistM / stepTotal));
      progArc.style.strokeDashoffset = (603.2 * (1 - frac)).toFixed(1);
    }

    // B3: Peripheral Turn-Soon (<=150m) & Imminent (<=50m) styling
    const turnSoon = isRouteSub && activeDistM <= 150;
    const turnImminent = isRouteSub && activeDistM <= 50;
    dial?.classList.toggle('turn-soon', turnSoon);
    dial?.classList.toggle('turn-imminent', turnImminent);
    turnCard?.classList.toggle('turn-soon', turnSoon);

    renderBeeline2Canvas(ar, origin, step, activeDistM, relDeg);

    const distKmShow = isRouteSub ? activeDistM / 1000 : destDistKm;
    const distVal = distKmShow * factor;
    const distStr = distVal < 1
      ? `${Math.max(10, Math.round((distKmShow * 1000) / 10) * 10)} m`
      : `${distVal.toFixed(1)} ${unitDist}`;

    if ($('beelineDist')) $('beelineDist').textContent = distStr;
    if ($('bl2TurnTag')) {
      $('bl2TurnTag').textContent = !isRouteSub
        ? `BRÚJULA · ${degToCardinal(brg)}`
        : turnImminent
        ? '¡AHORA!'
        : turnSoon
        ? 'GIRO PRÓXIMO'
        : 'PRÓXIMO GIRO';
    }
    if ($('bl2ManeuverIcon')) {
      $('bl2ManeuverIcon').innerHTML = maneuverSvg(isRouteSub ? step.maneuver : 'STRAIGHT', step?.exit || 0);
    }
    syncRoadRefChip('bl2RoadRef', isRouteSub ? step?.ref : '');
    if ($('beelineDest')) {
      $('beelineDest').textContent = isRouteSub
        ? (step?.instruction || ar.destLabel)
        : `Directo a ${ar.destLabel}`;
    }

    const lanesEl = $('bl2LanesRow');
    if (lanesEl) {
      const lanesHtml = isRouteSub && activeDistM <= 650 ? renderLanesHtml(step?.lanes) : '';
      if (lanesHtml) {
        lanesEl.innerHTML = lanesHtml;
        lanesEl.classList.remove('hidden');
      } else {
        lanesEl.classList.add('hidden');
      }
    }

    const nextEl = $('bl2NextStrip');
    if (nextEl) {
      const nextStep = isRouteSub ? ar.steps?.[ar.stepIndex + 1] : null;
      if (nextStep) {
        const nd = nextStep.distanceMeters || 0;
        const nTag = nd >= 1000 ? `${(nd / 1000).toFixed(1)} km` : nd >= 20 ? `${Math.round(nd / 10) * 10} m` : '';
        nextEl.textContent = `Luego ${maneuverMiniArrow(nextStep.maneuver)} ${nextStep.instruction}${nTag ? ` (${nTag})` : ''}`;
        nextEl.classList.remove('hidden');
      } else {
        nextEl.classList.add('hidden');
      }
    }

    if ($('bl2Eta')) $('bl2Eta').textContent = ar.etaStr || '--:--';
    if ($('bl2Rem')) {
      const remT = $('routeRemTime')?.textContent || '-- min';
      const remD = $('routeRemDist')?.textContent || `${(destDistKm * factor).toFixed(1)} ${unitDist}`;
      $('bl2Rem').textContent = `${remT} · ${remD}`;
    }
  }

  // Distance from point to active polyline (for #1 Off-Route Auto-Reroute & #9 Sharp Curve Ahead)
  function findNearestPathVertex(lat, lng, coords) {
    if (!Array.isArray(coords) || !coords.length) return { idx: -1, distM: Infinity };
    let bestIdx = 0;
    let bestDistM = Infinity;
    const stride = coords.length > 400 ? 2 : 1;
    for (let i = 0; i < coords.length; i += stride) {
      const d = haversineKm(lat, lng, coords[i][1], coords[i][0]) * 1000;
      if (d < bestDistM) {
        bestDistM = d;
        bestIdx = i;
      }
    }
    // Refine locally if strided
    if (stride > 1) {
      const from = Math.max(0, bestIdx - 2);
      const to = Math.min(coords.length - 1, bestIdx + 2);
      for (let i = from; i <= to; i++) {
        const d = haversineKm(lat, lng, coords[i][1], coords[i][0]) * 1000;
        if (d < bestDistM) {
          bestDistM = d;
          bestIdx = i;
        }
      }
    }
    return { idx: bestIdx, distM: bestDistM };
  }

  // #9 Sharp Curve / Hairpin / Caracoles Ahead Detector (scans 50m–1200m ahead at >= 22 km/h)
  function evaluateSharpCurveAhead(ar, nearestIdx) {
    if (!ar || !ar.pathLngLat || ar.pathLngLat.length < 6 || state.speedKmh < 22 || nearestIdx < 0) {
      if (state.sharpCurveAlert) {
        state.sharpCurveAlert = null;
        updateDynamicIsland();
      }
      return;
    }

    const coords = ar.pathLngLat;
    let accumM = 0;
    let curveFound = null;
    let caracolesCount = 0;
    let lastTurnDistM = -999;

    for (let i = nearestIdx; i < coords.length - 3 && accumM <= 1200; i++) {
      const segM = haversineKm(coords[i][1], coords[i][0], coords[i + 1][1], coords[i + 1][0]) * 1000;
      accumM += segM;
      if (accumM < 50) continue;

      const b1 = bearingDeg(coords[i][1], coords[i][0], coords[i + 1][1], coords[i + 1][0]);
      const b2 = bearingDeg(coords[i + 1][1], coords[i + 1][0], coords[i + 2][1], coords[i + 2][0]);
      const b3 = bearingDeg(coords[i + 2][1], coords[i + 2][0], coords[i + 3][1], coords[i + 3][0]);
      const turn = shortestAngleDelta(b1, b2) + shortestAngleDelta(b2, b3);
      const absTurn = Math.abs(turn);

      if (absTurn >= 65 && accumM - lastTurnDistM >= 60) {
        caracolesCount += 1;
        lastTurnDistM = accumM;
      }

      if (!curveFound && accumM <= 420 && absTurn >= 68) {
        const dir = turn > 0 ? 'DER' : 'IZQ';
        const rounded = Math.max(50, Math.round(accumM / 10) * 10);
        const isHairpin = absTurn >= 115;
        let vSug = absTurn >= 135 ? 25 : absTurn >= 115 ? 30 : absTurn >= 95 ? 40 : 50;
        if (typeof state.gradePct === 'number' && state.gradePct <= -6) {
          vSug = Math.round((vSug * 0.85) / 5) * 5;
        }
        vSug = Math.max(20, Math.min(65, vSug));
        curveFound = {
          id: `${isHairpin ? 'hairpin' : 'curve'}_${Math.floor(i / 4)}`,
          distM: rounded,
          dir,
          isHairpin,
          vSug,
          level: isHairpin || absTurn >= 100 ? 'danger' : 'warn',
          text: isHairpin ? `HORQUILLA ${dir} ${rounded}m · ${vSug}` : `CURVA ${dir} ${rounded}m · ${vSug}`,
          bannerText: isHairpin
            ? `HORQUILLA ${dir} · ${rounded}m · ${vSug} km/h`
            : `CURVA CERRADA ${dir} · ${rounded}m · ${vSug} km/h`,
          maxspeed: 0
        };
      }
    }

    if (!curveFound && caracolesCount >= 3) {
      curveFound = {
        id: `caracoles_${Math.floor(nearestIdx / 12)}`,
        distM: 1200,
        dir: '',
        isCaracoles: true,
        caracolesCount,
        level: 'warn',
        text: `CARACOLES · ${caracolesCount} curvas`,
        bannerText: `ZONA CARACOLES · ${caracolesCount} curvas cerradas`,
        maxspeed: 0
      };
    }

    if (curveFound) {
      const prevId = state.sharpCurveAlert?.id;
      state.sharpCurveAlert = curveFound;
      updateDynamicIsland();
      if (prevId !== curveFound.id) {
        triggerHaptic('warn');
        const now = Date.now();
        if (now - (state.radarSpokenAt[curveFound.id] || 0) > 45000) {
          state.radarSpokenAt[curveFound.id] = now;
          if (curveFound.isCaracoles) {
            speakSpanish(`Atención, zona de caracoles con ${curveFound.caracolesCount} curvas cerradas adelante.`, 'freeride');
          } else if (curveFound.isHairpin) {
            speakSpanish(
              `Atención, horquilla cerrada a la ${curveFound.dir === 'DER' ? 'derecha' : 'izquierda'} en ${curveFound.distM} metros, sugerida ${curveFound.vSug} kilómetros por hora.`,
              'freeride'
            );
          } else {
            speakSpanish(
              `Precaución, curva cerrada a la ${curveFound.dir === 'DER' ? 'derecha' : 'izquierda'} en ${curveFound.distM} metros, sugerida ${curveFound.vSug} kilómetros por hora.`,
              'freeride'
            );
          }
        }
      }
    } else if (state.sharpCurveAlert) {
      state.sharpCurveAlert = null;
      updateDynamicIsland();
    }
  }

  // #2 Flat-Earth Segment Projection onto Active Route Polyline (Snap-to-Route + Trimming + Exact Road Distance)
  function projectPointToPolyline(lat, lng, coords, cumDistM, hintIdx = -1) {
    if (!Array.isArray(coords) || coords.length < 2) {
      return { segIdx: 0, t: 0, projLat: lat, projLng: lng, distM: Infinity, alongM: 0 };
    }
    const cosLat = Math.cos((lat * Math.PI) / 180);
    const mPerDegLat = 111320;
    const mPerDegLng = 111320 * cosLat;

    const searchRange = (fromIdx, toIdx) => {
      let best = { segIdx: 0, t: 0, projLat: coords[0][1], projLng: coords[0][0], distM: Infinity, alongM: 0 };
      const lo = Math.max(0, fromIdx);
      const hi = Math.min(coords.length - 2, toIdx);
      for (let i = lo; i <= hi; i++) {
        const ax = (coords[i][0] - lng) * mPerDegLng;
        const ay = (coords[i][1] - lat) * mPerDegLat;
        const bx = (coords[i + 1][0] - lng) * mPerDegLng;
        const by = (coords[i + 1][1] - lat) * mPerDegLat;
        const dx = bx - ax;
        const dy = by - ay;
        const lenSq = dx * dx + dy * dy;
        let t = lenSq > 1e-4 ? -(ax * dx + ay * dy) / lenSq : 0;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const px = ax + dx * t;
        const py = ay + dy * t;
        const d = Math.hypot(px, py);
        if (d < best.distM) {
          const baseAlong = Array.isArray(cumDistM) ? (cumDistM[i] || 0) : 0;
          const segLen = Math.sqrt(lenSq);
          best = {
            segIdx: i,
            t,
            projLat: coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t,
            projLng: coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
            distM: d,
            alongM: baseAlong + segLen * t
          };
        }
      }
      return best;
    };

    if (hintIdx >= 0 && hintIdx < coords.length) {
      const localBest = searchRange(hintIdx - 6, hintIdx + 45);
      if (localBest.distM <= 90) return localBest;
    }
    return searchRange(0, coords.length - 2);
  }

  function precomputeRouteMetrics(pathLngLat, steps) {
    const cumDistM = [0];
    for (let i = 1; i < pathLngLat.length; i++) {
      const segM = haversineKm(pathLngLat[i - 1][1], pathLngLat[i - 1][0], pathLngLat[i][1], pathLngLat[i][0]) * 1000;
      cumDistM.push(cumDistM[i - 1] + segM);
    }
    let cursor = 0;
    steps.forEach((st) => {
      if (typeof st.vertexIdx === 'number' && st.vertexIdx >= 0 && st.vertexIdx < pathLngLat.length) {
        st.alongM = cumDistM[st.vertexIdx] || 0;
        cursor = Math.max(cursor, st.vertexIdx);
        return;
      }
      let bestIdx = cursor;
      let bestD = Infinity;
      const hi = Math.min(pathLngLat.length - 1, cursor + 350);
      for (let i = cursor; i <= hi; i++) {
        const d = haversineKm(st.endLat, st.endLng, pathLngLat[i][1], pathLngLat[i][0]) * 1000;
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
          if (d < 8) break;
        }
      }
      if (bestD > 60) {
        for (let i = 0; i < pathLngLat.length; i++) {
          const d = haversineKm(st.endLat, st.endLng, pathLngLat[i][1], pathLngLat[i][0]) * 1000;
          if (d < bestD) {
            bestD = d;
            bestIdx = i;
          }
        }
      }
      st.vertexIdx = bestIdx;
      st.alongM = cumDistM[bestIdx] || 0;
      cursor = Math.max(cursor, bestIdx);
    });
    return cumDistM;
  }

  function splitAndRenderTrimmedRoute(ar, proj) {
    if (!state.map || !ar.pathLngLat || ar.pathLngLat.length < 2) return;
    const now = Date.now();
    if (now - state.lastSplitTime < 650 && state.lastSplitPos && haversineKm(state.lastSplitPos.lat, state.lastSplitPos.lng, proj.projLat, proj.projLng) * 1000 < 15) {
      return;
    }
    state.lastSplitTime = now;
    state.lastSplitPos = { lat: proj.projLat, lng: proj.projLng };
    const snapPt = [proj.projLng, proj.projLat];
    const doneCoords = [...ar.pathLngLat.slice(0, proj.segIdx + 1), snapPt];
    const remCoords = [snapPt, ...ar.pathLngLat.slice(proj.segIdx + 1)];
    if (doneCoords.length >= 2) {
      state.traveledRouteGeoJson = {
        type: 'FeatureCollection',
        features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: doneCoords }, properties: {} }]
      };
      state.map.getSource('route-traveled-source')?.setData(state.traveledRouteGeoJson);
    }
    if (remCoords.length >= 2) {
      state.activeRouteGeoJson = {
        type: 'FeatureCollection',
        features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: remCoords }, properties: {} }]
      };
      state.map.getSource('route-source')?.setData(state.activeRouteGeoJson);
      const totalM = Math.max(1, ar.cumDistM?.[ar.cumDistM.length - 1] || ar.totalMeters || 1);
      const remStartFrac = Math.max(0, Math.min(0.99, (proj.alongM || 0) / totalM));
      syncRouteRiskGradient(remCoords, remStartFrac);
    }
  }

  // #4 / #7 Speed-Adaptive Voice Prompt Thresholds (early warning on highway exits/forks)
  function getVoiceThresholds(kmh, isHighwayExit = false) {
    if (isHighwayExit && kmh >= 50) return { far: 1500, mid: 600, final: 200 };
    if (kmh >= 80) return { far: 1000, mid: 400, final: 150 };
    if (kmh >= 45) return { far: 500, mid: 200, final: 80 };
    return { far: 0, mid: 250, final: 60 };
  }

  // #17 Pace-Calibrated ETA Factors (city < 55 km/h vs highway >= 55 km/h)
  function applyPaceFactor(rawMs, totalMeters) {
    const avgKmh = rawMs > 0 ? (totalMeters / 1000) / (rawMs / 3600000) : 45;
    const f = avgKmh >= 55 ? (state.paceFactors?.highway || 1.0) : (state.paceFactors?.city || 1.0);
    return Math.max(60000, rawMs * Math.max(0.75, Math.min(1.45, f)));
  }

  function updatePaceCalibration() {
    const ar = state.activeRoute;
    if (!ar || !ar.navStarted || !ar.totalMs || !ar.totalMeters) return;
    if (state.tripA.distKm - state.paceWindowStartDistKm < 1.5) return;
    const dtSec = state.tripA.movingSec - state.paceWindowStartSec;
    if (dtSec < 45) return;
    const dKm = state.tripA.distKm - state.paceWindowStartDistKm;
    const actualKmh = dKm / (dtSec / 3600);
    const osrmKmh = (ar.totalMeters / 1000) / (ar.totalMs / 3600000);
    if (actualKmh > 10 && osrmKmh > 10) {
      const ratio = Math.max(0.75, Math.min(1.45, osrmKmh / actualKmh));
      const key = actualKmh >= 55 ? 'highway' : 'city';
      const cur = state.paceFactors?.[key] || 1.0;
      state.paceFactors[key] = Number((cur * 0.8 + ratio * 0.2).toFixed(3));
      try { localStorage.setItem(STORAGE_KEYS.PACE_FACTORS, JSON.stringify(state.paceFactors)); } catch (_) {}
    }
    state.paceWindowStartDistKm = state.tripA.distKm;
    state.paceWindowStartSec = state.tripA.movingSec;
  }

  // #6 Valhalla Polyline6 Decoder + Motorcycle Trip Parser
  function decodePolyline6(encoded) {
    const coords = [];
    let index = 0;
    let lat = 0;
    let lng = 0;
    while (index < encoded.length) {
      let b;
      let shift = 0;
      let result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lat += (result & 1) ? ~(result >> 1) : (result >> 1);
      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lng += (result & 1) ? ~(result >> 1) : (result >> 1);
      coords.push([lng / 1e6, lat / 1e6]);
    }
    return coords;
  }

  function mapValhallaManeuver(typeCode) {
    const map = {
      1: 'DEPART', 2: 'DEPART RIGHT', 3: 'DEPART LEFT',
      4: 'ARRIVE', 5: 'ARRIVE RIGHT', 6: 'ARRIVE LEFT',
      7: 'CONTINUE', 8: 'STRAIGHT',
      9: 'SLIGHT RIGHT', 10: 'RIGHT', 11: 'SHARP RIGHT',
      12: 'UTURN RIGHT', 13: 'UTURN LEFT',
      14: 'SHARP LEFT', 15: 'LEFT', 16: 'SLIGHT LEFT',
      17: 'STRAIGHT', 18: 'OFF RAMP RIGHT', 19: 'OFF RAMP LEFT',
      20: 'ON RAMP RIGHT', 21: 'ON RAMP LEFT',
      22: 'FORK STRAIGHT', 23: 'FORK RIGHT', 24: 'FORK LEFT',
      25: 'MERGE', 26: 'ROUNDABOUT', 27: 'ROUNDABOUT'
    };
    return map[typeCode] || 'STRAIGHT';
  }

  function parseValhallaTrip(trip, destLat, destLng, destLabel) {
    const legs = Array.isArray(trip?.legs) ? trip.legs : [];
    const pathLngLat = [];
    const steps = [];
    let totalMeters = 0;
    let totalMs = 0;
    legs.forEach((leg, legIdx) => {
      const shapePts = leg.shape ? decodePolyline6(leg.shape) : [];
      const baseVertex = pathLngLat.length;
      shapePts.forEach((pt, idx) => {
        if (legIdx > 0 && idx === 0 && pathLngLat.length) return;
        pathLngLat.push(pt);
      });
      totalMeters += (leg.summary?.length || 0) * 1000;
      totalMs += (leg.summary?.time || 60) * 1000;
      const mans = Array.isArray(leg.maneuvers) ? leg.maneuvers : [];
      mans.forEach((m) => {
        const vIdx = Math.min(Math.max(0, pathLngLat.length - 1), baseVertex + (m.begin_shape_index || 0));
        const coord = pathLngLat[vIdx] || [destLng, destLat];
        const street = Array.isArray(m.street_names) && m.street_names.length ? m.street_names[0] : '';
        const isMidArrive = (m.type === 4 || m.type === 5 || m.type === 6) && legIdx < legs.length - 1;
        const sign = m.sign || {};
        const exitNum = Array.isArray(sign.exit_number_elements) && sign.exit_number_elements[0]?.text
          ? String(sign.exit_number_elements[0].text).trim()
          : '';
        const rawBranches = [
          ...(Array.isArray(sign.exit_branch_elements) ? sign.exit_branch_elements : []),
          ...(Array.isArray(sign.exit_toward_elements) ? sign.exit_toward_elements : [])
        ]
          .map((el) => (el?.text ? String(el.text).trim() : ''))
          .filter(Boolean);
        const uniqueBranches = [];
        for (const bt of rawBranches) {
          if (!uniqueBranches.some((u) => u.toLowerCase() === bt.toLowerCase())) uniqueBranches.push(bt);
          if (uniqueBranches.length >= 2) break;
        }
        const exitSign = exitNum && uniqueBranches.length
          ? `SAL. ${exitNum} · ${uniqueBranches.join(' · ')}`
          : uniqueBranches.length
          ? `SALIDA · ${uniqueBranches.join(' · ')}`
          : exitNum
          ? `SALIDA ${exitNum}`
          : '';
        const isHighwayExit = m.type === 18 || m.type === 19 || m.type === 22 || m.type === 23 || m.type === 24 || Boolean(exitSign);
        steps.push({
          instruction: isMidArrive ? 'Llegaste a la parada intermedia' : (m.instruction || (street ? `Continuá por ${street}` : `Rumbo a ${destLabel}`)),
          maneuver: mapValhallaManeuver(m.type),
          distanceMeters: Math.round((m.length || 0) * 1000),
          endLat: coord[1],
          endLng: coord[0],
          vertexIdx: vIdx,
          legIndex: legIdx,
          exit: m.roundabout_exit_count || 0,
          ref: street && /^(RN|RP|AU|A\d|R\d)/i.test(street) ? street : '',
          exitSign,
          isHighwayExit,
          lanes: null
        });
      });
    });
    if (!steps.length) {
      steps.push({ instruction: `Rumbo a ${destLabel}`, maneuver: 'STRAIGHT', distanceMeters: totalMeters, endLat: destLat, endLng: destLng, vertexIdx: pathLngLat.length - 1, legIndex: 0, exit: 0, ref: '', exitSign: '', isHighwayExit: false, lanes: null });
    }
    const cumDistM = precomputeRouteMetrics(pathLngLat, steps);
    return { pathLngLat, cumDistM, totalMeters, totalMs, steps, engine: 'valhalla' };
  }

  function startActiveNavigation(speakNow = true) {
    const ar = state.activeRoute;
    if (!ar) return;
    ar.navStarted = true;
    state.routeOverviewActive = false;
    closeJunctionPreview(false);
    $('routeFooter')?.classList.add('hidden');
    $('mapWeatherHud')?.classList.remove('shifted-up');
    $('rainRadarBar')?.classList.remove('shifted-up');
    triggerHaptic('confirm');

    const km = (ar.totalMeters / 1000).toFixed(1);
    const adjMs = applyPaceFactor(ar.totalMs, ar.totalMeters);
    const mins = Math.max(1, Math.round(adjMs / 60000));
    $('navEtaBadge').textContent = `${mins} min · ${km} km · ${ar.etaStr || '--:--'}`;
    updateChainedNextStep(ar);
    updateDynamicIsland();

    state.paceWindowStartDistKm = state.tripA.distKm;
    state.paceWindowStartSec = state.tripA.movingSec;

    if (!state.beelineMode) {
      applyMapOrientMode('nav3d', false);
    }
    showFeedback('Navegación 3D activa', `Llegada ${ar.etaStr || '--:--'} · Voz adaptativa`, 'ok', 'nav');

    if (speakNow && ar.steps?.[ar.stepIndex]) {
      const step = ar.steps[ar.stepIndex];
      ar.lastSpokenStep = ar.stepIndex;
      ar.spokenStage = 1;
      const d = step.distanceMeters || 0;
      const distPhrase = d >= 1000
        ? `En ${(d / 1000).toFixed(1)} kilómetros, `
        : d >= 30
        ? `En ${Math.round(d / 10) * 10} metros, `
        : '';
      speakSpanish(`Iniciando recorrido. ${distPhrase}${step.instruction}`, 'nav');
    }
  }

  function updateActiveNavigation() {
    const ar = state.activeRoute;
    if (!ar || !ar.steps.length || state.lat === null) return;

    // Auto-dismiss "Iniciar 3D" banner once the bike starts rolling
    if (!ar.navStarted && state.speedKmh >= 10) {
      startActiveNavigation(true);
    }

    let proj = null;
    if (ar.pathLngLat && ar.pathLngLat.length >= 2) {
      if (!Array.isArray(ar.cumDistM) || ar.cumDistM.length !== ar.pathLngLat.length) {
        ar.cumDistM = precomputeRouteMetrics(ar.pathLngLat, ar.steps);
      }
      proj = projectPointToPolyline(state.lat, state.lng, ar.pathLngLat, ar.cumDistM, typeof ar.progressIdx === 'number' ? ar.progressIdx : -1);
      ar.progressIdx = proj.segIdx;

      // #2 Snap displayed marker cleanly onto polyline when close (suppresses GPS jitter)
      if (proj.distM <= 28 && !state.mapInteracting && state.motoMarker && !state.deadReckoningActive) {
        state.displayLat = proj.projLat;
        state.displayLng = proj.projLng;
      }

      // #2 Trim / dim traveled route behind the bike
      if (ar.navStarted && proj.distM <= 45) {
        splitAndRenderTrimmedRoute(ar, proj);
      }

      // #5 & B6: Waypoint-Aware Off-Route Auto-Reroute (active in Map AND Beeline Ruta; paused in Compass/Dead Reckoning)
      const allowReroute = (!state.beelineMode || state.beelineSubmode === 'route') && !state.deadReckoningActive;
      if (proj.distM > 65 && state.speedKmh >= 12 && allowReroute) {
        if (!state.isOffline) {
          state.offRouteCount += 1;
          const now = Date.now();
          if (state.offRouteCount >= 2 && !state.rerouting && now - state.lastRerouteTime > 12000) {
            state.offRouteCount = 0;
            state.lastRerouteTime = now;
            state.rerouting = true;
            const curLeg = ar.steps[ar.stepIndex]?.legIndex || 0;
            const remainingWps = (ar.waypoints || []).filter((_, wIdx) => wIdx >= curLeg);
            triggerHaptic('warn');
            showFeedback('Recalculando ruta…', remainingWps.length ? `Conservando ${remainingWps.length} parada` : 'Volviendo al camino óptimo', 'warn', 'nav');
            speakSpanish('Recalculando ruta', 'nav');
            computeMotoRoute(ar.destLatLng, ar.destLabel, {
              waypoints: remainingWps,
              silentReroute: true,
              autoStart: ar.navStarted
            }).finally(() => {
              state.rerouting = false;
            });
            return;
          }
        } else {
          // #5 Offline dashed return-to-route guide line back to closest cached vertex
          const retBrg = bearingDeg(state.lat, state.lng, proj.projLat, proj.projLng);
          const dRound = Math.round(proj.distM / 10) * 10;
          state.offRouteReturnHint = {
            text: `VOLVÉ A RUTA ${dRound}m ${degToCardinal(retBrg)}`,
            level: 'warn',
            maxspeed: 0
          };
          state.offRouteGuideGeoJson = {
            type: 'FeatureCollection',
            features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: [[state.lng, state.lat], [proj.projLng, proj.projLat]] }, properties: {} }]
          };
          state.map?.getSource('offroute-guide-source')?.setData(state.offRouteGuideGeoJson);
        }
      } else {
        state.offRouteCount = 0;
        if (proj.distM <= 45 && state.offRouteReturnHint) {
          state.offRouteReturnHint = null;
          state.offRouteGuideGeoJson = { type: 'FeatureCollection', features: [] };
          state.map?.getSource('offroute-guide-source')?.setData(state.offRouteGuideGeoJson);
          updateDynamicIsland();
        }
      }

      evaluateSharpCurveAhead(ar, proj.segIdx);
    }

    let step = ar.steps[ar.stepIndex];
    if (!step) return;

    // #2 Multi-step auto-advance using true road progress along polyline (never sticks at 100 km/h)
    while (ar.stepIndex < ar.steps.length - 1) {
      const curStep = ar.steps[ar.stepIndex];
      const passedAlong = proj && typeof curStep.alongM === 'number' && proj.alongM >= curStep.alongM - 22 && proj.distM <= 85;
      const distEndM = haversineKm(state.lat, state.lng, curStep.endLat, curStep.endLng) * 1000;
      if (passedAlong || distEndM < 35) {
        ar.stepIndex += 1;
        ar.spokenStage = 0;
        step = ar.steps[ar.stepIndex];
        triggerHaptic('tap');
      } else {
        break;
      }
    }

    // True road distance along polyline when close to route, fallback Haversine
    const straightDistM = haversineKm(state.lat, state.lng, step.endLat, step.endLng) * 1000;
    const activeDistM = proj && proj.distM <= 90 && typeof step.alongM === 'number' && step.alongM >= proj.alongM
      ? Math.max(0, step.alongM - proj.alongM)
      : straightDistM;
    ar.lastActiveDistM = activeDistM;

    const fmtDist = activeDistM >= 1000
      ? `En ${(activeDistM / 1000).toFixed(1)} km`
      : `En ${Math.max(10, Math.round(activeDistM / 10) * 10)} m`;

    $('navStepDist').textContent = fmtDist;
    $('navInstruction').textContent = step.instruction;
    $('navManeuverIcon').innerHTML = maneuverSvg(step.maneuver, step.exit || 0);
    syncRoadRefChip('navRoadRef', step.ref);
    // #7 Highway exit / branch signpost chip within 1.8 km
    const exitEl = $('navExitSign');
    if (exitEl) {
      if (step.exitSign && activeDistM <= 1800) {
        exitEl.textContent = step.exitSign;
        exitEl.classList.remove('hidden');
      } else {
        exitEl.classList.add('hidden');
      }
    }
    $('navTurnCard')?.classList.toggle('turn-soon', activeDistM <= 120);

    // #3 Lane Guidance strip when within 650m of intersection
    const lanesEl = $('navLanesStrip');
    if (lanesEl) {
      const lanesHtml = activeDistM <= 650 ? renderLanesHtml(step.lanes) : '';
      if (lanesHtml) {
        lanesEl.innerHTML = lanesHtml;
        lanesEl.classList.remove('hidden');
      } else {
        lanesEl.classList.add('hidden');
      }
    }

    updateChainedNextStep(ar);
    updatePeripheralAura();

    if (state.beelineMode) updateBeelineView();

    // #10 / #7 Roundabout (17.6 @ <=180m) & Highway Exit/Fork (16.4 @ <=450m/260m) Auto-Zoom
    if (state.map && state.followMoto && !state.mapInteracting && !state.routeOverviewActive && !state.beelineMode && state.autoZoom && Date.now() - state.lastManualZoomTime > 5000) {
      const mUpper = String(step.maneuver || '').toUpperCase();
      const isRoundabout = mUpper.includes('ROUNDABOUT') || mUpper.includes('ROTARY');
      const isExitFork = !isRoundabout && (mUpper.includes('OFF RAMP') || mUpper.includes('FORK') || Boolean(step.isHighwayExit));
      const exitZoomDist = state.speedKmh >= 60 ? 450 : 260;
      if (isRoundabout && activeDistM <= 180) {
        if (!state.roundaboutZoomActive) {
          state.roundaboutZoomActive = true;
          state.map.zoomTo(17.6, { duration: state.reducedMotion ? 0 : 500 });
        }
      } else if (isExitFork && activeDistM <= exitZoomDist) {
        if (!state.roundaboutZoomActive) {
          state.roundaboutZoomActive = true;
          state.map.zoomTo(16.4, { duration: state.reducedMotion ? 0 : 500 });
        }
      } else if (state.roundaboutZoomActive) {
        state.roundaboutZoomActive = false;
        state.lastAutoZoomBucket = null;
      }
    }

    // Dynamically update total remaining distance (audit fix: prefer cumDistM projection) & pace-calibrated ETA (#17)
    const bikeAlongM = proj && proj.distM <= 90 ? proj.alongM : 0;
    let remMeters = 0;
    if (proj && proj.distM <= 90 && Array.isArray(ar.cumDistM) && ar.cumDistM.length) {
      remMeters = Math.max(0, (ar.cumDistM[ar.cumDistM.length - 1] || ar.totalMeters) - proj.alongM);
    } else {
      remMeters = activeDistM;
      for (let i = ar.stepIndex + 1; i < ar.steps.length; i++) {
        remMeters += ar.steps[i].distanceMeters || 0;
      }
    }
    updateRouteProgressBar(ar, bikeAlongM);
    updateWaypointBar(ar, bikeAlongM);
    if (ar.nextFuelStation) renderNextOnRouteFuelBanner(ar, bikeAlongM);

    const avgMsPerM = ar.totalMeters > 0 ? ar.totalMs / ar.totalMeters : 100;
    const remMs = applyPaceFactor(remMeters * avgMsPerM, remMeters);
    const remKm = (remMeters / 1000).toFixed(1);
    const remMins = Math.max(1, Math.round(remMs / 60000));
    const etaStr = new Date(Date.now() + remMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

    $('routeRemDist').textContent = `${remKm} km`;
    $('routeRemTime').textContent = `${remMins} min`;
    $('navEtaBadge').textContent = ar.navStarted ? `${remMins} min · ${remKm} km · ${etaStr}` : `Llegada ${etaStr}`;
    ar.etaStr = etaStr;
    updateSpeedContextChip(etaStr);

    // Arrival check (#13 Post-Trip Summary)
    if (ar.stepIndex >= ar.steps.length - 1 && activeDistM <= 45 && !ar.arrivedShown) {
      ar.arrivedShown = true;
      speakSpanish(`Llegaste a ${ar.destLabel}`, 'nav');
      triggerHaptic('confirm');
      if (state.tripA.distKm >= 0.3) {
        openTripSummaryModal(`Llegaste a ${ar.destLabel}`);
      }
    }

    // #4 / #7 Speed-Adaptive Multi-Stage Voice Guidance (early 1.5km/600m on highway exits)
    const th = getVoiceThresholds(state.speedKmh, Boolean(step.isHighwayExit));
    const stage = ar.spokenStage || 0;
    const spokenDist = activeDistM >= 1000
      ? `En ${(activeDistM / 1000).toFixed(1)} kilómetros`
      : `En ${Math.max(20, Math.round(activeDistM / 10) * 10)} metros`;
    const nextStep = ar.steps[ar.stepIndex + 1];
    const chained = nextStep && nextStep.distanceMeters > 0 && nextStep.distanceMeters <= 130
      ? `, y enseguida ${nextStep.instruction.charAt(0).toLowerCase() + nextStep.instruction.slice(1)}`
      : '';

    if (th.far > 0 && stage < 1 && activeDistM <= th.far && activeDistM > th.mid + 40) {
      ar.spokenStage = 1;
      speakSpanish(`${spokenDist}, ${step.instruction}`, 'nav');
    } else if (stage < 2 && (activeDistM <= th.mid || ar.stepIndex === 0)) {
      ar.spokenStage = 2;
      speakSpanish(`${spokenDist}, ${step.instruction}${chained}`, 'nav');
    } else if (stage < 3 && activeDistM <= th.final && activeDistM >= 15) {
      ar.spokenStage = 3;
      speakSpanish(`${spokenDist}, ${step.instruction}${chained}`, 'nav');
    }
  }

  function clearPoiMarkers() {
    state.poiMarkers.forEach((m) => m.remove());
    state.poiMarkers = [];
  }

  function parseOsrmRoute(route, destLat, destLng, destLabel) {
    const pathLngLat = Array.isArray(route?.geometry?.coordinates) ? route.geometry.coordinates : [];
    const totalMeters = route?.distance || 0;
    const totalMs = (route?.duration || 60) * 1000;
    const steps = [];
    const legs = route?.legs || [];
    legs.forEach((leg, legIdx) => {
      const legSteps = leg.steps || [];
      legSteps.forEach((s) => {
        const loc = s.maneuver?.location || [destLng, destLat];
        const isMidArrive = s.maneuver?.type === 'arrive' && legIdx < legs.length - 1;
        // #3 Extract lane guidance from last intersection carrying lanes before maneuver
        let lanes = null;
        if (Array.isArray(s.intersections) && s.intersections.length) {
          for (let i = s.intersections.length - 1; i >= 0; i--) {
            if (Array.isArray(s.intersections[i]?.lanes) && s.intersections[i].lanes.length >= 2) {
              lanes = s.intersections[i].lanes;
              break;
            }
          }
        }
        const mType = `${s.maneuver?.type || ''} ${s.maneuver?.modifier || ''}`.toUpperCase();
        const isHighwayExit = mType.includes('OFF RAMP') || mType.includes('FORK');
        const exitRaw = s.destinations || s.exits || '';
        const exitSign = isHighwayExit && exitRaw
          ? `SALIDA · ${String(exitRaw).split(/[,;]/)[0].trim()}`
          : '';
        steps.push({
          instruction: isMidArrive ? 'Llegaste a la parada intermedia' : formatOsrmStepSpanish(s, destLabel),
          maneuver: mType,
          distanceMeters: Math.round(s.distance || 0),
          endLat: loc[1],
          endLng: loc[0],
          legIndex: legIdx,
          exit: s.maneuver?.exit || 0,
          ref: s.ref || '',
          destinations: s.destinations || '',
          exitSign,
          isHighwayExit,
          lanes
        });
      });
    });
    if (!steps.length) {
      steps.push({ instruction: `Rumbo a ${destLabel}`, maneuver: 'STRAIGHT', distanceMeters: totalMeters, endLat: destLat, endLng: destLng, legIndex: 0, exit: 0, ref: '', exitSign: '', isHighwayExit: false, lanes: null });
    }
    const cumDistM = precomputeRouteMetrics(pathLngLat, steps);
    return { pathLngLat, cumDistM, totalMeters, totalMs, steps, engine: 'osrm' };
  }

  function saveRouteCache() {
    if (!state.activeRoute) return;
    try {
      const ar = state.activeRoute;
      const cachedPath = Array.isArray(ar.pathLngLat) && ar.pathLngLat.length > 1200
        ? simplifyPolylineMeters(ar.pathLngLat, 5)
        : ar.pathLngLat;
      localStorage.setItem(
        STORAGE_KEYS.ROUTE_CACHE,
        JSON.stringify({
          ts: Date.now(),
          destLatLng: ar.destLatLng,
          destLabel: ar.destLabel,
          waypoints: ar.waypoints || [],
          totalMeters: ar.totalMeters,
          totalMs: ar.totalMs,
          steps: ar.steps,
          pathLngLat: cachedPath
        })
      );
    } catch (_) {}
  }

  function renderRouteMetaAlerts() {
    const box = $('routeMetaAlerts');
    if (!box) return;
    if (!state.routeMetaAlerts || !state.routeMetaAlerts.length) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    box.innerHTML = state.routeMetaAlerts
      .map((a) => `<span class="route-meta-pill ${a.tone || ''}">${escapeHtml(a.text)}</span>`)
      .join('');
    box.classList.remove('hidden');
  }

  // #12 Destination & Midpoint Weather + #14 Night Arrival ("Llegás de noche") + Danger Zone Alerts
  async function checkRouteWeatherAndSunset(destLat, destLng, pathLngLat, totalMs) {
    const alerts = [];
    const selectedCand = state.candidateRoutes?.[state.selectedRouteIdx];
    if (selectedCand?.avoidedDangerCount > 0) {
      const prefix = selectedCand.strictNightAvoided ? 'Escudo nocturno' : 'Desvío seguro';
      alerts.push({
        text: `${prefix} · evitó ${selectedCand.avoidedDangerCount} zona${selectedCand.avoidedDangerCount === 1 ? '' : 's'}`,
        tone: 'tone-ok'
      });
    }
    // Danger zones crossed by selected route
    if (Array.isArray(pathLngLat) && pathLngLat.length > 1) {
      const crossed = findDangerZonesOnRoute(pathLngLat);
      if (crossed.length > 1) {
        const hasHigh = crossed.some((z) => z.cat !== 'medium' && z.category !== 'road' && z.category !== 'crossing');
        const firstNamed = crossed.find((z) => z.customName || z.n || (z.sourceKind === 'user' && z.name));
        const nameHint = firstNamed ? ` (${firstNamed.customName || firstNamed.n || firstNamed.name})` : '';
        alerts.push({
          text: `Cruza ${crossed.length} zonas${nameHint}`,
          tone: hasHigh ? 'tone-danger' : 'tone-warn'
        });
      } else if (crossed.length === 1) {
        const z = crossed[0];
        const zCat = z.cat || z.category || 'security';
        const realName = z.customName || z.n || (z.sourceKind === 'user' ? z.name : '');
        const tone = zCat === 'medium' || zCat === 'road' || zCat === 'crossing' ? 'tone-warn' : 'tone-danger';
        alerts.push({
          text: realName ? `Cruza ${realName}` : `Cruza ${getDangerCategoryLabel(zCat).toLowerCase()}`,
          tone
        });
      }
    }
    // #14 Night Arrival vs Sunset (incl. v41 early mountain sunset offset)
    const nearDestPass = findNearestMountainPass(destLat, destLng);
    const destAltM = nearDestPass && nearDestPass.distKm <= 15 ? nearDestPass.pass.altM : null;
    const sunInfo = getEffectiveSunsetInfo(destAltM);
    if (sunInfo.sunsetMs) {
      const sunsetMs = sunInfo.sunsetMs;
      const arrivalMs = Date.now() + totalMs;
      if (Date.now() < sunsetMs && arrivalMs > sunsetMs) {
        const sunStr = new Date(sunsetMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
        alerts.push({
          text: sunInfo.isMountain ? `Ocaso montaña ~${sunStr}` : `Llegás de noche (sol ${sunStr})`,
          tone: 'tone-night'
        });
      }
    }
    state.routeMetaAlerts = alerts;
    renderRouteMetaAlerts();

    if (state.isOffline) return;
    try {
      const midPt = pathLngLat && pathLngLat.length > 4 ? pathLngLat[Math.floor(pathLngLat.length / 2)] : null;
      const points = [{ tag: 'destino', lat: destLat, lng: destLng }];
      if (midPt && haversineKm(destLat, destLng, midPt[1], midPt[0]) > 15) {
        points.push({ tag: 'ruta', lat: midPt[1], lng: midPt[0] });
      }
      for (const pt of points) {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${pt.lat.toFixed(4)}&longitude=${pt.lng.toFixed(4)}&current=temperature_2m,weather_code,wind_gusts_10m&hourly=precipitation_probability&forecast_days=1&timezone=auto`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const d = await res.json();
        const cur = d.current;
        if (!cur) continue;
        const rainProb = Array.isArray(d.hourly?.precipitation_probability) ? Math.max(...d.hourly.precipitation_probability.slice(0, 3)) : 0;
        const isRain = cur.weather_code >= 51 || rainProb >= 55;
        const isStorm = cur.weather_code >= 95;
        if (isStorm) {
          alerts.push({ text: `Tormenta en ${pt.tag}`, tone: 'tone-danger' });
        } else if (isRain) {
          const pctStr = rainProb >= 10 ? ` (${Math.round(rainProb)}%)` : '';
          alerts.push({ text: `Lluvia en ${pt.tag}${pctStr}`, tone: 'tone-warn' });
        } else if (cur.wind_gusts_10m >= 45) {
          alerts.push({ text: `Ráfagas ${Math.round(cur.wind_gusts_10m)} km/h en ${pt.tag}`, tone: 'tone-warn' });
        } else if (pt.tag === 'destino') {
          alerts.push({ text: `Destino ${Math.round(cur.temperature_2m)}°C`, tone: '' });
        }
      }
      state.routeMetaAlerts = alerts.slice(0, 3);
      renderRouteMetaAlerts();
    } catch (_) {}
  }

  function renderAlternativeChips() {
    const row = $('routeAltRow');
    if (!row) return;
    if (!state.candidateRoutes || state.candidateRoutes.length <= 1) {
      row.classList.add('hidden');
      row.innerHTML = '';
      return;
    }
    row.innerHTML = state.candidateRoutes
      .map((r, i) => {
        const mins = Math.max(1, Math.round(r.totalMs / 60000));
        const km = (r.totalMeters / 1000).toFixed(1);
        const tag = r.avoidedDangerCount > 0 ? 'Desvío' : i === 0 ? 'Rápida' : `Alt ${i}`;
        return `<button type="button" class="route-alt-chip ${i === state.selectedRouteIdx ? 'active' : ''}" data-route-idx="${i}">${tag} · ${mins}m · ${km}km</button>`;
      })
      .join('');
    row.classList.remove('hidden');
  }

  // #6 Garmin Zumo / TomTom Rider Route Progress Bar (events ahead on polyline)
  function computeRouteTimelineEvents(ar) {
    const ticksEl = $('rpbTicks');
    if (!ar || !Array.isArray(ar.pathLngLat) || ar.pathLngLat.length < 2 || !Array.isArray(ar.cumDistM)) {
      if (ticksEl) ticksEl.innerHTML = '';
      return;
    }
    const totalM = Math.max(1, ar.cumDistM[ar.cumDistM.length - 1] || ar.totalMeters || 1);
    const events = [];

    // 1. Intermediate waypoints
    const wps = Array.isArray(ar.waypoints) ? ar.waypoints : [];
    for (let legIdx = 0; legIdx < wps.length; legIdx++) {
      let lastAlong = 0;
      for (const s of ar.steps || []) {
        if ((s.legIndex || 0) === legIdx && typeof s.alongM === 'number') {
          lastAlong = Math.max(lastAlong, s.alongM);
        }
      }
      if (lastAlong > 0) events.push({ kind: 'wp', pct: Math.min(99, Math.max(1, (lastAlong / totalM) * 100)) });
    }

    // 2. Danger / robbery zones
    const crossed = findDangerZonesOnRoute(ar.pathLngLat).slice(0, 12);
    for (const z of crossed) {
      let hitAlong = 0;
      if (Array.isArray(z.hitPt)) {
        const p = projectPointToPolyline(z.hitPt[1], z.hitPt[0], ar.pathLngLat, ar.cumDistM, -1);
        hitAlong = p.alongM;
      }
      const c = z.cat || z.category || 'danger';
      const kind = c === 'robbery' ? 'robbery' : c === 'medium' ? 'medium' : 'danger';
      events.push({ kind, pct: Math.min(98, Math.max(2, (hitAlong / totalM) * 100)) });
    }

    // 3. On-route radars & tolls (deduped within 3% track width)
    const radarBbox = (() => {
      let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
      for (const pt of ar.pathLngLat) {
        if (pt[1] < minLat) minLat = pt[1];
        if (pt[1] > maxLat) maxLat = pt[1];
        if (pt[0] < minLng) minLng = pt[0];
        if (pt[0] > maxLng) maxLng = pt[0];
      }
      return [minLat - 0.006, maxLat + 0.006, minLng - 0.007, maxLng + 0.007];
    })();
    const placedRadarPcts = [];
    for (const r of state.radars || []) {
      if (r.type !== 'radar' && r.type !== 'toll') continue;
      if (r.lat < radarBbox[0] || r.lat > radarBbox[1] || r.lng < radarBbox[2] || r.lng > radarBbox[3]) continue;
      const p = projectPointToPolyline(r.lat, r.lng, ar.pathLngLat, ar.cumDistM, -1);
      const maxCrossM = r.type === 'toll' ? 55 : 35;
      if (p.distM > maxCrossM) continue;
      const pct = Math.min(98, Math.max(2, (p.alongM / totalM) * 100));
      if (placedRadarPcts.some((prev) => Math.abs(prev - pct) < 3)) continue;
      placedRadarPcts.push(pct);
      events.push({ kind: r.type === 'toll' ? 'toll' : 'radar', pct });
      if (placedRadarPcts.length >= 16) break;
    }

    // 4. Next on-route fuel station (#9)
    if (ar.nextFuelStation && typeof ar.nextFuelStation.alongM === 'number') {
      events.push({
        kind: 'fuel',
        pct: Math.min(98, Math.max(2, (ar.nextFuelStation.alongM / totalM) * 100))
      });
    }

    ar.timelineEvents = events;
    if (ticksEl) {
      ticksEl.innerHTML = events
        .map((ev) => `<span class="rpb-tick tick-${ev.kind}" data-pct="${ev.pct.toFixed(1)}" style="left:${ev.pct.toFixed(1)}%"></span>`)
        .join('');
    }
  }

  function renderLiveElevationStrip(ar, alongM = 0) {
    const strip = $('liveElevStrip');
    const svg = $('liveElevSvg');
    const meta = $('liveElevMeta');
    if (!strip || !svg || !meta) return;
    if (!ar?.navStarted || !Array.isArray(ar.elevSamples) || ar.elevSamples.length < 2) {
      strip.classList.add('hidden');
      return;
    }
    const samples = ar.elevSamples;
    let minE = Infinity;
    let maxE = -Infinity;
    for (const s of samples) {
      if (s.elevM < minE) minE = s.elevM;
      if (s.elevM > maxE) maxE = s.elevM;
    }
    if (maxE - minE < 80) {
      strip.classList.add('hidden');
      return;
    }
    const totalM = Math.max(1, ar.cumDistM?.[ar.cumDistM.length - 1] || ar.totalMeters || 1);
    const frac = Math.min(1, Math.max(0, alongM / totalM));
    const span = Math.max(12, maxE - minE);
    const W = 180;
    const H = 18;
    const pts = samples.map((s) => {
      const x = (s.alongFrac * W).toFixed(1);
      const y = (H - 2 - ((s.elevM - minE) / span) * (H - 5)).toFixed(1);
      return `${x},${y}`;
    });
    const areaPts = `0,${H} ${pts.join(' ')} ${W},${H}`;
    let bikeElev = samples[samples.length - 1].elevM;
    for (let i = 1; i < samples.length; i++) {
      if (samples[i].alongFrac >= frac) {
        const p0 = samples[i - 1];
        const p1 = samples[i];
        const denom = Math.max(1e-4, p1.alongFrac - p0.alongFrac);
        const t = Math.min(1, Math.max(0, (frac - p0.alongFrac) / denom));
        bikeElev = p0.elevM + (p1.elevM - p0.elevM) * t;
        break;
      }
    }
    const bx = (frac * W).toFixed(1);
    const by = (H - 2 - ((bikeElev - minE) / span) * (H - 5)).toFixed(1);

    let remClimb = 0;
    let remDesc = 0;
    let prevE = bikeElev;
    for (const s of samples) {
      if (s.alongFrac < frac) continue;
      const d = s.elevM - prevE;
      if (d > 0) remClimb += d;
      else remDesc += -d;
      prevE = s.elevM;
    }

    svg.innerHTML = `
      <polygon points="${areaPts}" fill="rgba(0, 229, 255, 0.22)" />
      <polyline points="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" />
      <line x1="${bx}" y1="1" x2="${bx}" y2="${H}" stroke="var(--text)" stroke-width="1" stroke-opacity="0.45" />
      <circle cx="${bx}" cy="${by}" r="2.8" fill="var(--accent)" stroke="var(--bg)" stroke-width="1.1" />`;
    meta.textContent = remClimb >= remDesc
      ? `▲ +${Math.round(remClimb)}m · Máx ${Math.round(maxE)}m`
      : `▼ -${Math.round(remDesc)}m · Máx ${Math.round(maxE)}m`;
    strip.classList.remove('hidden');
  }

  function updateRouteProgressBar(ar, alongM = 0) {
    const bar = $('routeProgressBar');
    if (!bar) return;
    if (!ar || !ar.totalMeters || ar.totalMeters <= 0) {
      bar.classList.add('hidden');
      $('liveElevStrip')?.classList.add('hidden');
      return;
    }
    ar.lastAlongM = alongM;
    const totalM = Math.max(1, ar.cumDistM?.[ar.cumDistM.length - 1] || ar.totalMeters);
    const pct = Math.min(100, Math.max(0, (alongM / totalM) * 100));
    bar.classList.remove('hidden');
    if ($('rpbFill')) $('rpbFill').style.width = `${pct.toFixed(1)}%`;
    if ($('rpbBikePip')) $('rpbBikePip').style.left = `${pct.toFixed(1)}%`;
    const ticksEl = $('rpbTicks');
    if (ticksEl) {
      ticksEl.querySelectorAll('.rpb-tick').forEach((node) => {
        const tp = Number(node.dataset.pct || 0);
        node.classList.toggle('tick-passed', tp < pct - 1);
      });
    }
    renderLiveElevationStrip(ar, alongM);
  }

  // #10 Intermediate Waypoint ETA Strip + 1-Tap Skip
  function updateWaypointBar(ar, bikeAlongM = 0) {
    const bar = $('navWaypointBar');
    if (!bar) return;
    const wps = ar?.waypoints || [];
    const curLeg = ar?.steps?.[ar.stepIndex]?.legIndex || 0;
    if (!ar || !wps.length || curLeg >= wps.length) {
      bar.classList.add('hidden');
      return;
    }
    let wpAlongM = 0;
    for (const s of ar.steps || []) {
      if ((s.legIndex || 0) === curLeg && typeof s.alongM === 'number') {
        wpAlongM = Math.max(wpAlongM, s.alongM);
      }
    }
    const wpDistM = Math.max(0, wpAlongM - bikeAlongM);
    const avgMsPerM = ar.totalMeters > 0 ? ar.totalMs / ar.totalMeters : 100;
    const wpRemMs = applyPaceFactor(wpDistM * avgMsPerM, wpDistM);
    const wpEtaStr = new Date(Date.now() + wpRemMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    const wpName = String(wps[curLeg]?.name || 'Parada').trim();
    const wpKm = (wpDistM / 1000).toFixed(1);
    if ($('navWpText')) {
      $('navWpText').textContent = `PARADA ${curLeg + 1}/${wps.length} · ${wpName} · ${wpKm} km · ${wpEtaStr}`;
    }
    bar.classList.remove('hidden');
  }

  function skipCurrentWaypoint() {
    const ar = state.activeRoute;
    if (!ar || !Array.isArray(ar.waypoints) || !ar.waypoints.length) return;
    const curLeg = ar.steps?.[ar.stepIndex]?.legIndex || 0;
    if (curLeg >= ar.waypoints.length) return;
    const skipped = ar.waypoints[curLeg];
    const nextWps = ar.waypoints.filter((_, idx) => idx !== curLeg);
    triggerHaptic('confirm');
    showFeedback(
      'Parada omitida',
      nextWps.length ? `${skipped.name || 'Parada'} · Quedan ${nextWps.length}` : 'Directo al destino final',
      'ok',
      'nav'
    );
    computeMotoRoute(ar.destLatLng, ar.destLabel, {
      waypoints: nextWps,
      autoStart: ar.navStarted
    });
  }

  function renderRoutePreviewWaypoints() {
    const row = $('routeWaypointsRow');
    if (!row) return;
    const wps = state.activeRoute?.waypoints || [];
    if (!wps.length) {
      row.classList.add('hidden');
      row.innerHTML = '';
      return;
    }
    row.innerHTML = wps
      .map((w, idx) => `<span class="route-wp-chip"><span>${idx + 1}. ${escapeHtml(w.name || 'Parada')}</span><button type="button" class="route-wp-remove" data-wp-idx="${idx}" aria-label="Quitar parada ${escapeHtml(w.name || '')}">×</button></span>`)
      .join('');
    row.classList.remove('hidden');
    row.querySelectorAll('.route-wp-remove').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ar = state.activeRoute;
        if (!ar) return;
        const dropIdx = Number(btn.dataset.wpIdx);
        const nextWps = (ar.waypoints || []).filter((_, i) => i !== dropIdx);
        triggerHaptic('tap');
        computeMotoRoute(ar.destLatLng, ar.destLabel, {
          waypoints: nextWps,
          autoStart: ar.navStarted
        });
      });
    });
  }

  function selectCandidateRoute(idx, fitMap = false) {
    const picked = state.candidateRoutes?.[idx];
    if (!picked || !state.activeRoute) return;
    state.selectedRouteIdx = idx;

    state.activeRouteGeoJson = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: picked.pathLngLat }, properties: { routeIdx: idx } }]
    };
    state.altRoutesGeoJson = {
      type: 'FeatureCollection',
      features: state.candidateRoutes
        .map((r, i) =>
          i === idx
            ? null
            : { type: 'Feature', geometry: { type: 'LineString', coordinates: r.pathLngLat }, properties: { routeIdx: i } }
        )
        .filter(Boolean)
    };

    if (state.map && state.map.isStyleLoaded()) {
      ensureCustomMapLayers();
      if (fitMap && picked.pathLngLat.length) {
        const bounds = new maplibregl.LngLatBounds();
        picked.pathLngLat.forEach((pt) => bounds.extend(pt));
        state.map.fitBounds(bounds, {
          padding: { top: 118, bottom: 88, left: 30, right: 64 },
          duration: state.reducedMotion ? 0 : 480
        });
      }
    }

    const km = (picked.totalMeters / 1000).toFixed(1);
    const adjMs = applyPaceFactor(picked.totalMs, picked.totalMeters);
    const mins = Math.max(1, Math.round(adjMs / 60000));
    const etaStr = new Date(Date.now() + adjMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

    state.activeRoute.steps = picked.steps;
    state.activeRoute.pathLngLat = picked.pathLngLat;
    state.activeRoute.cumDistM = picked.cumDistM || precomputeRouteMetrics(picked.pathLngLat, picked.steps);
    state.activeRoute.stepIndex = 0;
    state.activeRoute.progressIdx = 0;
    state.activeRoute.spokenStage = 0;
    state.activeRoute.lastActiveDistM = picked.steps[0]?.distanceMeters || 0;
    state.activeRoute.totalMeters = picked.totalMeters;
    state.activeRoute.totalMs = picked.totalMs;
    state.activeRoute.etaStr = etaStr;
    state.activeRoute.lastSpokenStep = -1;
    state.activeRoute.lastFinalSpokenStep = -1;
    state.activeRoute._fuelLookupDone = false;
    state.activeRoute.nextFuelStation = null;
    state.activeRoute.elevSamples = null;
    state.traveledRouteGeoJson = { type: 'FeatureCollection', features: [] };
    state.map?.getSource('route-traveled-source')?.setData(state.traveledRouteGeoJson);
    populateOfflineNextFuelOnRoute(state.activeRoute);
    syncRouteRiskGradient();

    $('routeRemTime').textContent = `${mins} min`;
    $('routeRemDist').textContent = `${km} km`;
    $('navEtaBadge').textContent = state.activeRoute.navStarted ? `${mins} min · ${km} km · ${etaStr}` : `Llegada ${etaStr}`;
    updateSpeedContextChip(etaStr);

    const first = picked.steps[0];
    $('navInstruction').textContent = first.instruction;
    $('navStepDist').textContent = first.distanceMeters >= 1000
      ? `En ${(first.distanceMeters / 1000).toFixed(1)} km`
      : first.distanceMeters > 0
      ? `En ${first.distanceMeters} m`
      : `${km} km`;
    $('navManeuverIcon').innerHTML = maneuverSvg(first.maneuver, first.exit || 0);
    syncRoadRefChip('navRoadRef', first.ref);
    const exitEl = $('navExitSign');
    if (exitEl) {
      if (first.exitSign) {
        exitEl.textContent = first.exitSign;
        exitEl.classList.remove('hidden');
      } else {
        exitEl.classList.add('hidden');
      }
    }
    $('navTurnCard')?.classList.toggle('turn-soon', first.distanceMeters > 0 && first.distanceMeters <= 120);
    updateChainedNextStep(state.activeRoute);
    computeRouteTimelineEvents(state.activeRoute);
    updateRouteProgressBar(state.activeRoute, 0);
    updateWaypointBar(state.activeRoute, 0);
    renderRoutePreviewWaypoints();
    if (state.beelineMode) updateBeelineView();

    renderAlternativeChips();
    evaluateFuelStopPlanner(picked.pathLngLat, picked.totalMeters);
    fetchRouteWeatherTimeline(picked.pathLngLat, picked.totalMs);
    checkRouteWeatherAndSunset(state.activeRoute.destLatLng.lat, state.activeRoute.destLatLng.lng, picked.pathLngLat, picked.totalMs);
    saveRouteCache();
    triggerHaptic('tap');
  }

  // #3 Intermediate Waypoints ("+ Parada")
  function addWaypointToRoute(place) {
    if (!state.activeRoute || !place) return;
    const wps = [...(state.activeRoute.waypoints || []), { lat: place.lat, lng: place.lng, name: place.name }];
    showFeedback('+ Parada agregada', place.name, 'ok', 'nav');
    triggerHaptic('confirm');
    computeMotoRoute(state.activeRoute.destLatLng, state.activeRoute.destLabel, {
      waypoints: wps,
      autoStart: state.activeRoute.navStarted
    });
  }

  function syncRouteProfileChips() {
    document.querySelectorAll('#routeProfileRow .route-prof-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.profile === state.routeProfile);
    });
  }

  function buildValhallaOrigin(origin, opts = {}) {
    if (!opts.ignoreHeading && state.speedKmh >= 12 && Number.isFinite(state.displayHeadingDeg)) {
      return {
        lat: origin.lat,
        lon: origin.lng,
        heading: Math.round(normalizeDeg(state.displayHeadingDeg)),
        heading_tolerance: 55
      };
    }
    return { lat: origin.lat, lon: origin.lng };
  }

  // 100% OpenStreetMap Turn-by-Turn Routing: Heading-Aware Valhalla Motorcycle (#2, #6) + OSRM Fallback
  async function computeMotoRoute(destinationLatLng, destLabel, opts = {}) {
    const destLat = typeof destinationLatLng.lat === 'function' ? destinationLatLng.lat() : destinationLatLng.lat;
    const destLng = typeof destinationLatLng.lng === 'function' ? destinationLatLng.lng() : destinationLatLng.lng;
    const origin = getActiveCenter();
    const waypoints = Array.isArray(opts.waypoints) ? opts.waypoints : [];
    const profile = opts.profile || state.routeProfile || 'fast';
    state.routeProfile = profile;
    localStorage.setItem(STORAGE_KEYS.ROUTE_PROFILE, profile);
    syncRouteProfileChips();

    if (!opts.silentReroute) {
      clearRoute(false);
      hideSearchResults();
      clearPoiMarkers();
      showFeedback('Calculando ruta', waypoints.length ? `${destLabel} (+${waypoints.length} parada)` : destLabel, 'default', 'nav');
    }

    let candidates = [];
    let usedValhalla = false;
    const profileLabels = { fast: 'Moto', notoll: 'Sin Peaje', curvy: 'Curvas', adventure: 'Aventura' };
    const costMap = {
      fast: { use_highways: 0.85, use_tolls: 0.5, use_trails: 0.0 },
      notoll: { use_highways: 0.45, use_tolls: 0.0, use_trails: 0.0 },
      curvy: { use_highways: 0.12, use_tolls: 0.25, use_trails: 0.05 },
      adventure: { use_highways: 0.10, use_tolls: 0.15, use_trails: 0.85 }
    };
    const origLoc = buildValhallaOrigin(origin, opts);
    const hasHeading = typeof origLoc.heading === 'number';

    // #2 / #6 Valhalla Motorcycle Engine for ALL profiles (zero API keys, heading-aware + alternates)
    if (!state.isOffline) {
      const tryValhallaPost = async (firstLoc) => {
        const payload = {
          locations: [
            firstLoc,
            ...waypoints.map((w) => ({ lat: w.lat, lon: w.lng })),
            { lat: destLat, lon: destLng }
          ],
          costing: 'motorcycle',
          costing_options: { motorcycle: costMap[profile] || costMap.fast },
          directions_options: { units: 'kilometers', language: 'es-ES' }
        };
        if (waypoints.length === 0) payload.alternates = 1;
        const ctrl = new AbortController();
        const tmr = setTimeout(() => ctrl.abort(), 7500);
        try {
          const vRes = await fetch('https://valhalla1.openstreetmap.de/route', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: ctrl.signal
          });
          clearTimeout(tmr);
          if (!vRes.ok) return null;
          return await vRes.json();
        } catch (err) {
          clearTimeout(tmr);
          console.warn('Valhalla POST error:', err);
          return null;
        }
      };

      let vData = await tryValhallaPost(origLoc);
      if ((!vData || !vData?.trip?.legs?.length) && hasHeading) {
        vData = await tryValhallaPost({ lat: origin.lat, lon: origin.lng });
      }
      if (vData?.trip?.legs?.length) {
        const parsed = parseValhallaTrip(vData.trip, destLat, destLng, destLabel);
        if (parsed.pathLngLat.length > 1) {
          candidates = [parsed];
          if (Array.isArray(vData.alternates)) {
            for (const alt of vData.alternates) {
              if (alt?.trip?.legs?.length) {
                const altParsed = parseValhallaTrip(alt.trip, destLat, destLng, destLabel);
                if (altParsed.pathLngLat.length > 1) candidates.push(altParsed);
              }
            }
          }
          usedValhalla = true;
        }
      }
    }

    // Automatic OSRM fallback (also heading-aware via bearings=)
    if (!candidates.length && !state.isOffline) {
      const coordPairs = [
        `${origin.lng},${origin.lat}`,
        ...waypoints.map((w) => `${w.lng},${w.lat}`),
        `${destLng},${destLat}`
      ].join(';');
      const altParam = waypoints.length === 0 ? '&alternatives=true' : '';
      const excludeParam = profile === 'notoll' ? '&exclude=toll' : '';
      const bearingsParam = hasHeading
        ? `&bearings=${origLoc.heading},60${';'.repeat(waypoints.length + 1)}`
        : '';

      const tryOsrm = async (bParam) => {
        try {
          const url = `https://router.project-osrm.org/route/v1/driving/${coordPairs}?overview=full&geometries=geojson&steps=true${altParam}${excludeParam}${bParam}`;
          const res = await fetch(url);
          if (!res.ok) return null;
          return await res.json();
        } catch (err) {
          console.warn('OSRM routing error:', err);
          return null;
        }
      };

      let data = await tryOsrm(bearingsParam);
      if ((!data || !Array.isArray(data.routes) || !data.routes.length) && bearingsParam) {
        data = await tryOsrm('');
      }
      if (data && Array.isArray(data.routes) && data.routes.length) {
        candidates = data.routes
          .slice(0, 3)
          .map((r) => parseOsrmRoute(r, destLat, destLng, destLabel))
          .filter((r) => r.pathLngLat.length > 0);
      }
    }

    // #6 Offline fallback: straight-line Beeline Compass Arrow mode if network/OSRM unavailable
    if (!candidates.length) {
      const straightM = Math.max(100, Math.round(haversineKm(origin.lat, origin.lng, destLat, destLng) * 1000));
      const estMs = Math.max(60000, (straightM / 1000 / 50) * 3600000);
      candidates = [{
        pathLngLat: [[origin.lng, origin.lat], [destLng, destLat]],
        cumDistM: [0, straightM],
        totalMeters: straightM,
        totalMs: estMs,
        steps: [{ instruction: `Rumbo directo a ${destLabel}`, maneuver: 'STRAIGHT', distanceMeters: straightM, endLat: destLat, endLng: destLng, vertexIdx: 1, alongM: straightM, legIndex: 0, exit: 0, ref: '', exitSign: '', isHighwayExit: false, lanes: null }]
      }];
      showFeedback('Sin conexión · Modo Beeline', 'Guía por flecha GPS directa', 'warn', 'nav');
      opts.forceBeeline = true;
    }

    // 2-Pass Smart Route Avoidance for high-risk danger zones (AMBA/KML + user security circles + medium at night)
    if (state.dangerZonesEnabled && state.avoidDangerZones && candidates.length && !opts.forceBeeline) {
      const strictNight = isStrictNightDangerActive();
      const isAvoidable = (z) => {
        if (z.sourceKind === 'user') return (z.category || 'security') === 'security';
        const c = z.cat || z.category || 'danger';
        return c === 'danger' || c === 'robbery' || (strictNight && c === 'medium');
      };
      const countHighRisk = (r) => findDangerZonesOnRoute(r.pathLngLat).filter(isAvoidable).length;

      if (candidates.length > 1) {
        const baseMs = candidates[0].totalMs || 1;
        const baseRisk = countHighRisk(candidates[0]);
        if (baseRisk > 0) {
          let bestIdx = 0;
          let bestRisk = baseRisk;
          for (let i = 1; i < candidates.length; i++) {
            const c = candidates[i];
            if ((c.totalMs || 0) <= baseMs * 1.45) {
              const rCount = countHighRisk(c);
              if (rCount < bestRisk) {
                bestRisk = rCount;
                bestIdx = i;
              }
            }
          }
          if (bestIdx > 0) {
            const promoted = candidates.splice(bestIdx, 1)[0];
            promoted.avoidedDangerCount = baseRisk - bestRisk;
            promoted.strictNightAvoided = strictNight;
            candidates.unshift(promoted);
          }
        }
      }

      const crossedPrimary = findDangerZonesOnRoute(candidates[0].pathLngLat).filter(isAvoidable);
      if (crossedPrimary.length > 0 && !state.isOffline) {
        const excludePolys = buildValhallaExcludePolygons(crossedPrimary, origin, { lat: destLat, lng: destLng }, { includeMedium: strictNight });
        if (excludePolys.length > 0) {
          const detourPayload = {
            locations: [
              origLoc,
              ...waypoints.map((w) => ({ lat: w.lat, lon: w.lng })),
              { lat: destLat, lon: destLng }
            ],
            costing: 'motorcycle',
            costing_options: { motorcycle: costMap[profile] || costMap.fast },
            exclude_polygons: excludePolys,
            directions_options: { units: 'kilometers', language: 'es-ES' }
          };
          try {
            const ctrl = new AbortController();
            const tmr = setTimeout(() => ctrl.abort(), 8000);
            const vRes = await fetch('https://valhalla1.openstreetmap.de/route', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(detourPayload),
              signal: ctrl.signal
            });
            clearTimeout(tmr);
            if (vRes.ok) {
              const vData = await vRes.json();
              if (vData?.trip?.legs?.length) {
                const detour = parseValhallaTrip(vData.trip, destLat, destLng, destLabel);
                if (detour.pathLngLat.length > 1 && detour.totalMeters <= candidates[0].totalMeters * 2.2) {
                  const detourRisk = countHighRisk(detour);
                  if (detourRisk < crossedPrimary.length) {
                    detour.avoidedDangerCount = crossedPrimary.length - detourRisk;
                    detour.strictNightAvoided = strictNight;
                    candidates.unshift(detour);
                    usedValhalla = true;
                  }
                }
              }
            }
          } catch (err) {
            console.warn('Valhalla exclude_polygons fallback:', err);
          }
        }
      }
    }

    state.candidateRoutes = candidates;
    state.selectedRouteIdx = 0;

    if (state.destMarker) {
      state.destMarker.remove();
      state.destMarker = null;
    }
    if (state.map && window.maplibregl) {
      const destEl = document.createElement('div');
      destEl.className = 'dest-map-pin';
      destEl.title = destLabel;
      state.destMarker = new maplibregl.Marker({ element: destEl, anchor: 'bottom' })
        .setLngLat([destLng, destLat])
        .addTo(state.map);
    }

    const primary = candidates[0];
    const km = (primary.totalMeters / 1000).toFixed(1);
    const adjMs = applyPaceFactor(primary.totalMs, primary.totalMeters);
    const etaStr = new Date(Date.now() + adjMs).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

    state.activeRoute = {
      steps: primary.steps,
      pathLngLat: primary.pathLngLat,
      cumDistM: primary.cumDistM,
      waypoints,
      stepIndex: 0,
      progressIdx: 0,
      spokenStage: 0,
      lastActiveDistM: primary.steps[0]?.distanceMeters || 0,
      destLatLng: { lat: destLat, lng: destLng },
      destLabel,
      totalMeters: primary.totalMeters,
      totalMs: primary.totalMs,
      etaStr,
      navStarted: Boolean(opts.autoStart),
      lastSpokenStep: -1,
      lastFinalSpokenStep: -1
    };

    const modeBase = usedValhalla ? (profileLabels[profile] || 'Moto') : (profile === 'notoll' ? 'OSM s/peaje' : 'OSM');
    $('routeModeTag').textContent = waypoints.length ? `${modeBase} · +${waypoints.length}` : modeBase;
    selectCandidateRoute(0, !opts.silentReroute);
    recordRecentDestination({ name: destLabel, address: '', lat: destLat, lng: destLng });

    $('mapSearchOverlay').classList.add('hidden');
    if (opts.autoStart) {
      $('routeFooter').classList.add('hidden');
      $('mapWeatherHud').classList.remove('shifted-up');
      $('rainRadarBar')?.classList.remove('shifted-up');
    } else {
      $('routeFooter').classList.remove('hidden');
      $('mapWeatherHud').classList.add('shifted-up');
      $('rainRadarBar')?.classList.add('shifted-up');
    }

    if (opts.forceBeeline) {
      setBeelineMode(true, false);
    }

    updateDynamicIsland();
    fetchRouteElevationProfile(primary.pathLngLat);
    if (!opts.silentReroute && !opts.forceBeeline) {
      const altTxt = candidates.length > 1 ? ` · ${candidates.length} opciones` : '';
      const avoidTxt = primary.avoidedDangerCount > 0 ? ` · Evitó ${primary.avoidedDangerCount} zona(s)` : '';
      const engTxt = profile !== 'fast' && !usedValhalla ? ' (fallback OSRM)' : '';
      showFeedback(`Ruta ${modeBase} (${km} km)`, `Llegada ${etaStr}${avoidTxt}${altTxt}${engTxt}`, 'ok', 'nav');
    }
  }

  // #16 Route Elevation Profile Sparkline via Open-Meteo Elevation API (zero API keys)
  async function fetchRouteElevationProfile(pathLngLat) {
    const wrap = $('routeElevWrap');
    const svg = $('routeElevSvg');
    const meta = $('routeElevMeta');
    if (!wrap || !svg || !meta || !Array.isArray(pathLngLat) || pathLngLat.length < 2 || state.isOffline) {
      wrap?.classList.add('hidden');
      return;
    }
    try {
      const sampleCount = Math.min(16, pathLngLat.length);
      const lats = [];
      const lngs = [];
      for (let i = 0; i < sampleCount; i++) {
        const idx = Math.min(pathLngLat.length - 1, Math.round((i / (sampleCount - 1)) * (pathLngLat.length - 1)));
        lats.push(pathLngLat[idx][1].toFixed(4));
        lngs.push(pathLngLat[idx][0].toFixed(4));
      }
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lngs.join(',')}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const elevs = Array.isArray(data.elevation) ? data.elevation.filter((v) => typeof v === 'number') : [];
      if (elevs.length < 2) return;
      if (state.activeRoute) {
        state.activeRoute.elevSamples = elevs.map((elevM, i) => ({
          alongFrac: i / (elevs.length - 1),
          elevM
        }));
        syncRouteRiskGradient();
      }

      const minE = Math.min(...elevs);
      const maxE = Math.max(...elevs);
      const span = Math.max(12, maxE - minE);
      let climb = 0;
      for (let i = 1; i < elevs.length; i++) {
        if (elevs[i] > elevs[i - 1]) climb += elevs[i] - elevs[i - 1];
      }

      const W = 180;
      const H = 24;
      const pts = elevs.map((e, i) => {
        const x = ((i / (elevs.length - 1)) * W).toFixed(1);
        const y = (H - 3 - ((e - minE) / span) * (H - 6)).toFixed(1);
        return `${x},${y}`;
      });
      const areaPts = `0,${H} ${pts.join(' ')} ${W},${H}`;
      svg.innerHTML = `
        <polygon points="${areaPts}" fill="rgba(0, 229, 255, 0.22)" />
        <polyline points="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`;
      meta.textContent = `▲ +${Math.round(climb)}m · Máx ${Math.round(maxE)}m`;
      wrap.classList.remove('hidden');
      if (state.activeRoute) {
        state.activeRoute.elevMeta = { minE, maxE, span, climb };
        renderLiveElevationStrip(state.activeRoute, state.activeRoute.lastAlongM || 0);
      }
    } catch (_) {
      wrap.classList.add('hidden');
    }
  }

  function restoreCachedRouteIfAvailable() {
    const cached = loadJson(STORAGE_KEYS.ROUTE_CACHE, null);
    if (!cached || !cached.destLatLng || !Array.isArray(cached.pathLngLat) || !cached.pathLngLat.length) return;
    if (Date.now() - (cached.ts || 0) > 6 * 3600000) return; // Expire after 6h

    state.candidateRoutes = [{
      pathLngLat: cached.pathLngLat,
      totalMeters: cached.totalMeters || 0,
      totalMs: cached.totalMs || 60000,
      steps: cached.steps || []
    }];
    state.selectedRouteIdx = 0;
    state.activeRoute = {
      steps: cached.steps || [],
      pathLngLat: cached.pathLngLat,
      waypoints: cached.waypoints || [],
      stepIndex: 0,
      destLatLng: cached.destLatLng,
      destLabel: cached.destLabel || 'Destino',
      totalMeters: cached.totalMeters || 0,
      totalMs: cached.totalMs || 60000,
      etaStr: '--:--',
      navStarted: false,
      lastSpokenStep: -1,
      lastFinalSpokenStep: -1
    };
    state.activeRouteGeoJson = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: cached.pathLngLat }, properties: {} }]
    };
    $('mapSearchOverlay')?.classList.add('hidden');
    $('routeFooter')?.classList.remove('hidden');
    $('mapWeatherHud')?.classList.add('shifted-up');
    $('rainRadarBar')?.classList.add('shifted-up');
    selectCandidateRoute(0, false);
    updateDynamicIsland();
  }

  function clearRoute(clearStorage = true) {
    state.activeRouteGeoJson = null;
    state.traveledRouteGeoJson = null;
    state.offRouteGuideGeoJson = null;
    state.offRouteReturnHint = null;
    state.altRoutesGeoJson = null;
    state.candidateRoutes = [];
    state.selectedRouteIdx = 0;
    state.routeMetaAlerts = [];
    state.sharpCurveAlert = null;
    state.downhillAlert = null;
    $('liveElevStrip')?.classList.add('hidden');
    state.offRouteCount = 0;
    state.roundaboutZoomActive = false;
    state.routeOverviewActive = false;
    closeJunctionPreview(false);
    setBeelineMode(false, false);

    if (state.map) {
      if (state.map.getSource('route-source')) {
        state.map.getSource('route-source').setData({ type: 'FeatureCollection', features: [] });
      }
      if (state.map.getSource('route-traveled-source')) {
        state.map.getSource('route-traveled-source').setData({ type: 'FeatureCollection', features: [] });
      }
      if (state.map.getSource('offroute-guide-source')) {
        state.map.getSource('offroute-guide-source').setData({ type: 'FeatureCollection', features: [] });
      }
      if (state.map.getSource('route-alt-source')) {
        state.map.getSource('route-alt-source').setData({ type: 'FeatureCollection', features: [] });
      }
    }
    if (state.destMarker) {
      state.destMarker.remove();
      state.destMarker = null;
    }
    state.activeRoute = null;
    if (clearStorage) {
      try { localStorage.removeItem(STORAGE_KEYS.ROUTE_CACHE); } catch (_) {}
    }
    stopSpeech();
    $('routeFooter')?.classList.add('hidden');
    $('routeAltRow')?.classList.add('hidden');
    $('routeMetaAlerts')?.classList.add('hidden');
    $('routeWeatherTimeline')?.classList.add('hidden');
    $('fuelPlanBanner')?.classList.add('hidden');
    state.fuelPlanMidPt = null;
    $('routeElevWrap')?.classList.add('hidden');
    $('navNextStepStrip')?.classList.add('hidden');
    $('navLanesStrip')?.classList.add('hidden');
    $('navExitSign')?.classList.add('hidden');
    $('navWaypointBar')?.classList.add('hidden');
    $('routeProgressBar')?.classList.add('hidden');
    $('routeWaypointsRow')?.classList.add('hidden');
    syncRoadRefChip('navRoadRef', '');
    $('mapSearchOverlay')?.classList.remove('hidden');
    $('mapWeatherHud')?.classList.remove('shifted-up');
    $('rainRadarBar')?.classList.remove('shifted-up');
    updateSpeedContextChip();
    updateDynamicIsland();
    if (state.mapOrientMode === 'nav3d') applyMapOrientMode('heading2d', false);
  }

  // #28 Low-Fuel (<=25%) Auto-Detour Station Suggestion
  async function checkLowFuelDetour(fuelPct, remainKm) {
    const banner = $('fuelRouteBanner');
    if (!banner) return;
    if (typeof fuelPct !== 'number' || typeof remainKm !== 'number' || Number.isNaN(fuelPct) || Number.isNaN(remainKm)) {
      const effectiveRangeKm = Math.max(40, state.fuelRangeKm / getLoadProfileMult());
      remainKm = Math.max(0, effectiveRangeKm - state.tripA.distKm);
      fuelPct = effectiveRangeKm > 0 ? Math.round((remainKm / effectiveRangeKm) * 100) : 100;
    }
    const isLow = fuelPct <= 25 || remainKm <= 45;
    if (!isLow) {
      state.fuelDetourStation = null;
      banner.classList.add('hidden');
      return;
    }
    const now = Date.now();
    if (state.fuelDetourStation) {
      banner.classList.remove('hidden');
      return;
    }
    if (state.isOffline || now - state.lastFuelSearchTime < 120000) return;
    state.lastFuelSearchTime = now;

    try {
      const c = getActiveCenter();
      const ql = `[out:json][timeout:8];(node["amenity"="fuel"](around:6000,${c.lat.toFixed(5)},${c.lng.toFixed(5)});way["amenity"="fuel"](around:6000,${c.lat.toFixed(5)},${c.lng.toFixed(5)}););out center 8;`;
      const data = await queryOverpass(ql, 8000);
      if (data && Array.isArray(data.elements) && data.elements.length) {
        const closest = data.elements
          .map((el) => {
            const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
            const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
            if (typeof lat !== 'number' || typeof lng !== 'number') return null;
            return {
              name: el.tags?.name || el.tags?.brand || 'Estación de servicio',
              lat,
              lng,
              distKm: haversineKm(c.lat, c.lng, lat, lng)
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.distKm - b.distKm)[0];

        if (closest) {
          state.fuelDetourStation = closest;
          const dStr = closest.distKm < 1 ? `${Math.round(closest.distKm * 1000)}m` : `${closest.distKm.toFixed(1)} km`;
          if ($('fuelRouteText')) $('fuelRouteText').textContent = `${closest.name} a ${dStr}`;
          banner.classList.remove('hidden');
          triggerHaptic('warn');
        }
      }
    } catch (_) {}
  }

  // #29 Auto-Calibrated Fuel Consumption Modal on Trip A Reset
  function openRefuelModal() {
    const modal = $('refuelModal');
    if (!modal) return;
    const kmStr = state.tripA.distKm.toFixed(1);
    const avgNote = state.avgKmPerL > 0 ? ` · Prom actual: ${state.avgKmPerL.toFixed(1)} km/L` : '';
    if ($('refuelSub')) $('refuelSub').textContent = `Recorriste ${kmStr} km en Trip A${avgNote}`;
    if ($('refuelLitersInput')) $('refuelLitersInput').value = '';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    syncModalInertState();
  }

  function closeRefuelModal() {
    const modal = $('refuelModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    syncModalInertState();
  }

  function applyRefuelCalibration(calibrate) {
    const dist = state.tripA.distKm;
    const liters = Number($('refuelLitersInput')?.value || 0);

    if (calibrate && liters >= 1 && dist >= 5) {
      const sampleKmPerL = dist / liters;
      const clamped = Math.max(8, Math.min(65, sampleKmPerL));
      state.avgKmPerL = state.avgKmPerL > 0 ? state.avgKmPerL * 0.6 + clamped * 0.4 : clamped;
      state.fuelRangeKm = Math.round(state.avgKmPerL * state.tankLiters);
      localStorage.setItem(STORAGE_KEYS.AVG_KMPL, state.avgKmPerL.toFixed(2));
      localStorage.setItem(STORAGE_KEYS.FUEL_RANGE, String(state.fuelRangeKm));
      showFeedback(
        `Consumo ${state.avgKmPerL.toFixed(1)} km/L`,
        `Autonomía calibrada a ${state.fuelRangeKm} km (${state.tankLiters}L)`,
        'ok',
        'fuel'
      );
    } else {
      showFeedback('Trip A reiniciado', 'Autonomía restablecida al 100%', 'ok', 'fuel');
    }

    state.tripA = { distKm: 0, movingSec: 0, maxSpeedKmh: 0 };
    state.maxSpeedKmh = 0;
    state.fuelDetourStation = null;
    $('fuelRouteBanner')?.classList.add('hidden');
    saveTrips();
    renderTelemetry();
    closeRefuelModal();
  }

  // 100% OpenStreetMap POI Search via Multi-Mirror Overpass (Nafta / Taller / Parador / Hospital)
  async function searchNearbyPOI(type) {
    const labels = {
      gas_station: 'Estaciones de servicio',
      cafe: 'Paradores y cafés',
      car_repair: 'Talleres y gomerías',
      hospital: 'Hospitales y guardias'
    };
    const badges = { gas_station: 'N', cafe: 'P', car_repair: 'T', hospital: 'H' };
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
        ? '["amenity"~"cafe|restaurant"]'
        : type === 'hospital'
        ? '["amenity"~"hospital|clinic"]'
        : '["shop"~"motorcycle_repair|car_repair|tyres|motorcycle"]';

    const ar = state.activeRoute;
    const onRoute = Boolean(ar?.pathLngLat?.length > 2 && ar.cumDistM?.length === ar.pathLngLat.length);
    let curAlongM = 0;
    if (onRoute) {
      const startIdx = Math.max(0, ar.progressIdx || 0);
      curAlongM = ar.cumDistM[startIdx] || 0;
    }

    const renderPoiResults = (list) => {
      clearPoiMarkers();
      if (list.length && state.map && window.maplibregl) {
        list.forEach((pl) => {
          const el = document.createElement('div');
          el.className = 'poi-map-pin';
          el.textContent = badges[type] || '•';
          el.title = pl.name;
          el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (state.activeRoute) addWaypointToRoute(pl);
            else computeMotoRoute({ lat: pl.lat, lng: pl.lng }, pl.name);
          });
          const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat([pl.lng, pl.lat])
            .addTo(state.map);
          state.poiMarkers.push(marker);
        });
      }
      const headingLabel = onRoute
        ? `${titleLabel} (adelante)`
        : (state.speedKmh >= 12 && Number.isFinite(state.displayHeadingDeg) ? `${titleLabel} (en tu rumbo)` : titleLabel);
      renderSearchResults(list, headingLabel);
    };

    // Offline AR pack FIRST for instant zero-Overpass fuel, hospitals & moto/tire repair (v37/v40)
    let offlineHits = [];
    if (type === 'gas_station' || type === 'hospital' || type === 'car_repair') {
      offlineHits = queryOfflinePois(type, center, onRoute ? ar : null, curAlongM);
      if (offlineHits.length >= 4 || (offlineHits.length > 0 && state.isOffline)) {
        renderPoiResults(offlineHits);
        return;
      }
      if (offlineHits.length > 0) {
        renderPoiResults(offlineHits);
      }
      if (state.isOffline) {
        renderPoiResults([]);
        return;
      }
    }

    let ql;
    if (onRoute) {
      const samplePts = [];
      for (const offsetKm of [2, 8, 16, 28]) {
        const targetM = curAlongM + offsetKm * 1000;
        if (targetM > (ar.totalMeters || 0) + 1000 && samplePts.length > 0) break;
        const foundIdx = ar.cumDistM.findIndex((d) => d >= targetM);
        const pt = ar.pathLngLat[foundIdx >= 0 ? foundIdx : ar.pathLngLat.length - 1];
        if (pt) samplePts.push(pt);
      }
      if (!samplePts.length) samplePts.push([center.lng, center.lat]);
      const parts = samplePts
        .map((p) => `node${osmTag}(around:2500,${p[1].toFixed(4)},${p[0].toFixed(4)});way${osmTag}(around:2500,${p[1].toFixed(4)},${p[0].toFixed(4)});`)
        .join('');
      ql = `[out:json][timeout:10];(${parts});out center 24;`;
    } else {
      ql = `[out:json][timeout:10];(node${osmTag}(around:6000,${center.lat.toFixed(5)},${center.lng.toFixed(5)});way${osmTag}(around:6000,${center.lat.toFixed(5)},${center.lng.toFixed(5)}););out center 14;`;
    }
    const data = await queryOverpass(ql, 9500);

    let places = offlineHits.slice();
    if (data && Array.isArray(data.elements)) {
      const mapElements = (maxDetourM) =>
        data.elements
          .map((el) => {
            const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
            const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
            if (typeof lat !== 'number' || typeof lng !== 'number') return null;
            const brand = el.tags?.brand || '';
            const rawName = el.tags?.name || brand || titleLabel;
            const displayName = type === 'gas_station' && brand && !rawName.toLowerCase().includes(brand.toLowerCase()) ? `${brand} · ${rawName}` : rawName;
            const base = {
              name: displayName,
              address: [el.tags?.['addr:street'], el.tags?.['addr:housenumber']].filter(Boolean).join(' ') || brand || 'Cerca de tu ruta',
              lat,
              lng
            };
            if (onRoute) {
              const p = projectPointToPolyline(lat, lng, ar.pathLngLat, ar.cumDistM, -1);
              const aheadM = p.alongM - curAlongM;
              if (aheadM < -80 || p.distM > maxDetourM) return null;
              const aheadKm = Math.max(0.1, aheadM / 1000).toFixed(1);
              const detourM = Math.round(p.distM);
              return {
                ...base,
                sortKey: Math.max(0, aheadM),
                address: `En ${aheadKm} km · +${detourM}m desvío`
              };
            }
            const corr = computeForwardCorridorScore(center.lat, center.lng, state.displayHeadingDeg, state.speedKmh, lat, lng);
            if (corr.hasHeading) {
              const distTxt = corr.distKm < 1 ? `${Math.round(corr.distKm * 1000)} m` : `${corr.distKm.toFixed(1)} km`;
              return {
                ...base,
                sortKey: corr.score,
                address: `${corr.isAhead ? 'Adelante' : 'Atrás'} · ${distTxt}`
              };
            }
            return { ...base, sortKey: corr.distKm };
          })
          .filter(Boolean);
      let raw = mapElements(650);
      if (onRoute && !raw.length) {
        raw = mapElements(1500);
      }

      // Deduplicate nearby identical names & merge with offline hits
      const combined = [...offlineHits, ...raw];
      const seen = new Set();
      places = combined
        .sort((a, b) => a.sortKey - b.sortKey)
        .filter((item) => {
          const key = `${item.name}_${item.lat.toFixed(3)}_${item.lng.toFixed(3)}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 6);
    }

    renderPoiResults(places);
  }

  // ---------------- THEME SYNC: NIGHT / DAY / AVIATION RED-NIGHT (#19) ----------------
  function applyTheme(theme, updateMapStyle = false) {
    const valid = theme === 'day' || theme === 'rednight' ? theme : 'night';
    state.theme = valid;
    localStorage.setItem(STORAGE_KEYS.THEME, valid);

    const applyDom = () => {
      document.body.classList.toggle('theme-day', valid === 'day');
      document.body.classList.toggle('theme-night', valid === 'night');
      document.body.classList.toggle('theme-rednight', valid === 'rednight');

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', valid === 'day' ? '#FFFFFF' : '#000000');

      const themeLbl = $('themeLabel');
      if (themeLbl) {
        themeLbl.textContent = valid === 'night' ? 'Día' : valid === 'day' ? 'Rojo' : 'Noche';
      }

      const icon = $('themeIcon');
      if (icon) {
        if (valid === 'day') {
          icon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
        } else if (valid === 'rednight') {
          icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
        } else {
          icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
        }
      }
    };

    if (updateMapStyle) runWithViewTransition(applyDom);
    else applyDom();

    if (updateMapStyle && state.map && !state.mapTypeSatellite) {
      applyMapStyle(getMapStyle());
    }
    if (state.beelineMode) {
      updateBeelineView();
    }
  }

  // ---------------- v27.0 NAVIGATION & HARDWARE HELPERS ----------------
  // #11 Toggle full remaining route overview vs 3D Look-Ahead follow
  function toggleRouteOverview() {
    const ar = state.activeRoute;
    if (!ar || !Array.isArray(ar.pathLngLat) || ar.pathLngLat.length < 2 || !state.map) return;
    state.routeOverviewActive = !state.routeOverviewActive;
    $('btnRouteOverview')?.classList.toggle('active', state.routeOverviewActive);
    if (state.routeOverviewActive) {
      state.followMoto = false;
      $('btnRecenter')?.classList.remove('active');
      const remCoords = ar.pathLngLat.slice(Math.max(0, ar.progressIdx || 0));
      const bounds = new maplibregl.LngLatBounds();
      (remCoords.length >= 2 ? remCoords : ar.pathLngLat).forEach((pt) => bounds.extend(pt));
      state.lastAppliedPaddingTop = 118;
      state.map.fitBounds(bounds, {
        padding: { top: 118, bottom: 88, left: 26, right: 56 },
        duration: state.reducedMotion ? 0 : 480
      });
      showFeedback('Vista panorámica', 'Tocá ETA o el ícono para volver a 3D', 'default', 'nav');
    } else {
      applyMapOrientMode(ar.navStarted ? 'nav3d' : 'heading2d', false);
      showFeedback('Volviendo a ruta', 'Encuadre Look-Ahead activo', 'ok', 'nav');
    }
    triggerHaptic('tap');
  }

  // #18 Critical Junctions Fly-Through & Turn List Modal
  function collectPreviewJunctions() {
    const steps = state.activeRoute?.steps || [];
    if (!steps.length) return [];
    const critical = steps.filter((s) => /ROUNDABOUT|ROTARY|FORK|RAMP|SHARP|UTURN|MERGE|ARRIVE/i.test(String(s.maneuver || '')));
    return critical.length >= 3 ? critical : steps;
  }

  function focusJunctionAt(idx) {
    const list = state.junctionList;
    if (!list.length || !state.map) return;
    state.junctionPreviewIdx = (idx + list.length) % list.length;
    const st = list[state.junctionPreviewIdx];
    const dStr = st.distanceMeters >= 1000 ? `${(st.distanceMeters / 1000).toFixed(1)} km` : `${Math.round(st.distanceMeters || 0)} m`;
    if ($('jpCounter')) $('jpCounter').textContent = `${state.junctionPreviewIdx + 1}/${list.length}`;
    if ($('jpTitle')) $('jpTitle').textContent = st.instruction;
    if ($('jpSub')) $('jpSub').textContent = [st.ref, dStr].filter(Boolean).join(' · ') || 'Cruce de ruta';
    state.followMoto = false;
    $('btnRecenter')?.classList.remove('active');
    state.map.easeTo({
      center: [st.endLng, st.endLat],
      zoom: 17.2,
      pitch: 45,
      padding: { top: 80, bottom: 60, left: 0, right: 0 },
      duration: state.reducedMotion ? 0 : 450
    });
  }

  function openJunctionPreview() {
    const list = collectPreviewJunctions();
    if (!list.length) return;
    state.junctionList = list;
    state.junctionPreviewIdx = 0;
    $('routeFooter')?.classList.add('hidden');
    $('mapWeatherHud')?.classList.add('shifted-up');
    $('rainRadarBar')?.classList.add('shifted-up');
    $('junctionPreviewBar')?.classList.remove('hidden');
    updateDynamicIsland();
    focusJunctionAt(0);
    triggerHaptic('tap');
  }

  function stepJunctionPreview(delta) {
    if (!state.junctionList.length) return;
    focusJunctionAt(state.junctionPreviewIdx + delta);
    triggerHaptic('tap');
  }

  function closeJunctionPreview(restoreView = true) {
    $('junctionPreviewBar')?.classList.add('hidden');
    state.junctionList = [];
    if (restoreView && state.activeRoute && !state.activeRoute.navStarted) {
      $('routeFooter')?.classList.remove('hidden');
      $('mapWeatherHud')?.classList.add('shifted-up');
      $('rainRadarBar')?.classList.add('shifted-up');
      updateDynamicIsland();
      if (state.map && state.activeRoute.pathLngLat?.length) {
        const bounds = new maplibregl.LngLatBounds();
        state.activeRoute.pathLngLat.forEach((pt) => bounds.extend(pt));
        state.map.fitBounds(bounds, {
          padding: { top: 118, bottom: 88, left: 30, right: 64 },
          duration: state.reducedMotion ? 0 : 420
        });
      }
    }
  }

  function openTurnListModal() {
    const modal = $('turnListModal');
    const body = $('turnListBody');
    const steps = state.activeRoute?.steps || [];
    if (!modal || !body || !steps.length) return;
    body.innerHTML = steps
      .map((s, idx) => {
        const dStr = s.distanceMeters >= 1000 ? `${(s.distanceMeters / 1000).toFixed(1)} km` : `${Math.round(s.distanceMeters || 0)} m`;
        const refTag = s.ref ? ` · ${escapeHtml(s.ref)}` : '';
        return `
          <button type="button" class="turn-list-row" data-step-idx="${idx}">
            <span class="tlr-arrow">${maneuverMiniArrow(s.maneuver)}</span>
            <span class="tlr-copy">
              <b>${escapeHtml(s.instruction)}</b>
              <span>${dStr}${refTag}</span>
            </span>
          </button>`;
      })
      .join('');
    body.querySelectorAll('[data-step-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = steps[Number(btn.dataset.stepIdx)];
        closeTurnListModal();
        if (st && state.map) {
          state.junctionList = steps;
          $('routeFooter')?.classList.add('hidden');
          $('junctionPreviewBar')?.classList.remove('hidden');
          focusJunctionAt(Number(btn.dataset.stepIdx));
        }
      });
    });
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    syncModalInertState();
  }

  function closeTurnListModal() {
    const modal = $('turnListModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    syncModalInertState();
  }

  // #15 Current Street / Highway Name in Free-Ride (offline MapLibre query -> Nominatim fallback)
  function renderCurrentRoadPill() {
    const pill = $('currentRoadPill');
    if (!pill) return;
    const show = !state.activeRoute && !state.beelineMode && !state.searchOpen && Boolean(state.currentRoadName || state.currentRoadRef || state.osmRoadMaxSpeed > 0);
    pill.classList.toggle('hidden', !show);
    if (!show) return;
    const refEl = $('crpRef');
    const nameEl = $('crpName');
    const limEl = $('crpLimit');
    if (refEl) {
      refEl.textContent = state.currentRoadRef || '';
      refEl.classList.toggle('hidden', !state.currentRoadRef);
    }
    if (nameEl) {
      nameEl.textContent = state.currentRoadName || 'Conducción libre';
    }
    if (limEl) {
      if (state.osmRoadMaxSpeed > 0) {
        const factor = state.unit === 'mph' ? 0.621371 : 1;
        limEl.textContent = String(Math.round(state.osmRoadMaxSpeed * factor));
        limEl.classList.remove('hidden');
      } else {
        limEl.classList.add('hidden');
      }
    }
  }

  async function updateCurrentRoadName() {
    const now = Date.now();
    if (now - state.lastRoadQueryAt < 3000) return;
    state.lastRoadQueryAt = now;

    const c = getActiveCenter();
    let foundName = '';
    let foundRef = '';

    if (state.map && state.map.isStyleLoaded()) {
      try {
        const pt = state.map.project([c.lng, c.lat]);
        const box = [[pt.x - 34, pt.y - 34], [pt.x + 34, pt.y + 34]];
        const feats = state.map.queryRenderedFeatures(box);
        for (const f of feats) {
          const lid = String(f.layer?.id || '').toLowerCase();
          if (/^(danger|radar|poly-draw|route|poi|rain|wind)/.test(lid)) continue;
          if (!/road|street|highway|transport|label/.test(lid)) continue;
          const p = f.properties || {};
          const nm = p.name || p['name:es'] || '';
          const rf = p.ref ? String(p.ref).split(';')[0].trim() : '';
          if (rf && !foundRef) foundRef = rf;
          if (nm && typeof nm === 'string' && nm.length >= 3 && !foundName) {
            foundName = nm;
          }
          if (foundName && foundRef) break;
        }
      } catch (_) {}
    }

    if (!foundName && !state.isOffline && (!state.lastRoadQueryPos || haversineKm(state.lastRoadQueryPos.lat, state.lastRoadQueryPos.lng, c.lat, c.lng) > 0.3)) {
      state.lastRoadQueryPos = { lat: c.lat, lng: c.lng };
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${c.lat.toFixed(5)}&lon=${c.lng.toFixed(5)}&zoom=16&accept-language=es`);
        if (res.ok) {
          const d = await res.json();
          foundName = d?.address?.road || d?.address?.suburb || d?.address?.neighbourhood || '';
        }
      } catch (_) {}
    }

    if (foundName || foundRef) {
      if (foundName) state.currentRoadName = foundName;
      if (foundRef) state.currentRoadRef = foundRef;
      renderCurrentRoadPill();
      if (state.beelineMode && !state.activeRoute) {
        updateBeelineView();
      }
    }
  }

  // ---------------- DANGER ZONES (User-marked + OSM road-risk zones) ----------------
  function buildCircleRing(lat, lng, radiusM, steps = 32) {
    const ring = [];
    const latRad = (lat * Math.PI) / 180;
    const dLat = radiusM / 111320;
    const dLng = radiusM / (111320 * Math.max(0.2, Math.cos(latRad)));
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ring.push([lng + Math.cos(a) * dLng, lat + Math.sin(a) * dLat]);
    }
    return ring;
  }

  function isNightTimeNow() {
    if (state.theme !== 'day') return true;
    const nowMs = Date.now();
    if (state.sunriseIso && state.sunsetIso) {
      const rise = new Date(state.sunriseIso).getTime();
      const set = new Date(state.sunsetIso).getTime();
      if (!Number.isNaN(rise) && !Number.isNaN(set)) {
        return nowMs < rise || nowMs >= set;
      }
    }
    const hr = new Date().getHours();
    return hr < 6 || hr >= 20;
  }

  function isSolarNightNow(duskMarginMin = 0) {
    const nowMs = Date.now();
    if (state.sunriseIso && state.sunsetIso) {
      const rise = new Date(state.sunriseIso).getTime();
      const set = new Date(state.sunsetIso).getTime();
      if (!Number.isNaN(rise) && !Number.isNaN(set)) {
        return nowMs < rise || nowMs >= set - Math.max(0, duskMarginMin) * 60000;
      }
    }
    const hr = new Date().getHours();
    return hr < 6 || hr >= 19;
  }

  function isStrictNightDangerActive() {
    return Boolean(state.strictNightDanger && isSolarNightNow(20));
  }

  function isDangerZoneActiveNow(z) {
    return !z.nightOnly || isNightTimeNow();
  }

  function getDangerCategoryLabel(cat) {
    if (cat === 'danger') return 'Zona peligrosa';
    if (cat === 'robbery') return 'Riesgo por robo';
    if (cat === 'medium') return 'Riesgo medio';
    if (cat === 'incident') return 'Robo reportado';
    if (cat === 'road') return 'Calzada / Ripio';
    if (cat === 'crossing') return 'Cruce peligroso';
    return 'Zona insegura';
  }

  function computeRingStats(ring) {
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    let sumLng = 0, sumLat = 0;
    const count = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
      ? ring.length - 1
      : ring.length;
    let perimeterM = 0;
    for (let i = 0; i < ring.length; i++) {
      const pt = ring[i];
      if (pt[0] < minLng) minLng = pt[0];
      if (pt[0] > maxLng) maxLng = pt[0];
      if (pt[1] < minLat) minLat = pt[1];
      if (pt[1] > maxLat) maxLat = pt[1];
      if (i < count) {
        sumLng += pt[0];
        sumLat += pt[1];
      }
      if (i > 0) {
        perimeterM += haversineKm(ring[i - 1][1], ring[i - 1][0], pt[1], pt[0]) * 1000;
      }
    }
    return {
      bbox: [minLng, minLat, maxLng, maxLat],
      center: count > 0 ? [sumLng / count, sumLat / count] : [0, 0],
      perimeterM
    };
  }

  function pointInRing(lng, lat, ring) {
    if (!Array.isArray(ring) || ring.length < 4) return false;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      const intersect = (yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function distanceToSegmentMeters(lat, lng, aLng, aLat, bLng, bLat) {
    const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const scaleX = 111320 * cosLat;
    const scaleY = 111320;
    const ax = (aLng - lng) * scaleX;
    const ay = (aLat - lat) * scaleY;
    const bx = (bLng - lng) * scaleX;
    const by = (bLat - lat) * scaleY;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 0 ? -(ax * dx + ay * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const px = ax + t * dx;
    const py = ay + t * dy;
    return Math.hypot(px, py);
  }

  function distanceToRingMeters(lat, lng, ring) {
    let minD = Infinity;
    for (let i = 1; i < ring.length; i++) {
      const d = distanceToSegmentMeters(lat, lng, ring[i - 1][0], ring[i - 1][1], ring[i][0], ring[i][1]);
      if (d < minD) minD = d;
    }
    return minD;
  }

  function closestPointOnRingMeters(lat, lng, ring) {
    const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const scaleX = 111320 * cosLat;
    const scaleY = 111320;
    let bestD = Infinity;
    let bestLat = lat;
    let bestLng = lng;
    for (let i = 1; i < ring.length; i++) {
      const aLng = ring[i - 1][0], aLat = ring[i - 1][1];
      const bLng = ring[i][0], bLat = ring[i][1];
      const ax = (aLng - lng) * scaleX;
      const ay = (aLat - lat) * scaleY;
      const bx = (bLng - lng) * scaleX;
      const by = (bLat - lat) * scaleY;
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      let t = lenSq > 0 ? -(ax * dx + ay * dy) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));
      const px = ax + t * dx;
      const py = ay + t * dy;
      const d = Math.hypot(px, py);
      if (d < bestD) {
        bestD = d;
        bestLng = aLng + t * (bLng - aLng);
        bestLat = aLat + t * (bLat - aLat);
      }
    }
    return { distM: bestD, lat: bestLat, lng: bestLng };
  }

  function simplifyRingForValhalla(ring, maxVerts = 24) {
    if (!Array.isArray(ring) || ring.length <= maxVerts + 1) return ring;
    let tol = 12;
    let simp = ring;
    for (let attempt = 0; attempt < 6; attempt++) {
      const cand = simplifyPolylineMeters(ring, tol);
      if (cand.length >= 4 && cand.length <= maxVerts + 1) {
        simp = cand;
        if (simp[0][0] !== simp[simp.length - 1][0] || simp[0][1] !== simp[simp.length - 1][1]) {
          simp.push([simp[0][0], simp[0][1]]);
        }
        return simp;
      }
      if (cand.length < 4) break;
      tol *= 2;
    }
    const body = ring.slice(0, ring.length - 1);
    const step = body.length / maxVerts;
    const out = [];
    for (let i = 0; i < maxVerts; i++) {
      out.push(body[Math.floor(i * step)]);
    }
    out.push([out[0][0], out[0][1]]);
    return out;
  }

  function buildLocalizedBoxRing(lat, lng, halfSizeM = 250) {
    const dLat = halfSizeM / 111320;
    const dLng = halfSizeM / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
    return [
      [lng - dLng, lat - dLat],
      [lng + dLng, lat - dLat],
      [lng + dLng, lat + dLat],
      [lng - dLng, lat + dLat],
      [lng - dLng, lat - dLat]
    ];
  }

  function buildValhallaExcludePolygons(crossedZones, origin, dest, opts = {}) {
    const includeMedium = Boolean(opts && opts.includeMedium);
    const candidates = [];
    for (const z of crossedZones) {
      const isUser = z.sourceKind === 'user';
      const cat = z.cat || z.category || 'danger';
      if (isUser && (z.category || 'security') !== 'security') continue;
      if (!isUser && cat !== 'danger' && cat !== 'robbery' && !(includeMedium && cat === 'medium')) continue;

      if (isUser) {
        if (Array.isArray(z.ring) && z.ring.length >= 4) {
          if (pointInRing(origin.lng, origin.lat, z.ring) || pointInRing(dest.lng, dest.lat, z.ring)) continue;
          const stats = computeRingStats(z.ring);
          const perim = z.perimeterM || stats.perimeterM;
          if (perim <= 4500) {
            const simp = simplifyRingForValhalla(z.ring, 24);
            candidates.push({ ring: simp, perim: computeRingStats(simp).perimeterM, priority: 1 });
          } else if (Array.isArray(z.hitPt)) {
            const [hLng, hLat] = z.hitPt;
            const box = buildLocalizedBoxRing(hLat, hLng, 250);
            if (pointInRing(origin.lng, origin.lat, box) || pointInRing(dest.lng, dest.lat, box)) continue;
            candidates.push({ ring: box, perim: 2000, priority: 1 });
          }
        } else {
          const rad = Math.max(100, Number(z.radiusM) || 500);
          if (haversineKm(origin.lat, origin.lng, z.lat, z.lng) * 1000 <= rad + 20) continue;
          if (haversineKm(dest.lat, dest.lng, z.lat, z.lng) * 1000 <= rad + 20) continue;
          const ring = buildCircleRing(z.lat, z.lng, rad, 12);
          const perim = 2 * Math.PI * rad;
          candidates.push({ ring, perim, priority: 1 });
        }
      } else if (Array.isArray(z.r) && z.r.length >= 4) {
        if (pointInRing(origin.lng, origin.lat, z.r) || pointInRing(dest.lng, dest.lat, z.r)) continue;
        const prio = cat === 'danger' ? 0 : cat === 'robbery' ? 2 : 3;
        if ((z.perimeterM || 0) <= 4500) {
          const simp = simplifyRingForValhalla(z.r, 24);
          const perim = z.perimeterM || computeRingStats(simp).perimeterM;
          candidates.push({ ring: simp, perim, priority: prio });
        } else if (Array.isArray(z.hitPt)) {
          const [hLng, hLat] = z.hitPt;
          const box = buildLocalizedBoxRing(hLat, hLng, 250);
          if (pointInRing(origin.lng, origin.lat, box) || pointInRing(dest.lng, dest.lat, box)) continue;
          candidates.push({ ring: box, perim: 2000, priority: prio });
        }
      }
    }

    candidates.sort((a, b) => a.priority - b.priority || a.perim - b.perim);
    const selected = [];
    let totalPerim = 0;
    for (const c of candidates) {
      if (totalPerim + c.perim > 9000) continue;
      selected.push(c.ring);
      totalPerim += c.perim;
    }
    return selected;
  }

  function syncDangerPackUI() {
    const counts = { danger: 0, robbery: 0, medium: 0, incident: 0 };
    (state.presetDangerZones || []).forEach((z) => {
      if (counts[z.cat] !== undefined) counts[z.cat] += 1;
    });
    const total = (state.presetDangerZones || []).length;
    const isCustom = Boolean(state.customDangerPack && Array.isArray(state.customDangerPack.zones) && state.customDangerPack.zones.length);
    if ($('dzPackTitle')) {
      $('dzPackTitle').textContent = isCustom
        ? (state.presetPackMeta?.name || 'Mapa KML / GeoJSON')
        : 'Zonas peligrosas (AMBA)';
    }
    if ($('dzPackCountBadge')) $('dzPackCountBadge').textContent = String(total);
    document.querySelectorAll('#dzCategoryToggles .dz-cat-btn').forEach((btn) => {
      const cat = btn.dataset.dzCat;
      const active = state.dangerCats?.[cat] !== false;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
      const cntEl = btn.querySelector(`[data-dz-count="${cat}"]`);
      if (cntEl) cntEl.textContent = String(counts[cat] ?? 0);
    });
  }

  function initPresetDangerPack() {
    const hasCustom = Boolean(state.customDangerPack && Array.isArray(state.customDangerPack.zones) && state.customDangerPack.zones.length);
    const rawPack = hasCustom ? state.customDangerPack : window.AMBA_DANGER_ZONES;
    const sourceKind = hasCustom ? 'kml' : 'preset';
    if (!rawPack || !Array.isArray(rawPack.zones)) {
      state.presetDangerZones = [];
      state.presetPackMeta = null;
      syncDangerPackUI();
      return;
    }
    state.presetPackMeta = rawPack.meta || { name: hasCustom ? 'Mapa importado' : 'Zonas peligrosas (AMBA)' };
    const processed = [];
    for (const z of rawPack.zones) {
      if (!z) continue;
      const cat = z.cat === 'robbery' || z.cat === 'medium' || z.cat === 'incident' ? z.cat : 'danger';
      if (cat === 'incident' && Array.isArray(z.p) && z.p.length >= 2) {
        processed.push({
          id: z.id || `pz_i_${processed.length}`,
          cat: 'incident',
          n: String(z.n || '').trim(),
          p: [Number(z.p[0]), Number(z.p[1])],
          sourceKind
        });
      } else if (Array.isArray(z.r) && z.r.length >= 4) {
        const stats = computeRingStats(z.r);
        processed.push({
          id: z.id || `pz_${cat}_${processed.length}`,
          cat,
          n: String(z.n || '').trim(),
          r: z.r,
          bbox: stats.bbox,
          center: stats.center,
          perimeterM: stats.perimeterM,
          sourceKind
        });
      }
    }
    state.presetDangerZones = processed;
    syncDangerPackUI();
  }

  function getActivePresetDangerZones() {
    return (state.presetDangerZones || []).filter((z) => state.dangerCats?.[z.cat] !== false);
  }

  function cleanImportedZoneName(raw) {
    const s = String(raw || '').trim();
    if (!s || /^(Pol[íi]gono|L[íi]nea)\s*\d*$/i.test(s)) return '';
    return s.slice(0, 64);
  }

  function closeImportedRing(pts) {
    if (!Array.isArray(pts) || pts.length < 3) return null;
    const out = pts.slice();
    if (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1]) {
      out.push([out[0][0], out[0][1]]);
    }
    return out.length >= 4 ? out : null;
  }

  function parseKmlCoordString(text) {
    const pts = [];
    String(text || '').trim().split(/\s+/).forEach((tok) => {
      const parts = tok.split(',');
      if (parts.length < 2) return;
      const lng = Math.round(Number(parts[0]) * 1e5) / 1e5;
      const lat = Math.round(Number(parts[1]) * 1e5) / 1e5;
      if (Number.isNaN(lng) || Number.isNaN(lat)) return;
      if (!pts.length || pts[pts.length - 1][0] !== lng || pts[pts.length - 1][1] !== lat) {
        pts.push([lng, lat]);
      }
    });
    return pts;
  }

  function mapImportedFolderCategory(folderName) {
    const fn = String(folderName || '').toLowerCase();
    if (fn.includes('robo') && fn.includes('riesgo')) return 'robbery';
    if (fn.includes('medio') || fn.includes('precauc') || fn.includes('amarill') || fn.includes('naranj')) return 'medium';
    if (fn === 'robos' || fn.includes('incidente')) return 'incident';
    return 'danger';
  }

  function parseKmlDangerPack(xmlText, fileName) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML KML inválido');

    const getTagLocal = (el, tag) => Array.from(el.children || []).filter((c) => c.localName === tag);
    const findFirstText = (el, tag) => {
      const hit = Array.from(el.getElementsByTagName('*')).find((n) => n.localName === tag);
      return hit ? hit.textContent || '' : '';
    };
    const docEl = doc.getElementsByTagName('*');
    const docNode = Array.from(docEl).find((n) => n.localName === 'Document') || doc.documentElement;
    const rawDocName = String(getTagLocal(docNode, 'name')[0]?.textContent || fileName || 'Mapa KML').trim();
    const docName = /^zonas\s+peligrosas\s*[-–·]/i.test(rawDocName) ? 'Zonas peligrosas (AMBA)' : rawDocName.slice(0, 48);

    const folders = getTagLocal(docNode, 'Folder');
    const containers = folders.length ? folders : [{ localName: 'Folder', children: docNode.children }];
    const zones = [];
    const counts = { danger: 0, robbery: 0, medium: 0, incident: 0 };

    const vertexSet4 = (ring) => new Set(ring.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`));

    containers.forEach((folder) => {
      const fname = folders.length ? String(getTagLocal(folder, 'name')[0]?.textContent || '').trim() : '';
      const baseCat = mapImportedFolderCategory(fname);
      const pms = getTagLocal(folder, 'Placemark');
      const polySets = [];
      const pendingLines = [];

      const collectGeom = (el, name) => {
        getTagLocal(el, 'Polygon').forEach((pg) => {
          const coordText = findFirstText(pg, 'coordinates');
          const ring = closeImportedRing(parseKmlCoordString(coordText));
          if (!ring) return;
          zones.push({ id: `kml_${baseCat}_${counts[baseCat]++}`, cat: baseCat, n: name, r: ring });
          polySets.push(vertexSet4(ring));
        });
        getTagLocal(el, 'LineString').forEach((ls) => {
          const pts = parseKmlCoordString(findFirstText(ls, 'coordinates'));
          if (pts.length >= 3) pendingLines.push({ name, pts });
        });
        getTagLocal(el, 'Point').forEach((ptEl) => {
          const pts = parseKmlCoordString(findFirstText(ptEl, 'coordinates'));
          if (pts.length) {
            zones.push({ id: `kml_i_${counts.incident++}`, cat: 'incident', n: name, p: pts[0] });
          }
        });
        getTagLocal(el, 'MultiGeometry').forEach((mg) => collectGeom(mg, name));
      };

      pms.forEach((pm) => {
        const name = cleanImportedZoneName(getTagLocal(pm, 'name')[0]?.textContent || '');
        collectGeom(pm, name);
      });

      pendingLines.forEach(({ name, pts }) => {
        const ring = closeImportedRing(pts);
        if (!ring) return;
        const lset = vertexSet4(ring);
        const isDup = polySets.some((pset) => {
          let inter = 0;
          lset.forEach((k) => { if (pset.has(k)) inter += 1; });
          const union = lset.size + pset.size - inter;
          return union > 0 && inter / union > 0.7;
        });
        if (!isDup) {
          zones.push({ id: `kml_${baseCat}_${counts[baseCat]++}`, cat: baseCat, n: name, r: ring });
          polySets.push(lset);
        }
      });
    });

    if (!zones.length) throw new Error('El KML no contiene zonas válidas');
    return { meta: { name: docName, updatedAt: new Date().toISOString(), counts }, zones };
  }

  function parseGeoJsonDangerPack(jsonText, fileName) {
    const data = JSON.parse(jsonText);
    const features = data?.type === 'FeatureCollection' && Array.isArray(data.features)
      ? data.features
      : data?.type === 'Feature'
      ? [data]
      : [];
    if (!features.length) throw new Error('GeoJSON sin features');
    const zones = [];
    const counts = { danger: 0, robbery: 0, medium: 0, incident: 0 };
    features.forEach((f) => {
      const g = f?.geometry;
      const props = f?.properties || {};
      if (!g) return;
      const name = cleanImportedZoneName(props.name || props.n || props.title || '');
      const rawCat = String(props.cat || props.category || props.folder || '').toLowerCase();
      const cat = rawCat === 'robbery' || rawCat === 'medium' || rawCat === 'incident' || rawCat === 'danger'
        ? rawCat
        : mapImportedFolderCategory(rawCat);
      if (g.type === 'Polygon' && Array.isArray(g.coordinates?.[0])) {
        const ring = closeImportedRing(g.coordinates[0].map((c) => [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5]));
        if (ring) zones.push({ id: `gj_${cat}_${counts[cat]++}`, cat, n: name, r: ring });
      } else if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates)) {
        g.coordinates.forEach((poly) => {
          const ring = closeImportedRing((poly?.[0] || []).map((c) => [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5]));
          if (ring) zones.push({ id: `gj_${cat}_${counts[cat]++}`, cat, n: name, r: ring });
        });
      } else if (g.type === 'Point' && Array.isArray(g.coordinates) && g.coordinates.length >= 2) {
        zones.push({
          id: `gj_i_${counts.incident++}`,
          cat: 'incident',
          n: name,
          p: [Math.round(g.coordinates[0] * 1e5) / 1e5, Math.round(g.coordinates[1] * 1e5) / 1e5]
        });
      }
    });
    if (!zones.length) throw new Error('El GeoJSON no contiene polígonos ni puntos válidos');
    const packName = String(fileName || 'Mapa GeoJSON').replace(/\.(geo)?json$/i, '').slice(0, 48);
    return { meta: { name: packName, updatedAt: new Date().toISOString(), counts }, zones };
  }

  function importDangerPackFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const lower = (file.name || '').toLowerCase();
        const isKml = lower.endsWith('.kml') || text.trimStart().startsWith('<?xml') || text.includes('<kml');
        const pack = isKml ? parseKmlDangerPack(text, file.name) : parseGeoJsonDangerPack(text, file.name);
        state.customDangerPack = pack;
        localStorage.setItem(STORAGE_KEYS.CUSTOM_DANGER_PACK, JSON.stringify(pack));
        initPresetDangerPack();
        syncDangerZonesLayer();
        evaluateDangerZoneProximity();
        if (state.activeRoute?.pathLngLat?.length) {
          checkRouteWeatherAndSunset(state.activeRoute.destLatLng.lat, state.activeRoute.destLatLng.lng, state.activeRoute.pathLngLat, state.activeRoute.totalMs || 0);
        }
        triggerHaptic('confirm');
        showFeedback('Mapa importado', `${pack.zones.length} zonas cargadas`, 'ok', 'check');
      } catch (err) {
        console.warn('Danger pack import error:', err);
        showFeedback('Error al importar', err?.message || 'KML o GeoJSON inválido', 'danger', 'warn');
      }
    };
    reader.readAsText(file);
  }

  function resetToDefaultDangerPack() {
    state.customDangerPack = null;
    localStorage.removeItem(STORAGE_KEYS.CUSTOM_DANGER_PACK);
    initPresetDangerPack();
    syncDangerZonesLayer();
    evaluateDangerZoneProximity();
    if (state.activeRoute?.pathLngLat?.length) {
      checkRouteWeatherAndSunset(state.activeRoute.destLatLng.lat, state.activeRoute.destLatLng.lng, state.activeRoute.pathLngLat, state.activeRoute.totalMs || 0);
    }
    triggerHaptic('confirm');
    showFeedback('Mapa base restaurado', `${state.presetDangerZones.length} zonas AMBA`, 'ok', 'check');
  }

  function buildDangerZonesGeoJson() {
    const features = [];

    // 1. Preset AMBA / KML zones by active category
    getActivePresetDangerZones().forEach((z) => {
      if (z.cat === 'incident' && Array.isArray(z.p)) {
        features.push({
          type: 'Feature',
          properties: {
            id: z.id,
            sourceKind: z.sourceKind,
            isCenter: true,
            category: 'incident',
            name: z.n || 'Robo reportado',
            customName: z.n || '',
            activeNow: true,
            label: z.n ? `ROBO · ${z.n}` : 'ROBO REPORTADO'
          },
          geometry: { type: 'Point', coordinates: z.p }
        });
      } else if (Array.isArray(z.r) && z.r.length >= 4) {
        const catLbl = getDangerCategoryLabel(z.cat);
        features.push({
          type: 'Feature',
          properties: {
            id: z.id,
            sourceKind: z.sourceKind,
            isCenter: false,
            category: z.cat,
            name: z.n || catLbl,
            customName: z.n || '',
            activeNow: true,
            label: z.n || ''
          },
          geometry: { type: 'Polygon', coordinates: [z.r] }
        });
        if (z.n && Array.isArray(z.center)) {
          features.push({
            type: 'Feature',
            properties: {
              id: z.id,
              sourceKind: z.sourceKind,
              isCenter: true,
              category: z.cat,
              name: z.n,
              customName: z.n,
              activeNow: true,
              label: z.n
            },
            geometry: { type: 'Point', coordinates: z.center }
          });
        }
      }
    });

    // 2. User-marked circular or custom polygon zones (v37)
    (state.dangerZones || []).forEach((z) => {
      if (typeof z.lat !== 'number' || typeof z.lng !== 'number') return;
      const isPoly = Array.isArray(z.ring) && z.ring.length >= 4;
      const radiusM = Math.max(100, Number(z.radiusM) || 500);
      const activeNow = isDangerZoneActiveNow(z);
      const catLbl = z.category === 'road' ? 'CALZADA' : z.category === 'crossing' ? 'CRUCE' : 'PELIGRO';
      const labelText = `${catLbl}: ${z.name || 'Zona marcada'}${z.nightOnly ? ' (Noche)' : ''}`;
      features.push({
        type: 'Feature',
        properties: {
          id: z.id,
          sourceKind: 'user',
          isCenter: false,
          category: z.category || 'security',
          name: z.name || catLbl,
          radiusM: isPoly ? 0 : radiusM,
          nightOnly: Boolean(z.nightOnly),
          activeNow,
          label: labelText
        },
        geometry: {
          type: 'Polygon',
          coordinates: [isPoly ? z.ring : buildCircleRing(z.lat, z.lng, radiusM, 32)]
        }
      });
      features.push({
        type: 'Feature',
        properties: {
          id: z.id,
          sourceKind: 'user',
          isCenter: true,
          category: z.category || 'security',
          name: z.name || catLbl,
          activeNow,
          label: labelText
        },
        geometry: {
          type: 'Point',
          coordinates: [z.lng, z.lat]
        }
      });
    });

    // 3. Subtle OSM road-risk zones (unpaved / level crossings from cached radars)
    const seenCells = new Set();
    let osmCount = 0;
    for (const item of state.radars || []) {
      if (osmCount >= 20) break;
      if (item.type !== 'unpaved' && item.type !== 'rail') continue;
      const cell = `${item.type}_${Math.round(item.lat * 400)}_${Math.round(item.lng * 400)}`;
      if (seenCells.has(cell)) continue;
      seenCells.add(cell);
      osmCount++;
      features.push({
        type: 'Feature',
        properties: {
          id: `osm_dz_${item.id}`,
          sourceKind: 'osm-road',
          category: 'road',
          name: item.type === 'rail' ? 'Paso a nivel' : 'Ripio / Calzada',
          radiusM: 110,
          nightOnly: false,
          activeNow: true,
          label: item.type === 'rail' ? 'PASO A NIVEL' : 'RIPIO · OSM'
        },
        geometry: {
          type: 'Polygon',
          coordinates: [buildCircleRing(item.lat, item.lng, 110, 20)]
        }
      });
    }
    return { type: 'FeatureCollection', features };
  }

  function saveDangerZones() {
    try {
      localStorage.setItem(STORAGE_KEYS.DANGER_ZONES, JSON.stringify(state.dangerZones));
    } catch (_) {}
  }

  function syncDangerZonesLayer() {
    const map = state.map;
    if (!map || !map.isStyleLoaded()) return;
    if (!map.getSource('danger-zones-source')) {
      ensureCustomMapLayers();
      return;
    }
    map.getSource('danger-zones-source').setData(buildDangerZonesGeoJson());
    const vis = state.dangerZonesEnabled ? 'visible' : 'none';
    [
      'danger-zones-fill',
      'danger-zones-outline-solid',
      'danger-zones-outline-dashed',
      'danger-incidents-circle',
      'danger-zones-label',
      'danger-zones-preset-label'
    ].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
    });
    syncRouteRiskGradient();
  }

  function setDangerZonesEnabled(enabled, notify = true) {
    state.dangerZonesEnabled = Boolean(enabled);
    localStorage.setItem(STORAGE_KEYS.DANGER_ZONES_ENABLED, String(state.dangerZonesEnabled));
    $('btnDangerZones')?.classList.toggle('active', state.dangerZonesEnabled);
    if ($('dangerZonesToggle')) $('dangerZonesToggle').checked = state.dangerZonesEnabled;
    syncDangerZonesLayer();
    if (!state.dangerZonesEnabled) {
      state.activeDangerZoneAlert = null;
      updateDynamicIsland();
    } else {
      evaluateDangerZoneProximity();
    }
    if (notify) {
      const totalCount = getActivePresetDangerZones().length + (state.dangerZones || []).length;
      showFeedback(
        state.dangerZonesEnabled ? 'Zonas peligrosas activas' : 'Zonas peligrosas ocultas',
        `${totalCount} zona(s) cargada(s)`,
        state.dangerZonesEnabled ? 'warn' : 'default',
        'dangerZone'
      );
    }
  }

  function findDangerZonesOnRoute(pathLngLat) {
    if (!state.dangerZonesEnabled || !Array.isArray(pathLngLat) || pathLngLat.length < 2) return [];

    // Sample points every ~120m (including start & end), capped at ~450 samples
    const sampled = [pathLngLat[0]];
    let accM = 0;
    for (let i = 1; i < pathLngLat.length - 1; i++) {
      accM += haversineKm(pathLngLat[i - 1][1], pathLngLat[i - 1][0], pathLngLat[i][1], pathLngLat[i][0]) * 1000;
      if (accM >= 120) {
        sampled.push(pathLngLat[i]);
        accM = 0;
      }
    }
    sampled.push(pathLngLat[pathLngLat.length - 1]);
    const finalSamples = sampled.length > 450
      ? sampled.filter((_, idx) => idx === 0 || idx === sampled.length - 1 || idx % Math.ceil(sampled.length / 450) === 0)
      : sampled;

    let rMinLng = Infinity, rMaxLng = -Infinity, rMinLat = Infinity, rMaxLat = -Infinity;
    for (const pt of finalSamples) {
      if (pt[0] < rMinLng) rMinLng = pt[0];
      if (pt[0] > rMaxLng) rMaxLng = pt[0];
      if (pt[1] < rMinLat) rMinLat = pt[1];
      if (pt[1] > rMaxLat) rMaxLat = pt[1];
    }

    const crossed = [];

    // User circular or custom polygon zones (v37)
    for (const z of state.dangerZones || []) {
      if (!isDangerZoneActiveNow(z)) continue;
      if (Array.isArray(z.ring) && z.ring.length >= 4) {
        const bbox = z.bbox || computeRingStats(z.ring).bbox;
        const [bMinLng, bMinLat, bMaxLng, bMaxLat] = bbox;
        if (bMaxLng < rMinLng || bMinLng > rMaxLng || bMaxLat < rMinLat || bMinLat > rMaxLat) continue;
        const hits = [];
        for (const pt of finalSamples) {
          if (pt[0] < bMinLng || pt[0] > bMaxLng || pt[1] < bMinLat || pt[1] > bMaxLat) continue;
          if (pointInRing(pt[0], pt[1], z.ring)) hits.push(pt);
        }
        if (hits.length) {
          crossed.push({ ...z, sourceKind: 'user', cat: z.category === 'security' ? 'danger' : z.category, hitPt: hits[Math.floor(hits.length / 2)] });
        }
        continue;
      }
      const rad = Math.max(100, Number(z.radiusM) || 500);
      for (const pt of finalSamples) {
        if (haversineKm(pt[1], pt[0], z.lat, z.lng) * 1000 <= rad) {
          crossed.push({ ...z, sourceKind: 'user', cat: z.category === 'security' ? 'danger' : z.category, hitPt: pt });
          break;
        }
      }
    }

    // Active preset polygons (danger, robbery, medium)
    for (const z of getActivePresetDangerZones()) {
      if (z.cat === 'incident' || !Array.isArray(z.r) || !z.bbox) continue;
      const [bMinLng, bMinLat, bMaxLng, bMaxLat] = z.bbox;
      if (bMaxLng < rMinLng || bMinLng > rMaxLng || bMaxLat < rMinLat || bMinLat > rMaxLat) continue;
      const hits = [];
      for (const pt of finalSamples) {
        if (pt[0] < bMinLng || pt[0] > bMaxLng || pt[1] < bMinLat || pt[1] > bMaxLat) continue;
        if (pointInRing(pt[0], pt[1], z.r)) {
          hits.push(pt);
        }
      }
      if (hits.length) {
        crossed.push({ ...z, hitPt: hits[Math.floor(hits.length / 2)] });
      }
    }

    const severityRank = (z) => {
      if (z.sourceKind === 'user' && (z.category || 'security') === 'security') return 1;
      const c = z.cat || z.category;
      if (c === 'danger') return 0;
      if (c === 'robbery') return 2;
      if (c === 'medium') return 3;
      if (c === 'crossing') return 4;
      return 5;
    };
    crossed.sort((a, b) => severityRank(a) - severityRank(b));
    return crossed;
  }

  function evaluateDangerZoneProximity() {
    if (!state.dangerZonesEnabled || state.lat === null || state.lng === null) {
      if (state.activeDangerZoneAlert) {
        state.activeDangerZoneAlert = null;
        updateDynamicIsland();
      }
      return;
    }

    let best = null;
    const consider = (cand) => {
      if (!best || cand.rank < best.rank || (cand.rank === best.rank && cand.distM < best.distM)) {
        best = cand;
      }
    };

    const genericUserRe = /^(Zona insegura|Calzada \/ Ripio|Cruce peligroso|Zona marcada)$/i;
    const strictNight = isStrictNightDangerActive();
    const minApproachKmh = strictNight ? 6 : 10;
    const isRidingAway = (dM, tLat, tLng) =>
      dM > 160 &&
      state.speedKmh >= 15 &&
      Number.isFinite(state.displayHeadingDeg) &&
      Math.abs(shortestAngleDelta(state.displayHeadingDeg, bearingDeg(state.lat, state.lng, tLat, tLng))) > 105;

    // 1. User circular or custom polygon zones (v37/v40)
    const userPadDeg = strictNight ? 0.007 : 0.004;
    for (const z of state.dangerZones || []) {
      if (!isDangerZoneActiveNow(z)) continue;
      if (Array.isArray(z.ring) && z.ring.length >= 4) {
        const bbox = z.bbox || computeRingStats(z.ring).bbox;
        const [minLng, minLat, maxLng, maxLat] = bbox;
        if (state.lng < minLng - userPadDeg || state.lng > maxLng + userPadDeg || state.lat < minLat - userPadDeg || state.lat > maxLat + userPadDeg) {
          continue;
        }
        const inside = pointInRing(state.lng, state.lat, z.ring);
        const approachMarginM = strictNight ? 500 : 300;
        const cp = inside ? { distM: 0, lat: state.lat, lng: state.lng } : closestPointOnRingMeters(state.lat, state.lng, z.ring);
        const edgeDistM = cp.distM;
        const approaching = !inside && edgeDistM <= approachMarginM && state.speedKmh >= minApproachKmh && !isRidingAway(edgeDistM, cp.lat, cp.lng);
        if (inside || approaching) {
          const cleanName = z.name && !genericUserRe.test(String(z.name).trim()) ? String(z.name).trim() : '';
          consider({
            id: z.id,
            cat: z.category || 'security',
            customName: cleanName,
            distM: Math.max(0, edgeDistM),
            inside,
            rank: inside ? 0 : 1,
            level: inside ? 'danger' : 'warn',
            cooldownMs: 300000
          });
        }
        continue;
      }
      const rad = Math.max(100, Number(z.radiusM) || 500);
      const distM = haversineKm(state.lat, state.lng, z.lat, z.lng) * 1000;
      const inside = distM <= rad;
      const edgeDistM = Math.max(0, distM - rad);
      const approachMarginM = strictNight ? 550 : 350;
      const approaching = !inside && edgeDistM <= approachMarginM && state.speedKmh >= minApproachKmh && !isRidingAway(edgeDistM, z.lat, z.lng);
      if (inside || approaching) {
        const cleanName = z.name && !genericUserRe.test(String(z.name).trim()) ? String(z.name).trim() : '';
        consider({
          id: z.id,
          cat: z.category || 'security',
          customName: cleanName,
          distM: inside ? 0 : edgeDistM,
          inside,
          rank: inside ? 0 : 1,
          level: inside ? 'danger' : 'warn',
          cooldownMs: 300000
        });
      }
    }

    // 2. Active preset polygons and incident dots
    const padDeg = strictNight ? 0.007 : 0.004;
    for (const z of getActivePresetDangerZones()) {
      if (z.cat === 'incident' && Array.isArray(z.p)) {
        const distM = haversineKm(state.lat, state.lng, z.p[1], z.p[0]) * 1000;
        const incRangeM = strictNight ? 350 : 250;
        const incSilentM = strictNight ? 200 : 150;
        if (distM <= incRangeM) {
          consider({
            id: z.id,
            cat: 'incident',
            customName: z.n || '',
            distM,
            inside: false,
            rank: 4,
            level: 'warn',
            silentVoice: distM >= incSilentM,
            cooldownMs: 300000
          });
        }
        continue;
      }
      if (!z.bbox || !Array.isArray(z.r)) continue;
      const [minLng, minLat, maxLng, maxLat] = z.bbox;
      if (state.lng < minLng - padDeg || state.lng > maxLng + padDeg || state.lat < minLat - padDeg || state.lat > maxLat + padDeg) {
        continue;
      }
      const inside = pointInRing(state.lng, state.lat, z.r);
      if (inside) {
        const isMed = z.cat === 'medium';
        consider({
          id: z.id,
          cat: z.cat,
          customName: z.n || '',
          distM: 0,
          inside: true,
          rank: isMed ? (strictNight ? 2 : 3) : 0,
          level: isMed && !strictNight ? 'warn' : 'danger',
          cooldownMs: isMed ? (strictNight ? 450000 : 900000) : 300000
        });
      } else if (state.speedKmh >= minApproachKmh) {
        const cp = closestPointOnRingMeters(state.lat, state.lng, z.r);
        const edgeDistM = cp.distM;
        if (isRidingAway(edgeDistM, cp.lat, cp.lng)) continue;
        if (z.cat === 'medium') {
          if (strictNight && edgeDistM <= 300) {
            consider({
              id: z.id,
              cat: 'medium',
              customName: z.n || '',
              distM: edgeDistM,
              inside: false,
              rank: 2,
              level: 'warn',
              cooldownMs: 600000
            });
          }
        } else {
          const approachM = z.cat === 'robbery'
            ? (strictNight ? 500 : 300)
            : (strictNight ? 450 : 300);
          if (edgeDistM <= approachM) {
            consider({
              id: z.id,
              cat: z.cat,
              customName: z.n || '',
              distM: edgeDistM,
              inside: false,
              rank: 1,
              level: 'warn',
              cooldownMs: 300000
            });
          }
        }
      }
    }

    if (!best) {
      if (state.activeDangerZoneAlert) {
        state.activeDangerZoneAlert = null;
        updateDynamicIsland();
      }
      return;
    }

    const rounded = Math.max(20, Math.round(best.distM / 10) * 10);
    const catUpper = best.cat === 'robbery'
      ? 'RIESGO ROBO'
      : best.cat === 'medium'
      ? 'RIESGO MEDIO'
      : best.cat === 'incident'
      ? 'ROBO'
      : best.cat === 'road'
      ? 'CALZADA'
      : best.cat === 'crossing'
      ? 'CRUCE'
      : 'ZONA PELIGROSA';

    const compactText = best.inside
      ? catUpper
      : best.cat === 'incident' && rounded < 40
      ? catUpper
      : `${catUpper} ${rounded}m`;
    const wideBannerText = best.inside
      ? (best.customName ? `${catUpper} · ${best.customName}` : catUpper)
      : (best.customName ? `${catUpper} ${rounded}m · ${best.customName}` : `${catUpper} ${rounded}m`);

    state.activeDangerZoneAlert = {
      id: best.id,
      level: best.level,
      text: compactText,
      bannerText: wideBannerText,
      maxspeed: 0
    };
    updateDynamicIsland();

    if (!best.silentVoice && canSpeakCategory('danger')) {
      const now = Date.now();
      const lastSpoken = state.dangerZoneSpokenAt[best.id] || 0;
      if (now - lastSpoken > best.cooldownMs && (best.inside || state.speedKmh >= 15)) {
        state.dangerZoneSpokenAt[best.id] = now;
        triggerHaptic(best.level === 'danger' ? 'danger' : 'warn');
        const catSpoken = best.cat === 'robbery'
          ? 'zona de riesgo por robo'
          : best.cat === 'medium'
          ? 'zona de riesgo medio'
          : best.cat === 'incident'
          ? 'punto de robo reportado'
          : best.cat === 'road'
          ? 'calzada peligrosa'
          : best.cat === 'crossing'
          ? 'cruce peligroso'
          : 'zona peligrosa';
        const nameSuffix = best.customName ? ` ${best.customName}` : '';
        const speech = best.inside
          ? `Precaución, ${catSpoken}${nameSuffix}.`
          : `Atención, ${catSpoken}${nameSuffix} a ${rounded} metros.`;
        speakSpanish(speech, 'danger');
      }
    }
  }

  let dzSelectedCat = 'security';
  let dzSelectedRadius = 500;

  function syncDangerZoneModalChips() {
    document.querySelectorAll('#dzCategoryRow .dz-chip').forEach((b) => b.classList.toggle('active', b.dataset.cat === dzSelectedCat));
    document.querySelectorAll('#dzRadiusRow .dz-chip').forEach((b) => b.classList.toggle('active', Number(b.dataset.radius) === dzSelectedRadius));
  }

  // ---------------- INTERACTIVE POLYGON / CIRCLE DRAWING ENGINE (v37/v40) ----------------
  function buildPolyDrawGeoJson() {
    if (state.polyDrawMode === 'circle') {
      const features = [];
      const ctr = state.polyDrawCircleCenter;
      if (Array.isArray(ctr) && ctr.length >= 2) {
        const ring = buildCircleRing(ctr[1], ctr[0], state.polyDrawCircleRadiusM || 500, 32);
        features.push({
          type: 'Feature',
          properties: {},
          geometry: { type: 'Polygon', coordinates: [ring] }
        });
        features.push({
          type: 'Feature',
          properties: { idx: 0 },
          geometry: { type: 'Point', coordinates: ctr }
        });
      }
      return { type: 'FeatureCollection', features };
    }
    const pts = state.polyDrawPoints || [];
    const features = [];
    if (pts.length >= 3) {
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [[...pts, pts[0]]] }
      });
    } else if (pts.length === 2) {
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: pts }
      });
    }
    pts.forEach((p, idx) => {
      features.push({
        type: 'Feature',
        properties: { idx },
        geometry: { type: 'Point', coordinates: p }
      });
    });
    return { type: 'FeatureCollection', features };
  }

  function syncPolyDrawLayer() {
    const map = state.map;
    if (!map || !map.getSource('poly-draw-source')) return;
    map.getSource('poly-draw-source').setData(buildPolyDrawGeoJson());
  }

  function syncPolyDrawUI() {
    const isCircle = state.polyDrawMode === 'circle';
    const titleEl = $('polyDrawTitle');
    const countEl = $('polyDrawCount');
    const modeBtn = $('btnPolyMode');
    const radRow = $('polyRadiusRow');
    const undoBtn = $('btnPolyUndo');
    const finishBtn = $('btnPolyFinish');

    if (titleEl) titleEl.textContent = isCircle ? 'Zona circular' : 'Dibujar zona';
    if (modeBtn) {
      modeBtn.textContent = isCircle ? 'Polígono' : 'Círculo';
      modeBtn.classList.toggle('active', isCircle);
      modeBtn.setAttribute('aria-pressed', String(isCircle));
    }
    radRow?.classList.toggle('hidden', !isCircle);
    undoBtn?.classList.toggle('hidden', isCircle);

    if (isCircle) {
      const r = state.polyDrawCircleRadiusM || 500;
      const rTxt = r >= 1000 ? `${r / 1000} km` : `${r} m`;
      document.querySelectorAll('#polyRadiusRow .pdb-rad-btn').forEach((btn) => {
        const active = Number(btn.dataset.radius) === r;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
      if (countEl) {
        countEl.textContent = state.polyDrawCircleCenter
          ? `Radio ${rTxt} · 1 toque mueve`
          : `Tocá mapa · Radio ${rTxt}`;
      }
      if (finishBtn) finishBtn.disabled = !state.polyDrawCircleCenter;
      return;
    }

    const count = (state.polyDrawPoints || []).length;
    if (countEl) {
      if (count === 0) countEl.textContent = '0 pts · Mín. 3';
      else if (count < 3) countEl.textContent = `${count} ${count === 1 ? 'pto' : 'pts'} · Faltan ${3 - count}`;
      else {
        const ring = [...state.polyDrawPoints, state.polyDrawPoints[0]];
        const perim = Math.round(computeRingStats(ring).perimeterM);
        countEl.textContent = `${count} pts · ~${perim >= 1000 ? `${(perim / 1000).toFixed(1)} km` : `${perim} m`}`;
      }
    }
    if (undoBtn) undoBtn.disabled = count === 0;
    if (finishBtn) finishBtn.disabled = count < 3;
  }

  function setPolyDrawMode(mode) {
    const next = mode === 'circle' ? 'circle' : 'polygon';
    state.polyDrawMode = next;
    if (next === 'circle' && !state.polyDrawCircleCenter) {
      if (state.polyDrawPoints?.length) {
        state.polyDrawCircleCenter = [...state.polyDrawPoints[0]];
      } else {
        const c = getActiveCenter();
        if (c && typeof c.lng === 'number' && typeof c.lat === 'number') {
          state.polyDrawCircleCenter = [Number(c.lng.toFixed(6)), Number(c.lat.toFixed(6))];
        }
      }
    }
    syncPolyDrawUI();
    syncPolyDrawLayer();
    triggerHaptic('tap');
  }

  function setPolyDrawCircleRadius(radiusM) {
    const valid = [250, 500, 1000, 2000].includes(radiusM) ? radiusM : 500;
    state.polyDrawCircleRadiusM = valid;
    syncPolyDrawUI();
    syncPolyDrawLayer();
    triggerHaptic('tap');
  }

  function startPolyDraw(seedPt = null) {
    hideLongPressMenu();
    closeSettingsModal(false);
    closeDangerZoneModal();
    if (state.beelineMode) setBeelineMode(false);
    if (!state.dangerZonesEnabled) {
      state.dangerZonesEnabled = true;
      localStorage.setItem(STORAGE_KEYS.DANGER_ZONES_ENABLED, 'true');
      $('btnDangerZones')?.classList.add('active');
      syncDangerZonesLayer();
    }
    const seeded = seedPt && typeof seedPt.lng === 'number' && typeof seedPt.lat === 'number'
      ? [Number(seedPt.lng.toFixed(6)), Number(seedPt.lat.toFixed(6))]
      : null;
    state.polyDrawActive = true;
    state.polyDrawMode = 'polygon';
    state.polyDrawPoints = seeded ? [seeded] : [];
    state.polyDrawCircleCenter = seeded ? [...seeded] : null;
    state.polyDrawCircleRadiusM = dzSelectedRadius || 500;
    state.pendingDangerRing = null;
    document.body.classList.add('poly-draw-active');
    $('polyDrawBar')?.classList.remove('hidden');
    syncPolyDrawUI();
    syncPolyDrawLayer();
    triggerHaptic('tap');
    showFeedback('Modo polígono', 'Tocá el mapa o cambiá a Círculo', 'default', 'dangerZone');
  }

  function addPolyDrawVertex(lngLat) {
    if (!state.polyDrawActive || !lngLat) return;
    if (state.polyDrawMode === 'circle') {
      state.polyDrawCircleCenter = [Number(lngLat.lng.toFixed(6)), Number(lngLat.lat.toFixed(6))];
      syncPolyDrawUI();
      syncPolyDrawLayer();
      triggerHaptic('tap');
      return;
    }
    if ((state.polyDrawPoints || []).length >= 24) {
      showFeedback('Límite alcanzado', 'Máximo 24 vértices por zona', 'warn', 'warn');
      return;
    }
    state.polyDrawPoints.push([Number(lngLat.lng.toFixed(6)), Number(lngLat.lat.toFixed(6))]);
    syncPolyDrawUI();
    syncPolyDrawLayer();
    triggerHaptic('tap');
  }

  function undoPolyDrawVertex() {
    if (!state.polyDrawActive || state.polyDrawMode === 'circle' || !state.polyDrawPoints.length) return;
    state.polyDrawPoints.pop();
    syncPolyDrawUI();
    syncPolyDrawLayer();
    triggerHaptic('tap');
  }

  function cancelPolyDraw() {
    state.polyDrawActive = false;
    state.polyDrawMode = 'polygon';
    state.polyDrawPoints = [];
    state.polyDrawCircleCenter = null;
    document.body.classList.remove('poly-draw-active');
    $('polyDrawBar')?.classList.add('hidden');
    syncPolyDrawLayer();
  }

  function finishPolyDraw() {
    if (state.polyDrawMode === 'circle') {
      if (!state.polyDrawCircleCenter) {
        showFeedback('Falta centro', 'Tocá el mapa para ubicar el círculo', 'warn', 'warn');
        return;
      }
      const [centerLng, centerLat] = state.polyDrawCircleCenter;
      const chosenRadius = state.polyDrawCircleRadiusM || 500;
      cancelPolyDraw();
      state.pendingDangerRing = null;
      openDangerZoneModal(centerLat, centerLng, '', null);
      dzSelectedRadius = chosenRadius;
      syncDangerZoneModalChips();
      triggerHaptic('confirm');
      return;
    }
    const pts = state.polyDrawPoints || [];
    if (pts.length < 3) {
      showFeedback('Faltan puntos', 'Marcá al menos 3 vértices en el mapa', 'warn', 'warn');
      return;
    }
    const ring = [...pts, pts[0]];
    const stats = computeRingStats(ring);
    let sumLng = 0;
    let sumLat = 0;
    for (const p of pts) {
      sumLng += p[0];
      sumLat += p[1];
    }
    const centerLng = sumLng / pts.length;
    const centerLat = sumLat / pts.length;
    const pendingRing = {
      ring,
      bbox: stats.bbox,
      perimeterM: Math.round(stats.perimeterM),
      vertices: pts.length
    };
    cancelPolyDraw();
    state.pendingDangerRing = pendingRing;
    openDangerZoneModal(centerLat, centerLng, '', null);
    triggerHaptic('confirm');
  }

  function openDangerZoneModal(lat, lng, defaultName = '', existing = null) {
    state.pendingDangerLatLng = { lat, lng };
    state.editingDangerZoneId = existing ? existing.id : null;
    if (existing) {
      state.pendingDangerRing = Array.isArray(existing.ring) && existing.ring.length >= 4
        ? {
            ring: existing.ring,
            bbox: existing.bbox || computeRingStats(existing.ring).bbox,
            perimeterM: Math.round(existing.perimeterM || computeRingStats(existing.ring).perimeterM),
            vertices: existing.ring.length - 1
          }
        : null;
    }
    dzSelectedCat = existing?.category || 'security';
    dzSelectedRadius = Number(existing?.radiusM) || 500;
    const isPoly = Boolean(state.pendingDangerRing);
    if ($('dangerZoneTitle')) $('dangerZoneTitle').textContent = existing ? 'Editar zona peligrosa' : isPoly ? 'Guardar polígono' : 'Marcar zona peligrosa';
    if ($('dzNameInput')) $('dzNameInput').value = existing ? existing.name : (defaultName && !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(defaultName) ? defaultName : '');
    if ($('dzNightOnlyToggle')) $('dzNightOnlyToggle').checked = Boolean(existing?.nightOnly);
    $('dzRadiusSection')?.classList.toggle('hidden', isPoly);
    const polySum = $('dzPolySummary');
    if (polySum) {
      if (isPoly) {
        const pm = state.pendingDangerRing.perimeterM;
        const pTxt = pm >= 1000 ? `${(pm / 1000).toFixed(1)} km` : `${pm} m`;
        polySum.textContent = `Polígono exacto · ${state.pendingDangerRing.vertices} vértices · perímetro ~${pTxt}`;
        polySum.classList.remove('hidden');
      } else {
        polySum.classList.add('hidden');
      }
    }
    $('dzDeleteExistingBtn')?.classList.toggle('hidden', !existing);
    syncDangerZoneModalChips();
    const modal = $('dangerZoneModal');
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    syncModalInertState();
  }

  function closeDangerZoneModal() {
    const modal = $('dangerZoneModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    state.editingDangerZoneId = null;
    state.pendingDangerLatLng = null;
    state.pendingDangerRing = null;
    syncModalInertState();
  }

  function saveDangerZoneFromModal() {
    if (!state.pendingDangerLatLng) return;
    const catName = dzSelectedCat === 'road' ? 'Calzada / Ripio' : dzSelectedCat === 'crossing' ? 'Cruce peligroso' : 'Zona insegura';
    const rawName = ($('dzNameInput')?.value || '').trim();
    const name = rawName || catName;
    const nightOnly = Boolean($('dzNightOnlyToggle')?.checked);
    const polyMeta = state.pendingDangerRing;

    if (state.editingDangerZoneId) {
      const idx = state.dangerZones.findIndex((z) => z.id === state.editingDangerZoneId);
      if (idx >= 0) {
        const updated = {
          ...state.dangerZones[idx],
          name,
          category: dzSelectedCat,
          radiusM: polyMeta ? 0 : dzSelectedRadius,
          nightOnly
        };
        if (polyMeta) {
          updated.ring = polyMeta.ring;
          updated.bbox = polyMeta.bbox;
          updated.perimeterM = polyMeta.perimeterM;
        }
        state.dangerZones[idx] = updated;
      }
    } else {
      const zoneObj = {
        id: `dz_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name,
        category: dzSelectedCat,
        radiusM: polyMeta ? 0 : dzSelectedRadius,
        nightOnly,
        lat: state.pendingDangerLatLng.lat,
        lng: state.pendingDangerLatLng.lng,
        createdAt: Date.now()
      };
      if (polyMeta) {
        zoneObj.ring = polyMeta.ring;
        zoneObj.bbox = polyMeta.bbox;
        zoneObj.perimeterM = polyMeta.perimeterM;
      }
      state.dangerZones.push(zoneObj);
    }
    saveDangerZones();
    if (!state.dangerZonesEnabled) {
      state.dangerZonesEnabled = true;
      localStorage.setItem(STORAGE_KEYS.DANGER_ZONES_ENABLED, 'true');
      $('btnDangerZones')?.classList.add('active');
    }
    syncDangerZonesLayer();
    renderDangerZonesSettingsList();
    evaluateDangerZoneProximity();
    if (state.activeRoute?.pathLngLat?.length) {
      checkRouteWeatherAndSunset(state.activeRoute.destLatLng.lat, state.activeRoute.destLatLng.lng, state.activeRoute.pathLngLat, state.activeRoute.totalMs || 0);
    }
    const toastMeta = polyMeta
      ? `Polígono · ${polyMeta.vertices} pts`
      : dzSelectedRadius >= 1000 ? `${dzSelectedRadius / 1000} km` : `${dzSelectedRadius} m`;
    closeDangerZoneModal();
    triggerHaptic('confirm');
    showFeedback('Zona peligrosa guardada', `${name} · ${toastMeta}`, 'warn', 'dangerZone');
  }

  function deleteDangerZone(id) {
    state.dangerZones = state.dangerZones.filter((z) => z.id !== id);
    saveDangerZones();
    syncDangerZonesLayer();
    renderDangerZonesSettingsList();
    if (state.activeDangerZoneAlert?.id === id) {
      state.activeDangerZoneAlert = null;
      updateDynamicIsland();
    }
    showFeedback('Zona eliminada', 'Actualizado en el mapa', 'default', 'check');
  }

  function renderDangerZonesSettingsList() {
    syncDangerPackUI();
    const badge = $('dzCountBadge');
    const list = $('dzManageList');
    if (badge) badge.textContent = String(state.dangerZones.length);
    if (!list) return;
    if (!state.dangerZones.length) {
      list.innerHTML = '<small class="help-text">Mantené presionado el mapa o tocá "+ Dibujar polígono".</small>';
      return;
    }
    list.innerHTML = state.dangerZones
      .map((z) => {
        const isPoly = Array.isArray(z.ring) && z.ring.length >= 4;
        const sizeLbl = isPoly
          ? `Polígono · ${z.ring.length - 1} pts`
          : z.radiusM >= 1000 ? `${(z.radiusM / 1000).toFixed(z.radiusM % 1000 ? 1 : 0)} km` : `${z.radiusM} m`;
        const catLbl = z.category === 'road' ? 'Calzada' : z.category === 'crossing' ? 'Cruce' : 'Inseguridad';
        return `<div class="dz-manage-row">
          <div class="dz-manage-meta"><b>${escapeHtml(z.name || catLbl)}</b><span>${catLbl} · ${sizeLbl}${z.nightOnly ? ' · Noche' : ''}</span></div>
          <button type="button" class="dz-del-btn" data-dz-del="${escapeHtml(z.id)}" aria-label="Eliminar zona">${ICONS.trash}</button>
        </div>`;
      })
      .join('');
  }

  // #9 Long-Press on Map Action Menu
  function hideLongPressMenu() {
    $('mapLongPressMenu')?.classList.add('hidden');
    state.longPressTarget = null;
    if (state.lpMarker) {
      state.lpMarker.remove();
      state.lpMarker = null;
    }
  }

  async function showLongPressMenu(clientX, clientY, lngLat) {
    if (state.rainLocked || state.beelineMode || state.polyDrawActive || !lngLat) return;
    const menu = $('mapLongPressMenu');
    const zone = document.querySelector('.map-zone');
    if (!menu || !zone) return;

    const coordLabel = `${lngLat.lat.toFixed(4)}, ${lngLat.lng.toFixed(4)}`;
    state.longPressTarget = { lat: lngLat.lat, lng: lngLat.lng, name: coordLabel };
    if ($('lpTitle')) $('lpTitle').textContent = coordLabel;
    $('btnLpStop')?.classList.toggle('hidden', !state.activeRoute);

    if (state.lpMarker) state.lpMarker.remove();
    if (state.map && window.maplibregl) {
      const el = document.createElement('div');
      el.className = 'dest-map-pin';
      state.lpMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([lngLat.lng, lngLat.lat])
        .addTo(state.map);
    }

    const zRect = zone.getBoundingClientRect();
    const left = Math.max(8, Math.min(zRect.width - 218, clientX - zRect.left - 105));
    const top = Math.max(48, Math.min(zRect.height - 96, clientY - zRect.top - 86));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    menu.classList.remove('hidden');
    triggerHaptic('confirm');

    if (!state.isOffline) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lngLat.lat.toFixed(5)}&lon=${lngLat.lng.toFixed(5)}&zoom=17&accept-language=es`);
        if (res.ok) {
          const d = await res.json();
          const nice = d?.name || d?.address?.road || d?.display_name?.split(',')?.[0] || coordLabel;
          if (state.longPressTarget && Math.abs(state.longPressTarget.lat - lngLat.lat) < 0.0001) {
            state.longPressTarget.name = nice;
            if ($('lpTitle')) $('lpTitle').textContent = nice;
          }
        }
      } catch (_) {}
    }
  }

  function attachMapLongPress() {
    const container = $('mapContainer');
    if (!container || container.dataset.lpBound) return;
    container.dataset.lpBound = '1';
    let holdTimer = null;
    let startX = 0;
    let startY = 0;

    const cancel = () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    container.addEventListener('pointerdown', (e) => {
      if (!state.map || state.rainLocked || state.beelineMode || e.button === 2) return;
      startX = e.clientX;
      startY = e.clientY;
      cancel();
      holdTimer = setTimeout(() => {
        holdTimer = null;
        if (!state.map) return;
        const rect = container.getBoundingClientRect();
        const lngLat = state.map.unproject([startX - rect.left, startY - rect.top]);
        showLongPressMenu(startX, startY, lngLat);
      }, 550);
    });
    container.addEventListener('pointermove', (e) => {
      if (holdTimer && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel();
    });
    container.addEventListener('pointerup', cancel);
    container.addEventListener('pointercancel', cancel);
    container.addEventListener('contextmenu', (e) => {
      if (!state.map || state.rainLocked || state.beelineMode) return;
      e.preventDefault();
      const rect = container.getBoundingClientRect();
      const lngLat = state.map.unproject([e.clientX - rect.left, e.clientY - rect.top]);
      showLongPressMenu(e.clientX, e.clientY, lngLat);
    });
  }

  // #16 Tunnel / Underpass Dead Reckoning (prevents frozen arrow & false reroute during brief GPS dropout)
  function runDeadReckoningTick() {
    if (document.hidden || state.lat === null || state.speedKmh < 18 || !state.lastRealGpsTime) {
      state.lastDrTickTime = Date.now();
      return;
    }
    const now = Date.now();
    const elapsed = (now - state.lastRealGpsTime) / 1000;
    const dt = Math.min(0.6, Math.max(0.05, (now - (state.lastDrTickTime || now)) / 1000));
    state.lastDrTickTime = now;
    if (elapsed < 2.5 || elapsed > 18) return;

    const vMs = (state.speedKmh / 3.6) * Math.pow(0.95, elapsed);
    const stepM = vMs * dt;
    let brg = state.targetHeadingDeg;
    const ar = state.activeRoute;
    if (ar?.pathLngLat?.length > 2) {
      const nextPt = ar.pathLngLat[Math.min(ar.pathLngLat.length - 1, (ar.progressIdx || 0) + 2)];
      if (nextPt) brg = bearingDeg(state.lat, state.lng, nextPt[1], nextPt[0]);
    }
    const rad = (brg * Math.PI) / 180;
    const dLat = (stepM * Math.cos(rad)) / 111320;
    const dLng = (stepM * Math.sin(rad)) / (111320 * Math.cos((state.lat * Math.PI) / 180));
    state.lat += dLat;
    state.lng += dLng;
    state.deadReckoningActive = true;
    const gpsPill = $('gpsStatus');
    if (gpsPill) {
      const txt = gpsPill.querySelector('.gps-text');
      if (txt) txt.textContent = 'GPS ~ Túnel';
      gpsPill.className = 'gps-pill pill-warn';
    }
    updateMapPosition();
    updateActiveNavigation();
  }

  // #27 1-File JSON Backup & Restore
  function exportFullBackup() {
    const data = {};
    Object.values(STORAGE_KEYS).forEach((k) => {
      const val = localStorage.getItem(k);
      if (val !== null) data[k] = val;
    });
    const payload = {
      app: 'MotoCockpitPro',
      version: 35,
      exportedAt: new Date().toISOString(),
      data
    };
    const json = JSON.stringify(payload, null, 2);
    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `motocockpit-backup-${dateStr}.json`;

    if (window.AndroidCockpit && typeof window.AndroidCockpit.exportBackupJson === 'function') {
      window.AndroidCockpit.exportBackupJson(filename, json);
      showFeedback('Exportando backup', filename, 'ok', 'check');
      return;
    }
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showFeedback('Backup descargado', filename, 'ok', 'check');
    } catch (_) {
      showFeedback('Error al exportar', 'Intentá nuevamente', 'danger', 'warn');
    }
  }

  function importFullBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed?.app !== 'MotoCockpitPro' || !parsed.data || typeof parsed.data !== 'object') {
          showFeedback('Archivo inválido', 'No es un backup de MotoCockpit', 'danger', 'warn');
          return;
        }
        const allowed = new Set(Object.values(STORAGE_KEYS));
        let count = 0;
        Object.entries(parsed.data).forEach(([k, v]) => {
          if (allowed.has(k) && typeof v === 'string') {
            localStorage.setItem(k, v);
            count += 1;
          }
        });
        showFeedback('Backup restaurado', `${count} ajustes cargados · Reiniciando…`, 'ok', 'check');
        setTimeout(() => location.reload(), 650);
      } catch (_) {
        showFeedback('Error de lectura', 'JSON corrupto o inválido', 'danger', 'warn');
      }
    };
    reader.readAsText(file);
  }

  // #19 Hardware Volume Buttons Bridge
  function syncVolumeButtonsPref() {
    try {
      if (window.AndroidCockpit && typeof window.AndroidCockpit.setVolumeButtonsMode === 'function') {
        window.AndroidCockpit.setVolumeButtonsMode(Boolean(state.volumeButtonsEnabled));
      }
    } catch (_) {}
  }

  window.__onHardwareVolumeKey = (action) => {
    if (!state.volumeButtonsEnabled) return;
    if (action === 'vol_up_short') {
      if (state.beelineMode && state.activeRoute) {
        setBeelineSubmode(state.beelineSubmode === 'route' ? 'compass' : 'route', true);
      } else if (state.map) {
        state.lastManualZoomTime = Date.now();
        state.map.zoomIn({ duration: state.reducedMotion ? 0 : 180 });
      }
    } else if (action === 'vol_down_short') {
      if (state.map) {
        state.lastManualZoomTime = Date.now();
        state.map.zoomOut({ duration: state.reducedMotion ? 0 : 180 });
      }
    } else if (action === 'vol_up_long') {
      if (state.activeRoute) {
        repeatCurrentInstruction();
      } else {
        $('btnRecenter')?.click();
      }
    } else if (action === 'vol_down_long') {
      dispatchMedia('next');
    }
    triggerHaptic('tap');
  };

  // #24 Real Ambient Light Sensor Auto-Theme with Hysteresis (tunnels & storm clouds)
  window.__onNativeLightLux = (lux) => {
    if (!state.lightSensorEnabled || !state.autoTheme || state.theme === 'rednight') return;
    const now = Date.now();
    if (now < state.manualThemeUntil) return;
    if (lux < 25) {
      state.lightBrightSince = 0;
      if (!state.lightDarkSince) state.lightDarkSince = now;
      else if (now - state.lightDarkSince >= 4000 && state.theme !== 'night') {
        applyTheme('night', true);
        showFeedback('Luz baja detectada', 'Pasando a modo Noche', 'default', 'theme');
      }
    } else if (lux > 220) {
      state.lightDarkSince = 0;
      if (!state.lightBrightSince) state.lightBrightSince = now;
      else if (now - state.lightBrightSince >= 6000 && state.theme !== 'day') {
        applyTheme('day', true);
        showFeedback('Luz solar detectada', 'Pasando a modo Día', 'default', 'theme');
      }
    } else {
      state.lightDarkSince = 0;
      state.lightBrightSince = 0;
    }
  };

  // #22 3 Switchable TFT Layouts (balanced -> sport -> mapfull)
  function applyLayoutMode(mode, notify = true) {
    const valid = mode === 'sport' || mode === 'mapfull' ? mode : 'balanced';
    state.layoutMode = valid;
    localStorage.setItem(STORAGE_KEYS.LAYOUT, valid);

    const applyDom = () => {
      document.body.dataset.layout = valid;
      const btn = $('btnLayoutMode');
      if (btn) {
        btn.innerHTML = valid === 'sport' ? ICONS.layoutSport : valid === 'mapfull' ? ICONS.layoutMap : ICONS.layoutBal;
        btn.classList.toggle('active', valid !== 'balanced');
      }
    };

    const vt = notify ? runWithViewTransition(applyDom) : (applyDom(), null);
    if (vt && vt.finished) {
      vt.finished.finally(() => {
        if (state.map) state.map.resize();
      });
    }
    setTimeout(() => {
      if (state.map) state.map.resize();
    }, 190);

    if (notify) {
      triggerHaptic('tap');
      const labels = {
        balanced: ['Vista Equilibrada', 'Mapa 52% · Tablero 48%'],
        sport: ['Vista Sport / Track', 'Fuerza G + 0–60 / 0–100 activos'],
        mapfull: ['Vista Mapa Full', 'Mapa 72% · Barra velocímetro compacta']
      };
      showFeedback(labels[valid][0], labels[valid][1], 'ok', 'check');
    }
  }

  // #20 Rain Touch Lock (blocks accidental raindrops; 2s hold to unlock)
  function setRainLock(locked) {
    state.rainLocked = Boolean(locked);
    $('rainLockOverlay')?.classList.toggle('hidden', !state.rainLocked);
    $('btnRainLock')?.classList.toggle('active', state.rainLocked);
    syncModalInertState();
    triggerHaptic(state.rainLocked ? 'confirm' : 'tap');
    showFeedback(
      state.rainLocked ? 'Modo Lluvia activo' : 'Pantalla desbloqueada',
      state.rainLocked ? 'Toques bloqueados · Mantené 2s para salir' : 'Controles táctiles habilitados',
      state.rainLocked ? 'warn' : 'ok',
      'lock'
    );
  }

  // #27 Native Android Media Playback Controls (Play icon while playing, Pause icon when paused)
  const MEDIA_PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const MEDIA_PAUSE_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';

  function renderMediaPlayButton() {
    const btn = $('btnMediaPlay');
    if (!btn) return;
    btn.innerHTML = state.mediaPlaying ? MEDIA_PLAY_SVG : MEDIA_PAUSE_SVG;
    btn.classList.toggle('is-playing', state.mediaPlaying);
    btn.classList.toggle('is-paused', !state.mediaPlaying);
    btn.setAttribute('aria-label', state.mediaPlaying ? 'Reproduciendo · Tocá para pausar' : 'En pausa · Tocá para reproducir');
    btn.title = state.mediaPlaying ? 'Reproduciendo (tocá para pausar)' : 'En pausa (tocá para reproducir)';
  }

  function syncNativeMediaState() {
    if (window.AndroidCockpit && typeof window.AndroidCockpit.isMusicPlaying === 'function') {
      try {
        state.mediaPlaying = Boolean(window.AndroidCockpit.isMusicPlaying());
        renderMediaPlayButton();
      } catch (_) {}
    } else {
      renderMediaPlayButton();
    }
  }

  window.__onNativeMediaState = (playing) => {
    state.mediaPlaying = Boolean(playing);
    renderMediaPlayButton();
  };

  function syncMediaPillVisibility() {
    $('mediaControlPill')?.classList.toggle('hidden', !state.mediaBarEnabled);
    renderMediaPlayButton();
  }

  function dispatchMedia(action) {
    triggerHaptic('tap');
    if (action === 'play_pause') {
      state.mediaPlaying = !state.mediaPlaying;
      renderMediaPlayButton();
    } else if (action === 'next' || action === 'prev') {
      state.mediaPlaying = true;
      renderMediaPlayButton();
    }
    if (window.AndroidCockpit && typeof window.AndroidCockpit.mediaCommand === 'function') {
      window.AndroidCockpit.mediaCommand(action);
    }
    const label =
      action === 'prev'
        ? 'Pista anterior'
        : action === 'next'
        ? 'Siguiente pista'
        : state.mediaPlaying
        ? 'Reproduciendo'
        : 'En pausa';
    showFeedback('Música', label, 'default', 'music');
  }

  // ---------------- v23 OFFLINE MAPS (#1), THERMAL (#2), BT INTERCOM (#6), MAP DIM (#8), BRIGHTNESS (#15), SUMMARY (#13) ----------------
  let cachedOpenFreeMapTemplate = null;

  function latLngToTile(lat, lng, z) {
    const latRad = (lat * Math.PI) / 180;
    const n = Math.pow(2, z);
    const x = Math.floor(((lng + 180) / 360) * n);
    const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
    return { x, y };
  }

  async function fetchOpenFreeMapTileTemplate() {
    if (cachedOpenFreeMapTemplate) return cachedOpenFreeMapTemplate;
    try {
      const res = await fetch('https://tiles.openfreemap.org/planet', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tiles) && data.tiles[0]) {
          cachedOpenFreeMapTemplate = data.tiles[0];
          return cachedOpenFreeMapTemplate;
        }
      }
    } catch (_) {}
    return 'https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf';
  }

  function buildOfflineTileUrls(mode, templateUrl) {
    const urls = new Set();
    const addZoomBox = (minLat, maxLat, minLng, maxLng, z, cap) => {
      const nw = latLngToTile(maxLat, minLng, z);
      const se = latLngToTile(minLat, maxLng, z);
      for (let x = nw.x; x <= se.x; x++) {
        for (let y = nw.y; y <= se.y; y++) {
          if (urls.size >= cap) return;
          urls.add(
            templateUrl
              .replace('{z}', String(z))
              .replace('{x}', String(x))
              .replace('{y}', String(y))
          );
        }
      }
    };

    if (mode === 'route' && state.activeRoute?.pathLngLat?.length >= 2) {
      const pts = state.activeRoute.pathLngLat;
      const step = Math.max(1, Math.floor(pts.length / 26));
      for (let i = 0; i < pts.length; i += step) {
        const [lng, lat] = pts[i];
        const pad = 0.025; // ~2.7 km corridor
        for (const z of [11, 12, 13, 14]) {
          addZoomBox(lat - pad, lat + pad, lng - pad, lng + pad, z, 130);
        }
      }
      const last = pts[pts.length - 1];
      if (last) {
        for (const z of [12, 13, 14]) {
          addZoomBox(last[1] - 0.02, last[1] + 0.02, last[0] - 0.02, last[0] + 0.02, z, 135);
        }
      }
    } else {
      const c = getActiveCenter();
      // ~12 km radius around current position
      const dLat = 12 / 111.32;
      const dLng = 12 / (111.32 * Math.max(0.25, Math.cos((c.lat * Math.PI) / 180)));
      for (const z of [11, 12, 13, 14]) {
        addZoomBox(c.lat - dLat, c.lat + dLat, c.lng - dLng, c.lng + dLng, z, 105);
      }
    }
    return Array.from(urls);
  }

  async function refreshOfflineStats() {
    const el = $('offlineCacheStats');
    if (!el) return;
    if (window.AndroidCockpit && typeof window.AndroidCockpit.getOfflineCacheStats === 'function') {
      try {
        const info = JSON.parse(window.AndroidCockpit.getOfflineCacheStats());
        el.textContent = `${info.files || 0} tiles · ${Number(info.mb || 0).toFixed(1)} MB`;
        return;
      } catch (_) {}
    }
    if ('caches' in window) {
      try {
        const cache = await caches.open('moto-offline-tiles-v1');
        const keys = await cache.keys();
        const estMb = (keys.length * 0.045).toFixed(1);
        el.textContent = `${keys.length} tiles · ~${estMb} MB`;
        return;
      } catch (_) {}
    }
    el.textContent = '0 tiles · 0.0 MB';
  }

  window.__onOfflineProgress = (done, total, mb, finished) => {
    const wrap = $('offlineProgressWrap');
    const bar = $('offlineProgressBar');
    const stats = $('offlineCacheStats');
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    if (wrap) wrap.classList.toggle('hidden', Boolean(finished));
    if (bar) bar.style.width = `${pct}%`;
    if (stats) stats.textContent = finished ? `${done} tiles · ${Number(mb || 0).toFixed(1)} MB` : `Descargando ${done}/${total} (${pct}%)`;
    if (finished) {
      state.offlineDownloading = false;
      refreshOfflineStats();
      triggerHaptic('confirm');
      showFeedback('Mapa offline listo', `${done} tiles guardados (${Number(mb || 0).toFixed(1)} MB)`, 'ok', 'check');
    }
  };

  async function startOfflineDownload(mode = 'area') {
    if (state.offlineDownloading) {
      showFeedback('Descarga en curso', 'Esperá a que finalice la descarga actual', 'warn', 'nav');
      return;
    }
    if (mode === 'route' && !state.activeRoute?.pathLngLat?.length) {
      showFeedback('Sin ruta activa', 'Calculá una ruta antes de guardarla offline', 'warn', 'nav');
      return;
    }
    if (state.isOffline) {
      showFeedback('Sin internet', 'Conectate a Wi-Fi o datos para descargar el mapa', 'warn', 'nav');
      return;
    }

    state.offlineDownloading = true;
    const wrap = $('offlineProgressWrap');
    const bar = $('offlineProgressBar');
    if (wrap) wrap.classList.remove('hidden');
    if (bar) bar.style.width = '4%';
    showFeedback(
      mode === 'route' ? 'Guardando ruta offline' : 'Descargando zona (12 km)',
      'Preparando tiles vectoriales OpenFreeMap…',
      'default',
      'nav'
    );

    const template = await fetchOpenFreeMapTileTemplate();
    const urls = buildOfflineTileUrls(mode, template);
    if (!urls.length) {
      state.offlineDownloading = false;
      if (wrap) wrap.classList.add('hidden');
      return;
    }

    if (window.AndroidCockpit && typeof window.AndroidCockpit.prefetchOfflineTiles === 'function') {
      window.AndroidCockpit.prefetchOfflineTiles(JSON.stringify(urls));
      return;
    }

    // Web Cache API fallback for GitHub Pages / desktop preview
    let done = 0;
    try {
      const cache = 'caches' in window ? await caches.open('moto-offline-tiles-v1') : null;
      const batchSize = 6;
      for (let i = 0; i < urls.length; i += batchSize) {
        const chunk = urls.slice(i, i + batchSize);
        await Promise.all(
          chunk.map(async (u) => {
            try {
              const res = await fetch(u, { mode: 'cors' });
              if (res.ok && cache) await cache.put(u, res.clone());
            } catch (_) {}
            done += 1;
          })
        );
        window.__onOfflineProgress(done, urls.length, (done * 0.045).toFixed(1), false);
      }
      window.__onOfflineProgress(done, urls.length, (done * 0.045).toFixed(1), true);
    } catch (_) {
      state.offlineDownloading = false;
      if (wrap) wrap.classList.add('hidden');
      showFeedback('Error offline', 'No se pudo completar la descarga', 'warn', 'warn');
    }
  }

  async function clearOfflineTiles() {
    if (window.AndroidCockpit && typeof window.AndroidCockpit.clearOfflineCache === 'function') {
      window.AndroidCockpit.clearOfflineCache();
    }
    if ('caches' in window) {
      try { await caches.delete('moto-offline-tiles-v1'); } catch (_) {}
    }
    await refreshOfflineStats();
    triggerHaptic('tap');
    showFeedback('Caché borrada', 'Espacio offline liberado', 'default', 'check');
  }

  // #2 Real Battery Thermal Monitor + Auto Anti-Heat Eco Mode (>= 42°C)
  function setEcoThermalActive(active, notify = false) {
    const next = Boolean(active);
    if (state.ecoThermalActive === next) return;
    state.ecoThermalActive = next;
    document.body.classList.toggle('eco-thermal', next);
    syncWindAnimLoop();
    if (next) {
      if (state.mapOrientMode === 'nav3d') applyMapOrientMode('heading2d', false);
      if (notify) {
        showFeedback('Modo Eco Térmico', 'Celular caliente (≥42°C) · reduciendo GPU', 'warn', 'warn');
      }
    } else if (notify) {
      showFeedback('Temperatura normal', 'Rendimiento gráfico completo restablecido', 'ok', 'check');
    }
  }

  function pollThermalState() {
    const badge = $('thermalBadge');
    if (!badge) return;
    let tempC = null;
    if (window.AndroidCockpit && typeof window.AndroidCockpit.getBatteryTempC === 'function') {
      try {
        const val = Number(window.AndroidCockpit.getBatteryTempC());
        if (Number.isFinite(val) && val > 0 && val < 95) tempC = val;
      } catch (_) {}
    }
    state.batteryTempC = tempC;
    if (tempC === null) {
      badge.classList.add('hidden');
      return;
    }
    badge.classList.remove('hidden');
    badge.textContent = `${Math.round(tempC)} °C`;
    badge.classList.toggle('warm', tempC >= 38 && tempC < 42);
    badge.classList.toggle('hot', tempC >= 42);

    if (state.ecoThermalEnabled) {
      if (tempC >= 42 && !state.ecoThermalActive) {
        setEcoThermalActive(true, true);
      } else if (tempC <= 39.5 && state.ecoThermalActive) {
        setEcoThermalActive(false, true);
      }
    } else if (state.ecoThermalActive) {
      setEcoThermalActive(false, false);
    }
  }

  // #6 BT Intercom TTS Music Pause vs Ducking Sync
  function syncTtsPausePref() {
    if (window.AndroidCockpit && typeof window.AndroidCockpit.setTtsPauseMusic === 'function') {
      try {
        window.AndroidCockpit.setTtsPauseMusic(Boolean(state.ttsPauseMusic));
      } catch (_) {}
    }
  }

  // #8 Mountain Pass / Total Night Map Dimmer (0% -> 35% -> 60%)
  function applyMapDim(level, notify = false) {
    const allowed = [0, 35, 60];
    const next = allowed.includes(Number(level)) ? Number(level) : 0;
    state.mapDimLevel = next;
    localStorage.setItem(STORAGE_KEYS.MAP_DIM, String(next));
    const overlay = $('mapDimOverlay');
    if (overlay) overlay.style.opacity = String(next / 100);
    $('btnMapDim')?.classList.toggle('active', next > 0);
    if (notify) {
      triggerHaptic('tap');
      showFeedback(
        next === 0 ? 'Mapa brillo normal' : `Mapa atenuado ${next}%`,
        next === 0 ? 'Sin filtro nocturno' : 'Ideal para ruta oscura o paso de montaña',
        'default',
        'theme'
      );
    }
  }

  // #15 Quick Screen Brightness Control (Auto -> 100% -> 60% -> 25%)
  const BRIGHTNESS_LEVELS = [
    { val: -1, label: 'Brillo Automático', sub: 'Controlado por Android' },
    { val: 1.0, label: 'Brillo 100% Sol', sub: 'Máxima visibilidad diurna' },
    { val: 0.6, label: 'Brillo 60%', sub: 'Equilibrio visibilidad y calor' },
    { val: 0.25, label: 'Brillo 25% Noche', sub: 'Sin encandilamiento nocturno' }
  ];

  function applyBrightnessIdx(idx, notify = false) {
    const safeIdx = ((Number(idx) % BRIGHTNESS_LEVELS.length) + BRIGHTNESS_LEVELS.length) % BRIGHTNESS_LEVELS.length;
    state.brightnessIdx = safeIdx;
    localStorage.setItem(STORAGE_KEYS.BRIGHTNESS_IDX, String(safeIdx));
    const preset = BRIGHTNESS_LEVELS[safeIdx];
    $('btnBrightness')?.classList.toggle('active', safeIdx !== 0);
    if (window.AndroidCockpit && typeof window.AndroidCockpit.setScreenBrightness === 'function') {
      try {
        window.AndroidCockpit.setScreenBrightness(preset.val);
      } catch (_) {}
    }
    if (notify) {
      triggerHaptic('tap');
      showFeedback(preset.label, preset.sub, 'default', 'theme');
    }
  }

  // #13 Post-Trip Summary Modal
  function openTripSummaryModal(subtitle = 'Voge 300DS · Telemetría registrada') {
    const modal = $('tripSummaryModal');
    if (!modal) return;
    const isMph = state.unit === 'mph';
    const distFactor = isMph ? 0.621371 : 1;
    const distUnit = isMph ? 'mi' : 'km';
    const spdUnit = isMph ? 'mph' : 'km/h';
    const distKm = state.tripA.distKm || 0;
    const sec = Math.max(0, Math.round(state.tripA.movingSec || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const timeStr = hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m` : `${mins}m ${String(sec % 60).padStart(2, '0')}s`;
    const avgKmh = sec >= 10 ? (distKm / (sec / 3600)) : 0;

    if ($('tripSummarySub')) $('tripSummarySub').textContent = subtitle;
    if ($('sumDist')) $('sumDist').textContent = `${(distKm * distFactor).toFixed(1)} ${distUnit}`;
    if ($('sumTime')) $('sumTime').textContent = timeStr;
    if ($('sumMaxSpd')) $('sumMaxSpd').textContent = `${Math.round(state.maxSpeedKmh * distFactor)} ${spdUnit}`;
    if ($('sumAvgSpd')) $('sumAvgSpd').textContent = `${Math.round(avgKmh * distFactor)} ${spdUnit}`;
    if ($('sumLean')) $('sumLean').textContent = `${Math.round(state.maxLeanLeft)}°I · ${Math.round(state.maxLeanRight)}°D`;
    if ($('sumG')) $('sumG').textContent = `${state.maxBrakeG.toFixed(1)}G / ${state.maxAccelG.toFixed(1)}G`;
    if ($('sumMaxAlt')) {
      $('sumMaxAlt').textContent =
        state.tripA.maxAltM !== null && state.tripA.maxAltM !== undefined
          ? `${Math.round(state.tripA.maxAltM)} m`
          : '-- m';
    }
    if ($('sumElevGain')) {
      $('sumElevGain').textContent = `+${Math.round(state.tripA.elevGainM || 0)} / -${Math.round(state.tripA.elevLossM || 0)} m`;
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    syncModalInertState();
    triggerHaptic('confirm');
  }

  function closeTripSummaryModal() {
    const modal = $('tripSummaryModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    syncModalInertState();
  }

  // ---------------- v24 SAFETY (#8), WEATHER TIMELINE (#14), FUEL PLANNER (#15), SUN GLARE (#17), SKINS (#21), AUTO-VOL (#28), LOAD PROFILE (#31), GLOVE MODE (#34) ----------------

  // #31 Load Profile Multiplier (Solo 1.0x / Cargado 1.18x / Viento 1.30x)
  const LOAD_PROFILES = [
    { id: 'solo', label: 'Solo', mult: 1.0, heavy: false, desc: 'Consumo estándar (1.0x)' },
    { id: 'loaded', label: 'Cargado', mult: 1.18, heavy: true, desc: 'Valijas / acompañante (+18% consumo)' },
    { id: 'wind', label: 'Viento', mult: 1.30, heavy: true, desc: 'Viento fuerte / ripio (+30% consumo)' }
  ];

  function getLoadProfileObj() {
    return LOAD_PROFILES.find((p) => p.id === state.loadProfile) || LOAD_PROFILES[0];
  }

  function getLoadProfileMult() {
    return getLoadProfileObj().mult;
  }

  function applyLoadProfile(id, notify = false) {
    const obj = LOAD_PROFILES.find((p) => p.id === id) || LOAD_PROFILES[0];
    state.loadProfile = obj.id;
    localStorage.setItem(STORAGE_KEYS.LOAD_PROFILE, obj.id);
    const btn = $('btnLoadProfile');
    if (btn) {
      btn.textContent = obj.label;
      btn.classList.toggle('heavy', obj.heavy);
    }
    renderTelemetry();
    if (state.activeRoute?.pathLngLat) {
      evaluateFuelStopPlanner(state.activeRoute.pathLngLat, state.activeRoute.totalMeters);
    }
    if (notify) {
      triggerHaptic('tap');
      showFeedback(`Carga: ${obj.label}`, obj.desc, obj.heavy ? 'warn' : 'default', 'fuel');
    }
  }

  // #21 Interchangeable TFT Dashboard Skins (voge / bmw / ktm / retro / corsa)
  function applySkin(skinId, save = false) {
    const valid = ['voge', 'bmw', 'ktm', 'retro', 'corsa'];
    const next = valid.includes(skinId) ? skinId : 'voge';
    state.skin = next;
    document.body.dataset.skin = next;
    if (save) localStorage.setItem(STORAGE_KEYS.SKIN, next);
    // Decorative model badge removed in v29.0 zero-slop OEM design
    document.querySelectorAll('#skinSegmented .skin-opt').forEach((btn) => {
      const active = btn.dataset.skin === next;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  // #34 Winter Glove Mode (Extra-Large Touch Targets)
  function applyGloveMode(enabled, save = false) {
    state.gloveMode = Boolean(enabled);
    document.body.classList.toggle('glove-mode', state.gloveMode);
    if (save) localStorage.setItem(STORAGE_KEYS.GLOVE_MODE, String(state.gloveMode));
  }

  // #28 Speed-Compensated Auto-Volume (Android AudioManager STREAM_MUSIC)
  function updateAutoVolumeBySpeed(kmh) {
    if (!window.AndroidCockpit || typeof window.AndroidCockpit.adjustAutoVolume !== 'function') return;
    if (!state.autoVolume) {
      if (state.lastAutoVolSteps !== 0) {
        state.lastAutoVolSteps = 0;
        window.AndroidCockpit.adjustAutoVolume(0);
      }
      return;
    }
    let steps = state.lastAutoVolSteps;
    if (kmh >= 105) steps = 2;
    else if (kmh >= 75) steps = 1;
    else if (kmh < 45) steps = 0;
    if (steps !== state.lastAutoVolSteps) {
      state.lastAutoVolSteps = steps;
      window.AndroidCockpit.adjustAutoVolume(steps);
    }
  }

  // #17 Low Sun Glare Ahead (Pure Solar Azimuth & Elevation Math)
  function computeSunPosition(lat, lng, date = new Date()) {
    const rad = Math.PI / 180;
    const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
    const decl = -23.44 * Math.cos(rad * (360 / 365) * (dayOfYear + 10));
    const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
    const solarTime = utcHours + lng / 15;
    const hourAngle = (solarTime - 12) * 15;
    const sinElev =
      Math.sin(lat * rad) * Math.sin(decl * rad) +
      Math.cos(lat * rad) * Math.cos(decl * rad) * Math.cos(hourAngle * rad);
    const elevDeg = Math.asin(Math.max(-1, Math.min(1, sinElev))) / rad;
    const cosAz =
      (Math.sin(decl * rad) - Math.sin(lat * rad) * sinElev) /
      Math.max(0.0001, Math.cos(lat * rad) * Math.cos(elevDeg * rad));
    let azDeg = Math.acos(Math.max(-1, Math.min(1, cosAz))) / rad;
    if (Math.sin(hourAngle * rad) > 0) azDeg = 360 - azDeg;
    return { elevDeg, azDeg: normalizeDeg(azDeg) };
  }

  function checkLowSunGlare() {
    if (state.speedKmh < 12) return false;
    const c = getActiveCenter();
    const sun = computeSunPosition(c.lat, c.lng, new Date());
    if (sun.elevDeg < 1 || sun.elevDeg > 18) return false;
    const diff = Math.abs(shortestAngleDelta(state.displayHeadingDeg, sun.azDeg));
    return diff <= 35;
  }

  // #14 Route Weather Timeline along 25% / 50% / 75% / 100% of active route
  async function fetchRouteWeatherTimeline(pathLngLat, totalMs) {
    const el = $('routeWeatherTimeline');
    if (!el) return;
    if (state.isOffline || !Array.isArray(pathLngLat) || pathLngLat.length < 4) {
      el.classList.add('hidden');
      return;
    }
    const fracs = [0.25, 0.5, 0.75, 1.0];
    const pts = fracs.map((f) => {
      const idx = Math.min(pathLngLat.length - 1, Math.floor((pathLngLat.length - 1) * f));
      return { f, lng: pathLngLat[idx][0], lat: pathLngLat[idx][1] };
    });
    try {
      const lats = pts.map((p) => p.lat.toFixed(4)).join(',');
      const lngs = pts.map((p) => p.lng.toFixed(4)).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&hourly=precipitation_probability,weather_code&timezone=auto&forecast_days=1`;
      const res = await fetch(url);
      const raw = await res.json();
      const arr = Array.isArray(raw) ? raw : [raw];
      if (!arr.length) {
        el.classList.add('hidden');
        return;
      }
      const nowMs = Date.now();
      const nodesHtml = pts
        .map((p, i) => {
          const item = arr[i];
          if (!item?.hourly?.time) return '';
          const etaMs = nowMs + (totalMs || 0) * p.f;
          const etaDate = new Date(etaMs);
          let bestIdx = 0;
          let bestDiff = Infinity;
          for (let j = 0; j < item.hourly.time.length; j++) {
            const d = Math.abs(new Date(item.hourly.time[j]).getTime() - etaMs);
            if (d < bestDiff) {
              bestDiff = d;
              bestIdx = j;
            }
          }
          const prob = Number(item.hourly.precipitation_probability?.[bestIdx] || 0);
          const code = Number(item.hourly.weather_code?.[bestIdx] || 0);
          const icon = code >= 95 ? ICONS.wxStorm : prob >= 40 || code >= 51 ? ICONS.wxRain : code >= 45 ? ICONS.wxFog : code >= 2 ? ICONS.wxCloud : ICONS.wxSun;
          const hhmm = etaDate.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
          const pctLbl = `${Math.round(p.f * 100)}%`;
          const rainCls = prob >= 40 || code >= 51 ? ' wx-tl-rain' : '';
          const probTxt = prob >= 30 ? ` ${Math.round(prob)}%` : '';
          return `<span class="wx-tl-node${rainCls}"><b>${pctLbl}</b>${icon}<span>${hhmm}${probTxt}</span></span>`;
        })
        .filter(Boolean)
        .join('');
      if (nodesHtml) {
        el.innerHTML = nodesHtml;
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    } catch (_) {
      el.classList.add('hidden');
    }
  }

  // #15 / #9 / v41 On-Route Fuel Stop Planner (last-fuel gap warnings + climb-adjusted autonomy)
  function renderNextOnRouteFuelBanner(ar, bikeAlongM = 0) {
    const banner = $('fuelPlanBanner');
    if (!banner || !ar) return;
    const effectiveRangeKm = Math.max(40, state.fuelRangeKm / getEffectiveFuelMult());
    const remainKm = Math.max(0, effectiveRangeKm - state.tripA.distKm);
    const routeKm = (ar.totalMeters || 0) / 1000;

    if (Array.isArray(ar.routeFuelStations) && ar.routeFuelStations.length) {
      const upcoming = ar.routeFuelStations.find((s) => (s.alongM - bikeAlongM) >= 800);
      ar.nextFuelStation = upcoming || null;
    }
    const st = ar.nextFuelStation;

    if (st && typeof st.alongM === 'number') {
      const aheadKm = (st.alongM - bikeAlongM) / 1000;
      if (aheadKm >= 0.8 && aheadKm <= Math.max(remainKm * 1.15, routeKm)) {
        const arrivePct = Math.max(0, Math.round(((remainKm - aheadKm) / effectiveRangeKm) * 100));
        const kmStr = aheadKm < 10 ? aheadKm.toFixed(1) : Math.round(aheadKm);
        const urgent = Boolean(st.isLastFuel);
        banner.classList.toggle('fuel-plan-urgent', urgent);
        if (urgent) {
          banner.innerHTML = `${ICONS.fuel}<span id="fuelPlanText">ÚLTIMA NAFTA · ${escapeHtml(st.name)} en ${kmStr} km (${st.gapAfterKm} km sin surtidor)</span>`;
          const stId = `${st.lat.toFixed(4)}_${st.lng.toFixed(4)}`;
          if (aheadKm <= 15 && state.speedKmh >= 15 && state.lastLastFuelSpokenId !== stId) {
            state.lastLastFuelSpokenId = stId;
            speakSpanish(`Atención, última estación de servicio en ${kmStr} kilómetros. Próximo tramo de ${st.gapAfterKm} kilómetros sin surtidor.`, 'nav');
          }
        } else {
          banner.innerHTML = `${ICONS.fuel}<span id="fuelPlanText">${escapeHtml(st.name)} en ${kmStr} km · llegás ${arrivePct}%</span>`;
        }
        banner.classList.remove('hidden');
        return;
      }
    }

    banner.classList.remove('fuel-plan-urgent');
    if (routeKm > remainKm * 0.9 && state.fuelPlanMidPt) {
      banner.innerHTML = `${ICONS.fuel}<span id="fuelPlanText">Autonomía justa · Nafta cerca del km ${state.fuelPlanMidPt.kmMark}</span>`;
      banner.classList.remove('hidden');
      return;
    }
    banner.classList.add('hidden');
  }

  async function fetchNextOnRouteFuelStation(ar, bikeAlongM = 0) {
    if (!ar || !Array.isArray(ar.pathLngLat) || ar.pathLngLat.length < 4) return;
    if (ar._fuelLookupDone) return;
    ar._fuelLookupDone = true;

    const totalM = ar.cumDistM?.[ar.cumDistM.length - 1] || ar.totalMeters || 0;
    const routeKm = totalM / 1000;
    const effectiveRangeKm = Math.max(40, state.fuelRangeKm / getEffectiveFuelMult());
    const remainKm = Math.max(0, effectiveRangeKm - state.tripA.distKm);
    const fuelPct = effectiveRangeKm > 0 ? Math.round((remainKm / effectiveRangeKm) * 100) : 100;
    if (routeKm < 25 && routeKm <= remainKm * 0.85 && fuelPct > 30) return;

    // 1. Offline AR POIs pack FIRST (zero network, works offline!)
    const pool = state.offlinePois || [];
    if (pool.length) {
      let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
      for (const pt of ar.pathLngLat) {
        if (pt[1] < minLat) minLat = pt[1];
        if (pt[1] > maxLat) maxLat = pt[1];
        if (pt[0] < minLng) minLng = pt[0];
        if (pt[0] > maxLng) maxLng = pt[0];
      }
      const pad = 0.012;
      let bestOff = null;
      for (const item of pool) {
        if (item.type !== 'gas_station') continue;
        if (item.lat < minLat - pad || item.lat > maxLat + pad || item.lng < minLng - pad || item.lng > maxLng + pad) continue;
        const proj = projectPointToPolyline(item.lat, item.lng, ar.pathLngLat, ar.cumDistM, -1);
        if (proj.distM > 450) continue;
        const aheadKm = (proj.alongM - bikeAlongM) / 1000;
        if (aheadKm < 1.2 || aheadKm > Math.max(remainKm, 4)) continue;
        if (!bestOff || proj.alongM < bestOff.alongM) {
          bestOff = {
            name: item.displayName,
            lat: item.lat,
            lng: item.lng,
            alongM: proj.alongM
          };
        }
      }
      if (bestOff) {
        ar.nextFuelStation = bestOff;
        renderNextOnRouteFuelBanner(ar, bikeAlongM);
        computeRouteTimelineEvents(ar);
        return;
      }
    }

    if (state.isOffline) return;

    const fracs = [0.25, 0.5, 0.75];
    const samplePts = fracs.map((f) => {
      const idx = Math.min(ar.pathLngLat.length - 1, Math.max(0, Math.floor((ar.pathLngLat.length - 1) * f)));
      return ar.pathLngLat[idx];
    });
    const clauses = samplePts
      .map((pt) => `node["amenity"="fuel"](around:4500,${pt[1].toFixed(4)},${pt[0].toFixed(4)});way["amenity"="fuel"](around:4500,${pt[1].toFixed(4)},${pt[0].toFixed(4)});`)
      .join('');
    const ql = `[out:json][timeout:10];(${clauses});out center 40;`;
    try {
      const data = await queryOverpass(ql, 9500);
      if (state.activeRoute !== ar || !Array.isArray(data?.elements) || !data.elements.length) return;
      let best = null;
      for (const el of data.elements) {
        const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
        const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;
        const proj = projectPointToPolyline(lat, lng, ar.pathLngLat, ar.cumDistM, -1);
        if (proj.distM > 450) continue;
        const aheadKm = (proj.alongM - bikeAlongM) / 1000;
        if (aheadKm < 2 || aheadKm > Math.max(remainKm, 4)) continue;
        if (!best || proj.alongM < best.alongM) {
          best = {
            name: el.tags?.name || el.tags?.brand || 'Estación de servicio',
            lat,
            lng,
            alongM: proj.alongM
          };
        }
      }
      if (best) {
        ar.nextFuelStation = best;
        renderNextOnRouteFuelBanner(ar, bikeAlongM);
        computeRouteTimelineEvents(ar);
      }
    } catch (_) {}
  }

  function evaluateFuelStopPlanner(pathLngLat, totalMeters) {
    const banner = $('fuelPlanBanner');
    if (!banner) return;
    const routeKm = (totalMeters || 0) / 1000;
    const effectiveRangeKm = Math.max(40, state.fuelRangeKm / getEffectiveFuelMult());
    const remainKm = Math.max(0, effectiveRangeKm - state.tripA.distKm);
    if (!Array.isArray(pathLngLat) || pathLngLat.length < 4 || routeKm <= remainKm * 0.9) {
      state.fuelPlanMidPt = null;
      if (state.activeRoute) {
        renderNextOnRouteFuelBanner(state.activeRoute, 0);
        fetchNextOnRouteFuelStation(state.activeRoute, 0);
      } else {
        banner.classList.remove('fuel-plan-urgent');
        banner.classList.add('hidden');
      }
      return;
    }
    const targetFrac = Math.max(0.2, Math.min(0.85, (remainKm * 0.72) / Math.max(1, routeKm)));
    const idx = Math.min(pathLngLat.length - 1, Math.floor((pathLngLat.length - 1) * targetFrac));
    const pt = pathLngLat[idx];
    state.fuelPlanMidPt = { lat: pt[1], lng: pt[0], kmMark: Math.round(routeKm * targetFrac) };
    if (state.activeRoute) {
      renderNextOnRouteFuelBanner(state.activeRoute, 0);
      fetchNextOnRouteFuelStation(state.activeRoute, 0);
    } else {
      banner.classList.remove('fuel-plan-urgent');
      banner.innerHTML = `${ICONS.fuel}<span id="fuelPlanText">Autonomía justa · Nafta cerca del km ${state.fuelPlanMidPt.kmMark}</span>`;
      banner.classList.remove('hidden');
    }
  }

  async function findFuelStopOnRoute() {
    if (!state.activeRoute) return;
    if (state.activeRoute.nextFuelStation) {
      const st = state.activeRoute.nextFuelStation;
      $('fuelPlanBanner')?.classList.add('hidden');
      addWaypointToRoute({ lat: st.lat, lng: st.lng, name: st.name });
      return;
    }
    if (!state.fuelPlanMidPt) return;
    const { lat, lng, kmMark } = state.fuelPlanMidPt;

    // 1. Offline AR pack near mid-route point first
    const pool = state.offlinePois || [];
    if (pool.length) {
      let bestOff = null;
      let bestD = Infinity;
      for (const item of pool) {
        if (item.type !== 'gas_station') continue;
        if (Math.abs(item.lat - lat) > 0.12 || Math.abs(item.lng - lng) > 0.14) continue;
        const d = haversineKm(lat, lng, item.lat, item.lng);
        if (d <= 10 && d < bestD) {
          bestD = d;
          bestOff = { lat: item.lat, lng: item.lng, name: item.displayName };
        }
      }
      if (bestOff) {
        $('fuelPlanBanner')?.classList.add('hidden');
        addWaypointToRoute(bestOff);
        return;
      }
    }

    showFeedback('Buscando nafta en ruta', `Alrededor del km ${kmMark}…`, 'default', 'fuel');
    try {
      const ql = `[out:json][timeout:8];node["amenity"="fuel"](around:10000,${lat.toFixed(5)},${lng.toFixed(5)});out 8;`;
      const data = await queryOverpass(ql, 8500);
      if (data?.elements?.length) {
        let best = null;
        let bestD = Infinity;
        for (const el of data.elements) {
          if (typeof el.lat !== 'number' || typeof el.lon !== 'number') continue;
          const d = haversineKm(lat, lng, el.lat, el.lon);
          if (d < bestD) {
            bestD = d;
            best = {
              lat: el.lat,
              lng: el.lon,
              name: el.tags?.name || el.tags?.brand || 'Estación de servicio'
            };
          }
        }
        if (best) {
          $('fuelPlanBanner')?.classList.add('hidden');
          addWaypointToRoute(best);
          return;
        }
      }
      showFeedback('Sin estaciones cercanas', 'Probá buscar manualmente en el mapa', 'warn', 'fuel');
    } catch (_) {
      showFeedback('Error buscando nafta', 'Revisá tu conexión', 'warn', 'fuel');
    }
  }

  // #8 Crash Detection (>4.2G impact + abrupt stop to <4 km/h) with 30s SOS Countdown
  let crashCountdownTimer = null;
  let crashSecondsLeft = 30;

  function evaluateCrashSensor(peakG) {
    if (!state.crashDetect || state.crashModalOpen) return;
    const now = Date.now();
    if (peakG >= 4.2 && now - state.lastMovingTime <= 12000) {
      state.crashImpactTime = now;
    }
    if (state.crashImpactTime > 0) {
      const elapsed = now - state.crashImpactTime;
      if (state.speedKmh >= 12) {
        state.crashImpactTime = 0; // Still riding normally -> false positive cleared
      } else if (elapsed >= 10000 && state.speedKmh < 4) {
        state.crashImpactTime = 0;
        triggerCrashCountdown('Impacto fuerte y detención brusca detectados');
      }
    }
  }

  function triggerCrashCountdown(reason = 'Impacto detectado · ¿Estás bien?') {
    const modal = $('crashModal');
    if (!modal || state.crashModalOpen) return;
    state.crashModalOpen = true;
    state.manualSosOpen = false;
    state.crashCountdownActive = true;
    modal.classList.remove('manual-sos');
    crashSecondsLeft = 30;
    if ($('crashBadgeText')) $('crashBadgeText').textContent = 'IMPACTO DETECTADO';
    if ($('crashTitle')) $('crashTitle').textContent = '¿ESTÁS BIEN?';
    if ($('btnCrashCancel')) $('btnCrashCancel').textContent = 'ESTOY BIEN · CANCELAR';
    if ($('crashCountdown')) $('crashCountdown').textContent = String(crashSecondsLeft);
    if ($('crashSub')) $('crashSub').textContent = reason;
    renderCrashMountainCard();
    modal.classList.remove('hidden');
    syncModalInertState();
    triggerHaptic('danger');
    speakSpanish('Atención. Se detectó una posible caída. ¿Estás bien? Tocá la pantalla para cancelar la alerta SOS.', 'sos');

    clearInterval(crashCountdownTimer);
    crashCountdownTimer = setInterval(() => {
      crashSecondsLeft -= 1;
      if ($('crashCountdown')) $('crashCountdown').textContent = String(Math.max(0, crashSecondsLeft));
      if (crashSecondsLeft === 15 || crashSecondsLeft === 5) {
        triggerHaptic('danger');
        speakSpanish(`Enviando alerta SOS en ${crashSecondsLeft} segundos.`, 'sos');
      }
      if (crashSecondsLeft <= 0) {
        clearInterval(crashCountdownTimer);
        sendCrashSosNow();
      }
    }, 1000);
  }

  function openManualSosCard() {
    const modal = $('crashModal');
    if (!modal) return;
    clearInterval(crashCountdownTimer);
    state.crashModalOpen = true;
    state.manualSosOpen = true;
    state.crashCountdownActive = false;
    modal.classList.add('manual-sos');
    if ($('crashBadgeText')) $('crashBadgeText').textContent = 'SOS MONTAÑA · OFFLINE';
    if ($('crashTitle')) $('crashTitle').textContent = 'TARJETA DE EMERGENCIA';
    if ($('crashSub')) $('crashSub').textContent = 'Coordenadas y referencia offline para radio VHF o SMS';
    if ($('btnCrashCancel')) $('btnCrashCancel').textContent = 'CERRAR';
    renderCrashMountainCard();
    modal.classList.remove('hidden');
    syncModalInertState();
    triggerHaptic('warn');
  }

  function cancelCrashCountdown() {
    const wasManual = state.manualSosOpen;
    clearInterval(crashCountdownTimer);
    state.crashModalOpen = false;
    state.crashCountdownActive = false;
    state.manualSosOpen = false;
    state.crashImpactTime = 0;
    const modal = $('crashModal');
    if (modal) {
      modal.classList.remove('manual-sos');
      modal.classList.add('hidden');
    }
    syncModalInertState();
    if (!wasManual) {
      stopSpeech();
      triggerHaptic('confirm');
      showFeedback('Alerta SOS cancelada', 'Me alegro de que estés bien', 'ok', 'check');
    }
  }

  function sendCrashSosNow() {
    clearInterval(crashCountdownTimer);
    state.crashModalOpen = false;
    state.crashCountdownActive = false;
    state.manualSosOpen = false;
    const modal = $('crashModal');
    if (modal) {
      modal.classList.remove('manual-sos');
      modal.classList.add('hidden');
    }
    syncModalInertState();
    const info = renderCrashMountainCard();
    const body = info.shareBody;
    if (window.AndroidCockpit && typeof window.AndroidCockpit.sendEmergencySms === 'function') {
      window.AndroidCockpit.sendEmergencySms(state.emergencyPhone || '', body);
      return;
    }
    if (state.emergencyPhone) {
      window.open(`sms:${encodeURIComponent(state.emergencyPhone)}?body=${encodeURIComponent(body)}`, '_blank');
      return;
    }
    navigator.clipboard?.writeText(body);
    showFeedback('SOS preparado', 'Ubicación de emergencia copiada', 'danger', 'sos');
  }

  // ---------------- SETTINGS SHEET OPEN / CLOSE ----------------
  let pendingUnit = state.unit;
  let pendingHeadingMode = state.headingMode;
  let pendingSkin = state.skin;
  let settingsSnapshot = null;

  function setSettingsTab(tabId) {
    const valid = ['nav', 'audio', 'bike', 'safety'];
    const target = valid.includes(tabId) ? tabId : 'nav';
    document.querySelectorAll('#settingsTabRail .settings-rail-btn').forEach((btn) => {
      const active = btn.dataset.settingsTab === target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('#settingsPane [data-settings-panel]').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.settingsPanel === target);
    });
    const pane = $('settingsPane');
    if (pane) pane.scrollTop = 0;
    if (target === 'safety') syncFreeRideVoiceSettingsUI();
  }

  function openSettingsModal() {
    pendingUnit = state.unit;
    pendingHeadingMode = state.headingMode;
    pendingSkin = state.skin;
    settingsSnapshot = {
      accent: state.accent,
      reducedMotion: state.reducedMotion,
      skin: state.skin,
      gloveMode: state.gloveMode
    };
    if ($('radarsToggle')) $('radarsToggle').checked = state.radarsEnabled;
    if ($('mapPoisToggle')) $('mapPoisToggle').checked = state.mapPoisLayerEnabled;
    if ($('buildings3dToggle')) $('buildings3dToggle').checked = state.buildings3dEnabled;
    if ($('noRoamingToggle')) $('noRoamingToggle').checked = state.noRoamingMode;
    if ($('gpxTrackToggle')) $('gpxTrackToggle').checked = state.gpxRecordingEnabled;
    syncGpxStatsUI();
    if ($('baroCalibAltInput')) {
      $('baroCalibAltInput').value = typeof state.altitudeM === 'number' ? String(Math.round(state.altitudeM)) : '';
    }
    if ($('dangerZonesToggle')) $('dangerZonesToggle').checked = state.dangerZonesEnabled;
    if ($('avoidDangerToggle')) $('avoidDangerToggle').checked = state.avoidDangerZones;
    if ($('freeRideVoiceToggle')) $('freeRideVoiceToggle').checked = state.freeRideVoice;
    if ($('dangerVoiceFreeRideToggle')) $('dangerVoiceFreeRideToggle').checked = state.dangerVoiceFreeRide;
    if ($('strictNightDangerToggle')) $('strictNightDangerToggle').checked = state.strictNightDanger;
    syncFreeRideVoiceSettingsUI();
    renderDangerZonesSettingsList();
    syncPmtilesSettingsUI();
    if ($('autoThemeToggle')) $('autoThemeToggle').checked = state.autoTheme;
    if ($('autoZoomToggle')) $('autoZoomToggle').checked = state.autoZoom;
    if ($('autoSpeedLimitToggle')) $('autoSpeedLimitToggle').checked = state.autoSpeedLimit;
    if ($('ecoThermalToggle')) $('ecoThermalToggle').checked = state.ecoThermalEnabled;
    if ($('ttsPauseMusicToggle')) $('ttsPauseMusicToggle').checked = state.ttsPauseMusic;
    if ($('autoVolumeToggle')) $('autoVolumeToggle').checked = state.autoVolume;
    if ($('gloveModeToggle')) $('gloveModeToggle').checked = state.gloveMode;
    if ($('volumeButtonsToggle')) $('volumeButtonsToggle').checked = state.volumeButtonsEnabled;
    if ($('lightSensorToggle')) $('lightSensorToggle').checked = state.lightSensorEnabled;
    if ($('bleBaroToggle')) $('bleBaroToggle').checked = state.bleBaroEnabled;
    renderBarometerUI();
    if ($('restReminderToggle')) $('restReminderToggle').checked = state.restReminderEnabled;
    if ($('crashDetectToggle')) $('crashDetectToggle').checked = state.crashDetect;
    if ($('emergencyContactInput')) $('emergencyContactInput').value = state.emergencyPhone || '';
    if ($('mediaBarToggle')) $('mediaBarToggle').checked = state.mediaBarEnabled;
    $('speedLimitInput').value = state.speedLimit;
    $('fuelRangeInput').value = state.fuelRangeKm;
    if ($('tankLitersInput')) $('tankLitersInput').value = state.tankLiters;
    $('odoInput').value = state.odoKm.toFixed(1);
    $('autoRideToggle').checked = state.autoRideMode;
    $('reduceMotionToggle').checked = state.reducedMotion;

    updateSegmentedUI('unitSegmented', 'unit', pendingUnit);
    updateSegmentedUI('headingSegmented', 'heading', pendingHeadingMode);
    applySkin(pendingSkin, false);
    updateSensorStatusHint();
    applyGlassAppearance();
    refreshOfflineStats();
    setSettingsTab('nav');

    const modal = $('settingsModal');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    syncModalInertState();
  }

  function closeSettingsModal(revertPreview = true) {
    if (revertPreview && settingsSnapshot) {
      state.accent = settingsSnapshot.accent;
      state.reducedMotion = settingsSnapshot.reducedMotion;
      applySkin(settingsSnapshot.skin, false);
      applyGloveMode(settingsSnapshot.gloveMode, false);
      applyGlassAppearance();
    }
    settingsSnapshot = null;
    const modal = $('settingsModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    syncModalInertState();
  }

  // ---------------- EVENTS ----------------
  function bindEvents() {
    applyTheme(state.theme, false);
    applyLayoutMode(state.layoutMode, false);
    applySkin(state.skin, false);
    applyGloveMode(state.gloveMode, false);
    applyLoadProfile(state.loadProfile, false);
    applyGlassAppearance();
    applyMapOrientMode(state.mapOrientMode, false);
    applyMapDim(state.mapDimLevel, false);
    applyBrightnessIdx(state.brightnessIdx, false);
    syncTtsPausePref();
    syncVoiceButtons();
    syncRouteProfileChips();
    syncVolumeButtonsPref();
    setBeelineSubmode(state.beelineSubmode, false);
    syncMediaPillVisibility();
    $('btnRadars')?.classList.toggle('active', state.radarsEnabled);

    // 3-way Theme cycle: Night -> Day -> Red-Night (Aviation) (#19)
    $('btnTheme').addEventListener('click', () => {
      state.manualThemeOverride = true;
      state.manualThemeUntil = Date.now() + 20 * 60000;
      const next = state.theme === 'night' ? 'day' : state.theme === 'day' ? 'rednight' : 'night';
      applyTheme(next, true);
      triggerHaptic('tap');
      const labels = {
        day: ['Tema Día', 'Alto contraste para luz solar directa'],
        rednight: ['Visión Nocturna Roja', 'Sin encandilamiento en ruta oscura'],
        night: ['Tema Noche TFT', 'Contraste profundo Liquid Glass']
      };
      showFeedback(labels[next][0], labels[next][1], 'default', 'theme');
    });

    // Layout cycler (#22)
    $('btnLayoutMode')?.addEventListener('click', () => {
      const next = state.layoutMode === 'balanced' ? 'sport' : state.layoutMode === 'sport' ? 'mapfull' : 'balanced';
      applyLayoutMode(next, true);
    });

    // Quick Screen Brightness (#15): Auto -> 100% -> 60% -> 25%
    $('btnBrightness')?.addEventListener('click', () => {
      applyBrightnessIdx((state.brightnessIdx + 1) % BRIGHTNESS_LEVELS.length, true);
    });

    // Mountain Pass / Night Map Dimmer (#8): 0% -> 35% -> 60%
    $('btnMapDim')?.addEventListener('click', () => {
      const next = state.mapDimLevel === 0 ? 35 : state.mapDimLevel === 35 ? 60 : 0;
      applyMapDim(next, true);
    });

    // Progressive-Disclosure Map Tools Popover (HIG / M3)
    const toggleMapTools = (forceOpen) => {
      const pop = $('mapToolsPopover');
      const btn = $('btnMapTools');
      if (!pop || !btn) return;
      const open = typeof forceOpen === 'boolean' ? forceOpen : pop.classList.contains('hidden');
      pop.classList.toggle('hidden', !open);
      btn.classList.toggle('active', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    $('btnMapTools')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMapTools();
      triggerHaptic('tap');
    });
    $('mapContainer')?.addEventListener('pointerdown', () => {
      if (!$('mapToolsPopover')?.classList.contains('hidden')) toggleMapTools(false);
    });

    // Rain Touch Lock (#20): 1-tap engage, 2s hold to unlock
    $('btnRainLock')?.addEventListener('click', () => setRainLock(true));
    attachLongPress($('rainUnlockBtn'), () => setRainLock(false), 2000);

    // Beeline Moto II Mode (B1-B8: Ruta / Brújula / Voice / Stop / Sin Destino)
    $('btnBeelineToggle')?.addEventListener('click', () => setBeelineMode(!state.beelineMode, true));
    $('btnBeelineTool')?.addEventListener('click', () => {
      toggleMapTools(false);
      setBeelineMode(!state.beelineMode, true);
    });
    $('btnExitBeeline')?.addEventListener('click', () => setBeelineMode(false, true));
    $('btnBeelineSubmode')?.addEventListener('click', () => {
      if (!state.activeRoute) return;
      setBeelineSubmode(state.beelineSubmode === 'route' ? 'compass' : 'route', true);
    });
    $('btnBeelineVoice')?.addEventListener('click', () => $('btnVoiceToggle')?.click());
    $('btnBeelineStop')?.addEventListener('click', () => $('btnClearRoute')?.click());
    $('bl2TurnCard')?.addEventListener('click', () => {
      if (state.activeRoute) repeatCurrentInstruction();
    });

    // #4 Tap banner to repeat voice & #11 Tap ETA / overview icon for route overview
    $('navManeuverIcon')?.addEventListener('click', (e) => {
      e.stopPropagation();
      repeatCurrentInstruction();
    });
    $('navTurnBody')?.addEventListener('click', (e) => {
      if (e.target.closest('#navEtaBadge')) return;
      repeatCurrentInstruction();
    });
    $('navEtaBadge')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleRouteOverview();
    });
    $('btnRouteOverview')?.addEventListener('click', () => {
      toggleMapTools(false);
      toggleRouteOverview();
    });

    // #6 Motorcycle Routing Profile Chips (Valhalla + OSRM fallback)
    $('routeProfileRow')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-profile]');
      if (!chip) return;
      const prof = chip.dataset.profile;
      if (!prof || prof === state.routeProfile) return;
      state.routeProfile = prof;
      localStorage.setItem(STORAGE_KEYS.ROUTE_PROFILE, prof);
      syncRouteProfileChips();
      triggerHaptic('tap');
      if (state.activeRoute?.destLatLng) {
        computeMotoRoute(state.activeRoute.destLatLng, state.activeRoute.destLabel, {
          waypoints: state.activeRoute.waypoints || [],
          profile: prof,
          autoStart: state.activeRoute.navStarted
        });
      }
    });

    // #18 / #11 Junction Preview Bar & Turn List Modal
    $('btnPreviewJunctions')?.addEventListener('click', openJunctionPreview);
    $('btnJpPrev')?.addEventListener('click', () => stepJunctionPreview(-1));
    $('btnJpNext')?.addEventListener('click', () => stepJunctionPreview(1));
    $('btnJpList')?.addEventListener('click', openTurnListModal);
    $('btnJpClose')?.addEventListener('click', () => closeJunctionPreview(true));
    $('btnCloseTurnList')?.addEventListener('click', closeTurnListModal);
    $('turnListModal')?.addEventListener('click', (e) => {
      if (e.target === $('turnListModal')) closeTurnListModal();
    });

    // #9 Map Long-Press Menu
    $('btnLpClose')?.addEventListener('click', hideLongPressMenu);
    $('btnLpGo')?.addEventListener('click', () => {
      const t = state.longPressTarget;
      hideLongPressMenu();
      if (t) computeMotoRoute({ lat: t.lat, lng: t.lng }, t.name);
    });
    $('btnLpStop')?.addEventListener('click', () => {
      const t = state.longPressTarget;
      hideLongPressMenu();
      if (t && state.activeRoute) addWaypointToRoute(t);
    });
    $('btnLpFav')?.addEventListener('click', () => {
      const t = state.longPressTarget;
      hideLongPressMenu();
      if (!t) return;
      if (!state.favorites.home) setFavoriteSlot('home', t);
      else if (!state.favorites.work) setFavoriteSlot('work', t);
      else {
        recordRecentDestination({ name: t.name, address: 'Marcador guardado', lat: t.lat, lng: t.lng });
        showFeedback('Guardado en recientes', t.name, 'ok', 'check');
      }
    });
    $('btnLpDanger')?.addEventListener('click', () => {
      const t = state.longPressTarget;
      hideLongPressMenu();
      if (t) openDangerZoneModal(t.lat, t.lng, t.name);
    });

    // Danger Zones controls & modal
    $('btnDangerZones')?.classList.toggle('active', state.dangerZonesEnabled);
    $('btnDangerZones')?.addEventListener('click', () => setDangerZonesEnabled(!state.dangerZonesEnabled, true));
    $('btnCloseDangerZone')?.addEventListener('click', closeDangerZoneModal);
    $('btnCancelDangerZone')?.addEventListener('click', closeDangerZoneModal);
    $('btnSaveDangerZone')?.addEventListener('click', saveDangerZoneFromModal);
    $('btnDzDrawPoly')?.addEventListener('click', () => startPolyDraw(state.pendingDangerLatLng ? { ...state.pendingDangerLatLng } : null));
    $('btnStartDrawDangerPoly')?.addEventListener('click', () => startPolyDraw(null));
    $('btnMapPois')?.classList.toggle('active', state.mapPoisLayerEnabled);
    $('btnMapPois')?.addEventListener('click', () => setMapPoisLayerEnabled(!state.mapPoisLayerEnabled, true));
    $('btnPolyMode')?.addEventListener('click', () => setPolyDrawMode(state.polyDrawMode === 'circle' ? 'polygon' : 'circle'));
    $('polyRadiusRow')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.pdb-rad-btn');
      if (!btn) return;
      setPolyDrawCircleRadius(Number(btn.dataset.radius));
    });
    $('btnPolyUndo')?.addEventListener('click', undoPolyDrawVertex);
    $('btnPolyCancel')?.addEventListener('click', cancelPolyDraw);
    $('btnPolyFinish')?.addEventListener('click', finishPolyDraw);
    $('dzDeleteExistingBtn')?.addEventListener('click', () => {
      if (state.editingDangerZoneId) {
        const id = state.editingDangerZoneId;
        closeDangerZoneModal();
        deleteDangerZone(id);
      }
    });
    $('dangerZoneModal')?.addEventListener('click', (e) => {
      if (e.target === $('dangerZoneModal')) closeDangerZoneModal();
    });
    $('dzCategoryRow')?.addEventListener('click', (e) => {
      const b = e.target.closest('.dz-chip');
      if (!b) return;
      dzSelectedCat = b.dataset.cat || 'security';
      syncDangerZoneModalChips();
    });
    $('dzRadiusRow')?.addEventListener('click', (e) => {
      const b = e.target.closest('.dz-chip');
      if (!b) return;
      dzSelectedRadius = Number(b.dataset.radius) || 500;
      syncDangerZoneModalChips();
    });
    $('dzManageList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dz-del]');
      if (!btn) return;
      deleteDangerZone(btn.dataset.dzDel);
    });
    $('dzCategoryToggles')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dz-cat]');
      if (!btn) return;
      const cat = btn.dataset.dzCat;
      if (!cat) return;
      state.dangerCats = { ...(state.dangerCats || { danger: true, robbery: true, medium: true, incident: true }) };
      state.dangerCats[cat] = state.dangerCats[cat] === false;
      localStorage.setItem(STORAGE_KEYS.DANGER_CATS, JSON.stringify(state.dangerCats));
      syncDangerPackUI();
      syncDangerZonesLayer();
      evaluateDangerZoneProximity();
      if (state.activeRoute?.pathLngLat?.length) {
        checkRouteWeatherAndSunset(state.activeRoute.destLatLng.lat, state.activeRoute.destLatLng.lng, state.activeRoute.pathLngLat, state.activeRoute.totalMs || 0);
      }
      triggerHaptic('tap');
    });
    $('btnImportKml')?.addEventListener('click', () => $('importKmlInput')?.click());
    $('importKmlInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importDangerPackFile(file);
      e.target.value = '';
    });
    $('btnResetDangerPack')?.addEventListener('click', resetToDefaultDangerPack);

    // #28 Rest / Fatigue Banner
    $('btnRestFindCafe')?.addEventListener('click', () => {
      $('restStopBanner')?.classList.add('hidden');
      searchNearbyPOI('cafe');
    });
    $('btnRestDismiss')?.addEventListener('click', () => {
      $('restStopBanner')?.classList.add('hidden');
    });

    // #27 JSON Backup & Restore
    $('btnExportBackup')?.addEventListener('click', exportFullBackup);
    $('btnImportBackup')?.addEventListener('click', () => $('importBackupInput')?.click());
    $('importBackupInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importFullBackup(file);
      e.target.value = '';
    });

    // Offline Maps (#1) & PMTiles (v37)
    $('btnDownloadRouteOffline')?.addEventListener('click', () => startOfflineDownload('route'));
    $('btnOfflineArea')?.addEventListener('click', () => startOfflineDownload('area'));
    $('btnOfflineRoute')?.addEventListener('click', () => startOfflineDownload('route'));
    $('btnOfflineClear')?.addEventListener('click', () => clearOfflineTiles());
    $('btnLoadPmtiles')?.addEventListener('click', () => $('pmtilesFileInput')?.click());
    $('pmtilesFileInput')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) loadPmtilesFromFile(f);
      e.target.value = '';
    });
    $('btnLoadPmtilesUrl')?.addEventListener('click', () => {
      $('pmtilesUrlRow')?.classList.toggle('hidden');
      $('pmtilesUrlInput')?.focus();
    });
    $('btnApplyPmtilesUrl')?.addEventListener('click', () => loadPmtilesFromUrl($('pmtilesUrlInput')?.value || '', true));
    $('btnClearPmtiles')?.addEventListener('click', clearPmtilesArchive);

    // BT Intercom Voice Test (#6)
    $('btnTestVoice')?.addEventListener('click', () => {
      const pauseToggle = $('ttsPauseMusicToggle');
      if (pauseToggle) {
        state.ttsPauseMusic = pauseToggle.checked;
        syncTtsPausePref();
      }
      speakSpanish('Prueba de intercomunicador Bluetooth. En trescientos metros, girá a la derecha.', 'test');
      showFeedback('Prueba de voz', 'Emitiendo aviso por intercomunicador', 'ok', 'voice');
    });

    // Post-Trip Summary Modal (#13)
    $('btnCloseTripSummary')?.addEventListener('click', closeTripSummaryModal);
    $('btnSumOk')?.addEventListener('click', closeTripSummaryModal);
    $('tripSummaryModal')?.addEventListener('click', (e) => {
      if (e.target === $('tripSummaryModal')) closeTripSummaryModal();
    });
    $('btnSumResetTrip')?.addEventListener('click', () => {
      state.tripA = { distKm: 0, movingSec: 0, maxSpeedKmh: 0, maxAltM: null, elevGainM: 0, elevLossM: 0, lastTrackedAltM: null };
      state.maxSpeedKmh = 0;
      state.maxLeanLeft = 0;
      state.maxLeanRight = 0;
      state.maxBrakeG = 0;
      state.maxAccelG = 0;
      saveTrips();
      renderTelemetry();
      closeTripSummaryModal();
      showFeedback('Trip A reiniciado', 'Listo para el próximo viaje', 'ok', 'check');
    });

    // Native Media Controls (#27)
    $('btnMediaPrev')?.addEventListener('click', () => dispatchMedia('prev'));
    $('btnMediaPlay')?.addEventListener('click', () => dispatchMedia('play_pause'));
    $('btnMediaNext')?.addEventListener('click', () => dispatchMedia('next'));

    // Low-Fuel On-Route Detour Banner (#28)
    $('fuelRouteBanner')?.addEventListener('click', () => {
      const st = state.fuelDetourStation;
      if (!st) {
        searchNearbyPOI('gas_station');
        return;
      }
      $('fuelRouteBanner').classList.add('hidden');
      if (state.activeRoute) {
        addWaypointToRoute(st);
      } else {
        computeMotoRoute({ lat: st.lat, lng: st.lng }, st.name);
      }
    });

    // Alternative Route Chips (#2)
    $('routeAltRow')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-route-idx]');
      if (!chip) return;
      const idx = Number(chip.dataset.routeIdx);
      if (!Number.isNaN(idx)) selectCandidateRoute(idx, true);
    });

    // Sprint Timers Reset (#33)
    $('btnResetSprints')?.addEventListener('click', () => {
      state.best0to60 = null;
      state.best0to100 = null;
      state.maxBrakeG = 0;
      state.maxAccelG = 0;
      state.sprintArmed = true;
      state.sprintStartMs = 0;
      if ($('sprint60Val')) $('sprint60Val').textContent = '-- s';
      if ($('sprint100Val')) $('sprint100Val').textContent = '-- s';
      if ($('gPeakTag')) $('gPeakTag').textContent = '0.0G';
      triggerHaptic('tap');
      showFeedback('Cronómetros reiniciados', '0–60, 0–100 y picos G en cero', 'default', 'check');
    });

    // Refuel Calibration Modal (#29)
    $('btnCloseRefuel')?.addEventListener('click', closeRefuelModal);
    $('refuelModal')?.addEventListener('click', (e) => {
      if (e.target === $('refuelModal')) closeRefuelModal();
    });
    document.querySelectorAll('.refuel-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if ($('refuelLitersInput')) $('refuelLitersInput').value = btn.dataset.liters;
        triggerHaptic('tap');
      });
    });
    $('btnRefuelJustReset')?.addEventListener('click', () => applyRefuelCalibration(false));
    $('btnRefuelConfirm')?.addEventListener('click', () => applyRefuelCalibration(true));

    // Online / Offline status tracking (#6 / v41 No-Roaming safe)
    window.addEventListener('offline', () => {
      syncOfflineMode(false);
      showFeedback('Sin conexión móvil', 'Ruta en caché y Modo Flecha disponibles', 'warn', 'nav');
    });
    window.addEventListener('online', () => {
      syncOfflineMode(false);
      if (!state.noRoamingMode) {
        showFeedback('Conexión restablecida', 'OpenStreetMap y clima en línea', 'ok', 'check');
      }
    });

    async function triggerSosShare() {
      triggerHaptic('danger');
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
    }

    attachLongPress(
      $('btnSos'),
      () => { openManualSosCard(); },
      1000,
      () => {
        triggerHaptic('tap');
        showFeedback('Mantené 1s para SOS', 'Protección contra toques accidentales', 'warn', 'sos');
      }
    );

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
          if (state.searchOpen) renderFavoritesAndRecents();
          else hideSearchResults();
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

    // Tapping Favorites (#7), Waypoints (#3), Save Home/Work, or Destination Result
    $('searchResultsPanel').addEventListener('click', (e) => {
      if (e.target.closest('[data-close-results]')) {
        hideSearchResults();
        return;
      }

      // 1-Tap Quick On-Route POIs (#21)
      const poiBtn = e.target.closest('[data-poi-quick]');
      if (poiBtn) {
        searchNearbyPOI(poiBtn.dataset.poiQuick);
        return;
      }

      // 1-Tap Casa / Trabajo (#7)
      const favBtn = e.target.closest('[data-fav-slot]');
      if (favBtn) {
        const slot = favBtn.dataset.favSlot;
        const saved = state.favorites?.[slot];
        if (saved) {
          setSearchOpen(false);
          computeMotoRoute({ lat: saved.lat, lng: saved.lng }, slot === 'home' ? `Casa · ${saved.name}` : `Trabajo · ${saved.name}`);
        } else {
          const cur = getActiveCenter();
          setFavoriteSlot(slot, { name: 'Ubicación actual', address: '', lat: cur.lat, lng: cur.lng });
          renderFavoritesAndRecents();
        }
        return;
      }

      // Save result as Home or Work (#7)
      const saveHomeBtn = e.target.closest('[data-save-home-idx]');
      if (saveHomeBtn) {
        const picked = state.searchResults[Number(saveHomeBtn.dataset.saveHomeIdx)];
        if (picked) setFavoriteSlot('home', picked);
        return;
      }
      const saveWorkBtn = e.target.closest('[data-save-work-idx]');
      if (saveWorkBtn) {
        const picked = state.searchResults[Number(saveWorkBtn.dataset.saveWorkIdx)];
        if (picked) setFavoriteSlot('work', picked);
        return;
      }

      // Add as Intermediate Waypoint (#3)
      const wpBtn = e.target.closest('[data-wp-idx]');
      if (wpBtn) {
        const picked = state.searchResults[Number(wpBtn.dataset.wpIdx)];
        if (picked) {
          setSearchOpen(false);
          addWaypointToRoute(picked);
        }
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
        if ($('tripSummaryModal')?.classList.contains('open')) closeTripSummaryModal();
        else if ($('refuelModal')?.classList.contains('open')) closeRefuelModal();
        else if ($('settingsModal').classList.contains('open')) closeSettingsModal(true);
        else if (!$('mapToolsPopover')?.classList.contains('hidden')) toggleMapTools(false);
        else if (state.searchOpen) setSearchOpen(false);
        else hideSearchResults();
      }
    });

    $('btnCalibrateLean').addEventListener('click', () => {
      state.leanZero = state.rawLeanDeg;
      state.maxLeanLeft = 0;
      state.maxLeanRight = 0;
      localStorage.setItem(STORAGE_KEYS.LEAN_ZERO, String(state.leanZero));
      const peakEl = $('leanPeakTag');
      if (peakEl) peakEl.textContent = '0°I·0°D';
      renderLeanVisual(0);
      triggerHaptic('confirm');
      showFeedback('Inclinómetro a 0°', 'Picos Izq / Der reiniciados', 'ok', 'check');
    });

    $('btnQuickLimit')?.addEventListener('click', () => {
      const presetsKmh = [60, 80, 100, 110, 130];
      const next = presetsKmh.find((p) => p > state.speedLimit) || presetsKmh[0];
      state.speedLimit = next;
      state.manualLimitUntil = Date.now() + 180000;
      $('btnQuickLimit')?.classList.remove('auto-limit');
      localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(next));
      renderTelemetry();
      triggerHaptic('tap');
      const factor = state.unit === 'mph' ? 0.621371 : 1;
      const unitLbl = state.unit === 'mph' ? 'mph' : 'km/h';
      showFeedback(`Límite ${Math.round(next * factor)} ${unitLbl}`, 'Manual (3 min sin sobrescribir OSM)', 'default', 'check');
    });

    $('btnResetMaxSpeed')?.addEventListener('click', () => {
      state.maxSpeedKmh = 0;
      if (state.tripA) state.tripA.maxSpeedKmh = 0;
      saveTrips();
      renderTelemetry();
      triggerHaptic('tap');
      showFeedback('Máxima reiniciada', 'Nuevo registro desde 0', 'default', 'check');
    });

    // #29 Trip A long-press opens Refuel Calibration modal when >= 5 km logged
    attachLongPress($('tripACell'), () => {
      if (state.tripA.distKm >= 5) {
        openRefuelModal();
      } else {
        applyRefuelCalibration(false);
      }
    });

    attachLongPress($('tripBCell'), () => {
      state.tripB = { distKm: 0, movingSec: 0 };
      saveTrips();
      renderTelemetry();
      showFeedback('Trip B reiniciado', 'Parcial en 0.0', 'ok', 'check');
    });

    $('fuelBarWrap').addEventListener('click', (e) => {
      if (e.target.closest('#btnLoadProfile')) return;
      searchNearbyPOI('gas_station');
    });

    // #31 Fuel Load Profile cycler (Solo -> Cargado -> Viento)
    $('btnLoadProfile')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const ids = LOAD_PROFILES.map((p) => p.id);
      const next = ids[(ids.indexOf(state.loadProfile) + 1) % ids.length];
      applyLoadProfile(next, true);
    });

    // #15 On-Route Fuel Stop Planner button
    $('fuelPlanBanner')?.addEventListener('click', () => findFuelStopOnRoute());

    // #8 / v41 Crash Detection Countdown, Mountain SOS Copy, GPX Export & Barometer Calibration Controls
    $('btnCrashCancel')?.addEventListener('click', cancelCrashCountdown);
    $('btnCrashCopyCoords')?.addEventListener('click', () => {
      const info = renderCrashMountainCard();
      if (window.AndroidCockpit && typeof window.AndroidCockpit.share === 'function') {
        window.AndroidCockpit.share('SOS MotoCockpit', info.shareBody);
        showFeedback('Coords compartidas', info.coordsStr, 'ok', 'check');
        return;
      }
      navigator.clipboard?.writeText(info.shareBody).catch(() => {});
      showFeedback('Coords copiadas', info.coordsStr, 'ok', 'check');
    });
    $('btnCrashSendNow')?.addEventListener('click', sendCrashSosNow);
    $('btnExportGpx')?.addEventListener('click', exportGpxTrack);
    $('btnSettingsExportGpx')?.addEventListener('click', exportGpxTrack);
    $('btnBaroCalibApply')?.addEventListener('click', () => {
      calibrateBaroToAltitude($('baroCalibAltInput')?.value, 'Manual');
    });
    $('btnBaroCalibAuto')?.addEventListener('click', () => {
      const c = getActiveCenter();
      const near = findNearestMountainPass(c.lat, c.lng);
      if (near && near.distKm <= 15) {
        if ($('baroCalibAltInput')) $('baroCalibAltInput').value = String(near.pass.altM);
        calibrateBaroToAltitude(near.pass.altM, near.pass.name);
        return;
      }
      if (typeof state.altitudeM === 'number' && Number.isFinite(state.altitudeM)) {
        if ($('baroCalibAltInput')) $('baroCalibAltInput').value = String(Math.round(state.altitudeM));
        calibrateBaroToAltitude(state.altitudeM, 'GPS');
        return;
      }
      showFeedback('Sin cota disponible', 'Sin hito cercano ni GPS', 'warn', 'warn');
    });
    $('btnTestCrash')?.addEventListener('click', () => {
      closeSettingsModal(false);
      triggerCrashCountdown('Simulacro de prueba · Podés cancelar ahora');
    });

    $('btnZoomIn').addEventListener('click', () => {
      state.lastManualZoomTime = Date.now();
      if (state.map) state.map.zoomIn({ duration: state.reducedMotion ? 0 : 220 });
    });
    $('btnZoomOut').addEventListener('click', () => {
      state.lastManualZoomTime = Date.now();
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
      syncWindAnimLoop();
      showFeedback(
        state.windOverlayEnabled ? 'Capa de viento' : 'Viento oculto',
        state.windOverlayEnabled ? 'HUD y partículas activos' : 'Mapa limpio',
        'default',
        'wind'
      );
    });

    $('btnRainRadar')?.addEventListener('click', () => {
      setRainRadarEnabled(!state.rainRadarEnabled, true);
    });
    $('btnRainRadarPlay')?.addEventListener('click', () => {
      toggleRainRadarPlay();
    });
    $('btnRainRadarClose')?.addEventListener('click', () => {
      setRainRadarEnabled(false, true);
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

    $('btnSkipWaypoint')?.addEventListener('click', () => {
      skipCurrentWaypoint();
    });

    $('btnVoiceToggle').addEventListener('click', () => {
      state.voiceEnabled = !state.voiceEnabled;
      try { localStorage.setItem(STORAGE_KEYS.VOICE_ENABLED, String(state.voiceEnabled)); } catch (_) {}
      syncVoiceButtons();
      if (!state.voiceEnabled) {
        stopSpeech();
      } else {
        speakSpanish('Guía por voz activada', 'test');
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

    $('btnClearRoute').addEventListener('click', () => {
      const hadTrip = state.activeRoute?.active && state.tripA.distKm >= 0.3;
      const destLbl = state.activeRoute?.destLabel || 'Viaje finalizado';
      clearRoute(true);
      if (hadTrip) {
        openTripSummaryModal(`Ruta finalizada · ${destLbl}`);
      }
    });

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

    $('settingsTabRail')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.settings-rail-btn');
      if (!btn) return;
      triggerHaptic('tap');
      setSettingsTab(btn.dataset.settingsTab);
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

    document.querySelectorAll('.accent-swatches .swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.accent = btn.dataset.accent;
        applyGlassAppearance();
      });
    });

    $('skinSegmented')?.addEventListener('click', (e) => {
      const opt = e.target.closest('.skin-opt');
      if (!opt) return;
      pendingSkin = opt.dataset.skin;
      applySkin(pendingSkin, false);
    });

    $('gloveModeToggle')?.addEventListener('change', (e) => {
      applyGloveMode(e.target.checked, false);
    });

    $('freeRideVoiceToggle')?.addEventListener('change', () => {
      syncFreeRideVoiceSettingsUI();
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
        const nextMapPois = $('mapPoisToggle') ? $('mapPoisToggle').checked : state.mapPoisLayerEnabled;
        const nextBuildings3d = $('buildings3dToggle') ? $('buildings3dToggle').checked : state.buildings3dEnabled;
        state.unit = pendingUnit;
        state.headingMode = pendingHeadingMode;
        if (state.headingMode === 'gps') state.headingSource = 'GPS';
        state.speedLimit = Number($('speedLimitInput').value || 110);
        state.fuelRangeKm = Number($('fuelRangeInput').value || 360);
        if ($('tankLitersInput')) state.tankLiters = Number($('tankLitersInput').value || 16);
        state.odoKm = Number($('odoInput').value || 0);
        state.autoRideMode = $('autoRideToggle').checked;
        if ($('autoThemeToggle')) state.autoTheme = $('autoThemeToggle').checked;
        if ($('autoZoomToggle')) state.autoZoom = $('autoZoomToggle').checked;
        if ($('autoSpeedLimitToggle')) state.autoSpeedLimit = $('autoSpeedLimitToggle').checked;
        if ($('ecoThermalToggle')) state.ecoThermalEnabled = $('ecoThermalToggle').checked;
        if ($('ttsPauseMusicToggle')) state.ttsPauseMusic = $('ttsPauseMusicToggle').checked;
        if ($('autoVolumeToggle')) state.autoVolume = $('autoVolumeToggle').checked;
        if ($('gloveModeToggle')) applyGloveMode($('gloveModeToggle').checked, true);
        if ($('volumeButtonsToggle')) state.volumeButtonsEnabled = $('volumeButtonsToggle').checked;
        if ($('lightSensorToggle')) state.lightSensorEnabled = $('lightSensorToggle').checked;
        if ($('bleBaroToggle')) state.bleBaroEnabled = $('bleBaroToggle').checked;
        state.buildings3dEnabled = nextBuildings3d;
        if ($('noRoamingToggle')) {
          state.noRoamingMode = Boolean($('noRoamingToggle').checked);
          localStorage.setItem(STORAGE_KEYS.NO_ROAMING, String(state.noRoamingMode));
        }
        if ($('gpxTrackToggle')) {
          state.gpxRecordingEnabled = Boolean($('gpxTrackToggle').checked);
          localStorage.setItem(STORAGE_KEYS.GPX_RECORDING, String(state.gpxRecordingEnabled));
        }
        if ($('restReminderToggle')) state.restReminderEnabled = $('restReminderToggle').checked;
        if ($('crashDetectToggle')) state.crashDetect = $('crashDetectToggle').checked;
        if ($('emergencyContactInput')) state.emergencyPhone = $('emergencyContactInput').value.trim();
        applySkin(pendingSkin, true);
        if ($('mediaBarToggle')) state.mediaBarEnabled = $('mediaBarToggle').checked;
        state.reducedMotion = $('reduceMotionToggle').checked;

        localStorage.setItem(STORAGE_KEYS.UNIT, state.unit);
        localStorage.setItem(STORAGE_KEYS.HEADING_MODE, state.headingMode);
        localStorage.setItem(STORAGE_KEYS.SPEED_LIMIT, String(state.speedLimit));
        localStorage.setItem(STORAGE_KEYS.FUEL_RANGE, String(state.fuelRangeKm));
        localStorage.setItem(STORAGE_KEYS.TANK_LITERS, String(state.tankLiters));
        localStorage.setItem(STORAGE_KEYS.AUTO_RIDE, String(state.autoRideMode));
        localStorage.setItem(STORAGE_KEYS.AUTO_THEME, String(state.autoTheme));
        localStorage.setItem(STORAGE_KEYS.AUTO_ZOOM, String(state.autoZoom));
        localStorage.setItem(STORAGE_KEYS.AUTO_SPEED_LIMIT, String(state.autoSpeedLimit));
        localStorage.setItem(STORAGE_KEYS.ECO_THERMAL, String(state.ecoThermalEnabled));
        localStorage.setItem(STORAGE_KEYS.TTS_PAUSE_MUSIC, String(state.ttsPauseMusic));
        localStorage.setItem(STORAGE_KEYS.AUTO_VOLUME, String(state.autoVolume));
        localStorage.setItem(STORAGE_KEYS.VOLUME_BUTTONS, String(state.volumeButtonsEnabled));
        localStorage.setItem(STORAGE_KEYS.LIGHT_SENSOR, String(state.lightSensorEnabled));
        localStorage.setItem(STORAGE_KEYS.BLE_BARO, String(state.bleBaroEnabled));
        localStorage.setItem(STORAGE_KEYS.BUILDINGS_3D, String(state.buildings3dEnabled));
        localStorage.setItem(STORAGE_KEYS.MAP_POIS_LAYER, String(nextMapPois));
        localStorage.setItem(STORAGE_KEYS.REST_REMINDER, String(state.restReminderEnabled));
        localStorage.setItem(STORAGE_KEYS.CRASH_DETECT, String(state.crashDetect));
        localStorage.setItem(STORAGE_KEYS.EMERGENCY_PHONE, state.emergencyPhone);
        localStorage.setItem(STORAGE_KEYS.MEDIA_BAR, String(state.mediaBarEnabled));
        localStorage.setItem(STORAGE_KEYS.ACCENT, state.accent);
        localStorage.setItem(STORAGE_KEYS.REDUCED_MOTION, String(state.reducedMotion));

        syncOfflineMode(false);
        syncGpxStatsUI();
        syncBleBaroNative();
        sync3dBuildingsVisibility();
        if (nextMapPois !== state.mapPoisLayerEnabled) {
          setMapPoisLayerEnabled(nextMapPois, false);
        }
        if (!state.ecoThermalEnabled && state.ecoThermalActive) {
          setEcoThermalActive(false, false);
        }
        if (!state.restReminderEnabled) {
          $('restStopBanner')?.classList.add('hidden');
        }
        syncTtsPausePref();
        syncVolumeButtonsPref();
        updateAutoVolumeBySpeed(state.speedKmh);

        if (nextRadars !== state.radarsEnabled) {
          setRadarsEnabled(nextRadars, false);
        }
        if ($('dangerZonesToggle')) {
          const nextDz = $('dangerZonesToggle').checked;
          if (nextDz !== state.dangerZonesEnabled) {
            setDangerZonesEnabled(nextDz, false);
          }
        }
        if ($('avoidDangerToggle')) {
          state.avoidDangerZones = Boolean($('avoidDangerToggle').checked);
          localStorage.setItem(STORAGE_KEYS.AVOID_DANGER_ZONES, String(state.avoidDangerZones));
        }
        if ($('freeRideVoiceToggle')) {
          state.freeRideVoice = Boolean($('freeRideVoiceToggle').checked);
          localStorage.setItem(STORAGE_KEYS.FREE_RIDE_VOICE, String(state.freeRideVoice));
        }
        if ($('dangerVoiceFreeRideToggle')) {
          state.dangerVoiceFreeRide = state.freeRideVoice && Boolean($('dangerVoiceFreeRideToggle').checked);
          localStorage.setItem(STORAGE_KEYS.DANGER_VOICE_FREE_RIDE, String(state.dangerVoiceFreeRide));
        }
        if ($('strictNightDangerToggle')) {
          state.strictNightDanger = Boolean($('strictNightDangerToggle').checked);
          localStorage.setItem(STORAGE_KEYS.STRICT_NIGHT_DANGER, String(state.strictNightDanger));
          evaluateDangerZoneProximity();
        }
        renderCurrentRoadPill();

        saveTrips();
        applyGlassAppearance();
        syncMediaPillVisibility();
        renderTelemetry();
        if (state.autoTheme) {
          state.manualThemeOverride = false;
          checkAutoThemeBySun();
        }

        saveBtn.classList.remove('loading');
        closeSettingsModal(false);
        triggerHaptic('confirm');
        showFeedback('Ajustes guardados', 'Tablero actualizado', 'ok', 'check');
      }, state.reducedMotion ? 30 : 240);
    });

    document.addEventListener('pointerdown', requestWakeLockSilent, { once: true });
    document.addEventListener('visibilitychange', () => {
      syncWindAnimLoop();
      if (!document.hidden) {
        requestWakeLockSilent();
        syncNativeMediaState();
        pollThermalState();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    startClock();
    initBattery();
    bindEvents();
    initWindMapCanvas();
    syncModalInertState();
    initWebSensors();
    startGeolocation();
    startSmoothTelemetryLoop();
    renderTelemetry();

    // #2 Real Battery Thermal Monitor polling (every 15s)
    pollThermalState();
    setInterval(() => {
      if (!document.hidden) pollThermalState();
    }, 15000);

    // Sync real Android music active state (Play when playing, Pause when paused)
    syncNativeMediaState();
    if (window.AndroidCockpit && typeof window.AndroidCockpit.isMusicPlaying === 'function') {
      setInterval(() => {
        if (!document.hidden) syncNativeMediaState();
      }, 3000);
    }

    // #24 Superbike TFT Ignition Needle Sweep (0 -> 180 -> 0)
    runNeedleSweep();

    // #6 Restore cached active route if offline / returning to trip
    restoreCachedRouteIfAvailable();

    // Immediately preload weather/wind & OpenStreetMap vector map (zero API keys)
    const initCenter = getActiveCenter();
    try {
      if (new URLSearchParams(window.location.search || '').get('qaNoRoaming') === '1') {
        state.noRoamingMode = true;
      }
    } catch (_) {}
    syncOfflineMode(false);
    syncGpxStatsUI();
    hydrateCachedWeather();
    initPresetDangerPack();
    initOfflineRadarsPack();
    initOfflinePoisPack();
    syncPmtilesSettingsUI();
    syncBleBaroNative();
    const savedPmUrl = localStorage.getItem(STORAGE_KEYS.PMTILES_URL);
    if (savedPmUrl) {
      if ($('pmtilesUrlInput')) $('pmtilesUrlInput').value = savedPmUrl;
      if (!state.isOffline) {
        setTimeout(() => loadPmtilesFromUrl(savedPmUrl, false), 800);
      }
    }
    fetchWeather(initCenter.lat, initCenter.lng);
    initOsmMap();
    attachMapLongPress();
    if (state.rainRadarEnabled && !state.isOffline) {
      fetchRainViewerMeta(false);
    }
    setInterval(() => {
      if (!document.hidden && state.rainRadarEnabled && !state.isOffline) {
        fetchRainViewerMeta(false);
      }
    }, 600000);
    setTimeout(() => {
      if (window.__consumeNativeIncomingDestination) {
        window.__consumeNativeIncomingDestination();
      }
      try {
        const params = new URLSearchParams(window.location.search || '');
        if (params.get('qaNoRoaming') === '1') {
          state.noRoamingMode = true;
          syncOfflineMode(false);
        }
        const qaBaro = params.get('qaBaro');
        if (qaBaro !== null && Number.isFinite(Number(qaBaro))) {
          handleBarometerReading(Number(qaBaro), 'ble', -58, 88);
        }
        if (params.get('qaMapPois') === '1') {
          setMapPoisLayerEnabled(true, false);
        }
        if (params.get('qaPolyCircle') === '1') {
          startPolyDraw({ lng: -58.3816, lat: -34.6037 });
          setPolyDrawMode('circle');
        }
        if (params.get('qaSosChile') === '1') {
          state.lat = -32.8528;
          state.lng = -70.1256;
          state.altitudeM = 2800;
          openManualSosCard();
        }
        if (params.get('qaTripSum') === '1') {
          state.tripA = { distKm: 284.6, movingSec: 15840, maxSpeedKmh: 118, maxAltM: 3832, elevGainM: 3420, elevLossM: 2980, lastTrackedAltM: 12 };
          state.maxSpeedKmh = 118;
          state.maxLeanLeft = 29;
          state.maxLeanRight = 31;
          openTripSummaryModal('RN7 · Mendoza → Concón (QA)');
        }
        const destParam = params.get('dest');
        const qParam = params.get('q');
        const lblParam = params.get('label') || '';
        if (destParam) {
          const parsed = parseDestinationFromText(destParam);
          if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
            handleIncomingDestinationPayload({ lat: parsed.lat, lng: parsed.lng, label: lblParam || parsed.label });
          } else {
            handleIncomingDestinationPayload({ query: destParam, label: lblParam });
          }
        } else if (qParam) {
          handleIncomingDestinationPayload({ query: qParam, label: lblParam });
        }
      } catch (_) {}
    }, 450);
    setInterval(runDeadReckoningTick, 500);
    setInterval(() => {
      if (!document.hidden) updateCurrentRoadName();
    }, 4500);
    setInterval(() => {
      if (!document.hidden) renderBarometerUI();
    }, 10000);
  });
})();
