/** Question counts of one MCQ Books book. */
export type McqBook = { name: string; total: number; starred: number; unstudied: number; pool: number; seen_since: number };

/** The moment the study day `day` (yyyy-mm-dd) began, in milliseconds. */
export function dayStartMillis(day: string, start = "03:00") {
  const [y = 1970, m = 1, d = 1] = day.split("-").map(Number);
  const [h = 3, min = 0] = start.split(":").map(Number);
  return new Date(y, m - 1, d, h, min).getTime();
}
