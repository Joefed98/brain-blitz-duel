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

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import {
  landingCheckpoint,
  landingGameFor,
  landingIsOver,
  landingScoreParts,
  LANDING_REV,
  LL_CHECKPOINT_INTERVAL,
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
import { drawLanding, drawLandingTraffic, LANDING_FINISH_MS, landingFit, landingOutcome, landingScene, LL_COLOURS, type LandingTrack } from "@/lib/arcade/landing.renderer";
import { encodeLandingRun, LANDING_TIME_MS, replayLandingRun, type LandingPuzzleData } from "@/lib/duel/landing";
import { playSlotOr } from "@/lib/sound";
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

const INTRO_HEX = LL_COLOURS[0]!.hex;
/** A fixed still: a plane and its dashed path to the runway of its colour. */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg viewBox="0 0 180 120" width={180} height={120} aria-hidden="true" style={{ background: BG, borderRadius: 10 }}>
        <rect x={82} y={24} width={82} height={34} rx={3} fill="#090e16" />
        <rect x={85} y={29} width={76} height={24} fill="#2a3447" />
        <path d="M86 27.5H157M86 54.5H157" stroke={INTRO_HEX} strokeWidth={4} />
        <path d="M89 34H97M89 37.5H97M89 44.5H97M89 48H97" stroke="#ced6e4" strokeWidth={1.6} />
        <path d="M100.5 30V52" stroke={INTRO_HEX} strokeWidth={2.4} />
        <path d="M110 41H156" stroke="#bec7d6" strokeWidth={1.6} strokeDasharray="7 7" />
        {([["#07101a", 7.5], [INTRO_HEX, 4.4]] as const).map(([stroke, width]) => (
          <path key={stroke} d="M50 41H74M64 31L74.5 41L64 51" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        <path d="M28 88C34 62 36 46 50 41" fill="none" stroke={INTRO_HEX} strokeWidth={3} strokeLinecap="round" strokeDasharray="7 6" />
        <g transform="translate(24 96) rotate(-60) scale(0.9)">
          <path
            d="M15 0C15 -1.5 13.6 -2.3 11 -2.3L4 -2.3L-3 -12.5L-6.8 -12.5L-3.4 -2.3L-10 -2.3L-13 -6.6L-15.6 -6.6L-14 0L-15.6 6.6L-13 6.6L-10 2.3L-3.4 2.3L-6.8 12.5L-3 12.5L4 2.3L11 2.3C13.6 2.3 15 1.5 15 0Z"
            fill={INTRO_HEX}
            stroke="#05080f"
          />
        </g>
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
  /** The play area as last drawn (CSS px): the finger's place on the field is worked out through the same fit. */
  const area = useRef<CanvasSize>({ width: LL_W, height: LL_H });
  const game = useMemo(() => {
    const g = landingGameFor(level, arrivals ?? [], rev);
    return {
      ...g,
      draw: (ctx: CanvasRenderingContext2D, s: LandingState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        drawingLive(() => drawStage(ctx, s, size));
      },
    };
  }, [level, arrivals, rev]);
  // The finger: down on the field starts a drag (the sim grabs the plane nearest, if any); every move after is sent.
  const down = useRef(false);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      fingers="next"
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
    <div className="flex min-h-0 w-full flex-1 flex-col items-center" data-landing-reveal="">
      <div className="flex min-h-0 w-full flex-1 items-start justify-center" style={{ maxWidth: 360 }}>
        {run ? <TrafficBoard puzzle={data} traffic={run.traffic} /> : null}
      </div>
      {/* Two short lines close under the map, so the second one (24 Dec 2026) takes nothing from the map's height. */}
      <p className="landing-reveal-line w-full whitespace-normal break-words text-center font-semibold text-foreground">
        {left}
        {right ? <span className="text-muted-foreground">{` · ${right}`}</span> : null}
      </p>
      {busy ? <p className="landing-reveal-line w-full whitespace-normal break-words text-center text-muted-foreground">{busy}</p> : null}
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
  roundEnd: arcadeRoundEnd<LandingState>({ outcome: landingOutcome, finishMs: LANDING_FINISH_MS, Box: LandingBoxView, line: landingLine }),
};

