export type Book = { id: string; name: string; first: number; last: number; skip: string; hard: boolean; early: boolean };
export type Plan = { books: Book[]; start: string; exam?: string; rounds: number[]; days: string; hard: number;
  /** Rest and mock days by ISO date; `v` is the study day it counts for. Unmarked days count 1. */
  marks?: Record<string, Mark>;
  /** "HH:MM" when a new study day starts. */
  dayStart?: string;
  /** Study hours available per day; 0 means not set, missing is filled with 10 on load. */
  hours?: number;
  /** Early reading on or off per round; missing means on in round 1 only. */
  earlyOn?: boolean[];
  /** Own guesses of minutes per unit; see time.ts. */
  speeds?: Record<string, number>;
  /** Days of the final review, which always comes after the last round; missing means none. */
  final?: number;
  /** 2 once the plan of 12 Dey 1405 has been applied. */
  v?: number;
};
export type Mark = { v: 0 | 0.5 | 1; mock: boolean; name?: string };
export const earlyIn = (plan: Plan, round: number) => plan.earlyOn?.[round] ?? round === 0;
export const isFinal = (plan: Plan, round: number) => Boolean(plan.final) && round === plan.rounds.length;
/** The rounds plus the final review. */
export const roundCount = (plan: Plan) => plan.rounds.length + (plan.final ? 1 : 0);
/** Last page read in each book, by book id. Survives reordering and editing books. */
export type Done = Record<string, number>;
export type Pos = { m: Done; e: Done };
export type Page = { id: string; book: string; page: number; w: number; early: boolean };
/** What one study day changed: the position before it and after it. */
export type Entry = { date: string; from: Pos; to: Pos };
export type State = { plan: Plan; round: number; pos: Pos; base: Pos & { date: string };
  /** Recent days with reading, oldest first; used to undo and to log missed days. */
  log?: Entry[];
  /** Where the current schedule began; "ahead" and "behind" are measured from here. Missing means the start date with nothing read. */
  anchor?: Pos & { date: string };
  /** MCQ Books: own book matching, and each later round's question count; see mcq.ts. */
  mcq?: {
    /** MCQ Books name to Meridian book ids, only where set by hand. */
    map?: Record<string, string[]>;
    /** The last counts read: `today` and `round` are questions seen since the day and the round began. */
    now?: { date: string; books: { name: string; total: number; unstudied: number; today: number; round: number }[] };
    /** Round 1: questions already answered and pages already read when a book was first counted. */
    start?: Record<string, { answered: number; read: number }>;
    /** By round index: starred + unstudied questions of each MCQ book when the round began. */
    pool?: Record<number, { date: string; books: Record<string, number> }>;
  };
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
/**
 * A round's fixed calendar dates: it starts on `start` and is over on `end` (not part of it). Reading stops at `readEnd`,
 * which in the final review is one day earlier: its last day is for the hard books and the Rapid Review Sheet.
 */
export function roundDates(plan: Plan, round: number) {
  const start = add(plan.start, plan.rounds.slice(0, round).reduce((a, b) => a + b, 0));
  const final = isFinal(plan, round);
  const end = add(start, final ? plan.final! : (plan.rounds[round] ?? 0));
  return { start, end, readEnd: final ? add(end, -1) : end };
}
/** Study days from `from` up to, not including, `to`. */
function studyDays(values: Record<string, number>, from: string, to: string) {
  let n = 0;
  for (let d = from; d < to; d = add(d, 1)) n += values[d] ?? 1;
  return n;
}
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
  const { end, readEnd } = roundDates(plan, round);
  const daysLeft = studyDays(values, date < plan.start ? plan.start : date, readEnd);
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
    /** The round's reading dates have passed. */
    over: date >= readEnd,
    /** The last day of the final review. */
    lastDay: isFinal(plan, round) && date >= readEnd && date < end,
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
    // Data from before 1.6.0 has no record of its start, so the schedule is measured from its last study day.
    ...(saved.log ? {} : { log: [], anchor: { date: saved.base.date, m: convert(saved.base.m, false), e: convert(saved.base.e, true) } }),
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
  const { list } = reading(s, id, date);
  const next = done ? furthest(s.pos[track], readThrough(base[track], list)) : replaceRead(s, date, track, []);
  return record(s, date, { ...s.pos, [track]: next });
}
/** Today's reading of one track set to `read`. Pages read ahead in books outside today's range are kept. */
export function replaceRead(s: State, date: string, track: "m" | "e", read: Page[]): Done {
  const base = dayBase(s, date);
  const t = today(s.plan, s.round, base, date);
  const out = { ...s.pos[track] };
  for (const { id } of [...(track === "m" ? t.main : t.early), ...read]) {
    const before = base[track][id];
    if (before === undefined) delete out[id]; else out[id] = before;
  }
  return readThrough(out, read);
}
/**
 * Pages read outside the plan: this book up to this page, leaving other books alone. An early-reading book that the
 * main route has not reached counts as early reading. Null if the page isn't ahead in that book.
 */
