import { unitOf } from "@/lib/meridian/day-tasks";
import { taskDay } from "@/lib/meridian/day-tasks";
import { usePlanner } from "./planner-store";
import { useMemo } from "react";
import { lastNDays, parseLocal, weekdayShort } from "@/lib/meridian/dates";
import { useMeridian, type TaskSnapshot } from "@/lib/meridian/store";

export function Diagrams() {
  const logs = useMeridian((s) => s.logs);
  const plans = useMeridian((s) => s.taskPlanByDate);
  const progress = useMeridian((s) => s.taskProgressByDate);
  const days = lastNDays(7, parseLocal(taskDay(usePlanner.getState().s.plan)));
  const taskRows = useMemo(() => {
    const map = new Map<string, TaskSnapshot>();
    for (const date of days) {
      for (const task of plans[date] ?? []) {
        if (!map.has(task.id)) map.set(task.id, task);
      }
    }
    return [...map.values()];
  }, [days.join("|"), plans]);
  const hoursByDay = days.map((date) => logs.find((log) => log.date === date)?.hours ?? 0);
  const maxHours = Math.max(1, ...hoursByDay);

  function pct(task: TaskSnapshot, date: string) {
    const value = progress[date]?.[task.id] ?? 0;
    if (task.type === "checkbox") return value >= 1 ? 100 : 0;
    return Math.max(0, Math.min(100, Math.round((value / Math.max(1, task.target ?? 100)) * 100)));
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      <header className="pt-1">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Weekly overview</p>
        <h1 className="mt-1 font-serif text-3xl tracking-tight">Diagrams</h1>
      </header>
      <section className="rounded-card border border-line bg-elev p-4">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-xl">Study hours</h2>
          <span className="text-xs text-muted">Last 7 days</span>
        </div>
        <div className="grid grid-cols-7 items-end gap-2">
          {days.map((date, index) => {
            const value = hoursByDay[index];
            return (
              <div key={date} className="flex min-w-0 flex-col items-center gap-2">
                <span className="text-[10px] tabular-nums text-muted">{value || "–"}</span>
                <div className="flex h-36 w-full items-end rounded-md bg-bg">
                  <div className="w-full rounded-md bg-accent transition-[height]" style={{ height: `${value ? Math.max(5, (value / maxHours) * 100) : 0}%` }} />
                </div>
                <span className="text-[10px] text-muted">{weekdayShort(date)}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">Hours recorded each day.</p>
      </section>
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-serif text-xl">Task progress</h2>
          <p className="mt-1 text-xs text-muted">Only tasks that were enabled on each day are included.</p>
        </div>
        {taskRows.length ? taskRows.map((task) => (
          <div key={task.id} className="rounded-card border border-line bg-elev p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{task.title}</span>
              <span className="text-[11px] text-muted">{task.type === "numeric" ? `Target ${task.target ?? 100} ${unitOf(task)}` : "Completed"}</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {days.map((date) => {
                const expected = (plans[date] ?? []).some((item) => item.id === task.id);
                const value = progress[date]?.[task.id] ?? 0;
                const percent = pct(task, date);
                return (
                  <div key={date} className="flex min-w-0 flex-col items-center gap-1">
                    <div className="flex h-16 w-full items-end rounded bg-bg">
                      {expected ? <div className="w-full rounded bg-accent" style={{ height: `${percent}%` }} /> : null}
                    </div>
                    <span className="text-[10px] text-muted">{weekdayShort(date)}</span>
                    <span className="text-[10px] tabular-nums text-muted">{expected ? task.type === "numeric" ? value : percent ? "✓" : "–" : "·"}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )) : <p className="rounded-card border border-line bg-elev p-4 text-sm text-muted">Enable and track a task in Study to see its progress here.</p>}
      </section>
    </div>
  );
}
