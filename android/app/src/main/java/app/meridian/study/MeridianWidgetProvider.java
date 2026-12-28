package app.meridian.study;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.StrikethroughSpan;
import android.widget.RemoteViews;

public class MeridianWidgetProvider extends AppWidgetProvider {
  private static final int MUTED = 0xFF6F8580;
  private static final int PENDING = 0xFFB9C7C3;
  private static final int PARTIAL = 0xFFD6E0DB;

  public static void refreshAll(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    int[] ids = m.getAppWidgetIds(new ComponentName(c, MeridianWidgetProvider.class));
    for (int id : ids) updateOne(c, m, id);
  }

  /** Done tasks fade and get struck through, so the message stays the loudest thing on screen. */
  private static CharSequence styleTasks(String raw) {
    SpannableStringBuilder out = new SpannableStringBuilder();
    String[] lines = raw.split("\n");
    for (int i = 0; i < lines.length; i++) {
      String line = lines[i];
      int start = out.length();
      out.append(line);
      int end = out.length();
      if (line.startsWith("\u2713")) {
        out.setSpan(new ForegroundColorSpan(MUTED), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        out.setSpan(new StrikethroughSpan(), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      } else if (line.startsWith("\u25D0")) {
        out.setSpan(new ForegroundColorSpan(PARTIAL), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      } else {
        out.setSpan(new ForegroundColorSpan(PENDING), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      }
      if (i < lines.length - 1) out.append("\n");
    }
    return out;
  }

  private static void updateOne(Context c, AppWidgetManager m, int id) {
    SharedPreferences p = c.getSharedPreferences("meridian_widget", Context.MODE_PRIVATE);
    boolean tasksFirst = "tasks".equals(p.getString("style", "message"));
    RemoteViews v = new RemoteViews(c.getPackageName(), tasksFirst ? R.layout.meridian_widget_tasks : R.layout.meridian_widget_message);
    int done = p.getInt("done", 0);
    int total = p.getInt("total", 0);
    v.setTextViewText(R.id.widget_message, p.getString("message", "Make today count."));
    if (!tasksFirst) {
      v.setTextViewText(R.id.widget_category, p.getString("category", "A THOUGHT TO CARRY"));
    }
    v.setTextViewText(R.id.widget_progress, total == 0 ? "No tasks today" : done + " of " + total + " done");
    v.setProgressBar(R.id.widget_progress_bar, 100, total == 0 ? 0 : Math.min(100, Math.round(done * 100f / total)), false);
    v.setTextViewText(R.id.widget_tasks, styleTasks(p.getString("tasks", "No tasks enabled for today.")));
    Intent launch = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
    if (launch != null) {
      PendingIntent pi = PendingIntent.getActivity(c, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      v.setOnClickPendingIntent(R.id.widget_root, pi);
    }
    m.updateAppWidget(id, v);
  }

  @Override
  public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
    for (int id : ids) updateOne(c, m, id);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
    updateOne(c, m, id);
  }
}
