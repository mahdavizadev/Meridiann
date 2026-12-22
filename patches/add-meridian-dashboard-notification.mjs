import fs from "node:fs";
const read = p => fs.readFileSync(p, "utf8");
const write = (p, s) => fs.writeFileSync(p, s);
function once(s, a, b, label) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(label + ": expected one anchor, found " + n);
  return s.replace(a, b);
}

let store = read("src/lib/meridian/store.ts");
store = once(store, "  morningNotificationEnabled: boolean;\n  morningNotificationTime: string;",
  "  morningNotificationEnabled: boolean;\n  morningNotificationTime: string;\n  dashboardNotificationEnabled: boolean;", "store field");
store = once(store, "  morningNotificationEnabled: true,\n  morningNotificationTime: \"06:10\",",
  "  morningNotificationEnabled: true,\n  morningNotificationTime: \"06:10\",\n  dashboardNotificationEnabled: true,", "store default");
write("src/lib/meridian/store.ts", store);

let plan = read("src/components/meridian/plan.tsx");
plan = once(plan, "  const morningNotificationTime = useMeridian((s) => s.morningNotificationTime);",
  "  const morningNotificationTime = useMeridian((s) => s.morningNotificationTime);\n  const dashboardNotificationEnabled = useMeridian((s) => s.dashboardNotificationEnabled);", "settings selector");
plan = once(plan, "      <Section title=\"Notifications\" collapsible>\n",
  "      <Section title=\"Notifications\" collapsible>\n        <Toggle label=\"Persistent daily dashboard\" hint=\"Keep today’s message, task progress, and study hours in one quiet notification.\" checked={dashboardNotificationEnabled} onCheckedChange={(value) => patch({ dashboardNotificationEnabled: value })} />\n", "settings toggle");
write("src/components/meridian/plan.tsx", plan);

write("src/lib/meridian/native-dashboard-notification.ts", `import { Capacitor, registerPlugin } from "@capacitor/core";
import { localDate } from "./dates";
import { CATEGORY_LABEL, pickMessage } from "./engine";
import { pickContext, useMeridian, type Data } from "./store";
import { widgetRows, widgetTaskLines } from "./widget-rows";

type DashboardPlugin = {
  update(options: { enabled: boolean; message: string; category: string; tasks: string; done: number; total: number; hours: string }): Promise<void>;
};
const Dashboard = registerPlugin<DashboardPlugin>("MeridianDashboard");
let pending: Promise<void> = Promise.resolve();

/** Updates one quiet, ongoing Android notification; it never schedules extra alerts. */
export function syncMeridianDashboardNotification(state: Data = useMeridian.getState()): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  const now = new Date();
  const rows = widgetRows(state.dailyTasks, state.taskProgressByDate?.[localDate(now)] ?? {});
  const picked = state.active ? null : pickMessage(pickContext(state, now));
  const message = state.active?.text || picked?.text || "Choose the next useful step.";
  const category = state.active ? CATEGORY_LABEL[state.active.category] : picked ? CATEGORY_LABEL[picked.category] : "A thought to carry";
  const hours = state.logs.find((entry) => entry.date === localDate(now))?.hours ?? 0;
  const payload = {
    enabled: state.dashboardNotificationEnabled !== false,
    message,
    category,
    tasks: widgetTaskLines(rows) || "No daily tasks enabled yet.",
    done: rows.filter((row) => row.done).length,
    total: rows.length,
    hours: Number(hours).toFixed(1).replace(/\\.0$/, "") + " h studied today",
  };
  pending = pending.catch(() => undefined).then(async () => {
    try { await Dashboard.update(payload); } catch { /* Notification permission may be disabled in Android settings. */ }
  });
  return pending;
}
`);

