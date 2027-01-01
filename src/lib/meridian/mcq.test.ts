import test from "node:test";
import assert from "node:assert/strict";
import { dayStartMillis, keepPool, matchBooks, needsPool } from "./mcq.ts";
import { MY_BOOKS } from "./my-books.ts";
import type { State } from "./planner.ts";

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
