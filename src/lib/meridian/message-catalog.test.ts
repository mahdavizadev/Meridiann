import test from "node:test";
import assert from "node:assert/strict";
import { LIBRARY } from "./library.ts";

test("refreshed static bank contains the complete deduplicated message collection", () => {
  assert.equal(LIBRARY.length, 510 + 57);
  assert.equal(new Set(LIBRARY.map((item) => item.id)).size, 510 + 57);
  assert.ok(LIBRARY.some((item) => item.id === "mer-0001"));
  assert.ok(LIBRARY.some((item) => item.id === "mer-q0001"));
});

test("all messages are English, categorized, and available in every phase", () => {
  assert.ok(LIBRARY.every((item) => item.text.trim().length > 0));
  assert.ok(LIBRARY.every((item) => ["tactical", "evidence", "perspective", "recovery", "humor"].includes(item.category)));
  assert.ok(LIBRARY.every((item) => item.phases.length === 0));
});
