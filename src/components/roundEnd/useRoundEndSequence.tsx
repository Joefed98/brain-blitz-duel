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

const loadBox = () => import("./RoundEndBox");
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
  /** Practice: its reveal needs the grade, so the box's button waits for it. */
  needsResult?: boolean;
  /** What the round's own clock has left now, ms (`arcadeTimeLeft` for a run): held on the timer through the finish and box. */
  msLeft?: number;
}

export interface RoundEndView {
  /** Keep the play screen up, at full brightness, and hold the reveal back. */
  holding: boolean;
  /** This round had its sequence, and it is over. */
  finished: boolean;
  /** The performance box, for the play area's overlay; null otherwise. */
  layer: ReactNode;
  /** While held: the time the timer shows, as it stood when play ended (0 when the clock ended it). Null: the screen's own. */
  clockMs: number | null;
}

/** Under this much left the clock ended the round: the timer's own line (arcadeEndedEarly, TimerBar's `endedEarly`). */
const CLOCK_OUT_MS = 250;

const IDLE: RoundEndView = { holding: false, finished: false, layer: null, clockMs: null };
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
    const next = stepRoundEnd(state, f);
    // The answers, where this phone already has them for good: its own round is over and stored. Never in a room.
    const answers = input.revealLeftMs === undefined && result && !offline ? input.answered : null;
    setRoundEndRevealed(answers && next.phase !== "play" && next.phase !== "done" ? answers : null);
    if (next !== state || round.key !== key) setRound({ key, state: next });
    if (next.phase !== state.phase) {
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

  if (!live || !definition || !shown) return IDLE;
  const holding = state.phase !== "done" && (state.phase !== "play" || !input.playing);
  const left = clock.current?.key === key ? clock.current.ms : null;
  const clockOut = roundEndFacts(key).ended?.by === "clock" || (left ?? 0) <= CLOCK_OUT_MS;
  return {
    holding,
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
            onNext={() => {
              tapped.current = true;
              wake((n) => n + 1);
            }}
          />
        </Suspense>
      ) : null,
  };
}
