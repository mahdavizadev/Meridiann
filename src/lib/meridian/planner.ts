export type Book = { id: string; name: string; first: number; last: number; skip: string; hard: boolean; early: boolean };
export type Plan = { books: Book[]; start: string; exam?: string; rounds: number[]; days: string; hard: number;
  /** Rest and mock days by ISO date; `v` is the study day it counts for. Unmarked days count 1. */
  marks?: Record<string, Mark>;
  /** "HH:MM" when a new study day starts. */
  dayStart?: string;
  /** Study hours available per day; 0 or missing means not set. */
  hours?: number;
  /** Early reading on or off per round; missing means on in round 1 only. */
  earlyOn?: boolean[];
  /** Own guesses of minutes per unit; see time.ts. */
  speeds?: Record<string, number>;
};
export type Mark = { v: 0 | 0.5 | 1; mock: boolean };
export const earlyIn = (plan: Plan, round: number) => plan.earlyOn?.[round] ?? round === 0;
/** Last page read in each book, by book id. Survives reordering and editing books. */
export type Done = Record<string, number>;
export type Pos = { m: Done; e: Done };
export type Page = { id: string; book: string; page: number; w: number; early: boolean };
export type State = { plan: Plan; round: number; pos: Pos; base: Pos & { date: string };
  /** Actual times entered, by "task|book|round". */
  times?: Record<string, { date: string; minutes: number; amount: number }[]> };

/** Persian and Arabic digits, decimal mark and comma to their Latin forms. */
export const latin = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15)).replace(/٫/g, ".").replace(/،/g, ",");
export const num = (s: string) => Number(latin(s).trim());

const add = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const fa = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" });
export function toJalali(iso: string) {
  const p = Object.fromEntries(fa.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}/${p.month}/${p.day}`;
}
export function fromJalali(s: string) {
  const [y, m, d] = latin(s).trim().split("/").map(Number);
  const want = `${y}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
  for (let i = 0; i < 2200; i++) {
    const iso = add("2025-03-21", i);
    if (toJalali(iso) === want) return iso;
  }
  return "";
}
/** A study day starts at `start` ("HH:MM", default 3 a.m.). */
export function studyDay(now: Date, start = "03:00") {
  const [h = 3, m = 0] = start.split(":").map(Number);
  const t = new Date(now.getTime() - (h * 60 + m) * 6e4);
  return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())).toISOString().slice(0, 10);
}
export function pages(plan: Plan, earlyOnly = false): Page[] {
  return plan.books.filter((b) => !earlyOnly || b.early).flatMap((b) => {
    const skip = latin(b.skip).split(",").map((r) => r.split(/[-–]/).map(Number)).filter((r) => r[0]);
    const out: Page[] = [];
    for (let p = b.first; p <= b.last; p++)
      if (!skip.some(([a, z = a]) => p >= a! && p <= z!)) out.push({ id: b.id, book: b.name, page: p, w: b.hard ? plan.hard : 1, early: b.early });
    return out;
  });
}
/** "1405/11/02 0" or "1405/11/03 0.5" per line; other days count 1. */
export function dayValues(text: string) {
  const map: Record<string, number> = {};
  for (const line of text.split("\n")) {
    const [date, v] = line.trim().split(/\s+/);
    const iso = date ? fromJalali(date) : "";
    const n = num(v ?? "0");
    if (iso && Number.isFinite(n)) map[iso] = n;
  }
  return map;
}
export const markValues = (plan: Plan): Record<string, number> =>
  Object.fromEntries(Object.entries(plan.marks ?? dayMarks(plan.days)).map(([d, m]) => [d, m.v]));
