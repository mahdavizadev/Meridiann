package app.meridian.study;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONObject;

/** Shows the new day's tasks just after the chosen day start (and after a reboot) without opening the app. */
public class MeridianDayReceiver extends BroadcastReceiver {
  /** Minutes after midnight when a new study day starts (default 3 a.m.). */
  private static int dayStart(Context c) {
    try {
      String stored = c.getSharedPreferences("meridian_days", Context.MODE_PRIVATE).getString("upcoming", "{}");
      String[] time = new JSONObject(stored).optString("dayStart", "03:00").split(":");
      return Integer.parseInt(time[0]) * 60 + Integer.parseInt(time[1]);
    } catch (Exception e) {
      return 180;
    }
  }

  static void schedule(Context c) {
    int start = dayStart(c);
    Calendar next = Calendar.getInstance();
    next.set(Calendar.HOUR_OF_DAY, start / 60);
    next.set(Calendar.MINUTE, start % 60);
    next.set(Calendar.SECOND, 30);
    if (next.getTimeInMillis() <= System.currentTimeMillis()) next.add(Calendar.DATE, 1);
    PendingIntent run = PendingIntent.getBroadcast(c, 61011, new Intent(c, MeridianDayReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), run);
  }

  @Override
  public void onReceive(Context c, Intent intent) {
    schedule(c);
    SharedPreferences p = c.getSharedPreferences("meridian_days", Context.MODE_PRIVATE);
    Calendar studyNow = Calendar.getInstance();
    studyNow.add(Calendar.MINUTE, -dayStart(c));
    String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(studyNow.getTime());
    try {
      JSONObject day = new JSONObject(p.getString("upcoming", "{}")).optJSONObject(today);
      if (day == null) return;
      // Same day (for example a reboot): keep the progress already shown.
      boolean newDay = !today.equals(p.getString("shown", day.optString("made")));
      if (today.equals(day.optString("made"))) newDay = false;
      JSONObject dash = new JSONObject(p.getString("dash", "{}"));
      if (newDay) {
        c.getSharedPreferences("meridian_widget", Context.MODE_PRIVATE).edit()
          .putString("tasks", day.getString("tasks")).putInt("done", 0).putInt("total", day.getInt("total")).apply();
        dash.put("tasks", day.getString("tasks")).put("done", 0).put("total", day.getInt("total")).put("hours", "0 h studied today");
        p.edit().putString("dash", dash.toString()).putString("shown", today).apply();
        MeridianWidgetProvider.refreshAll(c);
      }
      if (dash.length() > 0) MeridianDashboardPlugin.post(c, dash);
    } catch (Exception ignored) { /* Opening the app refreshes everything. */ }
  }
}
