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
  '<div className="mt-3 grid grid-cols-2 content-start gap-2">',
  '<div className="mt-3 grid grid-cols-1 content-start gap-0 divide-y divide-line">',
  "single-column task list");
tasks = once(tasks,
  '<div key={task.id} className="flex min-h-[4.25rem] items-center justify-between gap-2 rounded-xl border border-line bg-bg px-2.5 py-2">',
  '<div key={task.id} className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4">',
  "full-width task row");
tasks = once(tasks,
  '<p className={`text-sm leading-tight ${complete ? "text-muted line-through" : "text-fg"}`}>{task.title}</p>',
  '<p className={`break-words whitespace-normal text-sm leading-snug ${complete ? "text-muted line-through" : "text-fg"}`}>{task.title}</p>',
  "wrapping task title");
tasks = once(tasks,
  '<p className="mt-1 text-[10px] text-muted">Target {task.target ?? 100}</p>',
  '<p className="mt-1 text-xs tabular-nums text-muted">Target: {task.target ?? 100}</p>',
  "readable task target");
tasks = once(tasks,
  '<div className="flex items-center gap-2">',
  '<div className="flex shrink-0 items-center justify-end gap-2">',
  "numeric task controls");
tasks = once(tasks,
  'className="h-9 w-14 rounded-control border border-line bg-elev px-1 text-right text-sm tabular-nums outline-none"',
  'className="h-11 w-24 rounded-control border border-line bg-elev px-3 text-right text-sm tabular-nums outline-none"',
  "numeric task input");
write("src/components/meridian/tasks.tsx", tasks);

let study = read("src/components/meridian/study.tsx");
study = once(study,
  '<div className="flex items-end gap-3">',
  '<div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">',
  "study hours input alignment");
study = once(study,
  '<Button className="mb-0.5" onClick={saveStudyHours}>Save</Button>',
  '<Button className="h-11 min-w-24" onClick={saveStudyHours}>Save</Button>',
  "study hours save button alignment");
write("src/components/meridian/study.tsx", study);
console.log("Applied one-task-per-row layout and aligned study-hours input and Save control.");
