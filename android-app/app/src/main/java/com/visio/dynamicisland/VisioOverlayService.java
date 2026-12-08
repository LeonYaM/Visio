package com.visio.dynamicisland;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class VisioOverlayService extends Service {
    public static final String PREFS_NAME = "visio_overlay_prefs";
    public static final String KEY_NOTCH_ENABLED = "notch_enabled";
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
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean isRunning = false;

    private final Runnable animTick = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || capsuleView == null) return;
            capsuleView.stepAnimation();
            handler.postDelayed(this, 60);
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
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (!Settings.canDrawOverlays(this)) {
            stopForeground(true);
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

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, notif);
        }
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
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                PixelFormat.TRANSLUCENT
        );
        layoutParams.gravity = Gravity.TOP | Gravity.START;

        capsuleView = new VisioFloatingCapsuleView(this);
        applySavedConfigToOverlay();

        // Support dragging anywhere on the screen + tap to open VISIO Home/Settings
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
                        if (dragged) {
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
                            Intent open = new Intent(VisioOverlayService.this, MainActivity.class);
                            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                            startActivity(open);
                        }
                        return true;
                }
                return false;
            }
        });

        try {
            windowManager.addView(capsuleView, layoutParams);
            isRunning = true;
            handler.removeCallbacks(animTick);
            handler.post(animTick);
        } catch (Exception ignored) { }
    }

    private void applySavedConfigToOverlay() {
        if (capsuleView == null || layoutParams == null) return;
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        int xPct = prefs.getInt(KEY_X_PCT, 50);
        int yPct = prefs.getInt(KEY_Y_PCT, 2);
        int wDp = prefs.getInt(KEY_WIDTH_DP, 168);
        int hDp = prefs.getInt(KEY_HEIGHT_DP, 38);
        String eyeStyle = prefs.getString(KEY_EYE_STYLE, "visio");
        String layerColor = prefs.getString(KEY_LAYER_COLOR, "#090A0D");
        String textColor = prefs.getString(KEY_TEXT_COLOR, "#FFFFFF");
        String accentColor = prefs.getString(KEY_ACCENT_COLOR, "#438AFF");

        DisplayMetrics dm = getResources().getDisplayMetrics();
        int wPx = Math.round(wDp * dm.density);
        int hPx = Math.round(hDp * dm.density);
        int maxX = Math.max(0, dm.widthPixels - wPx);
        int maxY = Math.max(0, dm.heightPixels - hPx);

        layoutParams.width = wPx;
        layoutParams.height = hPx;
        layoutParams.x = Math.round((xPct / 100f) * maxX);
        layoutParams.y = Math.round((yPct / 100f) * maxY);

        capsuleView.applyStyle(eyeStyle, layerColor, textColor, accentColor);
        if (isRunning && windowManager != null) {
            try {
                windowManager.updateViewLayout(capsuleView, layoutParams);
            } catch (Exception ignored) { }
        }
    }

    private void removeOverlay() {
        isRunning = false;
        handler.removeCallbacks(animTick);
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
        private long frame = 0;

        VisioFloatingCapsuleView(Context context) {
            super(context);
            borderPaint.setStyle(Paint.Style.STROKE);
            borderPaint.setStrokeWidth(2.2f);
            glintPaint.setColor(Color.WHITE);
            textPaint.setTextAlign(Paint.Align.RIGHT);
            textPaint.setFakeBoldText(true);
        }

        void applyStyle(String eyeStyle, String layerHex, String textHex, String accentHex) {
            this.eyeStyle = eyeStyle != null ? eyeStyle : "visio";
            this.layerColor = safeColor(layerHex, Color.parseColor("#090A0D"));
            this.textColor = safeColor(textHex, Color.WHITE);
            this.accentColor = safeColor(accentHex, Color.parseColor("#438AFF"));
            invalidate();
        }

        void stepAnimation() {
            frame++;
            invalidate();
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth();
            float h = getHeight();
            if (w <= 0 || h <= 0) return;

            float radius = h / 2f;
            capsuleRect.set(1.5f, 1.5f, w - 1.5f, h - 1.5f);

            // Capsule background
            bgPaint.setColor(layerColor);
            bgPaint.setAlpha(240);
            canvas.drawRoundRect(capsuleRect, radius, radius, bgPaint);

            // Subtle accent border
            borderPaint.setColor(accentColor);
            borderPaint.setAlpha(135);
            canvas.drawRoundRect(capsuleRect, radius, radius, borderPaint);

            // Blink & gentle gaze math
            long cycle = frame % 95;
            float blinkScale = (cycle >= 90 && cycle <= 92) ? 0.14f : 1.0f;
            float gazeX = (float) Math.sin(frame * 0.065) * (h * 0.08f);

            // Draw two eyes centered in the capsule, adapted to notch height
            float eyeH = (h - 8f) * blinkScale;
            float centerX = w * 0.44f;
            float centerY = h / 2f;
            float gap = h * 0.48f;

            drawEyePair(canvas, centerX - gap / 2f, centerX + gap / 2f, centerY, eyeH, h, gazeX);

            // Clock on right side
            textPaint.setColor(textColor);
            textPaint.setAlpha(185);
            textPaint.setTextSize(h * 0.30f);
            String nowStr = clockFmt.format(new Date());
            Paint.FontMetrics fm = textPaint.getFontMetrics();
            float textY = centerY - (fm.ascent + fm.descent) / 2f;
            canvas.drawText(nowStr, w - h * 0.35f, textY, textPaint);
        }

        private void drawEyePair(Canvas canvas, float lx, float rx, float cy, float eyeH, float fullH, float gazeX) {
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
    }
}
