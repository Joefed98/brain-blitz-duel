/**
 * The round end on a play screen: finish, performance box, then the screen's own reveal. Rooms, rated, Practice, the Daily and
 * challenges all call this one hook with the facts they already hold. A game with no `roundEnd` gets `idle` back, always:
 * nothing is armed, held, drawn or played, and the round ends as it did.
 */
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useGameDef } from "@/lib/duel/gameLoader";
import type { PuzzleData } from "@/lib/duel/types";
import { soundCue } from "@/lib/fx/soundCues";
import { useReducedMotion } from "@/lib/motion";
import { announceFinish, cancelSting } from "@/lib/roundEnd/finishSounds";
import { setRoundEndMoment, setRoundEndRevealed } from "@/lib/roundEnd/moment";
import { keepPlayPicture } from "@/lib/roundEnd/playPicture";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import {
  armRoundEnd,
  closeRoundEnd,
  pictureOutcome,
  roundEndCue,
  roundEndFacts,
} from "@/lib/roundEnd/run";
import {
  nextRoundEndAt,
  ROUND_END_START,
  stepRoundEnd,
  type RoundEndFactsNow,
  type RoundEndState,
} from "@/lib/roundEnd/sequence";
import { ROUND_END_STILL_MS } from "@/lib/roundEnd/timing";
import { finishLength } from "@/lib/roundEnd/types";
import { stopFinishSound } from "@/lib/sound";
import { LAST_MOVE_MS, playLastMove } from "./lastMove";

/** The box is its own chunk: asked for as a round opens, and by the first-time welcome before one does (useWelcome.tsx). */
export const loadBox = () => import("./RoundEndBox");
const RoundEndBox = lazy(loadBox);

export interface RoundEndInput {
  /** This round on this phone, from its play screen's arrival until the screen moves on; null outside a round. */
  key: string | null;
  puzzle: PuzzleData | null | undefined;
  /** The round with its answer, once this phone may have it (the reveal's own puzzle). */
  answered?: PuzzleData | null | undefined;
  /** The round is live and this phone has no result for it yet. */
  playing: boolean;
  /** This player's stored result (or offline practice's own), null until it is here. */
  result: RoundEndResult | null;
  /** A room: what is left of its reveal phase, or null while the round is still being played. Left out: not a room. */
  revealLeftMs?: number | null;
  /** Practice, the Daily and challenges: the reveal needs the grade, so the box's button waits for it (a room's always does). */
  needsResult?: boolean;
  /** What the round's own clock has left now, ms (`arcadeTimeLeft` for a run): held on the timer through the finish and box. */
  msLeft?: number;
  /**
   * What the box's button does instead of moving on to the reveal (the first-time welcome puts the player's name on the
   * result): the finish and its box then stay up behind it. Left out: the reveal, as always.
   */
  onContinue?: (() => void) | undefined;
}

export interface RoundEndView {
  /** Keep the play screen up, at full brightness, and hold the reveal back. */
  holding: boolean;
  /** Held with nothing to play yet: the finish starts once the score says how the round ended. */
  waiting: boolean;
  /** This round had its sequence, and it is over. */
  finished: boolean;
  /** The performance box, for the play area's overlay; null otherwise. */
  layer: ReactNode;
  /** While held: the time the timer shows, as it stood when play ended (0 when the clock ended it). Null: the screen's own. */
  clockMs: number | null;
}

/** Under this much left the clock ended the round: the timer's own line (arcadeEndedEarly, TimerBar's `endedEarly`). */
const CLOCK_OUT_MS = 250;
/**
 * Gridlock and Tessellate send the board as it stands this long before the buzzer, so it arrives in time: to the player the
 * clock ran out, and the timer mustn't stop on 1 beside "60 s of 60". A finish as late as that keeps the time it had left.
 */
const BUZZER_SEND_MS = 600;

