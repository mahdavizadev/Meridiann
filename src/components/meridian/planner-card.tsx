import { useState } from "react";
import { type Book, type Plan, type Pos, fromJalali, label, pages, studyDay, toJalali, today, dayValues } from "@/lib/meridian/planner";

type State = { plan: Plan; round: number; pos: Pos; base: Pos & { date: string } };
const KEY = "meridian-planner";
const box = "w-full rounded-control border border-line bg-elev p-2 text-sm";
const btn = "min-h-11 rounded-control border border-line bg-elev px-3 text-sm";

function load(): State {
  try {
    const s = localStorage.getItem(KEY);
    if (s) return JSON.parse(s) as State;
  } catch { /* first run */ }
  const now = studyDay(new Date());
  return { plan: { books: [], start: now, exam: "", rounds: [60, 40, 30], days: "", hard: 1.5 }, round: 0, pos: { m: 0, e: 0 }, base: { m: 0, e: 0, date: now } };
}

function Field({ name, value, save }: { name: string; value: string; save: (v: string) => void }) {
  return (
    <label className="block text-xs text-muted">{name}
      <input key={value} className={box} defaultValue={value} onBlur={(e) => e.target.value !== value && save(e.target.value)} />
    </label>
  );
}

export function PlannerCard() {
  const [s, setS] = useState(load);
  const [stop, setStop] = useState({ m: "", e: "" });
  const save = (next: State) => { setS(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  const date = studyDay(new Date());
  const base = s.base.date === date ? s.base : { ...s.pos, date };
  const { plan } = s;
  const t = today(plan, s.round, base, date);
  const setPlan = (p: Partial<Plan>) => save({ ...s, plan: { ...plan, ...p } });
  const setBook = (i: number, b: Partial<Book>) => setPlan({ books: plan.books.map((x, j) => (j === i ? { ...x, ...b } : x)) });
  const place = (pos: Pos) => save({ ...s, pos, base });
  const restart = (pos: Pos, round = s.round) => save({ ...s, round, pos, base: { ...pos, date } });
  const after = (list: typeof t.main, page: string, from: number) => {
    const i = list.findIndex((p, k) => k >= from && p.page === Number(page));
    return i < 0 ? from : i + 1;
  };
  const values = dayValues(plan.days);
  let room = 0;
  for (let d = plan.start; plan.exam && d < plan.exam; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) room += values[d] ?? 1;
  const need = plan.rounds.reduce((a, b) => a + b, 0);
  const done = t.main.length > 0 && s.pos.m >= t.main.length && s.pos.e >= t.early.length;

  return (
    <section className="flex flex-col gap-2 rounded-control border border-line p-3">
      <p className="text-sm text-muted">
        {toJalali(date)} · Round {s.round + 1} of {plan.rounds.length}
        {plan.exam ? ` · ${Math.round((Date.parse(plan.exam) - Date.parse(date)) / 864e5)} days to exam` : ""}
      </p>
      {!t.main.length ? <p>Add your books below.</p> : done ? (
        s.round + 1 < plan.rounds.length ? <button className={btn} onClick={() => restart({ m: 0, e: 0 }, s.round + 1)}>Start next round</button> : <p>All rounds done.</p>
      ) : t.daysLeft <= 0 ? <p>This round’s days ran out. How many more? Raise its number in Book plan.</p> : (
        <>
          <p className="text-2xl">{label(t.main, base.m, t.m) || "Rest day"}</p>
          {t.e > base.e ? <p className="text-lg">Early: {label(t.early, base.e, t.e)}</p> : null}
          <p className="text-sm text-muted">{t.m - base.m + t.e - base.e} pages · about {Math.floor(t.minutes / 60)} h {t.minutes % 60} min</p>
          <div className="flex gap-2">
            <button className={btn} onClick={() => place({ m: t.m, e: t.e })}>Done</button>
            <button className={btn} onClick={() => place({ m: base.m, e: base.e })}>Undo today</button>
          </div>
          <div className="flex items-end gap-2">
            <Field name="Last main page read" value={stop.m} save={(m) => setStop({ ...stop, m })} />
            {t.early.length ? <Field name="Last early page" value={stop.e} save={(e) => setStop({ ...stop, e })} /> : null}
            <button className={btn} onClick={() => place({ m: after(t.main, stop.m, base.m), e: after(t.early, stop.e, base.e) })}>Stop today</button>
          </div>
          {s.pos.m !== base.m || s.pos.e !== base.e ? <p className="text-sm">Saved. Next pace: about {Math.ceil((t.main.length - s.pos.m + t.early.length - s.pos.e) / Math.max(1, t.daysLeft - (values[date] ?? 1)))} pages a day.</p> : null}
        </>
      )}
      {plan.exam && need > room ? <p className="text-sm">Rounds need {need} study days; only {room} fit before the exam.</p> : null}
      <details>
        <summary className="min-h-11 text-sm">Book plan</summary>
        <div className="flex flex-col gap-2">
          {plan.books.map((b, i) => (
            <div key={i} className="flex flex-col gap-1 border-b border-line pb-2">
              <Field name="Book" value={b.name} save={(name) => setBook(i, { name })} />
              <div className="flex gap-2">
                <Field name="First page" value={String(b.first)} save={(v) => setBook(i, { first: Number(v) || 1 })} />
                <Field name="Last page" value={String(b.last)} save={(v) => setBook(i, { last: Number(v) || 1 })} />
                <Field name="Skip (10-20, 35)" value={b.skip} save={(skip) => setBook(i, { skip })} />
              </div>
              <div className="flex gap-3 text-sm">
                <label><input type="checkbox" checked={b.hard} onChange={(e) => setBook(i, { hard: e.target.checked })} /> Hard</label>
                <label><input type="checkbox" checked={b.early} onChange={(e) => setBook(i, { early: e.target.checked })} /> Early reading</label>
                {i > 0 ? <button onClick={() => setPlan({ books: plan.books.map((x, j) => (j === i - 1 ? b : j === i ? plan.books[i - 1]! : x)) })}>Move up</button> : null}
                <button onClick={() => window.confirm(`Remove ${b.name}?`) && setPlan({ books: plan.books.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            </div>
          ))}
          <button className={btn} onClick={() => setPlan({ books: [...plan.books, { name: "New book", first: 1, last: 100, skip: "", hard: false, early: false }] })}>Add book</button>
          <Field name="Start date (1405/10/11)" value={toJalali(plan.start)} save={(v) => fromJalali(v) && setPlan({ start: fromJalali(v) })} />
          <Field name="Exam date" value={plan.exam ? toJalali(plan.exam) : ""} save={(v) => setPlan({ exam: fromJalali(v) })} />
          <Field name="Study days per round" value={plan.rounds.join(", ")} save={(v) => { const r = v.split(",").map(Number).filter((n) => n > 0); if (r.length) setPlan({ rounds: r }); }} />
          <Field name="Hard page counts as" value={String(plan.hard)} save={(v) => setPlan({ hard: Number(v) || 1.5 })} />
          <label className="text-xs text-muted">Rest and mock days, one per line: date then 0, 0.5 or 1
            <textarea className={box} defaultValue={plan.days} onBlur={(e) => setPlan({ days: e.target.value })} />
          </label>
          {t.main.length ? (
            <div className="flex gap-2">
              <Field name="Current round" value={String(s.round + 1)} save={(v) => restart(s.pos, Math.max(0, Math.min(plan.rounds.length, Number(v)) - 1))} />
              <Field name="Main: next page no." value={String(t.main[s.pos.m]?.page ?? "")} save={(v) => restart({ ...s.pos, m: Math.max(0, pages(plan).findIndex((p) => p.page === Number(v))) })} />
              {t.early.length ? <Field name="Early: next page no." value={String(t.early[s.pos.e]?.page ?? "")} save={(v) => restart({ ...s.pos, e: Math.max(0, t.early.findIndex((p) => p.page === Number(v))) })} /> : null}
            </div>
          ) : null}
        </div>
      </details>
    </section>
  );
}
