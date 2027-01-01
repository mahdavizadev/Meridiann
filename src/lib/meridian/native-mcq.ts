import { Capacitor, registerPlugin } from "@capacitor/core";
import { usePlanner } from "@/components/meridian/planner-store";
import { dayStartMillis, keepPool, needsPool, type McqBook } from "./mcq";
import { studyDay } from "./planner";

const Mcq = registerPlugin<{ books(options: { since: string }): Promise<{ books: McqBook[] }> }>("McqBooks");

/** Reads MCQ Books and saves the current round's question count if it is due. */
export async function readMcqBooks(): Promise<McqBook[]> {
  const start = usePlanner.getState().s.plan.dayStart;
  const day = studyDay(new Date(), start);
  const { books } = await Mcq.books({ since: String(dayStartMillis(day, start)) });
  // Read the planner again: it may have changed while waiting.
  const { s, save } = usePlanner.getState();
  const next = keepPool(s, books, day);
  if (next !== s) save(next);
  return books;
}

let busy = false;
/** Called on start, on return to the app and on planner changes; reads only when a count is due or outdated. */
export async function syncMcqPool(): Promise<void> {
  const { s } = usePlanner.getState();
  const stale = Object.keys(s.mcq?.pool ?? {}).some((round) => Number(round) > s.round);
  if (busy || !Capacitor.isNativePlatform() || !(stale || needsPool(s))) return;
  busy = true;
  try {
    await readMcqBooks();
  } catch {
    /* MCQ Books missing or old: tried again next time; Settings shows the reason */
  } finally {
    busy = false;
  }
}
