import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { useEffect, useRef, type CSSProperties } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { PLAYER_COLOURS, type PlayerLook, type PlayerLooks } from "@/lib/duel/playerLook";
import { puzzleDef, puzzleName } from "@/lib/duel/catalogue";
import { tieMarks } from "@/lib/duel/tieDisplay";
import type { PuzzleType } from "@/lib/duel/types";
import type { Standing } from "@/lib/duel/scoring";
import { TOTAL_ROUNDS } from "@/lib/duel/types";
import { placedOf, positionChange, previousStandingOrder, shownGain, shownTotal } from "@/lib/duel/resultPresentation";
import { isNewLeader } from "@/lib/fx/roomVoices";
import { sayCommentary, standingsMoment } from "@/lib/sound/commentary";
import { queueVoice } from "@/lib/sound";
import { haptic } from "@/lib/haptics";
import { useCelebrationScope, useCelebrationsOn } from "@/components/fx/useCelebration";
import { useFlipRows } from "@/components/fx/useFlipRows";
import { useStandingsReveal } from "@/components/fx/useStandingsReveal";

import { AnimatedScore } from "./AnimatedScore";
import { ContinueFooter, type ContinueState } from "./ContinueFooter";
import { Medal } from "./Medal";
import { LeftTag } from "./LeftTag";
import { RoomMiniCard, RoomPlayerName } from "./RoomPlayer";
import { CATEGORY_NAMES } from "./GameFrame";
import { useScrollMore } from "./RoomFooter";
import { MetaChips } from "@/components/app/MetaChips";

/** Movement since the round before: ▲ green, ▼ red, – grey. */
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
 * Rooms bigger than the old cap of ten (31 Oct 2026, rooms of up to 16) show compact rows, my own row
 * pinned, and the podium's top three with my place; rooms of ten or fewer are drawn as before.
 */
export const COMPACT_ROOM_FROM = 11;
export function isCompactRoom(players: number): boolean {
  return players >= COMPACT_ROOM_FROM;
}

/** A player's colour as a CSS value for the "you" bar (room-screens.css). */
export function youStyle(look: PlayerLook | undefined): CSSProperties | undefined {
  const hex = look ? PLAYER_COLOURS[look.colour]?.hex : undefined;
  return hex ? ({ ["--you" as string]: hex } as CSSProperties) : undefined;
}

/** The round's winner (or winners, level) and the next round's game, in the space above Continue. */
export interface StandingsExtras {
  winners: { slot: number; name: string }[];
  winnerScore: number;
  /** The round's game. */
  game?: PuzzleType | undefined;
  /** The next round's game (none after the last round). */
  next?: PuzzleType | null | undefined;
}

export function RoundWinnerCard({ round, extras, looks }: { round: number; extras: StandingsExtras; looks?: PlayerLooks | undefined }) {
  const { winners, winnerScore, game } = extras;
  if (!winners.length || winnerScore <= 0) return null;
  const first = winners[0]!;
  return (
    <div data-round-winner className="rs-list">
      <div className="rs-row min-h-[58px]">
        <RoomMiniCard slot={first.slot} look={looks?.get(first.slot)} name={first.name} size={32} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="rs-sub">{winners.length > 1 ? `Round ${round}, level` : `Round ${round} winner`}</span>
          <span data-names className="rs-name jz-name">{winners.map((w) => w.name).join(", ")}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className="rs-total jz-text-body">+{winnerScore}</span>
          {game ? <span className="rs-sub max-w-[120px]">{puzzleName(game)}</span> : null}
        </span>
      </div>
    </div>
  );
}

export function NextRoundCard({ round, totalRounds, next }: { round: number; totalRounds: number; next: PuzzleType }) {
  const category = puzzleDef(next).category;
  return (
    <div data-next-round className="rs-list">
      <div className="rs-row min-h-[58px]">
        <GameIcon type={next} size={40} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="rs-sub">{round + 1 >= totalRounds ? "Final round" : `Next, round ${round + 1} of ${totalRounds}`}</span>
          <span className="rs-name">{puzzleName(next)}</span>
        </span>
        <span className="jz-cat-pill shrink-0" data-cat={category}>{CATEGORY_NAMES[category]}</span>
      </div>
    </div>
  );
}

interface StandingsProps {
  round: number;
  /** The room's own round count; older rooms default to six. */
  totalRounds?: number;
  rows: Standing[];
  /** Everyone's colour and icon. */
  looks?: PlayerLooks;
  mySlot: number;
  autoSeconds: number;
  continueState: ContinueState;
  /** The round's winner and the next round's game, above Continue. */
  extras?: StandingsExtras | undefined;
}

