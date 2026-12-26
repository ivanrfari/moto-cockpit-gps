package com.ivanrfari.motocockpit;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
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
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import java.util.Locale;

public class MainActivity extends Activity implements SensorEventListener {

    private static final int REQ_LOCATION = 1001;
    private static final String APP_ORIGIN = "https://appassets.androidplatform.net";
    private static final String ENTRY_URL = APP_ORIGIN + "/assets/www/index.html";
    private static final long SENSOR_PUSH_INTERVAL_MS = 65L;

    private WebView webView;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private long lastBackPressMs = 0L;

    // Native Android Navigation TextToSpeech (WebView's speechSynthesis is disabled on Android)
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingSpeech = null;
    private AudioManager audioManager;
    private AudioFocusRequest ttsFocusRequest;

    // Native Sensor Fusion (works on devices with full IMU AND budget devices like Moto G05 without compass/gyro)
    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private Sensor geoRotationSensor;
    private Sensor accelSensor;
    private Sensor magSensor;
    private Sensor gyroSensor;

    private boolean hasCompass = false;
    private boolean hasGyro = false;
    private boolean hasAccel = false;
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
    private long lastSensorPushMs = 0L;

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

        initNativeSensors();
        initNativeTts();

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
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                webPageReady = true;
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
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(ENTRY_URL);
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

        hasAccel = accelSensor != null;
        hasGyro = gyroSensor != null;
        // True physical/geomagnetic compass check (Moto G05 has no magnetometer/gyro)
        hasCompass = (magSensor != null) || (rotationSensor != null) || (geoRotationSensor != null);
    }

    private void registerSensors() {
        if (sensorManager == null) return;
        if (hasAccel) {
            sensorManager.registerListener(this, accelSensor, SensorManager.SENSOR_DELAY_UI);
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
            webView.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "window.__onNativeSensors && window.__onNativeSensors(" + azArg + "," + leanArg + "," + gArg + ");",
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

    @Override
    protected void onResume() {
        super.onResume();
        registerSensors();
    }

    @Override
    protected void onPause() {
        unregisterSensors();
        super.onPause();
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
        if (!hasLocationPermission()) {
            requestPermissions(
                    new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    },
                    REQ_LOCATION
            );
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOCATION && pendingGeoCallback != null) {
            boolean granted = hasLocationPermission();
            pendingGeoCallback.invoke(pendingGeoOrigin, granted, granted);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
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
            if (audioManager != null && ttsFocusRequest != null) {
                audioManager.abandonAudioFocusRequest(ttsFocusRequest);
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
            if (audioManager != null && ttsFocusRequest != null) {
                audioManager.requestAudioFocus(ttsFocusRequest);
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

    @Override
    protected void onDestroy() {
        unregisterSensors();
        stopNativeSpeech();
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
                    "{\"native\":true,\"hasCompass\":%b,\"hasGyro\":%b,\"hasAccel\":%b,\"hasTts\":true,\"hasMedia\":true}",
                    hasCompass,
                    hasGyro,
                    hasAccel
            );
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
        public void mediaCommand(final String action) {
            runOnUiThread(() -> dispatchMediaKey(action));
        }

        @JavascriptInterface
        public boolean isMusicPlaying() {
            return isMusicActiveNative();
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
