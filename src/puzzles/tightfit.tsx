/**
 * Tight Fit (Pattern, tightFitRev 1 and 2, Dec 2026): walls come down a tunnel, each with a shape cut out of it. Turn the glass
 * crystal until its outline is the hole: swipe to roll it, tap a side to spin it, hold to charge the wall. The sim is
 * lib/arcade/tightfit.ts; the server replays the log against the stored walls and keeps its own score.
 */
import { useEffect, useMemo, useRef } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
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
  TIGHT_FIT_REV_FIRST,
  TIGHT_FIT_REV_GRACE,
  tightFitRevOf,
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

const BG = "#020e0c";
/** A swipe is this far (world px); a finger still this many ticks is a charge. */
const SWIPE_PX = 26;
const HOLD_TICKS = 14;
/** Rev 2: a flick that lifts this far from where it began (world px) is a swipe that way, not a tap: a short stroke never spins. */
const FLICK_PX = 18;
const swipeOf = (dx: number, dy: number): number => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? TF_LEFT : TF_RIGHT) : dy < 0 ? TF_UP : TF_DOWN);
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

/** A fixed still: the wall with its hole, and the crystal that fits it. */
function IntroExample() {
  const cell = (x: number, y: number, size: number, fill: string, stroke: string) => <rect key={`${x}${y}`} x={x} y={y} width={size} height={size} fill={fill} stroke={stroke} strokeWidth={1.6} />;
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg viewBox="0 0 180 120" width={180} height={120} aria-hidden="true" style={{ background: "#04211d", borderRadius: 10 }}>
        <rect x={46} y={8} width={88} height={62} rx={3} fill="#1f7a66" stroke="#0a3a36" strokeWidth={1.6} />
        <path d="M78 22H102V46H114V58H78Z" fill="#d6fff0" stroke="#ffffff" strokeWidth={2.4} strokeLinejoin="round" />
        {cell(70, 76, 18, "#ffb02e", "#fff3c4")}
        {cell(70, 94, 18, "#ffa01e", "#fff3c4")}
        {cell(88, 94, 18, "#ffa01e", "#fff3c4")}
        <path d="M122 86A16 16 0 0 1 122 108M122 108L130 106M122 108L120 100" fill="none" stroke="#7dffe0" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p className="text-center text-xs text-muted-foreground">Turn the crystal until its outline is the hole.</p>
    </div>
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
  const rev = data ? tightFitRevOf(data) : TIGHT_FIT_REV_FIRST;
  const game = useMemo(() => ({ ...tightFitGameFor(level, walls ?? [], rev), draw: (ctx: CanvasRenderingContext2D, s: TightFitState, size: CanvasSize) => drawingLive(() => drawStage(ctx, s, size)) }), [level, walls, rev]);
  useEffect(() => TIGHT_FIT_SHEETS.forEach((name) => gameSheet(name)), []);
  /** The finger down: where its next swipe is measured from, where it was last, the ticks it has rested, and what it has done. */
  const touch = useRef<Finger | null>(null);
  /** The other thumb, while the first is down: it taps and swipes, and never charges. */
  const other = useRef(new Map<number, { x: number; y: number; swiped: boolean }>());
  /** The finger `touch` is. */
  const owner = useRef(-1);
  /** The charge outlived its touch (the phone took it away): eased on the next tick. */
  const drop = useRef(false);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      fingers="each"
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
      endHoldMs={(s) => (reducedMotion() ? 900 : TIGHT_FIT_FINISH_MS[tightFitOutcome(s).result])}
      discrete
      // A finger left still is a charge, and it goes on through the turns made with the same finger.
      discreteTick={() => {
        if (drop.current) {
          drop.current = false;
          return act(TF_EASE);
        }
        const t = touch.current;
        if (!t) return null;
        t.rest++;
        if (!t.ready && t.rest >= REST_TICKS) Object.assign(t, { ready: true, x: t.lx, y: t.ly });
        if (t.charging || t.rest < HOLD_TICKS) return null;
        t.charging = true;
        return act(TF_CHARGE);
      }}
      pointer={(kind, x, y, _at, finger) => {
        if (kind === "down") {
          if (touch.current) {
            other.current.set(finger, { x, y, swiped: false });
            return null;
          }
          owner.current = finger;
          touch.current = { x, y, lx: x, ly: y, rest: 0, ready: true, swiped: false, charging: false };
          return null;
        }
        const o = other.current.get(finger);
        if (o) {
          const dx = x - o.x;
          const dy = y - o.y;
          if (kind === "up") other.current.delete(finger);
          if (o.swiped) return null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) >= SWIPE_PX || (kind === "up" && rev >= TIGHT_FIT_REV_GRACE && Math.hypot(dx, dy) >= FLICK_PX)) {
            o.swiped = true;
            return act(swipeOf(dx, dy));
          }
          return kind === "up" ? act(o.x < TF_W / 2 ? TF_CCW : TF_CW) : null;
        }
        const t = touch.current;
        if (!t || finger !== owner.current) return null;
        if (kind === "move") {
          if (Math.hypot(x - t.lx, y - t.ly) > 2) Object.assign(t, { lx: x, ly: y, rest: 0 });
          const dx = x - t.x;
          const dy = y - t.y;
          // One turn a stroke, however long: the finger rests a moment before the next.
          if (!t.ready || Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return null;
          Object.assign(t, { ready: false, swiped: true });
          return act(swipeOf(dx, dy));
        }
        touch.current = null;
        if (t.charging) return act(TF_EASE);
        if (rev >= TIGHT_FIT_REV_GRACE && !t.swiped && Math.hypot(x - t.x, y - t.y) >= FLICK_PX) return act(swipeOf(x - t.x, y - t.y));
        // A tap: the half of the screen it was on is the way it spins.
        return t.swiped ? null : act(x < TF_W / 2 ? TF_CCW : TF_CW);
      }}
      cancelPointer={() => {
        drop.current = touch.current?.charging ?? false;
        touch.current = null;
        other.current.clear();
      }}
      keys={(kind, key, send, _state, event) => {
        if (key === " ") {
          if (kind === "down" ? !event.repeat : true) send(act(kind === "down" ? TF_CHARGE : TF_EASE));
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
      <rect x={0.5} y={0.5} width={33} height={33} rx={3} fill="#14594d" />
      {squares.map((q) => (
        <rect key={`${q.x}${q.y}`} x={17 + (q.x - w / 2) * 9} y={17 + (q.y - h / 2) * 9} width={9.2} height={9.2} fill="#eafff8" />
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
  const words = (turns: readonly number[]) => turns.map((k) => TURN_WORDS[k]).join(", then ");
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-3" data-tightfit-reveal="">
      <p className="text-center text-sm font-bold text-foreground">Through {met.filter((r) => r.met?.ok).length}/{rows.length} · Gold for fewest turns</p>
      <div className="grid w-full gap-1.5" style={{ maxWidth: 360, gridTemplateColumns: `repeat(${rows.length > 20 ? 6 : lesson && plan ? 5 : 4}, minmax(0, 1fr))` }}>
        {rows.map(({ wall, met: m, neat }, i) => (
          <div
            key={i}
            className="rounded-md p-0.5"
            style={{ outline: `2px solid ${m ? (m.ok ? (neat ? "var(--jz-gold)" : "#7dffe0") : "#ff5a72") : "transparent"}`, opacity: m ? 1 : 0.4 }}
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
            {plan.length === 2
              ? `Walls ${lesson[0]! + 1} and ${lesson[1]! + 1} fit in ${plan[0]!.length + plan[1]!.length} turns: ${words(plan[0]!)}, through, then ${words(plan[1]!)}.`
              : `Wall ${lesson[0]! + 1} fits in ${plan[0]!.length} ${plan[0]!.length === 1 ? "turn" : "turns"}: ${words(plan[0]!)}.`}
          </p>
        </div>
      ) : (
        <p className="w-full whitespace-normal break-words text-center text-sm font-semibold text-foreground">{met.length ? "Every wall in the fewest turns" : "No run"}</p>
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
