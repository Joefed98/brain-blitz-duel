/**
 * A full search over a person-style model (logicHuman.server.ts): its deductions, then a branch on the open choice with the
 * fewest states. The bank builders use it to count answers fast; logic-dec22-check counts them again with each game's own
 * plain solver. Server and scripts only.
 */
export interface SearchModel<S> {
  init: S;
  copy(s: S): S;
  deduce(s: S): boolean;
  finished(s: S): boolean;
  /** The states to branch on for one open square (each applied to a copy), or null when nothing is open. */
  branch(s: S): ((s: S) => void)[] | null;
}

/** Counts answers up to `limit`; `budget` bounds the positions looked at (then null: not settled). */
export function countAnswers<S>(m: SearchModel<S>, limit = 2, onAnswer?: (s: S) => void, budget = 20_000): number | null {
  let found = 0;
  let left = budget;
  const walk = (s: S): boolean => {
    if (left-- <= 0) return false;
    if (!m.deduce(s)) return true;
    const next = m.branch(s);
    if (!next) {
      if (m.finished(s)) {
        found++;
        onAnswer?.(s);
      }
      return true;
    }
    for (const take of next) {
      if (found >= limit) return true;
      const t = m.copy(s);
      take(t);
      if (!walk(t)) return false;
    }
    return true;
  };
  return walk(m.copy(m.init)) ? found : null;
}
