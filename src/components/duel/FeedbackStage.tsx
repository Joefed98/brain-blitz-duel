import { useCallback, useEffect, useRef, type ComponentType } from "react";
import { resetInputTypes } from "@/lib/inputType";
import type { CheckWord, PuzzleStageProps } from "@/puzzles/types";
import { fx } from "@/lib/fx";
import type { GameTheme } from "@/lib/fx/theme";
import { setSignatureGame } from "@/lib/fx/signature";
import { noteFinishFigure } from "@/lib/fx/finishMoment";
import { safeAchieved, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import type { PuzzleType } from "@/lib/duel/types";
import { standardTimesParts } from "@/lib/duel/standard/stamps";
import { TimelineRecorder } from "@/lib/duel/standard/timeline";
import { forageTimesTarget } from "@/lib/duel/wordPlay/stamps";
import { correctOr, playMoment } from "@/lib/fx/moments/group4Play";

import { PendingWordList, PendingWords, sentFrom, sentWord, settledAs } from "./PendingWords";

/**
 * The scoring standard's draft timelines (standard/timeline.ts), one per round (stateKey), kept outside the
 * component tree so a remount mid-round keeps the record, and on the device so a reload mid-round carries on from it
 * (only the latest round's is kept there). Only the latest few rounds are kept in memory.
 */
const timelines = new Map<string, TimelineRecorder>();
const TIMELINE_STORE_PREFIX = "duelz.timeline.v1:";

function timelineFor(key: string): TimelineRecorder {
  let rec = timelines.get(key);
  if (!rec) {
    let kept: string | null = null;
    try {
      kept = typeof localStorage === "undefined" ? null : localStorage.getItem(TIMELINE_STORE_PREFIX + key);
    } catch {
      kept = null;
    }
    rec = TimelineRecorder.resume(kept);
    timelines.set(key, rec);
    while (timelines.size > 6) timelines.delete(timelines.keys().next().value!);
  }
  return rec;
}

function keepTimeline(key: string, rec: TimelineRecorder): void {
  try {
    if (typeof localStorage === "undefined") return;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(TIMELINE_STORE_PREFIX) && k !== TIMELINE_STORE_PREFIX + key) localStorage.removeItem(k);
    }
    localStorage.setItem(TIMELINE_STORE_PREFIX + key, rec.encoded());
  } catch {
    // Storage full or blocked: the record still stands in memory.
  }
}

/** What the shared signature beat needs to know about the game on screen. */
export interface SignatureGameInfo {
  type: PuzzleType;
  /** Arcade-category games (their beat comes from the run's own finish). */
  arcade: boolean;
  /** The arcade run length; null for every other game. */
  runMs: number | null;
  /** Stage 12's shared finish: the game's figure for an answer (its definition's `achieved`). */
  achieved?: ((puzzle: PuzzleData, answer: string) => Achieved | null) | undefined;
}

