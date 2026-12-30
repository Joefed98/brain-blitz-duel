/**
 * Landing Lights (Attention, landingRev 1, Dec 2026): a real-time traffic round on the night airfield. Planes arrive at
 * the edges; drag from a plane to draw its path (the line's end is drawn 42 px above the thumb) and end it on the runway
 * of its colour to land it. Two planes inside the warning distance ring red (over 1 s is a close call); two
 * planes touching end the run. The low-fuel plane counts 2. The sim is lib/arcade/landing.ts (fixed 60-tick steps,
 * integer px); the server replays the drag log against the stored arrival schedule and keeps its own score. landingRev 2
 * (22 Dec 2026, docs/gameplay/games/landing.md): approach arrows, Expert's two rushes, and the reveal's busiest moment.
 */
import { landingLine } from "@/components/puzzles/attention/signedLines";
import { useEffect, useMemo, useRef } from "react";

import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import {
  landingAdvance,
  landingCheckpoint,
  landingGameFor,
  landingIsOver,
  landingInit,
  landingScoreParts,
  LANDING_REV,
  LL_FUEL_UNITS,
  LL_CHECKPOINT_INTERVAL,
  LL_CLOSE_TICKS,
  LL_FP,
  LL_H,
  LL_INPUT,
  LL_PEAK_PLANES,
  LL_RUN_TICKS,
  LL_W,
  type LandingLevel,
  type LandingState,
} from "@/lib/arcade/landing";
import { dealLanding } from "@/lib/arcade/landingDeal";
import { drawLanding, drawLandingTraffic, LANDING_FINISH_MS, landingFit, landingOutcome, landingScene, type LandingTrack } from "@/lib/arcade/landing.renderer";
import { encodeLandingRun, LANDING_TIME_MS, replayLandingRun, type LandingPuzzleData } from "@/lib/duel/landing";
import { playSlotOr, playSound } from "@/lib/sound";
import type { CanvasSize } from "@/lib/arcade/engine";

import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { LandingBoxView } from "./landingBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

const BG = "#0e222a";

/* ---------------------------------- Intro ---------------------------------- */

/** Two approaches to the same strip. Use the live aircraft, approach marks and timing forecast. */
function IntroExample() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    function approaches() {
      const s = landingInit("normal", [], LANDING_REV);
      s.tick = 180;
      const approach = [29, 218, 79, 218].map((v) => v * LL_FP);
      s.planes = [
        { id: 0, c: 0, kind: 0, x: 170 * LL_FP, y: 125 * LL_FP, vx: -114, vy: 75, path: [...approach], ok: 1, fuel: -1, inside: 1 },
        { id: 1, c: 0, kind: 0, x: 144 * LL_FP, y: 341 * LL_FP, vx: -94, vy: -100, path: [...approach], ok: 1, fuel: 655, inside: 1 },
      ];
      s.armed = 0;
      return s;
    }
    // Replay a short detour with the real drag rules. The direct paths meet at tick 445.
    // Redraw the upper plane's path and the low-fuel plane can land first.
    const drag = [[150, 138], [177, 153], [210, 167], [237, 185], [207, 202], [151, 208], [102, 213], [66, 224]] as const;
    let s = approaches();
    const scale = Math.min(2, arcadeCanvasRatio());
    ctx.canvas.width = Math.round(360 * scale);
    ctx.canvas.height = Math.round(320 * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, -72 * scale);
    drawLanding(ctx, s);
    if (reducedMotion()) return;
    let frame = 0;
    let previous = performance.now();
    let elapsed = 0;
    const animate = (now: number) => {
      // At most 30 paints/s. Do not catch up a tab's whole absence.
      elapsed += Math.min(80, now - previous);
      previous = now;
      const end = 180 + Math.floor((elapsed * 30) / 1_000) * 3;
      if (end > s.tick) {
        if (end >= 1020) {
          s = approaches();
          elapsed = 0;
        } else while (s.tick < end && !landingIsOver(s)) {
          const tick = s.tick + 1;
          const point = drag[(tick - 220) / 6];
          landingAdvance(s, point ? { t: tick, k: LL_INPUT, a: point[0], b: point[1], c: point === drag.at(-1) ? 0 : 1, d: 0 } : null);
        }
        drawLanding(ctx, s);
      }
      frame = arenaFrame(animate, 10_000);
    };
    frame = arenaFrame(animate, 10_000);
    return () => cancelArenaFrame(animate, frame);
  }, []);
  return (
    <canvas
      ref={canvas}
      width={720}
      height={640}
      className="block w-full"
      role="img"
      aria-label="Two orange planes will meet at the red cross. A detour lets the low-fuel plane land first."
    />
  );
}

