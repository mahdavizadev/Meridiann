import { isReading, label, markValues, reading, studyDay, type Plan, type State } from "./planner";
import type { DailyTask } from "./store";
import { mcqToday } from "./mcq.ts";

export const EXAM_TASK: DailyTask = { id: "exam", title: "Exam", enabled: true, type: "checkbox" };

export const UNITS = ["pages", "questions", "cards"] as const;

/** What a numeric task counts. MCQ and Rapid Review have a fixed unit. */
export function unitOf(task: Pick<DailyTask, "id" | "type" | "unit">): string {
  if (task.type !== "numeric") return "";
  if (task.id === "mcq") return "questions";
  if (task.id === "rapid-review") return "pages";
  return task.unit && UNITS.includes(task.unit) ? task.unit : "";
}

/** The day that tasks and study logs belong to: it changes at the chosen day start. */
export function taskDay(plan: Plan, now = new Date()): string {
  return studyDay(now, plan.dayStart);
}

/** One day's tasks. Amounts follow the study day (1, 0.5 or 0); Exam shows on mock exam days only. */
export function tasksFor(tasks: DailyTask[], planner: State, date: string): DailyTask[] {
  const { plan } = planner;
  const value = markValues(plan)[date] ?? 1;
  const mock = Boolean(plan.marks?.[date]?.mock);
  return tasks.flatMap((task): DailyTask[] => {
    if (isReading(task.id)) {
      // The book plan sets these (half and rest days included); hidden when there is nothing to read.
      const { list } = reading(planner, task.id, date);
      return list.length ? [{ ...task, type: "numeric", target: list.length, detail: label(list, 0, list.length), goal: undefined }] : [];
    }
    // With MCQ Books counts, pages read set this amount; otherwise the typed amount below.
    const mcq = task.id === "mcq" ? mcqToday(planner, date) : null;
    if (mcq) return mcq.target ? [{ ...task, type: "numeric", target: mcq.target, detail: mcq.detail, goal: undefined }] : [];
    if (task.id === EXAM_TASK.id) return mock ? [task] : [];
    if (task.type !== "numeric" || value === 1) return [task];
    return value > 0 ? [{ ...task, target: Math.ceil((task.target ?? 100) * value) }] : [];
  });
}

/** One-time change for task lists saved before the Exam task existed. Nothing is removed. */
export function upgradeTasks(tasks: DailyTask[]): DailyTask[] {
  return addReading(addExam(tasks));
}

/** One-time change: Main book and Early reading become planner tasks, listed first and turned on. */
function addReading(tasks: DailyTask[]): DailyTask[] {
  if (tasks.some((task) => task.id === "early-reading")) return tasks;
  const main = tasks.find((task) => task.id === "main-book");
  return [
    { ...main, id: "main-book", title: main?.title ?? "Main book", enabled: true, type: "numeric" },
    { id: "early-reading", title: "Early reading", enabled: true, type: "numeric" },
    ...tasks.filter((task) => task.id !== "main-book"),
  ];
}

function addExam(tasks: DailyTask[]): DailyTask[] {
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