/** The old text box ("date value" per line) as marks. It could not tell mocks from rest days. */
function dayMarks(text: string): Record<string, Mark> {
  return Object.fromEntries(Object.entries(dayValues(text)).map(([d, v]) => [d, { v: v <= 0 ? 0 : v < 1 ? 0.5 : 1, mock: false }]));
}
const weight = (list: Page[]) => list.reduce((s, p) => s + p.w, 0);
function take(list: Page[], from: number, quota: number) {
  let to = from, sum = 0;
  while (to < list.length && sum + list[to]!.w / 2 <= quota) sum += list[to++]!.w;
  return to;
}
export const unread = (list: Page[], done: Done) => list.filter((p) => p.page > (done[p.id] ?? 0));
export function readThrough(done: Done, read: Page[]): Done {
  const next = { ...done };
  for (const p of read) next[p.id] = p.page;
  return next;
}
export function today(plan: Plan, round: number, base: Pos, date: string) {
  const all = pages(plan);
  const mainLeft = unread(all, base.m);
  const earlyLeft = earlyIn(plan, round) ? unread(pages(plan, true), base.e) : [];
  const values = markValues(plan);
  const total = plan.rounds.slice(0, round + 1).reduce((a, b) => a + b, 0);
  let used = 0;
  for (let d = plan.start; d < date; d = add(d, 1)) used += values[d] ?? 1;
  const daysLeft = total - used;
  const v = date < plan.start ? 0 : (values[date] ?? 1);
  const firstEarly = all.findIndex((p) => p.early);
  const before = firstEarly < 0 ? 0 : weight(unread(all.slice(0, firstEarly), base.m));
  const eRem = weight(earlyLeft);
  // Early pages still unread after the main route arrives are spread over the rest of the round.
  const side = before || weight(mainLeft);
  const rem = weight(mainLeft) + eRem;
  const quota = daysLeft > 0 ? (rem * Math.min(v, daysLeft)) / daysLeft : 0;
  const eQuota = eRem ? (quota * eRem) / (eRem + side) : 0;
  const main = mainLeft.slice(0, take(mainLeft, 0, quota - eQuota));
  return {
    main,
    early: earlyLeft.slice(0, take(earlyLeft, 0, eQuota)),
    mainLeft, earlyLeft, daysLeft,
    minutes: Math.round(weight(main) * (round ? 2.5 : 4) + eQuota * 4),
  };
}
/** Pages finished when reading stopped at this page of this book; null if that page isn't ahead. */
export function upTo(plan: Plan, list: Page[], id: string, page: number) {
  const book = plan.books.find((b) => b.id === id);
  if (!book || !Number.isInteger(page) || page > book.last) return null;
  let end = -1;
  list.forEach((p, k) => { if (p.id === id && p.page <= page) end = k; });
  return end < 0 ? null : list.slice(0, end + 1);
}
/** Progress for "the next page to read is this one"; null if the book has no such page. */
export function startAt(plan: Plan, list: Page[], id: string, page: number): Done | null {
  const book = plan.books.find((b) => b.id === id);
  if (!book || !Number.isInteger(page) || page < book.first || page > book.last) return null;
  const i = list.findIndex((p) => p.id === id && p.page >= page);
  return i < 0 ? null : readThrough({}, list.slice(0, i));
}
/** Saved data from 1.1.x counted positions in pages; turn that into book + page. */
export function upgrade(saved: any): State {
  const plan: Plan = { ...saved.plan, marks: saved.plan.marks ?? dayMarks(saved.plan.days ?? ""), books: saved.plan.books.map((b: Book, i: number) => ({ ...b, id: b.id ?? `b${i + 1}` })) };
  const convert = (value: Done | number, early: boolean) =>
    typeof value === "number" ? readThrough({}, pages(plan, early).slice(0, value)) : value;
  return {
    ...saved,
    plan,
    pos: { m: convert(saved.pos.m, false), e: convert(saved.pos.e, true) },
    base: { date: saved.base.date, m: convert(saved.base.m, false), e: convert(saved.base.e, true) },
  };
}
export function label(list: Page[], from: number, to: number) {
  const parts: { book: string; a: number; z: number }[] = [];
  for (const p of list.slice(from, to)) {
    const last = parts[parts.length - 1];
    if (last?.book === p.book) last.z = p.page;
    else parts.push({ book: p.book, a: p.page, z: p.page });
  }
  return parts.map((x) => `${x.book} ${x.a}–${x.z}`).join(" · ");
}

/** Task-list ids of the two reading tasks, with the planner track each one follows. */
export const READING = { "main-book": "m", "early-reading": "e" } as const;
export const isReading = (id: string): id is keyof typeof READING => id in READING;
export const dayBase = (s: State, date: string) => (s.base.date === date ? s.base : { ...s.pos, date });
/** Today's range for one reading task and how many of its pages are read. */
export function reading(s: State, id: keyof typeof READING, date: string) {
  const t = today(s.plan, s.round, dayBase(s, date), date);
  const list = READING[id] === "m" ? t.main : t.early;
  return { list, read: list.length - unread(list, s.pos[READING[id]]).length };
}
/** Marks today's whole range of one reading task as read, or takes today's reading back. */
export function setReading(s: State, id: keyof typeof READING, date: string, done: boolean): State {
  const track = READING[id], base = dayBase(s, date);
  return { ...s, base, pos: { ...s.pos, [track]: done ? readThrough(base[track], reading(s, id, date).list) : base[track] } };
}
