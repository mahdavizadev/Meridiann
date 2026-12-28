/**
 * Which lines fire, and when.
 * The schedule is computed up front so Android can hand it to AlarmManager.
 * Nothing here talks to the system; the native bridge does that.
 */

import { addDays, daysUntil, localDate } from "./dates";
import { effectivePhase, examLabel, momentumFor, pickMessage } from "./engine";
import { daySlots } from "./schedule";
import type { CustomLine, WhyItem } from "./engine";
import type { Category, ExamId, ScheduleMode } from "./types";

export const HORIZON_DAYS = 21;
const PLAN_KEY = "meridian-plan";

export interface PlanSource {
  exam: ExamId;
  examCustom: string;
  specialty: string;
  examDate: string;
  tone: number;
  noNonsense: boolean;
  morningNotificationEnabled?: boolean;
  morningNotificationTime?: string;
  perDay: number;
  windowStart: string;
  windowEnd: string;
  scheduleMode: ScheduleMode;
  fixedTimes: string[];
  pausedUntil: string | null;
  snoozeUntil: string | null;
  examWeek: boolean;
  categories: Record<Category, boolean>;
  whys: WhyItem[];
  custom: CustomLine[];
  hiddenIds: string[];
  history: { id: string; at: string }[];
  salt: string;
  lastCategory: Category | null;
  checkIns?: { at: string; response: "done" | "later" | "struggling" }[];
}

export interface PlannedNote {
  id: number;
  slotId: string;
  at: string;
  messageId: string;
  text: string;
  category: Category;
  kind: "slot" | "snooze";
}

const CATEGORY_SET = new Set<Category>([
  "tactical",
  "evidence",
  "perspective",
  "why",
  "recovery",
  "humor",
]);

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && CATEGORY_SET.has(value as Category);
}

/** Stable 31-bit id. AlarmManager requires a Java int, and the same slot must not fork a second alarm. */
export function notificationId(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 2147483646) + 1;
}

function claimId(key: string, used: Set<number>): number {
  let n = 0;
  let id = notificationId(key);
  while (used.has(id)) {
    n += 1;
    id = notificationId(`${key}#${n}`);
  }
  used.add(id);
  return id;
}

export function buildNotificationPlan(data: PlanSource, now: Date, horizonDays = HORIZON_DAYS): PlannedNote[] {
  const nowMs = now.getTime();
  const pauseAt = data.pausedUntil ? Date.parse(data.pausedUntil) : Number.NaN;
  const snoozeAt = data.snoozeUntil ? Date.parse(data.snoozeUntil) : Number.NaN;
  const paused = Number.isFinite(pauseAt) && pauseAt > nowMs;
  const snoozed = Number.isFinite(snoozeAt) && snoozeAt > nowMs;
  const history = data.history.map((entry) => ({ id: entry.id, at: entry.at }));
  let lastCategory = data.lastCategory;
  const notes: PlannedNote[] = [];
  const used = new Set<number>();

  const push = (kind: "slot" | "snooze", slotId: string, at: Date) => {
    const daysLeft = daysUntil(data.examDate, at);
    const picked = pickMessage({
      exam: data.exam,
      phase: effectivePhase(daysLeft, data.examWeek),
      tone: data.tone,
      noNonsense: data.noNonsense,
      categories: data.categories,
      history,
      whys: data.whys,
      custom: data.custom,
      hiddenIds: data.hiddenIds,
      lastCategory,
      checkIns: data.checkIns,
      specialty: data.specialty,
      examName: examLabel(data.exam, data.examCustom),
      daysLeft,
      now: at.getTime(),
      salt: data.salt,
    });
    if (!picked) return;
    history.push({ id: picked.messageId, at: at.toISOString() });
    lastCategory = picked.category;
    notes.push({
      id: claimId(`${kind}:${slotId}`, used),
      slotId,
      at: at.toISOString(),
      messageId: picked.messageId,
      text: picked.text,
      category: picked.category,
      kind,
    });
  };

  if (snoozed) push("snooze", `snooze:${data.snoozeUntil}`, new Date(snoozeAt));

  const today = localDate(now);
  for (let offset = 0; offset <= horizonDays; offset++) {
    const dateKey = addDays(today, offset);
    const [year, month, day] = dateKey.split("-").map(Number);
    const date = new Date(year || 1970, (month || 1) - 1, day || 1, 12, 0, 0, 0);
    const morningTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(data.morningNotificationTime ?? "06:10") ? (data.morningNotificationTime ?? "06:10") : "06:10";
    const [morningHour, morningMinute] = morningTime.split(":").map(Number);
    const morningAt = new Date(year || 1970, (month || 1) - 1, day || 1, morningHour, morningMinute, 0, 0);
    if (data.morningNotificationEnabled === true && morningAt.getTime() > nowMs + 15000 && !(paused && morningAt.getTime() < pauseAt)) push("slot", "morning:" + dateKey + ":" + morningTime, morningAt);
    const slots = daySlots({
      date,
      perDay: data.perDay,
      start: data.windowStart,
      end: data.windowEnd,
      mode: data.scheduleMode,
      fixedTimes: data.fixedTimes,
      salt: data.salt,
      examWeek: data.examWeek,
    });
    for (const slot of slots) {
      if (slot.at.getTime() <= nowMs + 15000) continue;
      if (paused && slot.at.getTime() < pauseAt) continue;
      if (snoozed && slot.at.getTime() <= snoozeAt) continue;
      push("slot", slot.id, slot.at);
    }
  }

  return notes;
}

