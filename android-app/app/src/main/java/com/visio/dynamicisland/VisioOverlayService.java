package com.visio.dynamicisland;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.telephony.SignalStrength;
import android.telephony.TelephonyManager;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Outline;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.ContextThemeWrapper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewOutlineProvider;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class VisioOverlayService extends Service {
    public static final String PREFS_NAME = "visio_overlay_prefs";
    public static final String KEY_NOTCH_ENABLED = "notch_enabled";
    public static final String KEY_REPLACE_STATUS_BAR = "replace_status_bar";
    public static final String KEY_AUTO_START = "auto_start";
    public static final String KEY_X_PCT = "overlay_x_pct";
    public static final String KEY_Y_PCT = "overlay_y_pct";
    public static final String KEY_WIDTH_DP = "overlay_width_dp";
    public static final String KEY_HEIGHT_DP = "overlay_height_dp";
    public static final String KEY_EYE_STYLE = "eye_style";
    public static final String KEY_LAYER_COLOR = "layer_color";
    public static final String KEY_TEXT_COLOR = "text_color";
    public static final String KEY_ACCENT_COLOR = "accent_color";

    public static final String ACTION_START = "com.visio.action.START";
    public static final String ACTION_UPDATE = "com.visio.action.UPDATE";
    public static final String ACTION_STOP = "com.visio.action.STOP";

    private static final String CHANNEL_ID = "visio_floating_channel";
    private static final int NOTIF_ID = 7001;

    private WindowManager windowManager;
    private VisioFloatingCapsuleView capsuleView;
    private WindowManager.LayoutParams layoutParams;
    private FrameLayout popupContainer;
    private WebView popupWebView;
    private boolean popupVisible = false;
    private boolean replaceStatusBarMode = true;
    private long lastSeenNotifTs = 0L;
    private long pulseUntilMs = 0L;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean isRunning = false;

    private final Runnable animTick = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || capsuleView == null) return;
            long latestTs = VisioNotificationListenerService.getLastPostedAt();
            if (latestTs > lastSeenNotifTs) {
                lastSeenNotifTs = latestTs;
                if (!popupVisible) {
                    pulseUntilMs = System.currentTimeMillis() + 4500L;
                }
            }
            boolean pulsing = !popupVisible && System.currentTimeMillis() < pulseUntilMs;
            capsuleView.stepAnimation(pulsing);
            handler.postDelayed(this, 60);
        }
    };

    private final Runnable statusTick = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || capsuleView == null) return;
            refreshSystemBarTelemetry();
            handler.postDelayed(this, 1800);
        }
    };

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        startForegroundNotification();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START;
        if (ACTION_STOP.equals(action)) {
            removeOverlay();
            stopForeground(Service.STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (!Settings.canDrawOverlays(this)) {
            stopForeground(Service.STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (capsuleView == null) {
            createOverlay();
        } else {
            applySavedConfigToOverlay();
        }
        return START_STICKY;
    }

    private void startForegroundNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "VISIO Notch Flotante",
                    NotificationManager.IMPORTANCE_MIN
            );
            channel.setDescription("Mantiene la cápsula VISIO flotando en el escritorio");
            channel.setShowBadge(false);
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(channel);
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getActivity(this, 0, openIntent, piFlags);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        Notification notif = builder
                .setContentTitle("VISIO activo")
                .setContentText("Cápsula flotante visible · Toca para abrir configuración")
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentIntent(pi)
                .setOngoing(true)
                .build();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(NOTIF_ID, notif);
            }
        } catch (Exception ignored) { }
    }

    private void createOverlay() {
        int overlayType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

        layoutParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                PixelFormat.TRANSLUCENT
        );
        layoutParams.gravity = Gravity.TOP | Gravity.START;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            layoutParams.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            layoutParams.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        capsuleView = new VisioFloatingCapsuleView(this);
        applySavedConfigToOverlay();

        // Support dragging anywhere in capsule mode + tap to toggle floating popup
        capsuleView.setOnTouchListener(new View.OnTouchListener() {
            private int initialX, initialY;
            private float initialTouchX, initialTouchY;
            private boolean dragged;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        initialX = layoutParams.x;
                        initialY = layoutParams.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        dragged = false;
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        if (replaceStatusBarMode) return true;
                        int dx = Math.round(event.getRawX() - initialTouchX);
                        int dy = Math.round(event.getRawY() - initialTouchY);
                        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                            dragged = true;
                        }
                        if (dragged) {
                            DisplayMetrics dm = getResources().getDisplayMetrics();
                            int maxX = Math.max(0, dm.widthPixels - layoutParams.width);
                            int maxY = Math.max(0, dm.heightPixels - layoutParams.height);
                            layoutParams.x = Math.max(0, Math.min(maxX, initialX + dx));
                            layoutParams.y = Math.max(0, Math.min(maxY, initialY + dy));
                            if (windowManager != null && capsuleView != null) {
                                windowManager.updateViewLayout(capsuleView, layoutParams);
                            }
                        }
                        return true;

                    case MotionEvent.ACTION_UP:
                        if (dragged && !replaceStatusBarMode) {
                            DisplayMetrics dm = getResources().getDisplayMetrics();
                            int maxX = Math.max(1, dm.widthPixels - layoutParams.width);
                            int maxY = Math.max(1, dm.heightPixels - layoutParams.height);
                            int xPct = Math.round((layoutParams.x * 100f) / maxX);
                            int yPct = Math.round((layoutParams.y * 100f) / maxY);
                            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
                            prefs.edit()
                                    .putInt(KEY_X_PCT, Math.max(0, Math.min(100, xPct)))
                                    .putInt(KEY_Y_PCT, Math.max(0, Math.min(100, yPct)))
                                    .apply();
                        } else {
                            pulseUntilMs = 0L;
                            toggleFloatingPopup();
                        }
                        return true;
                }
                return false;
            }
        });

        try {
            windowManager.addView(capsuleView, layoutParams);
            isRunning = true;
            refreshSystemBarTelemetry();
            handler.removeCallbacks(animTick);
            handler.removeCallbacks(statusTick);
            handler.post(animTick);
            handler.post(statusTick);
        } catch (Exception ignored) { }
    }

    private int[] getScreenBoundsPx() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && windowManager != null) {
            Rect b = windowManager.getCurrentWindowMetrics().getBounds();
            return new int[]{b.width(), b.height()};
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        return new int[]{dm.widthPixels, dm.heightPixels};
    }

    private int getSystemStatusBarHeightPx() {
        int resId = getResources().getIdentifier("status_bar_height", "dimen", "android");
        int h = resId > 0 ? getResources().getDimensionPixelSize(resId) : 0;
        int minH = Math.round(38 * getResources().getDisplayMetrics().density);
        return Math.max(minH, h);
    }

    private void refreshSystemBarTelemetry() {
        if (capsuleView == null) return;
        try {
            // Battery
            Intent batIntent = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            int lvl = batIntent != null ? batIntent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) : -1;
            int scl = batIntent != null ? batIntent.getIntExtra(BatteryManager.EXTRA_SCALE, 100) : 100;
            int st = batIntent != null ? batIntent.getIntExtra(BatteryManager.EXTRA_STATUS, -1) : -1;
            int batPct = lvl >= 0 ? Math.round((lvl * 100f) / Math.max(1, scl)) : 100;
            boolean charging = st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL;

            // Network & signal bars (0..4)
            String netLabel = "Sin red";
            int signalBars = 0;
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
                if (caps != null) {
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                        netLabel = "Wi-Fi";
                        signalBars = 4;
                        try {
                            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                            WifiInfo wi = wm != null ? wm.getConnectionInfo() : null;
                            if (wi != null && wi.getRssi() > -120 && wi.getRssi() < 0) {
                                signalBars = Math.max(1, Math.min(4, WifiManager.calculateSignalLevel(wi.getRssi(), 5)));
                            }
                        } catch (Exception ignored) { }
                    } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                        netLabel = "5G/4G";
                        signalBars = 3;
                        try {
                            TelephonyManager tm = (TelephonyManager) getSystemService(Context.TELEPHONY_SERVICE);
                            if (tm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                                SignalStrength ss = tm.getSignalStrength();
                                if (ss != null) {
                                    signalBars = Math.max(1, Math.min(4, ss.getLevel()));
                                }
                            }
                        } catch (Exception ignored) { }
                    } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                        netLabel = "ETH";
                        signalBars = 4;
                    }
                }
            }

            // Bluetooth
            boolean btOn = false;
            try {
                BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
                BluetoothAdapter ba = bm != null ? bm.getAdapter() : BluetoothAdapter.getDefaultAdapter();
                btOn = ba != null && ba.isEnabled();
            } catch (Exception ignored) { }

            int notifCount = VisioNotificationListenerService.getActiveCount();
            capsuleView.updateTelemetry(batPct, charging, netLabel, signalBars, btOn, notifCount);
        } catch (Exception ignored) { }
    }

    private void applySavedConfigToOverlay() {
        if (capsuleView == null || layoutParams == null) return;
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        replaceStatusBarMode = prefs.getBoolean(KEY_REPLACE_STATUS_BAR, true);
        int xPct = prefs.getInt(KEY_X_PCT, 50);
        int yPct = prefs.getInt(KEY_Y_PCT, 2);
        int wDp = prefs.getInt(KEY_WIDTH_DP, 168);
        int hDp = prefs.getInt(KEY_HEIGHT_DP, 38);
        String eyeStyle = prefs.getString(KEY_EYE_STYLE, "visio");
        String layerColor = prefs.getString(KEY_LAYER_COLOR, "#090A0D");
        String textColor = prefs.getString(KEY_TEXT_COLOR, "#FFFFFF");
        String accentColor = prefs.getString(KEY_ACCENT_COLOR, "#438AFF");

        DisplayMetrics dm = getResources().getDisplayMetrics();
        int[] scr = getScreenBoundsPx();
        if (replaceStatusBarMode) {
            layoutParams.width = scr[0];
            layoutParams.height = getSystemStatusBarHeightPx();
            layoutParams.x = 0;
            layoutParams.y = 0;
        } else {
            int wPx = Math.round(wDp * dm.density);
            int hPx = Math.round(hDp * dm.density);
            int maxX = Math.max(0, scr[0] - wPx);
            int maxY = Math.max(0, scr[1] - hPx);
            layoutParams.width = wPx;
            layoutParams.height = hPx;
            layoutParams.x = Math.round((xPct / 100f) * maxX);
            layoutParams.y = Math.round((yPct / 100f) * maxY);
        }

        capsuleView.applyStyle(eyeStyle, layerColor, textColor, accentColor, replaceStatusBarMode);
        if (isRunning && windowManager != null) {
            try {
                windowManager.updateViewLayout(capsuleView, layoutParams);
            } catch (Exception ignored) { }
        }
    }

    private void toggleFloatingPopup() {
        handler.post(() -> {
            if (popupVisible) {
                closeFloatingPopup();
            } else {
                openFloatingPopup();
            }
        });
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void openFloatingPopup() {
        if (popupVisible || windowManager == null || !Settings.canDrawOverlays(this)) return;
        try {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            float density = dm.density;
            int minDp = Math.round(Math.min(dm.widthPixels, dm.heightPixels) / density);
            boolean isLarge = minDp >= 600;

            int popW = isLarge
                    ? Math.min(Math.round(620 * density), Math.round(dm.widthPixels * 0.84f))
                    : Math.round(dm.widthPixels * 0.94f);
            int popH = isLarge
                    ? Math.min(Math.round(470 * density), Math.round(dm.heightPixels * 0.74f))
                    : Math.min(Math.round(520 * density), Math.round(dm.heightPixels * 0.68f));

            int x = Math.max(0, (dm.widthPixels - popW) / 2);
            int notchBottom = layoutParams != null ? (layoutParams.y + layoutParams.height + Math.round(10 * density)) : Math.round(56 * density);
            int y = notchBottom;
            if (y + popH > dm.heightPixels - Math.round(16 * density)) {
                int above = layoutParams != null ? (layoutParams.y - popH - Math.round(10 * density)) : Math.round(24 * density);
                y = Math.max(Math.round(16 * density), above);
            }

            int overlayType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                    : WindowManager.LayoutParams.TYPE_PHONE;

            WindowManager.LayoutParams popParams = new WindowManager.LayoutParams(
                    popW,
                    popH,
                    overlayType,
                    WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                            | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT
            );
            popParams.gravity = Gravity.TOP | Gravity.START;
            popParams.x = x;
            popParams.y = y;

            final float cornerPx = 24f * density;
            popupContainer = new FrameLayout(this) {
                @Override
                public boolean dispatchKeyEvent(KeyEvent event) {
                    if (event.getKeyCode() == KeyEvent.KEYCODE_BACK && event.getAction() == KeyEvent.ACTION_UP) {
                        closeFloatingPopup();
                        return true;
                    }
                    return super.dispatchKeyEvent(event);
                }

                @Override
                public boolean onTouchEvent(MotionEvent event) {
                    if (event.getAction() == MotionEvent.ACTION_OUTSIDE) {
                        closeFloatingPopup();
                        return true;
                    }
                    return super.onTouchEvent(event);
                }
            };

            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor("#090A0D"));
            bg.setCornerRadius(cornerPx);
            bg.setStroke(Math.max(2, Math.round(1.2f * density)), Color.parseColor("#292D35"));
            popupContainer.setBackground(bg);
            popupContainer.setElevation(18f * density);
            popupContainer.setClipToOutline(true);
            popupContainer.setOutlineProvider(new ViewOutlineProvider() {
                @Override
                public void getOutline(View view, Outline outline) {
                    outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), cornerPx);
                }
            });

            Context themedCtx = new ContextThemeWrapper(this, android.R.style.Theme_DeviceDefault_NoActionBar);
            popupWebView = new WebView(themedCtx);
            popupWebView.setBackgroundColor(Color.parseColor("#090A0D"));
            popupWebView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            WebSettings ws = popupWebView.getSettings();
            ws.setJavaScriptEnabled(true);
            ws.setDomStorageEnabled(true);
            ws.setDatabaseEnabled(true);
            ws.setAllowFileAccess(true);
            ws.setAllowContentAccess(true);
            ws.setAllowFileAccessFromFileURLs(true);
            ws.setAllowUniversalAccessFromFileURLs(true);
            ws.setMediaPlaybackRequiresUserGesture(false);
            ws.setUseWideViewPort(true);
            ws.setLoadWithOverviewMode(true);
            ws.setSupportZoom(false);

            popupWebView.setWebViewClient(new WebViewClient());
            popupWebView.setWebChromeClient(new WebChromeClient());
            popupWebView.addJavascriptInterface(
                    new VisioAndroidBridge(this, () -> handler.post(this::closeFloatingPopup)),
                    "VisioAndroid"
            );

            popupContainer.addView(
                    popupWebView,
                    new FrameLayout.LayoutParams(
                            FrameLayout.LayoutParams.MATCH_PARENT,
                            FrameLayout.LayoutParams.MATCH_PARENT
                    )
            );

            windowManager.addView(popupContainer, popParams);
            popupVisible = true;
            popupWebView.loadUrl("file:///android_asset/www/index.html?floating=1");
        } catch (Exception ignored) {
            closeFloatingPopup();
        }
    }

    private void closeFloatingPopup() {
        popupVisible = false;
        if (popupWebView != null) {
            try {
                popupWebView.destroy();
            } catch (Exception ignored) { }
            popupWebView = null;
        }
        if (popupContainer != null && windowManager != null) {
            try {
                windowManager.removeView(popupContainer);
            } catch (Exception ignored) { }
            popupContainer = null;
        }
    }

    private void removeOverlay() {
        closeFloatingPopup();
        isRunning = false;
        handler.removeCallbacks(animTick);
        handler.removeCallbacks(statusTick);
        if (capsuleView != null && windowManager != null) {
            try {
                windowManager.removeView(capsuleView);
            } catch (Exception ignored) { }
            capsuleView = null;
        }
    }

    @Override
    public void onDestroy() {
        removeOverlay();
        super.onDestroy();
    }

    private static int safeColor(String hex, int fallback) {
        try {
            return Color.parseColor(hex);
        } catch (Exception e) {
            return fallback;
        }
    }

    /**
     * Native hardware-accelerated floating VISIO Notch capsule with animated eyes
     */
    private static class VisioFloatingCapsuleView extends View {
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint borderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint eyePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint pupilPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint glintPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF capsuleRect = new RectF();
        private final SimpleDateFormat clockFmt = new SimpleDateFormat("HH:mm", Locale.getDefault());

        private String eyeStyle = "visio";
        private int layerColor = Color.parseColor("#090A0D");
        private int textColor = Color.WHITE;
        private int accentColor = Color.parseColor("#438AFF");
        private boolean statusBarMode = true;
        private boolean notifPulsing = false;
        private int batPct = 100;
        private boolean batCharging = false;
        private String netLabel = "Wi-Fi";
        private int signalBars = 4;
        private boolean btOn = false;
        private int notifCount = 0;
        private long frame = 0;

        VisioFloatingCapsuleView(Context context) {
            super(context);
            borderPaint.setStyle(Paint.Style.STROKE);
            borderPaint.setStrokeWidth(2.2f);
            glintPaint.setColor(Color.WHITE);
            textPaint.setTextAlign(Paint.Align.RIGHT);
            textPaint.setFakeBoldText(true);
        }

        void applyStyle(String eyeStyle, String layerHex, String textHex, String accentHex, boolean statusBarMode) {
            this.eyeStyle = eyeStyle != null ? eyeStyle : "visio";
            this.layerColor = safeColor(layerHex, Color.parseColor("#090A0D"));
            this.textColor = safeColor(textHex, Color.WHITE);
            this.accentColor = safeColor(accentHex, Color.parseColor("#438AFF"));
            this.statusBarMode = statusBarMode;
            invalidate();
        }

        void updateTelemetry(int batPct, boolean charging, String netLabel, int signalBars, boolean btOn, int notifCount) {
            this.batPct = batPct;
            this.batCharging = charging;
            this.netLabel = netLabel != null ? netLabel : "";
            this.signalBars = signalBars;
            this.btOn = btOn;
            this.notifCount = notifCount;
            invalidate();
        }

        void stepAnimation(boolean pulsing) {
            this.notifPulsing = pulsing;
            frame++;
            invalidate();
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth();
            float h = getHeight();
            if (w <= 0 || h <= 0) return;

            long cycle = frame % 95;
            float blinkScale = (cycle >= 90 && cycle <= 92) ? 0.14f : 1.0f;
            float gazeX = (float) Math.sin(frame * 0.065) * (h * 0.08f);
            float centerY = h / 2f;

            if (statusBarMode) {
                // Full-width VISIO Status Bar replacing the system top bar
                bgPaint.setColor(layerColor);
                bgPaint.setAlpha(252);
                canvas.drawRect(0, 0, w, h, bgPaint);

                // Bottom luminous accent hairline (or piercing multi-color pulse on notification)
                Paint linePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                if (notifPulsing) {
                    int[] cols = {
                            Color.parseColor("#438AFF"),
                            Color.parseColor("#35D6C5"),
                            Color.parseColor("#A855F7"),
                            Color.parseColor("#EC4899")
                    };
                    linePaint.setColor(cols[(int) ((frame / 3) % cols.length)]);
                    linePaint.setStrokeWidth(Math.max(3f, h * 0.08f));
                } else {
                    linePaint.setColor(accentColor);
                    linePaint.setAlpha(110);
                    linePaint.setStrokeWidth(1.5f);
                }
                canvas.drawLine(0, h - 1.5f, w, h - 1.5f, linePaint);

                float padX = h * 0.42f;
                float fontSize = h * 0.34f;
                textPaint.setColor(textColor);
                textPaint.setAlpha(235);
                textPaint.setTextSize(fontSize);
                Paint.FontMetrics fm = textPaint.getFontMetrics();
                float textY = centerY - (fm.ascent + fm.descent) / 2f;

                // LEFT: Live clock + active notification count badge
                textPaint.setTextAlign(Paint.Align.LEFT);
                String nowStr = clockFmt.format(new Date());
                canvas.drawText(nowStr, padX, textY, textPaint);

                float clockW = textPaint.measureText(nowStr);
                if (notifCount > 0) {
                    float bx = padX + clockW + h * 0.28f;
                    float br = h * 0.22f;
                    eyePaint.setShader(null);
                    eyePaint.setColor(notifPulsing ? Color.parseColor("#EC4899") : accentColor);
                    canvas.drawCircle(bx + br, centerY, br, eyePaint);
                    textPaint.setTextAlign(Paint.Align.CENTER);
                    textPaint.setTextSize(h * 0.24f);
                    textPaint.setColor(Color.parseColor("#090A0D"));
                    Paint.FontMetrics bfm = textPaint.getFontMetrics();
                    float bty = centerY - (bfm.ascent + bfm.descent) / 2f;
                    canvas.drawText(notifCount > 9 ? "9+" : String.valueOf(notifCount), bx + br, bty, textPaint);
                    textPaint.setColor(textColor);
                    textPaint.setTextSize(fontSize);
                }

                // CENTER: Integrated Dynamic Island pill with VISIO animated eyes / car badge
                float pillW = h * 2.35f;
                float pillH = h * 0.78f;
                capsuleRect.set(w / 2f - pillW / 2f, centerY - pillH / 2f, w / 2f + pillW / 2f, centerY + pillH / 2f);
                bgPaint.setColor(Color.parseColor("#050608"));
                bgPaint.setAlpha(245);
                canvas.drawRoundRect(capsuleRect, pillH / 2f, pillH / 2f, bgPaint);
                borderPaint.setColor(notifPulsing ? Color.parseColor("#35D6C5") : accentColor);
                borderPaint.setAlpha(notifPulsing ? 235 : 140);
                canvas.drawRoundRect(capsuleRect, pillH / 2f, pillH / 2f, borderPaint);

                float eyeH = (pillH - 6f) * blinkScale;
                float gap = pillH * 0.50f;
                drawEyePair(canvas, w / 2f - gap / 2f, w / 2f + gap / 2f, centerY, eyeH, pillH, gazeX);

                // RIGHT: Coverage signal bars + network label + Bluetooth + Battery % & icon
                float rightCursor = w - padX;

                // Battery icon
                float batW = h * 0.56f;
                float batH = h * 0.30f;
                float batLeft = rightCursor - batW;
                float batTop = centerY - batH / 2f;
                borderPaint.setColor(textColor);
                borderPaint.setAlpha(200);
                borderPaint.setStrokeWidth(1.6f);
                canvas.drawRoundRect(batLeft, batTop, batLeft + batW - 3f, batTop + batH, 4f, 4f, borderPaint);
                eyePaint.setShader(null);
                eyePaint.setColor(batCharging ? Color.parseColor("#35D6C5") : (batPct <= 20 ? Color.parseColor("#EF4444") : textColor));
                float fillW = Math.max(2f, (batW - 7f) * (Math.min(100, batPct) / 100f));
                canvas.drawRoundRect(batLeft + 2f, batTop + 2f, batLeft + 2f + fillW, batTop + batH - 2f, 2f, 2f, eyePaint);
                rightCursor = batLeft - h * 0.14f;

                // Battery %
                textPaint.setTextAlign(Paint.Align.RIGHT);
                textPaint.setTextSize(h * 0.28f);
                textPaint.setColor(batCharging ? Color.parseColor("#35D6C5") : textColor);
                String batStr = batPct + "%";
                canvas.drawText(batStr, rightCursor, textY, textPaint);
                rightCursor -= textPaint.measureText(batStr) + h * 0.24f;

                // Signal bars (4 bars for Wi-Fi / 4G / 5G coverage)
                float barW = Math.max(2.2f, h * 0.065f);
                float barGap = Math.max(1.8f, h * 0.055f);
                float totalBarsW = 4 * barW + 3 * barGap;
                float barsStart = rightCursor - totalBarsW;
                for (int b = 0; b < 4; b++) {
                    float bh = h * (0.12f + b * 0.06f);
                    float bx = barsStart + b * (barW + barGap);
                    eyePaint.setColor(b < signalBars ? accentColor : textColor);
                    eyePaint.setAlpha(b < signalBars ? 245 : 65);
                    canvas.drawRoundRect(bx, centerY + h * 0.16f - bh, bx + barW, centerY + h * 0.16f, 2f, 2f, eyePaint);
                }
                rightCursor = barsStart - h * 0.16f;

                // Network label + optional BT indicator
                textPaint.setColor(textColor);
                textPaint.setAlpha(185);
                textPaint.setTextSize(h * 0.24f);
                String netStr = btOn ? ("BT · " + netLabel) : netLabel;
                canvas.drawText(netStr, rightCursor, textY, textPaint);
                return;
            }

            // Floating compact capsule mode
            float radius = h / 2f;
            capsuleRect.set(1.5f, 1.5f, w - 1.5f, h - 1.5f);

            bgPaint.setColor(layerColor);
            bgPaint.setAlpha(240);
            canvas.drawRoundRect(capsuleRect, radius, radius, bgPaint);

            borderPaint.setColor(notifPulsing ? Color.parseColor("#EC4899") : accentColor);
            borderPaint.setAlpha(notifPulsing ? 245 : 135);
            canvas.drawRoundRect(capsuleRect, radius, radius, borderPaint);

            float eyeH = (h - 8f) * blinkScale;
            float centerX = w * 0.44f;
            float gap = h * 0.48f;

            drawEyePair(canvas, centerX - gap / 2f, centerX + gap / 2f, centerY, eyeH, h, gazeX);

            textPaint.setTextAlign(Paint.Align.RIGHT);
            textPaint.setColor(textColor);
            textPaint.setAlpha(185);
            textPaint.setTextSize(h * 0.30f);
            String nowStr = clockFmt.format(new Date());
            Paint.FontMetrics fm = textPaint.getFontMetrics();
            float textY = centerY - (fm.ascent + fm.descent) / 2f;
            canvas.drawText(nowStr, w - h * 0.35f, textY, textPaint);
        }

        private void drawEyePair(Canvas canvas, float lx, float rx, float cy, float eyeH, float fullH, float gazeX) {
            if (eyeStyle.startsWith("car-")) {
                drawCarBadge(canvas, (lx + rx) / 2f, cy, fullH - 8f);
                return;
            }
            if (eyeStyle.startsWith("human-")) {
                int iris = Color.parseColor("#3B82F6");
                if (eyeStyle.equals("human-green")) iris = Color.parseColor("#10B981");
                else if (eyeStyle.equals("human-amber")) iris = Color.parseColor("#F59E0B");
                else if (eyeStyle.equals("human-brown")) iris = Color.parseColor("#92400E");
                else if (eyeStyle.equals("human-violet")) iris = Color.parseColor("#8B5CF6");

                float ew = fullH * 0.44f;
                for (float cx : new float[]{lx, rx}) {
                    eyePaint.setShader(null);
                    eyePaint.setColor(Color.parseColor("#F1F5F9"));
                    canvas.drawOval(cx - ew / 2f, cy - eyeH / 2f, cx + ew / 2f, cy + eyeH / 2f, eyePaint);
                    float ir = Math.min(ew, eyeH) * 0.38f;
                    eyePaint.setColor(iris);
                    canvas.drawCircle(cx + gazeX, cy, ir, eyePaint);
                    pupilPaint.setColor(Color.BLACK);
                    canvas.drawCircle(cx + gazeX, cy, ir * 0.52f, pupilPaint);
                    canvas.drawCircle(cx + gazeX + ir * 0.28f, cy - ir * 0.25f, ir * 0.22f, glintPaint);
                }
            } else if (eyeStyle.startsWith("reptile-") || eyeStyle.equals("feline-gold")) {
                int c = eyeStyle.equals("reptile-crimson")
                        ? Color.parseColor("#EF4444")
                        : eyeStyle.equals("feline-gold")
                        ? Color.parseColor("#F59E0B")
                        : Color.parseColor("#22C55E");
                float ew = fullH * 0.44f;
                for (float cx : new float[]{lx, rx}) {
                    eyePaint.setShader(null);
                    eyePaint.setColor(c);
                    canvas.drawOval(cx - ew / 2f, cy - eyeH / 2f, cx + ew / 2f, cy + eyeH / 2f, eyePaint);
                    pupilPaint.setColor(Color.BLACK);
                    float slitW = Math.max(2f, ew * 0.14f);
                    canvas.drawOval(cx + gazeX - slitW, cy - eyeH * 0.42f, cx + gazeX + slitW, cy + eyeH * 0.42f, pupilPaint);
                    canvas.drawCircle(cx + gazeX + slitW * 1.1f, cy - eyeH * 0.18f, Math.max(1.5f, fullH * 0.05f), glintPaint);
                }
            } else if (eyeStyle.equals("eagle-fierce")) {
                float ew = fullH * 0.44f;
                for (int i = 0; i < 2; i++) {
                    float cx = i == 0 ? lx : rx;
                    eyePaint.setShader(null);
                    eyePaint.setColor(Color.parseColor("#FACC15"));
                    canvas.drawOval(cx - ew / 2f, cy - eyeH / 2f, cx + ew / 2f, cy + eyeH / 2f, eyePaint);
                    pupilPaint.setColor(Color.BLACK);
                    float pr = Math.min(ew, eyeH) * 0.28f;
                    canvas.drawCircle(cx + gazeX, cy, pr, pupilPaint);
                    canvas.drawCircle(cx + gazeX + pr * 0.35f, cy - pr * 0.35f, pr * 0.28f, glintPaint);
                    // Fierce brow line
                    Path brow = new Path();
                    if (i == 0) {
                        brow.moveTo(cx - ew * 0.55f, cy - eyeH * 0.55f);
                        brow.lineTo(cx + ew * 0.55f, cy - eyeH * 0.18f);
                    } else {
                        brow.moveTo(cx + ew * 0.55f, cy - eyeH * 0.55f);
                        brow.lineTo(cx - ew * 0.55f, cy - eyeH * 0.18f);
                    }
                    pupilPaint.setStyle(Paint.Style.STROKE);
                    pupilPaint.setStrokeWidth(Math.max(2f, fullH * 0.08f));
                    canvas.drawPath(brow, pupilPaint);
                    pupilPaint.setStyle(Paint.Style.FILL);
                }
            } else {
                // VISIO Classic geometric eyes
                float ew = fullH * 0.34f;
                float r = ew / 2f;
                eyePaint.setShader(new LinearGradient(
                        lx - r, cy - eyeH / 2f, rx + r, cy + eyeH / 2f,
                        Color.parseColor("#438AFF"), Color.parseColor("#35D6C5"),
                        Shader.TileMode.CLAMP
                ));
                for (float cx : new float[]{lx, rx}) {
                    canvas.drawRoundRect(cx - r, cy - eyeH / 2f, cx + r, cy + eyeH / 2f, r, r, eyePaint);
                    canvas.drawCircle(cx + gazeX + r * 0.22f, cy - eyeH * 0.16f, Math.max(2f, fullH * 0.075f), glintPaint);
                }
            }
        }

        private void drawCarBadge(Canvas canvas, float cx, float cy, float size) {
            float r = size * 0.46f;
            eyePaint.setShader(null);
            if ("car-audi".equals(eyeStyle)) {
                float ringR = size * 0.28f;
                float step = ringR * 1.45f;
                float startX = cx - step * 1.5f;
                Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                ringPaint.setStyle(Paint.Style.STROKE);
                ringPaint.setStrokeWidth(Math.max(2f, size * 0.085f));
                ringPaint.setColor(Color.parseColor("#E2E8F0"));
                for (int i = 0; i < 4; i++) {
                    canvas.drawCircle(startX + i * step, cy, ringR, ringPaint);
                }
            } else if ("car-bmw".equals(eyeStyle)) {
                eyePaint.setColor(Color.parseColor("#0B0D12"));
                canvas.drawCircle(cx, cy, r, eyePaint);
                Paint rim = new Paint(Paint.ANTI_ALIAS_FLAG);
                rim.setStyle(Paint.Style.STROKE);
                rim.setStrokeWidth(Math.max(1.8f, size * 0.06f));
                rim.setColor(Color.parseColor("#CBD5E1"));
                canvas.drawCircle(cx, cy, r, rim);
                float ir = r * 0.72f;
                RectF oval = new RectF(cx - ir, cy - ir, cx + ir, cy + ir);
                eyePaint.setColor(Color.WHITE);
                canvas.drawCircle(cx, cy, ir, eyePaint);
                eyePaint.setColor(Color.parseColor("#1D9BF0"));
                canvas.drawArc(oval, 180, 90, true, eyePaint);
                canvas.drawArc(oval, 0, 90, true, eyePaint);
            } else if ("car-mercedes".equals(eyeStyle)) {
                Paint rim = new Paint(Paint.ANTI_ALIAS_FLAG);
                rim.setStyle(Paint.Style.STROKE);
                rim.setStrokeWidth(Math.max(2f, size * 0.07f));
                rim.setColor(Color.parseColor("#E2E8F0"));
                canvas.drawCircle(cx, cy, r, rim);
                eyePaint.setColor(Color.parseColor("#E2E8F0"));
                Path star = new Path();
                star.moveTo(cx, cy - r * 0.92f);
                star.lineTo(cx + r * 0.14f, cy - r * 0.1f);
                star.lineTo(cx + r * 0.82f, cy + r * 0.45f);
                star.lineTo(cx, cy + r * 0.14f);
                star.lineTo(cx - r * 0.82f, cy + r * 0.45f);
                star.lineTo(cx - r * 0.14f, cy - r * 0.1f);
                star.close();
                canvas.drawPath(star, eyePaint);
            } else if ("car-tesla".equals(eyeStyle)) {
                eyePaint.setColor(Color.parseColor("#EF4444"));
                Path t = new Path();
                t.moveTo(cx - r * 0.9f, cy - r * 0.55f);
                t.quadTo(cx, cy - r * 0.85f, cx + r * 0.9f, cy - r * 0.55f);
                t.lineTo(cx + r * 0.72f, cy - r * 0.3f);
                t.quadTo(cx, cy - r * 0.52f, cx - r * 0.72f, cy - r * 0.3f);
                t.close();
                canvas.drawPath(t, eyePaint);
                Path stem = new Path();
                stem.moveTo(cx - r * 0.58f, cy - r * 0.25f);
                stem.lineTo(cx + r * 0.58f, cy - r * 0.25f);
                stem.lineTo(cx + r * 0.14f, cy - r * 0.05f);
                stem.lineTo(cx, cy + r * 0.92f);
                stem.lineTo(cx - r * 0.14f, cy - r * 0.05f);
                stem.close();
                canvas.drawPath(stem, eyePaint);
            } else if ("car-ferrari".equals(eyeStyle)) {
                Path shield = new Path();
                shield.moveTo(cx - r * 0.75f, cy - r * 0.88f);
                shield.lineTo(cx + r * 0.75f, cy - r * 0.88f);
                shield.lineTo(cx + r * 0.75f, cy + r * 0.18f);
                shield.quadTo(cx + r * 0.75f, cy + r * 0.72f, cx, cy + r * 0.96f);
                shield.quadTo(cx - r * 0.75f, cy + r * 0.72f, cx - r * 0.75f, cy + r * 0.18f);
                shield.close();
                eyePaint.setColor(Color.parseColor("#FACC15"));
                canvas.drawPath(shield, eyePaint);
                eyePaint.setColor(Color.parseColor("#16A34A"));
                canvas.drawRect(cx - r * 0.7f, cy - r * 0.84f, cx + r * 0.7f, cy - r * 0.68f, eyePaint);
                eyePaint.setColor(Color.parseColor("#DC2626"));
                canvas.drawRect(cx - r * 0.7f, cy - r * 0.56f, cx + r * 0.7f, cy - r * 0.42f, eyePaint);
                pupilPaint.setColor(Color.BLACK);
                canvas.drawCircle(cx, cy + r * 0.12f, r * 0.28f, pupilPaint);
            } else {
                // car-lamborghini
                Path crest = new Path();
                crest.moveTo(cx - r * 0.78f, cy - r * 0.78f);
                crest.lineTo(cx, cy - r * 0.94f);
                crest.lineTo(cx + r * 0.78f, cy - r * 0.78f);
                crest.lineTo(cx + r * 0.66f, cy + r * 0.34f);
                crest.lineTo(cx, cy + r * 0.96f);
                crest.lineTo(cx - r * 0.66f, cy + r * 0.34f);
                crest.close();
                eyePaint.setColor(Color.parseColor("#090A0D"));
                canvas.drawPath(crest, eyePaint);
                Paint gold = new Paint(Paint.ANTI_ALIAS_FLAG);
                gold.setStyle(Paint.Style.STROKE);
                gold.setStrokeWidth(Math.max(2f, size * 0.07f));
                gold.setColor(Color.parseColor("#FACC15"));
                canvas.drawPath(crest, gold);
                eyePaint.setColor(Color.parseColor("#FACC15"));
                canvas.drawCircle(cx, cy + r * 0.05f, r * 0.32f, eyePaint);
            }
        }
    }
}
