import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { GameMotif } from "@/design/components/GameMotif";
import { VerdictLabel } from "./VerdictLabel";
import { LeftTag } from "./LeftTag";
import { MetaChips } from "@/components/app/MetaChips";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  VERDICT_TONE,
  formatElapsed,
  roundResultOrder,
  roundVerdict,
  summaryWithoutTime,
} from "@/lib/duel/resultPresentation";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { Standing } from "@/lib/duel/scoring";
import { placedOffScore, roundTopSlots } from "@/lib/duel/roundRank";
import { roundPlaces, tieMarks } from "@/lib/duel/tieDisplay";
import { soundCue } from "@/lib/fx/soundCues";
import { cueDurationMs, playCueSlot, playRoundWon, playVoice } from "@/lib/sound";

import { RoundScoreCell, RoundTierWord } from "@/components/results/RoundScoreCell";
import { roundMargins } from "@/lib/results/margins";
import { useGameFxOnce } from "@/components/fx/GameFx";
import { ContinueFooter, type ContinueState } from "./ContinueFooter";
import { Medal } from "./Medal";
import { RoomPlate, useOpenRoomCard, useRoomNameplate } from "./RoomPlayer";
import { useScrollMore } from "./RoomFooter";
import { isCompactRoom, youStyle } from "./Standings";
import { Button, Icon } from "@/design/components";
import { nameplateOpens } from "@/design/identity";

interface RoundResultsTableProps {
  /** The round and its game, shown as chips ("Round 3", "Gemstone"). */
  roundTitle: string | readonly string[];
  /** The round's game: its motif leads the chips (stage 12). */
  gameType?: string | undefined;
  /** A short best-answer line ("Best: 17 moves"), when the game has one. */
  best?: string | null;
  rows: Standing[];
  times: ReadonlyMap<number, number | null>;
  /** The round's own clock, ms: a player who reached the buzzer shows it in full ("90s"). */
  clockMs?: number;
  /** Arcade runs, Flash and Bang On: the verdict is the score alone (scoreOnlyVerdict). */
  scoreOnly?: boolean;
  /** Everyone's colour and icon. */
  looks?: PlayerLooks;
  mySlot: number;
  autoSeconds: number;
  finalRound: boolean;
  continueState: ContinueState;
  /** Replays: the round winner's highlight (display only; never blocks Continue). */
  highlight?: ReactNode;
}

