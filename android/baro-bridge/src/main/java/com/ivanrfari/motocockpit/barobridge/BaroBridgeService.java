package com.ivanrfari.motocockpit.barobridge;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.AdvertiseCallback;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertiseSettings;
import android.bluetooth.le.AdvertisingSet;
import android.bluetooth.le.AdvertisingSetCallback;
import android.bluetooth.le.AdvertisingSetParameters;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.IBinder;
import android.os.ParcelUuid;

import java.util.Locale;

public class BaroBridgeService extends Service implements SensorEventListener {

    public static final String ACTION_START = "com.ivanrfari.motocockpit.barobridge.START";
    public static final String ACTION_STOP = "com.ivanrfari.motocockpit.barobridge.STOP";
    public static final String ACTION_STATUS = "com.ivanrfari.motocockpit.barobridge.STATUS";

    private static final String CHANNEL_ID = "motocockpit_baro_channel";
    private static final int NOTIF_ID = 4101;
    private static final ParcelUuid BARO_SERVICE_UUID =
            ParcelUuid.fromString("0000F0C7-0000-1000-8000-00805F9B34FB");
    private static final long TX_MIN_INTERVAL_MS = 1500L;
    private static final long NOTIF_UPDATE_INTERVAL_MS = 4000L;

    public static volatile boolean isRunning = false;
    public static volatile float latestPressureHpa = Float.NaN;
    public static volatile int txCount = 0;
    public static volatile String statusText = "Detenido";

    private SensorManager sensorManager;
    private Sensor pressureSensor;
    private BluetoothLeAdvertiser advertiser;
    private AdvertisingSet activeAdvSet;
    private boolean legacyAdvActive = false;
    private int seqCounter = 0;
    private long lastTxMs = 0L;
    private long lastNotifMs = 0L;

    private final AdvertisingSetCallback advSetCallback = new AdvertisingSetCallback() {
        @Override
        public void onAdvertisingSetStarted(AdvertisingSet advertisingSet, int txPower, int status) {
            if (status == ADVERTISE_SUCCESS) {
                activeAdvSet = advertisingSet;
                statusText = "Transmitiendo BLE";
                emitStatusBroadcast();
            } else {
                startLegacyAdvertiseFallback();
            }
        }

        @Override
        public void onAdvertisingSetStopped(AdvertisingSet advertisingSet) {
            activeAdvSet = null;
        }
    };

    private final AdvertiseCallback legacyAdvCallback = new AdvertiseCallback() {
        @Override
        public void onStartSuccess(AdvertiseSettings settingsInEffect) {
            legacyAdvActive = true;
            statusText = "Transmitiendo BLE";
            emitStatusBroadcast();
        }

        @Override
        public void onStartFailure(int errorCode) {
            legacyAdvActive = false;
            statusText = "Error BLE (" + errorCode + ")";
            emitStatusBroadcast();
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            pressureSensor = sensorManager.getDefaultSensor(Sensor.TYPE_PRESSURE);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopBridge();
            stopSelf();
            return START_NOT_STICKY;
        }

        startAsForeground("Esperando lectura de barómetro…");

        if (pressureSensor == null) {
            statusText = "Este dispositivo no tiene barómetro";
            isRunning = false;
            emitStatusBroadcast();
            stopSelf();
            return START_NOT_STICKY;
        }

        if (!hasAdvertisePermission()) {
            statusText = "Falta permiso Bluetooth";
            isRunning = false;
            emitStatusBroadcast();
            stopSelf();
            return START_NOT_STICKY;
        }

        BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = bm != null ? bm.getAdapter() : null;
        if (adapter == null || !adapter.isEnabled()) {
            statusText = "Activá Bluetooth para transmitir";
            isRunning = false;
            emitStatusBroadcast();
            stopSelf();
            return START_NOT_STICKY;
        }

        advertiser = adapter.getBluetoothLeAdvertiser();
        if (advertiser == null) {
            statusText = "BLE Advertise no soportado";
            isRunning = false;
            emitStatusBroadcast();
            stopSelf();
            return START_NOT_STICKY;
        }

        if (!isRunning) {
            isRunning = true;
            txCount = 0;
            latestPressureHpa = Float.NaN;
            statusText = "Iniciando BLE…";
            sensorManager.registerListener(this, pressureSensor, SensorManager.SENSOR_DELAY_NORMAL);
            emitStatusBroadcast();
        }
        return START_STICKY;
    }

