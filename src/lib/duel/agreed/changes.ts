/**
 * The player's own changes, read from a round's drafts (standard/timeline.ts) in order, for the agreed rules that charge
 * a mistake once, when it is made. A draft that goes back to the board standing before the last change is an Undo: it is
 * not a change, and what it undid stays charged (a mistake is charged when it is made). Pure; shared.
 */
import type { TimedDraft } from "../standard/timeline";

export interface OwnChange {
  /** The board before and after, as drafts. */
  from: string;
  to: string;
  /** Round-clock ms. */
  t: number;
}

/** `read` gives a draft's canonical form, so a blank first draft and an empty answer read alike. */
export function ownChanges(drafts: readonly TimedDraft[], read: (draft: string) => string = (d) => d): OwnChange[] {
  const out: OwnChange[] = [];
  const stood: string[] = [read("")];
  for (const d of drafts) {
    const to = read(d.draft);
    const from = stood[stood.length - 1]!;
    if (to === from) continue;
    if (stood.length > 1 && stood[stood.length - 2] === to) {
      stood.pop();
      continue;
    }
    stood.push(to);
    out.push({ from, to, t: d.t });
  }
  return out;
}
