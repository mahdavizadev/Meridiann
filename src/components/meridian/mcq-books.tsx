import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { matchBooks, type McqBook } from "@/lib/meridian/mcq";
import { readMcqBooks } from "@/lib/meridian/native-mcq";
import { toJalali } from "@/lib/meridian/planner";
import { usePlanner } from "./planner-store";
import { Section } from "./ui";

export function McqBooks() {
  const { s, save } = usePlanner();
  const all = s.plan.books;
  const map = s.mcq?.map ?? {};
  const [books, setBooks] = useState<McqBook[]>([]);
  const [message, setMessage] = useState("");
  const read = async () => {
    setBooks([]);
    if (!Capacitor.isNativePlatform()) return setMessage("This works only in the Android app.");
    setMessage("Reading…");
    try {
      const found = await readMcqBooks();
      setBooks(found);
      setMessage(found.length ? `${found.length} books, ${found.reduce((n, b) => n + b.total, 0)} questions` : "MCQ Books has no books yet.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  };
  const pick = (name: string, ids: string[]) => save({ ...s, mcq: { ...s.mcq, map: { ...map, [name]: ids } } });
  const covered = new Set(books.flatMap((b) => matchBooks(b.name, all, map)));
  const missing = all.filter((b) => !covered.has(b.id));
  return (
    <Section title="MCQ Books" collapsible>
      <button className="press min-h-11 rounded-card border border-line px-3 text-sm" onClick={read}>Read question counts</button>
      {message ? <p className="text-sm text-muted" role="status">{message}</p> : null}
      {Object.entries(s.mcq?.pool ?? {}).map(([round, kept]) => (
        <p key={round} className="text-sm">Round {Number(round) + 1}: {Object.values(kept.books).reduce((a, b) => a + b, 0)} starred or unstudied questions, counted {toJalali(kept.date)}</p>
      ))}
      {books.length && missing.length ? <p className="text-xs text-muted">No MCQ book yet for: <bdi>{missing.map((b) => b.name).join("، ")}</bdi></p> : null}
      <ul className="divide-y divide-line">
        {books.map((b) => {
          const ids = matchBooks(b.name, all, map);
          const names = all.filter((x) => ids.includes(x.id)).map((x) => x.name);
          return (
            <li key={b.name} className="py-2 text-sm">
              <bdi>{b.name}</bdi>
              <div className="text-xs text-muted">{b.total} questions · {b.starred} starred · {b.unstudied} unstudied · {b.seen_since} seen today</div>
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center text-xs">{names.length ? <bdi>Matches: {names.join("، ")}</bdi> : "Not matched: tap to choose"}</summary>
                <div className="grid grid-cols-2 gap-x-3">
                  {all.map((x) => (
                    <label key={x.id} className="flex min-h-11 items-center gap-2 text-xs">
                      <input type="checkbox" checked={ids.includes(x.id)} onChange={(e) => pick(b.name, e.target.checked ? [...ids, x.id] : ids.filter((id) => id !== x.id))} />
                      <bdi>{x.name}</bdi>
                    </label>
                  ))}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
