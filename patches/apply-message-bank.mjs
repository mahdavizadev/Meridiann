import fs from "node:fs";

const source = fs.readFileSync("data/meridian-message-bank.jsonl", "utf8");
const records = source.split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
  try { return JSON.parse(line); }
  catch { throw new Error("Invalid JSONL at line " + (index + 1)); }
});
if (records.length !== 550) throw new Error("Expected 550 source records, found " + records.length);

function timeWindowFor(text) {
  const value = text.toLocaleLowerCase();
  if (/\\b(tonight|sleep|bedtime|go to bed|in bed|for the night|end of (the )?day|after (a )?(long|hard|difficult) day|wind(?:ing)? down|put the day down|close the day|rest for tonight)\\b/.test(value)) return "evening";
  if (/\\b(each morning|every morning|this morning|start your morning|wake up|when you wake|begin your day|first thing in the morning)\\b/.test(value)) return "morning";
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
  groups[category].push([row.id, "*", tone, displayText.length <= 105 ? 1 : 0, displayText, undefined, timeWindowFor(displayText)]);
  if (isOriginal) originalCount++;
  else quotationCount++;
}

const uniqueCount = Object.values(groups).reduce((sum, group) => sum + group.length, 0);
if (uniqueCount !== 510) throw new Error("Expected 510 unique entries after removing repeated quotations, found " + uniqueCount);

const rawType = 'Record<"tactical" | "evidence" | "perspective" | "recovery" | "humor", RawRow[]>';
const generatedRows = 'import type { RawRow } from "./types";\n\n' +
  "export const MOTIVATIONAL_ROWS = " + JSON.stringify(groups, null, 2) + " as unknown as " + rawType + ";\n";
fs.writeFileSync("src/lib/meridian/rows-motivational.ts", generatedRows);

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
