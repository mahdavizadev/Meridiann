import { useEffect, useMemo, useState } from "react";
import { localDate } from "@/lib/meridian/dates";
import { useMeridian } from "@/lib/meridian/store";
import { tasksFor } from "@/lib/meridian/day-tasks";
import { usePlanner } from "./planner-store";
import { Button, Field } from "./ui";
import { DailyTaskSettings, DailyTaskTracker } from "./tasks";

export function Study() {
  const [now, setNow] = useState(() => new Date());
  const logs = useMeridian((s) => s.logs);
  const tasks = useMeridian((s) => s.dailyTasks);
  const plans = useMeridian((s) => s.taskPlanByDate);
  const patch = useMeridian((s) => s.patch);
  const saveLog = useMeridian((s) => s.saveLog);
  const today = localDate(now);
  const [editing, setEditing] = useState(false);
  const existing = logs.find((item) => item.date === today);
  const [hours, setHours] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const plan = usePlanner((p) => p.s.plan);
  const enabled = useMemo(() => tasksFor(tasks, plan, today).filter((task) => task.enabled), [tasks, plan, today]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2200);
    return () => window.clearTimeout(timer);
  }, [saved]);

  useEffect(() => {
    const entry = useMeridian.getState().logs.find((item) => item.date === today);
    setHours(entry ? String(entry.hours) : "");
    setError(null);
    setSaved(false);
  }, [today]);

  useEffect(() => {
    // Drop tasks that today's mark removes (a rest or mock day changed after the snapshot).
    const gone = new Set(tasks.filter((task) => !tasksFor(tasks, plan, today).some((item) => item.id === task.id)).map((task) => task.id));
    const byId = new Map((plans[today] ?? []).filter((task) => !gone.has(task.id)).map((task) => [task.id, task]));
    for (const { id, title, type, target } of enabled) byId.set(id, { id, title, type, target });
    const next = [...byId.values()];
    const previous = plans[today] ?? [];
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
      patch({ taskPlanByDate: { ...useMeridian.getState().taskPlanByDate, [today]: next } });
    }
  }, [today, tasks, plan, enabled, plans, patch]);

  function saveStudyHours() {
    const value = hours.trim() === "" ? 0 : Number(hours);
    if (!Number.isFinite(value) || value < 0 || value > 18) {
      setError("Enter a value between 0 and 18 hours.");
      setSaved(false);
      return;
    }
    const previous = logs.find((item) => item.date === today);
    saveLog({
      date: today,
      hours: Math.round(value * 10) / 10,
      // Preserve older log fields without displaying or asking for them here.
      questions: previous?.questions ?? 0,
      correct: previous?.correct ?? 0,
      topics: previous?.topics ?? [],
    });
    setError(null);
    setSaved(true);
  }

  return (
    <div className="flex flex-col gap-2">
      <div id="tasks" className="flex scroll-mt-2 justify-end">
        <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className="h-10 rounded-full border border-line px-4 text-sm text-fg">{editing ? "Done" : "Edit tasks"}</button>
      </div>
      {editing ? <DailyTaskSettings defaultOpen /> : null}
      <DailyTaskTracker date={today} />
      <section className="shrink-0 rounded-card border border-line bg-elev p-4">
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
      </section>
    </div>
  );
}
