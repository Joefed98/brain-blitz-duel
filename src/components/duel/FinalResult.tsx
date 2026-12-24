import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { useEffect, useRef, type ReactNode } from "react";

import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType, StoredPuzzleType } from "@/lib/duel/types";
import { GameIcon, hasGameIcon } from "@/components/app/GameIcon";
import type { Outcome } from "@/lib/duel/scoring";
import { PLAYER_COLOURS, type PlayerLook, type PlayerLooks } from "@/lib/duel/playerLook";
import type { PodiumAward } from "@/lib/duel/podiumAwards";
import { playVoice } from "@/lib/sound";
import { END_LINE_STING, queueEndLine } from "@/lib/fx/endLines";
import { isPhotoFinish } from "@/lib/fx/roomVoices";
import { duelMoment, sayCommentary } from "@/lib/sound/commentary";
import { fx } from "@/lib/fx";
import { COUNT_UP_MS } from "@/lib/fx/celebrations";
import { useCelebrationsOn, useTapToSkip } from "@/components/fx/useCelebration";

import { FeedbackLink } from "@/components/beta/FeedbackLink";
import { JoulesLine } from "@/components/pass/JoulesLine";

import { AnimatedScore } from "./AnimatedScore";
import { useGameFxOnce } from "@/components/fx/GameFx";
import { Dots } from "./Dots";
import { PlayerBadge } from "./PlayerBadge";
import { PodiumCards } from "./RoomPlayer";
import { PodiumAwards } from "./PodiumAwards";
import { FitText } from "@/components/app/FitText";
import { RoomFooter } from "./RoomFooter";
import { useSeriesPanel, type SeriesPanelInput } from "./SeriesPanel";
import { Button } from "@/design/components";
import { FitName } from "@/design/identity/card/FitName";

interface FinalResultProps {
  outcome: Outcome;
  /** Why the game ended early ("Sam left the game. You win."), if it did. */
  note?: string | null;
  myName: string;
  opponentName: string;
  myLook?: PlayerLook | undefined;
  opponentLook?: PlayerLook | undefined;
  /** The final screen's awards (podiumAwards.ts) and what they draw. */
  awards?: PodiumAward[];
  looks?: PlayerLooks;
  names?: ReadonlyMap<number, string>;
  mySlot?: number;
  myTotal: number;
  opponentTotal: number;
  breakdown: { round: number; mine: number; theirs: number; lead?: number }[];
  /**
   * Placings rooms (scoringMode.ts): each player's placing points (1 a round won, 1 each for a level round) and
   * the last round's, shown in place of the totals; the rounds list keeps the scores.
   */
  placings?: { mine: number; theirs: number; lastMine: number; lastTheirs: number } | null;
  roundOrder: StoredPuzzleType[];
  busy: boolean;
  onPlayAgain: () => void;
  isHost: boolean;
  /** Leave: the header's "⋯" menu (the room route, Polish batch R). */
  onHome?: () => void;
  /** Replays: the play of the game panel (display only; never blocks Play again or Home). */
  playOfTheGame?: ReactNode;
  /** The Share button (RoomShareButton), beside Play again. */
  share?: ReactNode;
  /** "Challenge a friend" (RoomChallengeButton), its own row under Play again and Share. */
  challenge?: ReactNode;
  /** The friendly best of 3 (stage 8 PR 10, SeriesPanel): its panel above the footer and its action in Play again's place. */
  series?: SeriesPanelInput | null;
  /** Wave 2 E2: the winner's equipped win celebration (PodiumCelebrations), under the heading; nothing when none. */
  celebrations?: ReactNode;
  /** Where this game's Joules start (the Season pass's results line, wave 2 D2; null: none). */
  joulesSinceMs?: number | null;
  /** The opponent has gone (missed rounds or their phone went quiet): "Left" under their card (the rooms audit's F10). */
  opponentLeft?: boolean;
  /** The opponent's slot, for their card (rooms). */
  opponentSlot?: number;
}

/** Above 0 when I took the round: by its place where the room says so (placeRule.ts), else the score. */
const leadOf = (row: { mine: number; theirs: number; lead?: number }) => row.lead ?? row.mine - row.theirs;

