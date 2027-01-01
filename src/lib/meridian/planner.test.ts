import { available, entered, logTime, pageMinutes, rate, timePlan } from "./time.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { progress } from "./progress.ts";
import { reading, setReading, dayValues, markValues, studyDay, fromJalali, earlierDays, extendRound, logDay, paceDays, record, setPosition, undo, pages, readThrough, startAt, toJalali, today, unread, upTo, upgrade, isFinal, roundCount, roundDates } from "./planner.ts";
import { EXAM_DATE, startOver } from "./new-plan.ts";
import { MY_BOOKS } from "./my-books.ts";
import { taskDay, tasksFor, upgradeTasks } from "./day-tasks.ts";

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

test("old day lines become marks; unmarked days stay whole", () => {
  const old = { plan: { ...two, days: "1405/10/12 0.5\n1405/10/13 0" }, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" } };
  const { plan } = upgrade(old);
  assert.deepEqual(markValues(plan), { "2027-01-02": 0.5, "2027-01-03": 0 });
  assert.equal(today(plan, 0, { m: {}, e: {} }, "2027-01-03").main.length, 0);
  assert.equal(today(plan, 0, { m: {}, e: {} }, "2027-01-01").daysLeft, 58.5); // rounds end on fixed dates
});

test("early reading can be switched per round", () => {
  const plan = { ...two, rounds: [60, 40], books: [book("a"), { ...book("b"), early: true }] };
  const early = (p: typeof plan & { earlyOn?: boolean[] }, round: number) => today(p, round, { m: {}, e: {} }, "2027-01-01").early.length > 0;
  assert.deepEqual([early(plan, 0), early(plan, 1)], [true, false]);
  assert.deepEqual([early({ ...plan, earlyOn: [false, true] }, 0), early({ ...plan, earlyOn: [false, true] }, 1)], [false, true]);
});

test("the study day starts at the chosen time", () => {
  const at = (h: number, m: number) => new Date(2027, 0, 2, h, m);
  assert.equal(studyDay(at(2, 59)), "2027-01-01");
  assert.equal(studyDay(at(3, 0)), "2027-01-02");
  assert.equal(studyDay(at(4, 29), "04:30"), "2027-01-01");
  assert.equal(studyDay(at(0, 0), "00:00"), "2027-01-02");
});

test("task amounts follow the study day; Exam shows on mock days only", () => {
  const tasks = upgradeTasks([{ id: "mcq", title: "MCQ", enabled: true, type: "checkbox", target: 100 }]);
  const plan = { start: "2027-01-01", rounds: [10], days: "", hard: 1.5, books: [], marks: {
    "2027-01-02": { v: 0.5 as const, mock: false }, "2027-01-03": { v: 0 as const, mock: true } } };
  const on = (date: string) => tasksFor(tasks, { plan, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date } }, date).map((t) => [t.id, t.target]);
  assert.deepEqual(on("2027-01-01"), [["mcq", 50]]);
  assert.deepEqual(on("2027-01-02"), [["mcq", 25]]);
  assert.deepEqual(on("2027-01-03"), [["exam", undefined]]);
});

test("old task lists are upgraded once and keep every task", () => {
  const once = upgradeTasks([
    { id: "anki-due", title: "Anki – Due", enabled: true, type: "checkbox" },
    { id: "rapid-review", title: "Rapid Review", enabled: true, type: "numeric", target: 35 },
  ]);
  assert.deepEqual(once.map((t) => [t.id, t.title, t.target]), [["main-book", "Main book", undefined], ["early-reading", "Early reading", undefined], ["anki-due", "Anki – Due", undefined], ["rapid-review", "Rapid Review Sheet", 35], ["exam", "Exam", undefined]]);
  assert.equal(upgradeTasks(once), once);
});

test("the task day changes at the chosen day start, not at midnight", () => {
  const plan = { dayStart: "03:00" } as Parameters<typeof taskDay>[0];
  assert.equal(taskDay(plan, new Date(2027, 0, 2, 2, 59)), "2027-01-01");
  assert.equal(taskDay(plan, new Date(2027, 0, 2, 3, 0)), "2027-01-02");
  assert.equal(taskDay({ ...plan, dayStart: undefined }, new Date(2027, 0, 2, 1, 0)), "2027-01-01");
});

