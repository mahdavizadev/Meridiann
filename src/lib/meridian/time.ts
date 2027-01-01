import { READING, dayBase, isReading, markValues, pages, reading, unread, type Page, type State } from "./planner";
import { unitOf } from "./day-tasks";
import type { DailyTask } from "./store";

export type TimeEntry = { date: string; minutes: number; amount: number };
const KEEP = 7;
const key = (task: string, book: string, round: number) => `${task}|${book}|${round}`;

/** Starting reading speeds, pages an hour, in rounds 1, 2 and 3 (and after). */
export const PAGES_PER_HOUR = [35, 40, 50];
export const MCQ_PER_MINUTE = 3;
const speedRound = (round: number) => Math.min(round, PAGES_PER_HOUR.length - 1);
/** Key of an editable guess: the reading tasks have one per round. */
export const guessKey = (task: string, round: number) => isReading(task) ? `${task}:r${speedRound(round) + 1}` : task;
/** Minutes per unit before there are real entries; 0 means no guess. */
export function guess(s: State, task: string, round: number): number {
  const speeds = s.plan.speeds ?? {};
  // `first` and `later` are the keys of versions before 1.12.0.
  const own = speeds[guessKey(task, round)] ?? (isReading(task) ? speeds[`${task}:${round ? "later" : "first"}`] : undefined);
  if (own !== undefined) return own;
  if (isReading(task)) return 60 / PAGES_PER_HOUR[speedRound(round)]!;
  return task === "mcq" ? 1 / MCQ_PER_MINUTE : task === "rapid-review" ? 1.5 : 0;
}
const average = (list: TimeEntry[]) => list.reduce((sum, e) => sum + e.minutes / e.amount, 0) / list.length;
/**
 * Average of the last 7 entries for this task, book and round. A book with none uses the last 7 of the task's other
 * books in this round; with none at all, the guess.
 */
export function rate(s: State, task: string, book = ""): number {
  const own = (s.times?.[key(task, book, s.round)] ?? []).slice(-KEEP);
  if (own.length) return average(own);
  const others = Object.entries(s.times ?? {}).filter(([k]) => k.startsWith(`${task}|`) && k.endsWith(`|${s.round}`))
    .flatMap(([, list]) => list).sort((a, b) => a.date.localeCompare(b.date)).slice(-KEEP);
  return others.length ? average(others) : guess(s, task, s.round);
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

/** Study minutes there are on a day: the daily hours, less on a half day. 0 if no hours are set. */
export const available = (s: State, date: string) => (s.plan.hours ?? 0) * 60 * (markValues(s.plan)[date] ?? 1);

/** Rough share of a day for the main kinds of work; used for one whose amount or speed is unknown. */
const SHARES: Record<string, number> = { "main-book": 0.65, "early-reading": 0.65, mcq: 0.25, "rapid-review": 0.1 };
/**
 * Minutes to give each task, by id. Nothing is padded: if the day's work fits, each task gets what it needs. If not,
 * other tasks keep their own estimate, and reading, MCQ and Rapid Review share the rest in proportion to their work.
 * A main task with no estimate gets its rough share, at most what is spare.
 */
export function timePlan(items: { id: string; minutes: number | null }[], total: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (total <= 0) return out;
  let others = 0, core = 0;
  for (const { id, minutes } of items) {
    if (!minutes) continue;
    out[id] = minutes;
    if (id in SHARES) core += minutes; else others += minutes;
  }
  const room = Math.max(0, total - others);
  if (core > room)
    for (const { id, minutes } of items) if (id in SHARES && minutes) out[id] = (room * minutes) / core;
  for (const { id, minutes } of items)
    if (id in SHARES && !minutes) out[id] = Math.min(SHARES[id]! * total, Math.max(0, room - core));
  return out;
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
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
};
