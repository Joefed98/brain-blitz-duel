/**
 * Turntable's live round as a gear train (ringsRev 5, comebacks build 2, 18 Dec 2026; Joe's signed-off gallery,
 * docs/mockups/retired-return-dec-2026/rings/). Tap a ring to pick it (its reach shows: a violet halo, a dashed halo and
 * a spark on each ring it touches, a light veil over the rest), then Left or Right turns it one step and every ring it
 * touches one of its own steps the other way.
 *
 * The answer is the action log (turns, Undo, Reset, each with its round-clock time); the server replays it
 * (ringsGear.ts replayGear) and grades. The phone shows the same replay. Picking is not logged: it changes nothing.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { serverNow } from "@/lib/duel/clock";
import { useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { prefersReducedMotion } from "@/lib/motion";
import { canvasRatio } from "@/lib/battery";
import { markWebglFailed } from "@/lib/three/gate";
import {
  GEAR_COLOUR_NAMES,
  encodeGear,
  gearBestTurns,
  gearNeighbours,
  gearPar,
  gearPickable,
  gearSteps,
  gearTrain,
  gearTurn,
  replayGear,
  type GearAction,
  type GearDeal,
  type GearTrain,
} from "@/lib/duel/ringsGear";
import { GEAR_LEAN_DEG, gearPlateLayout, gearPose, type GearPlateLayout, type GearPlatePose } from "@/lib/three/ringsGearBoard";
import { loadRingsGear3d, ringsGear3dWanted, type RingsGear3dView } from "@/lib/three/ringsGearGate";
import { soundCue } from "@/puzzles/logicFx";
import type { PuzzleStageProps } from "@/puzzles/types";
import { CostLabel } from "@/components/puzzles/CostLabel";
import { RingsGearPlate, type GearTag } from "./RingsGearPlate";

/** Seconds a turn takes on screen (the gallery's clip turns in about 0.65 s; a little quicker in play). */
export const GEAR_TURN_S = 0.36;
const GEAR_TURN_S_REDUCED = 0.08;

/** The plate's box for an arena: the frame's figure slot is kept clear above it on a phone's live round. */
function plateBox(w: number, h: number, frameOn: boolean): { w: number; h: number } {
  const reserve = frameOn ? FIGURE_SLOT_H + 2 * FIGURE_GAP + 2 * BOARD_TRAY_PAD + 2 : 0;
  return { w: Math.max(200, Math.floor(w)), h: Math.max(240, Math.floor(h - reserve)) };
}

/** The 3D view behind the plate (on WebGL; the 2D plate otherwise). */
export function useRingsGear3d(live: boolean): { canvas: React.RefObject<HTMLCanvasElement | null>; view: RingsGear3dView | null; off: () => void } {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [want, setWant] = useState(false);
  const [view, setView] = useState<RingsGear3dView | null>(null);
  useEffect(() => {
    if (live) setWant(ringsGear3dWanted());
  }, [live]);
  useEffect(() => {
    if (!want) return;
    const node = canvas.current;
    if (!node) return;
    let alive = true;
    let made: RingsGear3dView | null = null;
    void loadRingsGear3d().then((mod) => {
      if (!alive || !mod) {
        if (alive) setWant(false);
        return;
      }
      try {
        made = mod.create(node, () => {
          markWebglFailed();
          setWant(false);
        });
      } catch {
        made = null;
      }
      if (!made) setWant(false);
      else setView(made);
    });
    return () => {
      alive = false;
      setView(null);
      try {
        made?.dispose();
      } catch {
        /* display only */
      }
    };
  }, [want]);
  const off = useCallback(() => setWant(false), []);
  return { canvas, view: want ? view : null, off };
}

