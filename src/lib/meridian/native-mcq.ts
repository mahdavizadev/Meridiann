import { Capacitor, registerPlugin } from "@capacitor/core";
import { usePlanner } from "@/components/meridian/planner-store";
import { dayStartMillis, keepCounts, keepPool, needsPool, needsStart, type McqBook } from "./mcq";
import { studyDay } from "./planner";

const Mcq = registerPlugin<{ books(options: { since: string }): Promise<{ books: McqBook[] }> }>("McqBooks");

const query = async (day: string, start?: string) =>
  (await Mcq.books({ since: String(dayStartMillis(day, start)) })).books;

/** Reads MCQ Books, and saves the counts and the current round's question count if it is due. */
export async function readMcqBooks(): Promise<McqBook[]> {
  const { plan, round, mcq } = usePlanner.getState().s;
  const day = studyDay(new Date(), plan.dayStart);
  const books = await query(day, plan.dayStart);
  // Later rounds also need what was seen since the round began.
  const began = round ? mcq?.pool?.[round]?.date ?? day : day;
  const inRound = began === day ? books : await query(began, plan.dayStart);
  // Read the planner again: it may have changed while waiting.
  const { s, save } = usePlanner.getState();
  if (s.round !== round) return books;
  const next = keepCounts(keepPool(s, books, day), books, Object.fromEntries(inRound.map((b) => [b.name, b.seen_since])), day);
  if (next !== s) save(next);
  return books;
}

let busy = false;
/**
 * `fresh` (start and return to the app) always reads, to pick up new answers. On planner changes it reads only
 * when a count is due or outdated.
 */
export async function syncMcq(fresh = false): Promise<void> {
  const { s } = usePlanner.getState();
  const stale = Object.keys(s.mcq?.pool ?? {}).some((round) => Number(round) > s.round);
  if (busy || !Capacitor.isNativePlatform() || !(fresh || stale || needsPool(s) || needsStart(s))) return;
  busy = true;
  try {
    await readMcqBooks();
  } catch {
    /* MCQ Books missing or old: tried again next time; Settings shows the reason */
  } finally {
    busy = false;
  }
}
