import assert from "node:assert/strict";
import test from "node:test";
import { fromJalali, toJalali, today } from "./planner.ts";

test("Jalali round trip", () => assert.equal(toJalali(fromJalali("1405/10/11")), "1405/10/11"));

test("1600 + 400 early over 60 days: 32 + 8, then 40", () => {
  const plan = { start: "2027-01-01", exam: "", rounds: [60], days: "", hard: 1.5, books: [
    { name: "A", first: 1, last: 1600, skip: "", hard: false, early: false },
    { name: "B", first: 1, last: 400, skip: "", hard: false, early: true },
  ] };
  let pos = { m: 0, e: 0 };
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const t = today(plan, 0, pos, date);
    assert.deepEqual([t.m - pos.m, t.e - pos.e], i < 50 ? [32, 8] : [40, 0], `day ${i + 1}`);
    pos = { m: t.m, e: t.e };
  }
  assert.equal(pos.m, 2000);
});

test("early pages left after the main route arrives still get finished", () => {
  const plan = { start: "2027-01-01", exam: "", rounds: [10], days: "", hard: 1.5, books: [
    { name: "A", first: 1, last: 100, skip: "", hard: false, early: false },
    { name: "B", first: 1, last: 100, skip: "", hard: false, early: true },
  ] };
  let pos = { m: 100, e: 40 };
  for (let i = 5; i < 10; i++) {
    const t = today(plan, 0, pos, `2027-01-${String(i + 1).padStart(2, "0")}`);
    assert.ok(t.e > pos.e);
    pos = { m: t.m, e: t.e };
  }
  assert.deepEqual(pos, { m: 200, e: 100 });
});
