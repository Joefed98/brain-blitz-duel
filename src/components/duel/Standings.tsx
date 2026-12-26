import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { GameMotif } from "@/design/components/GameMotif";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { PLAYER_COLOURS, type PlayerLook, type PlayerLooks } from "@/lib/duel/playerLook";
import { puzzleDef, puzzleName } from "@/lib/duel/catalogue";
import { tieMarks } from "@/lib/duel/tieDisplay";
import type { PuzzleType } from "@/lib/duel/types";
import type { Standing } from "@/lib/duel/scoring";
import { TOTAL_ROUNDS } from "@/lib/duel/types";
import { placedOf, previousStandingOrder } from "@/lib/duel/resultPresentation";
import { isNewLeader } from "@/lib/fx/roomVoices";
import { captionNewLeader, sayCommentary, standingsMoment } from "@/lib/sound/commentary";
import { captionFor } from "@/lib/sound/commentaryCaption";
import { SCORE_CEILING } from "@/lib/duel/roundMax";
import { queueVoice } from "@/lib/sound";
import { haptic } from "@/lib/haptics";
import { useCelebrationScope, useCelebrationsOn } from "@/components/fx/useCelebration";
import { useFlipRows } from "@/components/fx/useFlipRows";
import { useStandingsReveal } from "@/components/fx/useStandingsReveal";

import { CommentaryCaption } from "./CommentaryCaption";
import { ContinueFooter, type ContinueState } from "./ContinueFooter";
import { RoomMiniCard } from "./RoomPlayer";
import { StandingsRow } from "./StandingsRow";
import { CATEGORY_NAMES } from "./GameFrame";
import { useScrollMore } from "./RoomFooter";
import { MetaChips } from "@/components/app/MetaChips";
import { ColumnHeads, ResultsHead, RoundProgress, YouLine } from "@/components/results/ResultsHead";
import { bestOfRound, standingsLine, tieWord } from "@/lib/duel/resultsCopy";

export { Arrow } from "./StandingsRow";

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
          {game ? (
            <span className="rs-sub flex items-center gap-1" style={{ maxWidth: 120 }}>
              {/* Stage 12: the round's game motif, 12 px inside the line. */}
              <GameMotif type={game} size={12} data-standings-motif="" />
              <span className="break-words" data-wrap-ok="">{puzzleName(game)}</span>
            </span>
          ) : null}
        </span>
      </div>
    </div>
  );
}

export function NextRoundCard({ round, totalRounds, next }: { round: number; totalRounds: number; next: PuzzleType }) {
  const category = puzzleDef(next).category;
  return (
    <div data-next-round className="rs-list">
      <div className="rs-row rsx-next">
        <GameIcon type={next} size={40} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="rs-sub">{round + 1 >= totalRounds ? "Final round" : `Next · Round ${round + 1}`}</span>
          <span className="rs-name" data-wrap-ok="">{puzzleName(next)}</span>
        </span>
        <span className="rsx-next-cat" data-cat={category}>{CATEGORY_NAMES[category]}</span>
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
  /** The lead change has just had its own moment (components/moments/stage): its voice and line aren't said again here. */
  leadShown?: boolean | undefined;
}

const firstRange = (count: number) => `1–${Math.min(6, count)}`;
/**
 * The places in view in a big room ("1–6 of 16" over the rows), read as the page scrolls; my own pinned row is not
 * counted, being always in view.
 */
function useVisibleRange(list: RefObject<HTMLUListElement | null>, on: boolean, count: number): string {
  const [range, setRange] = useState(() => firstRange(count));
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = list.current;
      if (!el) return;
      const top = el.parentElement?.querySelector(".rsx-top")?.getBoundingClientRect().bottom ?? 0;
      const pinned = el.querySelector("[data-pinned]")?.getBoundingClientRect();
      const dock = el.parentElement?.querySelector(".rsx-next-dock, [data-room-footer]")?.getBoundingClientRect().top ?? window.innerHeight;
      const seen = [...el.children].flatMap((li, i) => {
        const r = li.getBoundingClientRect();
        const floor = pinned && pinned.top > r.top ? Math.min(dock, pinned.top) : dock;
        // Whole rows only (8 px of play for a row just touching the edge).
        return r.height > 0 && r.top > top - 8 && r.bottom < floor + 8 && !li.hasAttribute("data-pinned") ? [i + 1] : [];
      });
      if (seen.length) setRange(`${seen[0]}–${seen[seen.length - 1]}`);
    };
    const later = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    // The rows landing, and the next round's card taking its place, change what is in view.
    const page = list.current?.parentElement;
    page?.addEventListener("transitionend", later);
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    if (page) size?.observe(page);
    return () => {
      size?.disconnect();
      page?.removeEventListener("transitionend", later);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, [on, count, list]);
  return range;
}

