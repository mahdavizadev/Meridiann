package app.meridian.study;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** Shows the new day's tasks just after midnight (and after a reboot) without opening the app. */
public class MeridianDayReceiver extends BroadcastReceiver {
  static void schedule(Context c) {
    Calendar next = Calendar.getInstance();
    next.add(Calendar.DATE, 1);
    next.set(Calendar.HOUR_OF_DAY, 0);
    next.set(Calendar.MINUTE, 1);
    next.set(Calendar.SECOND, 0);
    PendingIntent run = PendingIntent.getBroadcast(c, 61011, new Intent(c, MeridianDayReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), run);
  }

  @Override
  public void onReceive(Context c, Intent intent) {
    schedule(c);
    SharedPreferences p = c.getSharedPreferences("meridian_days", Context.MODE_PRIVATE);
    String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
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
