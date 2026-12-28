import test from "node:test";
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

test("reviewed messages carry explicit timing tags", () => {
  assert.equal(LIBRARY.find((message) => message.id === "mer-0004")?.timeOfDay, "night");
  assert.equal(LIBRARY.find((message) => message.id === "mer-0002")?.timeOfDay, "morning");
  assert.equal(LIBRARY.find((message) => message.id === "mer-0042")?.timeOfDay, "day");
  assert.equal(LIBRARY.find((message) => message.id === "mer-0045")?.timeOfDay, "evening");
  assert.ok(LIBRARY.every((message) => ["morning", "day", "evening", "night", "anytime"].includes(message.timeOfDay ?? "")));
});

for (const [hour, period] of [[7, "morning"], [13, "day"], [19, "evening"], [23, "night"]] as const) {
  test("selection at " + hour + ":00 excludes messages for other times", () => {
    for (let seed = 0; seed < 100; seed++) {
      const now = new Date(2026, 11, 18, hour, 0, 0).getTime();
      const picked = pickMessage({ ...base, now, salt: String(seed) });
      assert.ok(picked);
      const source = LIBRARY.find((message) => message.id === picked.messageId);
      assert.ok(source);
      assert.ok(source.timeOfDay === "anytime" || source.timeOfDay === period, source.text);
    }
  });
}
