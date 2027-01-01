import { progress } from "@/lib/meridian/progress";
import { studyDay, toJalali } from "@/lib/meridian/planner";
import { usePlanner } from "./planner-store";

const Bar = ({ read, total }: { read: number; total: number }) => (
  <div className="h-2 overflow-hidden rounded-full bg-inset">
    <div className="h-full rounded-full bg-accent" style={{ width: `${total ? (read / total) * 100 : 0}%` }} />
  </div>
);

export function Progress({ open }: { open: (view: "diagrams" | "lines") => void }) {
  const s = usePlanner((state) => state.s);
  const date = studyDay(new Date(), s.plan.dayStart);
  const p = progress(s, date);
  const exam = s.plan.exam ?? "";

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-sm text-muted">Round {s.round + 1} of {s.plan.rounds.length}</p>
        <h1 className="text-7xl font-semibold tracking-tighter tabular-nums">{p.total ? Math.floor((p.read / p.total) * 100) : 0}%</h1>
        <p className="text-sm text-muted">{p.read} of {p.total} pages</p>
        {p.finish ? (
          <p className={exam && p.finish >= exam ? "text-sm text-warn" : "text-sm"}>
            At your pace, this round ends about {toJalali(p.finish)}
            {exam && p.finish >= exam ? ", not before the exam" : ""}.
          </p>
        ) : p.read < p.total ? <p className="text-sm text-muted">A finish date appears after a day of reading.</p> : null}
      </header>
      {p.books.length ? (
        <ul className="flex flex-col gap-3">
          {p.books.map((b) => (
            <li key={b.id} className="flex flex-col gap-1">
              <div className="flex justify-between gap-3 text-sm">
                <span>{b.name}</span>
                <span className="text-muted">
                  {b.read >= b.total ? "Done" : `${b.read}/${b.total}${b.finish ? ` · ${toJalali(b.finish)}` : ""}`}
                </span>
              </div>
              <Bar read={b.read} total={b.total} />
            </li>
          ))}
        </ul>
      ) : <p>Add your books in Settings.</p>}
      <ul className="text-sm text-muted">
        {s.plan.rounds.map((days, i) => (
          <li key={i}>Round {i + 1}: {days} study days · {i < s.round ? "past" : i === s.round ? "current" : "to come"}{p.later[i] ? ` · ends about ${toJalali(p.later[i]!)}` : ""}</li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2">
        {(["diagrams", "lines"] as const).map((view) => (
          <button key={view} type="button" className="press min-h-11 rounded-control border border-line text-sm" onClick={() => open(view)}>
            {view === "diagrams" ? "Diagrams" : "Message lines"}
          </button>
        ))}
      </div>
    </div>
  );
}
