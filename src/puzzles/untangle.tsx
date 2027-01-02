/**
 * Untangle (Pattern, Dec 2026, untangleRev 1): the stage, the reveal and the intro picture.
 *
 * Beads on threads; drag the beads until no two threads cross. Touch within 22 px of a bead and drag it: on a touch
 * screen it lifts and rides 50 px above the thumb (the thumb never covers it or its threads), with the live change in
 * crossings floating above it, and drops where the thumb lets go. Steel beads (from Normal up) are pinned and refuse.
 * One drag is one move; Undo takes the last move back and Reset all of them, both free. Every drop is logged on the round
 * clock in whole board units ("ut1:…", untangle.ts) and the server replays the same log (standard/untangle.server.ts):
 * the drop that leaves no crossing is the finish. Nothing here is secret; the phone never sends a score.
 *
 * The look is Joe's signed round-3 mockup (PR 752): jewel beads on silk threads over velvet in a pewter case, on one 2D
 * canvas (untangleScene.ts; the mockup is 2D, so there is no 3D view). The figure is the crossings left, with the moves
 * crossings it started at on its right; the moves against par are a chip in the goal row.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useGoalProgress } from "@/components/duel/GameFrame";
import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { TAP_SLIP_PX } from "@/components/puzzles/touch";
import { PlayActions, PlayCount } from "@/components/frame/Placement";
import { CornerButton, LookStage } from "@/components/puzzles/pattern/looks/LookStage";
import { SilkCanvas, UNTANGLE_FINISH_MS } from "@/components/puzzles/pattern/looks/UntangleSilk";
import { UntangleBox } from "@/components/puzzles/pattern/looks/UntangleBox";
import { useLookFinish, type LookFinish } from "@/components/puzzles/pattern/looks/useLookFinish";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { prePatternDec22Pinned, usesPatternDec22 } from "@/lib/duel/patternDec22";
import { Button } from "@/design/components/Button";
import { canvasRatio } from "@/lib/battery";
import { serverNow } from "@/lib/duel/clock";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import {
  decodeUntangleLog,
  encodeUntangleLog,
  replayUntangle,
  untangleClampSpot,
  untangleCount,
  untangleDealOf,
  untangleDropProblem,
  untangleLegalRules,
  untangleTimeLimitMs,
  type UntangleEvent,
  type UntanglePuzzleData,
} from "@/lib/duel/untangle";
import { untangleInstructions } from "@/lib/duel/untangleText";
import { count, type Achieved } from "@/lib/finish/achieved";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H, type BoardFinishContext } from "@/lib/frame/puzzleFrame";
import type { SoundId } from "@/lib/fx/manifest";
import { prefersReducedMotion } from "@/lib/motion";
import { playGameCue } from "@/lib/sound";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { UT_BEAD, UT_LIFT, drawUntangle, untangleLayout, untanglePick, utToPx, utToUnits, type UtLayout, type UtScene } from "./untangleScene";
import "./untangle.css";

/** The win and loss on the board (ms), and their calm versions. */
const WIN_MS = 1_600;
const LOSS_MS = 1_000;
const FINISH_REDUCED_MS = 240;
/** A pinned bead's refusal shake (ms). */
const SHAKE_MS = 360;
const MIN_BOARD_H = 300;
/** The board's own shadow, which the frame counts when it decides whether the figure's slot has room. */
const BOARD_SHADOW = 12;

function utSound(cue: SoundId, volume = 0.6): void {
  playGameCue(cue, volume);
}

/* ================================ The board ================================ */

interface BoardProps {
  X: UtLayout;
  scene: UtScene;
  arena?: boolean;
  /** Draws the ghost thumb and its 44 px ring on a bead (the start picture's annotation is not drawn in play). */
  onDown?: ((e: ReactPointerEvent<HTMLDivElement>, x: number, y: number) => void) | undefined;
  onMove?: ((e: ReactPointerEvent<HTMLDivElement>, x: number, y: number) => void) | undefined;
  onUp?: ((e: ReactPointerEvent<HTMLDivElement>, x: number, y: number) => void) | undefined;
  /** The phone took the touch: the bead goes back. */
  onCancel?: ((e: ReactPointerEvent<HTMLDivElement>) => void) | undefined;
  testId?: string;
  /** untangleRev 2's look (looks/UntangleSilk.tsx), with its finish and the bead moved last. */
  silk?: { finish?: LookFinish | null; last?: number | undefined } | undefined;
}

