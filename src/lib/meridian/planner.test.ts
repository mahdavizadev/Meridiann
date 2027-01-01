import assert from "node:assert/strict";
import test from "node:test";
import { dayValues, fromJalali, pages, readThrough, startAt, toJalali, today, unread, upTo, upgrade } from "./planner.ts";

test("Jalali round trip", () => assert.equal(toJalali(fromJalali("1405/10/11")), "1405/10/11"));

test("1600 + 400 early over 60 days: 32 + 8, then 40", () => {
  const plan = { start: "2027-01-01", exam: "", rounds: [60], days: "", hard: 1.5, books: [
    { id: "a", name: "A", first: 1, last: 1600, skip: "", hard: false, early: false },
    { id: "b", name: "B", first: 1, last: 400, skip: "", hard: false, early: true },
  ] };
  let pos = { m: {}, e: {} };
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const t = today(plan, 0, pos, date);
    assert.deepEqual([t.main.length, t.early.length], i < 50 ? [32, 8] : [40, 0], `day ${i + 1}`);
    pos = { m: readThrough(pos.m, t.main), e: readThrough(pos.e, t.early) };
  }
  assert.equal(unread(pages(plan), pos.m).length, 0);
});

test("early pages left after the main route arrives still get finished", () => {
  const plan = { start: "2027-01-01", exam: "", rounds: [10], days: "", hard: 1.5, books: [
    { id: "a", name: "A", first: 1, last: 100, skip: "", hard: false, early: false },
    { id: "b", name: "B", first: 1, last: 100, skip: "", hard: false, early: true },
  ] };
  let pos: { m: Record<string, number>; e: Record<string, number> } = { m: { a: 100 }, e: { b: 40 } };
  for (let i = 5; i < 10; i++) {
    const t = today(plan, 0, pos, `2027-01-${String(i + 1).padStart(2, "0")}`);
    assert.ok(t.early.length > 0);
    pos = { m: readThrough(pos.m, t.main), e: readThrough(pos.e, t.early) };
  }
  assert.deepEqual(pos, { m: { a: 100, b: 100 }, e: { b: 100 } });
});

const book = (id: string) => ({ id, name: id.toUpperCase(), first: 1, last: 300, skip: "", hard: false, early: false });
const two = { start: "2027-01-01", rounds: [60], days: "", hard: 1.5, books: [book("a"), book("b")] };

test("reordering and editing books keeps the current page", () => {
  const done = { a: 120 };
  const next = (books: typeof two.books) => unread(pages({ ...two, books }), done)[0];
  assert.deepEqual([next(two.books)!.id, next(two.books)!.page], ["a", 121]);
  assert.deepEqual([next([book("c"), ...two.books])!.id, next([book("c"), ...two.books])!.page], ["c", 1]);
  const skipped = next([{ ...book("a"), skip: "1-50" }, book("b")])!;
  assert.deepEqual([skipped.id, skipped.page], ["a", 121]);
  const moved = unread(pages({ ...two, books: [book("b"), book("a")] }), done);
  assert.equal(moved.find((p) => p.id === "a")!.page, 121);
});

test("a position is set and stopped by book and page", () => {
  assert.deepEqual(startAt(two, pages(two), "b", 50), { a: 300, b: 49 });
  assert.equal(startAt(two, pages(two), "b", 999), null);
  const left = unread(pages(two), { a: 120 });
  assert.equal(upTo(two, left, "a", 100), null);
  assert.equal(upTo(two, left, "a", 999), null);
  assert.deepEqual(readThrough({ a: 120 }, upTo(two, left, "b", 5)!), { a: 300, b: 5 });
});

test("Persian digits work in dates, day values and skipped pages", () => {
  assert.equal(fromJalali("۱۴۰۵/۱۰/۱۱"), "2027-01-01");
  assert.deepEqual(dayValues("۱۴۰۵/۱۰/۱۱ ۰٫۵"), { "2027-01-01": 0.5 });
  assert.equal(pages({ ...two, books: [{ ...book("a"), skip: "۱-۱۰، ۲۰" }] }).length, 289);
});

test("positions saved by 1.1.x keep the same page", () => {
  const { id: _a, ...a } = book("a");
  const { id: _b, ...b } = book("b");
  const saved = { plan: { ...two, books: [a, b] }, round: 0, pos: { m: 350, e: 0 }, base: { m: 310, e: 0, date: "2027-01-01" } };
  const next = upgrade(saved);
  assert.deepEqual(next.pos.m, { b1: 300, b2: 50 });
  assert.deepEqual(next.base.m, { b1: 300, b2: 10 });
  assert.deepEqual(upgrade(next), next);
});
