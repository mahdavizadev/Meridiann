import fs from "node:fs";
const base = "android/app/src/main/res/";
const info = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="210dp"
    android:minResizeWidth="180dp"
    android:minResizeHeight="140dp"
    android:updatePeriodMillis="0"
    android:initialLayout="@layout/meridian_widget_message"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`;
fs.writeFileSync(base + "xml/meridian_widget_info.xml", info);
for (const name of ["meridian_widget_message.xml", "meridian_widget_tasks.xml"]) {
  const p = base + "layout/" + name;
  let s = fs.readFileSync(p, "utf8");
  s = s.replace(/\s+android:previewLayout="[^"]*"/g, "");
  fs.writeFileSync(p, s);
}
const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
if (!manifest.includes('android:name=".MeridianWidgetProvider"') ||
    !manifest.includes('android:name="android.appwidget.provider"') ||
    !manifest.includes('@xml/meridian_widget_info')) {
  throw new Error("Meridian widget receiver/provider metadata is missing from AndroidManifest.xml");
}
console.log("Rewrote conservative AppWidgetProviderInfo and verified manifest receiver metadata.");