/* ---------------------------------- Stage ---------------------------------- */

/** The sound observer: a landing, a low-fuel landing, a new red ring, a diversion, the touch. Display only. */
function landingSounds() {
  let seen: { landed: number; warns: number; diverts: number; crash: boolean; cleared: number } | null = null;
  return {
    frame(s: LandingState, _running: boolean) {
      const now = { landed: s.landings.length, warns: s.warns.length, diverts: s.diverts.length, crash: s.crash !== null, cleared: s.armed === undefined ? 0 : s.planes.reduce((n, p) => n + p.ok, 0) };
      if (seen) {
        if (now.cleared > seen.cleared && !now.crash) playSound("tick", 0.35, 1.25);
        if (now.landed > seen.landed) {
          const last = s.landings[s.landings.length - 1];
          if (last?.fuel) playSlotOr("landing.priority", "shared.celebrate.chime", 0.7);
          else playSlotOr("landing.land", "shared.celebrate.countTick", 0.6);
        }
        if (now.warns > seen.warns) playSlotOr("landing.warn", "shared.celebrate.zap", 0.35);
        if (now.diverts > seen.diverts) playSlotOr("landing.divert", "shared.celebrate.zap", 0.4);
        if (now.crash && !seen.crash) playSlotOr("landing.contact", "shared.celebrate.crackle1", 0.8);
      }
      seen = now;
    },
    stop() {},
  };
}

/**
 * One live frame: the field at its largest even scale in the play area, the ground out to the area's edges. Once the run is
 * over its finish plays, on the shared round end's clock or, where no sequence plays one, from the first frame after the end.
 */
