/** Meridian's refreshed static message bank. User-created lines remain separate. */

import { parseRows, type LibMessage } from "./catalog-types";
import { MOTIVATIONAL_ROWS } from "./rows-motivational";
import { QUOTES } from "./rows-quotes";
import type { Category } from "./types";
export type { LibMessage };

const CATEGORIES: Exclude<Category, "why">[] = ["tactical", "evidence", "perspective", "recovery", "humor"];
export const LIBRARY: LibMessage[] = [
  ...CATEGORIES.flatMap((category) => parseRows(category, MOTIVATIONAL_ROWS[category])),
  ...QUOTES,
];

const ids = new Set<string>();
for (const message of LIBRARY) {
  if (ids.has(message.id)) throw new Error("Duplicate message id " + message.id);
  ids.add(message.id);
}
