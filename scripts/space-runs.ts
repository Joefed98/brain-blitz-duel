/**
 * Played runs of Flail and Swallow the Sun for the checks and the shots tools (tool code): the deal's own proof where the seed
 * is a dealt one (the witness fixtures), else worked out by the oracle, and runs that end each way a round can be lost.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FLAIL_REV, flailClampTarget } from "../src/lib/arcade/flail";
import { FLAIL_REV_THROW, flailThrowGameFor, type FlailThrowState } from "../src/lib/arcade/flailThrow";
import { CAUSE_FADED, CAUSE_SUN, CAUSE_TORN, DUST, SUN, swallowAt, swallowClampStick, swallowGameFor, SWALLOW_EDGE, type SwallowState } from "../src/lib/arcade/swallow";
import type { Level } from "../src/lib/levels/levels";
import { FLAIL_WITNESS, FLAIL_WITNESS_V2 } from "./flail-deal";
import { solveFlail } from "./flail-oracle";
import { flailThrowProof } from "./flail-throw-deal";
import { readWitness, unpackLog, type Witness } from "./proved-deal-lib";
import { playedOut } from "./shots/round-ends/play";
import { SWALLOW_WITNESS } from "./swallow-deal";
import { solveSwallow } from "./swallow-oracle";

type Log = ArcadeInputEvent[];
const kept = new Map<string, Log>();
const witness: { flail?: Witness; swallow?: Witness } = {};
function proof(game: "flail" | "swallow", seed: number, level: Level): Log {
  const key = `${game}:${level}:${seed}`;
  let log = kept.get(key);
  if (!log) {
    const w = (witness[game] ??= readWitness(game === "flail" ? FLAIL_WITNESS : SWALLOW_WITNESS));
    const own = w[level].find((r) => r.seed === seed);
    log = own ? unpackLog(own.log, ARCADE_INPUT_DRAG) : (game === "flail" ? solveFlail : solveSwallow)(seed, level).log;
    kept.set(key, log);
  }
  return log;
}
/** A run at 200 on this seed (every dealt seed has one). */
export const flailProof = (seed: number, level: Level = "normal", rev: number = FLAIL_REV): Log => (rev === FLAIL_REV_THROW ? flailThrowProof(seed, level) : rev === FLAIL_REV ? proof("flail", seed, level) : proofV2(seed, level, rev));
let witnessV2: Witness | undefined;
/** flailRev 2's: its own proof where the seed has one, else the first one, which stands. A seed that was never dealt is worked out. */
function proofV2(seed: number, level: Level, rev: number): Log {
  witnessV2 ??= readWitness(FLAIL_WITNESS_V2);
  const own = witnessV2[level].find((r) => r.seed === seed);
  if (own) return unpackLog(own.log, ARCADE_INPUT_DRAG);
  witness.flail ??= readWitness(FLAIL_WITNESS);
  return witness.flail[level].some((r) => r.seed === seed) ? proof("flail", seed, level) : solveFlail(seed, level, { rev }).log;
}
export const swallowProof = (seed: number, level: Level = "normal"): Log => proof("swallow", seed, level);

const drag = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b, c: 0, d: 0 });

