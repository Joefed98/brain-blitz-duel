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
 * the total, and the tie note. `broadcast` is the stage 4 look (celebrations on): arrows only on a move, and the gain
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
}: {
  row: Standing;
  isMe: boolean;
  look: PlayerLook | undefined;
  mark: TieMark | undefined;
  placings: boolean;
  shown: RevealRowState | null;
  skipped?: boolean;
  broadcast?: boolean;
}) {
  const landing = shown ? { delayMs: shown.delayMs, durationMs: shown.countMs, quiet: true, skip: skipped } : null;
  return (
    <div
      className="grid w-full grid-cols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2" /* design-lint-ignore: moved from Standings.tsx unchanged */
    >
      <Medal place={row.position} shared={mark?.shared} />
      {broadcast ? <MoveArrow standing={row} /> : <Arrow standing={row} />}
      {/* One identity everywhere (13 Nov 2026): the shared nameplate strip; a tap on the row opens the full card. */}
      <RoomPlayerName
        slot={row.slot}
        name={row.name}
        look={look}
        after={
          isMe || row.status === "inactive" ? (
            <span className="flex shrink-0 items-center gap-1">
              {isMe ? <span className="rs-you jz-plate-you shrink-0">(you)</span> : null}
              {row.status === "inactive" ? <LeftTag /> : null}
            </span>
          ) : undefined
        }
      />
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
      <AnimatedScore
        value={shownTotal(row)}
        {...(shown ? { from: shown.from, delayMs: shown.delayMs, durationMs: shown.countMs, quiet: true, skip: skipped } : {})}
        className="jz-score rs-total text-right"
      />
      {mark?.note ? <span data-tie-note className="rs-sub rs-tie-note">{mark.note}</span> : null}
    </div>
  );
}
