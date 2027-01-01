import { type State, dayBase, earlyIn, markValues, pages, unread } from "./planner.ts";

const next = (d: string) => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10);

/** Current round by book, with finish dates at the pace actually read. Dates are null until there is a pace. */
export function progress(s: State, date: string) {
  const { plan, round } = s;
  const values = markValues(plan);
  const all = pages(plan);
  const base = dayBase(s, date);
  const weigh = (list: { w: number }[]) => list.reduce((a, p) => a + p.w, 0);
  const side = () => (earlyIn(plan, round) ? pages(plan, true) : []);
  const left = (m: State["pos"]["m"], e: State["pos"]["e"]) => weigh(unread(all, m)) + weigh(unread(side(), e));

  const from = s.anchor?.date ?? (round === 0 ? plan.start : "");
  let days = 0;
  for (let d = from; from && d < date; d = next(d)) days += values[d] ?? 1;
  const read = left(s.anchor?.m ?? {}, s.anchor?.e ?? {}) - left(base.m, base.e);
  const pace = days > 0 && read > 0 ? read / days : 0;

  const finish = (amount: number, start = date) => {
    if (!pace) return null;
    let d = start, sum = 0;
    for (let i = 0; i < 3650; i++, d = next(d)) {
      sum += pace * (values[d] ?? 1);
      if (sum >= amount - 1e-6) return d;
    }
    return null;
  };

  // Early-reading pages run beside the route until it reaches the first early book.
  const mainLeft = unread(all, base.m);
  const eRem = weigh(unread(side(), base.e));
  const firstEarly = all.findIndex((p) => p.early);
  const before = firstEarly < 0 ? 0 : weigh(unread(all.slice(0, firstEarly), base.m));
  const effort = (w: number) => (before && w <= before ? (w * (before + eRem)) / before : w + eRem);

  let ahead = 0;
  const books = plan.books.map((b) => {
    const total = all.filter((p) => p.id === b.id).length;
    const now = unread(all, s.pos.m).filter((p) => p.id === b.id).length;
    const w = weigh(mainLeft.filter((p) => p.id === b.id));
    ahead += w;
    return { id: b.id, name: b.name, total, read: total - now, finish: now && w ? finish(effort(ahead)) : null };
  });

  const total = books.reduce((a, b) => a + b.total, 0);
  const done = books.reduce((a, b) => a + b.read, 0);
  const end = done < total ? finish(left(base.m, base.e)) : null;
  // Later rounds at the same pace, one after another.
  let last = end;
  const later = plan.rounds.map((_, i) => {
    if (i <= round || !last) return null;
    return (last = finish(weigh(all) + (earlyIn(plan, i) ? weigh(pages(plan, true)) : 0), next(last)));
  });
  return { books, total, read: done, finish: end, later };
}
