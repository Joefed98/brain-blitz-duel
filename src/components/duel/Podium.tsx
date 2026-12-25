import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { LeftTag } from "./LeftTag";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ordinal } from "@/lib/duel/ordinal";
import { puzzleName } from "@/lib/duel/catalogue";
import type { Standing, TieRounds } from "@/lib/duel/scoring";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { PodiumAward } from "@/lib/duel/podiumAwards";
import type { PuzzleType, RoundResultRow, StoredPuzzleType } from "@/lib/duel/types";
import { tieMarks } from "@/lib/duel/tieDisplay";
import { GameIcon, hasGameIcon } from "@/components/app/GameIcon";
import { playerBreakdown, roundPlacingsOf } from "@/lib/duel/scoring";
import { prefersReducedMotion } from "@/lib/motion";
import { soundCue } from "@/lib/fx/soundCues";
import { playVoice } from "@/lib/sound";
import { cleanSweepSlot, photoFinishRows } from "@/lib/fx/roomVoices";
import { END_LINE_STING, playEndLine, queueEndLine } from "@/lib/fx/endLines";
import { podiumMoment, rankThrough, sayCommentary } from "@/lib/sound/commentary";
import { captionFor } from "@/lib/sound/commentaryCaption";
import { fx } from "@/lib/fx";
import {
  COUNT_UP_SLIDE_MS,
  celebrationSound,
  podiumHero,
  podiumWinnerIsMe,
  showBanner,
  sparkBurst,
} from "@/lib/fx/celebrations";
import { placedOf, previousStandingOrder, shownCountFrom, shownGain, shownTotal } from "@/lib/duel/resultPresentation";
import { useCelebrationScope, useCelebrationsOn, useCountUpClimbs, useTapToSkip } from "@/components/fx/useCelebration";
import { useFlipRows } from "@/components/fx/useFlipRows";


import { FeedbackLink } from "@/components/beta/FeedbackLink";
import { JoulesLine } from "@/components/pass/JoulesLine";
import { firstOwnResultMs } from "@/lib/pass/passApi";

import { AnimatedScore } from "./AnimatedScore";
import { ConfettiBurst } from "./ArcadeCelebration";
import { Medal } from "./Medal";
import { PodiumAwards } from "./PodiumAwards";
import { PodiumCards, RoomMiniCard, RoomPlate, useInRoom, useOpenRoomCard, useRoomNameplate } from "./RoomPlayer";
import { nameplateOpens } from "@/design/identity";
import { CommentaryCaption } from "./CommentaryCaption";
import { RoomFooter } from "./RoomFooter";
import { isCompactRoom, youStyle } from "./Standings";
import { ColumnHeads, ResultsHead } from "@/components/results/ResultsHead";
import { bestOfRound, tieWord } from "@/lib/duel/resultsCopy";
import { PodiumBlock } from "@/design/art";
import { Button, Icon, LoadingMark } from "@/design/components";
import { FitName } from "@/design/identity/card/FitName";

/** Every total on the podium counts up from 0 over this long (celebrations: from the round before). */
const COUNT_UP_MS = 1200;
/** Celebrations: the hero steps up once the gold block has popped in. */
const PODIUM_HERO_DELAY_MS = 450;
/** The medals' drop sound starts as the first (bronze) one begins to fall (room-screens.css podium-medal-drop: 250, 550, 850 ms). */
const PODIUM_MEDAL_SOUND_MS = 250;

