import { useEffect, useMemo, useState, type InputHTMLAttributes } from "react";
import { useMeridian, type DailyTask } from "@/lib/meridian/store";
import { goalPace } from "@/lib/meridian/goal";
import { addDays, parseLocal } from "@/lib/meridian/dates";
import { toJalali } from "@/lib/meridian/planner";
import { READING, isReading, reading, setReading } from "@/lib/meridian/planner";
import { mcqToday } from "@/lib/meridian/mcq";
import { UNITS, taskDay, tasksFor, unitOf } from "@/lib/meridian/day-tasks";
import { available, byBook, duration, timePlan, entered, guess, guessKey, logTime, readToday, taskMinutes } from "@/lib/meridian/time";
import { usePlanner } from "./planner-store";
import { JalaliDateField } from "./ui";
import { num } from "@/lib/meridian/planner";
import { Button, Field, Section } from "./ui";

const STARTER_TASKS = [
  { id: "main-book", title: "Main book" },
  { id: "mcq", title: "MCQ" },
  { id: "rapid-review", title: "Rapid Review Sheet" },
  { id: "exam", title: "Exam" },
];

/** Can be emptied while typing; saves each valid number and restores the last one if left empty. */
function NumberInput({ value, min, max, onSave, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "min" | "max"> & { value: number; min: number; max: number; onSave: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input {...props} type="text" inputMode="numeric" value={draft ?? String(value)}
      onFocus={(event) => { setDraft(String(value)); const el = event.target; window.setTimeout(() => el.select(), 0); }}
      onChange={(event) => {
        const digits = event.target.value.replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15)).replace(/\D/g, "");
        setDraft(digits);
        if (digits !== "" && Number(digits) >= min) onSave(Math.min(Number(digits), max));
      }}
      onBlur={() => setDraft(null)} />
  );
}

function GoalLine({ task, date }: { task: DailyTask; date: string }) {
  const progress = useMeridian((s) => s.taskProgressByDate);
  if (!task.goal) return null;
  const p = goalPace(task.goal, task.id, progress, date);
  const percent = Math.min(100, Math.round((p.covered / task.goal.total) * 100));
  return (
    <div className="mt-1 text-[11px] leading-snug text-muted tabular-nums">
      <div className="my-1 h-1 overflow-hidden rounded-full bg-line"><div className="h-full bg-accent" style={{ width: `${percent}%` }} /></div>
      {p.left === 0 ? <p>Goal finished · {task.goal.total} covered</p> : (
        <>
          <p><span className="font-semibold text-fg">{p.resting ? "Rest day" : p.status}</span> · {p.covered}/{task.goal.total} · {p.over ? "deadline passed" : `${p.daysLeft} study ${p.daysLeft === 1 ? "day" : "days"} left`}</p>
          <p>{p.ifStop === null ? `Stop now: ${p.left} still left` : `Stop now: ${p.ifStop} on your next study day`}</p>
          {p.finish ? <p>At your recent speed: done by {toJalali(p.finish)}</p> : null}
        </>
      )}
    </div>
  );
}

/** Optional real time for what was done today; there is no timer. */
function ActualTime({ id, title, date, parts }: { id: string; title: string; date: string; parts: Record<string, number> }) {
  const s = usePlanner((p) => p.s);
  const save = usePlanner((p) => p.save);
  const value = entered(s, id, date);
  return (
    <label className="flex w-full items-center justify-between gap-2 text-xs text-muted">Minutes it took (optional)
      <input key={value} aria-label={`Minutes spent on ${title}`} inputMode="numeric" defaultValue={value || ""} className="h-9 w-20 rounded-lg border border-line bg-bg px-1 text-center text-sm text-fg"
        onBlur={(e) => { const n = num(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 1440 && n !== value) save(logTime(usePlanner.getState().s, id, date, n, parts)); else e.target.value = String(value || ""); }} />
    </label>
  );
}

