import { Capacitor, registerPlugin } from "@capacitor/core";
import { taskDay, tasksFor } from "./day-tasks";
import { usePlanner } from "@/components/meridian/planner-store";
import { CATEGORY_LABEL, pickMessage } from "./engine";
import { pickContext, useMeridian, type Data } from "./store";
import { widgetRows, widgetTaskLines } from "./widget-rows";

type DashboardPlugin = {
  update(options: { enabled: boolean; message: string; category: string; tasks: string; done: number; total: number; hours: string; theme: string; fullPreview: boolean }): Promise<void>;
};
const Dashboard = registerPlugin<DashboardPlugin>("MeridianDashboard");
let pending: Promise<void> = Promise.resolve();

/** Updates one quiet, ongoing Android notification; it never schedules extra alerts. */
export function syncMeridianDashboardNotification(state: Data = useMeridian.getState()): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  const now = new Date();
  const today = taskDay(usePlanner.getState().s.plan, now);
  const rows = widgetRows(tasksFor(state.dailyTasks, usePlanner.getState().s.plan, today), state.taskProgressByDate?.[today] ?? {});
  const picked = state.active ? null : pickMessage(pickContext(state, now));
  const message = state.active?.text || picked?.text || "Choose the next useful step.";
  const category = state.active ? CATEGORY_LABEL[state.active.category] : picked ? CATEGORY_LABEL[picked.category] : "A thought to carry";
  const hours = state.logs.find((entry) => entry.date === today)?.hours ?? 0;
  const payload = {
    enabled: state.dashboardNotificationEnabled !== false,
    message,
    category,
    tasks: widgetTaskLines(rows) || "No daily tasks enabled yet.",
    done: rows.filter((row) => row.done).length,
    total: rows.length,
    hours: Number(hours).toFixed(1).replace(/\.0$/, "") + " h studied today",
    theme: state.theme,
    fullPreview: state.dashboardNotificationFull !== false,
  };
  pending = pending.catch(() => undefined).then(async () => {
    try { await Dashboard.update(payload); } catch { /* Notification permission may be disabled in Android settings. */ }
  });
  return pending;
}
