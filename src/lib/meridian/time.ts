import { READING, dayBase, isReading, pages, reading, unread, type Page, type State } from "./planner";
import { unitOf } from "./day-tasks";
import type { DailyTask } from "./store";

export type TimeEntry = { date: string; minutes: number; amount: number };
const KEEP = 7;
const key = (task: string, book: string, round: number) => `${task}|${book}|${round}`;

/** Key of an editable guess: the reading tasks have one for round 1 and one for later rounds. */
export const guessKey = (task: string, round: number) => isReading(task) ? `${task}:${round ? "later" : "first"}` : task;
/** Minutes per unit before there are real entries; 0 means no guess. */
export function guess(s: State, task: string, round: number): number {
  const own = s.plan.speeds?.[guessKey(task, round)];
  if (own !== undefined) return own;
  if (isReading(task)) return round ? 2.5 : 4;
  return task === "mcq" ? 2 : task === "rapid-review" ? 1.5 : 0;
}
/** Average of the last 7 entries for this task, book and round, else the guess. */
export function rate(s: State, task: string, book = ""): number {
  const list = (s.times?.[key(task, book, s.round)] ?? []).slice(-KEEP);
  return list.length ? list.reduce((sum, e) => sum + e.minutes / e.amount, 0) / list.length : guess(s, task, s.round);
}
/** Minutes for some pages; hard pages carry their extra weight. */
export const pageMinutes = (s: State, task: string, list: Page[]) => list.reduce((sum, p) => sum + p.w * rate(s, task, p.id), 0);

/** Expected minutes for one of today's tasks; null if nothing is known (no time set). */
export function taskMinutes(s: State, task: DailyTask, date: string): number | null {
  if (isReading(task.id)) return pageMinutes(s, task.id, reading(s, task.id, date).list);
  const per = rate(s, task.id);
  if (!per) return null;
  return per * (unitOf(task) || task.type === "numeric" ? task.target ?? 100 : 1);
}

/** Pages of one reading task actually read today, even beyond or short of the planned range. */
export function readToday(s: State, id: keyof typeof READING, date: string): Page[] {
  const track = READING[id];
  const left = unread(pages(s.plan, track === "e"), dayBase(s, date)[track]);
  return left.filter((p) => p.page <= (s.pos[track][p.id] ?? 0));
}

/** The minutes entered for a task on one day (0 if none). */
export function entered(s: State, task: string, date: string): number {
  const total = Object.entries(s.times ?? {}).filter(([k]) => k.startsWith(`${task}|`) && k.endsWith(`|${s.round}`))
    .flatMap(([, list]) => list).filter((e) => e.date === date).reduce((sum, e) => sum + e.minutes, 0);
  return Math.round(total);
}

/** Saves (or with 0 minutes removes) a day's actual time. `parts` is the amount done per book ("" for other tasks). */
export function logTime(s: State, task: string, date: string, minutes: number, parts: Record<string, number>): State {
  const times: Record<string, TimeEntry[]> = {};
  for (const [k, list] of Object.entries(s.times ?? {}))
    times[k] = k.startsWith(`${task}|`) && k.endsWith(`|${s.round}`) ? list.filter((e) => e.date !== date) : list;
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  if (minutes > 0 && total > 0)
    for (const [book, amount] of Object.entries(parts)) {
      const k = key(task, book, s.round);
      times[k] = [...(times[k] ?? []), { date, amount, minutes: (minutes * amount) / total }].sort((a, b) => a.date.localeCompare(b.date));
    }
  return { ...s, times };
}

/** Weighted pages per book, for logTime. */
export const byBook = (list: Page[]) => list.reduce<Record<string, number>>((out, p) => ({ ...out, [p.id]: (out[p.id] ?? 0) + p.w }), {});
export const duration = (minutes: number) => {
  const m = Math.round(minutes);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};
