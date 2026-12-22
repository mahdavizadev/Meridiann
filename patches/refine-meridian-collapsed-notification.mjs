import fs from 'node:fs';

const read = (path) => fs.readFileSync(path, 'utf8');
const write = (path, value) => fs.writeFileSync(path, value);
function replaceOnce(path, before, after, label) {
  const source = read(path);
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(label + ': expected one anchor, found ' + count);
  write(path, source.replace(before, after));
}

replaceOnce(
  'android/app/src/main/res/layout/meridian_notification_compact.xml',
  `    <TextView android:id="@+id/dashboard_message" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="4dp" android:text="Make today count." android:textColor="#F5F3EC" android:textSize="15sp"
        android:fontFamily="serif" android:maxLines="4" android:ellipsize="end" />
    <TextView android:id="@+id/dashboard_status" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="5dp" android:text="0 of 0 tasks complete · 0 h studied today" android:textColor="#B6C7C0" android:textSize="11sp" android:maxLines="1" android:ellipsize="end" />`,
  `    <TextView android:id="@+id/dashboard_status" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="9dp" android:text="0 of 0 tasks complete  ·  0 h studied today" android:textColor="#B6C7C0" android:textSize="12sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
    <ProgressBar android:id="@+id/dashboard_compact_progress" style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent" android:layout_height="3dp" android:layout_marginTop="8dp"
        android:max="100" android:progress="0" android:progressTint="#9DC8B1" android:progressBackgroundTint="#40514D" />`,
  'compact notification layout'
);

replaceOnce(
  'android/app/src/main/java/app/meridian/study/MeridianDashboardPlugin.java',
  `    compact.setTextViewText(R.id.dashboard_message, message);
    compact.setTextViewText(R.id.dashboard_status, status + "  ·  " + hours);
    compact.setInt(R.id.dashboard_message, "setMaxLines", fullPreview ? 4 : 2);`,
  `    compact.setTextViewText(R.id.dashboard_status, status + "  ·  " + hours);
    compact.setProgressBar(R.id.dashboard_compact_progress, 100, progress, false);`,
  'compact notification content'
);

replaceOnce(
  'android/app/src/main/java/app/meridian/study/MeridianDashboardPlugin.java',
  '    compact.setTextColor(R.id.dashboard_message, foreground);\n',
  '',
  'remove compact message styling'
);

replaceOnce(
  'android/app/src/main/java/app/meridian/study/MeridianDashboardPlugin.java',
  '.setContentText(message)',
  '.setContentText(status + "  ·  " + hours)',
  'notification system preview'
);

console.log('Collapsed notification shows tasks, study hours, and progress only; the full message remains in the expanded view.');