test("reading tasks take today's range from the book plan and can be ticked and unticked", () => {
  const plan = { start: "2027-01-01", rounds: [10], days: "", hard: 1.5, books: [{ id: "a", name: "A", first: 1, last: 100, skip: "", hard: false, early: false }] };
  const s = { plan, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" } };
  const tasks = upgradeTasks([{ id: "main-book", title: "Main book", enabled: false, type: "checkbox" }]);
  assert.deepEqual(tasksFor(tasks, s, "2027-01-01").map((t) => [t.id, t.enabled, t.target, t.detail]), [["main-book", true, 10, "A 1–10"]]);
  const done = setReading(s, "main-book", "2027-01-01", true);
  assert.equal(reading(done, "main-book", "2027-01-01").read, 10);
  assert.equal(reading(setReading(done, "main-book", "2027-01-01", false), "main-book", "2027-01-01").read, 0);
});

test("time: guess first, then the average of the last 7 entries per book and round", () => {
  let s = { plan: { books: [], start: "2027-01-01", rounds: [10], days: "", hard: 1.5 }, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" } } as Parameters<typeof logTime>[0];
  assert.equal(rate(s, "main-book", "b1"), 60 / 35);
  assert.equal(rate({ ...s, round: 1 }, "main-book", "b1"), 1.5);
  assert.equal(rate({ ...s, round: 3 }, "early-reading", "b1"), 1.2);
  assert.equal(rate(s, "mcq"), 1 / 3);
  assert.equal(rate({ ...s, plan: { ...s.plan, speeds: { "main-book:later": 3 } }, round: 2 }, "main-book", "b1"), 3);
  for (let i = 1; i <= 8; i++) s = logTime(s, "mcq", `2027-01-0${i}`, i === 1 ? 1000 : 30, { "": 10 });
  assert.equal(rate(s, "mcq"), 3); // the first, slow day is the eighth back
  s = logTime(s, "mcq", "2027-01-08", 100, { "": 10 }); // a correction replaces the day
  assert.equal(entered(s, "mcq", "2027-01-08"), 100);
  s = logTime(s, "main-book", "2027-01-01", 60, { b1: 10, b2: 10 });
  assert.equal(rate(s, "main-book", "b2"), 3);
  assert.equal(rate(s, "main-book", "b3"), 3); // a new book takes the pace of the others
  assert.equal(entered(s, "main-book", "2027-01-01"), 60);
  assert.equal(pageMinutes(s, "main-book", [{ id: "b1", book: "Cardio", page: 1, w: 1.5, early: false }]), 4.5);
});

test("time: the day's hours limit the tasks, and a half day has half", () => {
  const plan = { books: [], start: "2027-01-01", rounds: [10], days: "", hard: 1.5, hours: 10, marks: { "2027-01-02": { v: 0.5 as const, mock: true } } };
  const s = { plan } as unknown as Parameters<typeof available>[0];
  assert.deepEqual([available(s, "2027-01-01"), available(s, "2027-01-02")], [600, 300]);
  const day = [{ id: "main-book", minutes: 400 }, { id: "mcq", minutes: 200 }, { id: "own", minutes: 120 }];
  assert.deepEqual(timePlan(day, 900), { "main-book": 400, mcq: 200, own: 120 }); // it fits: nothing is padded
  assert.deepEqual(timePlan(day, 570), { "main-book": 300, mcq: 150, own: 120 }); // over: cut in proportion
  assert.deepEqual(timePlan([{ id: "main-book", minutes: 300 }, { id: "mcq", minutes: null }], 600), { "main-book": 300, mcq: 150 });
  assert.deepEqual(timePlan([{ id: "mcq", minutes: 10 }], 0), {});
});

const one = { start: "2027-01-01", rounds: [10, 10], days: "", hard: 1.5, books: [{ id: "a", name: "A", first: 1, last: 100, skip: "", hard: false, early: false }] };
const fresh = () => ({ plan: one, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" }, log: [] }) as Parameters<typeof record>[0];
const at = (a: number) => ({ m: { a }, e: {} });

test("a logged day can be undone, with everything after it", () => {
  let s = record(fresh(), "2027-01-01", at(10));
  s = record(s, "2027-01-02", at(25));
  s = record(s, "2027-01-02", at(20)); // a correction on the same day
  assert.deepEqual(s.log!.map((e) => e.to.m.a), [10, 20]);
  assert.deepEqual(undo(s, "2027-01-02", "2027-01-02").pos.m, { a: 10 });
  const back = undo({ ...s, times: { "main-book|a|0": [{ date: "2027-01-01", minutes: 5, amount: 1 }], "mcq||0": [{ date: "2027-01-01", minutes: 9, amount: 1 }] } }, "2027-01-03", "2027-01-01");
  assert.deepEqual([back.pos.m, back.base.m, back.log!.length], [{}, {}, 0]);
  assert.deepEqual([back.times!["main-book|a|0"]!.length, back.times!["mcq||0"]!.length], [0, 1]);
});

test("a missed day is logged and today's range moves on", () => {
  const s = record(fresh(), "2027-01-01", at(10));
  const next = logDay(s, "2027-01-03", "2027-01-02", "m", "a", 20)!;
  assert.deepEqual([next.pos.m, next.base.m, next.log!.map((e) => e.date)], [{ a: 20 }, { a: 20 }, ["2027-01-01", "2027-01-02"]]);
  assert.equal(logDay(s, "2027-01-03", "2027-01-02", "m", "a", 5), null);
  assert.equal(logDay(next, "2027-01-03", "2027-01-01", "m", "a", 30), null); // a later day is logged
  assert.deepEqual(earlierDays(next, "2027-01-03"), ["2027-01-02"]);
  // Today's reading stays when yesterday is added afterwards.
  const after = logDay(record(s, "2027-01-03", at(30)), "2027-01-03", "2027-01-02", "m", "a", 20)!;
  assert.deepEqual([after.pos.m.a, after.base.m.a, after.log!.length], [30, 20, 3]);
});

test("days ahead or behind", () => {
  const s = fresh();
  assert.equal(paceDays(s, "2027-01-01"), 0);
  assert.equal(paceDays(s, "2027-01-04"), -3);
  assert.equal(paceDays(record(s, "2027-01-01", at(10)), "2027-01-01"), 0); // today's range done
  assert.equal(paceDays(record(s, "2027-01-01", at(30)), "2027-01-01"), 2);
  assert.equal(paceDays(setPosition(s, "2027-01-04", at(50), 0), "2027-01-04"), 0);
});

test("an overrun round gets new days, counting today", () => {
  const s = record(fresh(), "2027-01-01", at(40));
  assert.ok(today(one, 0, s.pos, "2027-01-13").daysLeft <= 0);
  const next = extendRound(s, "2027-01-13", 6);
  const t = today(next.plan, 0, next.pos, "2027-01-13");
  assert.deepEqual([t.daysLeft, t.main.length, next.plan.rounds[1]], [6, 10, 10]);
  assert.equal(paceDays(next, "2027-01-13"), 0);
});

test("data from 1.5.0 is measured from its last study day", () => {
  const { log: _log, ...old } = record(fresh(), "2027-01-05", at(50));
  const next = upgrade(old);
  assert.deepEqual([next.anchor!.date, next.log], ["2027-01-05", []]);
  assert.deepEqual(upgrade(next), next);
});

test("progress: finish dates follow the pace actually read", () => {
  const book = (id: string) => ({ id, name: id, first: 1, last: 100, skip: "", hard: false, early: false });
  const plan = { start: "2027-01-01", exam: "", rounds: [20], days: "", hard: 1.5, books: [book("a"), book("b")] };
  const pos = { m: { a: 20 }, e: {} };
  const p = progress({ plan, round: 0, pos, base: { ...pos, date: "2027-01-03" } }, "2027-01-03");
  assert.equal(p.read, 20);
  assert.deepEqual(p.books.map((b) => b.finish), ["2027-01-10", "2027-01-20"]);
  assert.equal(p.finish, "2027-01-20");
});

test("progress: later rounds follow at the same pace", () => {
  const plan = { start: "2027-01-01", exam: "", rounds: [20, 10], days: "", hard: 1.5, books: [{ id: "a", name: "a", first: 1, last: 100, skip: "", hard: false, early: false }] };
  const pos = { m: { a: 20 }, e: {} };
  const p = progress({ plan, round: 0, pos, base: { ...pos, date: "2027-01-03" } }, "2027-01-03");
  assert.deepEqual([p.finish, p.later], ["2027-01-10", [null, "2027-01-20"]]);
});

test("half days halve my amounts; rest days drop them", () => {
  const plan = { start: "2027-01-01", rounds: [20], days: "", hard: 1.5, books: [], marks: { "2027-01-02": { v: 0.5 as const, mock: false }, "2027-01-03": { v: 0 as const, mock: false } } };
  const s = { plan, round: 0, pos: { m: {}, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" } };
  const mcq = [{ id: "mcq", title: "MCQ", enabled: true, type: "numeric" as const, target: 51 }];
  assert.deepEqual(["2027-01-01", "2027-01-02", "2027-01-03"].map((d) => tasksFor(mcq, s, d)[0]?.target), [51, 26, undefined]);
});

const restarted = () => startOver({ plan: { books: MY_BOOKS, start: "2026-01-01", rounds: [60], days: "", hard: 1.5 }, round: 0, pos: { m: { "my-1": 50 }, e: {} }, base: { m: {}, e: {}, date: "2027-01-01" } }, "2027-01-01");

test("new plan: round dates, final review and restart", () => {
  const s = restarted();
  const range = (i: number) => { const d = roundDates(s.plan, i); return [toJalali(d.start), toJalali(new Date(Date.parse(d.end) - 864e5).toISOString().slice(0, 10))]; };
  assert.deepEqual([0, 1, 2, 3].map(range), [["1405/10/12", "1405/12/03"], ["1405/12/04", "1406/01/05"], ["1406/01/06", "1406/02/01"], ["1406/02/02", "1406/02/08"]]);
  assert.equal(toJalali(EXAM_DATE), "1406/02/09");
  assert.deepEqual(s.pos, { m: {}, e: {} });
  assert.deepEqual(s.plan.books.filter((b) => b.early).map((b) => b.name), ["پاتو", "روان", "ارتوپدی"]);
  assert.equal(startOver(s, "2027-02-01"), s);
  assert.equal(markValues(s.plan)[fromJalali("1405/11/01")], 0.5);
});

test("each round finishes inside its fixed dates, early books in round 1 only", () => {
  const { plan } = restarted();
  for (let round = 0; round < roundCount(plan); round++) {
    const { start, readEnd } = roundDates(plan, round);
    let pos = { m: {}, e: {} };
    for (let d = start; d < readEnd; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) {
      const t = today(plan, round, pos, d);
      if (round) assert.equal(t.early.length, 0);
      pos = { m: readThrough(pos.m, t.main), e: readThrough(pos.e, t.early) };
    }
    assert.equal(unread(pages(plan), pos.m).length, 0, `round ${round + 1}`);
    if (!round) assert.equal(unread(pages(plan, true), pos.e).length, 0);
  }
});

test("final review: six reading days, then a last day without a range", () => {
  const { plan } = restarted();
  const six = today(plan, 3, { m: {}, e: {} }, fromJalali("1406/02/02"));
  assert.deepEqual([six.daysLeft, six.main.length, six.lastDay], [6, 1370, false]);
  const seventh = today(plan, 3, { m: {}, e: {} }, fromJalali("1406/02/08"));
  assert.deepEqual([seventh.main.length, seventh.lastDay], [0, true]);
});

test("an added round goes before the final review", () => {
  const { plan } = restarted();
  const more = { ...plan, rounds: [...plan.rounds, 5] };
  assert.equal(isFinal(more, 3), false);
  assert.equal(isFinal(more, 4), true);
});
