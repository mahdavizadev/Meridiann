import fs from "node:fs";
const base = "android/app/src/main/res/";
const write = (p, s) => fs.writeFileSync(base + p, s);
write("xml/meridian_widget_info.xml", \`<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="210dp"
    android:minResizeWidth="180dp"
    android:minResizeHeight="140dp"
    android:updatePeriodMillis="0"
    android:initialLayout="@layout/meridian_widget_message"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
\`);
for (const name of ["meridian_widget_message.xml", "meridian_widget_tasks.xml"]) {
  const p = base + "layout/" + name;
  let s = fs.readFileSync(p, "utf8");
  s = s.replace(/ android:previewLayout="[^"]*"/g, "");
  fs.writeFileSync(p, s);
}
console.log("Applied conservative AppWidgetProviderInfo compatibility settings.");