function UntangleBoard({ X, scene, arena, onDown, onMove, onUp, onCancel, testId, silk }: BoardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ratio = canvasRatio();
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dw = Math.max(1, Math.round(X.bw * ratio));
    const dh = Math.max(1, Math.round(X.bh * ratio));
    if (c.width !== dw) c.width = dw;
    if (c.height !== dh) c.height = dh;
    const ctx = c.getContext("2d");
    if (ctx) drawUntangle(ctx, X, scene, ratio);
  });
  const local = (e: ReactPointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = r.width > 0 ? X.bw / r.width : 1;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  };
  const crossings = untangleCount(scene.dots, scene.edges);
  return (
    <div
      className="ut-board"
      data-game-arena={arena ? "untangle" : undefined}
      data-ut-board={testId ?? ""}
      data-silk={silk ? "" : undefined}
      data-ut-crossings={crossings}
      data-ut-layout={`${X.bw},${X.bh},${X.pad}`}
      data-ut-dots={scene.dots.map((q) => `${q[0]}.${q[1]}`).join(" ")}
      style={{ width: X.bw, height: X.bh }}
      onPointerDown={
        onDown
          ? (e) => {
              const [x, y] = local(e);
              onDown(e, x, y);
            }
          : undefined
      }
      onPointerMove={
        onMove
          ? (e) => {
              const [x, y] = local(e);
              onMove(e, x, y);
            }
          : undefined
      }
      onPointerUp={
        onUp
          ? (e) => {
              const [x, y] = local(e);
              onUp(e, x, y);
            }
          : undefined
      }
      onPointerCancel={onCancel}
    >
      {silk ? <SilkCanvas X={X} scene={scene} finish={silk.finish} last={silk.last} /> : <canvas ref={canvas} className="ut-canvas" style={{ width: X.bw, height: X.bh }} aria-hidden="true" />}
    </div>
  );
}

/* ================================ The stage ================================ */

type Finish = { kind: "win" | "loss"; at: number; reduced: boolean };
type Carry = { id: number; k: number; from: number[]; at: [number, number]; lift: number; startCount: number; press: [number, number]; moved: boolean };
/** A press that moves less than this (px) is a tap: it picks the bead up for a tap on its new spot, never a drop. */
const TAP_PX = TAP_SLIP_PX;
/** Why a drop went back, in words (untangleDropProblem's reasons a player can cause). */
const REFUSED: Readonly<Record<string, string>> = {
  "onto another bead": "Beads can’t stack",
  "a thread through a bead": "A thread can’t run through a bead",
};

function UntangleStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const deal = untangleDealOf(puzzle);
  const key = stateKey ?? `untangle:${phaseStartedAt}`;
  const [events, setEvents] = useStageState<UntangleEvent[]>(key, "utEvents", () => []);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [carry, setCarry] = useState<Carry | null>(null);
  /** The bead picked by a tap, waiting for a tap on its new spot. */
  const [picked, setPicked] = useState<number | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const [shake, setShake] = useState<{ k: number; at: number } | null>(null);
  const [, setTick] = useState(0);
  const submitted = useRef(false);
  const framed = usePuzzleFrameOn();
  const silk = usesPatternDec22(puzzle, "untangle");

  const encoded = encodeUntangleLog(events);
  useEffect(() => {
    if (deal) onDraftAnswer?.(encoded);
  }, [encoded]); // eslint-disable-line react-hooks/exhaustive-deps

  const rp = useMemo(() => (deal ? replayUntangle(deal, events) : null), [deal, events]);
  const won = !!rp?.finished;
  useEffect(() => {
    if (!deal || submitted.current || locked || !won) return;
    submitted.current = true;
    onSubmit(encoded);
  }, [won, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const over = useRef(false);
  const playing = !!deal && !locked && !won && !finish && !over.current;
  const at = () => Math.max(Math.round(serverNow() - phaseStartedAt), events[events.length - 1]?.t ?? 0);

  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const controls = region.querySelector<HTMLElement>("[data-ut-dock]");
    const read = () => {
      const w = Math.floor(el.clientWidth) || 360;
      if (silk) {
        const tall = Math.floor(el.clientHeight) || 560;
        setBox((prev) => (prev && prev.w === w && prev.h === tall ? prev : { w, h: tall }));
        return;
      }
      const slot = framed ? FIGURE_SLOT_H + 2 * FIGURE_GAP + 2 * BOARD_TRAY_PAD : 0;
      const h = Math.floor(Math.max(MIN_BOARD_H, region.clientHeight - (controls?.offsetHeight ?? 80) - 8 - slot - BOARD_SHADOW));
      setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    ro.observe(el);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [framed, silk]);
  const X = useMemo(() => (box ? (silk ? { ...untangleLayout(box.w + 6, box.h), bh: box.h - 4 } : untangleLayout(box.w, box.h)) : null), [box, silk]);

  const dots = rp?.dots ?? [];
  // The carried bead's live spot (units, whole and on the board) and the crossings there.
  const live = useMemo(() => {
    if (!carry || !X || !deal) return null;
    const [ux, uy] = utToUnits(X, carry.at[0], carry.at[1] - carry.lift);
    const spot = untangleClampSpot(ux, uy);
    const next = dots.map((q, k) => (k === carry.k ? spot : q));
    return { spot, dots: next, delta: untangleCount(next, deal.edges) - carry.startCount };
  }, [carry, X, deal, dots]);

  const down = (e: ReactPointerEvent<HTMLDivElement>, x: number, y: number) => {
    if (!playing || !deal || !X) return;
    let chosen = picked;
    if (carry && carry.id !== e.pointerId) {
      // Two quick thumbs: a bead only tapped is picked as the next finger lands; one on the move keeps its finger.
      if (carry.moved && !e.isPrimary) return;
      if (!carry.moved) chosen = picked === carry.k ? null : carry.k;
      setPicked(chosen);
      setCarry(null);
    }
    const k = untanglePick(X, dots, x, y);
    setRefused(null);
    if (k < 0) {
      // A tap on an open spot: the picked bead goes there.
      if (chosen === null) return;
      setPicked(null);
      const [ux, uy] = utToUnits(X, x, y);
      drop(chosen, untangleClampSpot(ux, uy));
      return;
    }
    if (deal.pins.includes(k)) {
      setShake({ k, at: performance.now() });
      utSound("untangle.pinned", 0.5);
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    // A thumb or a pen carries the bead above itself; a mouse carries it under the pointer.
    const lift = e.pointerType === "mouse" ? 0 : UT_LIFT;
    const [bx, by] = utToPx(X, dots[k]!);
    // The bead rides where it was: the finger's offset is kept until it has moved the lift's height.
    setCarry({ id: e.pointerId, k, from: dots[k]!.slice(), at: [x + (bx - x), by + lift], lift, startCount: untangleCount(dots, deal.edges), press: [x, y], moved: false });
    utSound("untangle.lift", 0.45);
  };
  const slid = (c: Carry, x: number, y: number) => c.moved || Math.hypot(x - c.press[0], y - c.press[1]) >= TAP_PX;
  const move = (e: ReactPointerEvent<HTMLDivElement>, x: number, y: number) => {
    if (carry?.id !== e.pointerId) return;
    const moved = slid(carry, x, y);
    if (moved) setCarry({ ...carry, at: [x, y], moved });
  };
  const cancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (carry?.id === e.pointerId) setCarry(null);
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>, x: number, y: number) => {
    if (carry?.id !== e.pointerId || !deal || !X) return;
    setCarry(null);
    if (!slid(carry, x, y)) {
      setPicked(picked === carry.k ? null : carry.k);
      return;
    }
    setPicked(null);
    const [ux, uy] = utToUnits(X, x, y - carry.lift);
    drop(carry.k, untangleClampSpot(ux, uy));
  };
  /** One relocation, however it was made: refused where the server would refuse it, else logged. */
  const drop = (bead: number, [sx, sy]: [number, number]) => {
    if (!playing || !deal) return;
    const why = untangleDropProblem(deal, dots, bead, sx, sy);
    if (why) {
      setRefused(REFUSED[why] ?? null);
      return;
    }
    const before = untangleCount(dots, deal.edges);
    setEvents([...events, { k: "m" as const, d: bead, x: sx, y: sy, t: at() }]);
    const after = dots.map((q, k) => (k === bead ? [sx, sy] : q));
    const left = untangleCount(after, deal.edges);
    utSound(left === 0 ? "untangle.untangled" : left < before ? "untangle.clear" : "untangle.drop", 0.5);
  };
  const undo = () => {
    if (!playing || !rp || rp.moves === 0) return;
    setPicked(null);
    setEvents([...events, { k: "u", t: at() }]);
    utSound("untangle.drop", 0.35);
  };
  const reset = () => {
    if (!playing || !rp || rp.moves === 0) return;
    setPicked(null);
    setEvents([...events, { k: "r", t: at() }]);
    utSound("untangle.drop", 0.35);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "z" || e.key === "Z") undo();
      else if (e.key === "r" || e.key === "R") reset();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // A frame clock only while something moves (a shake, the finish).
  const nowMs = performance.now();
  const shakeK = shake ? (nowMs - shake.at) / SHAKE_MS : 1;
  const finishLive = !!finish && nowMs - finish.at < (finish.kind === "win" ? WIN_MS : LOSS_MS) + 200;
  const moving = shakeK < 1 || finishLive;
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const frame = () => {
      setTick((v) => v + 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });

  const olderFinish = {
    win: (fin: BoardFinishContext) => {
      lightBoardFinish(fin);
      setFinish({ kind: "win", at: performance.now(), reduced: fin.reduced });
      return fin.reduced ? FINISH_REDUCED_MS : WIN_MS;
    },
    loss: (fin: BoardFinishContext) => {
      lightBoardFinish(fin);
      setFinish({ kind: "loss", at: performance.now(), reduced: fin.reduced });
      return fin.reduced ? FINISH_REDUCED_MS : LOSS_MS;
    },
  };
  const ending = useLookFinish("untangle", !silk);
  useBoardFinish(silk ? {} : olderFinish);

  over.current = Boolean(ending);

  // The look says a refusal in the count's place for a moment.
  useEffect(() => {
    if (!silk || !refused) return;
    const id = setTimeout(() => setRefused(null), 1_600);
    return () => clearTimeout(id);
  }, [silk, refused]);

  const lost = (silk ? ending : finish)?.kind === "loss";
  const left = live ? untangleCount(live.dots, deal?.edges ?? []) : (rp?.crossings ?? 0);
  const moves = rp?.moves ?? 0;
  useFrameFigure(
    deal && !silk
      ? {
          value: left,
          unit: left === 1 ? "crossing" : "crossings",
          layout: "row",
          side: [{ kind: "pill", label: "Started at", value: deal.start }],
          ...(won ? { tone: "gold" as const } : lost ? { tone: "warn" as const } : {}),
        }
      : null,
  );

  // The moves against par: a chip in the goal row, as on the mockup (amber once over par, untangle.css).
  useGoalProgress(deal && !silk ? { done: moves, total: deal.par, text: `Moves ${moves} · par ${deal.par}` } : null);

  if (!deal || !rp) return null;
  const glow = won ? (finish ? (finish.reduced ? 1 : Math.min(1, (nowMs - finish.at) / WIN_MS)) : 1) : 0;
  const scene: UtScene = {
    dots: live ? live.dots : rp.dots,
    edges: deal.edges,
    pins: deal.pins,
    drag: carry ? { k: carry.k, from: carry.from } : picked !== null && playing ? { k: picked, from: dots[picked]! } : null,
    delta: live ? live.delta : null,
    finish: won ? "win" : lost ? "loss" : null,
    glow,
    shake: shake && shakeK < 1 ? { k: shake.k, t: shakeK, still: prefersReducedMotion() } : null,
  };
  const status = won ? "Untangled" : lost ? "Still tangled" : `${left} ${left === 1 ? "crossing" : "crossings"} left, ${moves} ${moves === 1 ? "move" : "moves"}, par ${deal.par}`;
  if (silk) {
    const lastMove = [...events].reverse().find((e) => e.k === "m");
    return (
      <LookStage
        data-ending={ending?.kind}
        look="untangle"
        polish="untangle"
        wall={<div className="us-wall" />}
        data-ut-stage=""
        data-level={deal.level ?? "normal"}
        data-ut-finish={ending?.kind ?? (won ? "win" : undefined)}
        data-ut-moves={String(moves)}
        count={
          <PlayCount>
            {refused ? (
              <span data-ut-note="refused">{refused}</span>
            ) : (
              <>
                <span>{moves} {moves === 1 ? "move" : "moves"}</span>
                <span>Par {deal.par}</span>
                <span>{left} {left === 1 ? "crossing" : "crossings"}</span>
              </>
            )}
          </PlayCount>
        }
        spoken={
          <span className="sr-only" role="status">
            {status}
          </span>
        }
        actions={
          ending ? null : (
            <PlayActions>
              <CornerButton icon="undo" label="Undo" data-ut-undo="" disabled={!playing || moves === 0} onClick={undo} />
              <CornerButton icon="reset" label="Reset" data-ut-reset="" disabled={!playing || moves === 0} onClick={reset} />
            </PlayActions>
          )
        }
      >
        <div ref={space} className="us-space">
          {X ? <UntangleBoard X={X} scene={scene} silk={{ finish: ending, last: lastMove?.k === "m" ? lastMove.d : undefined }} onDown={playing ? down : undefined} onMove={carry ? move : undefined} onUp={carry ? up : undefined} onCancel={cancel} /> : null}
        </div>
      </LookStage>
    );
  }
  return (
    <div className="ut-stage" data-stage-column="2" data-ut-stage="" data-level={deal.level ?? "normal"} data-ut-finish={finish?.kind ?? (won ? "win" : undefined)} data-ut-moves={moves} data-ut-over={moves > deal.par ? "" : undefined}>
      <div ref={space} className="ut-space">
        {X ? <UntangleBoard X={X} scene={scene} arena onDown={playing ? down : undefined} onMove={carry ? move : undefined} onUp={carry ? up : undefined} onCancel={cancel} /> : null}
      </div>
      <div className="ut-dock" data-ut-dock="" data-game-controls="buttons">
        <span className="sr-only" role="status">
          {status}
        </span>
        <div className="ut-row">
          <Button variant="secondary" size={50} className="ut-btn" data-ut-undo="" disabled={!playing || moves === 0} onClick={undo}>
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7 5 3 9l4 4M3.5 9H12a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Undo (free)
          </Button>
          <Button variant="secondary" size={50} className="ut-btn" data-ut-reset="" disabled={!playing || moves === 0} onClick={reset}>
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M16 10a6 6 0 1 1-2-4.5M16 3v4h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Reset (free)
          </Button>
        </div>
        <p className="ut-rule" data-ut-note={refused ? "refused" : picked !== null ? "picked" : undefined}>{refused ? `${refused} · no move spent` : picked !== null ? "Now tap where it goes" : deal.pins.length ? "Steel beads are pinned · one drag is one move" : "One drag is one move · Undo is free"}</p>
      </div>
    </div>
  );
}

/* ================================ The intro picture ================================ */

/** A fixed small board for the round intro: five beads, one out of place, two crossings, one pinned. */
const INTRO: Pick<UntanglePuzzleData, "dots" | "edges" | "pins"> = {
  dots: [
    [200, 180],
    [760, 200],
    [760, 780],
    [180, 800],
    [920, 500],
  ],
  edges: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 0],
    [4, 3],
  ],
  pins: [1],
};