write("android/app/src/main/java/app/meridian/study/MeridianDashboardPlugin.java", `package app.meridian.study;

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
    Context context = getContext();
    NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    if (!call.getBoolean("enabled", true)) {
      manager.cancel(NOTIFICATION_ID);
      call.resolve(new JSObject());
      return;
    }
    if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
      call.reject("Notification permission is not granted");
      return;
    }
    if (Build.VERSION.SDK_INT >= 26 && manager.getNotificationChannel(CHANNEL) == null) {
      NotificationChannel channel = new NotificationChannel(CHANNEL, "Daily dashboard", NotificationManager.IMPORTANCE_LOW);
      channel.setDescription("A quiet, ongoing summary of today’s message and study progress");
      channel.setShowBadge(false);
      channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
      manager.createNotificationChannel(channel);
    }

    String message = call.getString("message", "Choose the next useful step.");
    String category = call.getString("category", "A thought to carry");
    String tasks = call.getString("tasks", "No daily tasks enabled yet.");
    int done = Math.max(0, call.getInt("done", 0));
    int total = Math.max(0, call.getInt("total", 0));
    String hours = call.getString("hours", "0 h studied today");
    int progress = total == 0 ? 0 : Math.min(100, Math.round(done * 100f / total));
    String status = total == 0 ? "No tasks enabled" : done + " of " + total + " tasks complete";

    RemoteViews compact = new RemoteViews(context.getPackageName(), R.layout.meridian_notification_compact);
    compact.setTextViewText(R.id.dashboard_message, message);
    compact.setTextViewText(R.id.dashboard_status, status + "  ·  " + hours);

    RemoteViews expanded = new RemoteViews(context.getPackageName(), R.layout.meridian_notification_expanded);
    expanded.setTextViewText(R.id.dashboard_category, category.toUpperCase());
    expanded.setTextViewText(R.id.dashboard_message, message);
    expanded.setTextViewText(R.id.dashboard_status, status);
    expanded.setTextViewText(R.id.dashboard_tasks, tasks);
    expanded.setTextViewText(R.id.dashboard_hours, hours);
    expanded.setProgressBar(R.id.dashboard_progress, 100, progress, false);

    Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    PendingIntent content = launch == null ? null : PendingIntent.getActivity(context, NOTIFICATION_ID, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Notification.Builder builder = Build.VERSION.SDK_INT >= 26
      ? new Notification.Builder(context, CHANNEL)
      : new Notification.Builder(context).setPriority(Notification.PRIORITY_LOW);
    builder.setSmallIcon(R.drawable.ic_stat_meridian)
      .setContentTitle("Meridian · Today")
      .setContentText(message)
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
      call.resolve(new JSObject());
    } catch (SecurityException error) {
      call.reject("Android notification permission is not granted", error);
    }
  }
}
`);

let activity = read("android/app/src/main/java/app/meridian/study/MainActivity.java");
activity = once(activity, "        registerPlugin(MeridianWidgetPlugin.class);",
  "        registerPlugin(MeridianWidgetPlugin.class);\n        registerPlugin(MeridianDashboardPlugin.class);", "plugin registration");
write("android/app/src/main/java/app/meridian/study/MainActivity.java", activity);

let manifest = read("android/app/src/main/AndroidManifest.xml");
manifest = once(manifest, "    <uses-permission android:name=\"android.permission.INTERNET\" />",
  "    <uses-permission android:name=\"android.permission.INTERNET\" />\n    <uses-permission android:name=\"android.permission.POST_NOTIFICATIONS\" />", "notification permission");
write("android/app/src/main/AndroidManifest.xml", manifest);

