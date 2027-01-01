import { unitOf } from "./day-tasks.ts";
import type { DailyTask } from "./store";

export type WidgetRow = {
  id: string;
  title: string;
  done: boolean;
  /** Numeric tasks only: some progress, but target not reached yet. */
  partial: boolean;
  /** "12/50 cards" (unit if any) for numeric tasks, empty for checkboxes. */
  detail: string;
};

export function widgetRows(tasks: DailyTask[], progress: Record<string, number> = {}): WidgetRow[] {
  return tasks
    .filter((task) => task.enabled)
    .map((task) => {
      const value = progress[task.id] ?? 0;
      if (task.type === "numeric") {
        // The two reading tasks carry the planner's page range in `detail`.
        const range = task.id === "main-book" || task.id === "early-reading" ? task.detail : "";
        const target = task.target ?? 100;
        return { id: task.id, title: task.title, done: value >= target, partial: value > 0 && value < target, detail: range ? range + " (" + value + "/" + target + ")" : [value + "/" + target, unitOf(task)].filter(Boolean).join(" ") };
      }
      return { id: task.id, title: task.title, done: value >= 1, partial: false, detail: "" };
    });
}

/** One line per task. The first character tells the Android widget how to style it. */
export function widgetTaskLines(rows: WidgetRow[]): string {
  return rows
    .map((row) => (row.done ? "\u2713  " : row.partial ? "\u25D0  " : "\u25CB  ") + row.title + (row.detail ? "  \u00B7  " + row.detail : ""))
    .join("\n");
}
