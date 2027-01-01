import { type Book, type State, dayBase, furthest, isFinal, latin, pages, readThrough, today, unread } from "./planner.ts";

/** Question counts of one MCQ Books book. */
export type McqBook = { name: string; total: number; starred: number; unstudied: number; pool: number; seen_since: number };

/** The moment the study day `day` (yyyy-mm-dd) began, in milliseconds. */
export function dayStartMillis(day: string, start = "03:00") {
  const [y = 1970, m = 1, d = 1] = day.split("-").map(Number);
  const [h = 3, min = 0] = start.split(":").map(Number);
  return new Date(y, m - 1, d, h, min).getTime();
}

/** Same spelling for Arabic and Persian letters and digits; spaces and punctuation dropped. */
const key = (name: string) =>
  latin(name).replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * The Meridian books one MCQ Books book covers: the owner's choice, or else the book of the same name,
 * or else all volumes of that name (the name followed by a number).
 */
export function matchBooks(name: string, books: Book[], map: Record<string, string[]> = {}): string[] {
  const own = map[name];
  if (own) return own.filter((id) => books.some((b) => b.id === id));
  const want = key(name);
  const same = books.filter((b) => key(b.name) === want);
  const found = same.length ? same : books.filter((b) => key(b.name).startsWith(want) && /^\d+$/.test(key(b.name).slice(want.length)));
  return found.map((b) => b.id);
}

/** True in rounds 2, 3 and any added round whose question count is not saved yet. */
export const needsPool = (s: State) => s.round > 0 && !isFinal(s.plan, s.round) && !s.mcq?.pool?.[s.round];

/**
 * Saves the current round's starred + unstudied counts, once. Counts of rounds after the current one are
 * dropped, so a round set by mistake is counted again when it really begins.
 */
export function keepPool(s: State, books: McqBook[], date: string): State {
  const old = s.mcq?.pool ?? {};
  const pool = Object.fromEntries(Object.entries(old).filter(([round]) => Number(round) <= s.round));
  const add = needsPool(s) && books.length > 0;
  if (add) pool[s.round] = { date, books: Object.fromEntries(books.map((b) => [b.name, b.pool])) };
  if (!add && Object.keys(pool).length === Object.keys(old).length) return s;
  return { ...s, mcq: { ...s.mcq, pool } };
}

/** Meridian pages of one MCQ Books book, and how many of them are read. */
function cover(s: State, name: string, read: State["pos"]["m"]) {
  const ids = matchBooks(name, s.plan.books, s.mcq?.map);
  const list = pages(s.plan).filter((p) => ids.includes(p.id));
  return { total: list.length, read: list.length - unread(list, read).length };
}

/** True while a matched book has no round 1 starting point yet. */
export const needsStart = (s: State) =>
  s.round === 0 && (s.mcq?.now?.books ?? []).some((b) => !s.mcq?.start?.[b.name] && cover(s, b.name, s.pos.m).total > 0);

/** Saves the counts just read. `round` maps names to questions seen since the round began. */
export function keepCounts(s: State, books: McqBook[], round: Record<string, number>, date: string): State {
  const now = { date, books: books.map((b) => ({ name: b.name, total: b.total, unstudied: b.unstudied, today: b.seen_since, round: round[b.name] ?? b.seen_since })) };
  const start = { ...s.mcq?.start };
  let added = false;
  if (s.round === 0)
    for (const b of books) {
      const c = cover(s, b.name, s.pos.m);
      if (start[b.name] || !c.total) continue;
      start[b.name] = { answered: b.total - b.unstudied, read: c.read };
      added = true;
    }
  if (!books.length || (!added && JSON.stringify(now) === JSON.stringify(s.mcq?.now))) return s;
  return { ...s, mcq: { ...s.mcq, now, start } };
}

/**
 * Today's MCQ amount from the pages read, including today's planned range. Unanswered days carry over and questions
 * answered early count. Round 1 spreads a book's unanswered questions over its unread pages; later rounds spread
 * the starred and unstudied ones over all its pages. Null when it can't be worked out (the typed amount is used).
 */
export function mcqToday(s: State, date: string): { target: number; done: number; detail: string } | null {
  const counts = s.mcq?.now;
  if (!counts || isFinal(s.plan, s.round)) return null;
  const base = dayBase(s, date);
  const planned = date < s.plan.start ? [] : today(s.plan, s.round, base, date).main;
  const read = furthest(s.pos.m, readThrough(base.m, planned));
  let known = 0, done = 0, left = 0;
  const parts: string[] = [];
  for (const b of counts.books) {
    const c = cover(s, b.name, read);
    const start = s.mcq?.start?.[b.name];
    const pool = s.mcq?.pool?.[s.round]?.books[b.name];
    if (!c.total || (s.round ? pool === undefined : !start)) continue;
    known++;
    let owed: number;
    if (s.round) owed = (pool! * c.read) / c.total - b.round;
    else {
      const open = b.total - start!.answered, unreadThen = c.total - start!.read;
      const due = unreadThen > 0 ? (open * Math.max(0, c.read - start!.read)) / unreadThen : open;
      owed = Math.min(open, due) - (b.total - b.unstudied - start!.answered);
    }
    const n = Math.max(0, Math.ceil(owed - 1e-9));
    if (n) parts.push(`${b.name} ${n}`);
    left += n;
    if (counts.date === date) done += b.today;
  }
  return known ? { target: done + left, done, detail: parts.join(" · ") } : null;
}
