package com.visio.dynamicisland;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.app.UiModeManager;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView webView;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window win = getWindow();
        win.setStatusBarColor(Color.parseColor("#090A0D"));
        win.setNavigationBarColor(Color.parseColor("#090A0D"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#090A0D"));
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new VisioAndroidBridge(this), "VisioAndroid");

        setContentView(webView);
        webView.loadUrl("file:///android_asset/www/index.html");

        // Auto-start floating overlay if enabled and permission is already granted
        SharedPreferences prefs = getSharedPreferences(VisioOverlayService.PREFS_NAME, MODE_PRIVATE);
        if (prefs.getBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, true) && Settings.canDrawOverlays(this)) {
            startOrUpdateOverlayService(this, VisioOverlayService.ACTION_START);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        SharedPreferences prefs = getSharedPreferences(VisioOverlayService.PREFS_NAME, MODE_PRIVATE);
        if (prefs.getBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, true) && Settings.canDrawOverlays(this)) {
            startOrUpdateOverlayService(this, VisioOverlayService.ACTION_START);
        }
    }

    static void startOrUpdateOverlayService(Context ctx, String action) {
        try {
            Intent svc = new Intent(ctx, VisioOverlayService.class);
            svc.setAction(action);
            if (VisioOverlayService.ACTION_STOP.equals(action)) {
                ctx.startService(svc);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) { }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private static class VisioAndroidBridge {
        private final Context ctx;

        VisioAndroidBridge(Context context) {
            this.ctx = context;
        }

        @JavascriptInterface
        public String getDeviceType() {
            try {
                UiModeManager uiModeManager = (UiModeManager) ctx.getSystemService(Context.UI_MODE_SERVICE);
                if (uiModeManager != null && uiModeManager.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION) {
                    return "tv";
                }
                Configuration cfg = ctx.getResources().getConfiguration();
                if (cfg.smallestScreenWidthDp >= 600) {
                    return "tablet";
                }
            } catch (Exception ignored) { }
            return "phone";
        }

        @JavascriptInterface
        public String getSystemInfoJson() {
            try {
                // Battery
                IntentFilter ifilter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
                Intent batteryStatus = ctx.registerReceiver(null, ifilter);
                int level = batteryStatus != null ? batteryStatus.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) : -1;
                int scale = batteryStatus != null ? batteryStatus.getIntExtra(BatteryManager.EXTRA_SCALE, 100) : 100;
                int status = batteryStatus != null ? batteryStatus.getIntExtra(BatteryManager.EXTRA_STATUS, -1) : -1;
                boolean hasBattery = level >= 0 && !getDeviceType().equals("tv");
                int batPct = hasBattery ? Math.round((level * 100f) / Math.max(1, scale)) : 100;
                boolean isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL;

                // RAM
                ActivityManager am = (ActivityManager) ctx.getSystemService(Context.ACTIVITY_SERVICE);
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                if (am != null) am.getMemoryInfo(mi);
                double totalGb = Math.round((mi.totalMem / 1073741824.0) * 10.0) / 10.0;
                double availGb = Math.round((mi.availMem / 1073741824.0) * 10.0) / 10.0;
                double usedGb = Math.max(0, Math.round((totalGb - availGb) * 10.0) / 10.0);
                int ramPct = mi.totalMem > 0 ? (int) Math.round(((mi.totalMem - mi.availMem) * 100.0) / mi.totalMem) : 0;

                // Storage
                StatFs stat = new StatFs(Environment.getDataDirectory().getPath());
                double diskTotalGb = Math.round((stat.getTotalBytes() / 1073741824.0) * 10.0) / 10.0;
                double diskFreeGb = Math.round((stat.getAvailableBytes() / 1073741824.0) * 10.0) / 10.0;
                double diskUsedPct = diskTotalGb > 0 ? Math.round(((diskTotalGb - diskFreeGb) / diskTotalGb) * 1000.0) / 10.0 : 0;

                // Network
                boolean connected = false;
                String netType = "Desconectado";
                ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
                    if (caps != null) {
                        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                            connected = true;
                            netType = "Wi-Fi";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                            connected = true;
                            netType = "Ethernet";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                            connected = true;
                            netType = "Móvil";
                        }
                    }
                }

                JSONObject root = new JSONObject();
                root.put("cpuPercent", Math.min(95, Math.max(5, ramPct / 2)));
                root.put("ramUsedGb", usedGb);
                root.put("ramTotalGb", totalGb);
                root.put("ramPercent", ramPct);
                root.put("cpuTempC", JSONObject.NULL);
                root.put("gpuPercent", JSONObject.NULL);

                JSONObject bat = new JSONObject();
                bat.put("hasBattery", hasBattery);
                bat.put("percent", batPct);
                bat.put("isCharging", isCharging);
                root.put("battery", bat);

                JSONObject disk = new JSONObject();
                disk.put("letter", "Interno");
                disk.put("freeGb", diskFreeGb);
                disk.put("totalGb", diskTotalGb);
                disk.put("usedPercent", diskUsedPct);
                root.put("disk", disk);

                JSONObject net = new JSONObject();
                net.put("connected", connected);
                net.put("type", netType);
                net.put("ssid", connected ? netType : "Sin red");
                net.put("signal", connected ? 100 : 0);
                net.put("downloadKbps", 0);
                net.put("uploadKbps", 0);
                root.put("network", net);

                boolean btAvail = false;
                boolean btEnabled = false;
                try {
                    BluetoothManager bm = (BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE);
                    BluetoothAdapter adapter = bm != null ? bm.getAdapter() : BluetoothAdapter.getDefaultAdapter();
                    if (adapter != null) {
                        btAvail = true;
                        btEnabled = adapter.isEnabled();
                    }
                } catch (Exception ignored) { }
                JSONObject bt = new JSONObject();
                bt.put("available", btAvail);
                bt.put("enabled", btEnabled);
                root.put("bluetooth", bt);

                return root.toString();
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public int getVolumePercent() {
            try {
                AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                if (audio == null) return 60;
                int cur = audio.getStreamVolume(AudioManager.STREAM_MUSIC);
                int max = Math.max(1, audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
                return Math.round((cur * 100f) / max);
            } catch (Exception e) {
                return 60;
            }
        }

        @JavascriptInterface
        public boolean mediaAction(String action, int value) {
            try {
                AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                if (audio == null) return false;
                if ("set_volume".equals(action)) {
                    int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                    int target = Math.max(0, Math.min(max, Math.round((value / 100f) * max)));
                    audio.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0);
                    return true;
                }
                if ("toggle_mute".equals(action)) {
                    audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_TOGGLE_MUTE, 0);
                    return true;
                }
                int keyCode = -1;
                if ("play_pause".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
                else if ("next".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_NEXT;
                else if ("previous".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_PREVIOUS;
                if (keyCode != -1) {
                    long now = SystemClock.uptimeMillis();
                    audio.dispatchMediaKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0));
                    audio.dispatchMediaKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0));
                    return true;
                }
            } catch (Exception ignored) { }
            return false;
        }

        @JavascriptInterface
        public void openBatterySettings() {
            try {
                Intent intent = new Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                } catch (Exception ignored) { }
            }
        }

        @JavascriptInterface
        public void openWifiSettings() {
            try {
                Intent intent;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    intent = new Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY);
                } else {
                    intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_WIFI_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                } catch (Exception ignored) { }
            }
        }

        @JavascriptInterface
        public void openBluetoothSettings() {
            try {
                Intent intent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void openExternal(String url) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public String getClipboardText() {
            try {
                ClipboardManager cm = (ClipboardManager) ctx.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
                    CharSequence text = cm.getPrimaryClip().getItemAt(0).coerceToText(ctx);
                    return text != null ? text.toString() : "";
                }
            } catch (Exception ignored) { }
            return "";
        }

        @JavascriptInterface
        public boolean copyText(String text) {
            try {
                ClipboardManager cm = (ClipboardManager) ctx.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) {
                    cm.setPrimaryClip(ClipData.newPlainText("VISIO", text));
                    return true;
                }
            } catch (Exception ignored) { }
            return false;
        }

        @JavascriptInterface
        public boolean canDrawOverlays() {
            return Settings.canDrawOverlays(ctx);
        }

        @JavascriptInterface
        public void requestOverlayPermission() {
            try {
                Intent intent = new Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + ctx.getPackageName())
                );
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                } catch (Exception ignored) { }
            }
        }

        @JavascriptInterface
        public String getOverlayConfigJson() {
            try {
                SharedPreferences p = ctx.getSharedPreferences(VisioOverlayService.PREFS_NAME, Context.MODE_PRIVATE);
                JSONObject o = new JSONObject();
                o.put("notchEnabled", p.getBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, true));
                o.put("autoStart", p.getBoolean(VisioOverlayService.KEY_AUTO_START, true));
                o.put("xPct", p.getInt(VisioOverlayService.KEY_X_PCT, 50));
                o.put("yPct", p.getInt(VisioOverlayService.KEY_Y_PCT, 2));
                o.put("widthDp", p.getInt(VisioOverlayService.KEY_WIDTH_DP, 168));
                o.put("heightDp", p.getInt(VisioOverlayService.KEY_HEIGHT_DP, 38));
                o.put("canDrawOverlays", Settings.canDrawOverlays(ctx));
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public boolean setOverlayEnabled(boolean enabled) {
            SharedPreferences p = ctx.getSharedPreferences(VisioOverlayService.PREFS_NAME, Context.MODE_PRIVATE);
            p.edit().putBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, enabled).apply();
            if (enabled) {
                if (!Settings.canDrawOverlays(ctx)) {
                    requestOverlayPermission();
                    return false;
                }
                startOrUpdateOverlayService(ctx, VisioOverlayService.ACTION_START);
                return true;
            } else {
                startOrUpdateOverlayService(ctx, VisioOverlayService.ACTION_STOP);
                return true;
            }
        }

        @JavascriptInterface
        public boolean setAutoStart(boolean enabled) {
            SharedPreferences p = ctx.getSharedPreferences(VisioOverlayService.PREFS_NAME, Context.MODE_PRIVATE);
            p.edit().putBoolean(VisioOverlayService.KEY_AUTO_START, enabled).apply();
            return true;
        }

        @JavascriptInterface
        public boolean setOverlayPosition(int xPct, int yPct, int widthDp, int heightDp) {
            SharedPreferences p = ctx.getSharedPreferences(VisioOverlayService.PREFS_NAME, Context.MODE_PRIVATE);
            p.edit()
                    .putInt(VisioOverlayService.KEY_X_PCT, Math.max(0, Math.min(100, xPct)))
                    .putInt(VisioOverlayService.KEY_Y_PCT, Math.max(0, Math.min(100, yPct)))
                    .putInt(VisioOverlayService.KEY_WIDTH_DP, Math.max(110, Math.min(320, widthDp)))
                    .putInt(VisioOverlayService.KEY_HEIGHT_DP, Math.max(28, Math.min(72, heightDp)))
                    .apply();
            if (p.getBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, true) && Settings.canDrawOverlays(ctx)) {
                startOrUpdateOverlayService(ctx, VisioOverlayService.ACTION_UPDATE);
            }
            return true;
        }

        @JavascriptInterface
        public void syncOverlayAppearance(String eyeStyle, String layerColor, String textColor, String accentColor) {
            SharedPreferences p = ctx.getSharedPreferences(VisioOverlayService.PREFS_NAME, Context.MODE_PRIVATE);
            p.edit()
                    .putString(VisioOverlayService.KEY_EYE_STYLE, eyeStyle)
                    .putString(VisioOverlayService.KEY_LAYER_COLOR, layerColor)
                    .putString(VisioOverlayService.KEY_TEXT_COLOR, textColor)
                    .putString(VisioOverlayService.KEY_ACCENT_COLOR, accentColor)
                    .apply();
            if (p.getBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, true) && Settings.canDrawOverlays(ctx)) {
                startOrUpdateOverlayService(ctx, VisioOverlayService.ACTION_UPDATE);
            }
        }

        @JavascriptInterface
        public void minimizeToFloating() {
            if (ctx instanceof Activity) {
                ((Activity) ctx).runOnUiThread(() -> ((Activity) ctx).moveTaskToBack(true));
            }
        }
    }
}
