package app.meridian.study;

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
      .putString("font", call.getString("font", "sans-serif"))
      .putString("size", call.getString("size", "large"))
      .apply();
    getContext().getSharedPreferences("meridian_days", Context.MODE_PRIVATE).edit().putString("upcoming", call.getString("upcoming", "{}")).apply();
    MeridianDayReceiver.schedule(getContext());
    MeridianWidgetProvider.refreshAll(getContext());
    call.resolve(new JSObject());
  }
}
