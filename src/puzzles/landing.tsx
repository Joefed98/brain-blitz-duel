/**
 * Landing Lights (Attention, landingRev 1, Dec 2026): a real-time traffic round on the night airfield. Planes arrive at
 * the edges; drag from a plane to draw its path (the line's end is drawn 42 px above the thumb) and end it on the runway
 * of its colour and shape to land it. Two planes inside the warning distance ring red (over 1 s is a close call); two
 * planes touching end the run. The low-fuel plane counts 2. The sim is lib/arcade/landing.ts (fixed 60-tick steps,
 * integer px); the server replays the drag log against the stored arrival schedule and keeps its own score. landingRev 2
 * (22 Dec 2026, docs/gameplay/games/landing.md): approach arrows, Expert's two rushes, and the reveal's busiest moment.
 */
import { useEffect, useMemo, useRef } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import {
  landingCheckpoint,
  landingGameFor,
  landingScoreParts,
  LANDING_REV,
  LL_CHECKPOINT_INTERVAL,
  LL_FP,
  LL_H,
  LL_INPUT,
  LL_PEAK_PLANES,
  LL_W,
  type LandingLevel,
  type LandingState,
} from "@/lib/arcade/landing";
import { dealLanding } from "@/lib/arcade/landingDeal";
import { drawLanding, drawLandingTraffic, landingScene, type LandingTrack } from "@/lib/arcade/landing.renderer";
import { encodeLandingRun, LANDING_TIME_MS, replayLandingRun, type LandingPuzzleData } from "@/lib/duel/landing";
import { playSlotOr } from "@/lib/sound";
import type { CanvasSize } from "@/lib/arcade/engine";

import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

const BG = "#03060b";

/* ---------------------------------- Intro ---------------------------------- */

/** A fixed still: a plane, its dotted path to the runway of its colour, and the line's end above the thumb. */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg viewBox="0 0 180 120" width={180} height={120} aria-hidden="true" style={{ background: BG, borderRadius: 10 }}>
        <rect x={70} y={30} width={86} height={18} rx={3} fill="#242e3d" stroke="#334055" strokeWidth={0.8} />
        <circle cx={84} cy={39} r={5} fill="#ff8a3d" />
        <path d="M24 96C40 70 48 44 70 39" fill="none" stroke="#ff8a3d" strokeWidth={3.4} strokeLinecap="round" strokeDasharray="0.1 8" />
        <g transform="translate(24 96) rotate(-60) scale(0.9)">
          <path
            d="M15 0C15 -1.5 13.6 -2.3 11 -2.3L4 -2.3L-3 -12.5L-6.8 -12.5L-3.4 -2.3L-10 -2.3L-13 -6.6L-15.6 -6.6L-14 0L-15.6 6.6L-13 6.6L-10 2.3L-3.4 2.3L-6.8 12.5L-3 12.5L4 2.3L11 2.3C13.6 2.3 15 1.5 15 0Z"
            fill="#ff8a3d"
            stroke="#05080f"
          />
        </g>
        <circle cx={128} cy={84} r={9} fill="none" stroke="#ffffff" strokeWidth={1.6} />
        <path d="M128 93V112" stroke="#ffffff" strokeWidth={1} strokeDasharray="2 3" />
      </svg>
      <p className="text-center text-xs text-muted-foreground">Drag a plane to the runway of its colour. Keep planes apart.</p>
    </div>
  );
}

/* ---------------------------------- Stage ---------------------------------- */

/** The sound observer: a landing, a low-fuel landing, a new red ring, a diversion, the touch. Display only. */
function landingSounds() {
  let seen: { landed: number; warns: number; diverts: number; crash: boolean } | null = null;
  return {
    frame(s: LandingState, _running: boolean) {
      const now = { landed: s.landings.length, warns: s.warns.length, diverts: s.diverts.length, crash: s.crash !== null };
      if (seen) {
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

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: LandingPuzzleData | null = puzzle.type === "landing" ? puzzle : null;
  const level: LandingLevel = data?.level ?? "normal";
  const arrivals = data?.arrivals;
  const rev = data?.landingRev;
  const game = useMemo(() => {
    const g = landingGameFor(level, arrivals ?? [], rev);
    return { ...g, draw: (ctx: CanvasRenderingContext2D, s: LandingState, _size: CanvasSize) => drawingLive(() => drawLanding(ctx, s)) };
  }, [level, arrivals, rev]);
  // The finger: down on the field starts a drag (the sim grabs the plane nearest, if any); every move after is sent.
  const down = useRef(false);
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
      scene={landingScene}
      game={game}
      checkpoint={landingCheckpoint}
      interval={LL_CHECKPOINT_INTERVAL}
      encodeRun={encodeLandingRun}
      liveScore={(s) => landingScoreParts(s).core}
      inputKind={LL_INPUT}
      sounds={landingSounds}
      endHoldMs={() => finishPlaqueHoldMs("landing")}
      pointer={(kind, x, y) => {
        const a = Math.round(x);
        const b = Math.round(y);
        if (kind === "down") {
          down.current = true;
          return { k: LL_INPUT, a, b, c: 1 };
        }
        if (!down.current) return null;
        if (kind === "up") {
          down.current = false;
          return { k: LL_INPUT, a, b, c: 0 };
        }
        return { k: LL_INPUT, a, b, c: 1 };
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
      const w = s.warns.find((q) => q.counted);
      const a = w ? s.planes.find((p) => p.id === w.a) : undefined;
      const b = w ? s.planes.find((p) => p.id === w.b) : undefined;
      if (a && b) closes.push({ x: (a.x + b.x) / 2 / LL_FP, y: (a.y + b.y) / 2 / LL_FP });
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
  const left = r ? `${r.landed} landed${r.fuelLanded ? ` · ${r.fuelLanded} on low fuel` : ""}` : "No run";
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
    ? `Most in the air: ${t.peak}${t.busySeconds > 0 ? ` · ${LL_PEAK_PLANES} or more for ${t.busySeconds} s` : ""} · ${t.near.length} near ${t.near.length === 1 ? "miss" : "misses"}`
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
  practiceDeal ??= { type: "landing", landingRev: LANDING_REV, seed: 1, arrivals: dealLanding(1, "normal", LANDING_REV).arrivals };
  return practiceDeal;
}

/** Stage 12's shared finish: the goal against the landings made ("4 of 6 landings"), from the run's own replay. Display only. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "landing") return null;
  const result = replayLandingRun(puzzle, answer);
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
};

