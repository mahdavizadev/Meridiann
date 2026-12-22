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
  '<div className="mt-3 divide-y divide-line">',
  '<div className="mt-4 grid grid-cols-1 gap-0 divide-y divide-line">',
  "single-column task list");
tasks = once(tasks,
  '<div key={task.id} className="flex items-center justify-between gap-3 py-3">',
  '<div key={task.id} className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4">',
  "full-width task row");
tasks = once(tasks,
  '<div className="min-w-0 flex-1">',
  '<div className="min-w-0">',
  "task title column");
tasks = once(tasks,
  '<p className={complete ? "text-muted line-through" : "text-fg"}>{task.title}</p>',
  '<p className={complete ? "break-words whitespace-normal text-muted line-through" : "break-words whitespace-normal text-fg"}>{task.title}</p>',
  "wrapping task title");
tasks = once(tasks,
  '<p className="mt-1 text-xs text-muted">Target: {task.target ?? 100}</p>',
  '<p className="mt-1 text-xs tabular-nums text-muted">Target: {task.target ?? 100}</p>',
  "task target alignment");
tasks = once(tasks,
  '<div className="flex items-center gap-2">',
  '<div className="flex shrink-0 items-center justify-end gap-2">',
  "numeric task controls");
tasks = once(tasks,
  'className="h-10 w-20 rounded-control border border-line bg-bg px-2 text-right tabular-nums outline-none"',
  'className="h-11 w-24 rounded-control border border-line bg-bg px-3 text-right tabular-nums outline-none"',
  "numeric task input size");
write("src/components/meridian/tasks.tsx", tasks);

let study = read("src/components/meridian/study.tsx");
study = once(study,
  '  const [questions, setQuestions] = useState("");\n  const [correct, setCorrect] = useState("");\n  const [topics, setTopics] = useState("");\n',
  "",
  "remove unrelated daily log state");
study = once(study,
  '    setQuestions(existing ? String(existing.questions) : "");\n    setCorrect(existing ? String(existing.correct) : "");\n    setTopics(existing ? existing.topics.join(", ") : "");\n',
  "",
  "remove unrelated daily log hydration");
const oldSave = `  function saveStudyLog() {
    const h = hours.trim() === "" ? 0 : Number(hours);
    const q = questions.trim() === "" ? 0 : Number(questions);
    const c = correct.trim() === "" ? 0 : Number(correct);
    if (!Number.isFinite(h) || h < 0 || h > 18) { setError("Hours should be between 0 and 18."); setSaved(false); return; }
    if (!Number.isInteger(q) || q < 0 || q > 5000) { setError("Questions should be a whole number up to 5,000."); setSaved(false); return; }
    if (!Number.isInteger(c) || c < 0 || c > q) { setError("Correct answers cannot exceed the questions you did."); setSaved(false); return; }
    if (h === 0 && q === 0 && !topics.trim()) { setError("Add your study hours, questions, or a topic."); setSaved(false); return; }
    saveLog({ date: today, hours: Math.round(h * 10) / 10, questions: q, correct: c, topics: topics.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 8) });
    setError(null); setSaved(true);
  }`;
const newSave = `  function saveStudyLog() {
    const h = hours.trim() === "" ? 0 : Number(hours);
    if (!Number.isFinite(h) || h < 0 || h > 18) { setError("Hours should be between 0 and 18."); setSaved(false); return; }
    const existing = logs.find((item) => item.date === today);
    saveLog({ date: today, hours: Math.round(h * 10) / 10, questions: existing?.questions ?? 0, correct: existing?.correct ?? 0, topics: existing?.topics ?? [] });
    setError(null); setSaved(true);
  }`;
study = once(study, oldSave, newSave, "hours-only save handler");
const start = study.indexOf('      <Section title="Daily study log">');
if (start < 0) throw new Error("Daily study log section start not found");
const endMarker = "      </Section>";
const end = study.indexOf(endMarker, start);
if (end < 0 || study.indexOf(endMarker, end + endMarker.length) < 0) throw new Error("Daily study log section boundary not found");
const section = `      <Section title="Study hours today">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
          <Field label="Hours studied" type="number" min="0" max="18" step="0.1" inputMode="decimal" value={hours} onChange={(event) => { setHours(event.target.value); setSaved(false); }} placeholder="0.0" />
          <Button className="h-11 min-w-24" onClick={saveStudyLog}>Save</Button>
        </div>
        {error ? <p className="text-sm text-warn">{error}</p> : null}
        {saved ? <p className="text-sm text-muted">Study hours saved.</p> : null}
      </Section>`;
study = study.slice(0, start) + section + study.slice(end + endMarker.length);
write("src/components/meridian/study.tsx", study);
console.log("Applied one-task-per-row layout and simplified, aligned study-hours entry.");
