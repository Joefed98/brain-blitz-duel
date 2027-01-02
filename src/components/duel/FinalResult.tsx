import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { useEffect, useRef, type ReactNode } from "react";

import { puzzleName } from "@/lib/duel/catalogue";
import type { StoredPuzzleType } from "@/lib/duel/types";
import type { Outcome, Standing } from "@/lib/duel/scoring";
import { shownTotal } from "@/lib/duel/resultPresentation";
import { bestOfRound, finishLine } from "@/lib/duel/resultsCopy";
import { ColumnHeads, DuelPlace, GainLine, ResultsHead } from "@/components/results/ResultsHead";
import type { PlayerLook, PlayerLooks } from "@/lib/duel/playerLook";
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

import { useGameFxOnce } from "@/components/fx/GameFx";
import { PodiumAwards } from "./PodiumAwards";
import { FitText } from "@/components/app/FitText";
import { RoomFooter } from "./RoomFooter";
import { youStyle } from "./Standings";
import { StandingsRow } from "./StandingsRow";
import { useSeriesPanel, type SeriesPanelInput } from "./SeriesPanel";
import { Button, LoadingMark } from "@/design/components";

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
  /** Placings rooms: each player's place in the last round, printed beside its points (null: scored 0, no place). */
  lastPlaces?: { mine: number | null; theirs: number | null } | null;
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
  lastPlaces = null,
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
  const cued = useRef(false);
  // The kit's round-end payoff on the headline for the winner (silent: the screen's own sounds already play).
  const screenRef = useRef<HTMLDivElement>(null);
  const headline$ = { get current() { return screenRef.current?.querySelector("[data-results-head] h1") ?? null; } };
  useGameFxOnce("win", headline$, outcome === "win", { silent: true, noHaptic: true });
  // Celebrations (src/lib/fx/celebrations.ts): both totals count up from the round before; a tap skips.
  const celebrate = useCelebrationsOn();
  const skipped = useTapToSkip(celebrate);
  const last = breakdown[breakdown.length - 1];
  const countUp = (total: number, round: number | undefined) =>
    celebrate ? { from: Math.max(0, total - (round ?? 0)), durationMs: COUNT_UP_MS, quiet: true, skip: skipped, countSound: "moment.final.countUp" } : {};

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

  // The two rows, winner first (level: by seat), their figures the stored results'.
  const mine: Standing = { slot: mySlot, name: myName, status: "active", ...DUEL_ROW, position: outcome === "loss" ? 2 : 1, total: myTotal, roundScore: last?.mine ?? 0, ...(placings ? { points: placings.mine, roundPoints: placings.lastMine, ...(lastPlaces && lastPlaces.mine !== null ? { roundPlace: lastPlaces.mine } : {}) } : {}) };
  const theirs: Standing = { slot: opponentSlot ?? (mySlot === 1 ? 2 : 1), name: opponentName, status: opponentLeft ? "inactive" : "active", ...DUEL_ROW, position: outcome === "win" ? 2 : 1, total: opponentTotal, roundScore: last?.theirs ?? 0, ...(placings ? { points: placings.theirs, roundPoints: placings.lastTheirs, ...(lastPlaces && lastPlaces.theirs !== null ? { roundPlace: lastPlaces.theirs } : {}) } : {}) };
  const rows = [mine, theirs].sort((a, b) => a.position - b.position || a.slot - b.slot);
  const line = finishLine(rows, mine, note !== null);
  const best = bestOfRound(rows);
  const gap = Math.abs(shownTotal(mine) - shownTotal(theirs));
  const inOrder = rows[0] === mine;

  return (
    <div ref={screenRef} className="rsx rsx-duel rsx-duel-finish relative flex flex-1 flex-col text-left" data-scroll="" data-play-coming={playOfTheGame ? "" : undefined} data-placings={placings ? "" : undefined} data-motion-settle="" {...enter}>
      <ResultsHead kicker="Final results / 2 players" title={outcome === "win" ? "You win!" : outcome === "draw" ? "A draw" : "You finished 2nd"} />
      {celebrations}
      <DuelPlace label={outcome === "draw" ? "=1" : outcome === "win" ? "1st" : "2nd"} headline={line.headline} sub={line.sub} />
      {note && (
        <p data-forfeit-note className="rsx-place-sub">
          {note}
        </p>
      )}

      <div className="rsx-duel-table">
        <ColumnHeads label="Final order" gain={placings ? "Last" : "Gain"} />
        <ul className="rs-list rsx-list">
          {rows.map((row) => {
            const isMe = row === mine;
            const look = isMe ? myLook : opponentLook;
            const from = shownTotal(row) - (row.points === undefined ? row.roundScore : (row.roundPoints ?? 0));
            return (
              <li key={row.slot} data-you={isMe ? "" : undefined} data-side={isMe ? "mine" : "theirs"} data-winner={outcome !== "draw" && row.position === 1 ? "" : undefined} style={youStyle(look)} data-left={row.status === "inactive" ? "" : undefined} className="rs-row room-row">
                <StandingsRow row={row} isMe={isMe} look={look} mark={{ label: outcome === "draw" ? "=1" : String(row.position), shared: outcome === "draw", note: null }} placings={!!placings} shown={null} broadcast best={best.has(row.slot)} tie={line.ties.get(row.slot) ?? null} count={countUp(shownTotal(row), shownTotal(row) - from)}>
                  <GainLine score={row.roundScore} />
                </StandingsRow>
              </li>
            );
          })}
        </ul>
      </div>
      {placings ? (
        <p data-scoring-note className="rsx-place-sub text-center">
          Placings · {inOrder ? `${myTotal}–${opponentTotal}` : `${opponentTotal}–${myTotal}`} on score
        </p>
      ) : null}

      <RoundTable breakdown={breakdown} roundOrder={roundOrder} top={rows[0]!.name} low={rows[1]!.name} topIsMine={inOrder} />

      <dl className="rsx-stats" data-results-stats="">
        <div>
          <dt>Your total</dt>
          <dd>{shownTotal(mine)}</dd>
        </div>
        <div>
          <dt>Final round</dt>
          <dd>{placings ? `+${placings.lastMine}` : `+${mine.roundScore}`}</dd>
        </div>
        <div>
          <dt>{outcome === "draw" ? "Place" : outcome === "win" ? "Won by" : "Gap to first"}</dt>
          <dd>{outcome === "draw" ? "Joint first" : gap === 0 ? (outcome !== "win" ? "Level" : note ? "Forfeit" : "Tie-break") : gap}</dd>
        </div>
      </dl>

      <PodiumAwards awards={awards} looks={looks} names={names} mySlot={mySlot} />

      {playOfTheGame}
      {/* The room to spare is the play's, so the scores hold still as it comes and goes (Joe, 2 Jan 2027); what follows stands at the foot. */}
      {playOfTheGame ? <div aria-hidden="true" className="min-h-0 flex-1" /> : null}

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
                  <LoadingMark />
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

/** The parts of a row the finish doesn't show: no tie-break time, no movement. */
const DUEL_ROW: Pick<Standing, "answerMs" | "previousPosition" | "roundCorrect" | "summary" | "detail"> = { answerMs: 0, previousPosition: null, roundCorrect: null, summary: "", detail: [] };

/** The most rounds on one line of the table; a longer room takes another line of them. */
const ROUNDS_A_LINE = 6;

/** Every round's two scores, the winner's row first, each round's best in cyan (both when level). */
function RoundTable({ breakdown, roundOrder, top, low, topIsMine }: { breakdown: FinalResultProps["breakdown"]; roundOrder: StoredPuzzleType[]; top: string; low: string; topIsMine: boolean }) {
  const lines = Array.from({ length: Math.ceil(breakdown.length / ROUNDS_A_LINE) }, (_, i) => breakdown.slice(i * ROUNDS_A_LINE, (i + 1) * ROUNDS_A_LINE));
  return (
    <div className="rsx-rounds" data-results-rounds="">
      {lines.map((line) => (
        <table key={line[0]!.round}>
          <thead>
            <tr>
              <th scope="col">Round</th>
              {line.map((r) => (
                <th key={r.round} scope="col">
                  {r.round}
                  <span className="sr-only">, {puzzleName(roundOrder[r.round - 1] ?? "wordsmith")}</span>
                </th>
              ))}
              {Array.from({ length: lines.length > 1 ? ROUNDS_A_LINE - line.length : 0 }, (_, i) => (
                <td key={`spare${i}`} />
              ))}
            </tr>
          </thead>
          <tbody>
            {[true, false].map((isTop) => (
              <tr key={isTop ? "top" : "low"}>
                <th scope="row">
                  <FitText>{isTop ? top : low}</FitText>
                </th>
                {line.map((r) => {
                  const own = isTop === topIsMine ? r.mine : r.theirs;
                  const ahead = isTop === topIsMine ? leadOf(r) : -leadOf(r);
                  return (
                    <td key={r.round} data-best={ahead >= 0 && own > 0 ? "" : undefined}>
                      {own}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}