export function RoundResultsTable({
  roundTitle,
  gameType,
  best,
  rows,
  times,
  clockMs,
  scoreOnly = false,
  looks,
  mySlot,
  autoSeconds,
  finalRound,
  continueState,
  highlight,
}: RoundResultsTableProps) {
  const enter = useMomentEnter("rise");
  const ordered = roundResultOrder(rows, times);
  // Best score, or in The Storm the longest survival (roundRank.ts).
  const topSlots = roundTopSlots(ordered);
  const tied = topSlots.length > 1;
  const iTopped = mySlot !== null && topSlots.includes(mySlot);
  const [expanded, setExpanded] = useState<number | null>(null);
  const cued = useRef(false);

  useEffect(() => {
    if (cued.current) return;
    cued.current = true;
    if (iTopped) {
      playRoundWon();
      // A shared top score in a 3+ room is a tie: the players sharing it hear "tie" instead.
      playVoice(tied ? "voice.tie" : "roundTaken", cueDurationMs("round_won"));
      return;
    }
    // Everyone else hears the screen's own sting (the top scorer hears round_won instead, never both).
    soundCue("shared.roundResults");
  }, [iTopped, tied]);
  // Joe's decision of 6 Dec 2026 (N024): the scores' count-up sound, on top of the sting, once as the results open.
  useEffect(() => {
    playCueSlot("moment.round.scoresCount");
  }, []);

  // Places: the round score, then the time used; level on both shares the place (tieDisplay.ts).
  const marks = tieMarks(roundPlaces(ordered, times));
  // Margins only within 5 (stage 4 PR 4.4, margins.ts): the winner's "by N", my own gap, "Level".
  // A round placed on something else (survival, a race’s order, the earlier 200) has none: a gap in points isn’t what
  // separated the players.
  const margins = placedOffScore(ordered) ? new Map<number, string>() : roundMargins(ordered.map((row) => ({ slot: row.slot, name: row.name, score: row.roundScore })), mySlot);
  const plateOf = useRoomNameplate();
  const openCard = useOpenRoomCard();
  const listRef = useScrollMore<HTMLOListElement>();
  // Big rooms (31 Oct 2026, up to 16): compact rows; my own row is pinned in view while the list scrolls.
  const compact = isCompactRoom(ordered.length);
  // The kit's payoff on my row when I took the round (silent: round_won already plays).
  const myRow = useRef<HTMLLIElement>(null);
  useGameFxOnce("win", myRow, iTopped, { silent: true, noHaptic: true });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left" data-motion-settle="" {...enter}>
      <header className="flex shrink-0 flex-col gap-0.5">
        <div className="rs-head">
          <h1 className="rs-title">{finalRound ? "Final round" : "Round results"}</h1>
          {best && <span className="rs-meta">{best}</span>}
        </div>
        <MetaChips data-round-title lead={<GameMotif type={gameType} size={16} data-round-motif="" />} facts={typeof roundTitle === "string" ? [roundTitle] : roundTitle} />
      </header>

      {highlight}

      {/* Rows take their content's height from the top; the list scrolls (and fades) if a big room needs it. */}
      <ol ref={listRef} className="rs-list rs-scroll min-h-0 shrink" data-compact={compact ? "" : undefined} data-pin={compact ? "" : undefined}>
        {ordered.map((row) => {
          const isMe = row.slot === mySlot;
          const won = topSlots.includes(row.slot);
          const open = expanded === row.slot;
          const verdict = roundVerdict(row, scoreOnly);
          const summary = summaryWithoutTime(row.summary);
          const time = formatElapsed(times.get(row.slot) ?? null, clockMs);
          const mark = marks.get(row.slot);
          const look = looks?.get(row.slot);
          const margin = finalRound ? null : (margins.get(row.slot) ?? null);
          return (
            <li key={row.slot} ref={isMe ? myRow : undefined} className="rs-row p-0" data-pinned={isMe && compact ? "" : undefined}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setExpanded((value) => (value === row.slot ? null : row.slot))}
                data-you={isMe ? "" : undefined}
                style={isMe ? youStyle(look) : undefined}
                className={`grid ${compact ? "min-h-[44px] py-1" : "min-h-[52px] py-1.5"} w-full ${finalRound ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-[1.5rem_minmax(0,1fr)_auto]"} items-center gap-x-2 pl-3.5 pr-2 text-left`} /* design-lint-ignore: the existing values; only the dimming changed (audit #3) */
                data-left={row.status === "inactive" ? "" : undefined}
              >
                {/* Last round: no positions, so the overall winner stays hidden until the reveal. */}
                {/* A round scored 0 takes no medal (the rooms audit's F7: everyone on 0 shares the place). */}
                {!finalRound && mark && row.roundScore > 0 ? <Medal place={Number(mark.label.replace("=", ""))} shared={mark.shared} /> : !finalRound ? <span aria-hidden="true" /> : null}
                <span className="min-w-0 self-center">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        {/* One identity everywhere (13 Nov 2026): the shared nameplate strip in the name's place. */}
                        <span className="room-player">
                          <RoomPlate player={plateOf(row.slot, row.name, look)} you={isMe} />
                        </span>
                        {row.status === "inactive" ? <LeftTag /> : null}
                        {won && <span className="rs-pill shrink-0">Round won</span>}
                      </span>
                      {/* Under the name, in secondary text: the time used (the buzzer shows the round's full clock),
                          the verdict and the summary, wrapping when long, never cut (Joe, 4 Dec 2026: no "…" anywhere).
                          Tapped open, the line adds the detail. */}
                      <span
                        data-row-line
                        data-wrap-ok=""
                        className="block whitespace-normal break-words jz-text-caption leading-tight jz-em-detail"
                      >
                        {/* The tier word (150+; mine gold and living, others grey) and the margin lead the line. */}
                        {!finalRound && row.roundScore >= 150 ? (
                          <>
                            <RoundTierWord score={row.roundScore} mine={isMe} />
                            {", "}
                          </>
                        ) : null}
                        {margin ? <span data-margin={margin} className="rs-margin">{margin}, </span> : null}
                        {time ? <span className="tabular-nums">{time}, </span> : null}
                        <span data-verdict={verdict} className={`font-bold ${VERDICT_TONE[verdict]}`}>
                          <VerdictLabel verdict={verdict} />
                        </span>
                        {summary ? `, ${open ? [summary, ...row.detail].join(", ") : summary}` : ""}
                      </span>
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <RoundScoreCell score={row.roundScore} mine={isMe} />
                  <Icon name="chevron-down" size={20} tone="text-3" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                </span>
              </button>
              {/* The row's tap opens its detail; a player with a card can open it from there (a button can't hold one). */}
              {open && nameplateOpens(plateOf(row.slot, row.name, look)) ? (
                <span className="flex justify-end px-3 pb-2">
                  <Button variant="quiet" size={44} data-open-card onClick={() => openCard(plateOf(row.slot, row.name, look))}>
                    Open {row.name}’s card
                  </Button>
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="min-h-0 flex-1" />

      <ContinueFooter next={finalRound ? "Winner" : "Standings"} autoSeconds={autoSeconds} state={continueState} />
    </div>
  );
}
