export type Book = { name: string; first: number; last: number; skip: string; hard: boolean; early: boolean };
export type Plan = { books: Book[]; start: string; exam: string; rounds: number[]; days: string; hard: number };
export type Pos = { m: number; e: number };
export type Page = { book: string; page: number; w: number; early: boolean };

const add = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const fa = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" });
export function toJalali(iso: string) {
  const p = Object.fromEntries(fa.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}/${p.month}/${p.day}`;
}
export function fromJalali(s: string) {
  const [y, m, d] = s.trim().split("/").map(Number);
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
    const skip = b.skip.split(",").map((r) => r.split("-").map(Number)).filter((r) => r[0]);
    const out: Page[] = [];
    for (let p = b.first; p <= b.last; p++)
      if (!skip.some(([a, z = a]) => p >= a! && p <= z!)) out.push({ book: b.name, page: p, w: b.hard ? plan.hard : 1, early: b.early });
    return out;
  });
}
/** "1405/11/02 0" or "1405/11/03 0.5" per line; other days count 1. */
export function dayValues(text: string) {
  const map: Record<string, number> = {};
  for (const line of text.split("\n")) {
    const [date, v] = line.trim().split(/\s+/);
    const iso = date ? fromJalali(date) : "";
    if (iso) map[iso] = Number(v ?? 0);
  }
  return map;
}
const weight = (list: Page[]) => list.reduce((s, p) => s + p.w, 0);
function take(list: Page[], from: number, quota: number) {
  let to = from, sum = 0;
  while (to < list.length && sum + list[to]!.w / 2 <= quota) sum += list[to++]!.w;
  return to;
}
export function today(plan: Plan, round: number, base: Pos, date: string) {
  const main = pages(plan);
  const early = round === 0 ? pages(plan, true) : [];
  const values = dayValues(plan.days);
  const total = plan.rounds.slice(0, round + 1).reduce((a, b) => a + b, 0);
  let used = 0;
  for (let d = plan.start; d < date; d = add(d, 1)) used += values[d] ?? 1;
  const daysLeft = total - used;
  const v = date < plan.start ? 0 : (values[date] ?? 1);
  const firstEarly = main.findIndex((p) => p.early);
  const before = firstEarly < 0 ? 0 : weight(main.slice(base.m, firstEarly));
  const eRem = weight(early.slice(base.e));
  // Early pages still unread after the main route arrives are spread over the rest of the round.
  const side = before || weight(main.slice(base.m));
  const rem = weight(main.slice(base.m)) + eRem;
  const quota = daysLeft > 0 ? (rem * Math.min(v, daysLeft)) / daysLeft : 0;
  const eQuota = eRem ? (quota * eRem) / (eRem + side) : 0;
  return {
    main, early, daysLeft,
    m: take(main, base.m, quota - eQuota),
    e: take(early, base.e, eQuota),
    minutes: Math.round(weight(main.slice(base.m, take(main, base.m, quota - eQuota))) * (round ? 2.5 : 4) + eQuota * 4),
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
