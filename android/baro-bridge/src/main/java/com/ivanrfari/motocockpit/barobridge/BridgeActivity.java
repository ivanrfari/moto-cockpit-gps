package com.ivanrfari.motocockpit.barobridge;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class BridgeActivity extends Activity {

    private static final int REQ_PERMS = 2001;
    private static final int REQ_ENABLE_BT = 2002;

    private TextView pressureText;
    private TextView statusText;
    private TextView sensorNoteText;
    private Button toggleBtn;
    private boolean hasBarometer = false;

    private final BroadcastReceiver statusReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            renderState();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SensorManager sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        hasBarometer = sm != null && sm.getDefaultSensor(Sensor.TYPE_PRESSURE) != null;

        buildUi();
        renderState();
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()
        ));
    }

    private void buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#000000"));
        root.setPadding(dp(24), dp(28), dp(24), dp(28));

        TextView eyebrow = new TextView(this);
        eyebrow.setText("MOTOCOCKPIT BARO");
        eyebrow.setTextColor(Color.parseColor("#00E5FF"));
        eyebrow.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        eyebrow.setTypeface(Typeface.DEFAULT_BOLD);
        eyebrow.setLetterSpacing(0.14f);
        eyebrow.setGravity(Gravity.CENTER);
        root.addView(eyebrow);

        TextView sub = new TextView(this);
        sub.setText("Puente BLE · S24 FE → Moto G05");
        sub.setTextColor(Color.parseColor("#94A3B8"));
        sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        sub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        subLp.topMargin = dp(4);
        subLp.bottomMargin = dp(20);
        root.addView(sub, subLp);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER);
        card.setPadding(dp(20), dp(22), dp(20), dp(22));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.parseColor("#0D1016"));
        cardBg.setCornerRadius(dp(8));
        cardBg.setStroke(dp(1), Color.parseColor("#384354"));
        card.setBackground(cardBg);

        TextView lbl = new TextView(this);
        lbl.setText("PRESIÓN ATMOSFÉRICA");
        lbl.setTextColor(Color.parseColor("#94A3B8"));
        lbl.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        lbl.setTypeface(Typeface.DEFAULT_BOLD);
        lbl.setLetterSpacing(0.12f);
        card.addView(lbl);

        pressureText = new TextView(this);
        pressureText.setText("--.- hPa");
        pressureText.setTextColor(Color.parseColor("#FFFFFF"));
        pressureText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 44);
        pressureText.setTypeface(Typeface.create("sans-serif-condensed", Typeface.BOLD));
        pressureText.setFontFeatureSettings("\"tnum\" 1, \"zero\" 1");
        LinearLayout.LayoutParams pLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        pLp.topMargin = dp(8);
        pLp.bottomMargin = dp(6);
        card.addView(pressureText, pLp);

        statusText = new TextView(this);
        statusText.setTextColor(Color.parseColor("#CBD5E1"));
        statusText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        statusText.setTypeface(Typeface.DEFAULT_BOLD);
        statusText.setGravity(Gravity.CENTER);
        card.addView(statusText);

        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        cardLp.bottomMargin = dp(20);
        root.addView(card, cardLp);

        toggleBtn = new Button(this);
        toggleBtn.setAllCaps(false);
        toggleBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        toggleBtn.setTypeface(Typeface.DEFAULT_BOLD);
        toggleBtn.setTextColor(Color.parseColor("#FFFFFF"));
        toggleBtn.setOnClickListener(v -> onToggleClicked());
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(54)
        );
        btnLp.bottomMargin = dp(18);
        root.addView(toggleBtn, btnLp);

        sensorNoteText = new TextView(this);
        sensorNoteText.setText(hasBarometer
                ? "Dejá esto activo y guardá el S24 FE en el bolsillo. Tu Moto G05 recibe la presión en hPa automáticamente."
                : "Este dispositivo no tiene sensor de barómetro (TYPE_PRESSURE).");
        sensorNoteText.setTextColor(hasBarometer ? Color.parseColor("#94A3B8") : Color.parseColor("#F87171"));
        sensorNoteText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        sensorNoteText.setGravity(Gravity.CENTER);
        sensorNoteText.setLineSpacing(dp(2), 1.0f);
        root.addView(sensorNoteText);

        setContentView(root);
    }

    private void renderState() {
        boolean running = BaroBridgeService.isRunning;
        if (!Float.isNaN(BaroBridgeService.latestPressureHpa)) {
            pressureText.setText(String.format(Locale.US, "%.1f hPa", BaroBridgeService.latestPressureHpa));
        } else {
            pressureText.setText("--.- hPa");
        }

        if (!hasBarometer) {
            statusText.setText("SIN BARÓMETRO");
            statusText.setTextColor(Color.parseColor("#F87171"));
            toggleBtn.setEnabled(false);
            toggleBtn.setText("NO DISPONIBLE");
            GradientDrawable disabledBg = new GradientDrawable();
            disabledBg.setColor(Color.parseColor("#202733"));
            disabledBg.setCornerRadius(dp(6));
            toggleBtn.setBackground(disabledBg);
            return;
        }

        toggleBtn.setEnabled(true);
        statusText.setText(running ? BaroBridgeService.statusText.toUpperCase(Locale.US) : "DETENIDO");
        statusText.setTextColor(running ? Color.parseColor("#22C55E") : Color.parseColor("#CBD5E1"));

        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setColor(Color.parseColor(running ? "#DC2626" : "#15803D"));
        btnBg.setCornerRadius(dp(6));
        toggleBtn.setBackground(btnBg);
        toggleBtn.setText(running ? "DETENER TRANSMISIÓN" : "ACTIVAR TRANSMISIÓN BLE");
    }

    private void onToggleClicked() {
        if (!hasBarometer) return;
        if (BaroBridgeService.isRunning) {
            Intent stopIntent = new Intent(this, BaroBridgeService.class);
            stopIntent.setAction(BaroBridgeService.ACTION_STOP);
            startService(stopIntent);
            renderState();
            return;
        }
        ensurePermissionsAndStart();
    }

    private void ensurePermissionsAndStart() {
        List<String> needed = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (checkSelfPermission(Manifest.permission.BLUETOOTH_ADVERTISE) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.BLUETOOTH_ADVERTISE);
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }
        if (!needed.isEmpty()) {
            requestPermissions(needed.toArray(new String[0]), REQ_PERMS);
            return;
        }
        checkBluetoothAndStart();
    }

    @SuppressLint("MissingPermission")
    private void checkBluetoothAndStart() {
        BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = bm != null ? bm.getAdapter() : null;
        if (adapter == null) {
            Toast.makeText(this, "Bluetooth no disponible", Toast.LENGTH_SHORT).show();
            return;
        }
        if (!adapter.isEnabled()) {
            try {
                Intent enableBt = new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE);
                startActivityForResult(enableBt, REQ_ENABLE_BT);
            } catch (Exception e) {
                Toast.makeText(this, "Activá Bluetooth manualmente", Toast.LENGTH_SHORT).show();
            }
            return;
        }
        Intent startIntent = new Intent(this, BaroBridgeService.class);
        startIntent.setAction(BaroBridgeService.ACTION_START);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(startIntent);
        } else {
            startService(startIntent);
        }
        renderState();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_PERMS) {
            boolean advOk = Build.VERSION.SDK_INT < Build.VERSION_CODES.S
                    || checkSelfPermission(Manifest.permission.BLUETOOTH_ADVERTISE) == PackageManager.PERMISSION_GRANTED;
            if (advOk) {
                checkBluetoothAndStart();
            } else {
                Toast.makeText(this, "Se necesita permiso de Bluetooth para transmitir", Toast.LENGTH_SHORT).show();
            }
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_ENABLE_BT) {
            BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = bm != null ? bm.getAdapter() : null;
            if (adapter != null && adapter.isEnabled()) {
                Intent startIntent = new Intent(this, BaroBridgeService.class);
                startIntent.setAction(BaroBridgeService.ACTION_START);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(startIntent);
                } else {
                    startService(startIntent);
                }
            }
            renderState();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        IntentFilter filter = new IntentFilter(BaroBridgeService.ACTION_STATUS);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(statusReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(statusReceiver, filter);
        }
        renderState();
    }

    @Override
    protected void onPause() {
        try {
            unregisterReceiver(statusReceiver);
        } catch (Exception ignored) {
        }
        super.onPause();
    }
}
