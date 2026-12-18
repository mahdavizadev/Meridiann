import fs from "node:fs";

const source = fs.readFileSync("data/meridian-message-bank.jsonl", "utf8");
const records = source.split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
  try { return JSON.parse(line); }
  catch { throw new Error("Invalid JSONL at line " + (index + 1)); }
});
if (records.length !== 550) throw new Error("Expected 550 source records, found " + records.length);

function timeWindowFor(text) {
  const value = text.toLocaleLowerCase();
  if (/\b(tonight|at night|late at night|midnight|the night makes|the night is dark|night sky|every night|bedtime|go to bed|in bed|for the night|before you sleep|end of (the )?day|after (a )?(long|hard|difficult) day|wind(?:ing)? down|put the day down|close the day|close the book at the hour|rest for tonight)\b/.test(value)) return "evening";
  if (/\b(morning|wake up|when you wake|arise in the morning)\b/.test(value)) return "morning";
  return "";
}

const categoryMap = {
  discipline_self_command: "tactical",
  comfort_distraction_complacency: "tactical",
  tough_love_excuses: "tactical",
  responsibility_promises: "tactical",
  sacrifice_price: "tactical",
  excellence_refusing_mediocrity: "tactical",
  courage_fear: "perspective",
  ambition_greatness: "perspective",
  humility_wisdom: "perspective",
  time_mortality_urgency: "perspective",
  gratitude_perspective: "perspective",
  integrity_character: "perspective",
  self_respect_standards: "perspective",
  solitude_own_path: "perspective",
  beauty_difficulty_of_life: "recovery",
  patience_delayed_rewards: "recovery",
  hope_beginning_again: "recovery",
  resilience_after_failure: "recovery"
};
const groups = { tactical: [], evidence: [], perspective: [], recovery: [], humor: [] };
const ids = new Set();
const texts = new Set();
let originalCount = 0;
let quotationCount = 0;

for (const [index, row] of records.entries()) {
  if (!row || typeof row !== "object" || typeof row.id !== "string" || typeof row.text_en !== "string" || !row.text_en.trim()) {
    throw new Error("Message " + (index + 1) + " is missing id or English text");
  }
  if (ids.has(row.id)) throw new Error("Duplicate message id: " + row.id);
  ids.add(row.id);
  const normalized = row.text_en.toLocaleLowerCase().replace(/\s+/g, " ").trim();
  if (texts.has(normalized)) continue;
  texts.add(normalized);

  const category = categoryMap[row.category] || "perspective";
  const intensityTone = { gentle: 20, reflective: 35, inspiring: 55, fierce: 75, challenging: 90 };
  const tone = intensityTone[row.intensity] ?? 45;
  const isOriginal = String(row.originality ?? "").startsWith("original writing");
  let displayText = row.text_en.trim();
  if (!isOriginal && row.source) {
    const attribution = [row.source, row.work].filter(Boolean).join(", ");
    const uncertain = /popular|summary attribution|disputed/i.test(String(row.originality ?? ""));
    displayText += " — " + (uncertain ? "attributed to " : "") + attribution;
    if (uncertain) displayText += " (attribution uncertain)";
  }
  groups[category].push([row.id, "*", tone, displayText.length <= 105 ? 1 : 0, displayText, "", timeWindowFor(displayText)]);
  if (isOriginal) originalCount++;
  else quotationCount++;
}

const uniqueCount = Object.values(groups).reduce((sum, group) => sum + group.length, 0);
if (uniqueCount !== 510) throw new Error("Expected 510 unique entries after removing repeated quotations, found " + uniqueCount);

const rawType = 'Record<"tactical" | "evidence" | "perspective" | "recovery" | "humor", RawRow[]>';
const generatedRows = 'import type { RawRow } from "./types";\n\n' +
  "export const MOTIVATIONAL_ROWS = " + JSON.stringify(groups, null, 2) + " as unknown as " + rawType + ";\n";
fs.writeFileSync("src/lib/meridian/rows-motivational.ts", generatedRows);
let sharedTypes = fs.readFileSync("src/lib/meridian/types.ts", "utf8");
sharedTypes = replaceSourceOnce(sharedTypes,
  'export type RawRow = [string, string, number, 0 | 1, string, string?];',
  'export type RawRow = [string, string, number, 0 | 1, string, string?, ("morning" | "day" | "evening" | "")?];',
  "RawRow type");