/** Settings that change when the next alarms should exist. History is intentionally absent. */
export function planSignature(data: PlanSource): string {
  return JSON.stringify({
    exam: data.exam,
    examCustom: data.examCustom,
    specialty: data.specialty,
    examDate: data.examDate,
    tone: data.tone,
    noNonsense: data.noNonsense,
    perDay: data.perDay,
    morningNotificationEnabled: data.morningNotificationEnabled === true,
    morningNotificationTime: data.morningNotificationTime ?? "06:10",
    windowStart: data.windowStart,
    windowEnd: data.windowEnd,
    scheduleMode: data.scheduleMode,
    fixedTimes: data.fixedTimes,
    pausedUntil: data.pausedUntil,
    snoozeUntil: data.snoozeUntil,
    examWeek: data.examWeek,
    categories: data.categories,
    whys: data.whys.map((item) => [item.id, item.text]),
    custom: data.custom.map((item) => [item.id, item.text, item.category, item.tone, item.short, item.phases]),
    hiddenIds: data.hiddenIds,
    salt: data.salt,
    momentum: momentumFor(data.checkIns, Date.now()),
  });
}

function asNote(value: unknown): PlannedNote | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<PlannedNote>;
  if (typeof row.id !== "number" || typeof row.slotId !== "string" || typeof row.at !== "string") return null;
  if (typeof row.messageId !== "string" || typeof row.text !== "string" || !isCategory(row.category)) return null;
  if (row.kind !== "slot" && row.kind !== "snooze") return null;
  return {
    id: row.id,
    slotId: row.slotId,
    at: row.at,
    messageId: row.messageId,
    text: row.text,
    category: row.category,
    kind: row.kind,
  };
}

export function loadPlan(): PlannedNote[] {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(asNote).filter((item): item is PlannedNote => item !== null);
  } catch {
    return [];
  }
}

export function findPlanned(slotId: string): PlannedNote | null {
  return loadPlan().find((item) => item.slotId === slotId) ?? null;
}

/** Keep recently chosen lines so a notification and the card still match after the slot time has passed. */
export function storePlan(next: PlannedNote[], now = Date.now()): void {
  try {
    const cutoff = now - 2 * 86400000;
    const bySlot = new Map<string, PlannedNote>();
    for (const item of loadPlan()) {
      if (Date.parse(item.at) > cutoff) bySlot.set(item.slotId, item);
    }
    for (const item of next) bySlot.set(item.slotId, item);
    const merged = [...bySlot.values()].sort((a, b) => (a.at < b.at ? -1 : 1));
    localStorage.setItem(PLAN_KEY, JSON.stringify(merged));
  } catch {
    /* private mode or a server render */
  }
}

export const FACTORY_EXAM_DATE = "2027-11-29";
export const PREVIOUS_FACTORY_EXAM_DATE = "2027-05-15";
const LEGACY_FACTORY_EXAM_DATE = "2027-04-22";

/** One-time move off the old placeholder date. Any other saved date is left alone. */
export function migratePersisted(persisted: unknown, version: number): Record<string, unknown> {
  const stored =
    persisted && typeof persisted === "object" ? { ...(persisted as Record<string, unknown>) } : {};
  if (version < 2 && stored.examDate === PREVIOUS_FACTORY_EXAM_DATE) {
    stored.examDate = LEGACY_FACTORY_EXAM_DATE;
  }
  if (version < 3 && stored.windowStart === "07:00" && stored.windowEnd === "22:00") {
    stored.windowStart = "06:00";
    stored.windowEnd = "20:00";
  }
  if (version < 4 && stored.exam === "usmle-step2" && stored.examCustom === "" && stored.examDate === LEGACY_FACTORY_EXAM_DATE) {
    stored.exam = "other";
    stored.examCustom = "Residency";
    stored.examDate = FACTORY_EXAM_DATE;
  }
  return stored;
}
