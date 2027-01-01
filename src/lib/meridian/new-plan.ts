import { type Mark, type State, fromJalali } from "./planner.ts";

/** Residency exam, 9 Ordibehesht 1406. */
export const EXAM_DATE = fromJalali("1406/02/09");

/** Books read early, beside the main route, in round 1. */
const EARLY = ["ارتوپدی", "روان", "پاتو"];

/** Main exams from the MCQ Books calendar. A main exam leaves half a study day. */
const EXAMS: [string, string, Mark["v"]][] = [
  ["1405/11/01", "میان‌دورهٔ ماژور (۲۰۰) · کامران احمدی", 0.5],
  ["1405/12/07", "ماژور (۲۰۰) · کامران احمدی", 0.5],
  ["1405/12/26", "ماینور (۲۰۰) · کامران احمدی", 0.5],
  ["1406/01/07", "ماژور (۱۱۳) · مدمشاور", 0.5],
  ["1406/01/13", "ماینور (۸۷) · مدمشاور", 0.5],
  ["1406/01/16", "جامع ۱ (۲۰۰) · کامران احمدی", 0.5],
  ["1406/01/22", "جامع ۲۰۰ سؤالی اول · مدمشاور", 0.5],
  ["1406/01/28", "جامع ۲۰۰ سؤالی دوم · مدمشاور", 0.5],
  // Optional: attending is decided then, so they take no study time.
  ["1406/02/03", "جامع ۲۰۰ سؤالی سوم · مدمشاور", 1],
  ["1406/02/04", "جامع ۲ (۲۰۰) · کامران احمدی", 1],
];

/**
 * The plan of 11 Dey 1405, applied once: three rounds and a 7-day final review from 12 Dey, reading from the
 * beginning. Books, own rest and mock days and time records are kept; a date the owner already marked stays theirs.
 */
export function startOver(s: State, date: string): State {
  if (s.plan.v === 2) return s;
  const exams = Object.fromEntries(EXAMS.map(([day, name, v]) => [fromJalali(day), { v, mock: true, name }]));
  return {
    plan: {
      ...s.plan,
      v: 2,
      start: fromJalali("1405/10/12"),
      rounds: [52, 31, 27],
      final: 7,
      exam: EXAM_DATE,
      earlyOn: undefined,
      marks: { ...exams, ...s.plan.marks },
      books: s.plan.books.map((b) => (EARLY.some((name) => b.name.includes(name)) ? { ...b, early: true } : b)),
    },
    round: 0,
    pos: { m: {}, e: {} },
    base: { m: {}, e: {}, date },
    log: [],
    times: s.times,
  };
}