write("android/app/src/main/res/layout/meridian_notification_compact.xml", `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"
    android:paddingStart="14dp" android:paddingEnd="14dp" android:paddingTop="9dp" android:paddingBottom="9dp"
    android:background="@drawable/meridian_notification_bg">
    <TextView android:layout_width="match_parent" android:layout_height="wrap_content" android:text="MERIDIAN  ·  TODAY"
        android:textColor="#9DC8B1" android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.12" />
    <TextView android:id="@+id/dashboard_message" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="4dp" android:text="Make today count." android:textColor="#F5F3EC" android:textSize="15sp"
        android:fontFamily="serif" android:maxLines="2" android:ellipsize="end" />
    <TextView android:id="@+id/dashboard_status" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="5dp" android:text="0 of 0 tasks complete · 0 h studied today" android:textColor="#B6C7C0" android:textSize="11sp" android:maxLines="1" android:ellipsize="end" />
</LinearLayout>
`);
write("android/app/src/main/res/layout/meridian_notification_expanded.xml", `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"
    android:paddingStart="16dp" android:paddingEnd="16dp" android:paddingTop="12dp" android:paddingBottom="14dp"
    android:background="@drawable/meridian_notification_bg">
    <TextView android:layout_width="match_parent" android:layout_height="wrap_content" android:text="MERIDIAN  /  DAILY COMPANION"
        android:textColor="#9DC8B1" android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.14" />
    <TextView android:id="@+id/dashboard_category" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="10dp" android:text="A THOUGHT TO CARRY" android:textColor="#9DC8B1" android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.12" />
    <TextView android:id="@+id/dashboard_message" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="4dp" android:text="Make today count." android:textColor="#F5F3EC" android:textSize="20sp"
        android:fontFamily="serif" android:textSize="18sp" android:includeFontPadding="false" />
    <TextView android:id="@+id/dashboard_status" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="12dp" android:text="0 of 0 tasks complete" android:textColor="#D0DDD7" android:textSize="12sp" android:textStyle="bold" />
    <ProgressBar android:id="@+id/dashboard_progress" style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent" android:layout_height="4dp" android:layout_marginTop="7dp"
        android:max="100" android:progress="0" android:progressTint="#82B99B" android:progressBackgroundTint="#40514D" />
    <TextView android:id="@+id/dashboard_tasks" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="10dp" android:text="○  Add your daily tasks" android:textColor="#D2DCD7" android:textSize="12sp"
        android:lineSpacingExtra="4dp" android:maxLines="8" android:ellipsize="end" />
    <TextView android:id="@+id/dashboard_hours" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="10dp" android:text="0 h studied today" android:textColor="#9DC8B1" android:textSize="12sp" android:textStyle="bold" />
</LinearLayout>
`);
write("android/app/src/main/res/drawable/meridian_notification_bg.xml", `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="0" android:startColor="#1D302E" android:endColor="#243B37" />
    <corners android:radius="16dp" />
</shape>
`);

let app = read("src/components/meridian/app.tsx");
app = once(app, 'import { syncMeridianWidget } from "@/lib/meridian/native-widget";',
  'import { syncMeridianWidget } from "@/lib/meridian/native-widget";\nimport { syncMeridianDashboardNotification } from "@/lib/meridian/native-dashboard-notification";', "app import");
app = once(app, '      void syncMeridianWidget();\n      void import("@/lib/meridian/native-notifications")',
  '      void syncMeridianWidget();\n      void syncMeridianDashboardNotification();\n      void import("@/lib/meridian/native-notifications")', "initial sync");
app = once(app, '    const unsubWidget = useMeridian.subscribe((state) => { void syncMeridianWidget(state); });',
  '    const unsubWidget = useMeridian.subscribe((state) => { void syncMeridianWidget(state); });\n    const unsubDashboard = useMeridian.subscribe((state) => { void syncMeridianDashboardNotification(state); });', "store subscription");
app = once(app, '      unsubWidget();\n      window.clearInterval(timer);',
  '      unsubWidget();\n      unsubDashboard();\n      window.clearInterval(timer);', "subscription cleanup");
app = once(app, '      if (document.visibilityState === "visible") {\n        useMeridian.getState().sync(new Date());\n        void syncMeridianWidget();\n      }',
  '      if (document.visibilityState === "visible") {\n        useMeridian.getState().sync(new Date());\n        void syncMeridianWidget();\n        void syncMeridianDashboardNotification();\n      }', "foreground sync");
write("src/components/meridian/app.tsx", app);
console.log("Applied Meridian persistent Android dashboard notification.");
