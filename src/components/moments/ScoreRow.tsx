import { Icon } from "@/design/components";
import type { RowEntry, ScoreKind } from "./scoreRowParse";

/** The icon each kind of part wears (the Joulz icon set: no new icons). */
const ICON: Record<ScoreKind, "check" | "timer" | "streak" | "rewards" | "star"> = {
  finish: "check",
  speed: "timer",
  streak: "streak",
  main: "rewards",
  bonus: "star",
};

/**
 * The round intro's icon score row (lane B, PR 3, 29 Nov 2026; display only): how you score, as up to four chips (an icon, the
 * part's name, its amount) from the game's own score text (scoreRowParse.ts; the checked data for a Normal round). The icons are
 * decorative: each chip says "Name: up to N" to a screen reader. Where a game has more parts than four the largest show and
 * "?" has the rest.
 */
export function ScoreChips({ entry }: { entry: RowEntry }) {
  if (!entry.parts.length) return null;
  return (
    <ul className="score-row-chips" data-score-chips="" aria-label="How you score">
      {entry.parts.map((p) => (
        <li key={p.label} className="score-chip" data-kind={p.kind}>
          <Icon name={ICON[p.kind]} size={18} />
          <span className="sr-only">
            {p.label}: {p.kind === "finish" ? "" : "up to "}
            {p.amount}
          </span>
          <span aria-hidden="true" className="score-chip-label">
            {p.short}
          </span>
          <span aria-hidden="true" className="score-chip-amount">
            {p.amount}
          </span>
        </li>
      ))}
    </ul>
  );
}
