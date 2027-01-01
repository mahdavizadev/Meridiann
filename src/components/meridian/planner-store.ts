import { create } from "zustand";
import { PLANNER_KEY } from "@/lib/meridian/backup";
import { MY_BOOKS } from "@/lib/meridian/my-books";
import { startOver } from "@/lib/meridian/new-plan";
import { type State, studyDay, upgrade } from "@/lib/meridian/planner";

/** Fills in the built-in books only when there are none, so entered books are never replaced. */
const seeded = (s: State): State => (s.plan.books.length ? s : { ...s, plan: { ...s.plan, books: MY_BOOKS } });

function saved(): State | null {
  try {
    const s = localStorage.getItem(PLANNER_KEY);
    if (s) return upgrade(JSON.parse(s));
  } catch { /* first run */ }
  return null;
}

function load(): State {
  const now = studyDay(new Date());
  const old = saved() ?? { plan: { books: [], start: now, rounds: [], days: "", hard: 1.5 }, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: now } };
  const started = startOver(seeded(old), studyDay(new Date(), old.plan.dayStart));
  // The owner's daily hours, filled in only if never set.
  const s = started.plan.hours === undefined ? { ...started, plan: { ...started.plan, hours: 10 } } : started;
  // Stored at once, so the restart happens only one time and the widget sees the same plan.
  if (s.plan.v !== old.plan.v || s.plan.hours !== old.plan.hours) localStorage.setItem(PLANNER_KEY, JSON.stringify(s));
  return s;
}

export const usePlanner = create<{ s: State; save: (s: State) => void; reload: () => void }>()((set) => ({
  s: load(),
  save: (s) => { set({ s }); localStorage.setItem(PLANNER_KEY, JSON.stringify(s)); },
  reload: () => set({ s: load() }),
}));
