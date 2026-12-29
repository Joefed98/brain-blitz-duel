import type { ReactNode } from "react";

import type { PlayerLook } from "@/lib/duel/playerLook";
import type { Standing } from "@/lib/duel/scoring";
import type { TieMark } from "@/lib/duel/tieDisplay";
import { positionChange, shownGain, shownTotal } from "@/lib/duel/resultPresentation";
import type { RevealRowState } from "@/components/fx/useStandingsReveal";

import { AnimatedScore } from "./AnimatedScore";
import { LeftTag } from "./LeftTag";
import { Medal } from "./Medal";
import { RoomPlayerName } from "./RoomPlayer";

/** The standings' landing (7 Nov 2026, timings unchanged), exported beside its row for stage 8. */
export { useStandingsReveal, type RevealRowState } from "@/components/fx/useStandingsReveal";

/** Movement since the round before: ▲ green, ▼ red, – grey (the screen as it was, celebrations off). */
export function Arrow({ standing }: { standing: Standing }) {
  const change = positionChange(standing);
  const move = change === "–" ? "same" : change.startsWith("▲") ? "up" : "down";
  return (
    <span data-move={move} className="rs-move">
      {change}
    </span>
  );
}

/**
 * Stage 4 PR 4.5 (no place line): an arrow only when the player moved; a row that held its place keeps the column
 * empty (no "–"), so nothing beside the medal says "you didn't move".
 */
export function MoveArrow({ standing }: { standing: Standing }) {
  const change = positionChange(standing);
  if (change === "–") return <span data-move="none" className="rs-move" aria-hidden="true" />;
  return (
    <span data-move={change.startsWith("▲") ? "up" : "down"} className="rs-move">
      {change}
    </span>
  );
}

/**
 * One standings row's content (the grid inside the row's <li>): medal, movement, the nameplate, the round's gain and
 * the total, with the small lines under the name and the gain. `broadcast` is the stage 4 look (celebrations on): arrows only on a move, and the gain
 * counts up with the total as the row lands (`shown`, the broadcast reveal's state for the row). Off, the row is
 * exactly as before.
 */
export function StandingsRow({
  row,
  isMe,
  look,
  mark,
  placings,
  shown,
  skipped = false,
  broadcast = false,
  best = false,
  tie = null,
  count,
  children,
}: {
  row: Standing;
  isMe: boolean;
  look: PlayerLook | undefined;
  mark: TieMark | undefined;
  placings: boolean;
  shown: RevealRowState | null;
  skipped?: boolean;
  broadcast?: boolean;
  /** The round's best score (or level with it): "Best" under the gain. */
  best?: boolean;
  /** How a tie was settled or shared ("Faster", "Joint first"), under the name. */
  tie?: string | null;
  /** The match finish's count-up on the total (its own sound and length). */
  count?: { from?: number; durationMs?: number; quiet?: boolean; skip?: boolean; countSound?: string };
  /** The head to head's gain line, along the row's foot. */
  children?: ReactNode;
}) {
  const landing = shown ? { delayMs: shown.delayMs, durationMs: shown.countMs, quiet: true, skip: skipped } : null;
  return (
    <div className="rsx-row">
      <Medal place={row.position} shared={mark?.shared} />
      {broadcast ? <MoveArrow standing={row} /> : <Arrow standing={row} />}
      {/* One identity everywhere (13 Nov 2026): the shared nameplate; a tap on the row opens the full card. The small
          line under the name (24 Dec 2026, the signed mockup) says you, how a tie was settled, and who has left. */}
      <RoomPlayerName
        slot={row.slot}
        name={row.name}
        look={look}
        you={isMe}
        youNote={false}
        after={
          isMe || tie || row.status === "inactive" ? (
            <span className="rsx-note">
              {isMe ? <span data-results-you-tag="">You</span> : null}
              {tie ? <span data-tie-note="">{tie}</span> : null}
              {row.status === "inactive" ? <LeftTag /> : null}
            </span>
          ) : undefined
        }
      />
      <span className="rsx-gain" data-best={best ? "" : undefined}>
      {placings ? (
        <span data-round-gain className="rs-gain">
          {shownGain(row)}
        </span>
      ) : broadcast && landing ? (
        // The count's final width is held from the first frame (a hidden copy in the same cell), so the name beside it
        // never re-fits to two lines as "+0" grows to "+142" (names are never cut: stage 6 PR 7).
        <span data-round-gain-count className="rs-gain-stack whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail">
          <span aria-hidden="true">+{row.roundScore}</span>
          <span>
            +<AnimatedScore value={row.roundScore} from={0} {...landing} />
          </span>
        </span>
      ) : (
        <span className="whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail">
          +{row.roundScore}
        </span>
      )}
      {best ? <span className="rsx-best">Best</span> : null}
      </span>
      <AnimatedScore
        value={shownTotal(row)}
        {...(shown ? { from: shown.from, delayMs: shown.delayMs, durationMs: shown.countMs, quiet: true, skip: skipped } : (count ?? {}))}
        className="jz-score rs-total text-right"
      />
      {children}
    </div>
  );
}
