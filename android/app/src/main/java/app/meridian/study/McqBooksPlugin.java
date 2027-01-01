package app.meridian.study;

import android.database.Cursor;
import android.net.Uri;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reads per-book question counts from MCQ Books (read only). */
@CapacitorPlugin(name = "McqBooks")
public class McqBooksPlugin extends Plugin {
  private static final String[] COUNTS = { "total", "starred", "unstudied", "pool", "seen_since" };

  @PluginMethod
  public void books(PluginCall call) {
    Uri uri = Uri.parse("content://com.mcqbooks.study.meridian/books").buildUpon()
      .appendQueryParameter("since", call.getString("since", "")).build();
    try (Cursor c = getContext().getContentResolver().query(uri, null, null, null, null)) {
      if (c == null) {
        call.reject("MCQ Books was not found. Install or update it (1.29.0 or newer).");
        return;
      }
      JSArray books = new JSArray();
      while (c.moveToNext()) {
        JSObject book = new JSObject();
        book.put("name", c.getString(c.getColumnIndexOrThrow("name")));
        for (String key : COUNTS) book.put(key, c.getInt(c.getColumnIndexOrThrow(key)));
        books.put(book);
      }
      JSObject result = new JSObject();
      result.put("books", books);
      call.resolve(result);
    } catch (SecurityException e) {
      call.reject("MCQ Books refused: this Meridian APK has a different signature.");
    } catch (Exception e) {
      call.reject("Could not read MCQ Books: " + e.getMessage());
    }
  }
}
