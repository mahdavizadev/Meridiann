// Meridian widget v2: the message is the hero, tasks are a quiet supporting list.
// Run from the app root, after redesign-meridian-widget.mjs and fix-widget-host-compat.mjs.
import fs from "node:fs";
import path from "node:path";

const read = (p) => fs.readFileSync(p, "utf8");
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const once = (s, a, b, label) => {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(label + ": expected 1 anchor, found " + n);
  return s.replace(a, b);
};

/* ------------------------------------------------------------------ */
/* 1. Pure helper: which tasks count, and are they done?               */
/*    Mirrors the rules in components/meridian/tasks.tsx.              */
/* ------------------------------------------------------------------ */
write("src/lib/meridian/widget-rows.ts", `import type { DailyTask } from "./store";

export type WidgetRow = {
  id: string;
  title: string;
  done: boolean;
  /** Numeric tasks only: some progress, but target not reached yet. */
  partial: boolean;
  /** "12/50" for numeric tasks, empty for checkboxes. */
  detail: string;
};

export function widgetRows(tasks: DailyTask[], progress: Record<string, number> = {}): WidgetRow[] {
  return tasks
    .filter((task) => task.enabled)
    .map((task) => {
      const value = progress[task.id] ?? 0;
      if (task.type === "numeric") {
        const target = task.target ?? 100;
        return { id: task.id, title: task.title, done: value >= target, partial: value > 0 && value < target, detail: value + "/" + target };
      }
      return { id: task.id, title: task.title, done: value >= 1, partial: false, detail: "" };
    });
}

/** One line per task. The first character tells the Android widget how to style it. */
export function widgetTaskLines(rows: WidgetRow[]): string {
  return rows
    .map((row) => (row.done ? "\\u2713  " : row.partial ? "\\u25D0  " : "\\u25CB  ") + row.title + (row.detail ? "  \\u00B7  " + row.detail : ""))
    .join("\\n");
}
`);

write("src/lib/meridian/widget-rows.test.ts", `import test from "node:test";
import assert from "node:assert/strict";
import { widgetRows, widgetTaskLines } from "./widget-rows.ts";

const tasks = [
  { id: "a", title: "Main book", enabled: true, type: "checkbox" as const },
  { id: "b", title: "MCQ", enabled: true, type: "numeric" as const, target: 50 },
  { id: "c", title: "Hidden", enabled: false, type: "checkbox" as const },
  { id: "d", title: "Rapid Review", enabled: true, type: "numeric" as const },
];

test("disabled tasks never appear in the widget", () => {
  assert.deepEqual(widgetRows(tasks, {}).map((row) => row.id), ["a", "b", "d"]);
});

test("checkbox and numeric completion follow the in-app rules", () => {
  const rows = widgetRows(tasks, { a: 1, b: 20, d: 100 });
  assert.deepEqual(rows.map((row) => [row.id, row.done, row.partial]), [["a", true, false], ["b", false, true], ["d", true, false]]);
});

test("task lines carry a status marker and numeric detail", () => {
  const lines = widgetTaskLines(widgetRows(tasks, { a: 1, b: 20 })).split("\\n");
  assert.equal(lines[0], "\\u2713  Main book");
  assert.equal(lines[1], "\\u25D0  MCQ  \\u00B7  20/50");
  assert.equal(lines[2], "\\u25CB  Rapid Review  \\u00B7  0/100");
});
`);

/* ------------------------------------------------------------------ */
/* 2. Web side: send the right data to the widget                      */
/* ------------------------------------------------------------------ */
write("src/lib/meridian/native-widget.ts", `import { Capacitor, registerPlugin } from "@capacitor/core";
import { localDate } from "./dates";
import { CATEGORY_LABEL, pickMessage } from "./engine";
import { pickContext, useMeridian, type Data } from "./store";
import { widgetRows, widgetTaskLines } from "./widget-rows";

type WidgetPlugin = {
  update(options: { message: string; category: string; tasks: string; done: number; total: number; style: "message" | "tasks" }): Promise<void>;
};
const Widget = registerPlugin<WidgetPlugin>("MeridianWidget");

export async function syncMeridianWidget(state: Data = useMeridian.getState()): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const now = new Date();
  const rows = widgetRows(state.dailyTasks, state.taskProgressByDate?.[localDate(now)] ?? {});
  const picked = state.active ? null : pickMessage(pickContext(state, now));
  const message = state.active?.text || picked?.text || "Choose the next useful step.";
  const category = state.active ? CATEGORY_LABEL[state.active.category] : "A thought to carry";
  try {
    await Widget.update({
      message,
      category: category.toUpperCase(),
      tasks: widgetTaskLines(rows) || "No tasks enabled for today.",
      done: rows.filter((row) => row.done).length,
      total: rows.length,
      style: state.widgetStyle ?? "message",
    });
  } catch { /* Widget refresh is best-effort; app data remains safe. */ }
}
`);