const IDLE: RoundEndView = { holding: false, waiting: false, finished: false, layer: null, clockMs: null };
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useRoundEndSequence(input: RoundEndInput): RoundEndView {
  const puzzle = input.puzzle ?? null;
  const type = puzzle?.type ?? null;
  const definition = useGameDef(type)?.roundEnd ?? null;
  const still = useReducedMotion();
  const key = definition ? input.key : null;
  const [round, setRound] = useState<{ key: string | null; state: RoundEndState }>({
    key: null,
    state: ROUND_END_START,
  });
  const [, wake] = useState(0);
  const tapped = useRef(false);
  const move = useRef<{ until: number; stop: () => void } | null>(null);
  /** The round whose play screen this phone had up: a reload into the reveal has none, and gets no sequence. */
  const played = useRef<string | null>(null);
  if (key && input.playing) played.current = key;
  // The clock as it stood: followed while the round is played, and left alone from the moment it ends.
  const clock = useRef<{ key: string; ms: number } | null>(null);
  if (key && input.playing && input.msLeft !== undefined && !roundEndFacts(key).ended)
    clock.current = { key, ms: input.msLeft };

  // Armed before the stage can end its run, and disarmed with the round.
  useIsoLayoutEffect(() => {
    if (!key || !type || !definition || played.current !== key) return;
    tapped.current = false;
    void loadBox();
    const disarm = armRoundEnd(key, type, definition, still, () => wake((n) => n + 1));
    return () => {
      move.current?.stop();
      move.current = null;
      disarm();
      cancelSting();
      stopFinishSound();
    };
  }, [key, type, definition, still]);

  const { result } = input;
  const offline = Boolean(result?.offline);
  const shown = input.answered ?? puzzle;
  const state = round.key === key ? round.state : ROUND_END_START;
  const live = key !== null && played.current === key;

  useEffect(() => {
    if (!live || !key || !type || !shown || !definition) return;
    const facts = (): RoundEndFactsNow => ({
      now: performance.now(),
      definition,
      puzzle: shown,
      still,
      picture: pictureOutcome(),
      ...roundEndFacts(key),
      correct: offline ? null : (result?.correct ?? null),
      score: offline ? null : (result?.score ?? null),
      landed: offline || (result?.score ?? null) !== null,
      offline,
      closesAt:
        input.revealLeftMs === undefined
          ? undefined
          : input.revealLeftMs === null
            ? null
            : performance.now() + input.revealLeftMs,
      needsResult: input.needsResult === true && !offline,
      tapped: tapped.current,
    });
    const f = facts();
    // The submitted board can move even on a slow connection. Never run a second
    // animation alongside a signed finish, or add time to that finish.
    if (f.ended && !still && definition.kind === "puzzle" && (state.phase === "play" || state.phase === "wait"))
      f.boardUntil = move.current?.until ?? f.now + LAST_MOVE_MS;
    const next = stepRoundEnd(state, f);
    if (next.phase === "wait" && f.boardUntil && !move.current)
      move.current = { until: f.boardUntil, stop: playLastMove(type) };
    // The answers, where this phone already has them for good: its own round is over and stored. Never in a room.
    const answers = input.revealLeftMs === undefined && result && !offline ? input.answered : null;
    setRoundEndRevealed(answers && next.phase !== "play" && next.phase !== "done" ? answers : null);
    if (next !== state || round.key !== key) setRound({ key, state: next });
    if (next.phase !== state.phase) {
      if (move.current && next.phase !== "wait") {
        move.current.stop();
        move.current = null;
      }
      const outcome = next.outcome;
      if (next.phase === "finish" && outcome && !f.run) {
        // A puzzle's finish starts here; an arcade run's began with its stage's hold (run.ts).
        setRoundEndMoment({
          type,
          phase: "finish",
          outcome,
          startedAt: next.from,
          ms: still ? ROUND_END_STILL_MS : finishLength(definition.finishMs, outcome),
          still,
        });
        announceFinish(
          roundEndCue(type, outcome.result),
          finishLength(definition.finishMs, outcome),
          still,
        );
      } else if (next.phase === "box" && outcome) {
        cancelSting();
        setRoundEndMoment({
          type,
          phase: "box",
          outcome,
          startedAt: next.from,
          ms: Infinity,
          still,
        });
        soundCue(roundEndCue(type, "box"));
      } else if (next.phase === "done") {
        cancelSting();
        closeRoundEnd(key);
        setRoundEndMoment(null);
      }
    }
    const at = nextRoundEndAt(next, f);
    if (at === null) return;
    const timer = setTimeout(() => wake((n) => n + 1), Math.max(0, Math.ceil(at - f.now)) + 1);
    return () => clearTimeout(timer);
  });

  // An arcade run's last picture, for its reveal's stage (playPicture.ts): copied in the frame that ends the play.
  const ending = live && definition?.kind === "arcade" && state.phase === "finish";
  const seed = (puzzle as { seed?: unknown } | null)?.seed;
  useEffect(() => (ending && type ? keepPlayPicture(type, seed) : undefined), [ending, type, seed]);

  if (!live || !definition || !shown) return IDLE;
  const holding = state.phase !== "done" && (state.phase !== "play" || !input.playing);
  const left = clock.current?.key === key ? clock.current.ms : null;
  const outcome = state.outcome;
  // A puzzle's stage sends its board a moment before the buzzer: a loss to the clock shows 0, never the "1" it was sent at.
  const ranOut = outcome?.result === "loss" && outcome.cause === "clock" && (left ?? 0) < 1000;
  const clockOut = roundEndFacts(key).ended?.by === "clock" || ranOut || (left ?? 0) <= (outcome?.result === "loss" ? BUZZER_SEND_MS : CLOCK_OUT_MS);
  return {
    holding,
    // Keep the slow-grade line off the last move. nextRoundEndAt wakes us when it settles.
    waiting: holding && state.phase === "wait" && (!move.current || performance.now() >= move.current.until),
    clockMs: !holding || left === null ? null : clockOut ? 0 : left,
    finished: state.phase === "done",
    layer:
      state.phase === "box" && state.outcome ? (
        <Suspense fallback={null}>
          <RoundEndBox
            key={key}
            puzzle={shown}
            definition={definition}
            outcome={state.outcome}
            result={result}
            still={still}
            asked={tapped.current}
            onNext={() => {
              if (input.onContinue) return input.onContinue();
              tapped.current = true;
              wake((n) => n + 1);
            }}
          />
        </Suspense>
      ) : null,
  };
}