/** Editable speed guess; empty goes back to the default. Stored as minutes per unit. */
function Guess({ id, round, name }: { id: string; round: number; name: string }) {
  const s = usePlanner((p) => p.s);
  const save = usePlanner((p) => p.save);
  // Reading is typed as pages an hour and MCQ as questions a minute; the rest as minutes per unit.
  const flip = isReading(id) ? 60 : id === "mcq" ? 1 : 0;
  const stored = guess(s, id, round);
  const value = stored ? Math.round((flip ? flip / stored : stored) * 10) / 10 : 0;
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">{name}
      <input key={value} inputMode="decimal" defaultValue={value || ""} className="h-10 rounded-control border border-line bg-elev px-3 text-base text-fg"
        onBlur={(e) => {
          const empty = !e.target.value.trim();
          const n = num(e.target.value);
          if (n === value && !empty) return;
          if (!empty && !(n >= 0 && n <= 600 && (n > 0 || !flip))) { e.target.value = String(value || ""); return; }
          const speeds = { ...s.plan.speeds };
          if (empty) { delete speeds[guessKey(id, round)]; delete speeds[`${id}:first`]; delete speeds[`${id}:later`]; }
          else speeds[guessKey(id, round)] = flip ? flip / n : n;
          save({ ...s, plan: { ...s.plan, speeds } });
        }} />
    </label>
  );
}