function Plinth({
  standing,
  place,
  looks,
  celebrate,
  skip,
  shared,
}: {
  standing: Standing | undefined;
  place: number;
  looks: PlayerLooks;
  celebrate: boolean;
  skip: boolean;
  shared: boolean;
}) {
  const inRoom = useInRoom();
  if (!standing) return <div className="pod-column flex-1" />;
  if (place < 1 || place > 3) return null;
  return (
    // The medal rests over the block's top edge, so the column keeps 18 px clear above it; the winner's keeps the
    // hero's 60 px (PODIUM_HERO_H) when the celebrations are on, as the name and total above the old step did (S5 PR C).
    <div
      className="pod-column relative flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5"
      data-podium-place={place}
      data-pod-hero={place === 1 && celebrate ? "" : undefined}
    >
      {place === 1 && !inRoom && (
        // The winner moment: one confetti burst over the gold block (outside
        // the block's pop-in scale, so the canvas measures its full size).
        <div className="pointer-events-none absolute -inset-x-4 -top-16 bottom-0 z-10" aria-hidden="true">
          <ConfettiBurst world="gem" />
        </div>
      )}
      {/* In a room the top three are drawn as full cards above the plinths (PodiumCards); elsewhere (a friend
          challenge's podium) the plinth keeps the player's colour and initial above the block. */}
      {inRoom ? null : (
        <>
          <RoomMiniCard slot={standing.slot} look={looks.get(standing.slot)} name={standing.name} size={place === 1 ? 30 : 26} />
          {/* No card here, so the name keeps its place above the block (the panel holds the total alone). */}
          <FitName text={standing.name} min={12} className="jz-name max-w-full jz-text-caption font-semibold text-foreground" />
        </>
      )}
      {/* Joe, 30 Nov 2026: only the total sits in the block's recessed panel, large and centred; in a room the name
          is on the player's card above the podium. */}
      <PodiumBlock
        place={place as 1 | 2 | 3}
        data-podium-step={celebrate ? place : undefined}
        className="mt-1 w-full animate-pop-in"
        panel={
          <>
            <AnimatedScore
              value={shownTotal(standing)}
              from={celebrate ? shownCountFrom(standing) : 0}
              durationMs={COUNT_UP_MS}
              quiet
              skip={skip}
              countSound={celebrate ? "moment.podium.countUp" : false}
              className="jz-score pod-total tabular-nums"
            />
          </>
        }
      >
        {/* In a room the card stands on the block and the medals are the table's (24 Dec 2026, the signed mockup). */}
        {inRoom ? null : <Medal place={place} shared={shared} />}
      </PodiumBlock>
    </div>
  );
}

interface PodiumProps {
  rows: Standing[];
  /** Everyone's colour and icon. */
  looks?: PlayerLooks;
  /** The final screen's awards (podiumAwards.ts). */
  awards?: PodiumAward[];
  mySlot: number;
  results: RoundResultRow[];
  /** The room's roomTieRounds, so each round's points in a row's list are the ones that were given (placeRule.ts). */
  tieRounds?: TieRounds;
  roundOrder: StoredPuzzleType[];
  isHost: boolean;
  busy: boolean;
  onPlayAgain: () => void;
  /** Leave: the header's "⋯" menu (the room route draws it, Polish batch R). */
  onLeave?: () => void;
  /** Replays: the play of the game panel (display only; never blocks Play again or Leave). */
  playOfTheGame?: ReactNode;
  /** The Share button (RoomShareButton), beside Play again. */
  share?: ReactNode;
  /** Rooms: "Challenge a friend" (RoomChallengeButton), its own row under Play again and Share. */
  challenge?: ReactNode;
  /**
   * A friend challenge's final screen (22 Oct 2026): its own buttons in place of the room's
   * (Play again, Share, Leave), pinned to the screen's bottom (no chat bar under it).
   */
  actions?: ReactNode;
  /** Wave 2 E2: the players' equipped celebrations (PodiumCelebrations), under the heading; nothing when none. */
  celebrations?: ReactNode;
}

/** A player's step: their own place's metal, so players level on first both stand on gold. */
const stepOf = (row: Standing | undefined, step: 2 | 3): number => (row?.position === 1 ? 1 : row && row.position < step ? row.position : step);

