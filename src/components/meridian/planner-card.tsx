import { useEffect, useState } from "react";
import { type Book, type Mark, type Plan, type Pos, earlyIn, isFinal, roundCount, roundDates, label, markValues, latin, num, pages, readThrough, startAt, studyDay, toJalali, today, unread, upTo, earlierDays, extendRound, furthest, readAhead, replaceRead, logDay, paceDays, record, setPosition, undo } from "@/lib/meridian/planner";
import { available, duration, pageMinutes } from "@/lib/meridian/time";
import { usePlanner } from "./planner-store";
import { useMeridian } from "@/lib/meridian/store";
import { JalaliDateField, Section } from "./ui";
import { McqBooks } from "./mcq-books";

const box = "w-full min-h-11 rounded-control border border-line bg-inset px-3 text-sm";
const btn = "press min-h-11 rounded-control border border-line bg-inset px-4 text-sm font-semibold";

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
    setError(""); setId(null); setPage(null);
    // Pages read ahead in books after this one stay read.
    const later = plan.books.slice(plan.books.findIndex((b) => b.id === bookId) + 1);
    save({ ...result, ...Object.fromEntries(later.filter((b) => done[b.id]).map((b) => [b.id, done[b.id]!])) });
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

function paceText(n: number) {
  const days = Math.round(Math.abs(n) * 2) / 2;
  return days === 0 ? "On schedule" : `${days} ${days <= 1 ? "day" : "days"} ${n > 0 ? "ahead" : "behind"}`;
}

/** Pages read outside today's range: further in this book, or in any other book. */
function Ahead({ date }: { date: string }) {
  const { s, save } = usePlanner();
  const [book, setBook] = useState("");
  const [page, setPage] = useState("");
  const [message, setMessage] = useState("");
  const { books } = s.plan;
  const bookId = books.some((b) => b.id === book) ? book : books[0]?.id ?? "";
  const add = () => {
    const next = readAhead(s, date, bookId, num(page));
    if (!next) return setMessage("That page isn’t ahead in that book. Nothing was changed.");
    setMessage(`Saved: read up to page ${num(page)}.`); setPage(""); save(next);
  };
  return (
    <details className="text-sm">
      <summary className="min-h-11 content-center">Read ahead or in another book</summary>
      <div className="flex items-end gap-2">
        <label className="block flex-1 text-xs text-muted">Book
          <select className={box} value={bookId} onChange={(e) => { setBook(e.target.value); setMessage(""); }}>
            {books.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="block w-24 text-xs text-muted">Last page read
          <input className={box} inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value)} />
        </label>
        <button className={btn} onClick={add}>Add</button>
      </div>
      {message ? <p role="status">{message}</p> : null}
    </details>
  );
}

/** Add reading to a day that was never logged, or take a logged day back. */
function DayLog({ date }: { date: string }) {
  const { s, save } = usePlanner();
  const [day, setDay] = useState("");
  const [track, setTrack] = useState<"m" | "e">("m");
  const [book, setBook] = useState("");
  const [page, setPage] = useState("");
  const [error, setError] = useState("");
  const { plan } = s;
  const days = earlierDays(s, date);
  const chosen = days.includes(day) ? day : days[0] ?? "";
  const early = earlyIn(plan, s.round) && plan.books.some((b) => b.early);
  const side = early ? track : "m";
  const before = (s.log ?? []).find((e) => e.date === chosen)?.to ?? (s.base.date === date ? s.base : s.pos);
  const left = unread(pages(plan, side === "e"), before[side]);
  const books = plan.books.filter((b) => left.some((p) => p.id === b.id));
  const bookId = books.some((b) => b.id === book) ? book : left[0]?.id ?? "";
  const entries = (s.log ?? []).slice(-7).reverse();
  const dayName = (d: string) => (d === date ? "Today" : Date.parse(date) - Date.parse(d) === 864e5 ? "Yesterday" : toJalali(d));
  const add = () => {
    const next = logDay(s, date, chosen, side, bookId, num(page));
    if (!next) return setError("That page isn’t ahead in that book. Nothing was changed.");
    setError(""); setPage(""); save(next);
  };
  const takeBack = (d: string) => {
    const message = d === date ? "Undo today’s reading?" : `Undo the reading from ${toJalali(d)}? Anything logged after it is undone too.`;
    if (window.confirm(message)) save(undo(s, date, d));
  };
  return (
    <details className="text-sm">
      <summary className="min-h-11 content-center">Earlier days and undo</summary>
      <div className="flex flex-col gap-2">
        {entries.map((e) => {
          const parts = (["m", "e"] as const).map((k) => {
            const list = unread(pages(plan, k === "e"), e.from[k]).filter((p) => p.page <= (e.to[k][p.id] ?? 0));
            return list.length ? `${k === "e" ? "Early: " : ""}${label(list, 0, list.length)}` : "";
          }).filter(Boolean);
          return (
            <div key={e.date} className="flex items-center justify-between gap-2">
              <span>{dayName(e.date)}: {parts.join(", ") || "no pages in the current books"}</span>
              <button className={btn} onClick={() => takeBack(e.date)}>Undo</button>
            </div>
          );
        })}
        {!entries.length ? <p className="text-muted">Nothing logged yet.</p> : null}
        {days.length && books.length ? (
          <fieldset className="flex flex-col gap-2">
            <legend>Add reading you didn’t log</legend>
            <label className="block text-xs text-muted">Day
              <select className={box} value={chosen} onChange={(e) => setDay(e.target.value)}>
                {days.map((d) => <option key={d} value={d}>{dayName(d) === toJalali(d) ? toJalali(d) : `${dayName(d)} (${toJalali(d)})`}</option>)}
              </select>
            </label>
            {early ? (
              <label className="block text-xs text-muted">Reading
                <select className={box} value={side} onChange={(e) => { setTrack(e.target.value as "m" | "e"); setBook(""); }}>
                  <option value="m">Main</option>
                  <option value="e">Early</option>
                </select>
              </label>
            ) : null}
            <div className="flex items-end gap-2">
              <label className="block flex-1 text-xs text-muted">Book
                <select className={box} value={bookId} onChange={(e) => setBook(e.target.value)}>
                  {books.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
              <label className="block w-24 text-xs text-muted">Last page read
                <input className={box} inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value)} />
              </label>
              <button className={btn} onClick={add}>Add</button>
            </div>
            {error ? <p role="alert" className="text-warn">{error}</p> : null}
          </fieldset>
        ) : null}
      </div>
    </details>
  );
}

