import test from "node:test";
import assert from "node:assert/strict";
import { widgetRows, widgetTaskLines } from "./widget-rows.ts";

const tasks = [
  { id: "a", title: "Main book", enabled: true, type: "checkbox" as const },
  { id: "b", title: "MCQ", enabled: true, type: "numeric" as const, target: 50 },
  { id: "c", title: "Hidden", enabled: false, type: "checkbox" as const },
  { id: "d", title: "Rapid Review", enabled: true, type: "numeric" as const },
];

test("disabled tasks never appear in the widget", () => {
  assert.deepEqual(widgetRows(tasks, {}).map((row) => row.id), ["a", "b", "d"]);
});

test("checkbox and numeric completion follow the in-app rules", () => {
  const rows = widgetRows(tasks, { a: 1, b: 20, d: 100 });
  assert.deepEqual(rows.map((row) => [row.id, row.done, row.partial]), [["a", true, false], ["b", false, true], ["d", true, false]]);
});

test("task lines carry a status marker and numeric detail", () => {
  const lines = widgetTaskLines(widgetRows(tasks, { a: 1, b: 20 })).split("\n");
  assert.equal(lines[0], "\u2713  Main book");
  assert.equal(lines[1], "\u25D0  MCQ  \u00B7  20/50");
  assert.equal(lines[2], "\u25CB  Rapid Review  \u00B7  0/100");
});

test("units follow the task; MCQ and Rapid Review have fixed ones", () => {
  const rows = widgetRows([
    { id: "custom-1", title: "Anki", enabled: true, type: "numeric", target: 80, unit: "cards" },
    { id: "mcq", title: "MCQ", enabled: true, type: "numeric", target: 50 },
    { id: "rapid-review", title: "Rapid Review Sheet", enabled: true, type: "numeric", target: 20 },
    { id: "custom-2", title: "Done", enabled: true, type: "checkbox", unit: "pages" },
  ], { "custom-1": 10 });
  assert.deepEqual(rows.map((row) => row.detail), ["10/80 cards", "0/50 questions", "0/20 pages", ""]);
});

test("reading rows show today's page range", () => {
  const rows = widgetRows([{ id: "main-book", title: "Main book", enabled: true, type: "numeric", target: 32, detail: "A 1–32" }]);
  assert.equal(rows[0]!.detail, "A 1–32 (0/32)");
});
