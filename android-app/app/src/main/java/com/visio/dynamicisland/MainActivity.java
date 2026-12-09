package com.visio.dynamicisland;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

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
        webView.addJavascriptInterface(new VisioAndroidBridge(this, null), "VisioAndroid");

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
}
