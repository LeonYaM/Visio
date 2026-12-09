package com.visio.dynamicisland;

import android.app.Notification;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class VisioNotificationListenerService extends NotificationListenerService {
    public static class NotifRecord {
        public final String id;
        public final String appName;
        public final String title;
        public final String body;
        public final boolean important;
        public final long timestamp;

        NotifRecord(String id, String appName, String title, String body, boolean important, long timestamp) {
            this.id = id;
            this.appName = appName;
            this.title = title;
            this.body = body;
            this.important = important;
            this.timestamp = timestamp;
        }
    }

    private static final List<NotifRecord> ACTIVE_LIST = Collections.synchronizedList(new ArrayList<>());
    private static volatile long lastPostedAt = 0L;
    private static volatile String latestPreview = "";

    public static boolean isNotificationAccessEnabled(Context context) {
        try {
            String flat = Settings.Secure.getString(context.getContentResolver(), "enabled_notification_listeners");
            if (TextUtils.isEmpty(flat)) return false;
            ComponentName cn = new ComponentName(context, VisioNotificationListenerService.class);
            return flat.contains(cn.flattenToString()) || flat.contains(context.getPackageName());
        } catch (Exception e) {
            return false;
        }
    }

    public static int getActiveCount() {
        synchronized (ACTIVE_LIST) {
            return ACTIVE_LIST.size();
        }
    }

    public static long getLastPostedAt() {
        return lastPostedAt;
    }

    public static String getLatestPreview() {
        return latestPreview;
    }

    public static String getNotificationsJson() {
        JSONArray arr = new JSONArray();
        synchronized (ACTIVE_LIST) {
            for (NotifRecord r : ACTIVE_LIST) {
                try {
                    JSONObject o = new JSONObject();
                    o.put("id", r.id);
                    o.put("appName", r.appName);
                    o.put("title", r.title);
                    o.put("body", r.body);
                    o.put("category", "system");
                    o.put("priority", r.important ? "important" : "normal");
                    o.put("timestamp", r.timestamp);
                    o.put("read", false);
                    arr.put(o);
                } catch (Exception ignored) { }
            }
        }
        return arr.toString();
    }

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        refreshAllActive();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        if (getPackageName().equals(sbn.getPackageName())) return;
        NotifRecord rec = extractRecord(sbn);
        if (rec != null) {
            lastPostedAt = System.currentTimeMillis();
            latestPreview = rec.appName + ": " + rec.title;
        }
        refreshAllActive();
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        refreshAllActive();
    }

    private void refreshAllActive() {
        try {
            StatusBarNotification[] sbns = getActiveNotifications();
            List<NotifRecord> next = new ArrayList<>();
            if (sbns != null) {
                for (StatusBarNotification sbn : sbns) {
                    if (sbn == null) continue;
                    if (getPackageName().equals(sbn.getPackageName())) continue;
                    NotifRecord rec = extractRecord(sbn);
                    if (rec != null) {
                        next.add(rec);
                    }
                }
            }
            synchronized (ACTIVE_LIST) {
                ACTIVE_LIST.clear();
                ACTIVE_LIST.addAll(next);
            }
        } catch (Exception ignored) { }
    }

    private NotifRecord extractRecord(StatusBarNotification sbn) {
        try {
            Notification n = sbn.getNotification();
            if (n == null || n.extras == null) return null;
            Bundle extras = n.extras;
            CharSequence titleCs = extras.getCharSequence(Notification.EXTRA_TITLE);
            CharSequence textCs = extras.getCharSequence(Notification.EXTRA_TEXT);
            String title = titleCs != null ? titleCs.toString().trim() : "";
            String body = textCs != null ? textCs.toString().trim() : "";
            if (title.isEmpty() && body.isEmpty()) return null;

            String appName = resolveAppName(sbn.getPackageName());
            if (title.isEmpty()) title = appName;
            boolean important = (n.priority >= Notification.PRIORITY_HIGH)
                    || Notification.CATEGORY_ALARM.equals(n.category)
                    || Notification.CATEGORY_CALL.equals(n.category)
                    || Notification.CATEGORY_ERROR.equals(n.category);

            return new NotifRecord(
                    sbn.getKey(),
                    appName,
                    title,
                    body,
                    important,
                    sbn.getPostTime()
            );
        } catch (Exception e) {
            return null;
        }
    }

    private String resolveAppName(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            CharSequence label = pm.getApplicationLabel(ai);
            if (label != null && label.length() > 0) return label.toString();
        } catch (Exception ignored) { }
        return pkg;
    }
}
