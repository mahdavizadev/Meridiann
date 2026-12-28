import { Capacitor, registerPlugin } from "@capacitor/core";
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
