package com.visio.dynamicisland;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Settings;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(VisioOverlayService.PREFS_NAME, Context.MODE_PRIVATE);
                boolean autoStart = prefs.getBoolean(VisioOverlayService.KEY_AUTO_START, true);
                boolean notchEnabled = prefs.getBoolean(VisioOverlayService.KEY_NOTCH_ENABLED, true);
                if (autoStart && notchEnabled && Settings.canDrawOverlays(context)) {
                    Intent svc = new Intent(context, VisioOverlayService.class);
                    svc.setAction(VisioOverlayService.ACTION_START);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        context.startForegroundService(svc);
                    } else {
                        context.startService(svc);
                    }
                }
            } catch (Exception ignored) {
                // Respect OS background foreground-service restrictions cleanly without crashing
            }
        }
    }
}
