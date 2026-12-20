import fs from "node:fs";
const base = "android/app/src/main/res/";
const write = (p, s) => fs.writeFileSync(base + p, s);
const common = (tasksFirst) => \`<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:padding="16dp"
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
        <TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:gravity="end" android:text="TODAY  /  YOUR PACE"
            android:textColor="#91A39F" android:textSize="10sp" android:letterSpacing="0.08"/>
    </LinearLayout>

    \${tasksFirst ? \`
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="14dp" android:orientation="vertical" android:padding="15dp"
        android:background="@drawable/meridian_widget_surface">
        <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
            android:text="DAILY PROGRESS" android:textColor="#91A39F" android:textSize="10sp"
            android:textStyle="bold" android:letterSpacing="0.12"/>
        <TextView android:id="@+id/widget_progress" android:layout_width="match_parent"
            android:layout_height="wrap_content" android:layout_marginTop="5dp"
            android:text="0 of 0 tasks complete" android:textColor="#F4F2EB"
            android:textSize="19sp" android:textStyle="bold"/>
        <ProgressBar android:id="@+id/widget_progress_bar"
            style="?android:attr/progressBarStyleHorizontal" android:layout_width="match_parent"
            android:layout_height="7dp" android:layout_marginTop="10dp" android:max="100"
            android:progress="0" android:progressTint="#9CC8B3"
            android:progressBackgroundTint="#3B4A50"/>
    </LinearLayout>
    \` : \`
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="14dp" android:orientation="horizontal"
        android:background="@drawable/meridian_widget_hero">
        <View android:layout_width="4dp" android:layout_height="match_parent"
            android:background="#A8CDB7"/>
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="vertical" android:padding="15dp">
            <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
                android:text="A THOUGHT TO CARRY" android:textColor="#A8CDB7"
                android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.12"/>
            <TextView android:id="@+id/widget_message" android:layout_width="match_parent"
                android:layout_height="wrap_content" android:layout_marginTop="7dp"
                android:text="Show up for the life you are building."
                android:textColor="#F5F2EA" android:textSize="20sp"
                android:fontFamily="serif" android:lineSpacingExtra="2dp"
                android:maxLines="4" android:ellipsize="end"/>
        </LinearLayout>
    </LinearLayout>
    \`}

    \${tasksFirst ? "" : \`
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="14dp" android:orientation="horizontal" android:gravity="center_vertical">
        <TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:text="TODAY'S COMMITMENTS" android:textColor="#A8B5B2"
            android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.12"/>
        <TextView android:id="@+id/widget_progress" android:layout_width="wrap_content"
            android:layout_height="wrap_content" android:text="0 of 0 tasks complete"
            android:textColor="#D6E0DB" android:textSize="12sp" android:textStyle="bold"/>
    </LinearLayout>
    <ProgressBar android:id="@+id/widget_progress_bar"
        style="?android:attr/progressBarStyleHorizontal" android:layout_width="match_parent"
        android:layout_height="6dp" android:layout_marginTop="8dp" android:max="100"
        android:progress="0" android:progressTint="#9CC8B3"
        android:progressBackgroundTint="#3B4A50"/>
    \`}

    <LinearLayout android:layout_width="match_parent" android:layout_height="0dp"
        android:layout_weight="1" android:layout_marginTop="12dp" android:orientation="vertical"
        android:padding="14dp" android:background="@drawable/meridian_widget_surface">
        \${tasksFirst ? \`
        <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
            android:text="YOUR DAILY COMMITMENTS" android:textColor="#A8B5B2"
            android:textSize="10sp" android:textStyle="bold" android:letterSpacing="0.12"/>
        \` : ""}
        <TextView android:id="@+id/widget_tasks" android:layout_width="match_parent"
            android:layout_height="0dp" android:layout_weight="1"
            android:gravity="center_vertical" android:text="○  Add your daily tasks"
            android:textColor="#E7ECEB" android:textSize="15sp"
            android:lineSpacingExtra="9dp" android:includeFontPadding="false"
            android:maxLines="40" android:ellipsize="end"/>
    </LinearLayout>

    \${tasksFirst ? \`
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="12dp" android:orientation="horizontal"
        android:padding="13dp" android:background="@drawable/meridian_widget_hero">
        <View android:layout_width="3dp" android:layout_height="match_parent" android:background="#A8CDB7"/>
        <TextView android:id="@+id/widget_message" android:layout_width="match_parent"
            android:layout_height="wrap_content" android:layout_marginStart="10dp"
            android:text="Small steps. Honest effort. Keep going."
            android:textColor="#F5F2EA" android:textSize="15sp"
            android:fontFamily="serif" android:maxLines="3" android:ellipsize="end"/>
    </LinearLayout>
    \` : \`
    <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="11dp" android:gravity="center"
        android:text="SMALL STEPS  •  STEADY DAYS  •  REAL PROGRESS"
        android:textColor="#829590" android:textSize="9sp" android:textStyle="bold"
        android:letterSpacing="0.08"/>
    \`}
</LinearLayout>\`;
write("layout/meridian_widget_message.xml", common(false));
write("layout/meridian_widget_tasks.xml", common(true));
write("drawable/meridian_widget_bg.xml", \`<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="135" android:startColor="#17252B" android:centerColor="#203139" android:endColor="#17242B"/>
    <stroke android:width="1dp" android:color="#40534F"/>
    <corners android:radius="26dp"/>
</shape>\`);
write("drawable/meridian_widget_surface.xml", \`<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#26363D"/>
    <stroke android:width="1dp" android:color="#34484A"/>
    <corners android:radius="18dp"/>
</shape>\`);
write("drawable/meridian_widget_hero.xml", \`<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#30433F"/>
    <stroke android:width="1dp" android:color="#49645A"/>
    <corners android:radius="18dp"/>
</shape>\`);
write("drawable/meridian_widget_dot.xml", \`<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
    <solid android:color="#A8CDB7"/>
</shape>\`);
console.log("Applied Meridian's redesigned spacious widget layouts.");
