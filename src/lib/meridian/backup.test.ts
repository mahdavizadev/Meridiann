import assert from "node:assert/strict";
import { test } from "node:test";
import { makeBackup, readBackup } from "./backup.ts";

const data = JSON.stringify({ examDate: "2027-11-29", dailyTasks: [], taskProgressByDate: { "2027-01-01": { mcq: 40 } } });
const planner = JSON.stringify({ plan: { books: [{ id: "b1" }] }, round: 1, pos: { m: { b1: 50 }, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" } });

test("full backup keeps data and planner", () => {
  const out = readBackup(makeBackup(data, planner));
  assert.ok("data" in out);
  assert.deepEqual(JSON.parse(out.data), JSON.parse(data));
  assert.deepEqual(JSON.parse(out.planner!), JSON.parse(planner));
});

test("old data-only backup leaves the planner alone", () => {
  const out = readBackup(data);
  assert.ok("data" in out);
  assert.equal(out.planner, null);
});

test("wrong or damaged files are refused", () => {
  for (const bad of ["{", "{}", JSON.stringify({ format: "meridian-messages", custom: [] }), makeBackup(data, '{"plan":1}')]) {
    assert.ok("error" in readBackup(bad), bad);
  }
});