/** The final screen for a room of three or more players. */
export function Podium({
  rows,
  looks = new Map(),
  awards = [],
  mySlot,
  results,
  tieRounds,
  roundOrder,
  isHost,
  busy,
  onPlayAgain,
  playOfTheGame,
  share,
  challenge,
  actions,
  celebrations,
}: PodiumProps) {
  const enter = useMomentEnter("fade");
  const [open, setOpen] = useState<number | null>(null);
  const plateOf = useRoomNameplate();
  const openCard = useOpenRoomCard();
  const [showAll, setShowAll] = useState(false);
  const mine = rows.find((r) => r.slot === mySlot);
  const won = mine?.position === 1;
  const sharedFirst = won && rows.filter((r) => r.position === 1).length > 1;
  const cued = useRef(false);
  const inRoom = useInRoom();
  // Celebrations (src/lib/fx/celebrations.ts): the hero beside the winner's step with a burst (and,
  // for the winner's own phone, "You win!" and the spark chime); totals count up from the round before and
  // the list slides from the previous order, a tap skipping to the final state.
  const celebrate = useCelebrationsOn();
  const scope = useCelebrationScope();
  const skipped = useTapToSkip(celebrate);
  const root = useRef<HTMLDivElement>(null);
  // Lane D, N077 (5 Dec 2026): the medals drop bronze, silver, gold with one sound (no drop, no sound, under reduced motion).
  useEffect(() => {
    if (!celebrate || prefersReducedMotion()) return;
    const timer = window.setTimeout(() => soundCue("room.podium.medals"), PODIUM_MEDAL_SOUND_MS);
    return () => window.clearTimeout(timer);
  }, [celebrate]);
  const { displayRows, rowRef, nodes } = useFlipRows(rows, {
    from: celebrate ? previousStandingOrder(rows) : rows,
    slideMs: COUNT_UP_SLIDE_MS,
    skip: skipped,
  });
  const listRows = celebrate ? displayRows : rows;
  useCountUpClimbs(celebrate, scope, rows, nodes);
  useEffect(() => {
    if (!celebrate) return;
    const iWon = podiumWinnerIsMe(rows, mySlot);
    const timer = window.setTimeout(() => {
      const step = root.current?.querySelector('[data-podium-step="1"]');
      if (step) {
        // In a room the winner's card holds the gold step, lit by its own sweep and glow (24 Dec 2026, the signed
        // mockup: no figure, no confetti); a friend challenge's podium keeps the hero and the burst.
        if (!inRoom) {
          podiumHero(scope, step);
          const box = step.getBoundingClientRect();
          sparkBurst(scope, box.right - 20, box.top - 28, { count: 44 });
        }
        // The hero takes his pose: the sting on every phone (the winner's and everyone watching).
        celebrationSound("victory");
      }
      if (iWon) {
        if (!inRoom) showBanner(scope, "You win!");
        celebrationSound("chime");
      }
    }, PODIUM_HERO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [celebrate]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (cued.current) return;
    cued.current = true;
    fx.onPodium();
    // The winner hears "you win" (a shared first place "draw", 3 Nov 2026); everyone else "GG".
    // Joe's decision of 6 Dec 2026 (N075): the end lines (draw, photo finish, clean sweep) have a sting just before them.
    const firstLine = sharedFirst ? "voice.draw" : won ? "voice.youWin" : "gg";
    if (sharedFirst) playEndLine("voice.draw", END_LINE_STING.podium);
    else playVoice(firstLine);
    // The room's end lines (roomVoices.ts), after that one: a shared first place is a draw for
    // everyone watching too; else the top two close (photoFinishRows) are a photo finish (only here, at the
    // room's end, Joe's decision); else one player taking every round is a clean sweep.
    const firstShared = rows.filter((r) => r.position === 1).length > 1;
    if (firstShared && !sharedFirst) queueEndLine("voice.draw", END_LINE_STING.podium, firstLine);
    else if (!firstShared && photoFinishRows(rows)) queueEndLine("voice.photoFinish", END_LINE_STING.podium, firstLine);
    else if (!firstShared && cleanSweepSlot(results, roundOrder.length) !== null) queueEndLine("voice.cleanSweep", END_LINE_STING.podium, firstLine);
    // The commentator (Lane D, lib/sound/commentary.ts): one more line when none of those speaks; silent until recorded.
    else if (!firstShared) sayCommentary(podiumMoment(rows, results, roundOrder.length), `podium|${rows.map((r) => `${r.slot}:${r.total}`).join(",")}`, 1400, Math.random, (moment) =>
      captionFor(moment, rows, { mySlot, rankAfterRound2: (slot) => rankThrough(results, rows.map((r) => r.slot), slot, 2) }),
    );
    // Haptics (lib/haptics.ts): the winner's celebrate moved to the winner reveal, as their name drops (stage 8 PR 3).
  }, [won, sharedFirst]); // eslint-disable-line react-hooks/exhaustive-deps

  const marks = tieMarks(rows.map(placedOf));
  // Placings rooms (scoringMode.ts): points on every row, and each round's place in the round list.
  const placings = rows.some((row) => row.points !== undefined);
  const roundPlaces = (round: number) => roundPlacingsOf(results, rows, round, tieRounds);
  // Rooms of 11+ (31 Oct 2026, up to 16): the top three and my own row, the rest one tap away.
  const big = isCompactRoom(rows.length);
  const podiumRows = big && !showAll ? listRows.filter((row) => row.position <= 3 || row.slot === mySlot) : listRows;
  const best = bestOfRound(rows);
  // The three on the steps, 1st first (tied players in the standings' own order, by seat, as the cards always were).
  const top = [...rows].filter((r) => r.position <= 3).sort((a, b) => a.position - b.position || a.slot - b.slot).slice(0, 3);
  const sharedAt = (place: number) => rows.filter((r) => r.position === place).length > 1;

  return (
    <div ref={root} className="rsx rsx-finish relative flex flex-1 flex-col text-left" data-scroll="" data-in-room={inRoom ? "" : undefined} data-placings={placings ? "" : undefined} data-motion-settle="" {...enter}>
      <ResultsHead kicker={`Final results / ${rows.length} players`} title={won ? (sharedFirst ? "Joint first" : "You win!") : `You finished ${ordinal(mine?.position ?? rows.length)}`} />

      {celebrations}
      <div className="rsx-podium" data-steps={inRoom ? "" : undefined}>
      {/* The plinths repeat the list under them (and are in the order 2, 1, 3): hidden from screen readers. */}
      <div className="rsx-plinths" aria-hidden="true">
        <Plinth standing={top[1]} place={stepOf(top[1], 2)} looks={looks} celebrate={celebrate} skip={skipped} shared={top[1] ? sharedAt(top[1].position) : false} />
        <Plinth standing={top[0]} place={1} looks={looks} celebrate={celebrate} skip={skipped} shared={sharedAt(1)} />
        <Plinth standing={top[2]} place={stepOf(top[2], 3)} looks={looks} celebrate={celebrate} skip={skipped} shared={top[2] ? sharedAt(top[2].position) : false} />
      </div>
      {/* One identity everywhere (13 Nov 2026): the top three's cards, each on its step (rooms only). */}
      <PodiumCards
        steps
        mySlot={mySlot}
        top={top.map((r) => ({ slot: r.slot, name: r.name, position: r.position, look: looks.get(r.slot), left: r.status === "inactive" }))}
      />
      </div>

      <ColumnHeads final label="Player" gain={placings ? "Last" : `R${roundOrder.length}`} />
      <ul className="rs-list rsx-table" data-podium-list={big ? (showAll ? "all" : "top") : undefined}>
        {podiumRows.map((row) => {
          const isMe = row.slot === mySlot;
          // Big rooms: under the top three, a line with your place, then your row.
          const placeLine =
            big && !showAll && isMe && row.position > 3 ? (
              <li key="place-line" data-podium-place-line className="rs-row min-h-9 py-1 jz-text-caption font-semibold jz-em-detail">
                Your place: {ordinal(row.position)} of {rows.length}
              </li>
            ) : null;
          const mark = marks.get(row.slot);
          const look = looks.get(row.slot);
          const tie = tieWord(row, rows);
          return [
            placeLine,
            <li key={row.slot} ref={celebrate ? rowRef(row.slot) : undefined} className="rs-row flex-col items-stretch gap-0 p-0" data-you={isMe ? "" : undefined}>
              <button
                type="button"
                aria-expanded={open === row.slot}
                aria-label={`${mark?.shared ? "Joint " : ""}${ordinal(row.position)}, ${row.name}${isMe ? " (you)" : ""}${row.status === "inactive" ? ", left" : ""}: ${shownTotal(row)} ${shownTotal(row) === 1 ? "point" : "points"}. Show round scores`}
                onClick={() => setOpen((current) => (current === row.slot ? null : row.slot))}
                style={youStyle(look)}
                data-left={row.status === "inactive" ? "" : undefined}
                className="rsx-row rsx-final-row"
              >
                <Medal place={row.position} shared={mark?.shared} />
                {/* One identity everywhere (13 Nov 2026): the shared nameplate in the name's place. */}
                <span className="room-player">
                  <RoomPlate player={plateOf(row.slot, row.name, look)} you={isMe} youNote={false} />
                  {isMe || tie || row.status === "inactive" ? (
                    <span className="rsx-note">
                      {isMe ? <span data-results-you-tag="">You</span> : null}
                      {tie ? <span data-tie-note="">{tie}</span> : null}
                      {row.status === "inactive" ? <LeftTag /> : null}
                    </span>
                  ) : null}
                </span>
                <span className="rsx-gain" data-best={best.has(row.slot) ? "" : undefined}>
                  <span>{placings ? shownGain(row) : `+${row.roundScore}`}</span>
                </span>
                <AnimatedScore
                  value={shownTotal(row)}
                  from={celebrate ? shownCountFrom(row) : 0}
                  durationMs={COUNT_UP_MS}
                  quiet
                  skip={skipped}
                  countSound={celebrate ? "moment.podium.countUp" : false}
                  className="jz-score rs-total"
                />
                <Icon name="chevron-down" size={20} tone="text-3" className={`shrink-0 transition-transform ${open === row.slot ? "rotate-180" : ""}`} />
              </button>
              {open === row.slot && (
                <div className="border-t border-border px-3.5 py-1.5">
                  {nameplateOpens(plateOf(row.slot, row.name, look)) ? (
                    <div className="flex justify-end">
                      <Button variant="quiet" size={44} data-open-card onClick={() => openCard(plateOf(row.slot, row.name, look))}>
                        Open {row.name}’s card
                      </Button>
                    </div>
                  ) : null}
                  {playerBreakdown(results, row.slot, roundOrder.length || undefined).map((entry) => {
                    const type = roundOrder[entry.round - 1] ?? "wordsmith";
                    const placing = placings ? roundPlaces(entry.round).get(row.slot) : undefined;
                    return (
                      <div key={entry.round} className="flex min-h-9 items-center gap-2.5 py-0.5 jz-text-caption">
                        {hasGameIcon(type) ? <GameIcon type={type as PuzzleType} size={26} /> : <span className="h-[26px] w-[26px]" />}
                        <span className="min-w-0 flex-1 break-words jz-em-detail" data-wrap-ok="">{puzzleName(type)}</span>
                        {placing ? (
                          <>
                            <span data-round-place className="rs-gain font-normal">
                              {placing.none ? "No answer" : `${ordinal(placing.place)} · ${entry.score}`}
                            </span>
                            <span className="font-semibold tabular-nums">+{placing.points}</span>
                          </>
                        ) : (
                        <span className="font-semibold tabular-nums">{entry.score}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </li>,
          ];
        })}
        {big ? (
          <li className="rs-row p-0">
            <button
              type="button"
              data-podium-all
              aria-expanded={showAll}
              onClick={() => setShowAll((value) => !value)}
              className="press flex min-h-11 w-full items-center justify-center gap-1 jz-text-caption font-semibold jz-em-detail"
            >
              {showAll ? "Show the top three" : `See all ${rows.length} players`}
              <Icon name="chevron-down" size={18} style={{ width: 16, height: 16 }} className={`transition-transform ${showAll ? "rotate-180" : ""}`} />
            </button>
          </li>
        ) : null}
      </ul>

      <PodiumAwards awards={awards} looks={looks} names={new Map(rows.map((r) => [r.slot, r.name]))} mySlot={mySlot} />

      {playOfTheGame}

      {challenge}

      {/* The Joules this game earned (the Season pass, wave 2 D2; drawn only where the pass is on). */}
      <JoulesLine sinceMs={firstOwnResultMs(results, mySlot)} />

      {/* SEND FEEDBACK (the beta's form; nothing while TALLY_URL is empty). */}
      <FeedbackLink small />

      {actions ? (
        // A friend challenge's own buttons, pinned to the screen's bottom (no chat under it).
        <div data-podium-actions className="room-sticky-footer sticky bottom-0 z-30 mt-auto flex flex-col gap-2 bg-background pb-2 pt-2">
          {actions}
        </div>
      ) : (
        // The room footer: the chat button, Share (secondary) and Play again (gold, the host's). Leave is
        // in the header's "⋯" menu.
        <RoomFooter className="mt-auto" above={<CommentaryCaption looks={looks} />}>
          <div data-podium-actions className="flex min-w-0 flex-1 items-center gap-2">
            {isHost ? (
              <Button
                variant="gold"
                size={52}
                onClick={onPlayAgain}
                disabled={busy}
              >
                {busy ? (
                  <>
                    <span>Setting up</span>
                    <LoadingMark />
                  </>
                ) : (
                  "Play again"
                )}
              </Button>
            ) : (
              <p className="rs-status h-[52px]">Waiting for the host{/* design-lint-ignore: the existing height; only the words changed */}</p>
            )}
            {share}
          </div>
        </RoomFooter>
      )}
    </div>
  );
}
