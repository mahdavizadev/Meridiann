import { type Book, type State, isFinal, latin } from "./planner.ts";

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
