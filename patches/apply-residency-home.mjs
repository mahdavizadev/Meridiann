import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const write = (p, s) => fs.writeFileSync(p, s);
function once(s, from, to, label) {
  const count = s.split(from).length - 1;
  if (count !== 1) throw new Error(label + ": expected one match, found " + count);
  return s.replace(from, to);
}
let store = read("src/lib/meridian/store.ts");
store = once(store, '  exam: "usmle-step2",\n  examCustom: "",\n  specialty: "",\n  examDate: "2027-04-22",', '  exam: "other",\n  examCustom: "Residency",\n  specialty: "",\n  examDate: "2027-11-29",', "Residency defaults");
store = once(store, "      version: 3,", "      version: 4,", "persist version");
write("src/lib/meridian/store.ts", store);

let plan = read("src/lib/meridian/notification-plan.ts");
plan = once(plan, 'export const FACTORY_EXAM_DATE = "2027-04-22";\nexport const PREVIOUS_FACTORY_EXAM_DATE = "2027-05-15";', 'export const FACTORY_EXAM_DATE = "2027-11-29";\nexport const PREVIOUS_FACTORY_EXAM_DATE = "2027-05-15";\nconst LEGACY_FACTORY_EXAM_DATE = "2027-04-22";', "factory date constants");
plan = once(plan, '  if (version < 2 && stored.examDate === PREVIOUS_FACTORY_EXAM_DATE) {\n    stored.examDate = FACTORY_EXAM_DATE;\n  }', '  if (version < 2 && stored.examDate === PREVIOUS_FACTORY_EXAM_DATE) {\n    stored.examDate = LEGACY_FACTORY_EXAM_DATE;\n  }', "legacy date migration");
plan = once(plan, '  if (version < 3 && stored.windowStart === "07:00" && stored.windowEnd === "22:00") {\n    stored.windowStart = "06:00";\n    stored.windowEnd = "20:00";\n  }\n  return stored;', '  if (version < 3 && stored.windowStart === "07:00" && stored.windowEnd === "22:00") {\n    stored.windowStart = "06:00";\n    stored.windowEnd = "20:00";\n  }\n  if (version < 4 && stored.exam === "usmle-step2" && stored.examCustom === "" && stored.examDate === LEGACY_FACTORY_EXAM_DATE) {\n    stored.exam = "other";\n    stored.examCustom = "Residency";\n    stored.examDate = FACTORY_EXAM_DATE;\n  }\n  return stored;', "Residency migration");
write("src/lib/meridian/notification-plan.ts", plan);

