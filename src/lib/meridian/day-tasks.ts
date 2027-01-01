import { markValues, studyDay, type Plan } from "./planner";
import type { DailyTask } from "./store";

export const EXAM_TASK: DailyTask = { id: "exam", title: "Exam", enabled: true, type: "checkbox" };

/** The day that tasks and study logs belong to: it changes at the chosen day start. */
export function taskDay(plan: Plan, now = new Date()): string {
  return studyDay(now, plan.dayStart);
}

/** One day's tasks. Amounts follow the study day (1, 0.5 or 0); Exam shows on mock exam days only. */
export function tasksFor(tasks: DailyTask[], plan: Plan, date: string): DailyTask[] {
  const value = markValues(plan)[date] ?? 1;
  const mock = Boolean(plan.marks?.[date]?.mock);
  return tasks.flatMap((task) => {
    if (task.id === EXAM_TASK.id) return mock ? [task] : [];
    if (task.type !== "numeric" || value === 1) return [task];
    return value > 0 ? [{ ...task, target: Math.ceil((task.target ?? 100) * value) }] : [];
  });
}

/** One-time change for task lists saved before the Exam task existed. Nothing is removed. */
export function upgradeTasks(tasks: DailyTask[]): DailyTask[] {
  if (tasks.some((task) => task.id === EXAM_TASK.id)) return tasks;
  const amounts: Record<string, number> = { mcq: 50, "rapid-review": 20 };
  return [...tasks.map((task): DailyTask => {
    const amount = amounts[task.id];
    if (!amount) return task;
    return {
      ...task,
      title: task.title === "Rapid Review" ? "Rapid Review Sheet" : task.title,
      type: "numeric",
      target: task.type === "numeric" ? task.target : amount,
    };
  }), EXAM_TASK];
}