export function DailyTaskTracker({ date }: { date: string }) {
  const tasks = useMeridian((s) => s.dailyTasks);
  const progressByDate = useMeridian((s) => s.taskProgressByDate);
  const patch = useMeridian((s) => s.patch);
  const planner = usePlanner((p) => p.s);
  const savePlanner = usePlanner((p) => p.save);
  const enabled = tasksFor(tasks, planner, date).filter((task) => task.enabled);
  const progress = progressByDate[date] ?? {};

  function update(taskId: string, value: number) {
    const current = useMeridian.getState().taskProgressByDate;
    patch({ taskProgressByDate: { ...current, [date]: { ...(current[date] ?? {}), [taskId]: value } } });
  }

  function adjust(taskId: string, direction: -1 | 1) {
    const task = enabled.find((item) => item.id === taskId);
    const step = Math.max(1, Math.floor(task?.step ?? ((task?.target ?? 100) >= 100 ? 10 : 1)));
    const current = progress[taskId] ?? 0;
    update(taskId, Math.max(0, Math.min(1000000, current + direction * step)));
  }

  if (enabled.length === 0) {
    return (
      <section className="min-h-0 flex-1 rounded-card border border-line bg-elev p-4">
        <h2 className="font-serif text-xl">Today’s tasks</h2>
        <p className="mt-2 text-sm text-muted">No tasks for today. Turn tasks on under Edit tasks.</p>
      </section>
    );
  }

  const doneCount = enabled.filter((task) => task.type === "checkbox" ? (progress[task.id] ?? 0) >= 1 : (progress[task.id] ?? 0) >= (task.target ?? 100)).length;
  const times = enabled.map((task) => taskMinutes(planner, task, date));
  const total = times.reduce<number>((sum, m) => sum + (m ?? 0), 0);
  const unknown = times.filter((m) => m === null).length;
  const hours = available(planner, date);
  const plan = timePlan(enabled.map((task, i) => ({ id: task.id, minutes: times[i]! })), hours);
  // Shown only when it differs from what the task needs.
  const slot = (id: string) => {
    const need = times[enabled.findIndex((task) => task.id === id)] ?? 0;
    return plan[id] !== undefined && Math.round(plan[id]!) !== Math.round(need) ? ` · plan ${duration(Math.round(plan[id]! / 5) * 5)}` : "";
  };

  return (
    <section className="min-h-0 shrink-0 rounded-card border border-line bg-elev p-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-xl">Today’s tasks</h2>
        <span className="text-sm text-muted tabular-nums">{doneCount}/{enabled.length} complete</span>
      </div>
      <p className="text-sm text-muted">{hours ? `Needs about ${duration(total)} of your ${duration(hours)}${total < hours ? `, ${duration(hours - total)} spare` : ""}` : `About ${duration(total)} today`}{unknown ? `, not counting ${unknown} ${unknown === 1 ? "task" : "tasks"} with no time set` : ""}</p>
      {hours && total > hours ? <p role="alert" className="text-sm text-warn">That is more than today’s hours, so each plan below is shorter than the work needs.</p> : null}
      <div className="mt-2 grid grid-cols-1 content-start">
        {enabled.map((task) => {
          if (isReading(task.id)) {
            const id = task.id;
            const { list, read } = reading(planner, id, date);
            const complete = read >= list.length;
            const done = readToday(planner, id, date);
            return (
              <div key={id} className="mb-2 flex w-full min-w-0 flex-col gap-2 rounded-card border border-line bg-bg p-3 last:mb-0">
              <label className="flex w-full min-w-0 items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm leading-tight ${complete ? "text-muted line-through" : "text-fg"}`}>{task.title}</span>
                  <span className="mt-1 block text-sm text-fg">{task.detail}</span>
                  <span className="mt-1 block text-[10px] text-muted">{read} of {list.length} pages, about {duration(taskMinutes(planner, task, date) ?? 0)}{slot(id)}</span>
                </span>
                <input type="checkbox" aria-label={`Complete ${task.title}`} className="size-5 shrink-0 accent-[var(--accent)]" checked={complete} onChange={(event) => savePlanner(setReading(planner, id, date, event.target.checked))} />
              </label>
              {done.length ? <ActualTime id={id} title={task.title} date={date} parts={byBook(done)} /> : null}
              </div>
            );
          }
          const value = progress[task.id] ?? 0;
          const complete = task.type === "checkbox" ? value >= 1 : value >= (task.target ?? 100);
          const minutes = taskMinutes(planner, task, date);
          return (
            <div key={task.id} className="mb-2 flex w-full min-w-0 flex-wrap items-center gap-3 rounded-card border border-line bg-bg p-3 last:mb-0">
              {task.type === "numeric" ? (
                <div aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--accent) ${Math.min(100, (value / (task.target ?? 100)) * 100)}%, color-mix(in srgb, currentColor 15%, transparent) 0)` }}>
                  <span className="grid size-9 place-items-center rounded-full bg-bg text-[10px] tabular-nums text-fg">{Math.min(100, Math.round((value / (task.target ?? 100)) * 100))}%</span>
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <p className={`text-sm leading-tight ${complete ? "text-muted line-through" : "text-fg"}`}>{task.title}</p>
                {minutes || plan[task.id] ? <p className="mt-1 text-[10px] text-muted">{minutes ? `About ${duration(minutes)}` : "No speed set"}{slot(task.id)}</p> : null}
                {task.type === "numeric" ? (
                  <p className="mt-1 text-[10px] text-muted">{task.goal ? "Today’s pace" : "Target"} {task.target ?? 100} {unitOf(task)}</p>
                ) : null}
                {task.id === "mcq" && task.detail ? <p className="mt-1 text-xs text-muted"><bdi>Left: {task.detail}</bdi></p> : null}
                {task.type === "numeric" ? <GoalLine task={task} date={date} /> : null}
              </div>
              {task.type === "checkbox" ? (
                <input
                  type="checkbox"
                  aria-label={`Complete ${task.title}`}
                  className="size-5 shrink-0 accent-[var(--accent)]"
                  checked={value >= 1}
                  onChange={(event) => update(task.id, event.target.checked ? 1 : 0)}
                />
              ) : (
                <div className="flex w-full items-center justify-between gap-2">
                  <button type="button" aria-label={"Decrease " + task.title} onClick={() => adjust(task.id, -1)} className="grid h-11 flex-1 place-items-center rounded-full border border-line bg-elev text-xl text-fg active:scale-95">−</button>
                  <NumberInput min={0} max={1000000} value={value} onSave={(n) => update(task.id, n)} aria-label={task.title + " completed count"} className="h-9 w-[4.25rem] rounded-lg border border-line bg-bg px-1 text-center text-sm font-semibold tabular-nums text-fg" />
                  <button type="button" aria-label={"Increase " + task.title} onClick={() => adjust(task.id, 1)} className="grid h-11 flex-1 place-items-center rounded-full border border-line bg-elev text-xl text-fg active:scale-95">+</button>
                  <span className="text-xs text-muted">/{task.target ?? 100} {unitOf(task)}</span>
                </div>
              )}
              {complete ? <ActualTime id={task.id} title={task.title} date={date} parts={{ "": task.type === "numeric" ? value : 1 }} /> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Keeps each goal task's target equal to today's pace, so Study, widget and notification agree. */
export function useGoalPacing() {
  const tasks = useMeridian((s) => s.dailyTasks);
  const progress = useMeridian((s) => s.taskProgressByDate);
  const patch = useMeridian((s) => s.patch);
  const plan = usePlanner((p) => p.s.plan);
  const [today, setToday] = useState(() => taskDay(plan));
  useEffect(() => {
    setToday(taskDay(plan));
    const timer = window.setInterval(() => setToday(taskDay(plan)), 30000);
    return () => window.clearInterval(timer);
  }, [plan]);
  // Copy pages read into the day's progress, so widget, notification and charts see it.
  const planner = usePlanner((p) => p.s);
  useEffect(() => {
    const all = useMeridian.getState().taskProgressByDate;
    const next = { ...all[today] };
    for (const id of Object.keys(READING)) {
      if (!isReading(id)) continue;
      const { list, read } = reading(planner, id, today);
      if (list.length) next[id] = read;
    }
    const mcq = mcqToday(planner, today);
    if (mcq?.done) next.mcq = Math.max(next.mcq ?? 0, mcq.done);
    if (JSON.stringify(next) !== JSON.stringify(all[today] ?? {})) patch({ taskProgressByDate: { ...all, [today]: next } });
  }, [planner, today, progress, patch]);
  useEffect(() => {
    let changed = false;
    const next = tasks.map((task) => {
      if (!task.goal || task.type !== "numeric" || isReading(task.id)) return task;
      const target = Math.max(1, goalPace(task.goal, task.id, progress, today).target);
      if (target === task.target) return task;
      changed = true;
      return { ...task, target };
    });
    if (changed) patch({ dailyTasks: next });
  }, [tasks, progress, today, patch]);
}

export function DailyTaskSettings({ defaultOpen }: { defaultOpen?: boolean }) {
  const tasks = useMeridian((s) => s.dailyTasks);
  const patch = useMeridian((s) => s.patch);
  const [title, setTitle] = useState("");
  const [newType, setNewType] = useState<"checkbox" | NonNullable<DailyTask["unit"]> | "numeric">("checkbox");
  const [newTarget, setNewTarget] = useState("100");
  const taskMap = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks]);

  function update(taskId: string, changes: Partial<DailyTask>) {
    patch({ dailyTasks: tasks.map((task) => task.id === taskId ? { ...task, ...changes } : task) });
  }

  function addTask() {
    const name = title.trim();
    if (!name) return;
    const target = Math.max(1, Math.floor(num(newTarget) || 100));
    patch({ dailyTasks: [...tasks, { id: `custom-${Date.now().toString(36)}`, title: name, enabled: true, type: newType === "checkbox" ? "checkbox" : "numeric", unit: UNITS.find((u) => u === newType), target }] });
    setTitle("");
  }

  function addStarter(id: string, name: string) {
    if (taskMap.has(id)) {
      update(id, { enabled: true });
      return;
    }
    patch({ dailyTasks: [...tasks, { id, title: name, enabled: true, type: "checkbox", target: 100 }] });
  }

  return (
    <Section title="Study tasks" collapsible defaultOpen={defaultOpen}>
      <p className="text-sm text-muted">Enable only what you actually plan to study. Each task can be a simple checkbox or a measurable daily target.</p>
      <div className="grid grid-cols-2 gap-2">
        {STARTER_TASKS.map((starter) => {
          const task = taskMap.get(starter.id);
          const active = Boolean(task?.enabled);
          return (
            <button
              key={starter.id}
              type="button"
              aria-pressed={active}
              onClick={() => task ? update(starter.id, { enabled: !task.enabled }) : addStarter(starter.id, starter.title)}
              className={`min-h-12 rounded-control border px-3 py-2 text-left text-sm ${active ? "border-accent bg-accent/10 text-fg" : "border-line bg-elev text-muted"}`}
            >
              <span className="mr-2">{active ? "✓" : "+"}</span>{starter.title}
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <h3 className="text-sm font-medium">Configure tasks</h3>
        {tasks.map((task) => (
          <div key={task.id} className="rounded-card border border-line p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 flex-1 text-sm">{task.title}</span>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={task.enabled} onChange={(event) => update(task.id, { enabled: event.target.checked })} />
                Active
              </label>
            </div>
            {task.id === "exam" ? <p className="mt-1 text-xs text-muted">Shows by itself on mock exam days.</p> : null}
            {isReading(task.id) ? <p className="mt-1 text-xs text-muted">Pages come from your book plan.</p> : null}
            {task.enabled && isReading(task.id) ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Guess id={task.id} round={0} name="Pages an hour, round 1" />
                <Guess id={task.id} round={1} name="Pages an hour, round 2" />
                <Guess id={task.id} round={2} name="Pages an hour, round 3" />
              </div>
            ) : null}
            {task.enabled && task.id !== "exam" && !isReading(task.id) ? (
              <div className="mt-2">
                <Guess id={task.id} round={0} name={task.id === "mcq" ? "Questions a minute" : task.type === "checkbox" ? "Minutes it usually takes" : `Minutes per ${unitOf(task).replace(/s$/, "") || "item"}`} />
              </div>
            ) : null}
            {task.enabled && task.id !== "exam" && !isReading(task.id) ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs text-muted">Tracking type
                  <select value={task.type === "checkbox" ? "checkbox" : unitOf(task) || "numeric"} onChange={(event) => { const v = event.target.value; update(task.id, v === "checkbox" ? { type: "checkbox" } : { type: "numeric", unit: UNITS.find((u) => u === v) }); }} className="h-10 rounded-control border border-line bg-bg px-2 text-sm text-fg">
                    <option value="checkbox">Checkbox</option>
                    {task.id === "mcq" || task.id === "rapid-review"
                      ? <option value={unitOf({ ...task, type: "numeric" })}>Count {unitOf({ ...task, type: "numeric" })}</option>
                      : <>
                          {UNITS.map((u) => <option key={u} value={u}>Count {u}</option>)}
                          <option value="numeric">Count (no unit)</option>
                        </>}
                  </select>
                </label>
                {task.type === "numeric" ? (
                  <>
                    <label className="flex flex-col gap-2"><span className="text-sm text-muted">{task.goal ? "Daily target (automatic)" : task.id === "mcq" ? "Questions on a full day" : task.id === "rapid-review" ? "Pages on a full day" : unitOf(task) ? `${unitOf(task)[0].toUpperCase()}${unitOf(task).slice(1)} on a full day` : "Amount on a full day"}</span><NumberInput min={1} max={1000000} value={task.target ?? 100} onSave={(n) => update(task.id, { target: n })} disabled={Boolean(task.goal)} className="h-11 w-full rounded-control border border-line bg-elev px-3 text-base text-fg outline-none" /></label>
                    <label className="flex flex-col gap-1 text-xs text-muted">Quick increment
                      <select value={String(task.step ?? ((task.target ?? 100) >= 100 ? 10 : 1))} onChange={(event) => update(task.id, { step: Math.max(1, Number(event.target.value) || 1) })} className="h-10 rounded-control border border-line bg-bg px-2 text-sm text-fg">
                        <option value="1">+1 · Fine</option>
                        <option value="5">+5 · Small</option>
                        <option value="10">+10 · Standard</option>
                        <option value="25">+25 · Large</option>
                        <option value="50">+50 · Extra large</option>
                        <option value="100">+100 · Bulk</option>
                      </select>
                    </label>
                    <label className="col-span-2 flex items-center gap-2 text-xs text-muted">
                      <input type="checkbox" checked={Boolean(task.goal)} onChange={(event) => update(task.id, { goal: event.target.checked ? { total: 300, days: 30, start: taskDay(usePlanner.getState().s.plan) } : undefined, ...(event.target.checked ? { target: 10 } : {}) })} />
                      Finish a total by a deadline
                    </label>
                    {task.goal ? (
                      <>
                        {(["total", "days"] as const).map((key) => (
                          <label key={key} className="flex flex-col gap-2"><span className="text-sm text-muted">{key === "total" ? `Total ${unitOf(task) || "pages / items"}` : "Number of days"}</span><NumberInput min={1} max={key === "days" ? 3650 : 1000000} value={task.goal![key]} onSave={(n) => update(task.id, { goal: { ...task.goal!, [key]: n } })} className="h-11 w-full rounded-control border border-line bg-elev px-3 text-base text-fg outline-none" /></label>
                        ))}
                        <div className="col-span-2 text-xs text-muted">
                          <p className="mb-1">Rest days</p>
                          <div className="grid grid-cols-7 gap-1">
                            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((name, day) => {
                              const rest = task.goal!.rest ?? [];
                              const on = rest.includes(day);
                              return <button key={name} type="button" aria-pressed={on} disabled={!on && rest.length >= 6} onClick={() => update(task.id, { goal: { ...task.goal!, rest: on ? rest.filter((d) => d !== day) : [...rest, day] } })} className={`h-9 rounded-control border ${on ? "border-accent bg-accent/10 text-fg" : "border-line"}`}>{name}</button>;
                            })}
                          </div>
                        </div>
                        <JalaliDateField label="Or type the end date (1405/10/11)" value={addDays(task.goal.start, task.goal.days - 1)} onSave={(end) => { if (end >= task.goal!.start) update(task.id, { goal: { ...task.goal!, days: Math.min(3650, Math.round((parseLocal(end).getTime() - parseLocal(task.goal!.start).getTime()) / 86400000) + 1) } }); }} />
                        <label className="flex flex-col gap-2 text-sm text-muted">Weekly ramp-up
                          <select value={task.goal.ramp ?? 0} onChange={(event) => update(task.id, { goal: { ...task.goal!, ramp: Number(event.target.value) } })} className="h-11 rounded-control border border-line bg-elev px-2 text-fg">
                            {[0, 5, 10, 20].map((n) => <option key={n} value={n}>{n ? `+${n}% a week` : "Even pace"}</option>)}
                          </select>
                        </label>
                        <p className="col-span-2 text-xs text-muted">Counting from {toJalali(task.goal.start)}. The pace updates each new day.</p>
                      </>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="border-t border-line pt-4">
        <h3 className="mb-3 text-sm font-medium">Add a custom task</h3>
        <Field label="Task name" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Lecture review" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs text-muted">Tracking type
            <select value={newType} onChange={(event) => setNewType(event.target.value as typeof newType)} className="h-11 rounded-control border border-line bg-elev px-2 text-sm text-fg">
              <option value="checkbox">Checkbox</option>
              {UNITS.map((u) => <option key={u} value={u}>Count {u}</option>)}
              <option value="numeric">Count (no unit)</option>
            </select>
          </label>
          {newType === "numeric" ? <Field label="Daily target" inputMode="numeric" value={newTarget} onChange={(event) => setNewTarget(event.target.value)} /> : null}
        </div>
        <Button className="mt-3 w-full" onClick={addTask} disabled={!title.trim()}>Add task</Button>
      </div>

    </Section>
  );
}
