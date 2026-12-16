import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const write = (p, s) => fs.writeFileSync(p, s);
function replaceOnce(s, a, b, label) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error("Expected one " + label + " anchor, found " + n);
  return s.replace(a, b);
}

let store = read("src/lib/meridian/store.ts");
store = replaceOnce(store, "  streakEnabled: boolean;\n  perDay: number;",
  "  streakEnabled: boolean;\n  showFocus: boolean;\n  showLog: boolean;\n  morningNotificationEnabled: boolean;\n  morningNotificationTime: string;\n  perDay: number;", "store interface");
store = replaceOnce(store, "  streakEnabled: false,\n  perDay: 4,",
  "  streakEnabled: false,\n  showFocus: false,\n  showLog: false,\n  morningNotificationEnabled: true,\n  morningNotificationTime: \"06:10\",\n  perDay: 4,", "store defaults");
write("src/lib/meridian/store.ts", store);

let plan = read("src/lib/meridian/notification-plan.ts");
plan = replaceOnce(plan, "  noNonsense: boolean;\n  perDay: number;",
  "  noNonsense: boolean;\n  morningNotificationEnabled?: boolean;\n  morningNotificationTime?: string;\n  perDay: number;", "PlanSource fields");
plan = replaceOnce(plan,
  "    const date = new Date(year || 1970, (month || 1) - 1, day || 1, 12, 0, 0, 0);\n    const slots = daySlots({",
  "    const date = new Date(year || 1970, (month || 1) - 1, day || 1, 12, 0, 0, 0);\n" +
  "    const morningTime = /^([01]\\d|2[0-3]):[0-5]\\d$/.test(data.morningNotificationTime ?? \"06:10\") ? (data.morningNotificationTime ?? \"06:10\") : \"06:10\";\n" +
  "    const [morningHour, morningMinute] = morningTime.split(\":\").map(Number);\n" +
  "    const morningAt = new Date(year || 1970, (month || 1) - 1, day || 1, morningHour, morningMinute, 0, 0);\n" +
  "    if (data.morningNotificationEnabled !== false && morningAt.getTime() > nowMs + 15000 && !(paused && morningAt.getTime() < pauseAt)) push(\"slot\", \"morning:\" + dateKey + \":\" + morningTime, morningAt);\n" +
  "    const slots = daySlots({", "morning schedule");
plan = replaceOnce(plan, "    noNonsense: data.noNonsense,\n    perDay: data.perDay,\n    windowStart: data.windowStart,",
  "    noNonsense: data.noNonsense,\n    perDay: data.perDay,\n    morningNotificationEnabled: data.morningNotificationEnabled !== false,\n    morningNotificationTime: data.morningNotificationTime ?? \"06:10\",\n    windowStart: data.windowStart,", "plan signature");
write("src/lib/meridian/notification-plan.ts", plan);

let settings = read("src/components/meridian/plan.tsx");
settings = replaceOnce(settings,
  "  const streakEnabled = useMeridian((s) => s.streakEnabled);\n  const perDay = useMeridian((s) => s.perDay);",
  "  const streakEnabled = useMeridian((s) => s.streakEnabled);\n  const showFocus = useMeridian((s) => s.showFocus);\n  const showLog = useMeridian((s) => s.showLog);\n  const morningNotificationEnabled = useMeridian((s) => s.morningNotificationEnabled);\n  const morningNotificationTime = useMeridian((s) => s.morningNotificationTime);\n  const perDay = useMeridian((s) => s.perDay);", "Plan selectors");
settings = replaceOnce(settings, '      <Section title="Tone">',
  '      <Section title="Home screen">\n' +
  '        <Toggle label="Show Today’s focus" hint="Show your daily priorities on the Today screen." checked={showFocus} onCheckedChange={(value) => patch({ showFocus: value })} />\n' +
  '        <Toggle label="Show study log" hint="Show hours, questions, accuracy, and weak topics on the Today screen." checked={showLog} onCheckedChange={(value) => patch({ showLog: value })} />\n' +
  '      </Section>\n\n      <Section title="Tone">', "Home screen settings");
settings = replaceOnce(settings, '      <Section title="Notifications">',
  '      <Section title="Notifications">\n' +
  '        <Toggle label="Morning message" hint="Send one extra message before your study day begins." checked={morningNotificationEnabled} onCheckedChange={(value) => patch({ morningNotificationEnabled: value })} />\n' +
  '        {morningNotificationEnabled ? <Field label="Morning message time" type="time" value={morningNotificationTime} onChange={(event) => patch({ morningNotificationTime: event.target.value })} /> : null}', "Morning settings");
