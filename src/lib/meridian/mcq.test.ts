import test from "node:test";
import assert from "node:assert/strict";
import { dayStartMillis, keepCounts, keepPool, matchBooks, mcqToday, needsPool } from "./mcq.ts";
import { MY_BOOKS } from "./my-books.ts";
import { readAhead, setReading, type State } from "./planner.ts";

test("a study day starts at the chosen local time", () => {
  assert.equal(dayStartMillis("2027-01-02"), new Date(2027, 0, 2, 3, 0).getTime());
  assert.equal(dayStartMillis("2027-01-02", "05:30"), new Date(2027, 0, 2, 5, 30).getTime());
});

test("MCQ books match by name, by volumes, or by own choice", () => {
  assert.deepEqual(matchBooks("قلب", MY_BOOKS), ["my-2"]);
  assert.deepEqual(matchBooks("زنان ۱", MY_BOOKS), ["my-8"]);
  assert.deepEqual(matchBooks("اطفال", MY_BOOKS), ["my-10", "my-11", "my-12"]);
  assert.deepEqual(matchBooks("ent", MY_BOOKS), ["my-23"]);
  assert.deepEqual(matchBooks("Cardiology", MY_BOOKS), []);
  assert.deepEqual(matchBooks("Cardiology", MY_BOOKS, { Cardiology: ["my-2", "gone"] }), ["my-2"]);
  assert.deepEqual(matchBooks("قلب", MY_BOOKS, { "قلب": [] }), []);
});

test("a round's question count is saved once, and dropped if the round is taken back", () => {
  const state = (round: number, mcq?: State["mcq"]) => ({ round, mcq, plan: { rounds: [52, 31, 27], final: 7 } }) as unknown as State;
  const book = (pool: number) => [{ name: "قلب", total: 900, starred: 50, unstudied: 10, pool, seen_since: 0 }];
  assert.equal(needsPool(state(0)), false);
  assert.equal(needsPool(state(3)), false);
  const first = keepPool(state(1), book(60), "2027-02-23");
  assert.deepEqual(first.mcq?.pool?.[1], { date: "2027-02-23", books: { "قلب": 60 } });
  assert.equal(keepPool(first, book(40), "2027-02-24"), first);
  assert.deepEqual(keepPool({ ...first, round: 0 }, [], "2027-02-24").mcq?.pool, {});
  const empty = state(1);
  assert.equal(keepPool(empty, [], "2027-02-23"), empty);
});

test("reading ahead keeps other books, and MCQs follow pages read", () => {
  const plan = { start: "2027-01-02", rounds: [10], days: "", hard: 1.5, marks: {},
    books: ["A", "B", "C"].map((name) => ({ id: name, name, first: 1, last: 100, skip: "", hard: false, early: false })) };
  const empty = { m: {}, e: {} };
  const s: State = { plan, round: 0, pos: empty, base: { ...empty, date: "2027-01-02" } };
  const day = "2027-01-02";
  const ahead = readAhead(s, day, "C", 50)!;
  assert.deepEqual(ahead.pos.m, { C: 50 });
  assert.equal(readAhead(ahead, day, "C", 40), null);
  const ticked = setReading(ahead, "main-book", day, true);
  assert.equal(ticked.pos.m.C, 50);
  assert.equal(ticked.pos.m.B, undefined);
  assert.deepEqual(setReading(ticked, "main-book", day, false).pos.m, { C: 50 });

  // 100 questions, 20 already answered: 80 over 100 unread pages.
  const book = (unstudied: number, seen_since: number) => [{ name: "C", total: 100, starred: 0, unstudied, pool: unstudied, seen_since }];
  const first = keepCounts(s, book(80, 0), {}, day);
  const read = readAhead(first, day, "C", 50)!;
  assert.deepEqual(mcqToday(read, day), { target: 40, done: 0, detail: "C 40" });
  assert.deepEqual(mcqToday(keepCounts(read, book(70, 10), {}, day), day), { target: 40, done: 10, detail: "C 30" });
  // Not answered: still owed the next day. Answered early: nothing owed.
  assert.equal(mcqToday(read, "2027-01-03")?.target, 40);
  assert.equal(mcqToday(keepCounts(read, book(20, 60), {}, day), day)?.detail, "");
});