export function FinalResult({
  outcome,
  note = null,
  myName,
  opponentName,
  myLook,
  opponentLook,
  awards = [],
  looks = new Map(),
  names = new Map(),
  mySlot = 0,
  opponentSlot,
  opponentLeft = false,
  myTotal,
  opponentTotal,
  breakdown,
  placings = null,
  roundOrder,
  busy,
  onPlayAgain,
  isHost,
  playOfTheGame,
  share: roomShare,
  challenge,
  series,
  celebrations,
  joulesSinceMs = null,
}: FinalResultProps) {
  const enter = useMomentEnter("fade");
  const seriesParts = useSeriesPanel(series);
  // One Share (Joe, 4 Dec 2026): a won best of 3 shares its series card in the room's Share's place.
  const share = seriesParts.share ?? roomShare;
  // Large and in white, not all caps (Polish batch R): "You win!", "Priya wins", "Draw".
  const headline = outcome === "win" ? "You win!" : outcome === "loss" ? `${opponentName} wins` : "Draw";
  const myColour = colourOf(myLook);
  const theirColour = colourOf(opponentLook);
  const cued = useRef(false);
  // The kit's round-end payoff on the headline for the winner (silent: the screen's own sounds already play).
  const screenRef = useRef<HTMLDivElement>(null);
  const headline$ = { get current() { return screenRef.current?.querySelector("[data-names]") ?? null; } };
  useGameFxOnce("win", headline$, outcome === "win", { silent: true, noHaptic: true });
  // Celebrations (src/lib/fx/celebrations.ts): both totals count up from the round before; a tap skips.
  const celebrate = useCelebrationsOn();
  const skipped = useTapToSkip(celebrate);
  const last = breakdown[breakdown.length - 1];
  const countUp = (total: number, round: number | undefined) =>
    celebrate ? { from: Math.max(0, total - (round ?? 0)), durationMs: COUNT_UP_MS, quiet: true, skip: skipped, countSound: "moment.final.countUp" } : {};
  // Counting, a total's box keeps its final width, so the centred pair never shifts sideways.
  const hold = (total: number) => (celebrate ? { minWidth: `${String(total).length}ch` } : undefined);

  useEffect(() => {
    if (cued.current) return;
    cued.current = true;
    // No music on the final screen — just the one cue.
    fx.onPodium();
    const firstLine = outcome === "win" ? "voice.youWin" : outcome === "draw" ? "voice.draw" : "gg";
    playVoice(firstLine);
    // The room's end (3 Nov 2026, roomVoices.ts): totals 1–5 apart (position points level or 1 apart) are a photo finish; else one player taking every
    // round outright is a clean sweep.
    // Joe's decision of 6 Dec 2026 (N080): a sting just before each of the two lines.
    if (outcome !== "draw" && isPhotoFinish(placings ? [placings.mine, placings.theirs] : [myTotal, opponentTotal], !!placings)) queueEndLine("voice.photoFinish", END_LINE_STING.final, firstLine);
    else if (breakdown.length >= 2 && (breakdown.every((r) => leadOf(r) > 0) || breakdown.every((r) => leadOf(r) < 0))) queueEndLine("voice.cleanSweep", END_LINE_STING.final, firstLine);
    // The commentator (Lane D, lib/sound/commentary.ts): one more line when neither speaks; silent until recorded.
    else if (outcome !== "draw") sayCommentary(duelMoment(breakdown, myTotal, opponentTotal), `duel|${myTotal}:${opponentTotal}`, 1400);
    // Haptics (lib/haptics.ts): the winner's celebrate moved to the winner reveal, as their name drops (stage 8 PR 3).
  }, [outcome]); // eslint-disable-line react-hooks/exhaustive-deps

  const side = (name: string, look: PlayerLook | undefined, colour: string, total: number, from: number | undefined, you: boolean) => (
    // One side's parts in the scores grid (room-screens.css .jz-final-scores): badge, name, score and bar each in their
    // own row, so both sides' scores share a row and the dash sits in its middle (4 Dec 2026: it sat low before).
    <div className="jz-final-side" data-side={you ? "mine" : "theirs"}>
      {/* With the cards above (rooms), the side names its total; elsewhere it keeps the colour and initial. */}
      {opponentSlot === undefined ? <PlayerBadge look={look} name={name} size={30} className="jz-final-badge mb-1" /> : null}
      <p className="jz-final-name flex min-w-0 max-w-full items-baseline justify-center gap-1 text-sm">
        <FitText min={11} className="jz-name font-semibold">{name}</FitText>
        {you ? <span className="rs-you shrink-0">(you)</span> : null}
      </p>
      {/* Each player's total underlined in their own colour. */}
      <p style={hold(total)} className="jz-final-score jz-score mt-0.5 jz-text-moment leading-none tabular-nums text-foreground">
        <AnimatedScore value={total} {...countUp(total, from)} />
      </p>
      <span aria-hidden="true" className="jz-final-bar mt-2 block w-14 rounded-full" style={{ background: colour }} />
    </div>
  );

  return (
    <div ref={screenRef} className="relative flex flex-1 flex-col gap-5 pt-4 text-left animate-phase-in" {...enter}>
      {/* Never cut (Joe, 4 Dec 2026): a long name shrinks, then takes two lines. */}
      <FitText as="h1" min={20} data-names="" className="relative text-center jz-text-moment font-extrabold leading-tight text-foreground animate-word-scale-in">
        {headline}
      </FitText>
      {celebrations}
      {note && (
        <p data-forfeit-note className="-mt-3 text-center text-sm text-foreground/80">
          {note}
        </p>
      )}

      {/* One identity everywhere (13 Nov 2026): both players' full cards (rooms only; nothing elsewhere). */}
      {opponentSlot !== undefined ? (
        <PodiumCards
          pair
          top={[
            { slot: mySlot, name: myName, position: 1, look: myLook },
            { slot: opponentSlot, name: opponentName, position: 2, look: opponentLook, left: opponentLeft },
          ]}
        />
      ) : null}
      <div className="jz-final-scores">
        {placings ? (
          <>
            {side(myName, myLook, myColour, placings.mine, placings.lastMine, true)}
            <span className="jz-final-dash text-2xl text-muted-foreground">–</span>
            {side(opponentName, opponentLook, theirColour, placings.theirs, placings.lastTheirs, false)}
          </>
        ) : (
          <>
            {side(myName, myLook, myColour, myTotal, last?.mine, true)}
            <span className="jz-final-dash text-2xl text-muted-foreground">–</span>
            {side(opponentName, opponentLook, theirColour, opponentTotal, last?.theirs, false)}
          </>
        )}
      </div>
      {placings ? (
        <p data-scoring-note className="rs-gain -mt-2 text-center">
          Placings · {myTotal}–{opponentTotal} on score
        </p>
      ) : null}

      <ul className="rs-list" aria-label="Rounds">
        {breakdown.map((row, i) => {
          const type = roundOrder[row.round - 1] ?? "wordsmith";
          return (
            <li
              key={row.round}
              className="rs-row min-h-[52px] animate-row-stagger"
              style={{ animationDelay: `${240 + i * 110}ms` }}
            >
              {hasGameIcon(type) ? <GameIcon type={type as PuzzleType} size={34} /> : <span className="h-[34px] w-[34px]" />}
              <span className="rs-name min-w-0 flex-1 jz-text-caption" data-wrap-ok="">{puzzleName(type)}</span>
              {/* The winning score bright, the losing one grey. */}
              <span className="jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums">
                <span className={leadOf(row) >= 0 ? "text-foreground" : "jz-em-detail"}>{row.mine}</span>
                <span className="mx-2 jz-em-detail">–</span>
                <span className={leadOf(row) <= 0 ? "text-foreground" : "jz-em-detail"}>{row.theirs}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <PodiumAwards awards={awards} looks={looks} names={names} mySlot={mySlot} />

      {playOfTheGame}

      {challenge}

      {/* The Joules this game earned (the Season pass, wave 2 D2; drawn only where the pass is on). */}
      <JoulesLine sinceMs={joulesSinceMs} />

      {/* SEND FEEDBACK (the beta's form; nothing while TALLY_URL is empty). */}
      <FeedbackLink small />

      {seriesParts.panel}

      {/* The room footer: chat, Share (secondary) and Play again (gold, the host's). Leave is in the "⋯" menu. */}
      <RoomFooter className="mt-auto">
        <div data-podium-actions className="flex min-w-0 flex-1 items-center gap-2">
          {seriesParts.action ? (
            seriesParts.action
          ) : isHost ? (
            <Button
              variant="gold"
              size={52}
              onClick={onPlayAgain}
              disabled={busy}
            >
              {busy ? (
                <>
                  <span>Setting up</span>
                  <Dots className="bg-primary-foreground" />
                </>
              ) : (
                "Play again"
              )}
            </Button>
          ) : (
            <p className="rs-status h-[52px]">Waiting for the host</p>
          )}
            {share}
        </div>
      </RoomFooter>
    </div>
  );
}

/** A player's own colour; neutral without one. */
const colourOf = (look: PlayerLook | undefined) => (look ? PLAYER_COLOURS[look.colour]?.hex : undefined) ?? "var(--jz-text-3)";
