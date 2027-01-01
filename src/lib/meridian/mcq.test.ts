import test from "node:test";
import assert from "node:assert/strict";
import { dayStartMillis } from "./mcq.ts";

test("a study day starts at the chosen local time", () => {
  assert.equal(dayStartMillis("2027-01-02"), new Date(2027, 0, 2, 3, 0).getTime());
  assert.equal(dayStartMillis("2027-01-02", "05:30"), new Date(2027, 0, 2, 5, 30).getTime());
});