/** Submission is not correctness: only a stored/server verdict may claim a win. */
export function feedbackStage(Stage: ComponentType<PuzzleStageProps>, theme: GameTheme, arcade = false, signature?: SignatureGameInfo) {
  const silent = Boolean((Stage as { silentWordChecks?: boolean }).silentWordChecks);
  return function FeedbackStage(props: PuzzleStageProps) {
    const latest = useRef(props);
    latest.current = props;
    // A check can resolve after Submit but before the parent has received a grade.
    const wordChecksClosed = useRef(false);
    useEffect(() => {
      wordChecksClosed.current = false;
      return () => { wordChecksClosed.current = true; };
    }, [props.stateKey, props.phaseStartedAt]);
    const lastDraft = useRef("");
    // Joe's decision of 6 Dec 2026 (N140): the round's very first move sounds a special sound on top of the ordinary tick.
    const firstMove = useRef(false);
    // The scoring standard's timeline: each draft with its round-clock time, appended to what is handed on. Forage sends
    // it too from wordHuntRev 8, so its Speed counts from the target.
    const timed = !arcade && (standardTimesParts(props.puzzle) || forageTimesTarget(props.puzzle));
    const timeline = useCallback(
      (answer: string): string => {
        if (!timed) return answer;
        const p = latest.current;
        const key = p.stateKey ?? `${p.puzzle.type}-${p.phaseStartedAt}`;
        const rec = timelineFor(key);
        // Round-clock time on the host's own clock (no standard game has preparation time).
        if (rec.note(answer, p.now - p.phaseStartedAt)) keepTimeline(key, rec);
        return rec.attach(answer);
      },
      [timed],
    );
    useEffect(() => { fx.onRoundStart(undefined, theme); }, []);
    // How the round is played (lib/inputType.ts): noted afresh from each stage's mount; recording only.
    useEffect(() => resetInputTypes(), []);
    // The signature beat's common finish point (arcadeFeedback) reads the game on screen.
    useEffect(() => (signature ? setSignatureGame(signature) : undefined), []);
    // A round that ends with no draft at all (nothing touched) still has a figure: the empty answer's. (The stage's own
    // effects run first and may already have sent a draft; that one stands.)
    useEffect(() => {
      if (lastDraft.current === "") noteFigure("");
    }, []);
    // Stage 12's shared finish: the figure for the answer as it stands, worked out only when a finish asks for it.
    const noteFigure = useCallback((answer: string) => {
      if (!signature || signature.arcade) return;
      const puzzle = latest.current.puzzle;
      noteFinishFigure(
        signature.type,
        () => safeAchieved(signature.achieved, puzzle, answer),
        (sent) => safeAchieved(signature.achieved, latest.current.puzzle, sent),
      );
    }, []);
    const draft = useCallback((answer: string) => {
      noteFigure(answer);
      if (!arcade && answer !== lastDraft.current && !latest.current.locked) {
        lastDraft.current = answer;
        fx.onMove(undefined, theme);
        if (!firstMove.current) {
          firstMove.current = true;
          playMoment("moment.puzzle.firstMove");
        }
      }
      latest.current.onDraftAnswer?.(timeline(answer));
    }, [timeline]);
    const submit = useCallback<PuzzleStageProps["onSubmit"]>((answer, meta) => {
      noteFigure(answer);
      wordChecksClosed.current = true;
      sentWords.current?.clear();
      latest.current.onSubmit(timeline(answer), meta);
    }, [timeline]);
    // The word shows as sent at once and settles on the server's answer (PendingWords): shown, never judged, here.
    const sentWords = useRef<PendingWordList | null>(null);
    sentWords.current ??= new PendingWordList();
    useEffect(() => {
      if (props.locked) sentWords.current?.clear();
    }, [props.locked]);
    const word = useCallback<CheckWord>(async (...args) => {
      const check = latest.current.checkWord;
      if (!check) return { valid: false, points: 0, word: args[0] };
      const letters = sentWord(latest.current.puzzle, args[0], args[2]);
      const shown = letters ? sentWords.current!.send(letters, sentFrom()) : null;
      const settle = (valid: boolean, reason: string | null) => {
        if (shown === null) return;
        if (wordChecksClosed.current || latest.current.locked) sentWords.current!.clear();
        else sentWords.current!.settle(shown, valid, reason);
      };
      let result: Awaited<ReturnType<CheckWord>>;
      try {
        result = await check(...args);
      } catch (error) {
        settle(false, null);
        throw error;
      }
      const as = settledAs(latest.current.puzzle, result);
      settle(as.counts, as.reason);
      // One verdict per player-triggered check; background validation stays silent.
      if (!wordChecksClosed.current && !latest.current.locked && !silent) {
        // Joe's pick for a valid word (Lane D moments, group 4, N144): its own sound in place of the generic `correct` once decoded.
        if (result.valid) correctOr("moment.word.valid", () => fx.onCorrect(undefined, theme), theme);
        else fx.onWrong(undefined, theme);
      }
      return result;
    }, []);
    // No wrapper element: ancestor-dependent board sizing stays identical.
    const stage = <Stage {...props} onSubmit={submit} {...(props.onDraftAnswer ? { onDraftAnswer: draft } : {})} {...(props.checkWord ? { checkWord: word } : {})} />;
    if (!props.checkWord) return stage;
    return (
      <>
        {stage}
        <PendingWords list={sentWords.current} />
      </>
    );
  };
}