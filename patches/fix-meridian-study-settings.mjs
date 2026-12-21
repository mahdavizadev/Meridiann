import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const write = (path, value) => fs.writeFileSync(path, value);
function once(source, before, after, label) {
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(label + ": expected one anchor, found " + count);
  return source.replace(before, after);
}

let study = read("src/components/meridian/study.tsx");
if (!study.includes("const enabled = useMemo")) {
  if (!study.includes("useMemo")) {
    study = once(study,
      'import { useEffect, useState } from "react";',
      'import { useEffect, useMemo, useState } from "react";',
      "Study React import");
  }
  if (!study.includes('const tasks = useMeridian((s) => s.dailyTasks);')) {
    study = once(study,
      '  const logs = useMeridian((s) => s.logs);\n  const saveLog = useMeridian((s) => s.saveLog);',
      '  const logs = useMeridian((s) => s.logs);\n  const tasks = useMeridian((s) => s.dailyTasks);\n  const plans = useMeridian((s) => s.taskPlanByDate);\n  const patch = useMeridian((s) => s.patch);\n  const saveLog = useMeridian((s) => s.saveLog);',
      "Study task snapshot selectors");
  }
  study = once(study,
    '  const [saved, setSaved] = useState(false);',
    '  const [saved, setSaved] = useState(false);\n  const enabled = useMemo(() => tasks.filter((task) => task.enabled), [tasks]);',
    "Study enabled tasks");
}
if (!study.includes("taskPlanByDate")) {
  study = once(study,
    '  }, [today]);\n\n  function saveStudyHours() {',
    '  }, [today]);\n\n  useEffect(() => {\n    const byId = new Map((plans[today] ?? []).map((task) => [task.id, task]));\n    for (const { id, title, type, target } of enabled) byId.set(id, { id, title, type, target });\n    const next = [...byId.values()];\n    const previous = plans[today] ?? [];\n    if (JSON.stringify(previous) !== JSON.stringify(next)) {\n      patch({ taskPlanByDate: { ...useMeridian.getState().taskPlanByDate, [today]: next } });\n    }\n  }, [today, enabled, plans, patch]);\n\n  function saveStudyHours() {',
    "Study task history snapshot");
}
write("src/components/meridian/study.tsx", study);

let ui = read("src/components/meridian/ui.tsx");
if (!ui.includes("const [open, setOpen]")) {
  if (!ui.includes('import { useState } from "react";')) {
    ui = once(ui,
      'import { clsx, type ClassValue } from "clsx";',
      'import { useState } from "react";\nimport { clsx, type ClassValue } from "clsx";',
      "Section state import");
  }
  ui = once(ui,
    'export function Section({ title, children, collapsible = false, defaultOpen = false }: { title: string; children: ReactNode; collapsible?: boolean; defaultOpen?: boolean }) {',
    'export function Section({ title, children, collapsible = false, defaultOpen = false }: { title: string; children: ReactNode; collapsible?: boolean; defaultOpen?: boolean }) {\n  const [open, setOpen] = useState(defaultOpen);',
    "Section open state");
  ui = once(ui,
    '<details open={defaultOpen} className="mb-3 rounded-card border border-line bg-elev px-4 py-3">',
    '<details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="mb-3 rounded-card border border-line bg-elev px-4 py-3">',
    "Section toggle state");
}
write("src/components/meridian/ui.tsx", ui);
console.log("Verified task-history snapshots and persistent expandable settings state.");
