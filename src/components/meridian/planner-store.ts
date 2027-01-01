import { create } from "zustand";
import { PLANNER_KEY } from "@/lib/meridian/backup";
import { MY_BOOKS } from "@/lib/meridian/my-books";
import { type State, studyDay, upgrade } from "@/lib/meridian/planner";

/** Fills in the built-in books only when there are none, so entered books are never replaced. */
const seeded = (s: State): State => (s.plan.books.length ? s : { ...s, plan: { ...s.plan, books: MY_BOOKS } });

function load(): State {
  try {
    const s = localStorage.getItem(PLANNER_KEY);
    if (s) return seeded(upgrade(JSON.parse(s)));
  } catch { /* first run */ }
  const now = studyDay(new Date());
  return { plan: { books: MY_BOOKS, start: now, rounds: [60, 40, 30], days: "", hard: 1.5 }, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: now }, log: [] };
}

export const usePlanner = create<{ s: State; save: (s: State) => void; reload: () => void }>()((set) => ({
  s: load(),
  save: (s) => { set({ s }); localStorage.setItem(PLANNER_KEY, JSON.stringify(s)); },
  reload: () => set({ s: load() }),
}));
