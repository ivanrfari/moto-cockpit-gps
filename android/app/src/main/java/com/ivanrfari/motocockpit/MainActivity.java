package com.ivanrfari.motocockpit;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.GnssStatus;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.location.OnNmeaMessageListener;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.Display;
import android.view.KeyEvent;
import android.view.Surface;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity implements SensorEventListener {

    private static final int REQ_LOCATION = 1001;
    private static final int REQ_FILE_PICK = 1002;
    private static final int REQ_BLE_SCAN = 1003;
    private static final ParcelUuid BARO_SERVICE_UUID =
            ParcelUuid.fromString("0000F0C7-0000-1000-8000-00805F9B34FB");
    private static final String APP_ORIGIN = "https://appassets.androidplatform.net";
    private static final String ENTRY_URL = APP_ORIGIN + "/assets/www/index.html";
    private static final long SENSOR_PUSH_INTERVAL_MS = 65L;

    private WebView webView;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private ValueCallback<Uri[]> filePathCallback;
    private long lastBackPressMs = 0L;

    // Hardware volume button controls (#19)
    private volatile boolean volumeButtonsEnabled = false;
    private long volUpDownAt = 0L;
    private long volDownDownAt = 0L;
    private boolean volUpLongFired = false;
    private boolean volDownLongFired = false;

    // Native Offline Vector Tile Disk Cache (#1) & Background Prefetcher
    private File tileCacheDir;
    private final ExecutorService tileExecutor = Executors.newFixedThreadPool(4);
    private final AtomicBoolean prefetchRunning = new AtomicBoolean(false);
    private boolean fgServiceStarted = false;

    // Native Android Navigation TextToSpeech (WebView's speechSynthesis is disabled on Android)
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingSpeech = null;
    private AudioManager audioManager;
    private AudioFocusRequest ttsFocusRequest;
    private AudioFocusRequest ttsPauseFocusRequest;
    private boolean ttsPauseMusic = false;
    private int autoVolBaseLevel = -1;
    private int autoVolCurrentBoost = 0;

    // Native Sensor Fusion (works on devices with full IMU AND budget devices like Moto G05 without compass/gyro)
    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private Sensor geoRotationSensor;
    private Sensor accelSensor;
    private Sensor magSensor;
    private Sensor gyroSensor;
    private Sensor lightSensor;
    private Sensor pressureSensor;

    private boolean hasCompass = false;
    private boolean hasGyro = false;
    private boolean hasAccel = false;
    private boolean hasLight = false;
    private boolean hasLocalBaro = false;
    private boolean webPageReady = false;

    private final float[] gravity = new float[3];
    private final float[] geomagnetic = new float[3];
    private final float[] rotMatrix = new float[9];
    private final float[] remappedMatrix = new float[9];
    private boolean hasGravitySample = false;
    private boolean hasMagSample = false;

    private float latestAzimuth = Float.NaN;
    private float latestLeanDeg = Float.NaN;
    private float latestLongG = 0f;
    private float latestPeakTotalG = 1f;
    private float latestLux = Float.NaN;
    private float latestLocalBaroHpa = Float.NaN;
    private long lastSensorPushMs = 0L;
    private long lastLightPushMs = 0L;
    private long lastLocalBaroPushMs = 0L;

    // BLE Barometer Receiver (v39: S24 FE companion bridge -> Moto G05)
    private BluetoothLeScanner bleScanner;
    private volatile boolean bleBaroEnabled = true;
    private volatile boolean bleBaroScanning = false;
    private volatile float latestBaroHpa = Float.NaN;
    private volatile String latestBaroSource = "";
    private volatile int latestBaroRssi = 0;
    private volatile long latestBaroAtMs = 0L;
    private volatile int latestBaroPeerBat = -1;
    private volatile long lastBleBaroPushMs = 0L;
    private volatile boolean blePermRequestedOnce = false;

    // Native Android GNSS (#7): 1Hz GPS + satellite count + NMEA MSL altitude
    private LocationManager locationManager;
    private LocationListener nativeLocListener;
    private GnssStatus.Callback gnssStatusCallback;
    private OnNmeaMessageListener nmeaListener;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean nativeGpsRegistered = false;
    private volatile int satUsed = 0;
    private volatile int satTotal = 0;
    private volatile double nmeaMslAltM = Double.NaN;
    private volatile double nmeaGeoidSepM = Double.NaN;
    private volatile long nmeaMslAtMs = 0L;
    private volatile long lastGpsFixMs = 0L;
    private volatile Location pendingLastKnownLoc = null;
    private volatile String pendingIncomingIntentJson = null;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep screen permanently awake while riding
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            getWindow().setAttributes(lp);
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        tileCacheDir = new File(getFilesDir(), "tile_cache");
        if (!tileCacheDir.exists()) {
            tileCacheDir.mkdirs();
        }

        initNativeSensors();
        initNativeTts();
        startForegroundServiceIfPermitted();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);

        enableImmersiveFullscreen();
        requestLocationPermissionsIfNeeded();

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new CockpitBridge(), "AndroidCockpit");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                WebResourceResponse local = assetLoader.shouldInterceptRequest(uri);
                if (local != null) return local;
                if (uri != null && "GET".equalsIgnoreCase(request.getMethod())) {
                    String host = uri.getHost();
                    if (isCacheableTileHost(host)) {
                        return serveOrCacheTile(uri.toString());
                    }
                }
                return null;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                webPageReady = true;
                if (pendingLastKnownLoc != null) {
                    Location cached = pendingLastKnownLoc;
                    pendingLastKnownLoc = null;
                    pushNativeLocation(cached);
                }
                if (pendingIncomingIntentJson != null) {
                    dispatchIncomingIntentToWeb();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return false;
                String host = uri.getHost();
                if ("appassets.androidplatform.net".equals(host)) {
                    return false;
                }
                openExternalUri(uri);
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (hasLocationPermission()) {
                    callback.invoke(origin, true, true);
                } else {
                    pendingGeoOrigin = origin;
                    pendingGeoCallback = callback;
                    requestLocationPermissionsIfNeeded();
                }
            }

            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView temp = new WebView(MainActivity.this);
                temp.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                        if (req != null && req.getUrl() != null) {
                            openExternalUri(req.getUrl());
                        }
                        v.destroy();
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(temp);
                resultMsg.sendToTarget();
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams fileChooserParams) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "application/geo+json", "application/vnd.google-earth.kml+xml", "text/xml", "application/xml", "text/plain", "*/*"});
                    startActivityForResult(Intent.createChooser(intent, "Importar archivo MotoCockpit"), REQ_FILE_PICK);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(ENTRY_URL);
        }
        handleIncomingIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    private void dispatchIncomingIntentToWeb() {
        if (webView == null || !webPageReady) return;
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__consumeNativeIncomingDestination && window.__consumeNativeIncomingDestination();",
                        null
                );
            }
        });
    }

    private void handleIncomingIntent(final Intent intent) {
        if (intent == null) return;
        final String action = intent.getAction();
        if (action == null) return;

        String rawUrl = null;
        String rawText = null;
        String subject = null;
        String source = "intent";

        if (Intent.ACTION_VIEW.equals(action)) {
            Uri data = intent.getData();
            if (data == null) return;
            rawUrl = data.toString();
            source = "view";
        } else if (Intent.ACTION_SEND.equals(action) && "text/plain".equals(intent.getType())) {
            rawText = intent.getStringExtra(Intent.EXTRA_TEXT);
            subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            if (rawText == null || rawText.trim().isEmpty()) return;
            source = "share";
        } else {
            return;
        }

        final String finalRawUrl = rawUrl;
        final String finalRawText = rawText;
        final String finalSubject = subject;
        final String finalSource = source;

        final boolean needsRedirect = needsShortUrlResolution(finalRawUrl != null ? finalRawUrl : finalRawText);
        if (needsRedirect) {
            tileExecutor.execute(() -> {
                String candidate = finalRawUrl != null ? finalRawUrl : extractFirstUrl(finalRawText);
                String resolved = candidate != null ? followShortUrlRedirects(candidate, 5) : candidate;
                JSONObject parsed = parseIncomingDestination(resolved, finalRawText, finalSubject, finalSource);
                if (parsed != null) {
                    pendingIncomingIntentJson = parsed.toString();
                    dispatchIncomingIntentToWeb();
                }
            });
        } else {
            JSONObject parsed = parseIncomingDestination(finalRawUrl, finalRawText, finalSubject, finalSource);
            if (parsed != null) {
                pendingIncomingIntentJson = parsed.toString();
                dispatchIncomingIntentToWeb();
            }
        }
    }

    private boolean needsShortUrlResolution(String text) {
        if (text == null) return false;
        String low = text.toLowerCase(Locale.US);
        return low.contains("maps.app.goo.gl/") || low.contains("goo.gl/maps") || low.contains("g.co/maps");
    }

    private String extractFirstUrl(String text) {
        if (text == null) return null;
        Matcher m = Pattern.compile("(https?://\\S+|geo:\\S+)", Pattern.CASE_INSENSITIVE).matcher(text);
        return m.find() ? m.group(1) : null;
    }

    private String followShortUrlRedirects(String startUrl, int maxHops) {
        String current = startUrl;
        for (int i = 0; i < maxHops; i++) {
            if (extractCoordsFromString(current) != null) return current;
            HttpURLConnection conn = null;
            try {
                URL u = new URL(current);
                String host = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.US);
                if (!(host.contains("goo.gl") || host.contains("g.co") || host.contains("google.com"))) {
                    return current;
                }
                conn = (HttpURLConnection) u.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(5000);
                conn.setRequestMethod("GET");
                conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 15; Moto G05) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36");
                int code = conn.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = conn.getHeaderField("Location");
                    if (loc == null || loc.trim().isEmpty()) return current;
                    current = new URL(u, loc).toString();
                    if (extractCoordsFromString(current) != null) return current;
                } else {
                    return current;
                }
            } catch (Exception ignored) {
                return current;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return current;
    }

    private double[] extractCoordsFromString(String input) {
        if (input == null || input.isEmpty()) return null;
        String[] patterns = new String[]{
                "!3d(-?\\d{1,3}\\.\\d+)!4d(-?\\d{1,3}\\.\\d+)",
                "[?&](?:q|ll|query|destination|daddr)=(-?\\d{1,3}\\.\\d+)(?:,|%2C|\\+|\\s)+(-?\\d{1,3}\\.\\d+)",
                "/@(-?\\d{1,3}\\.\\d+),(-?\\d{1,3}\\.\\d+)",
                "geo:(-?\\d{1,3}\\.\\d+),(-?\\d{1,3}\\.\\d+)"
        };
        for (int i = 0; i < patterns.length; i++) {
            Matcher m = Pattern.compile(patterns[i], Pattern.CASE_INSENSITIVE).matcher(input);
            if (m.find()) {
                try {
                    double lat = Double.parseDouble(m.group(1));
                    double lng = Double.parseDouble(m.group(2));
                    if (i == 3 && Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) {
                        continue;
                    }
                    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                        return new double[]{lat, lng};
                    }
                } catch (Exception ignored) {
                }
            }
        }
        return null;
    }

    private String safeUrlDecode(String raw) {
        if (raw == null) return "";
        try {
            return URLDecoder.decode(raw.replace('+', ' '), "UTF-8").trim();
        } catch (Exception ignored) {
            return raw.replace('+', ' ').trim();
        }
    }

    private String extractLabelFromUrl(String url) {
        if (url == null || url.isEmpty()) return "";
        Matcher placeM = Pattern.compile("/place/([^/@?]+)", Pattern.CASE_INSENSITIVE).matcher(url);
        if (placeM.find()) {
            String decoded = safeUrlDecode(placeM.group(1));
            if (!decoded.isEmpty() && !decoded.matches("^-?\\d+\\.\\d+,-?\\d+\\.\\d+$")) {
                return decoded;
            }
        }
        Matcher geoLbl = Pattern.compile("\\(([^)]+)\\)").matcher(url);
        if (geoLbl.find()) {
            String decoded = safeUrlDecode(geoLbl.group(1));
            if (!decoded.isEmpty()) return decoded;
        }
        return "";
    }

    private String extractQueryParam(String url) {
        if (url == null || url.isEmpty()) return "";
        Matcher m = Pattern.compile("[?&](?:q|query|destination)=([^&#]+)", Pattern.CASE_INSENSITIVE).matcher(url);
        if (m.find()) {
            String val = safeUrlDecode(m.group(1));
            val = val.replaceAll("\\([^)]*\\)", "").trim();
            if (!val.isEmpty() && !val.matches("^-?\\d+\\.\\d+[,\\s]+-?\\d+\\.\\d+$")) {
                return val;
            }
        }
        return "";
    }

    private JSONObject parseIncomingDestination(String resolvedUrl, String rawText, String subject, String source) {
        try {
            String embeddedUrl = resolvedUrl != null ? resolvedUrl : extractFirstUrl(rawText);
            double[] coords = embeddedUrl != null ? extractCoordsFromString(embeddedUrl) : null;
            if (coords == null && rawText != null) {
                coords = extractCoordsFromString(rawText);
            }

            String label = extractLabelFromUrl(embeddedUrl);
            if (label.isEmpty() && subject != null && !subject.trim().isEmpty()) {
                label = subject.trim();
            }
            if (label.isEmpty() && rawText != null) {
                String[] lines = rawText.split("\\r?\\n");
                for (String line : lines) {
                    String trimmed = line.trim();
                    if (!trimmed.isEmpty() && !trimmed.toLowerCase(Locale.US).startsWith("http") && !trimmed.toLowerCase(Locale.US).startsWith("geo:")) {
                        label = trimmed.length() > 64 ? trimmed.substring(0, 64).trim() : trimmed;
                        break;
                    }
                }
            }

            String query = extractQueryParam(embeddedUrl);
            if (query.isEmpty() && coords == null) {
                if (!label.isEmpty()) {
                    query = label;
                } else if (rawText != null && !rawText.trim().isEmpty()) {
                    query = rawText.trim();
                }
            }

            if (coords == null && query.isEmpty()) return null;

            JSONObject obj = new JSONObject();
            obj.put("source", source);
            if (coords != null) {
                obj.put("lat", coords[0]);
                obj.put("lng", coords[1]);
            }
            if (!label.isEmpty()) obj.put("label", label);
            if (!query.isEmpty()) obj.put("query", query);
            return obj;
        } catch (Exception ignored) {
            return null;
        }
    }

    private void initNativeSensors() {
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager == null) return;

        accelSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        magSensor = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        gyroSensor = sensorManager.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
        rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        geoRotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        lightSensor = sensorManager.getDefaultSensor(Sensor.TYPE_LIGHT);
        pressureSensor = sensorManager.getDefaultSensor(Sensor.TYPE_PRESSURE);

        hasAccel = accelSensor != null;
        hasGyro = gyroSensor != null;
        hasLight = lightSensor != null;
        hasLocalBaro = pressureSensor != null;
        // True physical/geomagnetic compass check (Moto G05 has no magnetometer/gyro)
        hasCompass = (magSensor != null) || (rotationSensor != null) || (geoRotationSensor != null);
    }

    private void registerSensors() {
        if (sensorManager == null) return;
        if (hasAccel) {
            sensorManager.registerListener(this, accelSensor, SensorManager.SENSOR_DELAY_UI);
        }
        if (hasLight) {
            sensorManager.registerListener(this, lightSensor, SensorManager.SENSOR_DELAY_NORMAL);
        }
        if (hasLocalBaro) {
            sensorManager.registerListener(this, pressureSensor, SensorManager.SENSOR_DELAY_NORMAL);
        }
        if (hasCompass) {
            if (rotationSensor != null) {
                sensorManager.registerListener(this, rotationSensor, SensorManager.SENSOR_DELAY_UI);
            } else if (geoRotationSensor != null) {
                sensorManager.registerListener(this, geoRotationSensor, SensorManager.SENSOR_DELAY_UI);
            } else if (magSensor != null) {
                sensorManager.registerListener(this, magSensor, SensorManager.SENSOR_DELAY_UI);
            }
        }
    }

    private void unregisterSensors() {
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
    }

    @SuppressWarnings("deprecation")
    private int getDisplayRotation() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Display d = getDisplay();
            return d != null ? d.getRotation() : Surface.ROTATION_90;
        }
        WindowManager wm = getWindowManager();
        if (wm != null && wm.getDefaultDisplay() != null) {
            return wm.getDefaultDisplay().getRotation();
        }
        return Surface.ROTATION_90;
    }

    private void computeTiltCompensatedAzimuth(float[] rawRotationMatrix) {
        int rotation = getDisplayRotation();
        int axisX = SensorManager.AXIS_X;
        int axisY = SensorManager.AXIS_Y;

        // Verified right-handed display remapping: col0 = Screen Right, col1 = Screen Top
        if (rotation == Surface.ROTATION_90) {
            axisX = SensorManager.AXIS_MINUS_Y;
            axisY = SensorManager.AXIS_X;
        } else if (rotation == Surface.ROTATION_180) {
            axisX = SensorManager.AXIS_MINUS_X;
            axisY = SensorManager.AXIS_MINUS_Y;
        } else if (rotation == Surface.ROTATION_270) {
            axisX = SensorManager.AXIS_Y;
            axisY = SensorManager.AXIS_MINUS_X;
        }

        if (!SensorManager.remapCoordinateSystem(rawRotationMatrix, axisX, axisY, remappedMatrix)) {
            return;
        }

        // Upright/tilted on handlebar (|R[8]| < 0.78): project back-of-phone (-Z) onto East/North
        // Flat (|R[8]| >= 0.78): project top-of-screen (+Y_screen) onto East/North
        double east;
        double north;
        if (Math.abs(remappedMatrix[8]) < 0.78f) {
            east = -remappedMatrix[2];
            north = -remappedMatrix[5];
        } else {
            east = remappedMatrix[1];
            north = remappedMatrix[4];
        }

        if (east * east + north * north < 0.01) return;
        double deg = Math.toDegrees(Math.atan2(east, north));
        latestAzimuth = (float) ((deg + 360.0) % 360.0);
    }

    private void computeLeanFromGravity() {
        int rotation = getDisplayRotation();
        float gx = gravity[0];
        float gy = gravity[1];

        double leanRad;
        if (rotation == Surface.ROTATION_90) {
            leanRad = Math.atan2(gy, gx);
        } else if (rotation == Surface.ROTATION_270) {
            leanRad = Math.atan2(-gy, -gx);
        } else if (rotation == Surface.ROTATION_180) {
            leanRad = Math.atan2(gx, -gy);
        } else {
            leanRad = Math.atan2(-gx, gy);
        }
        float rawDeg = (float) Math.toDegrees(leanRad);
        if (!Float.isNaN(rawDeg)) {
            latestLeanDeg = Math.max(-65f, Math.min(65f, rawDeg));
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        int type = event.sensor.getType();
        if (type == Sensor.TYPE_ACCELEROMETER) {
            final float ax = event.values[0];
            final float ay = event.values[1];
            final float az = event.values[2];
            final float totalG = (float) (Math.sqrt(ax * ax + ay * ay + az * az) / 9.80665);
            if (totalG > latestPeakTotalG) {
                latestPeakTotalG = totalG;
            }
            final float alpha = 0.22f;
            if (!hasGravitySample) {
                System.arraycopy(event.values, 0, gravity, 0, 3);
                hasGravitySample = true;
            } else {
                // High-pass linear forward/braking G along phone Z axis (upright on handlebar)
                float linZ = event.values[2] - gravity[2];
                float rawG = Math.max(-2.0f, Math.min(2.0f, -linZ / 9.80665f));
                latestLongG += 0.30f * (rawG - latestLongG);

                gravity[0] += alpha * (event.values[0] - gravity[0]);
                gravity[1] += alpha * (event.values[1] - gravity[1]);
                gravity[2] += alpha * (event.values[2] - gravity[2]);
            }
            computeLeanFromGravity();

            if (hasCompass && rotationSensor == null && geoRotationSensor == null && hasMagSample) {
                if (SensorManager.getRotationMatrix(rotMatrix, null, gravity, geomagnetic)) {
                    computeTiltCompensatedAzimuth(rotMatrix);
                }
            }
        } else if (type == Sensor.TYPE_MAGNETIC_FIELD && hasCompass) {
            final float alpha = 0.2f;
            if (!hasMagSample) {
                System.arraycopy(event.values, 0, geomagnetic, 0, 3);
                hasMagSample = true;
            } else {
                geomagnetic[0] += alpha * (event.values[0] - geomagnetic[0]);
                geomagnetic[1] += alpha * (event.values[1] - geomagnetic[1]);
                geomagnetic[2] += alpha * (event.values[2] - geomagnetic[2]);
            }
            if (rotationSensor == null && geoRotationSensor == null && hasGravitySample) {
                if (SensorManager.getRotationMatrix(rotMatrix, null, gravity, geomagnetic)) {
                    computeTiltCompensatedAzimuth(rotMatrix);
                }
            }
        } else if ((type == Sensor.TYPE_ROTATION_VECTOR || type == Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR) && hasCompass) {
            SensorManager.getRotationMatrixFromVector(rotMatrix, event.values);
            computeTiltCompensatedAzimuth(rotMatrix);
        } else if (type == Sensor.TYPE_LIGHT && hasLight) {
            float rawLux = Math.max(0f, event.values[0]);
            latestLux = Float.isNaN(latestLux) ? rawLux : latestLux + 0.35f * (rawLux - latestLux);
            long nowLux = System.currentTimeMillis();
            if (webPageReady && webView != null && (nowLux - lastLightPushMs) >= 1500L) {
                lastLightPushMs = nowLux;
                final String luxArg = String.format(Locale.US, "%.1f", latestLux);
                webView.post(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__onNativeLightLux && window.__onNativeLightLux(" + luxArg + ");",
                                null
                        );
                    }
                });
            }
            return;
        } else if (type == Sensor.TYPE_PRESSURE && hasLocalBaro) {
            float rawHpa = event.values[0];
            if (Float.isFinite(rawHpa) && rawHpa >= 300f && rawHpa <= 1150f) {
                latestLocalBaroHpa = Float.isNaN(latestLocalBaroHpa)
                        ? rawHpa
                        : latestLocalBaroHpa + 0.25f * (rawHpa - latestLocalBaroHpa);
                long nowBaro = System.currentTimeMillis();
                boolean bleFresh = "ble".equals(latestBaroSource) && (nowBaro - latestBaroAtMs) < 10000L;
                if (!bleFresh && (nowBaro - lastLocalBaroPushMs) >= 1500L) {
                    lastLocalBaroPushMs = nowBaro;
                    latestBaroHpa = latestLocalBaroHpa;
                    latestBaroSource = "local";
                    latestBaroRssi = 0;
                    latestBaroPeerBat = -1;
                    latestBaroAtMs = nowBaro;
                    pushBarometerToWeb(latestLocalBaroHpa, "local", 0, -1);
                }
            }
            return;
        }

        long now = System.currentTimeMillis();
        if (webPageReady && webView != null && (now - lastSensorPushMs) >= SENSOR_PUSH_INTERVAL_MS) {
            lastSensorPushMs = now;
            final String azArg = (hasCompass && !Float.isNaN(latestAzimuth))
                    ? String.format(Locale.US, "%.2f", latestAzimuth)
                    : "null";
            final String leanArg = !Float.isNaN(latestLeanDeg)
                    ? String.format(Locale.US, "%.1f", latestLeanDeg)
                    : "null";
            final String gArg = String.format(Locale.US, "%.2f", latestLongG);
            final String peakArg = String.format(Locale.US, "%.2f", latestPeakTotalG);
            latestPeakTotalG = 1f;
            webView.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "window.__onNativeSensors && window.__onNativeSensors(" + azArg + "," + leanArg + "," + gArg + "," + peakArg + ");",
                            null
                    );
                }
            });
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Handled smoothly by GPS-priority heading fusion
    }

    @SuppressLint("MissingPermission")
    private void startNativeGps() {
        if (nativeGpsRegistered || !hasLocationPermission()) return;
        try {
            if (locationManager == null) {
                locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            }
            if (locationManager == null) return;

            if (nativeLocListener == null) {
                nativeLocListener = new LocationListener() {
                    @Override
                    public void onLocationChanged(Location location) {
                        pushNativeLocation(location);
                    }

                    @Override
                    public void onProviderEnabled(String provider) {}

                    @Override
                    public void onProviderDisabled(String provider) {}

                    @Override
                    @SuppressWarnings("deprecation")
                    public void onStatusChanged(String provider, int status, Bundle extras) {}
                };
            }

            if (gnssStatusCallback == null) {
                gnssStatusCallback = new GnssStatus.Callback() {
                    @Override
                    public void onSatelliteStatusChanged(GnssStatus status) {
                        int total = status.getSatelliteCount();
                        int used = 0;
                        for (int i = 0; i < total; i++) {
                            if (status.usedInFix(i)) used++;
                        }
                        satTotal = total;
                        satUsed = used;
                    }
                };
            }

            if (nmeaListener == null) {
                nmeaListener = (message, timestamp) -> {
                    if (message == null) return;
                    if (!message.startsWith("$GPGGA") && !message.startsWith("$GNGGA")) return;
                    try {
                        String[] parts = message.split(",");
                        if (parts.length >= 12 && !parts[6].isEmpty() && !"0".equals(parts[6])) {
                            if (!parts[9].isEmpty()) {
                                nmeaMslAltM = Double.parseDouble(parts[9]);
                                nmeaMslAtMs = SystemClock.elapsedRealtime();
                            }
                            if (!parts[11].isEmpty()) {
                                nmeaGeoidSepM = Double.parseDouble(parts[11]);
                            }
                        }
                    } catch (Exception ignored) {
                    }
                };
            }

            try {
                locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 800L, 0f, nativeLocListener, Looper.getMainLooper());
            } catch (Exception ignored) {
            }
            try {
                locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 4000L, 10f, nativeLocListener, Looper.getMainLooper());
            } catch (Exception ignored) {
            }
            try {
                locationManager.registerGnssStatusCallback(gnssStatusCallback, mainHandler);
            } catch (Exception ignored) {
            }
            try {
                locationManager.addNmeaListener(nmeaListener, mainHandler);
            } catch (Exception ignored) {
            }

            try {
                Location last = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
                if (last != null && (System.currentTimeMillis() - last.getTime()) < 300000L) {
                    if (webPageReady) {
                        pushNativeLocation(last);
                    } else {
                        pendingLastKnownLoc = last;
                    }
                }
            } catch (Exception ignored) {
            }

            nativeGpsRegistered = true;
        } catch (Exception ignored) {
        }
    }

    private void stopNativeGps() {
        if (!nativeGpsRegistered || locationManager == null) return;
        try {
            if (nativeLocListener != null) {
                locationManager.removeUpdates(nativeLocListener);
            }
        } catch (Exception ignored) {
        }
        try {
            if (gnssStatusCallback != null) {
                locationManager.unregisterGnssStatusCallback(gnssStatusCallback);
            }
        } catch (Exception ignored) {
        }
        try {
            if (nmeaListener != null) {
                locationManager.removeNmeaListener(nmeaListener);
            }
        } catch (Exception ignored) {
        }
        nativeGpsRegistered = false;
    }

    private void pushNativeLocation(final Location loc) {
        if (loc == null) return;
        long elapsed = SystemClock.elapsedRealtime();
        String provider = loc.getProvider();
        boolean isGps = LocationManager.GPS_PROVIDER.equals(provider);
        if (!isGps && (elapsed - lastGpsFixMs) < 10000L) {
            return;
        }
        if (isGps) {
            lastGpsFixMs = elapsed;
        }

        double altVal = Double.NaN;
        boolean isMsl = false;
        if (!Double.isNaN(nmeaMslAltM) && (elapsed - nmeaMslAtMs) < 5000L) {
            altVal = nmeaMslAltM;
            isMsl = true;
        } else if (loc.hasAltitude() && !Double.isNaN(nmeaGeoidSepM)) {
            altVal = loc.getAltitude() - nmeaGeoidSepM;
            isMsl = true;
        } else if (loc.hasAltitude()) {
            altVal = loc.getAltitude();
        }

        final String latArg = String.format(Locale.US, "%.7f", loc.getLatitude());
        final String lngArg = String.format(Locale.US, "%.7f", loc.getLongitude());
        final String speedArg = loc.hasSpeed() ? String.format(Locale.US, "%.3f", loc.getSpeed()) : "null";
        final String bearingArg = loc.hasBearing() ? String.format(Locale.US, "%.2f", loc.getBearing()) : "null";
        final String altArg = !Double.isNaN(altVal) ? String.format(Locale.US, "%.1f", altVal) : "null";
        final String accArg = loc.hasAccuracy() ? String.format(Locale.US, "%.1f", loc.getAccuracy()) : "15.0";
        final int used = satUsed;
        final int total = satTotal;
        final boolean mslFlag = isMsl;

        if (!webPageReady || webView == null) {
            pendingLastKnownLoc = loc;
            return;
        }
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__onNativeGps && window.__onNativeGps("
                                + latArg + "," + lngArg + "," + speedArg + "," + bearingArg + ","
                                + altArg + "," + accArg + "," + used + "," + total + "," + mslFlag + ");",
                        null
                );
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        registerSensors();
        startNativeGps();
        startBleBaroScan();
    }

    @Override
    protected void onPause() {
        stopBleBaroScan();
        stopNativeGps();
        unregisterSensors();
        super.onPause();
    }

    private boolean hasBleScanPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED;
        }
        return hasLocationPermission();
    }

    private void requestBleScanPermissionIfNeeded() {
        if (hasBleScanPermission()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            requestPermissions(new String[]{Manifest.permission.BLUETOOTH_SCAN}, REQ_BLE_SCAN);
        } else {
            requestLocationPermissionsIfNeeded();
        }
    }

    private final ScanCallback bleBaroScanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, ScanResult result) {
            if (result == null) return;
            ScanRecord rec = result.getScanRecord();
            if (rec == null) return;
            byte[] data = rec.getServiceData(BARO_SERVICE_UUID);
            if (data == null || data.length < 8) return;
            if (data[0] != 0x4D || data[1] != 0x43) return; // 'M','C'

            long centi = (data[2] & 0xFFL)
                    | ((data[3] & 0xFFL) << 8)
                    | ((data[4] & 0xFFL) << 16)
                    | ((data[5] & 0xFFL) << 24);
            float hPa = centi / 100.0f;
            if (!Float.isFinite(hPa) || hPa < 300f || hPa > 1150f) return;

            int batByte = data[7] & 0xFF;
            int peerBat = batByte <= 100 ? batByte : -1;
            int rssi = result.getRssi();

            latestBaroHpa = hPa;
            latestBaroSource = "ble";
            latestBaroRssi = rssi;
            latestBaroPeerBat = peerBat;
            latestBaroAtMs = System.currentTimeMillis();

            if (latestBaroAtMs - lastBleBaroPushMs >= 1200L) {
                lastBleBaroPushMs = latestBaroAtMs;
                pushBarometerToWeb(hPa, "ble", rssi, peerBat);
            }
        }
    };

    @SuppressLint("MissingPermission")
    private void startBleBaroScan() {
        if (!bleBaroEnabled || bleBaroScanning || !hasBleScanPermission()) return;
        try {
            BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = bm != null ? bm.getAdapter() : null;
            if (adapter == null || !adapter.isEnabled()) return;
            bleScanner = adapter.getBluetoothLeScanner();
            if (bleScanner == null) return;

            ScanFilter filter = new ScanFilter.Builder()
                    .setServiceUuid(BARO_SERVICE_UUID)
                    .build();
            ScanSettings settings = new ScanSettings.Builder()
                    .setScanMode(ScanSettings.SCAN_MODE_LOW_POWER)
                    .build();
            bleScanner.startScan(Collections.singletonList(filter), settings, bleBaroScanCallback);
            bleBaroScanning = true;
        } catch (Exception ignored) {
            bleBaroScanning = false;
        }
    }

    @SuppressLint("MissingPermission")
    private void stopBleBaroScan() {
        if (!bleBaroScanning) return;
        try {
            if (bleScanner != null && hasBleScanPermission()) {
                bleScanner.stopScan(bleBaroScanCallback);
            }
        } catch (Exception ignored) {
        }
        bleBaroScanning = false;
    }

    private void pushBarometerToWeb(final float hPa, final String source, final int rssi, final int peerBat) {
        if (!webPageReady || webView == null) return;
        final String hpaArg = String.format(Locale.US, "%.2f", hPa);
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__onNativeBarometer && window.__onNativeBarometer("
                                + hpaArg + ",'" + source + "'," + rssi + "," + peerBat + ");",
                        null
                );
            }
        });
    }

    private String getBleBaroStatusJson() {
        try {
            BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = bm != null ? bm.getAdapter() : null;
            boolean btOn = adapter != null && adapter.isEnabled();
            long ageMs = latestBaroAtMs > 0L ? (System.currentTimeMillis() - latestBaroAtMs) : -1L;

            JSONObject obj = new JSONObject();
            obj.put("enabled", bleBaroEnabled);
            obj.put("scanning", bleBaroScanning);
            obj.put("permitted", hasBleScanPermission());
            obj.put("btOn", btOn);
            obj.put("hasLocalBaro", hasLocalBaro);
            obj.put("pressureHpa", Float.isNaN(latestBaroHpa) ? JSONObject.NULL : latestBaroHpa);
            obj.put("source", latestBaroSource);
            obj.put("rssi", latestBaroRssi);
            obj.put("ageMs", ageMs);
            obj.put("peerBat", latestBaroPeerBat);
            return obj.toString();
        } catch (Exception ignored) {
            return "{}";
        }
    }

    private void openExternalUri(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) {
        }
    }

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void requestLocationPermissionsIfNeeded() {
        List<String> perms = new ArrayList<>();
        if (!hasLocationPermission()) {
            perms.add(Manifest.permission.ACCESS_FINE_LOCATION);
            perms.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !hasBleScanPermission() && !blePermRequestedOnce) {
            blePermRequestedOnce = true;
            perms.add(Manifest.permission.BLUETOOTH_SCAN);
        }
        if (!perms.isEmpty()) {
            requestPermissions(perms.toArray(new String[0]), REQ_LOCATION);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOCATION) {
            boolean granted = hasLocationPermission();
            if (granted) {
                startForegroundServiceIfPermitted();
                startNativeGps();
            }
            if (hasBleScanPermission() && bleBaroEnabled) {
                startBleBaroScan();
            }
            if (pendingGeoCallback != null) {
                pendingGeoCallback.invoke(pendingGeoOrigin, granted, granted);
                pendingGeoCallback = null;
                pendingGeoOrigin = null;
            }
        } else if (requestCode == REQ_BLE_SCAN) {
            if (hasBleScanPermission() && bleBaroEnabled) {
                startBleBaroScan();
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void enableImmersiveFullscreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            );
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_PICK && filePathCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    private void emitVolumeKeyAction(final String action) {
        if (webView == null || !webPageReady) return;
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__onHardwareVolumeKey && window.__onHardwareVolumeKey('" + action + "');",
                        null
                );
            }
        });
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (volumeButtonsEnabled) {
            int code = event.getKeyCode();
            int action = event.getAction();
            if (code == KeyEvent.KEYCODE_VOLUME_UP) {
                if (action == KeyEvent.ACTION_DOWN) {
                    if (event.getRepeatCount() == 0) {
                        volUpDownAt = SystemClock.uptimeMillis();
                        volUpLongFired = false;
                    } else if (!volUpLongFired && (SystemClock.uptimeMillis() - volUpDownAt) >= 480L) {
                        volUpLongFired = true;
                        emitVolumeKeyAction("vol_up_long");
                    }
                } else if (action == KeyEvent.ACTION_UP) {
                    if (!volUpLongFired) {
                        emitVolumeKeyAction("vol_up_short");
                    }
                    volUpLongFired = false;
                }
                return true;
            }
            if (code == KeyEvent.KEYCODE_VOLUME_DOWN) {
                if (action == KeyEvent.ACTION_DOWN) {
                    if (event.getRepeatCount() == 0) {
                        volDownDownAt = SystemClock.uptimeMillis();
                        volDownLongFired = false;
                    } else if (!volDownLongFired && (SystemClock.uptimeMillis() - volDownDownAt) >= 480L) {
                        volDownLongFired = true;
                        emitVolumeKeyAction("vol_down_long");
                    }
                } else if (action == KeyEvent.ACTION_UP) {
                    if (!volDownLongFired) {
                        emitVolumeKeyAction("vol_down_short");
                    }
                    volDownLongFired = false;
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (now - lastBackPressMs < 2000L) {
            super.onBackPressed();
        } else {
            lastBackPressMs = now;
            Toast.makeText(this, "Tocá atrás otra vez para salir", Toast.LENGTH_SHORT).show();
        }
    }

    private void initNativeTts() {
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        final AudioAttributes navAudioAttrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();

        ttsFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(navAudioAttrs)
                .setAcceptsDelayedFocusGain(false)
                .setOnAudioFocusChangeListener(focusChange -> { })
                .build();

        ttsPauseFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(navAudioAttrs)
                .setAcceptsDelayedFocusGain(false)
                .setOnAudioFocusChangeListener(focusChange -> { })
                .build();

        tts = new TextToSpeech(getApplicationContext(), status -> {
            if (status == TextToSpeech.SUCCESS && tts != null) {
                tts.setAudioAttributes(navAudioAttrs);
                Locale[] candidates = new Locale[]{
                        new Locale("es", "AR"),
                        new Locale("es", "ES"),
                        new Locale("es")
                };
                for (Locale loc : candidates) {
                    int res = tts.setLanguage(loc);
                    if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
                        break;
                    }
                }
                tts.setSpeechRate(1.04f);
                tts.setPitch(1.0f);
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {
                        notifyWebTtsState(true);
                    }

                    @Override
                    public void onDone(String utteranceId) {
                        abandonTtsFocus();
                        notifyWebTtsState(false);
                    }

                    @Override
                    @SuppressWarnings("deprecation")
                    public void onError(String utteranceId) {
                        abandonTtsFocus();
                        notifyWebTtsState(false);
                    }

                    @Override
                    public void onError(String utteranceId, int errorCode) {
                        abandonTtsFocus();
                        notifyWebTtsState(false);
                    }
                });
                ttsReady = true;
                if (pendingSpeech != null) {
                    String queued = pendingSpeech;
                    pendingSpeech = null;
                    speakNative(queued);
                }
            }
        });
    }

    private void abandonTtsFocus() {
        try {
            if (audioManager != null) {
                if (ttsFocusRequest != null) audioManager.abandonAudioFocusRequest(ttsFocusRequest);
                if (ttsPauseFocusRequest != null) audioManager.abandonAudioFocusRequest(ttsPauseFocusRequest);
            }
        } catch (Exception ignored) {
        }
    }

    private void notifyWebTtsState(final boolean speaking) {
        if (webView == null || !webPageReady) return;
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__onNativeTtsState && window.__onNativeTtsState(" + speaking + ");",
                        null
                );
            }
        });
    }

    private void speakNative(final String text) {
        if (text == null || text.trim().isEmpty()) return;
        if (!ttsReady || tts == null) {
            pendingSpeech = text;
            return;
        }
        try {
            if (audioManager != null) {
                AudioFocusRequest req = (ttsPauseMusic && ttsPauseFocusRequest != null)
                        ? ttsPauseFocusRequest
                        : ttsFocusRequest;
                if (req != null) audioManager.requestAudioFocus(req);
            }
            String uid = "moto_nav_" + System.currentTimeMillis();
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, uid);
        } catch (Exception ignored) {
        }
    }

    private void stopNativeSpeech() {
        pendingSpeech = null;
        try {
            if (tts != null) {
                tts.stop();
            }
        } catch (Exception ignored) {
        }
        abandonTtsFocus();
        notifyWebTtsState(false);
    }

    // ---------------- FOREGROUND SERVICE (#3) ----------------
    private void startForegroundServiceIfPermitted() {
        if (fgServiceStarted || !hasLocationPermission()) return;
        try {
            Intent svc = new Intent(this, CockpitForegroundService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
            fgServiceStarted = true;
        } catch (Exception ignored) {
        }
    }

    private void stopForegroundServiceSafe() {
        if (!fgServiceStarted) return;
        try {
            stopService(new Intent(this, CockpitForegroundService.class));
        } catch (Exception ignored) {
        }
        fgServiceStarted = false;
    }

    // ---------------- THERMAL MONITOR (#2) & BRIGHTNESS (#15) ----------------
    private float getBatteryTempCNative() {
        try {
            Intent bat = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (bat != null) {
                int tenths = bat.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -1);
                if (tenths > 0) return tenths / 10.0f;
            }
        } catch (Exception ignored) {
        }
        return -1f;
    }

    private void setScreenBrightnessNative(final float level) {
        try {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.screenBrightness = level < 0f
                    ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
                    : Math.max(0.12f, Math.min(1.0f, level));
            getWindow().setAttributes(lp);
        } catch (Exception ignored) {
        }
    }

    // ---------------- NATIVE OFFLINE TILE DISK CACHE (#1) ----------------
    private boolean isCacheableTileHost(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.US);
        return h.equals("tiles.openfreemap.org") || h.endsWith(".basemaps.cartocdn.com");
    }

    private String hashUrlKey(String urlStr) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] dig = md.digest(urlStr.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder(32);
            for (int i = 0; i < 16; i++) {
                sb.append(String.format(Locale.US, "%02x", dig[i]));
            }
            return sb.toString();
        } catch (Exception e) {
            return String.valueOf(urlStr.hashCode());
        }
    }

    private String guessMimeType(String urlStr) {
        String low = urlStr.toLowerCase(Locale.US);
        if (low.contains(".pbf") || low.contains(".mvt")) return "application/x-protobuf";
        if (low.contains(".png")) return "image/png";
        if (low.contains(".webp")) return "image/webp";
        if (low.contains(".jpg") || low.contains(".jpeg")) return "image/jpeg";
        if (low.contains("/styles/") || low.endsWith(".json") || low.contains("planet")) return "application/json";
        return "application/octet-stream";
    }

    private WebResourceResponse buildCorsResponse(byte[] data, String mime) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "public, max-age=604800");
        return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, new ByteArrayInputStream(data));
    }

    private byte[] downloadAndCacheTile(String urlStr, File cacheFile) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(urlStr).openConnection();
            conn.setConnectTimeout(6500);
            conn.setReadTimeout(8000);
            conn.setRequestProperty("User-Agent", "MotoCockpitPro/23.0");
            int code = conn.getResponseCode();
            if (code == 200) {
                InputStream is = conn.getInputStream();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = is.read(buf)) > 0) {
                    bos.write(buf, 0, n);
                }
                is.close();
                byte[] bytes = bos.toByteArray();
                if (bytes.length > 0 && tileCacheDir != null) {
                    try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                        fos.write(bytes);
                    } catch (Exception ignored) {
                    }
                }
                return bytes;
            }
        } catch (Exception ignored) {
        } finally {
            if (conn != null) conn.disconnect();
        }
        return null;
    }

    private WebResourceResponse serveOrCacheTile(String urlStr) {
        if (tileCacheDir == null) return null;
        File cacheFile = new File(tileCacheDir, hashUrlKey(urlStr));
        String mime = guessMimeType(urlStr);
        if (cacheFile.exists() && cacheFile.length() > 0) {
            try (FileInputStream fis = new FileInputStream(cacheFile)) {
                byte[] bytes = new byte[(int) cacheFile.length()];
                int offset = 0;
                while (offset < bytes.length) {
                    int read = fis.read(bytes, offset, bytes.length - offset);
                    if (read < 0) break;
                    offset += read;
                }
                return buildCorsResponse(bytes, mime);
            } catch (Exception ignored) {
            }
        }
        byte[] downloaded = downloadAndCacheTile(urlStr, cacheFile);
        if (downloaded != null) {
            return buildCorsResponse(downloaded, mime);
        }
        return null;
    }

    private void notifyOfflineProgress(final int done, final int total, final double mb, final boolean finished) {
        if (webView == null || !webPageReady) return;
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        String.format(Locale.US,
                                "window.__onOfflineProgress && window.__onOfflineProgress(%d,%d,%.1f,%b);",
                                done, total, mb, finished),
                        null
                );
            }
        });
    }

    private String getOfflineCacheStatsJson() {
        int count = 0;
        long bytes = 0L;
        if (tileCacheDir != null && tileCacheDir.exists()) {
            File[] files = tileCacheDir.listFiles();
            if (files != null) {
                count = files.length;
                for (File f : files) bytes += f.length();
            }
        }
        double mb = bytes / (1024.0 * 1024.0);
        return String.format(Locale.US, "{\"count\":%d,\"mb\":%.1f}", count, mb);
    }

    private void clearOfflineCacheFiles() {
        if (tileCacheDir != null && tileCacheDir.exists()) {
            File[] files = tileCacheDir.listFiles();
            if (files != null) {
                for (File f : files) {
                    f.delete();
                }
            }
        }
    }

    private void prefetchTilesAsync(final String urlsJson) {
        if (!prefetchRunning.compareAndSet(false, true)) return;
        tileExecutor.execute(() -> {
            try {
                JSONArray arr = new JSONArray(urlsJson);
                int total = arr.length();
                int done = 0;
                long totalBytes = 0L;
                for (int i = 0; i < total; i++) {
                    String u = arr.optString(i, "");
                    if (!u.isEmpty() && tileCacheDir != null) {
                        File f = new File(tileCacheDir, hashUrlKey(u));
                        if (f.exists() && f.length() > 0) {
                            totalBytes += f.length();
                        } else {
                            byte[] b = downloadAndCacheTile(u, f);
                            if (b != null) totalBytes += b.length;
                        }
                    }
                    done++;
                    if (done % 4 == 0 || done == total) {
                        notifyOfflineProgress(done, total, totalBytes / (1024.0 * 1024.0), done == total);
                    }
                }
            } catch (Exception ignored) {
                notifyOfflineProgress(0, 0, 0.0, true);
            } finally {
                prefetchRunning.set(false);
            }
        });
    }

    private boolean isMusicActiveNative() {
        try {
            AudioManager am = audioManager != null
                    ? audioManager
                    : (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            return am != null && am.isMusicActive();
        } catch (Exception ignored) {
            return false;
        }
    }

    private void notifyWebMediaState(final boolean playing) {
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "if(window.__onNativeMediaState){window.__onNativeMediaState(" + playing + ");}",
                        null
                );
            }
        });
    }

    private void dispatchMediaKey(final String action) {
        try {
            AudioManager am = audioManager != null
                    ? audioManager
                    : (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            int keyCode;
            if ("next".equals(action)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_NEXT;
            } else if ("prev".equals(action)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_PREVIOUS;
            } else {
                keyCode = KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
            }
            long eventTime = SystemClock.uptimeMillis();
            am.dispatchMediaKeyEvent(new KeyEvent(eventTime, eventTime, KeyEvent.ACTION_DOWN, keyCode, 0));
            am.dispatchMediaKeyEvent(new KeyEvent(eventTime, eventTime, KeyEvent.ACTION_UP, keyCode, 0));
            if (webView != null) {
                webView.postDelayed(() -> notifyWebMediaState(isMusicActiveNative()), 350);
                webView.postDelayed(() -> notifyWebMediaState(isMusicActiveNative()), 850);
            }
        } catch (Exception ignored) {
        }
    }

    @SuppressWarnings("deprecation")
    private void triggerHaptic(final String type) {
        try {
            Vibrator vib;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                vib = vm != null ? vm.getDefaultVibrator() : null;
            } else {
                vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vib == null || !vib.hasVibrator()) return;
            if ("danger".equals(type)) {
                vib.vibrate(VibrationEffect.createWaveform(new long[]{0, 65, 55, 65, 55, 90}, -1));
            } else if ("warn".equals(type)) {
                vib.vibrate(VibrationEffect.createWaveform(new long[]{0, 50, 60, 50}, -1));
            } else if ("confirm".equals(type)) {
                vib.vibrate(VibrationEffect.createOneShot(45, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                vib.vibrate(VibrationEffect.createOneShot(22, VibrationEffect.DEFAULT_AMPLITUDE));
            }
        } catch (Exception ignored) {
        }
    }

    // #28 Speed-Compensated Auto-Volume (AudioManager STREAM_MUSIC)
    private void adjustAutoVolumeNative(final int boostSteps) {
        try {
            if (audioManager == null) {
                audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            }
            if (audioManager == null) return;
            int clamped = Math.max(0, Math.min(3, boostSteps));
            int cur = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC);
            int max = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            if (autoVolBaseLevel < 0 || clamped == 0) {
                if (autoVolCurrentBoost == 0) {
                    autoVolBaseLevel = cur;
                } else {
                    int targetBase = Math.max(0, Math.min(max, autoVolBaseLevel));
                    if (cur != targetBase) {
                        audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, targetBase, 0);
                    }
                }
                autoVolCurrentBoost = 0;
                return;
            }
            if (clamped == autoVolCurrentBoost) return;
            int target = Math.max(0, Math.min(max, autoVolBaseLevel + clamped));
            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0);
            autoVolCurrentBoost = clamped;
        } catch (Exception ignored) {
        }
    }

    // #8 Crash Detection Emergency SOS SMS / Share
    private void sendEmergencySmsNative(final String phone, final String body) {
        try {
            String cleanPhone = phone == null ? "" : phone.trim();
            if (!cleanPhone.isEmpty()) {
                Intent smsIntent = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(cleanPhone)));
                smsIntent.putExtra("sms_body", body);
                startActivity(smsIntent);
            } else {
                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                sendIntent.setType("text/plain");
                sendIntent.putExtra(Intent.EXTRA_SUBJECT, "SOS Caída MotoCockpit");
                sendIntent.putExtra(Intent.EXTRA_TEXT, body);
                startActivity(Intent.createChooser(sendIntent, "Enviar alerta SOS"));
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onDestroy() {
        adjustAutoVolumeNative(0);
        stopForegroundServiceSafe();
        stopNativeGps();
        stopBleBaroScan();
        unregisterSensors();
        stopNativeSpeech();
        tileExecutor.shutdownNow();
        if (tts != null) {
            tts.shutdown();
            tts = null;
        }
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    private final class CockpitBridge {
        @JavascriptInterface
        public String getSensorCaps() {
            return String.format(
                    Locale.US,
                    "{\"native\":true,\"hasCompass\":%b,\"hasGyro\":%b,\"hasAccel\":%b,\"hasLight\":%b,\"hasLocalBaro\":%b,\"hasBleBaro\":true,\"hasTts\":true,\"hasMedia\":true,\"hasOfflineCache\":true,\"hasThermal\":true,\"hasBrightness\":true,\"hasBgService\":true,\"hasAutoVol\":true,\"hasVolKeys\":true,\"hasNativeGps\":true,\"hasIntents\":true}",
                    hasCompass,
                    hasGyro,
                    hasAccel,
                    hasLight,
                    hasLocalBaro
            );
        }

        @JavascriptInterface
        public void setBleBaroEnabled(final boolean enabled) {
            bleBaroEnabled = enabled;
            runOnUiThread(() -> {
                if (enabled) {
                    if (!hasBleScanPermission()) {
                        requestBleScanPermissionIfNeeded();
                    } else {
                        startBleBaroScan();
                    }
                } else {
                    stopBleBaroScan();
                }
            });
        }

        @JavascriptInterface
        public String getBleBaroStatus() {
            return getBleBaroStatusJson();
        }

        @JavascriptInterface
        public String consumePendingIntent() {
            String out = pendingIncomingIntentJson;
            pendingIncomingIntentJson = null;
            return out != null ? out : "";
        }

        @JavascriptInterface
        public void setVolumeButtonsMode(final boolean enabled) {
            volumeButtonsEnabled = enabled;
        }

        @JavascriptInterface
        public void exportBackupJson(final String filename, final String jsonContent) {
            runOnUiThread(() -> {
                try {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("application/json");
                    sendIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
                    sendIntent.putExtra(Intent.EXTRA_TEXT, jsonContent);
                    startActivity(Intent.createChooser(sendIntent, "Guardar backup MotoCockpit"));
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void speak(final String text) {
            runOnUiThread(() -> speakNative(text));
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(MainActivity.this::stopNativeSpeech);
        }

        @JavascriptInterface
        public void setTtsPauseMusic(final boolean pause) {
            ttsPauseMusic = pause;
        }

        @JavascriptInterface
        public void adjustAutoVolume(final int boostSteps) {
            runOnUiThread(() -> adjustAutoVolumeNative(boostSteps));
        }

        @JavascriptInterface
        public void sendEmergencySms(final String phone, final String body) {
            runOnUiThread(() -> sendEmergencySmsNative(phone, body));
        }

        @JavascriptInterface
        public void mediaCommand(final String action) {
            runOnUiThread(() -> dispatchMediaKey(action));
        }

        @JavascriptInterface
        public boolean isMusicPlaying() {
            return isMusicActiveNative();
        }

        @JavascriptInterface
        public float getBatteryTempC() {
            return getBatteryTempCNative();
        }

        @JavascriptInterface
        public void setScreenBrightness(final float level) {
            runOnUiThread(() -> setScreenBrightnessNative(level));
        }

        @JavascriptInterface
        public void prefetchOfflineTiles(final String urlsJson) {
            prefetchTilesAsync(urlsJson);
        }

        @JavascriptInterface
        public String getOfflineCacheStats() {
            return getOfflineCacheStatsJson();
        }

        @JavascriptInterface
        public void clearOfflineCache() {
            clearOfflineCacheFiles();
        }

        @JavascriptInterface
        public void vibratePattern(final String type) {
            runOnUiThread(() -> triggerHaptic(type));
        }

        @JavascriptInterface
        public void share(final String title, final String text) {
            runOnUiThread(() -> {
                try {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("text/plain");
                    sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                    sendIntent.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(sendIntent, title));
                } catch (Exception ignored) {
                }
            });
        }
    }
}