/* Settings preview: same rules as the real widget. */
let plan = read("src/components/meridian/plan.tsx");
plan = once(plan, '  const doneByDate = useMeridian((s) => s.doneByDate);', '  const taskProgressByDate = useMeridian((s) => s.taskProgressByDate);', "plan selector");
plan = once(plan, 'import { localDate } from "@/lib/meridian/dates";', 'import { localDate } from "@/lib/meridian/dates";\nimport { widgetRows } from "@/lib/meridian/widget-rows";', "plan import");
const sectionStart = plan.indexOf('      <Section title="Home-screen widget">');
const sectionEnd = plan.indexOf("      </Section>", sectionStart);
if (sectionStart < 0 || sectionEnd < 0) throw new Error("widget settings section not found");
const previewRows = 'widgetRows(dailyTasks, taskProgressByDate[localDate(new Date())] ?? {})';
const newSection = [
  '      <Section title="Home-screen widget">',
  '        <p className="text-sm text-muted">Choose the layout Meridian sends to your Android home-screen widget. The widget shows today’s enabled tasks. Resize it as large as you like; the message grows to fill the space.</p>',
  '        <Segmented label="Widget layout" value={widgetStyle} onChange={(value) => patch({ widgetStyle: value })} options={[{ id: "message", label: "Message first" }, { id: "tasks", label: "Tasks first" }]} />',
  '        <div className="rounded-2xl border border-line bg-elev p-4">',
  '          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">MERIDIAN · TODAY</p>',
  '          {widgetStyle === "message" ? <p className="mt-3 font-serif text-3xl leading-snug">Make today count.</p> : <p className="mt-3 text-lg font-semibold">Today’s progress</p>}',
  '          {(() => { const rows = ' + previewRows + '; return (<>',
  '            <p className="mt-3 text-xs text-muted">{rows.filter((row) => row.done).length} of {rows.length} done</p>',
  '            <div className="mt-2 flex flex-col gap-1.5">',
  '              {rows.length ? rows.map((row) => <p key={row.id} className={row.done ? "text-sm text-muted line-through" : "text-sm text-muted"}>{row.done ? "✓" : row.partial ? "◐" : "○"}  {row.title}{row.detail ? "  ·  " + row.detail : ""}</p>) : <p className="text-sm text-muted">Enable daily tasks above to populate the widget.</p>}',
  '            </div>',
  '          </>); })()}',
  '          {widgetStyle === "tasks" ? <p className="mt-3 border-t border-line pt-3 font-serif text-base">A little progress, repeated daily, becomes a great deal.</p> : null}',
  '        </div>',
  '        <p className="text-xs text-muted">After installing the update, add “Meridian Daily” from your Android home-screen widget picker, then stretch it to fill the page.</p>',
].join("\n") + "\n";
plan = plan.slice(0, sectionStart) + newSection + plan.slice(sectionEnd);
write("src/components/meridian/plan.tsx", plan);

/* ------------------------------------------------------------------ */
/* 3. Android side                                                     */
/* ------------------------------------------------------------------ */
const gradle = read("android/app/build.gradle");
const namespace = gradle.match(/namespace\s*(?:=\s*)?["']([^"']+)["']/)?.[1]
  || gradle.match(/applicationId\s*(?:=\s*)?["']([^"']+)["']/)?.[1];
if (!namespace) throw new Error("Cannot determine Android namespace");
const javaRoot = "android/app/src/main/java/" + namespace.replace(/\./g, "/");
const res = "android/app/src/main/res/";

write(javaRoot + "/MeridianWidgetPlugin.java", String.raw`package ${"__NS__"};

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MeridianWidget")
public class MeridianWidgetPlugin extends Plugin {
  @PluginMethod
  public void update(PluginCall call) {
    SharedPreferences p = getContext().getSharedPreferences("meridian_widget", Context.MODE_PRIVATE);
    p.edit()
      .putString("message", call.getString("message", "Make today count."))
      .putString("category", call.getString("category", "A THOUGHT TO CARRY"))
      .putString("tasks", call.getString("tasks", "No tasks enabled for today."))
      .putInt("done", call.getInt("done", 0))
      .putInt("total", call.getInt("total", 0))
      .putString("style", call.getString("style", "message"))
      .apply();
    MeridianWidgetProvider.refreshAll(getContext());
    call.resolve(new JSObject());
  }
}
`.replace("__NS__", namespace));

