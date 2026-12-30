/**
 * Tight Fit (Pattern, tightFitRev 2, Dec 2026): walls come down a tunnel, each with a shape cut out of it. Turn the glass
 * crystal until its outline is the hole: swipe to roll it, tap a side to spin it, hold Charge to bring the wall closer. The sim is
 * lib/arcade/tightfit.ts; the server replays the log against the stored walls and keeps its own score.
 */
import { useEffect, useId, useMemo, useRef, type PointerEvent } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { Button } from "@/design/components";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import { gameSheet } from "@/lib/arcade/gameSheets.renderer";
import {
  TF_CCW,
  TF_CHARGE,
  TF_CHECKPOINT_INTERVAL,
  TF_CW,
  TF_DOWN,
  TF_EASE,
  TF_INPUT,
  TF_LEFT,
  TF_RIGHT,
  TF_UP,
  tfHoleSquares,
  tfNeat,
  tfPlan,
  tightFitCheckpoint,
  tightFitGameFor,
  tightFitIsOver,
  tightFitScore,
  TIGHT_FIT_REV,
  type TightFitLevel,
  type TightFitState,
  type TightFitWall,
} from "@/lib/arcade/tightfit";
import { dealTightFit } from "@/lib/arcade/tightfitDeal";
import { drawTightFit, drawTightFitReveal, TF_H, TF_W, TIGHT_FIT_FINISH_MS, TIGHT_FIT_SHEETS, tightFitOutcome, tightFitScene } from "@/lib/arcade/tightfit.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeTightFitRun, replayTightFitRun, TIGHTFIT_TIME_MS, type TightFitPuzzleData } from "@/lib/duel/tightfit";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { count, type Achieved } from "@/lib/finish/achieved";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { playSlotOr } from "@/lib/sound";

import { tightFitLine } from "./newGameLines";
import { TightFitBoxView } from "./tightfitBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

const BG = "#070a1c";
/** A swipe in world px. Only original deals share the swipe area with hold-to-charge. */
const SWIPE_PX = 26;
const HOLD_TICKS = 14;
/** After a swipe a finger rests this long before the same touch can swipe again. */
const REST_TICKS = 7;
interface Finger {
  x: number;
  y: number;
  lx: number;
  ly: number;
  rest: number;
  ready: boolean;
  swiped: boolean;
  charging: boolean;
}

/* ---------------------------------- Intro ---------------------------------- */

