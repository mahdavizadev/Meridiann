import test from "node:test";
import assert from "node:assert/strict";
import { goalPace } from "./goal.ts";

const g = { total: 300, days: 10, start: "2027-01-01" };
test("today's target holds while logging", () => {
  for (const n of [0, 10, 30]) assert.equal(goalPace(g, "a", { "2027-01-01": { a: n } }, "2027-01-01").target, 30);
});
test("missed work is spread over the remaining days", () => {
  assert.equal(goalPace(g, "a", { "2027-01-01": { a: 12 } }, "2027-01-02").target, 32);
});
test("stop-now projection", () => {
  assert.equal(goalPace(g, "a", { "2027-01-01": { a: 12 } }, "2027-01-01").ifStop, 32);
});
test("after the deadline everything left is due", () => {
  const p = goalPace(g, "a", {}, "2027-01-20");
  assert.deepEqual([p.daysLeft, p.target, p.ifStop], [0, 300, null]);
});
test("rest days are left out of the pace", () => {
  const r = { ...g, rest: [5] }; // 2027-01-01 is a Friday
  assert.equal(goalPace(r, "a", {}, "2027-01-01").target, 0);
  assert.equal(goalPace(r, "a", {}, "2027-01-02").target, Math.ceil(300 / 8));
});
test("status compares earlier days with the plan", () => {
  assert.equal(goalPace(g, "a", {}, "2027-01-02").status, "Behind");
  assert.equal(goalPace(g, "a", { "2027-01-01": { a: 45 } }, "2027-01-02").status, "Ahead");
});
test("ramp starts lighter and grows weekly", () => {
  const r = { total: 210, days: 14, start: "2027-01-01", ramp: 100 };
  assert.equal(goalPace(r, "a", {}, "2027-01-01").target, 10);
});
