export type Book = { id: string; name: string; first: number; last: number; skip: string; hard: boolean; early: boolean };
export type Plan = { books: Book[]; start: string; exam?: string; rounds: number[]; days: string; hard: number };
/** Last page read in each book, by book id. Survives reordering and editing books. */
export type Done = Record<string, number>;
export type Pos = { m: Done; e: Done };
export type Page = { id: string; book: string; page: number; w: number; early: boolean };
export type State = { plan: Plan; round: number; pos: Pos; base: Pos & { date: string } };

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
/** A study day starts at 3 a.m. */
export function studyDay(now: Date) {
  const t = new Date(now.getTime() - 3 * 36e5);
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
  const earlyLeft = round === 0 ? unread(pages(plan, true), base.e) : [];
  const values = dayValues(plan.days);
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
  const plan: Plan = { ...saved.plan, books: saved.plan.books.map((b: Book, i: number) => ({ ...b, id: b.id ?? `b${i + 1}` })) };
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
