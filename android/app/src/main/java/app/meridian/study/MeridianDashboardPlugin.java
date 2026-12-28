package app.meridian.study;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.widget.RemoteViews;
import com.getcapacitor.JSObject;
import org.json.JSONObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MeridianDashboard")
public class MeridianDashboardPlugin extends Plugin {
  private static final String CHANNEL = "meridian-dashboard";
  private static final int NOTIFICATION_ID = 61010;

  @PluginMethod
  public void update(PluginCall call) {
    getContext().getSharedPreferences("meridian_days", Context.MODE_PRIVATE).edit().putString("dash", call.getData().toString()).apply();
    post(getContext(), call.getData());
    call.resolve(new JSObject());
  }

  static void post(Context context, JSONObject d) {
    NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    if (!d.optBoolean("enabled", true)) {
      manager.cancel(NOTIFICATION_ID);
      return;
    }
    if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
      return;
    }
    if (Build.VERSION.SDK_INT >= 26 && manager.getNotificationChannel(CHANNEL) == null) {
      NotificationChannel channel = new NotificationChannel(CHANNEL, "Daily dashboard", NotificationManager.IMPORTANCE_LOW);
      channel.setDescription("A quiet, ongoing summary of today’s message and study progress");
      channel.setShowBadge(false);
      channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
      manager.createNotificationChannel(channel);
    }

    String message = d.optString("message", "Choose the next useful step.");
    String category = d.optString("category", "A thought to carry");
    String tasks = d.optString("tasks", "No daily tasks enabled yet.");
    int done = Math.max(0, d.optInt("done", 0));
    int total = Math.max(0, d.optInt("total", 0));
    String hours = d.optString("hours", "0 h studied today");
    String theme = d.optString("theme", "dark");
    boolean fullPreview = d.optBoolean("fullPreview", true);
    int progress = total == 0 ? 0 : Math.min(100, Math.round(done * 100f / total));
    String status = total == 0 ? "No tasks enabled" : done + " of " + total + " tasks complete";

    RemoteViews compact = new RemoteViews(context.getPackageName(), R.layout.meridian_notification_compact);
    compact.setTextViewText(R.id.dashboard_status, status + "  ·  " + hours);
    compact.setProgressBar(R.id.dashboard_compact_progress, 100, progress, false);
    int background = 0xFF1D302E, accent = 0xFF9DC8B1, foreground = 0xFFF5F3EC, muted = 0xFFB6C7C0;
    if ("light".equals(theme)) { background = 0xFFF3F0EA; accent = 0xFF1B6F66; foreground = 0xFF1C1B19; muted = 0xFF5C5852; }
    else if ("forest".equals(theme)) { background = 0xFF1A2A24; accent = 0xFF79B995; foreground = 0xFFEDF5EF; muted = 0xFFA8BDB0; }
    else if ("ocean".equals(theme)) { background = 0xFF19273B; accent = 0xFF76B9E8; foreground = 0xFFEFF5FC; muted = 0xFFA8B8CB; }
    else if ("rose".equals(theme)) { background = 0xFF332431; accent = 0xFFD995B0; foreground = 0xFFFFF1F5; muted = 0xFFD0B4C0; }
    compact.setInt(R.id.dashboard_card, "setBackgroundColor", background);
    compact.setTextColor(R.id.dashboard_status, muted);
    compact.setTextColor(R.id.dashboard_brand, accent);

    RemoteViews expanded = new RemoteViews(context.getPackageName(), R.layout.meridian_notification_expanded);
    expanded.setTextViewText(R.id.dashboard_category, category.toUpperCase());
    expanded.setTextViewText(R.id.dashboard_message, message);
    expanded.setTextViewText(R.id.dashboard_status, status);
    expanded.setTextViewText(R.id.dashboard_tasks, tasks);
    expanded.setTextViewText(R.id.dashboard_hours, hours);
    expanded.setProgressBar(R.id.dashboard_progress, 100, progress, false);
    expanded.setInt(R.id.dashboard_card, "setBackgroundColor", background);
    expanded.setTextColor(R.id.dashboard_message, foreground);
    expanded.setTextColor(R.id.dashboard_status, muted);
    expanded.setTextColor(R.id.dashboard_tasks, muted);
    expanded.setTextColor(R.id.dashboard_hours, accent);
    expanded.setTextColor(R.id.dashboard_category, accent);

    Intent launch = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("meridian://log"), context, MainActivity.class);
    PendingIntent content = launch == null ? null : PendingIntent.getActivity(context, NOTIFICATION_ID, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Notification.Builder builder = Build.VERSION.SDK_INT >= 26
      ? new Notification.Builder(context, CHANNEL)
      : new Notification.Builder(context).setPriority(Notification.PRIORITY_LOW);
    builder.setSmallIcon(R.drawable.ic_stat_meridian)
      .setContentTitle("Meridian · Today")
      .setContentText(status + "  ·  " + hours)
      .setCustomContentView(compact)
      .setCustomBigContentView(expanded)
      .setStyle(new Notification.DecoratedCustomViewStyle())
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(false)
      .setCategory(Notification.CATEGORY_STATUS)
      .setVisibility(Notification.VISIBILITY_PRIVATE);
    if (content != null) builder.setContentIntent(content);
    try {
      manager.notify(NOTIFICATION_ID, builder.build());
      
    } catch (SecurityException error) {
      
    }
  }
}