function UntangleIntroExample() {
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 320);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const X = useMemo(() => (w > 0 ? untangleLayout(w, Math.round(Math.min(320, Math.max(240, w * 0.8)))) : null), [w]);
  return (
    <div ref={el} className="ut-example" data-ut-example="">
      {X ? <UntangleBoard X={X} scene={INTRO} silk={prePatternDec22Pinned() ? undefined : {}} testId="intro" /> : null}
    </div>
  );
}

/* ================================ The reveal ================================ */

/** A finish that has already run: the reveal's mint threads. */
const SETTLED: LookFinish = { kind: "win", progress: () => 1 };

function UntangleReveal({ puzzle: stored, myAnswer }: PuzzleRevealProps) {
  const deal = untangleDealOf(stored);
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 340);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const rp = useMemo(() => {
    if (!deal) return null;
    return replayUntangle(deal, decodeUntangleLog(myAnswer ?? "", untangleTimeLimitMs(deal)).events);
  }, [deal, myAnswer]);
  const X = useMemo(() => (w > 0 ? untangleLayout(w + 16, Math.round(Math.min(420, Math.max(300, w * 1.1)))) : null), [w]);
  if (!deal || !rp) return null;
  // The par drags: where each bead started, numbered, and the drag that brought it to the proved layout.
  const home = deal.home ?? null;
  const order = deal.order ?? [];
  const marks = home ? order.map((k, i) => ({ from: deal.dots[k]!, to: home[k]!, n: i + 1 })) : [];
  const shown: UtScene = home ? { dots: home, edges: deal.edges, pins: deal.pins, finish: "win", glow: 1, marks } : { dots: rp.dots, edges: deal.edges, pins: deal.pins };
  const silk = usesPatternDec22(stored, "untangle");
  const secs = rp.finishMs != null ? Math.round(rp.finishMs / 1000) : null;
  return (
    <>
      <RevealNumbers
        testId="untangle"
        items={[
          { id: "moves", label: rp.finished ? "Untangled in" : "Moves", value: `${rp.moves}`, tone: rp.finished ? "gold" : "warn" },
          { id: "par", label: "Par", value: deal.par, ...(rp.finished && rp.moves <= deal.par ? { tone: "good" as const } : {}) },
          { id: "left", label: rp.finished ? "Started at" : "Crossings left", value: rp.finished ? deal.start : `${rp.crossings} of ${deal.start}` },
          secs !== null ? { id: "time", label: "Time", value: `${secs} s` } : null,
        ]}
      />
      <RevealPanel title={`Untangled in ${deal.par}`} testId="untangle">
        <div ref={el} className="ut-reveal-board" data-ut-reveal="">
          {X ? <UntangleBoard X={X} scene={shown} silk={silk ? { finish: home ? SETTLED : null } : undefined} testId="reveal" /> : null}
        </div>
        <RevealCaption>{`Numbered: where each bead started · ${deal.n} beads · par ${deal.par} · same beads for everyone`}</RevealCaption>
      </RevealPanel>
    </>
  );
}

