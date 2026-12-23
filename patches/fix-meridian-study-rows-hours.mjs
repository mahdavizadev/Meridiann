import fs from 'node:fs';
const read = p => fs.readFileSync(p,'utf8');
const write = (p,s) => fs.writeFileSync(p,s);
function once(s,a,b,label){const n=s.split(a).length-1;if(n!==1)throw new Error(`${label}: expected one anchor, found ${n}`);return s.replace(a,b)}
let tasks=read('src/components/meridian/tasks.tsx');
tasks=once(tasks,'<section className="min-h-0 flex-1 rounded-card border border-line bg-elev p-3">','<section className="min-h-0 shrink-0 rounded-card border border-line bg-elev p-3">','remove artificial task panel stretch');
tasks=once(tasks,
'  function update(taskId: string, value: number) {\n    const current = useMeridian.getState().taskProgressByDate;\n    patch({ taskProgressByDate: { ...current, [date]: { ...(current[date] ?? {}), [taskId]: value } } });\n  }',
'  function update(taskId: string, value: number) {\n    const current = useMeridian.getState().taskProgressByDate;\n    patch({ taskProgressByDate: { ...current, [date]: { ...(current[date] ?? {}), [taskId]: value } } });\n  }\n\n  function adjust(taskId: string, delta: number) {\n    const current = progress[taskId] ?? 0;\n    update(taskId, Math.max(0, Math.min(1000000, current + delta)));\n  }', 'numeric task adjustment');
const trackerEnd = tasks.indexOf('export function DailyTaskSettings');
const tracker = tasks.slice(0, trackerEnd);
const numericInput = tracker.indexOf('type="number"');
if (numericInput < 0) throw new Error('numeric task input anchor not found in daily tracker');
const numericOpen = tracker.lastIndexOf('<input', numericInput);
const numericClose = tracker.indexOf('/>', numericInput);
if (numericOpen < 0 || numericClose < 0) throw new Error('numeric task input boundaries not found');
const numericReplacement = `<button type="button" aria-label={"Decrease " + task.title} onClick={() => adjust(task.id, -1)} className="grid size-10 place-items-center rounded-full border border-line bg-bg text-lg text-fg active:scale-95">−</button>\\n                  <span aria-label={task.title + " completed"} className="min-w-7 text-center text-base font-semibold tabular-nums text-fg">{value}</span>\\n                  <button type="button" aria-label={"Increase " + task.title} onClick={() => adjust(task.id, 1)} className="grid size-10 place-items-center rounded-full border border-line bg-bg text-lg text-fg active:scale-95">+</button>`;
tasks = tasks.slice(0, numericOpen) + numericReplacement + tasks.slice(numericClose + 2);
write('src/components/meridian/tasks.tsx',tasks);
let study=read('src/components/meridian/study.tsx');
study=once(study,'<div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden py-1">','<div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden py-1">','compact study spacing');
study=once(study,'  useEffect(() => {\n    const timer = window.setInterval(() => setNow(new Date()), 60000);\n    return () => window.clearInterval(timer);\n  }, []);','  useEffect(() => {\n    const timer = window.setInterval(() => setNow(new Date()), 60000);\n    return () => window.clearInterval(timer);\n  }, []);\n\n  useEffect(() => {\n    if (!saved) return;\n    const timer = window.setTimeout(() => setSaved(false), 2200);\n    return () => window.clearTimeout(timer);\n  }, [saved]);','fade save confirmation');
const hoursStart = study.indexOf('<Field label="Study hours today"');
const hoursEnd = study.indexOf('/>', hoursStart);
if (hoursStart < 0 || hoursEnd < 0) throw new Error('study-hours field anchor not found');
const hoursControl = `<div className="flex items-center justify-between gap-3">\\n          <div className="min-w-0">\\n            <p className="text-sm font-medium text-fg">Study hours today</p>\\n            <p className="mt-0.5 text-xs text-muted">Tap to adjust · maximum 18 hours</p>\\n          </div>\\n          <div className="flex shrink-0 items-center gap-2">\\n            <button type="button" aria-label="Decrease study hours" onClick={() => { setHours(String(Math.max(0, Math.round(((Number(hours) || 0) - 0.5) * 10) / 10))); setSaved(false); }} className="grid size-11 place-items-center rounded-full border border-line bg-bg text-xl active:scale-95">−</button>\\n            <span className="min-w-12 text-center text-xl font-semibold tabular-nums">{(Number(hours) || 0).toFixed(1)}</span>\\n            <button type="button" aria-label="Increase study hours" onClick={() => { setHours(String(Math.min(18, Math.round(((Number(hours) || 0) + 0.5) * 10) / 10))); setSaved(false); }} className="grid size-11 place-items-center rounded-full border border-line bg-bg text-xl active:scale-95">+</button>\\n          </div>\\n        </div>`;
study = study.slice(0, hoursStart) + hoursControl + study.slice(hoursEnd + 2);
const saveHandler = study.indexOf('onClick={saveStudyHours}');
if (saveHandler < 0) throw new Error('study save button anchor not found');
const saveStart = study.lastIndexOf('<Button', saveHandler);
const saveEnd = study.indexOf('</Button>', saveHandler);
if (saveStart < 0 || saveEnd < 0) throw new Error('study save button boundaries not found');
study = study.slice(0, saveStart) + '<Button className="mt-3 h-11 w-full" onClick={saveStudyHours}>{saved ? "✓ Saved" : "Save today’s progress"}</Button>' + study.slice(saveEnd + 9);
study=once(study,'{saved ? <p role="status" className="mt-2 text-xs text-muted">Today’s hours saved.</p> : null}','{saved ? <p role="status" className="mt-2 animate-pulse text-center text-xs font-medium text-accent">✓ Today’s progress saved</p> : null}','save confirmation');
write('src/components/meridian/study.tsx',study);
console.log('Applied compact daily-hours spacing, task steppers, study-hours stepper, and save confirmation.');