fs.writeFileSync("src/lib/meridian/types.ts", sharedTypes);

let catalogTypes = fs.readFileSync("src/lib/meridian/catalog-types.ts", "utf8");
catalogTypes = replaceSourceOnce(catalogTypes,
  '  return rows.map(([id, phases, tone, short, text, exams]) => ({',
  '  return rows.map(([id, phases, tone, short, text, exams, timeOfDay]) => ({',
  "catalog row destructuring");
catalogTypes = replaceSourceOnce(catalogTypes,
  '  exams?: ExamId[];\n}',
  '  exams?: ExamId[];\n  timeOfDay?: "morning" | "day" | "evening";\n}',
  "LibMessage time metadata");
catalogTypes = replaceSourceOnce(catalogTypes,
  '    exams: exams\n      ? exams.split(",").filter((e): e is ExamId => EXAMS.includes(e as ExamId))\n      : undefined,',
  '    exams: exams\n      ? exams.split(",").filter((e): e is ExamId => EXAMS.includes(e as ExamId))\n      : undefined,\n    timeOfDay: timeOfDay === "morning" || timeOfDay === "day" || timeOfDay === "evening" ? timeOfDay : undefined,',
  "catalog time metadata parser");
fs.writeFileSync("src/lib/meridian/catalog-types.ts", catalogTypes);

let engine = fs.readFileSync("src/lib/meridian/engine.ts", "utf8");
engine = replaceSourceOnce(engine,
  '    if (message.exams && !message.exams.includes(input.exam)) return false;',
  '    if (message.exams && !message.exams.includes(input.exam)) return false;\n    const hour = new Date(input.now ?? Date.now()).getHours();\n    const timeOfDay = hour >= 5 && hour < 11 ? "morning" : hour >= 11 && hour < 17 ? "day" : "evening";\n    if (message.timeOfDay && message.timeOfDay !== timeOfDay) return false;',
  "time-of-day eligibility filter");
fs.writeFileSync("src/lib/meridian/engine.ts", engine);

const timingTest = `import test from "node:test";
import assert from "node:assert/strict";
import { LIBRARY } from "./library.ts";
import { pickMessage, type PickInput } from "./engine.ts";

const base: Omit<PickInput, "now" | "salt"> = {
  exam: "other",
  phase: "build",
  tone: 45,
  noNonsense: false,
  categories: { tactical: true, evidence: true, perspective: true, why: true, recovery: true, humor: true },
  history: [],
  whys: [],
  custom: [],
  hiddenIds: [],
  lastCategory: null,
  specialty: "",
  examName: "Your exam",
  daysLeft: 120,
};

test("explicit sleep and tonight messages are tagged for evening", () => {
  const bedtime = LIBRARY.find((message) => message.id === "mer-0004");
  assert.equal(bedtime?.timeOfDay, "evening");
});

test("morning selection never returns an evening-only message", () => {
  for (let seed = 0; seed < 100; seed++) {
    const now = new Date(2026, 11, 18, 7, 0, 0).getTime();
    const picked = pickMessage({ ...base, now, salt: String(seed) });
    assert.ok(picked);
    const source = LIBRARY.find((message) => message.id === picked.messageId);
    assert.notEqual(source?.timeOfDay, "evening", source?.text);
  }
});

test("evening selection never returns a morning-only message", () => {
  for (let seed = 0; seed < 100; seed++) {
    const now = new Date(2026, 11, 18, 20, 0, 0).getTime();
    const picked = pickMessage({ ...base, now, salt: String(seed) });
    assert.ok(picked);
    const source = LIBRARY.find((message) => message.id === picked.messageId);
    assert.notEqual(source?.timeOfDay, "morning", source?.text);
  }
});
`;
fs.writeFileSync("src/lib/meridian/message-timing.test.ts", timingTest);


function replaceSourceOnce(source, before, after, label) {
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error("Expected one " + label + " anchor, found " + count);
  return source.replace(before, after);
}