export function PlannerCard() {
  const { s, save } = usePlanner();
  const [stop, setStop] = useState({ m: "", e: "", mBook: "", eBook: "" });
  const [error, setError] = useState("");
  const [more, setMore] = useState("");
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
  const place = (pos: Pos) => { setError(""); save(record(s, date, pos)); };
  const restart = (pos: Pos, round: number) => save(setPosition(s, date, pos, round));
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
      pos[track] = replaceRead(s, date, track, read);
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
  const room = examDate ? Math.round((Date.parse(examDate) - Date.parse(plan.start)) / 864e5) : 0;
  const need = plan.rounds.reduce((a, b) => a + b, 0) + (plan.final ?? 0);
  const final = isFinal(plan, s.round);
  const hasNext = s.round + 1 < roundCount(plan);
  const nextName = isFinal(plan, s.round + 1) ? "the final review" : `round ${s.round + 2}`;
  const startNext = () => restart({ m: {}, e: {} }, s.round + 1);
  const done = all.length > 0 && leftNow === 0;
  const pace = all.length && !done && date >= plan.start ? paceDays(s, date) : null;
  const addDays = () => {
    const n = Math.floor(num(more));
    if (!(n >= 1 && n <= 365)) return setError("Type how many study days, from 1 to 365.");
    setError(""); setMore(""); save(extendRound(s, date, n));
  };
  const skipRound = () => window.confirm(`Leave ${leftNow} pages unread in this round and start ${nextName}?`) && startNext();

  return (
    <section className="flex flex-col gap-2 rounded-card border border-line bg-elev p-4">
      <p className="text-sm text-muted">
        {toJalali(date)} · {final ? "Final review" : `Round ${s.round + 1} of ${plan.rounds.length}`}
        {examDate ? ` · ${Math.round((Date.parse(examDate) - Date.parse(date)) / 864e5)} days to exam` : ""}
      </p>
      {pace !== null && t.daysLeft > 0 && date >= plan.start ? <p className="text-sm">{paceText(pace)}</p> : null}
      {!all.length ? <p>Add your books in Settings.</p> : date < plan.start ? (
        <p>The plan starts on {toJalali(plan.start)}.</p>
      ) : t.lastDay ? (
        <p>Last day of the final review. Morning: the hard books. Afternoon: the 70-page sheet.{leftNow ? ` ${leftNow} pages of the reread are still unread.` : ""}</p>
      ) : done ? (
        hasNext ? <button className={btn} onClick={startNext}>Start {nextName}</button> : <p>All rounds done.</p>
      ) : final && t.over ? (
        <p>The plan has ended.</p>
      ) : t.over ? (
        <>
          <p>This round’s days ran out with {leftNow} pages left. What do you want to do?</p>
          <div className="flex items-end gap-2">
            <label className="block flex-1 text-xs text-muted">More study days, counting today
              <input className={box} inputMode="numeric" value={more} onChange={(e) => setMore(e.target.value)} />
            </label>
            <button className={btn} onClick={addDays}>Add days</button>
          </div>
          {hasNext ? <button className={btn} onClick={skipRound}>Skip the rest, start {nextName}</button> : null}
          {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
        </>
      ) : (
        <>
          <p className="text-3xl font-semibold tracking-tight">{label(t.main, 0, t.main.length) || (t.early.length ? "" : "Rest day")}</p>
          {t.early.length ? <p className="text-lg">Early: {label(t.early, 0, t.early.length)}</p> : null}
          <p className="text-sm text-muted">{t.main.length + t.early.length} pages · about {duration(minutes)}</p>
          {plan.hours && minutes > available(s, date) ? <p className="text-sm text-warn">Reading alone is more than today’s {duration(available(s, date))}.</p> : null}
          {plan.marks?.[date]?.mock ? <p className="text-sm">Mock exam day{plan.marks[date].name ? <>: <bdi>{plan.marks[date].name}</bdi></> : "."}</p> : null}
          <div className="flex gap-2">
            <button className={btn} onClick={() => place({ m: furthest(s.pos.m, readThrough(base.m, t.main)), e: furthest(s.pos.e, readThrough(base.e, t.early)) })}>Done</button>
            <button className={btn} onClick={() => { setError(""); save(undo(s, date, date)); }}>Undo today</button>
          </div>
          {stopInput("m", "Last main page read", t.mainLeft)}
          {t.earlyLeft.length ? stopInput("e", "Last early page read", t.earlyLeft) : null}
          <button className={btn} onClick={stopToday}>Stop today</button>
          {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
          {changed ? <p className="text-sm">Saved. Next pace: about {Math.ceil(leftNow / Math.max(1, t.daysLeft - (values[date] ?? 1)))} pages a day.</p> : null}
        </>
      )}
      {all.length && date >= plan.start ? <Ahead date={date} /> : null}
      {all.length ? <DayLog date={date} /> : null}
      {examDate && need > room ? <p className="text-sm">The plan needs {need} days; only {room} fit before the exam.</p> : null}
    </section>
  );
}

function DayMarks({ title, mock, plan, save }: { title: string; mock: boolean; plan: Plan; save: (p: Partial<Plan>) => void }) {
  const [date, setDate] = useState("");
  const [v, setV] = useState<Mark["v"]>(mock ? 0.5 : 0);
  const marks = plan.marks ?? {};
  const remove = (d: string) => { const next = { ...marks }; delete next[d]; save({ marks: next }); };
  const [error, setError] = useState("");
  const move = (from: string, to: string) => {
    if (!to || to === from) return;
    if (marks[to]) return setError(`${toJalali(to)} is already marked. Nothing was moved.`);
    const next = { ...marks, [to]: marks[from]! };
    delete next[from];
    setError(""); save({ marks: next });
  };
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm">{title}</legend>
      {Object.entries(marks).filter(([, m]) => m.mock === mock).sort().map(([d, m]) => (
        <div key={d} className="flex flex-col gap-1 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span>{toJalali(d)} · {m.v} study day{m.name ? <> · <bdi>{m.name}</bdi></> : null}</span>
            <button className={btn} onClick={() => remove(d)}>Remove</button>
          </div>
          {mock ? <JalaliDateField label="Move to" value={d} onSave={(to) => move(d, to)} /> : null}
        </div>
      ))}
      {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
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
  const restart = (pos: Pos, round: number) => save(setPosition(s, studyDay(new Date(), plan.dayStart), pos, round));
  const move = (from: number, to: number) => { const books = [...plan.books]; books.splice(to, 0, ...books.splice(from, 1)); setPlan({ books }); };
  return (
    <>
      <Section title={`Books (${plan.books.length})`} collapsible>
        <p className="text-xs text-muted">In study order. Tap a book to edit it.</p>
        <div className="divide-y divide-line">
          {plan.books.map((b, i) => (
            <details key={b.id}>
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
                <span>{i + 1}. <bdi>{b.name}</bdi></span>
                <span className="text-xs text-muted">{[`${b.first}–${b.last}`, b.hard ? "hard" : "", b.early ? "early" : ""].filter(Boolean).join(" · ")}</span>
              </summary>
              <div className="flex flex-col gap-2 pb-3">
                <Field name="Name" value={b.name} save={(name) => setBook(i, { name })} />
                <div className="grid grid-cols-2 gap-2">
                  <Field name="First page" value={String(b.first)} save={(v) => setBook(i, { first: num(v) || 1 })} />
                  <Field name="Last page" value={String(b.last)} save={(v) => setBook(i, { last: num(v) || 1 })} />
                </div>
                <Field name="Skip pages (10-20, 35)" value={b.skip} save={(skip) => setBook(i, { skip })} />
                <div className="flex gap-5 text-sm">
                  <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={b.hard} onChange={(e) => setBook(i, { hard: e.target.checked })} /> Hard</label>
                  <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={b.early} onChange={(e) => setBook(i, { early: e.target.checked })} /> Early reading</label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button className={btn} disabled={i === 0} onClick={() => move(i, i - 1)}>Move up</button>
                  <button className={btn} disabled={i === plan.books.length - 1} onClick={() => move(i, i + 1)}>Move down</button>
                  <button className={btn} onClick={() => window.confirm(`Remove ${b.name}?`) && setPlan({ books: plan.books.filter((_, j) => j !== i) })}>Remove</button>
                </div>
              </div>
            </details>
          ))}
        </div>
          <button className={btn} onClick={() => setPlan({ books: [...plan.books, { id: `b${Date.now().toString(36)}`, name: "New book", first: 1, last: 100, skip: "", hard: false, early: false }] })}>Add book</button>
      </Section>
      <Section title="Rounds" collapsible>
          <JalaliDateField label="Start date (1405/10/11)" value={plan.start} onSave={(start) => setPlan({ start })} />
        <div className="grid grid-cols-3 gap-2">
          {plan.rounds.map((days, i) => (
            <Field key={i} name={`Round ${i + 1} days`} value={String(days)} save={(v) => { const n = Math.floor(num(v)); if (n > 0) setPlan({ rounds: plan.rounds.map((x, j) => (j === i ? n : x)) }); }} />
          ))}
        </div>
        <Field name="Final review days (0 for none)" value={String(plan.final ?? 0)} save={(v) => setPlan({ final: Math.max(0, Math.floor(num(v) || 0)) })} />
        <ul className="text-xs text-muted">
          {Array.from({ length: roundCount(plan) }, (_, i) => {
            const d = roundDates(plan, i);
            return <li key={i}>{isFinal(plan, i) ? "Final review" : `Round ${i + 1}`}: {toJalali(d.start)} to {toJalali(new Date(Date.parse(d.end) - 864e5).toISOString().slice(0, 10))}</li>;
          })}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <button className={btn} onClick={() => setPlan({ rounds: [...plan.rounds, 30] })}>Add round</button>
          <button className={btn} disabled={plan.rounds.length <= s.round + 1} onClick={() => setPlan({ rounds: plan.rounds.slice(0, -1) })}>Remove last</button>
        </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="text-muted">Early reading in</span>
            {plan.rounds.map((_, i) => (
              <label key={i}><input type="checkbox" checked={earlyIn(plan, i)} onChange={(e) => setPlan({ earlyOn: plan.rounds.map((__, j) => (j === i ? e.target.checked : earlyIn(plan, j))) })} /> Round {i + 1}</label>
            ))}
          </div>
      </Section>
      <Section title="Study day" collapsible>
          <Field name="Hard page counts as" value={String(plan.hard)} save={(v) => setPlan({ hard: num(v) || 1.5 })} />
          <Field name="Study hours available per day" value={plan.hours ? String(plan.hours) : ""} save={(v) => setPlan({ hours: Math.min(24, Math.max(0, num(v) || 0)) })} />
          <label className="block text-xs text-muted">New study day starts at
            <input type="time" className={box} value={plan.dayStart ?? "03:00"} onChange={(e) => e.target.value && setPlan({ dayStart: e.target.value })} />
          </label>
      </Section>
      <Section title="Rest and mock days" collapsible>
          <DayMarks title="Mock exam days" mock plan={plan} save={setPlan} />
          <DayMarks title="Rest days" mock={false} plan={plan} save={setPlan} />
      </Section>
      {all.length ? (
        <Section title="Where you are" collapsible>
              <Field name={plan.final ? `Current round (${roundCount(plan)} is the final review)` : "Current round"} value={String(s.round + 1)} save={(v) => num(v) >= 1 && restart(s.pos, Math.min(roundCount(plan), Math.floor(num(v))) - 1)} />
              <p className="text-xs text-muted">Set counts every page before that one, in book order, as read.</p>
              <Position title="Where you are now" plan={plan} list={all} done={s.pos.m} save={(m) => restart({ ...s.pos, m }, s.round)} />
              {earlyIn(plan, s.round) && earlyAll.length ? <Position title="Early reading: where you are" plan={plan} list={earlyAll} done={s.pos.e} save={(e) => restart({ ...s.pos, e }, s.round)} /> : null}
        </Section>
      ) : null}
      <McqBooks />
    </>
  );
}