/** Stage 12's shared finish: the moves against par when untangled, else the crossings cleared, from the server's replay. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = untangleDealOf(puzzle);
  if (!deal) return null;
  const rp = replayUntangle(deal, decodeUntangleLog(answer ?? "", untangleTimeLimitMs(deal)).events);
  if (rp.finished) {
    const over = rp.moves - deal.par;
    return { text: over <= 0 ? `${rp.moves} moves, on par` : `${rp.moves} moves, ${over} over par` };
  }
  return count(Math.max(0, deal.start - (untangleLegalRules(deal) ? rp.crossings : rp.least)), deal.start, "crossings gone", { one: "crossing gone" });
}

export const untanglePuzzle: PuzzleDefinition = {
  key: "untangle",
  name: gameDisplayName("untangle"),
  category: "pattern",
  // Normal's clock; each stored deal carries its level's (`timeLimitMs`, untangleLevels.ts).
  timeLimitMs: 75_000,
  revealMs: 6_000,
  generate: () =>
    ({
      type: "untangle",
      untangleRev: 1,
      n: 5,
      par: 1,
      timeLimitMs: 75_000,
      fullByMs: 30_000,
      dots: INTRO.dots.map((q) => q.slice()),
      edges: INTRO.edges.map((q) => q.slice()),
      pins: INTRO.pins.slice(),
      start: untangleCount(INTRO.dots, INTRO.edges),
    }) satisfies UntanglePuzzleData,
  /** Graded from the drop log on the server; the score is the server's. */
  check: () => false,
  revealHeading: "The par drags",
  IntroExample: UntangleIntroExample,
  Stage: UntangleStage,
  Reveal: UntangleReveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: UNTANGLE_FINISH_MS, Box: UntangleBox }),
};

/** The definition's parts with its help words (untangleText.ts), as the first half's checks read them. */
export const untanglePuzzleParts = { ...untanglePuzzle, instructions: untangleInstructions() };

export { UntangleStage, UntangleReveal, UntangleIntroExample };
