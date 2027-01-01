import { useEffect, useState } from "react";
import { type Book, type Mark, type Plan, type Pos, earlyIn, label, markValues, latin, num, pages, readThrough, startAt, studyDay, toJalali, today, unread, upTo } from "@/lib/meridian/planner";
import { duration, pageMinutes } from "@/lib/meridian/time";
import { usePlanner } from "./planner-store";
import { useMeridian } from "@/lib/meridian/store";
import { JalaliDateField, Section } from "./ui";

const box = "w-full rounded-control border border-line bg-elev p-2 text-sm";
const btn = "min-h-11 rounded-control border border-line bg-elev px-3 text-sm";

function Field({ name, value, save }: { name: string; value: string; save: (v: string) => void }) {
  return (
    <label className="block text-xs text-muted">{name}
      <input key={value} className={box} defaultValue={value} onBlur={(e) => e.target.value !== value && save(e.target.value)} />
    </label>
  );
}

function Position({ title, plan, list, done, save }: { title: string; plan: Plan; list: ReturnType<typeof pages>; done: Pos["m"]; save: (d: Pos["m"]) => void }) {
  const next = unread(list, done)[0];
  const [id, setId] = useState<string | null>(null);
  const [page, setPage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const books = plan.books.filter((b) => list.some((p) => p.id === b.id));
  const bookId = id ?? next?.id ?? books[0]?.id ?? "";
  const value = page ?? (next && next.id === bookId ? String(next.page) : "");
  const apply = () => {
    const result = startAt(plan, list, bookId, num(value));
    if (!result) return setError("That book has no such page. Check the book and page number.");
    setError(""); setId(null); setPage(null); save(result);
  };
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm">{title}</legend>
      <div className="flex items-end gap-2">
        <label className="block flex-1 text-xs text-muted">Book
          <select className={box} value={bookId} onChange={(e) => { setId(e.target.value); setPage(""); }}>
            {books.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="block w-24 text-xs text-muted">Next page
          <input className={box} inputMode="numeric" value={value} onChange={(e) => setPage(e.target.value)} />
        </label>
        <button className={btn} onClick={apply}>Set</button>
      </div>
      {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
    </fieldset>
  );
}

export function PlannerCard() {
  const { s, save } = usePlanner();
  const [stop, setStop] = useState({ m: "", e: "", mBook: "", eBook: "" });
  const [error, setError] = useState("");
  const examDate = useMeridian((state) => state.examDate);
  const patch = useMeridian((state) => state.patch);
  // 1.1.x kept a second exam date here: move it into the app's one exam date.
  useEffect(() => {
    if (s.plan.exam === undefined) return;
    const { exam, ...rest } = s.plan;
    if (exam) patch({ examDate: exam });
    save({ ...s, plan: rest });
  }, [s.plan.exam]);
  const date = studyDay(new Date(), s.plan.dayStart);
  const base = s.base.date === date ? s.base : { ...s.pos, date };
  const { plan } = s;
  const all = pages(plan);
  const earlyAll = pages(plan, true);
  const t = today(plan, s.round, base, date);
  const minutes = Math.round(pageMinutes(s, "main-book", t.main) + pageMinutes(s, "early-reading", t.early));
  const place = (pos: Pos) => { setError(""); save({ ...s, pos, base }); };
  const restart = (pos: Pos, round: number) => save({ ...s, round, pos, base: { ...pos, date } });
  const booksIn = (list: typeof t.main) => plan.books.filter((b) => list.some((p) => p.id === b.id));
  const stopToday = () => {
    if (!stop.m.trim() && !stop.e.trim()) return setError("Type the last page you read.");
    const pos = { ...s.pos };
    for (const track of ["m", "e"] as const) {
      const text = stop[track].trim();
      if (!text) continue;
      const list = track === "m" ? t.mainLeft : t.earlyLeft;
      const id = stop[track === "m" ? "mBook" : "eBook"] || list[0]?.id || "";
      const read = upTo(plan, list, id, num(text));
      if (!read) return setError(`Page ${text} isn’t ahead in ${plan.books.find((b) => b.id === id)?.name ?? "that book"}. Nothing was changed.`);
      pos[track] = readThrough(base[track], read);
    }
    setStop({ m: "", e: "", mBook: "", eBook: "" });
    place(pos);
  };
  const stopInput = (track: "m" | "e", name: string, list: typeof t.main) => {
    const key = track === "m" ? "mBook" : "eBook";
    const books = booksIn(list);
    return (
      <div className="flex gap-2">
        {books.length > 1 ? (
          <label className="block flex-1 text-xs text-muted">In book
            <select className={box} value={stop[key] || list[0]?.id} onChange={(e) => setStop({ ...stop, [key]: e.target.value })}>
              {books.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        ) : null}
        <label className="block flex-1 text-xs text-muted">{name}
          <input className={box} inputMode="numeric" value={stop[track]} onChange={(e) => setStop({ ...stop, [track]: e.target.value })} />
        </label>
      </div>
    );
  };
  const leftNow = unread(all, s.pos.m).length + (earlyIn(plan, s.round) ? unread(earlyAll, s.pos.e).length : 0);
  const changed = JSON.stringify([s.pos.m, s.pos.e]) !== JSON.stringify([base.m, base.e]);
  const values = markValues(plan);
  let room = 0;
  for (let d = plan.start; examDate && d < examDate; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) room += values[d] ?? 1;
  const need = plan.rounds.reduce((a, b) => a + b, 0);
  const done = all.length > 0 && leftNow === 0;

  return (
    <section className="flex flex-col gap-2 rounded-control border border-line p-3">
      <p className="text-sm text-muted">
        {toJalali(date)} · Round {s.round + 1} of {plan.rounds.length}
        {examDate ? ` · ${Math.round((Date.parse(examDate) - Date.parse(date)) / 864e5)} days to exam` : ""}
      </p>
      {!all.length ? <p>Add your books in Settings.</p> : done ? (
        s.round + 1 < plan.rounds.length ? <button className={btn} onClick={() => restart({ m: {}, e: {} }, s.round + 1)}>Start next round</button> : <p>All rounds done.</p>
      ) : t.daysLeft <= 0 ? <p>This round’s days ran out. How many more? Raise its number in Settings, under Book plan.</p> : (
        <>
          <p className="text-2xl">{label(t.main, 0, t.main.length) || (t.early.length ? "" : "Rest day")}</p>
          {t.early.length ? <p className="text-lg">Early: {label(t.early, 0, t.early.length)}</p> : null}
          <p className="text-sm text-muted">{t.main.length + t.early.length} pages · about {duration(minutes)}</p>
          {plan.hours && minutes > plan.hours * 60 ? <p className="text-sm text-warn">Reading alone is more than your {plan.hours} h for a day.</p> : null}
          {plan.marks?.[date]?.mock ? <p className="text-sm">Mock exam day.</p> : null}
          <div className="flex gap-2">
            <button className={btn} onClick={() => place({ m: readThrough(base.m, t.main), e: readThrough(base.e, t.early) })}>Done</button>
            <button className={btn} onClick={() => place({ m: base.m, e: base.e })}>Undo today</button>
          </div>
          {stopInput("m", "Last main page read", t.mainLeft)}
          {t.earlyLeft.length ? stopInput("e", "Last early page read", t.earlyLeft) : null}
          <button className={btn} onClick={stopToday}>Stop today</button>
          {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
          {changed ? <p className="text-sm">Saved. Next pace: about {Math.ceil(leftNow / Math.max(1, t.daysLeft - (values[date] ?? 1)))} pages a day.</p> : null}
        </>
      )}
      {examDate && need > room ? <p className="text-sm">Rounds need {need} study days; only {room} fit before the exam.</p> : null}
    </section>
  );
}

function DayMarks({ title, mock, plan, save }: { title: string; mock: boolean; plan: Plan; save: (p: Partial<Plan>) => void }) {
  const [date, setDate] = useState("");
  const [v, setV] = useState<Mark["v"]>(mock ? 0.5 : 0);
  const marks = plan.marks ?? {};
  const remove = (d: string) => { const next = { ...marks }; delete next[d]; save({ marks: next }); };
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm">{title}</legend>
      {Object.entries(marks).filter(([, m]) => m.mock === mock).sort().map(([d, m]) => (
        <div key={d} className="flex items-center justify-between gap-2 text-sm">
          <span>{toJalali(d)} · {m.v} study day</span>
          <button className={btn} onClick={() => remove(d)}>Remove</button>
        </div>
      ))}
      <JalaliDateField label="Date (1405/10/11)" value={date} onSave={setDate} />
      <div className="flex items-end gap-2">
        <label className="block flex-1 text-xs text-muted">Study that day
          <select className={box} value={v} onChange={(e) => setV(Number(e.target.value) as Mark["v"])}>
            <option value={1}>Full day (1)</option>
            <option value={0.5}>Half day (0.5)</option>
            <option value={0}>None (0)</option>
          </select>
        </label>
        <button className={btn} onClick={() => { if (!date) return; save({ marks: { ...marks, [date]: { v, mock } } }); setDate(""); }}>Add</button>
      </div>
    </fieldset>
  );
}

export function BookPlan() {
  const { s, save } = usePlanner();
  const { plan } = s;
  const all = pages(plan);
  const earlyAll = pages(plan, true);
  const setPlan = (p: Partial<Plan>) => save({ ...s, plan: { ...plan, ...p } });
  const setBook = (i: number, b: Partial<Book>) => setPlan({ books: plan.books.map((x, j) => (j === i ? { ...x, ...b } : x)) });
  const restart = (pos: Pos, round: number) => save({ ...s, round, pos, base: { ...pos, date: studyDay(new Date(), plan.dayStart) } });
  return (
    <Section title="Book plan" collapsible defaultOpen>
          {plan.books.map((b, i) => (
            <div key={b.id} className="flex flex-col gap-1 border-b border-line pb-2">
              <Field name="Book" value={b.name} save={(name) => setBook(i, { name })} />
              <div className="flex gap-2">
                <Field name="First page" value={String(b.first)} save={(v) => setBook(i, { first: num(v) || 1 })} />
                <Field name="Last page" value={String(b.last)} save={(v) => setBook(i, { last: num(v) || 1 })} />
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
          <button className={btn} onClick={() => setPlan({ books: [...plan.books, { id: `b${Date.now().toString(36)}`, name: "New book", first: 1, last: 100, skip: "", hard: false, early: false }] })}>Add book</button>
          <JalaliDateField label="Start date (1405/10/11)" value={plan.start} onSave={(start) => setPlan({ start })} />
          <Field name="Study days per round" value={plan.rounds.join(", ")} save={(v) => { const r = latin(v).split(",").map(Number).filter((n) => n > 0); if (r.length) setPlan({ rounds: r }); }} />
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="text-muted">Early reading in</span>
            {plan.rounds.map((_, i) => (
              <label key={i}><input type="checkbox" checked={earlyIn(plan, i)} onChange={(e) => setPlan({ earlyOn: plan.rounds.map((__, j) => (j === i ? e.target.checked : earlyIn(plan, j))) })} /> Round {i + 1}</label>
            ))}
          </div>
          <Field name="Hard page counts as" value={String(plan.hard)} save={(v) => setPlan({ hard: num(v) || 1.5 })} />
          <Field name="Study hours available per day" value={plan.hours ? String(plan.hours) : ""} save={(v) => setPlan({ hours: Math.min(24, Math.max(0, num(v) || 0)) })} />
          <label className="block text-xs text-muted">New study day starts at
            <input type="time" className={box} value={plan.dayStart ?? "03:00"} onChange={(e) => e.target.value && setPlan({ dayStart: e.target.value })} />
          </label>
          <DayMarks title="Mock exam days" mock plan={plan} save={setPlan} />
          <DayMarks title="Rest days" mock={false} plan={plan} save={setPlan} />
          {all.length ? (
            <>
              <Field name="Current round" value={String(s.round + 1)} save={(v) => num(v) >= 1 && restart(s.pos, Math.min(plan.rounds.length, Math.floor(num(v))) - 1)} />
              <p className="text-xs text-muted">Set counts every page before that one, in book order, as read.</p>
              <Position title="Where you are now" plan={plan} list={all} done={s.pos.m} save={(m) => restart({ ...s.pos, m }, s.round)} />
              {earlyIn(plan, s.round) && earlyAll.length ? <Position title="Early reading: where you are" plan={plan} list={earlyAll} done={s.pos.e} save={(e) => restart({ ...s.pos, e }, s.round)} /> : null}
            </>
          ) : null}
    </Section>
  );
}
