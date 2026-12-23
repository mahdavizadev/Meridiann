import fs from 'node:fs';
const read = p => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s);
function once(s, a, b, label) { const n=s.split(a).length-1; if(n!==1) throw new Error(`${label}: expected one anchor, found ${n}`); return s.replace(a,b); }

let store = read('src/lib/meridian/store.ts');
store = once(store,
`export interface DailyTask {
  id: string;
  title: string;
  enabled: boolean;
  type: "checkbox" | "numeric";
  target?: number;
}`,
`export interface DailyTask {
  id: string;
  title: string;
  enabled: boolean;
  type: "checkbox" | "numeric";
  target?: number;
  /** Number added or subtracted by the task's quick controls. */
  step?: number;
}`,
'per-task progress step in DailyTask');
write('src/lib/meridian/store.ts', store);

let tasks = read('src/components/meridian/tasks.tsx');
tasks = once(tasks,
`  function adjust(taskId: string, delta: number) {
    const current = progress[taskId] ?? 0;
    update(taskId, Math.max(0, Math.min(1000000, current + delta)));
  }`,
`  function adjust(taskId: string, direction: -1 | 1) {
    const task = tasks.find((item) => item.id === taskId);
    const step = Math.max(1, Math.floor(task?.step ?? ((task?.target ?? 100) >= 100 ? 10 : 1)));
    const current = progress[taskId] ?? 0;
    update(taskId, Math.max(0, Math.min(1000000, current + direction * step)));
  }`,
'smart per-task increment');

tasks = once(tasks,
`                  <span aria-label={task.title + " completed"} className="min-w-7 text-center text-sm font-semibold tabular-nums text-fg">{value}</span>`,
`                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="1000000"
                    aria-label={task.title + " completed count; tap to enter a number"}
                    value={String(value)}
                    onChange={(event) => update(task.id, Math.max(0, Math.min(1000000, Math.floor(Number(event.target.value) || 0))))}
                    className="h-9 w-[4.25rem] rounded-lg border border-line bg-bg px-1 text-center text-sm font-semibold tabular-nums text-fg"
                  />`,
'tap-to-edit numeric progress');

tasks = once(tasks,
`                {task.type === "numeric" ? (
                  <Field label="Daily target" type="number" min="1" value={String(task.target ?? 100)} onChange={(event) => update(task.id, { target: Math.max(1, Math.floor(Number(event.target.value) || 1)) })} />
                ) : null}`,
`                {task.type === "numeric" ? (
                  <>
                    <Field label="Daily target" type="number" min="1" value={String(task.target ?? 100)} onChange={(event) => update(task.id, { target: Math.max(1, Math.floor(Number(event.target.value) || 1)) })} />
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
                  </>
                ) : null}`,
'per-task quick increment setting');
write('src/components/meridian/tasks.tsx', tasks);
console.log('Added direct numeric entry and configurable per-task quick increments.');