/** The ranked table between rounds in a room of three or more. */
export function Standings({ round, totalRounds = TOTAL_ROUNDS, rows, looks, mySlot, autoSeconds, continueState, extras }: StandingsProps) {
  const enter = useMomentEnter("fade");
  // The broadcast reveal (7 Nov 2026, src/lib/duel/standingsReveal.ts), with celebrations on: the rows
  // start in the previous order and land from last place up to 2nd, one at a time, each counting up and
  // sliding to its place, then 1st with a gold sweep; a tap anywhere skips to the final state; reduced
  // motion draws the final state at once. Off: the quick slide and final totals, exactly as before.
  const celebrate = useCelebrationsOn();
  const scope = useCelebrationScope();
  // In compact rooms (10+) the player's own row is pinned (sticky): the reveal leaves it in place.
  const reveal = useStandingsReveal(rows, { on: celebrate, scope, pinned: isCompactRoom(rows.length) ? mySlot : undefined });
  const flip = useFlipRows(rows, { from: celebrate ? rows : previousStandingOrder(rows), slideMs: 300 });
  const displayRows = celebrate ? reveal.displayRows : flip.displayRows;
  const rowRef = celebrate ? reveal.rowRef : flip.rowRef;
  // "New leader" (3 Nov 2026, roomVoices.ts): once, when first place changed hands this round.
  const leaderCued = useRef(false);
  useEffect(() => {
    if (leaderCued.current) return;
    leaderCued.current = true;
    if (isNewLeader(rows)) queueVoice("voice.newLeader", 600);
    // The commentator (Lane D, lib/sound/commentary.ts): one more line when that one doesn't speak; silent until recorded.
    else sayCommentary(standingsMoment(rows, mySlot, round, totalRounds), `${round}|${rows.map((r) => `${r.slot}:${r.total}`).join(",")}`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Haptics (lib/haptics.ts, 7 Nov 2026): the leader's phone buzzes once as 1st place lands with its gold sweep.
  const leader = rows.find((row) => row.position === 1);
  const leaderSweep = celebrate && !!leader && !!reveal.rowState(leader).sweep;
  const buzzed = useRef(false);
  useEffect(() => {
    if (!leaderSweep || buzzed.current || leader?.slot !== mySlot) return;
    buzzed.current = true;
    haptic("success");
  }, [leaderSweep]); // eslint-disable-line react-hooks/exhaustive-deps

  const marks = tieMarks(rows.map(placedOf));
  const placings = rows.some((row) => row.points !== undefined);
  const listRef = useScrollMore<HTMLUListElement>();
  const compact = isCompactRoom(rows.length);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in" {...enter}>
      <header className="flex shrink-0 flex-col gap-0.5">
        <div className="rs-head">
          <h1 className="rs-title">Standings</h1>
          <span className="rs-meta">
            After round {round} of {totalRounds}
          </span>
        </div>
        {/* The room's scoring when it isn't the default (copy pass: a chip, no " · " separator). */}
        {placings ? <MetaChips data-standings-scoring facts={["Placings"]} /> : null}
      </header>

      {/* Rows take their content's height from the top; the list scrolls (and fades) if a big room needs it. */}
      <ul ref={listRef} className="rs-list rs-scroll relative min-h-0 shrink" data-compact={compact ? "" : undefined} data-pin={compact ? "" : undefined}>
        {displayRows.map((row) => {
          const isMe = row.slot === mySlot;
          const mark = marks.get(row.slot);
          const look = looks?.get(row.slot);
          const shown = celebrate ? reveal.rowState(row) : null;
          return (
            <li
              key={row.slot}
              ref={rowRef(row.slot)}
              data-reveal={shown && reveal.animate ? shown.state : undefined}
              data-reveal-sweep={shown?.sweep ? "" : undefined}
              data-you={isMe ? "" : undefined}
              data-pinned={isMe && compact ? "" : undefined}
              style={isMe ? youStyle(look) : undefined}
              data-left={row.status === "inactive" ? "" : undefined}
              className="rs-row room-row"
            >
              <div className="grid w-full grid-cols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2">
                <Medal place={row.position} shared={mark?.shared} />
                <Arrow standing={row} />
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
                ) : (
                <span className="whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail">
                  +{row.roundScore}
                </span>
                )}
                <AnimatedScore
                  value={shownTotal(row)}
                  {...(shown ? { from: shown.from, delayMs: shown.delayMs, durationMs: shown.countMs, quiet: true, skip: reveal.skipped } : {})}
                  className="jz-score rs-total text-right"
                />
                {mark?.note ? <span data-tie-note className="rs-sub rs-tie-note">{mark.note}</span> : null}
              </div>
            </li>
          );
        })}
      </ul>

      {extras ? (
        <div className="flex shrink-0 flex-col gap-2">
          <RoundWinnerCard round={round} extras={extras} looks={looks} />
          {extras.next ? <NextRoundCard round={round} totalRounds={totalRounds} next={extras.next} /> : null}
        </div>
      ) : null}
      <div className="min-h-0 flex-1" />

      <ContinueFooter next="Next round" autoSeconds={autoSeconds} state={continueState} />
    </div>
  );
}