/** The plate's layout for an arena: leaned for the 3D view, straight down for the 2D plate. */
export function useGearLayout(train: GearTrain, arena: React.RefObject<HTMLDivElement | null>, frameOn: boolean, three: boolean, fallback = { w: 360, h: 560 }): GearPlateLayout {
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const el = arena.current;
    if (!el) return;
    const measure = () => {
      const next = plateBox(el.clientWidth, el.clientHeight, frameOn);
      setSize((s) => (s.w === next.w && s.h === next.h ? s : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [arena, frameOn]);
  return useMemo(() => gearPlateLayout(train, size.w, size.h, three ? GEAR_LEAN_DEG : 0), [train, size.w, size.h, three]);
}

/** Draws a pose on the 3D view each render (any throw falls back to 2D for the visit). */
export function useDraw3d(three: ReturnType<typeof useRingsGear3d>, train: GearTrain, layout: GearPlateLayout, pose: GearPlatePose): void {
  const view = three.view;
  useEffect(() => {
    if (!view) return;
    try {
      if (!ringsGear3dWanted()) {
        three.off();
        return;
      }
      view.draw(train, layout, pose, canvasRatio());
    } catch {
      markWebglFailed();
      three.off();
    }
  });
}

interface TurnAnim {
  from: number[];
  ring: number;
  dir: 1 | -1;
  startedAt: number;
  dur: number;
}

/** How many of its own steps a ring is from its mark (the shorter way). */
function stepsOut(p: number, steps: number): number {
  return Math.min(p, steps - p);
}

const WORDS = ["", "one", "two", "three", "four"];

export function RingsGearStage({ deal, stateKey = "rings", locked, onSubmit, onDraftAnswer, roundNow = serverNow, phaseStartedAt }: PuzzleStageProps & { deal: GearDeal }) {
  const train = gearTrain(deal.level);
  const n = train.rings.length;
  const steps = useMemo(() => gearSteps(train), [train]);
  const ids = `rg${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const frameOn = usePuzzleFrameOn();
  const arena = useRef<HTMLDivElement | null>(null);
  const three = useRingsGear3d(true);
  const layout = useGearLayout(train, arena, frameOn, three.view !== null);
  const [actions, setActions] = useStageState<GearAction[]>(stateKey, "gearActions", () => []);
  const encoded = useMemo(() => encodeGear(actions), [actions]);
  const replay = useMemo(() => replayGear(deal, encoded), [deal, encoded]);
  const [picked, setPicked] = useState(-1);
  const [coach, setCoach] = useState(true);
  const [anim, setAnim] = useState<TurnAnim | null>(null);
  const [, setTick] = useState(0);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const submitted = useRef(false);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const clockMs = () => Math.max(0, Math.round(roundNow() - phaseStartedAt));
  const busy = locked || replay.solved || submitted.current || finish !== null;

  const pick = (ring: number) => {
    if (busy || !gearPickable(train, ring)) return;
    soundCue("rings.gearPick");
    setCoach(false);
    setPicked(ring);
  };
  const turn = (dir: 1 | -1) => {
    if (busy || picked < 0) return;
    setCoach(false);
    const from = replay.pos.slice();
    const to = gearTurn(train, from, picked, dir);
    soundCue("rings.gearTurn");
    if (to.some((p, j) => p === 0 && from[j] !== 0)) soundCue("rings.jewelOn");
    setActions((cur) => [...cur, { k: dir > 0 ? "r" : "l", i: picked, t: clockMs() }]);
    setAnim({ from, ring: picked, dir, startedAt: performance.now(), dur: prefersReducedMotion() ? GEAR_TURN_S_REDUCED : GEAR_TURN_S });
  };
  const undo = () => {
    if (busy || replay.turns === 0) return;
    setAnim(null);
    setActions((cur) => [...cur, { k: "u", t: clockMs() }]);
  };
  const reset = () => {
    if (busy || replay.turns === 0) return;
    setAnim(null);
    setActions((cur) => [...cur, { k: "x", t: clockMs() }]);
  };

  // The turn plays out; a solving turn submits once it lands.
  useEffect(() => {
    if (!anim) return;
    let raf = 0;
    const step = () => {
      const t = (performance.now() - anim.startedAt) / 1000;
      if (t >= anim.dur) {
        setAnim(null);
        return;
      }
      setTick((v) => v + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [anim]);
  useEffect(() => {
    if (replay.solved && !anim && !submitted.current) {
      submitted.current = true;
      onSubmit(encoded);
    }
  }, [replay.solved, anim, encoded, onSubmit]);

  useGameKeys((kind, key, event) => {
    const digit = /^[1-6]$/.test(key) ? Number(key) - 1 : -1;
    const used = digit >= 0 || key === "ArrowLeft" || key === "ArrowRight" || key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (digit >= 0) pick(digit);
    else if (key === "ArrowLeft") turn(-1);
    else if (key === "ArrowRight") turn(1);
    else if (key === "r") reset();
    else undo();
    return true;
  });

  useBoardFinish({
    win: () => {
      setFinish("win");
      return prefersReducedMotion() ? 240 : 1200;
    },
    loss: () => {
      setFinish("loss");
      return prefersReducedMotion() ? 240 : 1000;
    },
    // "Out of time" with the count on the board stands in for the shared "At the buzzer" tally (as drawn).
    replacesTally: true,
  });

  const t = anim ? Math.min(1, (performance.now() - anim.startedAt) / 1000 / anim.dur) : 1;
  const eased = t * t * (3 - 2 * t);
  const pose = gearPose(train, replay.pos, {
    picked: finish ? -1 : picked,
    turn: anim && t < 1 ? { from: anim.from, ring: anim.ring, dir: anim.dir, t: eased } : null,
    finish,
  });
  useDraw3d(three, train, layout, pose);

  // The figure: turns against par, and the jewels on their marks.
  const turns = replay.turns;
  useFrameFigure({ layout: "lead", value: turns, of: `par ${deal.par}`, label: "Turns", sub: `${replay.onMarks} of ${n} jewels on their marks`, ...(turns > deal.par ? { tone: "caution" as const } : {}) });

  // Tags in the world: ×2 on each pinion, Locked, the Easy hint, "one more" a turn from the solve, a stray at the buzzer.
  const tags: GearTag[] = [];
  layout.rings.forEach((r) => {
    if (r.kind === "P") tags.push({ ring: r.i, text: "×2", tone: "pin", dy: -22 });
  });
  if (train.locked >= 0) tags.push({ ring: train.locked, dv: 0.55, text: "Locked" });
  const left = gearPar(train, replay.pos);
  if (finish === null && picked >= 0 && !anim && !replay.solved) {
    const best = gearBestTurns(train, replay.pos).filter((m) => m.ring === picked);
    if (left === 1 && best[0]) tags.push({ ring: picked, dv: 0.62, text: `${GEAR_COLOUR_NAMES[picked]}: one more` });
    else if (deal.level === "easy" && best[0]) tags.push({ ring: picked, dv: 0.7, text: `Next: ${best[0].dir > 0 ? "right" : "left"}` });
  }
  if (finish === "loss") {
    const off = replay.pos.findIndex((p) => p !== 0);
    if (off >= 0) {
      const k = stepsOut(replay.pos[off]!, steps[off]!);
      tags.push({ ring: off, dv: 0.62, text: `✕ ${WORDS[k] ?? k} step${k === 1 ? "" : "s"} out`, tone: "red" });
    }
  }

  const secs = replay.solvedAtMs !== null ? Math.round(replay.solvedAtMs / 1000) : null;
  const pickedName = picked >= 0 ? GEAR_COLOUR_NAMES[picked] : null;
  const turning = anim && t < 1 ? anim.dir : 0;

  return (
    <div data-pattern-stage="rings-gear" data-stage-column="" data-rg-finish={finish ?? undefined} className="rg-stage relative flex min-h-0 flex-1 flex-col">
      <div ref={arena} data-game-arena="pattern" className="rg-arena relative flex min-h-0 flex-1 flex-col items-center justify-end">
        {!frameOn ? (
          <p className="rg-figure-twin" data-figure-twin="">
            {turns} / par {deal.par}, {replay.onMarks} of {n} jewels on their marks
          </p>
        ) : null}
        <div className="rg-plate-wrap relative" style={{ width: layout.width, height: layout.height }}>
          {three.view !== null || three.canvas ? <canvas ref={three.canvas} className="rg-3d" aria-hidden="true" style={{ width: layout.width, height: layout.height, visibility: three.view ? "visible" : "hidden" }} /> : null}
          <RingsGearPlate train={train} layout={layout} pose={pose} artHidden={three.view !== null} onPick={busy ? undefined : pick} tags={tags} ids={ids}>
            {coach && finish === null && turns === 0 ? (
              <div className="rg-coach" data-rg-coach="">
                <b>Tap a ring, then turn it</b>
                <small>Only the rings it touches (lit blue) turn, the other way. A small ring marked ×2 turns twice as far.</small>
              </div>
            ) : null}
            {finish === "win" ? <div className="rg-sweep" aria-hidden="true" /> : null}
            {finish === "win" ? (
              <div className="rg-finish" data-kind="win">
                <span className="rg-finish-big">Lined up!</span>
                <span className="rg-finish-small">
                  {turns} turn{turns === 1 ? "" : "s"}, {turns <= deal.par ? "at par" : `${turns - deal.par} over par`}
                  {secs !== null ? `, ${secs} s` : ""}
                </span>
              </div>
            ) : finish === "loss" ? (
              <div className="rg-finish" data-kind="loss">
                <span className="rg-finish-big">Out of time</span>
                <span className="rg-finish-small">
                  {replay.onMarks} of {n} jewels on their marks
                </span>
              </div>
            ) : null}
          </RingsGearPlate>
        </div>
      </div>
      <div data-game-controls="actions" className="rg-controls">
        <div className="ldock rg-controls-row" data-logic-dock="rings">
          <button type="button" className="ldock-btn rg-ctl" data-puzzle-label="" disabled={busy || turns === 0} onClick={undo}>
            <CostLabel word="Undo" cost="free" />
          </button>
          <button type="button" className="ldock-btn rg-ctl rg-turn" data-puzzle-label="" data-on={turning < 0 ? "" : undefined} disabled={busy || picked < 0} onClick={() => turn(-1)} aria-label="Turn left">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M9 5H4v5" />
              <path d="M4.5 9.5A8 8 0 1 1 6 17" />
            </svg>
            Left
          </button>
          <button type="button" className="ldock-btn rg-ctl rg-turn" data-puzzle-label="" data-on={turning > 0 ? "" : undefined} disabled={busy || picked < 0} onClick={() => turn(1)} aria-label="Turn right">
            Right
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M15 5h5v5" />
              <path d="M19.5 9.5A8 8 0 1 0 18 17" />
            </svg>
          </button>
          <button type="button" className="ldock-btn rg-ctl" data-puzzle-label="" disabled={busy || turns === 0} onClick={reset}>
            <CostLabel word="Reset" cost="free" />
          </button>
        </div>
        <p className="rg-hint">
          {pickedName && finish === null && !replay.solved ? (
            <>
              Picked: <b>{pickedName}</b> · {gearNeighbours(train)[picked]!.map((j) => GEAR_COLOUR_NAMES[j]).join(", ")} {gearNeighbours(train)[picked]!.length === 1 ? "turns" : "turn"} the other way
            </>
          ) : (
            "Tap a ring to pick it"
          )}
        </p>
      </div>
    </div>
  );
}
