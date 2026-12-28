import type { Category, ExamId, Phase, RawRow } from "./types";

export interface LibMessage {
  id: string;
  text: string;
  category: Exclude<Category, "why">;
  phases: Phase[];
  tone: number;
  short: boolean;
  exams?: ExamId[];
  timeOfDay?: "morning" | "day" | "evening" | "night" | "anytime";
}

const PHASES: Phase[] = ["build", "consolidate", "simulation", "final"];
const EXAMS: ExamId[] = [
  "usmle-step1",
  "usmle-step2",
  "usmle-step3",
  "plab",
  "neet-pg",
  "mrcp",
  "other",
];

export function parseRows(
  category: Exclude<Category, "why">,
  rows: RawRow[],
): LibMessage[] {
  return rows.map(([id, phases, tone, short, text, exams, timeOfDay]) => ({
    id,
    text,
    category,
    phases:
      phases === "*"
        ? []
        : phases.split(",").filter((p): p is Phase => PHASES.includes(p as Phase)),
    tone,
    short: short === 1,
    exams: exams
      ? exams.split(",").filter((e): e is ExamId => EXAMS.includes(e as ExamId))
      : undefined,
    timeOfDay: timeOfDay === "morning" || timeOfDay === "day" || timeOfDay === "evening" || timeOfDay === "night" || timeOfDay === "anytime" ? timeOfDay : "anytime",
  }));
}