    private void startAsForeground(String subtitle) {
        Notification notif = buildNotification(subtitle);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);
            } else {
                startForeground(NOTIF_ID, notif);
            }
        } catch (Exception e) {
            statusText = "Error iniciando servicio";
            stopSelf();
        }
    }

    private Notification buildNotification(String subtitle) {
        Intent openIntent = new Intent(this, BridgeActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
                this,
                0,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, BaroBridgeService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(
                this,
                1,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_baro_stat)
                .setContentTitle("MotoCockpit Baro · S24 FE")
                .setContentText(subtitle)
                .setContentIntent(openPi)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, "Detener", stopPi).build())
                .build();
    }

    private void updateNotification(String subtitle) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) {
            nm.notify(NOTIF_ID, buildNotification(subtitle));
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Puente Barómetro BLE",
                    NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Transmite presión atmosférica en hPa hacia MotoCockpit Pro TFT");
            ch.setShowBadge(false);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(ch);
            }
        }
    }

    private boolean hasAdvertisePermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return checkSelfPermission(Manifest.permission.BLUETOOTH_ADVERTISE) == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    private int readBatteryPct() {
        try {
            Intent bat = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (bat == null) return 0xFF;
            int level = bat.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
            int scale = bat.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
            if (level >= 0 && scale > 0) {
                int pct = Math.round((level * 100f) / scale);
                return Math.max(0, Math.min(100, pct));
            }
        } catch (Exception ignored) {
        }
        return 0xFF;
    }

    private AdvertiseData buildAdvData(float pressureHpa) {
        int centiHpa = Math.round(pressureHpa * 100.0f);
        byte[] payload = new byte[8];
        payload[0] = 0x4D; // 'M'
        payload[1] = 0x43; // 'C'
        payload[2] = (byte) (centiHpa & 0xFF);
        payload[3] = (byte) ((centiHpa >> 8) & 0xFF);
        payload[4] = (byte) ((centiHpa >> 16) & 0xFF);
        payload[5] = (byte) ((centiHpa >> 24) & 0xFF);
        payload[6] = (byte) (seqCounter & 0xFF);
        payload[7] = (byte) (readBatteryPct() & 0xFF);
        seqCounter = (seqCounter + 1) & 0xFF;

        return new AdvertiseData.Builder()
                .setIncludeDeviceName(false)
                .setIncludeTxPowerLevel(false)
                .addServiceUuid(BARO_SERVICE_UUID)
                .addServiceData(BARO_SERVICE_UUID, payload)
                .build();
    }

    @SuppressLint("MissingPermission")
    private void broadcastPressure(float pressureHpa) {
        if (advertiser == null || !hasAdvertisePermission()) return;
        AdvertiseData data = buildAdvData(pressureHpa);

        try {
            if (activeAdvSet != null) {
                activeAdvSet.setAdvertisingData(data);
            } else if (!legacyAdvActive) {
                AdvertisingSetParameters params = new AdvertisingSetParameters.Builder()
                        .setLegacyMode(true)
                        .setConnectable(false)
                        .setScannable(false)
                        .setInterval(AdvertisingSetParameters.INTERVAL_MEDIUM)
                        .setTxPowerLevel(AdvertisingSetParameters.TX_POWER_HIGH)
                        .build();
                advertiser.startAdvertisingSet(params, data, null, null, null, advSetCallback);
            } else {
                advertiser.stopAdvertising(legacyAdvCallback);
                legacyAdvActive = false;
                startLegacyAdvertiseWithData(data);
            }
            txCount += 1;
            statusText = "Transmitiendo BLE · #" + txCount;
        } catch (Exception e) {
            startLegacyAdvertiseWithData(data);
        }
    }

    @SuppressLint("MissingPermission")
    private void startLegacyAdvertiseFallback() {
        if (!Float.isNaN(latestPressureHpa)) {
            startLegacyAdvertiseWithData(buildAdvData(latestPressureHpa));
        }
    }

    @SuppressLint("MissingPermission")
    private void startLegacyAdvertiseWithData(AdvertiseData data) {
        if (advertiser == null || !hasAdvertisePermission()) return;
        try {
            AdvertiseSettings settings = new AdvertiseSettings.Builder()
                    .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_BALANCED)
                    .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
                    .setConnectable(false)
                    .setTimeout(0)
                    .build();
            advertiser.startAdvertising(settings, data, legacyAdvCallback);
        } catch (Exception e) {
            statusText = "Error BLE al transmitir";
            emitStatusBroadcast();
        }
    }

    @SuppressLint("MissingPermission")
    private void stopBridge() {
        isRunning = false;
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
        if (advertiser != null && hasAdvertisePermission()) {
            try {
                if (activeAdvSet != null) {
                    advertiser.stopAdvertisingSet(advSetCallback);
                    activeAdvSet = null;
                }
            } catch (Exception ignored) {
            }
            try {
                if (legacyAdvActive) {
                    advertiser.stopAdvertising(legacyAdvCallback);
                    legacyAdvActive = false;
                }
            } catch (Exception ignored) {
            }
        }
        statusText = "Detenido";
        emitStatusBroadcast();
    }

    private void emitStatusBroadcast() {
        Intent i = new Intent(ACTION_STATUS);
        i.setPackage(getPackageName());
        sendBroadcast(i);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() != Sensor.TYPE_PRESSURE) return;
        float raw = event.values[0];
        if (!Float.isFinite(raw) || raw < 300f || raw > 1150f) return;

        latestPressureHpa = Float.isNaN(latestPressureHpa)
                ? raw
                : latestPressureHpa + 0.25f * (raw - latestPressureHpa);

        long now = System.currentTimeMillis();
        if (now - lastTxMs >= TX_MIN_INTERVAL_MS) {
            lastTxMs = now;
            broadcastPressure(latestPressureHpa);
            emitStatusBroadcast();
        }
        if (now - lastNotifMs >= NOTIF_UPDATE_INTERVAL_MS) {
            lastNotifMs = now;
            updateNotification(String.format(Locale.US, "%.1f hPa · Transmitiendo BLE al Moto G05", latestPressureHpa));
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Not required for continuous pressure streaming
    }

    @Override
    public void onDestroy() {
        stopBridge();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