const generatedLibrary = [
  "/** Meridian's refreshed static message bank. User-created lines remain separate. */",
  "",
  'import { parseRows, type LibMessage } from "./catalog-types";',
  'import { MOTIVATIONAL_ROWS } from "./rows-motivational";',
  'import type { Category } from "./types";',
  'export type { LibMessage };',
  "",
  'const CATEGORIES: Exclude<Category, "why">[] = ["tactical", "evidence", "perspective", "recovery", "humor"];',
  "export const LIBRARY: LibMessage[] = CATEGORIES.flatMap((category) => parseRows(category, MOTIVATIONAL_ROWS[category]));",
  "",
  "const ids = new Set<string>();",
  "for (const message of LIBRARY) {",
  '  if (ids.has(message.id)) throw new Error("Duplicate message id " + message.id);',
  "  ids.add(message.id);",
  "}",
  'if (LIBRARY.length !== 510) throw new Error("Message library has " + LIBRARY.length + ", expected 510");',
  ""
].join("\n");
fs.writeFileSync("src/lib/meridian/library.ts", generatedLibrary);

// Meridian uses only the static bank and user-authored custom lines; remove live AI drafting.
function replaceOnce(source, before, after, label) {
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error("Expected one " + label + " anchor, found " + count);
  return source.replace(before, after);
}
let lines = fs.readFileSync("src/components/meridian/lines.tsx", "utf8");
lines = lines.replace('import { daysUntil, lastNDays, localDate } from "@/lib/meridian/dates";\n', "");
lines = lines.replace('import { draftLine } from "@/lib/meridian/generate";\n', "");
lines = lines.replace('import { CATEGORY_LABEL, effectivePhase, examLabel, type CustomLine } from "@/lib/meridian/engine";',
  'import { CATEGORY_LABEL, type CustomLine } from "@/lib/meridian/engine";');
for (const declaration of [
  '  const aiEnabled = useMeridian((s) => s.aiEnabled);\n',
  '  const patch = useMeridian((s) => s.patch);\n',
  '  const tone = useMeridian((s) => s.tone);\n',
  '  const noNonsense = useMeridian((s) => s.noNonsense);\n',
  '  const exam = useMeridian((s) => s.exam);\n',
  '  const examCustom = useMeridian((s) => s.examCustom);\n',
  '  const specialty = useMeridian((s) => s.specialty);\n',
  '  const examDate = useMeridian((s) => s.examDate);\n',
  '  const examWeek = useMeridian((s) => s.examWeek);\n',
  '  const logs = useMeridian((s) => s.logs);\n',
  '  const focus = useMeridian((s) => s.focus);\n',
  '  const [aiText, setAiText] = useState<string | null>(null);\n',
  '  const [aiError, setAiError] = useState<string | null>(null);\n',
  '  const [aiPending, setAiPending] = useState(false);\n',
  '  const lastDraft = useRef(0);\n'
]) lines = lines.replace(declaration, "");
const draftStart = lines.indexOf("  async function onDraft() {");
const draftEnd = lines.indexOf("\n\n  return (", draftStart);
if (draftStart < 0 || draftEnd < 0) throw new Error("AI draft handler not found");
lines = lines.slice(0, draftStart) + lines.slice(draftEnd + 2);
const aiSectionStart = lines.indexOf('      <section className="flex flex-col gap-3">\n        <h2 className="font-serif text-2xl tracking-tight">Draft from the log</h2>');
if (aiSectionStart < 0) throw new Error("AI draft section not found");
const aiSectionEnd = lines.indexOf("      </section>", aiSectionStart) + "      </section>".length;
if (aiSectionEnd < "      </section>".length) throw new Error("AI draft section end not found");
lines = lines.slice(0, aiSectionStart) + lines.slice(aiSectionEnd + 1);
fs.writeFileSync("src/components/meridian/lines.tsx", lines);

let store = fs.readFileSync("src/lib/meridian/store.ts", "utf8");
store = replaceOnce(store, "  aiEnabled: boolean;\n", "", "AI setting interface");
store = replaceOnce(store, "  aiEnabled: false,\n", "", "AI setting default");
fs.writeFileSync("src/lib/meridian/store.ts", store);
fs.rmSync("src/lib/meridian/generate.ts", { force: true });

console.log("Installed " + uniqueCount + " unique messages (" + originalCount + " original, " + quotationCount + " quotations); removed " + (records.length - uniqueCount) + " repeated quotation entries.");