const today = `import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { daysUntil } from "@/lib/meridian/dates";
import { CATEGORY_LABEL, PHASE_META, effectivePhase, examLabel } from "@/lib/meridian/engine";
import { useMeridian } from "@/lib/meridian/store";
import { Button, cn } from "./ui";

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function Today() {
  const now = useNow();
  const exam = useMeridian((s) => s.exam);
  const examCustom = useMeridian((s) => s.examCustom);
  const examDate = useMeridian((s) => s.examDate);
  const examWeek = useMeridian((s) => s.examWeek);
  const active = useMeridian((s) => s.active);
  const favorites = useMeridian((s) => s.favorites);
  const toggleFavorite = useMeridian((s) => s.toggleFavorite);
  const showOne = useMeridian((s) => s.showOne);
  const respond = useMeridian((s) => s.respond);
  const followUp = useMeridian((s) => s.followUp);
  const dismissFollowUp = useMeridian((s) => s.dismissFollowUp);
  const shrinkTask = useMeridian((s) => s.shrinkTask);
  const block25 = useMeridian((s) => s.block25);
  const pauseToday = useMeridian((s) => s.pauseToday);
  const pausedUntil = useMeridian((s) => s.pausedUntil);
  const snoozeUntil = useMeridian((s) => s.snoozeUntil);
  const resume = useMeridian((s) => s.resume);
  const days = now ? daysUntil(examDate, now) : null;
  const phase = days == null ? null : effectivePhase(days, examWeek);
  const name = examLabel(exam, examCustom);
  const paused = Boolean((pausedUntil && now && Date.parse(pausedUntil) > now.getTime()) || (snoozeUntil && now && Date.parse(snoozeUntil) > now.getTime()));

  function respondWith(response: "done" | "later" | "struggling") {
    void import("@/lib/meridian/native-notifications").then((mod) => mod.hapticTap(response === "done" ? "medium" : "light"));
    respond(response);
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden py-1">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium tracking-wide">{name}</p>
          <p className="mt-0.5 text-xs text-muted">{phase ? PHASE_META[phase].label : "Your preparation"}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-serif text-2xl leading-none tabular-nums">{days == null ? "—" : days > 0 ? days : days === 0 ? "0" : "—"}</p>
          <p className="mt-1 text-[11px] text-muted">{days === 0 ? "exam day" : days != null && days > 0 ? "days remaining" : "exam date passed"}</p>
        </div>
      </header>
      <section className="flex min-h-0 flex-1 flex-col justify-center">
        <div className="rise flex max-h-full flex-col justify-center rounded-card border border-line bg-elev px-5 py-6 sm:px-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{active ? CATEGORY_LABEL[active.category] : "A note for today"}</p>
            {active ? <button type="button" aria-label={favorites.includes(active.messageId) ? "Unsave line" : "Save line"} onClick={() => toggleFavorite(active.messageId)} className="press grid size-10 shrink-0 place-items-center"><Star className={cn("size-5", favorites.includes(active.messageId) ? "fill-accent text-accent" : "text-muted")} strokeWidth={1.5} /></button> : null}
          </div>
          <p className="font-serif text-3xl leading-[1.2] tracking-tight sm:text-4xl">{active?.text ?? "Your next message will appear here. Take the next step."}</p>
          {paused ? <Button className="mt-6 w-full" variant="outline" onClick={resume}>Resume</Button> : active ? <div className="mt-6 grid grid-cols-3 gap-2"><Button onClick={() => respondWith("done")}>Done</Button><Button variant="outline" onClick={() => respondWith("later")}>Later</Button><Button variant="outline" onClick={() => respondWith("struggling")}>Struggling</Button></div> : <Button className="mt-6 w-full" variant="outline" onClick={showOne}>Show a line now</Button>}
          {followUp ? <div className="mt-5 border-t border-line pt-4"><p className="text-sm leading-relaxed text-muted">{followUp.text}</p><div className="mt-3 grid grid-cols-3 gap-2"><Button variant="outline" onClick={shrinkTask}>Make smaller</Button><Button variant="outline" onClick={block25}>25-min block</Button><Button variant="ghost" onClick={dismissFollowUp}>Dismiss</Button></div><Button className="mt-2 w-full" variant="ghost" onClick={pauseToday}>Stop for tonight</Button></div> : null}
        </div>
      </section>
    </div>
  );
}
`;
write("src/components/meridian/today.tsx", today);

let app = read("src/components/meridian/app.tsx");
app = once(app, '  return (\n    <div className="safe-bottom safe-top mx-auto min-h-dvh w-full max-w-lg px-5">\n      <header className="mb-8">', '  return (\n    <div className="safe-top mx-auto flex h-dvh w-full max-w-lg flex-col overflow-hidden px-5">\n      <header className="mb-3 shrink-0">', "fixed-height app shell");
const mainStart = app.indexOf("      <main");
const mainClose = app.indexOf("      </main>", mainStart);
if (mainStart < 0 || mainClose < 0) throw new Error("Could not find app main element");
const mainOpenEnd = app.indexOf(">", mainStart) + 1;
let mainBody = app.slice(mainOpenEnd, mainClose);
mainBody = mainBody.replace(' onPlan={() => setView("plan")}', "");
const mainOpen = '      <main className={view === "today" ? "min-h-0 flex-1 overflow-hidden pb-20" : "min-h-0 flex-1 overflow-y-auto pb-20"}>';
app = app.slice(0, mainStart) + mainOpen + mainBody + app.slice(mainClose);
write("src/components/meridian/app.tsx", app);
console.log("Applied Residency defaults, safe migration, and fixed-height message-first home.");