/* Flail's pictures are flailRev 3's, the ball that is thrown. */
const thumb = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b, c: 1, d: 0 });
/** The proof's run to a point, then flown into the ships until the last shield goes. */
export function flailCrash(seed: number, level: Level = "normal", until = 1100): Log {
  return playedOut<FlailThrowState>(flailThrowGameFor(level), seed, flailThrowProof(seed, level), until, (s, t) => {
    let near: { x: number; y: number } | null = null;
    let best = Infinity;
    for (const e of s.enemies) {
      const d = Math.hypot(e.x - s.sx, e.y - s.sy);
      if (d < best) [best, near] = [d, e];
    }
    if (!near) return null;
    const to = flailClampTarget(near.x >> 8, near.y >> 8);
    return s.down && to.x === s.tx && to.y === s.ty ? null : thumb(t, to.x, to.y);
  }).events;
}
/** The proof's run to a point, then only kept out of the way until the clock runs out; null if the ships get it first. */
export function flailWaited(seed: number, level: Level = "normal"): Log | null {
  for (const ahead of [0, 24, 48]) for (let until = 2400; until > 300; until -= 30) {
    const run = playedOut<FlailThrowState>(flailThrowGameFor(level), seed, flailThrowProof(seed, level), until, (s, t) => {
      if (t % 6) return null;
      let to = { x: s.tx, y: s.ty };
      let most = -Infinity;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const p = flailClampTarget(Math.round((s.sx >> 8) + Math.cos(a) * 70), Math.round((s.sy >> 8) + Math.sin(a) * 70));
        let room = -Math.hypot(p.x - 195, p.y - 380) * 0.25;
        for (const e of s.enemies) room -= 9000 / (20 + Math.hypot(((e.x + e.vx * ahead) >> 8) - p.x, ((e.y + e.vy * ahead) >> 8) - p.y));
        if (room > most) [most, to] = [room, p];
      }
      return thumb(t, to.x, to.y);
    });
    if (run.state.ended === 3) return run.events;
  }
  return null;
}

const toward = (s: SwallowState, x: number, y: number, t: number): ArcadeInputEvent | null => {
  const lean = swallowClampStick(Math.trunc((x - s.x) / 16), Math.trunc((y - s.y) / 16));
  return lean.x === s.ax && lean.y === s.ay ? null : drag(t, lean.x, lean.y);
};
/** The proof's run to a point, then lost this way: into the sun, into bigger worlds, left to fade, or let run out. */
export function swallowLost(seed: number, how: "burned" | "torn" | "faded" | "clock", level: Level = "normal"): Log | null {
  const want = how === "burned" ? CAUSE_SUN : how === "torn" ? CAUSE_TORN : how === "faded" ? CAUSE_FADED : 0;
  const starts = how === "burned" ? [1500, 1800, 1200, 900] : how === "clock" ? [3000, 2700, 2400, 2000, 1600, 1200, 800] : [900, 600, 1200, 300, 1500, 1800, 200, 100, 30];
  for (const until of starts) {
    const run = playedOut<SwallowState>(swallowGameFor(level), seed, swallowProof(seed, level), until, (s, t) => {
      const sun = s.plan.bodies.findIndex((b) => b.kind === SUN);
      if (how === "burned") {
        const at = swallowAt(s, sun);
        return toward(s, at.x, at.y, t);
      }
      // Faded: torn until there is little left (gone at 1331, 5.2 px), then out to the edge, away from everything, to wait.
      const thin = how === "faded" && s.r < 1331 * 1.3;
      if (how === "torn" || (how === "faded" && !thin)) {
        let best = Infinity;
        let to: { x: number; y: number } | null = null;
        s.size.forEach((m, i) => {
          const b = s.plan.bodies[i]!;
          if (!m || b.kind === DUST || b.kind === SUN || Math.sqrt(m) < s.r * 1.05) return;
          const at = swallowAt(s, i);
          const d = Math.hypot(at.x - s.x, at.y - s.y);
          if (d < best) [best, to] = [d, at];
        });
        return to ? toward(s, (to as { x: number; y: number }).x, (to as { x: number; y: number }).y, t) : null;
      }
      const far = Math.max(1, Math.hypot(s.x, s.y));
      return thin && far < (SWALLOW_EDGE - 8) * 256 ? toward(s, (s.x / far) * SWALLOW_EDGE * 256, (s.y / far) * SWALLOW_EDGE * 256, t) : s.ax || s.ay ? drag(t, 0, 0) : null;
    });
    if (how === "clock" ? run.state.ended === 3 : run.state.ended === 2 && run.state.cause === want) return run.events;
  }
  return null;
}