/** The ranked table between rounds in a room of three or more. */
export function Standings({ round, totalRounds = TOTAL_ROUNDS, rows, looks, mySlot, autoSeconds, continueState, extras, leadShown = false }: StandingsProps) {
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
    if (leadShown && isNewLeader(rows)) return;
    // The commentator captions the "new leader" line too (stage 9 PR 6), under the Commentator switch.
    if (isNewLeader(rows)) captionNewLeader(rows, mySlot);
    if (isNewLeader(rows)) queueVoice("voice.newLeader", 600);
    // The commentator (Lane D, lib/sound/commentary.ts): one more line when that one doesn't speak; silent until recorded.
    else sayCommentary(standingsMoment(rows, mySlot, round, totalRounds), `${round}|${rows.map((r) => `${r.slot}:${r.total}`).join(",")}`, 600, Math.random, (moment) => captionFor(moment, rows, { mySlot, perfect: SCORE_CEILING }));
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
  const best = bestOfRound(rows);
  const range = useVisibleRange(listRef, compact, rows.length);

  return (
    <div className="rsx flex min-h-0 flex-1 flex-col text-left" data-compact={compact ? "" : undefined} data-placings={placings ? "" : undefined} data-motion-settle="" {...enter}>
      <div className="rsx-top">
        <ResultsHead title="Standings" meta={`Round ${round} of ${totalRounds}`} />
        <RoundProgress round={round} totalRounds={totalRounds} />
        <YouLine line={standingsLine(rows, mySlot, round, totalRounds)}>
          {/* The room's scoring when it isn't the default (copy pass: a chip). */}
          {placings ? <MetaChips data-standings-scoring facts={["Placings"]} /> : null}
        </YouLine>
        <ColumnHeads label={compact ? `${range} of ${rows.length}` : "This round"} />
      </div>

      {/* Rows take their content's height from the top; the page scrolls if a big room needs it. */}
      <ul ref={listRef} className="rs-list rs-scroll rsx-list relative min-h-0 shrink" data-compact={compact ? "" : undefined} data-pin={compact ? "" : undefined}>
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
              style={youStyle(look)}
              data-left={row.status === "inactive" ? "" : undefined}
              className="rs-row room-row"
            >
              <StandingsRow
                row={row}
                isMe={isMe}
                look={look}
                mark={mark}
                placings={placings}
                shown={shown}
                skipped={reveal.skipped}
                broadcast={celebrate}
                best={best.has(row.slot)}
                tie={tieWord(row, rows)}
              />
            </li>
          );
        })}
      </ul>

      <div className="min-h-0 flex-1" />
      {/* Changed with Joe's approval, 1 Dec 2026 (stage 4 PR 4.5, option A): no winner card under the list. The next
          round's card sits on the footer (24 Dec 2026, the signed mockup). */}
      {extras?.next ? (
        <div className="rsx-next-dock">
          <NextRoundCard round={round} totalRounds={totalRounds} next={extras.next} />
        </div>
      ) : null}

      <ContinueFooter above={<CommentaryCaption looks={looks} />} next="Next round" autoSeconds={autoSeconds} state={continueState} />
    </div>
  );
}