write(javaRoot + "/MeridianWidgetProvider.java", String.raw`package ${"__NS__"};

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
`.replace("__NS__", namespace));

/* Message-first layout: ~60% hero message (auto-sized), slim progress, quiet task list. */
write(res + "layout/meridian_widget_message.xml", `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:padding="18dp"
    android:background="@drawable/meridian_widget_bg">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <View android:layout_width="7dp" android:layout_height="7dp" android:background="@drawable/meridian_widget_dot"/>
        <TextView android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:layout_marginStart="8dp" android:text="MERIDIAN"
            android:textColor="#E7ECEB" android:textSize="11sp" android:textStyle="bold" android:letterSpacing="0.16"/>
    </LinearLayout>

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="3"
        android:layout_marginTop="14dp"
        android:orientation="vertical"
        android:paddingStart="22dp"
        android:paddingEnd="22dp"
        android:paddingTop="20dp"
        android:paddingBottom="22dp"
        android:background="@drawable/meridian_widget_message_card">
        <TextView android:id="@+id/widget_category"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:text="A THOUGHT TO CARRY" android:textColor="#A8CDB7"
            android:textSize="11sp" android:textStyle="bold" android:letterSpacing="0.14"
            android:maxLines="1" android:ellipsize="end"/>
        <TextView android:id="@+id/widget_message"
            android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"
            android:layout_marginTop="12dp"
            android:gravity="center_vertical"
            android:text="Make today count."
            android:textColor="#F7F3EA" android:textSize="26sp"
            android:fontFamily="serif" android:lineSpacingExtra="3dp"
            android:autoSizeTextType="uniform"
            android:autoSizeMinTextSize="16sp"
            android:autoSizeMaxTextSize="36sp"
            android:autoSizeStepGranularity="1sp"
            android:ellipsize="end"/>
    </LinearLayout>

    <LinearLayout
        android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="16dp" android:layout_marginStart="4dp" android:layout_marginEnd="4dp"
        android:gravity="center_vertical" android:orientation="horizontal">
        <TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:text="TODAY" android:textColor="#7F918D"
            android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.14"/>
        <TextView android:id="@+id/widget_progress"
            android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:text="0 of 0 done" android:textColor="#9BAAA6"
            android:textSize="11sp"/>
    </LinearLayout>
    <ProgressBar android:id="@+id/widget_progress_bar"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent" android:layout_height="4dp"
        android:layout_marginTop="7dp" android:layout_marginStart="4dp" android:layout_marginEnd="4dp"
        android:max="100" android:progress="0"
        android:progressTint="#7FB59B" android:progressBackgroundTint="#33444A"/>

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="2"
        android:layout_marginTop="12dp"
        android:orientation="vertical"
        android:padding="16dp"
        android:background="@drawable/meridian_widget_tasks_card">
        <TextView android:id="@+id/widget_tasks"
            android:layout_width="match_parent" android:layout_height="match_parent"
            android:text="\u25CB  Add your daily tasks"
            android:textColor="#B9C7C3" android:textSize="13sp"
            android:lineSpacingExtra="7dp" android:includeFontPadding="false"
            android:maxLines="40" android:ellipsize="end"/>
    </LinearLayout>
</LinearLayout>
`);

write(res + "drawable/meridian_widget_message_card.xml", `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="135" android:startColor="#34524A" android:endColor="#263E3F"/>
    <stroke android:width="1dp" android:color="#55766A"/>
    <corners android:radius="24dp"/>
</shape>
`);
write(res + "drawable/meridian_widget_tasks_card.xml", `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#1D2B31"/>
    <stroke android:width="1dp" android:color="#2D4044"/>
    <corners android:radius="18dp"/>
</shape>
`);

/* Ask the launcher for a big default size (Android 12+); still freely resizable. */
const infoPath = res + "xml/meridian_widget_info.xml";
let info = read(infoPath);
if (!info.includes("targetCellWidth")) {
  info = once(info, 'android:minWidth="250dp"', 'android:targetCellWidth="4"\n    android:targetCellHeight="5"\n    android:minWidth="250dp"', "widget target cells");
}
write(infoPath, info);

console.log("Applied Meridian widget v2: message-first hero, live task status, large default size.");
