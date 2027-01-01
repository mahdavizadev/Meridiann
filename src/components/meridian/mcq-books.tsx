import { useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { dayStartMillis, type McqBook } from "@/lib/meridian/mcq";
import { studyDay } from "@/lib/meridian/planner";
import { usePlanner } from "./planner-store";
import { Section } from "./ui";

const Mcq = registerPlugin<{ books(options: { since: string }): Promise<{ books: McqBook[] }> }>("McqBooks");

export function McqBooks() {
  const start = usePlanner((x) => x.s.plan.dayStart);
  const [books, setBooks] = useState<McqBook[]>([]);
  const [message, setMessage] = useState("");
  const read = async () => {
    setBooks([]);
    if (!Capacitor.isNativePlatform()) return setMessage("This works only in the Android app.");
    setMessage("Reading…");
    try {
      const result = await Mcq.books({ since: String(dayStartMillis(studyDay(new Date(), start), start)) });
      setBooks(result.books);
      setMessage(result.books.length ? `${result.books.length} books, ${result.books.reduce((n, b) => n + b.total, 0)} questions` : "MCQ Books has no books yet.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  };
  return (
    <Section title="MCQ Books" collapsible>
      <button className="press min-h-11 rounded-card border border-line px-3 text-sm" onClick={read}>Read question counts</button>
      {message ? <p className="text-sm text-muted" role="status">{message}</p> : null}
      <ul className="divide-y divide-line">
        {books.map((b) => (
          <li key={b.name} className="py-2 text-sm">
            <bdi>{b.name}</bdi>
            <div className="text-xs text-muted">{b.total} questions · {b.starred} starred · {b.unstudied} unstudied · {b.seen_since} seen today</div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