function drawStage(ctx: CanvasRenderingContext2D, s: LandingState, size: CanvasSize): void {
  const { k, ox, oy, view } = landingFit(size.width, size.height);
  const outcome = landingOutcome(s);
  const shared = roundEndNow("landing");
  const over = s.crash !== null || s.tick >= LL_RUN_TICKS;
  const seconds = !over
    ? 0
    : shared
      ? looksEndSeconds(shared, LANDING_FINISH_MS, performance.now())
      : reducedMotion()
        ? LANDING_FINISH_MS[outcome.result] / 1000
        : finishPlaqueAge(ctx, s.tick, "landing") / 1000;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(k, k);
  drawLanding(ctx, s, { view, end: { outcome: (shared?.outcome ?? outcome).result, s: Math.min(LANDING_FINISH_MS[outcome.result] / 1000, seconds) } });
  ctx.restore();
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: LandingPuzzleData | null = puzzle.type === "landing" ? puzzle : null;
  const level: LandingLevel = data?.level ?? "normal";
  const arrivals = data?.arrivals;
  const rev = data?.landingRev;
  const fuelUnits = data?.fuelUnits;
  /** The play area as last drawn (CSS px): the finger's place on the field is worked out through the same fit. */
  const area = useRef<CanvasSize>({ width: LL_W, height: LL_H });
  const game = useMemo(() => {
    const g = landingGameFor(level, arrivals ?? [], rev, fuelUnits);
    return {
      ...g,
      draw: (ctx: CanvasRenderingContext2D, s: LandingState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        drawingLive(() => drawStage(ctx, s, size));
      },
    };
  }, [level, arrivals, rev, fuelUnits]);
  // One pointer at a time. The sim picks the nearest aircraft, if any.
  const down = useRef(false);
  const direct = (rev ?? 1) >= 3;
  // A quick press and release can both arrive before one animation frame. Keep the endpoints
  // and coalesce only intermediate moves, so a 120 Hz pointer doesn't build up a queue.
  const pending = useRef<{ kind: "down" | "move" | "up"; payload: PointerPayload }[]>([]);
  const enqueue = (kind: "down" | "move" | "up", a: number, b: number) => {
    const q = pending.current;
    if (q.at(-1)?.kind === "move" && kind !== "down") q.pop();
    q.push({ kind, payload: { k: LL_INPUT, a, b, c: kind === "up" ? 0 : 1 } });
  };
  const cancel = () => {
    down.current = false;
    enqueue("up", -1, -1);
  };
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      diagKey="landing"
      label={`${gameDisplayName("landing")} airfield`}
      background={BG}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={LL_W}
      worldH={LL_H}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={landingScene}
      sceneKey={(s) => (s.crash ? 1 : 0)}
      game={game}
      checkpoint={landingCheckpoint}
      interval={LL_CHECKPOINT_INTERVAL}
      encodeRun={encodeLandingRun}
      // The landings while the run is on; the whole score once it is over, so the header agrees with the box over it.
      liveScore={(s) => (landingIsOver(s) ? landingScoreParts(s).score : landingScoreParts(s).core)}
      inputKind={LL_INPUT}
      sounds={landingSounds}
      endHoldMs={(s) => (reducedMotion() ? 900 : LANDING_FINISH_MS[landingOutcome(s).result])}
      discrete={direct}
      discreteTick={() => pending.current.shift()?.payload ?? null}
      {...(direct ? { cancelPointer: cancel } : {})}
      keys={(kind, key, _send, s, event) => {
        if (!direct) return false;
        const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : 0;
        if (!step && key !== "Enter" && key !== " " && key !== "Escape") return false;
        if (kind !== "down" || event.repeat || down.current || pending.current.length || s.held) return true;
        if (key === "Escape") {
          cancel();
          return true;
        }
        const n = s.planes.length;
        if (!n) return true;
        const at = s.planes.findIndex((p) => p.id === s.armed);
        if (step && at >= 0 && n === 1) return true;
        const plane = s.planes[at < 0 ? (step < 0 ? n - 1 : 0) : (at + step + n) % n]!;
        const x = Math.max(0, Math.min(LL_W, Math.round(plane.x / LL_FP)));
        const y = Math.max(0, Math.min(LL_H, Math.round(plane.y / LL_FP)));
        enqueue("down", x, y);
        enqueue("up", x, y);
        return true;
      }}
      pointer={(kind, x, y) => {
        // The stage hands over the touch as a share of the whole play area; the field sits in it at one even scale. A touch
        // in the ground beyond the field counts at the field's nearest edge, as a drag past the edge always has.
        const { width, height } = area.current;
        const fit = landingFit(width, height);
        const fx = ((x / LL_W) * width - fit.ox) / fit.k;
        const fy = ((y / LL_H) * height - fit.oy) / fit.k;
        const a = Math.round(Math.max(0, Math.min(LL_W, fx)));
        const b = Math.round(Math.max(0, Math.min(LL_H, fy)));
        if (kind === "down") {
          if (x < 0 || y < 0 || x > LL_W || y > LL_H) return null;
          down.current = true;
        } else if (!down.current) return null;
        if (kind === "up") down.current = false;
        if (!direct) return { k: LL_INPUT, a, b, c: kind === "up" ? 0 : 1 };
        enqueue(kind, a, b);
        return null;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ---------------------------------- Reveal --------------------------------- */

interface Traffic {
  tracks: LandingTrack[];
  closes: { x: number; y: number }[];
  crash: { x: number; y: number } | null;
}

/** The run's traffic map from the replay: each plane's flown track (every 6 ticks), where each close call began. */
export function landingTraffic(puzzle: LandingPuzzleData, answer: string): { traffic: Traffic; result: ReturnType<typeof replayLandingRun> } {
  const tracks = new Map<number, LandingTrack>();
  const closes: { x: number; y: number }[] = [];
  let closeSeen = 0;
  let landedSeen = 0;
  const result = replayLandingRun(puzzle, answer, (s) => {
    for (const p of s.planes) {
      let t = tracks.get(p.id);
      if (!t) tracks.set(p.id, (t = { c: p.c, pts: [], fuel: p.fuel >= 0, landed: false }));
      if (s.tick % 6 === 0 || t.pts.length === 0) t.pts.push(p.x / LL_FP, p.y / LL_FP);
    }
    if (s.landings.length > landedSeen) {
      for (const l of s.landings.slice(landedSeen)) {
        const t = tracks.get(l.id);
        if (t) t.landed = true;
      }
      landedSeen = s.landings.length;
    }
    if (s.close > closeSeen) {
      if (s.armed !== undefined) {
        for (const w of s.rec!.near) {
          if (w.at && w.from + LL_CLOSE_TICKS === s.tick) closes.push({ x: w.at.x / LL_FP, y: w.at.y / LL_FP });
        }
      } else for (const w of s.warns) {
        if (!w.counted || w.since + LL_CLOSE_TICKS !== s.tick) continue;
        const a = s.planes.find((p) => p.id === w.a);
        const b = s.planes.find((p) => p.id === w.b);
        if (a && b) closes.push({ x: (a.x + b.x) / 2 / LL_FP, y: (a.y + b.y) / 2 / LL_FP });
      }
      closeSeen = s.close;
    }
  });
  const crash = result.state.crash ? { x: result.state.crash.x / LL_FP, y: result.state.crash.y / LL_FP } : null;
  return { traffic: { tracks: [...tracks.values()], closes, crash }, result };
}

function TrafficBoard({ puzzle, traffic }: { puzzle: LandingPuzzleData; traffic: Traffic }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const ratio = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
    const w = el.clientWidth || LL_W;
    el.width = Math.round(w * ratio);
    el.height = Math.round(((w * LL_H) / LL_W) * ratio);
    const k = (w * ratio) / LL_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawLandingTraffic(ctx, puzzle.level ?? "normal", traffic.tracks, traffic.closes, traffic.crash);
  }, [puzzle, traffic]);
  return (
    <canvas
      ref={canvas}
      data-landing-traffic=""
      aria-label="Your run's traffic map: every flown path, close calls marked, landings counted at each runway"
      className="block min-h-0 rounded-2xl"
      style={{ width: "100%", maxHeight: "100%", aspectRatio: `${LL_W} / ${LL_H}`, objectFit: "contain" }}
    />
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = puzzle.type === "landing" ? puzzle : null;
  const run = useMemo(() => {
    if (!data) return null;
    try {
      return landingTraffic(data, myAnswer ?? "");
    } catch {
      return null;
    }
  }, [data, myAnswer]);
  if (!data) return null;
  const r = run?.result;
  const left = r ? `${r.landed}${data.landingRev >= 3 ? ` of ${data.arrivals.length} aircraft` : ""} landed${r.fuelLanded ? ` · ${r.fuelLanded} on low fuel` : ""}` : "No run";
  const cost = r ? r.close * 5 + r.diverted * 5 : 0;
  const right = r
    ? r.crashed
      ? `Touched at ${Math.floor((r.state.crash?.tick ?? 0) / 60)} s`
      : r.close + r.diverted > 0
        ? `${r.close} close ${r.close === 1 ? "call" : "calls"}${r.diverted ? `, ${r.diverted} diverted` : ""} −${Math.min(30, cost)}`
        : "No close calls"
    : "";
  // landingRev 2: the run's busiest moment, and how often two planes came too close.
  const t = r?.traffic;
  const busy = t
    ? `Peak ${t.peak}${t.busySeconds > 0 ? ` · ${LL_PEAK_PLANES} or more for ${t.busySeconds} s` : ""} · ${t.near.length} near ${t.near.length === 1 ? "miss" : "misses"}`
    : null;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2" data-landing-reveal="">
      <div className="flex min-h-0 w-full flex-1 items-start justify-center" style={{ maxWidth: 360 }}>
        {run ? <TrafficBoard puzzle={data} traffic={run.traffic} /> : null}
      </div>
      <p className="w-full whitespace-normal break-words text-center text-sm font-semibold text-foreground">
        {left}
        {right ? <span className="text-muted-foreground">{` · ${right}`}</span> : null}
      </p>
      {busy ? <p className="w-full whitespace-normal break-words text-center text-sm text-muted-foreground">{busy}</p> : null}
    </div>
  );
}

/* ------------------------------- Definition -------------------------------- */

let practiceDeal: LandingPuzzleData | null = null;
/** A practice round when no room deals one: the fixed seed-1 Normal schedule (the same proof as a room's deal). */
function practiceRound(): LandingPuzzleData {
  practiceDeal ??= { type: "landing", landingRev: LANDING_REV, fuelUnits: LL_FUEL_UNITS, seed: 1, arrivals: dealLanding(1, "normal", LANDING_REV).arrivals };
  return practiceDeal;
}

/** Stage 12's shared finish: the goal against the landings made ("4 of 6 landings"), from the run's own replay. Display only. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "landing") return null;
  const result = replayLandingRun(puzzle, answer);
  if (puzzle.landingRev >= 3) return count(result.landed, puzzle.arrivals.length, "aircraft", { one: "aircraft" });
  return count(result.landed, result.goal, "landings", { one: "landing" });
}

export const landingPuzzle: PuzzleDefinition = {
  key: "landing",
  name: gameDisplayName("landing"),
  category: "attention",
  timeLimitMs: LANDING_TIME_MS,
  revealMs: 6_000,
  arcadeRun: true,
  generate: practiceRound,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: arcadeRoundEnd<LandingState>({ outcome: landingOutcome, finishMs: LANDING_FINISH_MS, Box: LandingBoxView, line: landingLine }),
};

