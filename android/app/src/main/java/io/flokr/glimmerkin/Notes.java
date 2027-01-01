package io.flokr.glimmerkin;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/**
 * Notes from the nest, the app's half. The game (src/notes.js) hands over what is coming, the same list the hosted
 * site's service worker reads (src/sw.js), and this keeps the same rules: at most one note a day, only between 8:00 and
 * 20:00, never one more than two days late, never the same one twice, and only of a kind the player switched on.
 *
 * Rather than being woken now and then, the app sets one inexact alarm for the next time a note could be due. When it
 * goes off, the note due then (if any) is shown and the next alarm is set. Alarms do not survive a restart or an update
 * of the app, so both set it again. Everything stays on the phone.
 */
public class Notes extends BroadcastReceiver {
    private static final String PREFS = "notes", DOC = "doc", SHOWN_DAY = "shownDay", SHOWN_LAST = "shownLast";
    private static final String CHANNEL = "notes", WAKE = "io.flokr.glimmerkin.NOTE";
    private static final long DAY = 86_400_000L, LATE = 2 * DAY;

    /** Keeps the game's latest list and sets the alarm for it. */
    static void store(Context c, String json) {
        prefs(c).edit().putString(DOC, json == null ? "" : json).apply();
        schedule(c, System.currentTimeMillis());
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        long now = System.currentTimeMillis();
        if (WAKE.equals(intent.getAction())) show(c, now);
        schedule(c, now);
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** Days counted the way the service worker counts them (localDay in src/sw.js). */
    private static long localDay(long t) {
        Calendar d = Calendar.getInstance(); d.setTimeInMillis(t);
        return d.get(Calendar.YEAR) * 400L + d.get(Calendar.MONTH) * 32L + d.get(Calendar.DAY_OF_MONTH);
    }
    private static long at(long t, int hour) {
        Calendar d = Calendar.getInstance(); d.setTimeInMillis(t);
        d.set(Calendar.HOUR_OF_DAY, hour); d.set(Calendar.MINUTE, 0); d.set(Calendar.SECOND, 0); d.set(Calendar.MILLISECOND, 0);
        return d.getTimeInMillis();
    }
    /** The first moment at or after t when a note may be shown: inside 8:00 to 20:00, and not on a day that had one. */
    private static long opening(long t, long shownDay) {
        for (int i = 0; i < 3; i++) {
            if (t < at(t, 8)) t = at(t, 8);
            else if (t >= at(t, 20)) t = at(t + DAY, 8);
            if (localDay(t) != shownDay) return t;
            t = at(t + DAY, 8);
        }
        return t;
    }

    private static JSONArray events(SharedPreferences p, JSONObject[] prefsOut) {
        try {
            JSONObject doc = new JSONObject(p.getString(DOC, "{}"));
            prefsOut[0] = doc.optJSONObject("prefs");
            JSONArray ev = doc.optJSONArray("events");
            return prefsOut[0] == null || ev == null ? new JSONArray() : ev;
        } catch (Exception e) { return new JSONArray(); }
    }

    /** Sets the alarm for the next time a note could be due, or takes it off when nothing is coming. */
    static void schedule(Context c, long now) {
        SharedPreferences p = prefs(c);
        JSONObject[] on = new JSONObject[1];
        JSONArray ev = events(p, on);
        long shownDay = p.getLong(SHOWN_DAY, 0), last = p.getLong(SHOWN_LAST, 0), next = Long.MAX_VALUE;
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i);
            if (e == null || !on[0].optBoolean(e.optString("kind"))) continue;
            long t = e.optLong("at");
            if (t <= last) continue;
            long when = opening(Math.max(t, now + 60_000), shownDay);
            if (when - t < LATE && when < next) next = when;
        }
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = wake(c);
        if (next == Long.MAX_VALUE) am.cancel(pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC, next, pi);
    }

    private static PendingIntent wake(Context c) {
        Intent i = new Intent(c, Notes.class).setAction(WAKE);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Shows the note due now, if there is one (noteDue in src/sw.js). */
    private static void show(Context c, long now) {
        Calendar d = Calendar.getInstance(); d.setTimeInMillis(now);
        int h = d.get(Calendar.HOUR_OF_DAY);
        if (h < 8 || h >= 20) return;
        SharedPreferences p = prefs(c);
        if (p.getLong(SHOWN_DAY, 0) == localDay(now)) return;
        JSONObject[] on = new JSONObject[1];
        JSONArray ev = events(p, on);
        long last = p.getLong(SHOWN_LAST, 0);
        JSONObject due = null;
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i);
            if (e == null || !on[0].optBoolean(e.optString("kind"))) continue;
            long t = e.optLong("at");
            if (t <= now && t > last && now - t < LATE && (due == null || t > due.optLong("at"))) due = e;
        }
        if (due == null) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (!nm.areNotificationsEnabled()) return;
        p.edit().putLong(SHOWN_DAY, localDay(now)).putLong(SHOWN_LAST, due.optLong("at")).apply();
        NotificationChannel ch = new NotificationChannel(CHANNEL, c.getString(R.string.notes_channel), NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription(c.getString(R.string.notes_channel_text));
        nm.createNotificationChannel(ch);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        Notification n = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_note)
            .setColor(c.getColor(R.color.lantern))
            .setContentTitle(due.optString("title"))
            .setContentText(due.optString("body"))
            .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
            .setAutoCancel(true)
            .build();
        nm.notify(1, n);
    }
}
