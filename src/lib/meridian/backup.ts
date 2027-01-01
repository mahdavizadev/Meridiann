/** The full backup: the app's data plus the planner, which lives under its own storage key. */
export const PLANNER_KEY = "meridian-planner";
const FORMAT = "meridian-backup";

const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);

export function makeBackup(dataJson: string, plannerJson: string | null): string {
  let planner: unknown = null;
  try {
    planner = plannerJson ? JSON.parse(plannerJson) : null;
  } catch { /* unreadable planner: keep the raw text so nothing is lost */
    planner = plannerJson;
  }
  return JSON.stringify({ format: FORMAT, version: 2, data: JSON.parse(dataJson), planner }, null, 2);
}

function isPlanner(v: unknown): boolean {
  return isObject(v) && isObject(v.plan) && Array.isArray(v.plan.books) && isObject(v.pos) && isObject(v.base);
}

/** Reads a full backup or an old data-only one. `planner: null` means leave the planner on this device alone. */
export function readBackup(text: string): { data: string; planner: string | null } | { error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: "That file is not a readable backup." };
  }
  const full = isObject(raw) && raw.format === FORMAT;
  const data = full ? (raw as Record<string, unknown>).data : raw;
  // Guards against restoring some other JSON file over the real data.
  if (!isObject(data) || !Array.isArray(data.dailyTasks)) return { error: "That file is not a Meridian backup." };
  const planner = full ? (raw as Record<string, unknown>).planner : null;
  if (planner != null && !isPlanner(planner)) return { error: "The planner in that backup is damaged. Nothing was changed." };
  return { data: JSON.stringify(data), planner: planner == null ? null : JSON.stringify(planner) };
}
