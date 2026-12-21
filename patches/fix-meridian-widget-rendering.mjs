import fs from "node:fs";

const root = "android/app/src/main/res";
const bg = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#17272D"/>
    <stroke android:width="1dp" android:color="#40534F"/>
    <corners android:radius="22dp"/>
</shape>
`;
fs.writeFileSync(root + "/drawable/meridian_widget_bg.xml", bg);

const message = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:padding="16dp"
    android:background="@drawable/meridian_widget_bg">
    <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
        android:text="●  MERIDIAN  /  TODAY" android:textColor="#A8CDB7"
        android:textSize="11sp" android:textStyle="bold"/>
    <TextView android:id="@+id/widget_category" android:layout_width="match_parent"
        android:layout_height="wrap_content" android:layout_marginTop="12dp"
        android:text="A THOUGHT TO CARRY" android:textColor="#A8CDB7"
        android:textSize="10sp" android:textStyle="bold"/>
    <TextView android:id="@+id/widget_message" android:layout_width="match_parent"
        android:layout_height="0dp" android:layout_weight="1"
        android:layout_marginTop="6dp" android:gravity="center_vertical"
        android:text="Make today count." android:textColor="#F7F3EA"
        android:textSize="23sp" android:fontFamily="serif" android:maxLines="5"
        android:ellipsize="end"/>
    <TextView android:id="@+id/widget_progress" android:layout_width="match_parent"
        android:layout_height="wrap_content" android:layout_marginTop="10dp"
        android:text="No tasks today" android:textColor="#D6E0DB"
        android:textSize="12sp" android:textStyle="bold"/>
    <ProgressBar android:id="@+id/widget_progress_bar"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent" android:layout_height="6dp"
        android:layout_marginTop="6dp" android:max="100" android:progress="0"
        android:progressTint="#7FB59B" android:progressBackgroundTint="#33444A"/>
    <TextView android:id="@+id/widget_tasks" android:layout_width="match_parent"
        android:layout_height="wrap_content" android:layout_marginTop="12dp"
        android:text="○  Add your daily tasks" android:textColor="#B9C7C3"
        android:textSize="12sp" android:maxLines="6" android:ellipsize="end"/>
</LinearLayout>
`;
const tasks = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:padding="16dp"
    android:background="@drawable/meridian_widget_bg">
    <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
        android:text="●  MERIDIAN  /  TODAY" android:textColor="#A8CDB7"
        android:textSize="11sp" android:textStyle="bold"/>
    <TextView android:id="@+id/widget_progress" android:layout_width="match_parent"
        android:layout_height="wrap_content" android:layout_marginTop="14dp"
        android:text="No tasks today" android:textColor="#F7F3EA"
        android:textSize="18sp" android:textStyle="bold"/>
    <ProgressBar android:id="@+id/widget_progress_bar"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent" android:layout_height="6dp"
        android:layout_marginTop="8dp" android:max="100" android:progress="0"
        android:progressTint="#7FB59B" android:progressBackgroundTint="#33444A"/>
    <TextView android:id="@+id/widget_tasks" android:layout_width="match_parent"
        android:layout_height="0dp" android:layout_weight="1"
        android:layout_marginTop="14dp" android:text="○  Add your daily tasks"
        android:textColor="#D6E0DB" android:textSize="14sp"
        android:maxLines="12" android:ellipsize="end"/>
    <TextView android:id="@+id/widget_message" android:layout_width="match_parent"
        android:layout_height="wrap_content" android:layout_marginTop="10dp"
        android:text="Small steps. Honest effort. Keep going."
        android:textColor="#A8CDB7" android:textSize="13sp"
        android:fontFamily="serif" android:maxLines="3" android:ellipsize="end"/>
</LinearLayout>
`;
fs.writeFileSync(root + "/layout/meridian_widget_message.xml", message);
fs.writeFileSync(root + "/layout/meridian_widget_tasks.xml", tasks);

const providerPath = "android/app/src/main/java/app/meridian/study/MeridianWidgetProvider.java";
let provider = fs.readFileSync(providerPath, "utf8");
provider = provider.replace(/import android\.text\.SpannableStringBuilder;\nimport android\.text\.Spanned;\nimport android\.text\.style\.ForegroundColorSpan;\nimport android\.text\.style\.StrikethroughSpan;\n/, "");
const start = provider.indexOf("  /** Done tasks fade");
const end = provider.indexOf("  private static void updateOne", start);
if (start >= 0 && end > start) provider = provider.slice(0, start) + provider.slice(end);
provider = provider.replace("styleTasks(p.getString(\"tasks\", \"No tasks enabled for today.\"))", "p.getString(\"tasks\", \"No tasks enabled for today.\")");
fs.writeFileSync(providerPath, provider);

const infoPath = root + "/xml/meridian_widget_info.xml";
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
fs.writeFileSync(infoPath, info);
console.log("Replaced Meridian widget layouts with conservative RemoteViews-only components and plain text updates.");