export function readAhead(s: State, date: string, id: string, page: number): State | null {
  const book = s.plan.books.find((b) => b.id === id);
  if (!book || !Number.isInteger(page) || page > book.last) return null;
  const onRoute = today(s.plan, s.round, dayBase(s, date), date).mainLeft[0]?.id === id;
  const track = book.early && earlyIn(s.plan, s.round) && !onRoute ? "e" : "m";
  const read = unread(pages(s.plan, track === "e"), s.pos[track]).filter((p) => p.id === id && p.page <= page);
  return read.length ? record(s, date, { ...s.pos, [track]: readThrough(s.pos[track], read) }) : null;
}

const KEPT = 60;
const both = (p: Pos): Pos => ({ m: p.m, e: p.e });
const sameDone = (a: Done, b: Done) => Object.keys({ ...a, ...b }).every((k) => (a[k] ?? 0) === (b[k] ?? 0));
const samePos = (a: Pos, b: Pos) => sameDone(a.m, b.m) && sameDone(a.e, b.e);
export const furthest = (a: Done, b: Done) => Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, Math.max(a[k] ?? 0, b[k] ?? 0)]));

/** Saves the position reached today and notes it in the day log. */
export function record(s: State, date: string, pos: Pos): State {
  const base = dayBase(s, date);
  const log = (s.log ?? []).filter((e) => e.date !== date);
  if (!samePos(base, pos)) log.push({ date, from: both(base), to: both(pos) });
  return { ...s, base, pos: both(pos), log: log.slice(-KEPT) };
}

/** Takes back everything read on `day` and after it, including the reading times entered then. */
export function undo(s: State, date: string, day: string): State {
  const log = s.log ?? [];
  const i = log.findIndex((e) => e.date === day);
  const from = i >= 0 ? log[i]!.from : day === date ? both(dayBase(s, date)) : null;
  if (!from) return s;
  const times = s.times && Object.fromEntries(Object.entries(s.times).map(([k, list]) =>
    [k, isReading(k.split("|")[0]!) && k.endsWith(`|${s.round}`) ? list.filter((e) => e.date < day) : list]));
  return { ...s, times, pos: from, base: { ...from, date }, log: i >= 0 ? log.slice(0, i) : log };
}

/** Earlier days that reading can still be added to: up to a week back, never before a later entry. Newest first. */
export function earlierDays(s: State, date: string): string[] {
  const last = (s.log ?? []).filter((e) => e.date < date).at(-1)?.date ?? "";
  const floor = [s.plan.start, s.anchor?.date ?? "", last].sort().at(-1)!;
  return [1, 2, 3, 4, 5, 6, 7].map((n) => add(date, -n)).filter((d) => d >= floor);
}

/** "On that day I read up to this page." Null if the day is closed or the page isn't ahead. */
export function logDay(s: State, date: string, day: string, track: "m" | "e", id: string, page: number): State | null {
  if (!earlierDays(s, date).includes(day)) return null;
  const base = dayBase(s, date);
  const old = (s.log ?? []).find((e) => e.date === day);
  const before = old?.to ?? both(base);
  const read = upTo(s.plan, unread(pages(s.plan, track === "e"), before[track]), id, page);
  if (!read) return null;
  const to = { ...before, [track]: readThrough(before[track], read) };
  const pos = { m: furthest(s.pos.m, to.m), e: furthest(s.pos.e, to.e) };
  const log = (s.log ?? []).filter((e) => e.date < day);
  log.push({ date: day, from: old?.from ?? both(base), to });
  if (!samePos(to, pos)) log.push({ date, from: to, to: pos });
  return { ...s, pos, base: { ...to, date }, log: log.slice(-KEPT) };
}

/** A position or round set by hand starts a fresh schedule and day log. */
export const setPosition = (s: State, date: string, pos: Pos, round: number): State =>
  ({ ...s, round, pos, base: { ...pos, date }, anchor: { ...pos, date }, log: [], mcq: s.mcq && { ...s.mcq, start: undefined } });

/** The round ran out of days: give it `days` study days counting today. Later rounds move back. */
export function extendRound(s: State, date: string, days: number): State {
  const values = markValues(s.plan);
  let end = date;
  for (let sum = 0; sum < days; end = add(end, 1)) sum += values[end] ?? 1;
  const length = Math.round((Date.parse(end) - Date.parse(roundDates(s.plan, s.round).start)) / 864e5);
  const rounds = s.plan.rounds.map((n, i) => (i === s.round ? length : n));
  return { ...s, plan: { ...s.plan, rounds }, anchor: { ...both(s.pos), date } };
}

/** Study days ahead (+) or behind (−). Today's unread range doesn't count against you. */
export function paceDays(s: State, date: string): number | null {
  const { plan, round } = s;
  const values = markValues(plan);
  const used = (to: string) => studyDays(values, plan.start, to);
  const left = (p: Pos) => weight(unread(pages(plan), p.m)) + (earlyIn(plan, round) ? weight(unread(pages(plan, true), p.e)) : 0);
  const { start: first, readEnd } = roundDates(plan, round);
  const anchor = s.anchor ?? { date: "", m: {}, e: {} };
  const from = used(anchor.date || first);
  const span = used(readEnd) - from;
  const start = left(anchor);
  if (span <= 0 || !start) return null;
  const perDay = start / span;
  const base = left(dayBase(s, date));
  const extra = Math.max(0, (base - left(s.pos)) / perDay - (values[date] ?? 1));
  return (start - base) / perDay - Math.max(0, used(date) - from) + extra;
}
