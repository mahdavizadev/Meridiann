import { Capacitor, registerPlugin } from "@capacitor/core";
import { goalPace } from "./goal";
import { addDays } from "./dates";
import { taskDay, tasksFor } from "./day-tasks";
import { usePlanner } from "@/components/meridian/planner-store";
import { CATEGORY_LABEL, pickMessage } from "./engine";
import { pickContext, useMeridian, type Data } from "./store";
import { widgetRows, widgetTaskLines } from "./widget-rows";

type WidgetPlugin = {
  update(options: { message: string; category: string; tasks: string; done: number; total: number; style: "message" | "tasks"; font: string; size: string; upcoming: string }): Promise<void>;
};
const Widget = registerPlugin<WidgetPlugin>("MeridianWidget");

/** Task lines for the coming two weeks, so Android can change days without the app. */
function upcomingDays(state: Data, today: string) {
  return Object.fromEntries(Array.from({ length: 15 }, (_, i) => {
    const date = addDays(today, i);
    const tasks = state.dailyTasks.map((task) => task.goal && task.type === "numeric"
      ? { ...task, target: Math.max(1, goalPace(task.goal, task.id, state.taskProgressByDate, date).target) }
      : task);
    const rows = widgetRows(tasksFor(tasks, usePlanner.getState().s.plan, date), state.taskProgressByDate?.[date] ?? {});
    return [date, { made: today, tasks: widgetTaskLines(rows) || "No tasks enabled for today.", total: rows.length }];
  }));
}

export async function syncMeridianWidget(state: Data = useMeridian.getState()): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const now = new Date();
  const today = taskDay(usePlanner.getState().s.plan, now);
  const rows = widgetRows(tasksFor(state.dailyTasks, usePlanner.getState().s.plan, today), state.taskProgressByDate?.[today] ?? {});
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
      font: state.widgetFont ?? "sans-serif",
      size: state.widgetSize ?? "large",
      upcoming: JSON.stringify({ ...upcomingDays(state, today), dayStart: usePlanner.getState().s.plan.dayStart ?? "03:00" }),
    });
  } catch { /* Widget refresh is best-effort; app data remains safe. */ }
}
