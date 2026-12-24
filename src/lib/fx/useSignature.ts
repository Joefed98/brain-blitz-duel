import { useEffect, useRef, type RefObject } from "react";

import { playBoardFinish } from "@/lib/frame/boardFinish";
import {
  boardWinHoldUntil,
  finishHoldUntil,
  perfectBurst,
  perfectMomentLabel,
  recentSignatureSubmit,
  scheduleSignature,
  signatureHoldUntil,
  signatureTierForVerdict,
  type SignatureVerdict,
} from "./signature";
import { roundMaxFor } from "@/lib/duel/roundMax";
import { announceFinishVerdict, claimFinishMoment, finishPlan, latestFinishFigure, playFinishMoment } from "./finishMoment";
import { boardFinishLossOnVerdict, boardFinishReplacesTally } from "@/lib/frame/puzzleFrame";
import { haptic } from "@/lib/haptics";
import { roundEndArmed } from "@/lib/roundEnd/run";
import type { PuzzleType } from "@/lib/duel/types";


/**
 * Rooms and practice: once per round (`key`), when this player's verdict lands,
 * schedule the signature beat it earns, timed from the noted submit moment. A
 * verdict with no recent submit on this phone (a reload mid-reveal) gets none.
 * The beat is not cancelled when the screen changes: it may finish over the reveal.
 */
export function useSignatureVerdict(key: string | null, verdict: SignatureVerdict | null): void {
  const fired = useRef<string | null>(null);
  useEffect(() => {
    if (!key || !verdict || fired.current === key) return;
    fired.current = key;
    const tier = signatureTierForVerdict(verdict);
    const solvedAt = recentSignatureSubmit(verdict.type);
    // A game with its own registered finish plays that in place of every shared one below (lib/roundEnd/).
    if (roundEndArmed(verdict.type)) {
      if (tier && solvedAt !== null && !verdict.arcade) haptic("success", { inGame: true });
      return;
    }
    // Stage 12 F2: a stage whose finish waits for the verdict hears it now (only a verdict from this phone's submit).
    if (!verdict.arcade && solvedAt !== null) announceFinishVerdict({ type: verdict.type, isCorrect: verdict.correct });
    // The puzzle frame (14 Dec 2026): a finished puzzle's board lights in the world before the beat and the reveal.
    const winMs = !verdict.arcade && verdict.correct && solvedAt !== null ? playBoardFinish("win", verdict.type, { score: verdict.score }) : 0;
    // A game that can lose before the clock (lossOnVerdict) plays its own loss as the wrong verdict lands.
    const lossMs = !verdict.arcade && !verdict.correct && solvedAt !== null && boardFinishLossOnVerdict(verdict.type) ? playBoardFinish("loss", verdict.type, { score: verdict.score }) : 0;
    // Stage 12's shared finish: a puzzle round that earns no beat (a time-out, or a run below the beat's threshold) has
    // its finish instead, on every run; at the buzzer it has usually played already (one a round).
    if (!tier && !verdict.arcade && solvedAt !== null) {
      // Joe's rule (5 Dec 2026): the game's own end moment plays first, in full; the finish waits for it.
      // A stage whose own finish replaces the tally (as at the buzzer) claims the round's finish for its win's length.
      const boardMs = winMs || lossMs;
      if (boardMs > 0 && boardFinishReplacesTally(verdict.type)) {
        claimFinishMoment(verdict.type, boardMs);
        return;
      }
      const plan = finishPlan(verdict.type, verdict.msRemaining, solvedAt);
      playFinishMoment({
        type: verdict.type,
        achieved: latestFinishFigure(verdict.type),
        kind: plan.kind,
        delayMs: Math.max(plan.startAt - Date.now(), lossMs),
      });
      return;
    }
    if (tier && solvedAt !== null) {
      scheduleSignature(tier, solvedAt, verdict.arcade ? undefined : { type: verdict.type, perfect: verdict.score >= roundMaxFor(verdict.type) });
      // Haptics (lib/haptics.ts): a puzzle's completion, as its verdict lands while the board is still
      // up (arcade runs feel their own moments and the buzzer instead).
      if (!verdict.arcade) haptic("success", { inGame: true });
    }
  }, [key, verdict]);
}

/**
 * Rooms and practice: until when this round's board is held on screen
 * for the beat (signatureHoldUntil), worked out once per round (`key`) when the
 * verdict first lands; null for no hold.
 */
export function useSignatureHold(key: string | null, verdict: SignatureVerdict | null): number | null {
  const hold = useRef<{ key: string; until: number | null } | null>(null);
  if (!key || !verdict) return null;
  if (hold.current?.key !== key) hold.current = { key, until: signatureHoldUntil(verdict) ?? finishHoldUntil(verdict) ?? boardWinHoldUntil(verdict) };
  return hold.current.until;
}

/** The reveal: a stored score at the game's maximum (roundMax.ts) gets one short gold burst on the score element. */
export function usePerfectBurst(ref: RefObject<HTMLElement | null>, score: number | null, type: PuzzleType): void {
  const burst = useRef(false);
  useEffect(() => {
    if (score !== roundMaxFor(type) || burst.current || !ref.current) return;
    burst.current = true;
    perfectBurst(ref.current, score);
    perfectMomentLabel(ref.current, type);
  }, [ref, score, type]);
}