write("src/components/meridian/plan.tsx", settings);

let today = read("src/components/meridian/today.tsx");
today = replaceOnce(today,
  'import { CATEGORY_LABEL, PHASE_META, effectivePhase, examLabel, phaseFor } from "@/lib/meridian/engine";',
  'import { CATEGORY_LABEL, PHASE_META, effectivePhase, examLabel } from "@/lib/meridian/engine";', "Today import");
today = replaceOnce(today,
  "  const streakEnabled = useMeridian((s) => s.streakEnabled);\n  const streak = useMeridian((s) => s.streak);",
  "  const streakEnabled = useMeridian((s) => s.streakEnabled);\n  const streak = useMeridian((s) => s.streak);\n  const showFocus = useMeridian((s) => s.showFocus);\n  const showLog = useMeridian((s) => s.showLog);", "Today selectors");
today = replaceOnce(today, "  const naturalPhase = days == null ? null : phaseFor(days);\n", "", "naturalPhase");
today = today.replace('    <div className="flex flex-col gap-10">', '    <div className="flex flex-col gap-6">');

const setupStart = today.indexOf("      {!setupDismissed ? (");
const dailyStart = today.indexOf("      <DailyChecklist />", setupStart);
const countdownStart = today.indexOf('      <section>\n        <p className="text-sm text-muted">{phase ? PHASE_META[phase].label : "Today"}</p>', dailyStart);
const heroStart = today.indexOf('      <section className="rise rounded-card bg-elev p-5">', countdownStart);
const focusStart = today.indexOf('      <section className="flex flex-col gap-3">\n        <h2 className="font-serif text-2xl tracking-tight">Today\'s focus</h2>', heroStart);
if ([setupStart, dailyStart, countdownStart, heroStart, focusStart].some((i) => i < 0)) throw new Error("Today sections not found");
const setupBlock = today.slice(setupStart, dailyStart);
const heroEnd = today.lastIndexOf("      </section>", focusStart);
if (heroEnd < heroStart) throw new Error("Message spotlight end not found");
const heroBlock = today.slice(heroStart, heroEnd + "      </section>".length)
  .replace("bg-elev p-5", "bg-elev p-6")
  .replace("font-serif text-2xl leading-snug tracking-tight", "font-serif text-4xl leading-[1.16] tracking-tight");
const countdown =
  '      <section className="flex items-center justify-between gap-3">\n' +
  '        <div className="min-w-0">\n' +
  '          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{phase ? PHASE_META[phase].label : "Today"}</p>\n' +
  '          <p className="mt-1 text-sm text-muted">\n' +
  '            {days == null ? "Exam date not set" : days > 0 ? days + " days until " + name : days === 0 ? name + " · Exam day" : name + " · Date passed"}\n' +
  '          </p>\n' +
  '        </div>\n' +
  '        {streakEnabled && streak > 0 ? (\n' +
  '          <p className="shrink-0 text-xs text-muted">{streak} day{streak === 1 ? "" : "s"} logged</p>\n' +
  '        ) : null}\n' +
  '      </section>\n\n';
today = today.slice(0, setupStart) + countdown + heroBlock + "\n\n" + setupBlock + "      <DailyChecklist />" + today.slice(focusStart);

const focusStartAfter = today.lastIndexOf('      <section className="flex flex-col gap-3">', today.indexOf("Today's focus"));
const logStart = today.indexOf('      <section className="flex flex-col gap-3">\n        <h2 className="font-serif text-2xl tracking-tight">Log</h2>', focusStartAfter);
const weekStart = today.indexOf('      <section>\n        <h2 className="mb-2 font-serif text-2xl tracking-tight">This week</h2>', logStart);
if (logStart < 0 || weekStart < 0) throw new Error("Focus/log sections not found");
const focusBlock = today.slice(focusStartAfter, logStart).trimEnd();
const logBlock = today.slice(logStart, weekStart).trimEnd();
today = today.slice(0, focusStartAfter) + "      {showFocus ? (\n" + focusBlock + "\n      ) : null}\n\n" +
  "      {showLog ? (\n" + logBlock + "\n      ) : null}\n\n" + today.slice(weekStart);
write("src/components/meridian/today.tsx", today);
console.log("Applied Meridian home screen, optional sections, and morning notification changes.");