/** Same projection as the tunnel. One clockwise spin fits the gold L through the three-cell opening. */
function IntroExample() {
  const id = useId();
  const crystal = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="44" height="44" fill={`url(#${id})`} stroke="#fff3c4" strokeWidth="2" />
      <path d="M4 5H39L35 9H4Z" fill="#fff3c4" opacity=".65" />
      <path d="M4 40H40V4L36 8V36H8Z" fill="#ed8412" opacity=".75" />
    </g>
  );
  return (
    <svg
      viewBox="0 0 320 284"
      role="img"
      aria-label="Spin right to fit the three cubes through the hole."
      className="block w-full"
      style={{ background: "#062825" }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffdb62" />
          <stop offset="1" stopColor="#ff991c" />
        </linearGradient>
      </defs>
      <image href="/tightfit/cave.webp" x="0" y="-128" width="320" height="650" />
      <rect width="320" height="284" fill="#021c20" opacity=".48" />
      <rect x="86" y="10" width="148" height="151" fill="#0b5149" stroke="#e2c07a" />
      <image href="/tightfit/wall.webp" x="86" y="10" width="148" height="151" />
      <path d="M126 51H194V85H160V119H126Z" fill="#031719" stroke="#d8fffa" strokeWidth="5" />
      <path d="M126 51H160V85H194V119H126Z" stroke="#ffc94a" strokeDasharray="6 5" fill="none" strokeWidth="2.5" />
      {crystal(116, 178)}
      {crystal(116, 222)}
      {crystal(160, 222)}
      <g transform="translate(246 224)">
        <circle r="30" fill="#03211f" stroke="#b1fff2" strokeWidth="1.8" />
        <path d="M-13 5A14 14 0 1 1 13 5M5 0L13 8L20 -2" fill="none" stroke="#f8f7ee" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/* ---------------------------------- Stage ---------------------------------- */

/** The sound observer: each turn, the charge, a wall passed (a clean one its own sound), a crash. Display only. */
function tightFitSounds() {
  let seen: { turned: number; charge: number; done: number } | null = null;
  return {
    frame(s: TightFitState, _running: boolean) {
      const now = { turned: s.turned?.tick ?? 0, charge: s.charge, done: s.done.length };
      if (seen) {
        if (now.turned > seen.turned) playSlotOr("tightfit.turn", "shared.celebrate.countTick", 0.45);
        if (now.charge && !seen.charge) playSlotOr("tightfit.charge", "shared.celebrate.countTick", 0.3, 0.7);
        if (now.done > seen.done) {
          const last = s.done[now.done - 1]!;
          if (!last.ok) playSlotOr("tightfit.crash", "shared.celebrate.crackle1", 0.85);
          else if (tfNeat(s.walls, s.done, now.done - 1)) playSlotOr("tightfit.neat", "shared.celebrate.chime", 0.6);
          else playSlotOr("tightfit.pass", "shared.celebrate.countTick", 0.6);
        }
      }
      seen = now;
    },
    stop() {},
  };
}

/** One live frame; once the run is over its finish plays, on the shared round end's clock or from the first frame after. */
function drawStage(ctx: CanvasRenderingContext2D, s: TightFitState, size: CanvasSize): void {
  const outcome = tightFitOutcome(s);
  const shared = roundEndNow("tightfit");
  const full = TIGHT_FIT_FINISH_MS[outcome.result] / 1000;
  const still = reducedMotion();
  const seconds = !tightFitIsOver(s) ? 0 : shared ? looksEndSeconds(shared, TIGHT_FIT_FINISH_MS, performance.now()) : still ? full : finishPlaqueAge(ctx, s.tick, "tightfit") / 1000;
  drawTightFit(ctx, s, { size, still, end: { outcome: (shared?.outcome ?? outcome).result, s: Math.min(full, seconds) } });
}

const act = (a: number) => ({ k: TF_INPUT, a, b: 0, c: 0 });
const KEYS: Readonly<Record<string, number>> = { ArrowLeft: TF_LEFT, ArrowRight: TF_RIGHT, ArrowUp: TF_UP, ArrowDown: TF_DOWN, e: TF_CW, E: TF_CW, q: TF_CCW, Q: TF_CCW };

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: TightFitPuzzleData | null = puzzle.type === "tightfit" ? puzzle : null;
  const level: TightFitLevel = data?.level ?? "normal";
  const walls = data?.walls;
  const rev = data?.tightFitRev ?? 1;
  const game = useMemo(() => ({ ...tightFitGameFor(level, walls ?? [], rev), draw: (ctx: CanvasRenderingContext2D, s: TightFitState, size: CanvasSize) => drawingLive(() => drawStage(ctx, s, size)) }), [level, walls, rev]);
  useEffect(() => TIGHT_FIT_SHEETS.forEach((name) => gameSheet(name)), []);
  /** The finger down: where its next swipe is measured from, where it was last, the ticks it has rested, and what it has done. */
  const touch = useRef<Finger | null>(null);
  /** The charge outlived its touch (the phone took it away): eased on the next tick. */
  const drop = useRef(false);
  // Holding the pad and holding Space are independent. A release must survive both a full input queue
  // and losing pointer capture. Leave scripted runs alone until the player actually uses this control.
  const pad = useRef<HTMLButtonElement>(null);
  const charge = useRef({ pointer: null as number | null, key: false, touched: false });
  function updatePad() {
    const c = charge.current;
    c.touched = true;
    const held = c.key || c.pointer !== null;
    pad.current?.setAttribute("aria-pressed", String(held));
    if (pad.current) pad.current.dataset["jzState"] = held ? "pressed" : "";
  }
  function lift(e: PointerEvent<HTMLButtonElement>) {
    if (charge.current.pointer !== e.pointerId) return;
    charge.current.pointer = null;
    updatePad();
  }
  useEffect(() => {
    function release() {
      if (!charge.current.key && charge.current.pointer === null) return;
      charge.current.key = false;
      charge.current.pointer = null;
      updatePad();
    }
    if (locked) release();
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, [locked]);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      diagKey="tightfit"
      label={`${gameDisplayName("tightfit")} tunnel`}
      background={BG}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={TF_W}
      worldH={TF_H}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={(ctx, view) => tightFitScene(ctx, view, level)}
      game={game}
      checkpoint={tightFitCheckpoint}
      interval={TF_CHECKPOINT_INTERVAL}
      encodeRun={encodeTightFitRun}
      liveScore={tightFitScore}
      inputKind={TF_INPUT}
      sounds={tightFitSounds}
      endHoldMs={(s) => {
        if (pad.current) pad.current.style.display = "none";
        return reducedMotion() ? 900 : TIGHT_FIT_FINISH_MS[tightFitOutcome(s).result];
      }}
      overlay={rev >= 2 && (
        <div
          key={data.seed}
          className="pointer-events-none absolute inset-x-0 flex justify-center"
          style={{ bottom: "clamp(8px, calc(env(safe-area-inset-bottom, 0px) - 4px), 30px)" }}
        >
          <Button
            ref={pad}
            variant="gold"
            size={48}
            small
            className="pointer-events-auto touch-none select-none"
            aria-label="Hold to charge"
            aria-keyshortcuts="Space"
            aria-pressed={false}
            disabled={locked}
            onPointerDown={(e) => {
              if (locked || e.button !== 0 || charge.current.pointer !== null) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              charge.current.pointer = e.pointerId;
              updatePad();
            }}
            onPointerUp={lift}
            onPointerCancel={lift}
            onLostPointerCapture={lift}
          >
            Hold to charge
          </Button>
        </div>
      )}
      discrete
      discreteTick={(s) => {
        const c = charge.current;
        const held = c.key || c.pointer !== null;
        if (rev >= 2 && c.touched && held !== Boolean(s.charge)) return act(held ? TF_CHARGE : TF_EASE);
        if (drop.current) {
          drop.current = false;
          return act(TF_EASE);
        }
        const t = touch.current;
        if (!t) return null;
        t.rest++;
        if (!t.ready && t.rest >= REST_TICKS) Object.assign(t, { ready: true, x: t.lx, y: t.ly });
        if (rev >= 2 || t.charging || t.rest < HOLD_TICKS) return null;
        t.charging = true;
        return act(TF_CHARGE);
      }}
      pointer={(kind, x, y) => {
        if (kind === "down") {
          touch.current = { x, y, lx: x, ly: y, rest: 0, ready: true, swiped: false, charging: false };
          return null;
        }
        const t = touch.current;
        if (!t) return null;
        // A short flick may deliver its only displacement on pointer-up.
        if (kind === "move" || (rev >= 2 && !t.swiped && Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) >= SWIPE_PX)) {
          if (kind === "up") touch.current = null;
          if (Math.hypot(x - t.lx, y - t.ly) > 2) Object.assign(t, { lx: x, ly: y, rest: 0 });
          const dx = x - t.x;
          const dy = y - t.y;
          // One turn a stroke, however long: the finger rests a moment before the next.
          if (!t.ready || Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return null;
          Object.assign(t, { ready: false, swiped: true });
          return act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? TF_LEFT : TF_RIGHT) : dy < 0 ? TF_UP : TF_DOWN);
        }
        touch.current = null;
        if (t.charging) return act(TF_EASE);
        // A tap: the half of the screen it was on is the way it spins.
        if (t.swiped || (rev >= 2 && t.rest >= HOLD_TICKS)) return null;
        return act((rev >= 2 ? t.x : x) < TF_W / 2 ? TF_CCW : TF_CW);
      }}
      cancelPointer={() => {
        drop.current = touch.current?.charging ?? false;
        touch.current = null;
      }}
      keys={(kind, key, send, _state, event) => {
        if (key === " ") {
          if (rev >= 2) {
            charge.current.key = kind === "down";
            updatePad();
          } else if (kind !== "down" || !event.repeat) send(act(kind === "down" ? TF_CHARGE : TF_EASE));
          return true;
        }
        const turn = KEYS[key];
        if (turn === undefined) return false;
        if (kind === "down" && !event.repeat) send(act(turn));
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ---------------------------------- Reveal --------------------------------- */

interface RevealRow {
  wall: TightFitWall;
  met: { ok: boolean; turns: number; mid: boolean } | null;
  /** Through with no turn wasted (both walls of a pair, or neither). */
  neat: boolean;
}

/** Each wall after the round: what happened there, and the crystal the way round that fits. */
export function tightFitRows(puzzle: TightFitPuzzleData, answer: string): RevealRow[] {
  const run = replayTightFitRun(puzzle, answer);
  return puzzle.walls.map((wall, i) => ({ wall, met: run.met[i] ?? null, neat: tfNeat(puzzle.walls, run.met, i) }));
}

/** A crystal's walls by their place in the run: one, or a pair. */
const crystals = (rows: readonly RevealRow[]): number[][] => rows.flatMap(({ wall }, i) => (wall.pair === 2 ? [] : [wall.pair === 1 ? [i, i + 1] : [i]]));

const TURN_WORDS = ["left", "right", "up", "down", "spin right", "spin left"] as const;

function WallPicture({ wall }: { wall: TightFitWall }) {
  const squares = tfHoleSquares(wall.hole);
  const w = Math.max(...squares.map((q) => q.x)) + 1;
  const h = Math.max(...squares.map((q) => q.y)) + 1;
  return (
    <svg viewBox="0 0 34 34" width="100%" aria-hidden="true">
      <rect x={0.5} y={0.5} width={33} height={33} rx={3} fill="#3b4a74" />
      {squares.map((q) => (
        <rect key={`${q.x}${q.y}`} x={17 + (q.x - w / 2) * 9} y={17 + (q.y - h / 2) * 9} width={9.2} height={9.2} fill="#f2f6ff" />
      ))}
    </svg>
  );
}

function CrystalPicture({ wall }: { wall: TightFitWall }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const ratio = arcadeCanvasRatio();
    const w = el.clientWidth || 110;
    const h = el.clientHeight || 110;
    el.width = Math.round(w * ratio);
    el.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawTightFitReveal(ctx, wall, 0, w / 2, h * 0.52, w * 0.2);
  }, [wall]);
  return <canvas ref={canvas} className="block w-full" style={{ aspectRatio: "1 / 1" }} aria-hidden="true" />;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = puzzle.type === "tightfit" ? puzzle : null;
  const rows = useMemo(() => {
    if (!data) return null;
    try {
      return tightFitRows(data, myAnswer ?? "");
    } catch {
      return null;
    }
  }, [data, myAnswer]);
  if (!rows) return null;
  // The crystal to learn from: the last that crashed, else the one that took most turns over the fewest.
  const met = rows.filter((r) => r.met);
  const played = crystals(rows).filter((at) => at.every((i) => rows[i]!.met) || at.some((i) => rows[i]!.met && !rows[i]!.met!.ok));
  const over = (at: readonly number[]) => (rows[at.at(-1)!]!.met?.turns ?? 0) - rows[at[0]!]!.wall.par;
  const missed = played.filter((at) => at.some((i) => rows[i]!.met && !rows[i]!.met!.ok)).at(-1);
  const waste = [...played].sort((a, b) => over(b) - over(a))[0];
  const lesson = missed ?? (waste && over(waste) > 0 ? waste : null);
  const plan = lesson ? tfPlan(lesson.map((i) => rows[i]!.wall)) : null;
  const words = (turns: readonly number[]) => turns.map((k) => TURN_WORDS[k]).join(", ");
  const late = missed?.find((i) => rows[i]!.met?.mid);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-3" data-tightfit-reveal="">
      <div className="grid w-full gap-1.5" style={{ maxWidth: 360, gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {rows.map(({ wall, met: m, neat }, i) => (
          <div
            key={i}
            className="rounded-md p-0.5"
            style={{ outline: `2px solid ${m ? (m.ok ? (neat ? "var(--jz-gold)" : "var(--jz-cyan, #22e4ff)") : "#ff5a72") : "transparent"}`, opacity: m ? 1 : 0.4 }}
            role="img"
            aria-label={`Wall ${i + 1}: ${m ? (m.ok ? (neat ? "through in the fewest turns" : "through") : m.mid ? "crashed, still turning" : "crashed") : "not reached"}`}
          >
            <WallPicture wall={wall} />
          </div>
        ))}
      </div>
      {lesson && plan ? (
        <div className="flex w-full items-center justify-center gap-3" style={{ maxWidth: 340 }}>
          <div style={{ width: 110 }}>
            <CrystalPicture wall={rows[lesson[0]!]!.wall} />
          </div>
          <p className="min-w-0 flex-1 whitespace-normal break-words text-left text-sm font-semibold text-foreground">
            {late !== undefined && <span className="mb-1 block">Still turning at wall {late + 1}. Start sooner.</span>}
            {lesson.map((i, j) => (
              <span key={i} className="block">
                Wall {i + 1} · {words(plan[j]!) || "hold steady"}
              </span>
            ))}
          </p>
        </div>
      ) : (
        <p className="w-full whitespace-normal break-words text-center text-sm font-semibold text-foreground">{met.length === rows.length ? "Every wall in the fewest turns" : met.length ? "All fits so far used the fewest turns" : "No walls reached"}</p>
      )}
    </div>
  );
}

/* ------------------------------- Definition -------------------------------- */

let practiceDeal: TightFitPuzzleData | null = null;
/** A practice round when no room deals one: the fixed seed 1 Normal walls (the same proof as a room's deal). */
function practiceRound(): TightFitPuzzleData {
  practiceDeal ??= { type: "tightfit", tightFitRev: TIGHT_FIT_REV, seed: 1, walls: dealTightFit(1, "normal") };
  return practiceDeal;
}

function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "tightfit") return null;
  const result = replayTightFitRun(puzzle, answer);
  return count(result.passed, result.wallCount, "walls", { one: "wall" });
}

export const tightFitPuzzle: PuzzleDefinition = {
  key: "tightfit",
  name: gameDisplayName("tightfit"),
  category: "pattern",
  timeLimitMs: TIGHTFIT_TIME_MS,
  revealMs: 6_000,
  arcadeRun: true,
  generate: practiceRound,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: arcadeRoundEnd<TightFitState>({ outcome: tightFitOutcome, finishMs: TIGHT_FIT_FINISH_MS, Box: TightFitBoxView, line: tightFitLine }),
};
