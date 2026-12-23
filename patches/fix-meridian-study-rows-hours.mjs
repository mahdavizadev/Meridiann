import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const write = (path, value) => fs.writeFileSync(path, value);
function once(source, before, after, label) {
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(label + ": expected one anchor, found " + count);
  return source.replace(before, after);
}

let tasks = read("src/components/meridian/tasks.tsx");
tasks = once(tasks,
  '<section className="min-h-0 flex-1 rounded-card border border-line bg-elev p-3">',
  '<section className="min-h-0 shrink-0 rounded-card border border-line bg-elev p-3">',
  "remove artificial task panel stretch");
tasks = once(tasks,
  '<div className="mt-3 grid grid-cols-2 content-start gap-2">',
  '<div className="mt-2 grid grid-cols-1 content-start">',
  "single-column task list");
tasks = once(tasks,
  '<div key={task.id} className="flex min-h-[4.25rem] items-center justify-between gap-2 rounded-xl border border-line bg-bg px-2.5 py-2">',
  '<div key={task.id} className="flex w-full min-w-0 items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">',
  "clean full-width task row");
tasks = once(tasks,
  '  function update(taskId: string, value: number) {\n    const current = useMeridian.getState().taskProgressByDate;\n    patch({ taskProgressByDate: { ...current, [date]: { ...(current[date] ?? {}), [taskId]: value } } });\n  }',
  '  function update(taskId: string, value: number) {\n    const current = useMeridian.getState().taskProgressByDate;\n    patch({ taskProgressByDate: { ...current, [date]: { ...(current[date] ?? {}), [taskId]: value } } });\n  }\n\n  function adjust(taskId: string, delta: number) {\n    const current = progress[taskId] ?? 0;\n    update(taskId, Math.max(0, Math.min(1000000, current + delta)));\n  }',
  "numeric task adjustment");
const trackerEnd = tasks.indexOf("export function DailyTaskSettings");
if (trackerEnd < 0) throw new Error("daily task tracker boundary not found");
const tracker = tasks.slice(0, trackerEnd);
const numericAt = tracker.indexOf('type="number"');
if (numericAt < 0) throw new Error("numeric task input not found");
const inputStart = tracker.lastIndexOf("<input", numericAt);
const inputEnd = tracker.indexOf("/>", numericAt);
if (inputStart < 0 || inputEnd < 0) throw new Error("numeric task input boundaries not found");
const numericControls = `<button type="button" aria-label={"Decrease " + task.title} onClick={() => adjust(task.id, -1)} className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-elev text-lg text-fg active:scale-95">−</button>
                  <span aria-label={task.title + " completed"} className="min-w-7 text-center text-sm font-semibold tabular-nums text-fg">{value}</span>
                  <button type="button" aria-label={"Increase " + task.title} onClick={() => adjust(task.id, 1)} className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-elev text-lg text-fg active:scale-95">+</button>`;
tasks = tasks.slice(0, inputStart) + numericControls + tasks.slice(inputEnd + 2);
write("src/components/meridian/tasks.tsx", tasks);

let study = read("src/components/meridian/study.tsx");
study = once(study,
  '<div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden py-1">',
  '<div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden py-1">',
  "compact study spacing");
study = once(study,
  '  useEffect(() => {\n    const timer = window.setInterval(() => setNow(new Date()), 60000);\n    return () => window.clearInterval(timer);\n  }, []);',
  '  useEffect(() => {\n    const timer = window.setInterval(() => setNow(new Date()), 60000);\n    return () => window.clearInterval(timer);\n  }, []);\n\n  useEffect(() => {\n    if (!saved) return;\n    const timer = window.setTimeout(() => setSaved(false), 2200);\n    return () => window.clearTimeout(timer);\n  }, [saved]);',
  "fade save confirmation");
const sectionStart = study.indexOf('<section className="shrink-0 rounded-card border border-line bg-elev p-4">');
const sectionEnd = study.indexOf("</section>", sectionStart);
if (sectionStart < 0 || sectionEnd < 0) throw new Error("study-hours section boundaries not found");
const section = `<section className="shrink-0 rounded-card border border-line bg-elev p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-fg">Study hours today</p>
            <p className="mt-0.5 text-xs text-muted">Adjust in half-hour steps</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <button type="button" aria-label="Decrease study hours" onClick={() => { setHours(String(Math.max(0, Math.round(((Number(hours) || 0) - 0.5) * 10) / 10))); setSaved(false); }} className="grid size-10 place-items-center rounded-full border border-line bg-bg text-xl active:scale-95">−</button>
            <span className="min-w-12 text-center text-xl font-semibold tabular-nums text-fg">{(Number(hours) || 0).toFixed(1)}</span>
            <button type="button" aria-label="Increase study hours" onClick={() => { setHours(String(Math.min(18, Math.round(((Number(hours) || 0) + 0.5) * 10) / 10))); setSaved(false); }} className="grid size-10 place-items-center rounded-full border border-line bg-bg text-xl active:scale-95">+</button>
          </div>
        </div>
        <Button className="mt-3 h-11 w-full" onClick={saveStudyHours}>{saved ? "✓ Saved" : "Save today’s progress"}</Button>
        {error ? <p role="alert" className="mt-2 text-sm text-warn">{error}</p> : null}
        {saved ? <p role="status" className="mt-2 text-center text-xs font-medium text-accent">✓ Today’s progress saved</p> : null}
        {!saved && existing ? <p className="mt-2 text-xs text-muted">Previously saved: {existing.hours} hours</p> : null}
      </section>`;
study = study.slice(0, sectionStart) + section + study.slice(sectionEnd + "</section>".length);
write("src/components/meridian/study.tsx", study);
console.log("Applied clean one-row task layout, compact study-hours controls, and save confirmation.");
