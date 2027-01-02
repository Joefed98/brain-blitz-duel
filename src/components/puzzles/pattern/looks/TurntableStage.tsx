/**
 * Turntable's play screen from ringsRev 6 (the December 2026 looks build): the brass gear train on a brown deck, the count,
 * the turn buttons beside the picked wheel. From ringsRev 7 holding a turn button shows where every jewel it moves would land;
 * letting go turns, sliding off takes nothing. The rules, the action log and its times are RingsGearStage's, unchanged
 * (lib/duel/ringsGear.ts replays them on the phone and the server); ringsRev 5 keeps that stage.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import { encodeGear, gearBestTurns, gearPickable, gearTrainOf, gearTurn, replayGear, type GearAction, type GearDeal } from "@/lib/duel/ringsGear";
import { soundCue } from "@/puzzles/logicFx";
import type { PuzzleStageProps } from "@/puzzles/types";
import { PlayActions, PlayCount } from "@/components/frame/Placement";
import { CornerButton, LookStage } from "./LookStage";
import { TurntableBoard, TURN_MS } from "./TurntableBoard";
import { reducedMotion } from "./useLookCanvas";
import { useLookFinish } from "./useLookFinish";

/** The signed finishes' lengths. */
export const TURNTABLE_FINISH_MS = { win: 3600, loss: 3500 };

export function TurntableStage({ deal, holds = false, stateKey = "rings", locked, onSubmit, onDraftAnswer, roundNow = serverNow, phaseStartedAt }: PuzzleStageProps & { deal: GearDeal; /** ringsRev 7: the turn buttons show their turn while held. */ holds?: boolean }) {
  const train = gearTrainOf(deal), n = train.rings.length;
  const [actions, setActions] = useStageState<GearAction[]>(stateKey, "gearActions", () => []);
  const encoded = useMemo(() => encodeGear(actions), [actions]);
  const replay = useMemo(() => replayGear(deal, encoded), [deal, encoded]);
  const [picked, setPicked] = useShownState(stateKey, "picked", -1);
  const [way, setWay] = useShownState<1 | -1>(stateKey, "way", 1);
  const [held, setHeld] = useShownState<1 | -1 | null>(stateKey, "held", null);
  const submitted = useRef(false);
  const finish = useLookFinish("rings");
  useFrameProgress(replay.onMarks, n, "jewels");

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const clockMs = () => Math.max(0, Math.round(roundNow() - phaseStartedAt));
  const busy = locked || replay.solved || submitted.current || finish !== null;
  const pick = (ring: number) => {
    if (busy || !gearPickable(train, ring) || ring === picked) return;
    soundCue("rings.gearPick");
    setPicked(ring);
    setWay(1);
  };
  const turn = (dir: 1 | -1) => {
    if (busy || picked < 0) return;
    const to = gearTurn(train, replay.pos, picked, dir);
    soundCue("rings.gearTurn");
    if (to.some((p, j) => p === 0 && replay.pos[j] !== 0)) soundCue("rings.jewelOn");
    setWay(dir);
    setActions((cur) => [...cur, { k: dir > 0 ? "r" : "l", i: picked, t: clockMs() }]);
  };
  const hold = (dir: 1 | -1 | null) => {
    setHeld(busy || picked < 0 ? null : dir);
    if (dir && !busy && picked >= 0) setWay(dir);
  };
  const ghost = useMemo(() => (holds && held && !busy && picked >= 0 ? gearTurn(train, replay.pos, picked, held) : null), [holds, held, busy, picked, train, replay.pos]);
  const back = (k: "u" | "x") => {
    if (busy || replay.turns === 0) return;
    setActions((cur) => [...cur, { k, t: clockMs() }]);
  };

  // A solving turn plays out before it is sent (its time is already in the log).
  useEffect(() => {
    if (!replay.solved || submitted.current) return;
    const wait = setTimeout(() => {
      submitted.current = true;
      onSubmit(encoded);
    }, reducedMotion() ? 80 : TURN_MS);
    return () => clearTimeout(wait);
  }, [replay.solved, encoded, onSubmit]);

  useGameKeys((kind, key, event) => {
    const digit = /^[1-6]$/.test(key) ? Number(key) - 1 : -1;
    const used = digit >= 0 || key === "ArrowLeft" || key === "ArrowRight" || key === "z" || key === "Backspace" || key === "r";
    const dir = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : null;
    if (holds && dir) {
      if (kind === "down") {
        if (!event.repeat) hold(dir);
      } else if (held === dir) {
        hold(null);
        // Leaving the window lets the key go too (desktop.ts): that takes nothing.
        if (event.isTrusted) turn(dir);
      }
      return true;
    }
    if (!used || kind !== "down" || event.repeat) return used;
    if (digit >= 0) pick(digit);
    else if (key === "ArrowLeft") turn(-1);
    else if (key === "ArrowRight") turn(1);
    else back(key === "r" ? "x" : "u");
    return true;
  });

  // Easy's direction hint: the arrows on the wheels it touches show the turn that brings the train nearer, where there is one.
  const hint = useMemo(() => (deal.level === "easy" && picked >= 0 ? gearBestTurns(train, replay.pos).find((m) => m.ring === picked)?.dir : undefined), [deal.level, picked, train, replay.pos]);

  return (
    <LookStage
      look="rings"
      polish="rings"
      data-pattern-stage="rings-gear"
      data-ending={finish?.kind}
      wall={<div className="tt-deck" data-mood={finish?.kind} />}
      count={
        <PlayCount>
          <span>{replay.turns} {replay.turns === 1 ? "turn" : "turns"}</span>
          <span>Par {deal.par}</span>
        </PlayCount>
      }
      spoken={
        <p className="sr-only" role="status" aria-live="polite">
          {replay.onMarks} of {n} jewels on their marks
        </p>
      }
      actions={
        <PlayActions>
          <CornerButton icon="undo" label="Undo" disabled={busy || replay.turns === 0} onClick={() => back("u")} />
          <CornerButton icon="reset" label="Reset" disabled={busy || replay.turns === 0} onClick={() => back("x")} />
        </PlayActions>
      }
    >
      <TurntableBoard train={train} level={deal.level} pos={replay.pos} picked={finish ? -1 : picked} way={ghost ? way : (hint ?? way)} ghost={ghost} finish={finish} onPick={busy ? undefined : pick} onTurn={busy ? undefined : turn} onHold={holds ? hold : undefined} />
    </LookStage>
  );
}
