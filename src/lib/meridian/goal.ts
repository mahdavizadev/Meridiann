import { addDays } from "./dates";
import { parseLocal } from "./dates";

export interface TaskGoal { total: number; days: number; start: string; rest?: number[]; ramp?: number }

/** Today's pace depends only on work done BEFORE today, so logging during the day never moves it. */
export function goalPace(goal: TaskGoal, taskId: string, progress: Record<string, Record<string, number>>, today: string) {
  let before = 0;
  for (const [date, day] of Object.entries(progress)) {
    if (date >= goal.start && date < today) before += day[taskId] ?? 0;
  }
  const done = progress[today]?.[taskId] ?? 0;
  // ramp = percent heavier each week
  const weight = (i: number) => (1 + (goal.ramp ?? 0) / 100) ** Math.floor(i / 7);
  let all = 0, past = 0, daysLeft = 0, ahead = 0, now = 0, next = 0, later = 0;
  for (let i = 0; i < goal.days; i++) {
    const date = addDays(goal.start, i);
    if (goal.rest?.includes(parseLocal(date).getDay())) continue;
    const w = weight(i);
    all += w;
    if (date < today) { past += w; continue; }
    daysLeft++; ahead += w;
    if (date === today) now = w; else { later += w; next ||= w; }
  }
  const over = today > addDays(goal.start, goal.days - 1);
  const resting = !over && Boolean(goal.rest?.includes(parseLocal(today).getDay()));
  const open = Math.max(0, goal.total - before);
  const left = Math.max(0, open - done);
  const target = resting ? 0 : (ahead ? Math.ceil((open * now) / ahead) : open);
  const ifStop = later ? Math.ceil((left * next) / later) : null;
  // finish date at the average of up to 7 earlier days
  let recent = 0, span = 0;
  for (let k = 1; k <= 7 && addDays(today, -k) >= goal.start; k++, span++) recent += progress[addDays(today, -k)]?.[taskId] ?? 0;
  const finish = recent && left ? addDays(today, Math.ceil((left * span) / recent)) : null;
  const expected = (goal.total * past) / Math.max(1, all);
  const status = before > Math.ceil(expected) ? "Ahead" : before < Math.floor(expected) ? "Behind" : "On track";
  return { daysLeft, left, target, ifStop, resting, over, status, finish, covered: goal.total - left };
}
