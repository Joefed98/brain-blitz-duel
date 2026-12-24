/**
 * Cue Ball's round ends by real play: the dealt layout's proved clearance (scripts/fixtures/pool-witness-v8.json) as the
 * input log. The win clears it; the scratch pots the black and sends the white in after it; the jaw loss leaves the black
 * rattled in a pocket's jaws as the clock runs out; the clock loss stops after four shots.
 */
import { readFileSync } from "node:fs";

import { recordInput, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { POOL_AIM, POOL_BLACK, POOL_CUE, POOL_INPUT_SHOT, POOL_JAWS, POOL_REV, poolBallRFor, poolBallRUnits, poolGameFor, poolRollTick, poolShotVelocity, poolSpin2Of, type PoolBall, type PoolSpin } from "../../../src/lib/arcade/pool";
import { candidates, powerFor, shotFor, type Shot } from "../../pool-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

type End = "win" | "clock" | "scratch" | "jaw";

const witness = JSON.parse(readFileSync(new URL("../../fixtures/pool-witness-v8.json", import.meta.url), "utf8")) as Record<string, number[][]>;

/** One shot rolled out: what drops, and whether the black touched a jaw. */
function roll(start: readonly PoolBall[], shot: Shot): { dropped: number[]; jaw: boolean } {
  const balls = start.map((b) => ({ ...b }));
  const cue = balls.find((b) => b.id === POOL_CUE)!;
  const v = poolShotVelocity(shot.a, shot.b, shot.c, POOL_REV);
  cue.vx = v.vx;
  cue.vy = v.vy;
  const dot = poolSpin2Of(shot.d);
  const spin: PoolSpin = { firstHit: -1, topBack: dot.y, side: dot.x, sideLeft: dot.x !== 0 ? 2 : 0, fine: 1, strong: 1 };
  const dropped: number[] = [];
  let jaw = false;
  const reach = (poolBallRFor(POOL_REV) + 1.5) * 256;
  for (let t = 1; t < 900; t++) {
    const ev = poolRollTick(balls, spin, t, poolBallRUnits(POOL_REV));
    dropped.push(...ev.dropped);
    const b = balls.find((q) => q.id === POOL_BLACK)!;
    if (ev.cushionHits > 0 && !b.down)
      for (const j of POOL_JAWS) {
        const dx = j.bx - j.ax;
        const dy = j.by - j.ay;
        const k = Math.max(0, Math.min(1, ((b.x - j.ax) * dx + (b.y - j.ay) * dy) / (dx * dx + dy * dy)));
        if (Math.hypot(j.ax + dx * k - b.x, j.ay + dy * k - b.y) < reach) jaw = true;
      }
    if (ev.still) break;
  }
  return { dropped, jaw };
}

/** A shot at the black that ends the way the picture shows. */
function blackShot(balls: readonly PoolBall[], end: "scratch" | "jaw"): Shot | null {
  // Easy opens the black with two still up.
  for (const c of candidates(balls, 70, 2, POOL_REV).filter((q) => q.target === POOL_BLACK))
    for (const more of [0.9, 1.2, 1.6, 0.7, 2.2])
      for (const tb of [0, 60, 100, -100])
        for (let n = -12; n <= 12; n++) {
          const shot = shotFor(c.angle + (n * 0.12 * Math.PI) / 180, Math.min(1000, Math.round(powerFor(c.cueDist, c.objDist, c.cut) * more)), { tb, side: 0 }, POOL_REV);
          const r = roll(balls, shot);
          if (end === "scratch" ? r.dropped.includes(POOL_BLACK) && r.dropped.includes(POOL_CUE) : r.jaw && !r.dropped.length) return shot;
        }
  // No such black on this table: the white alone down a pocket.
  if (end === "scratch")
    for (let a = 0; a < 360; a += 1.5) {
      const shot = shotFor((a * Math.PI) / 180, 420, { tb: 0, side: 0 }, POOL_REV);
      if (roll(balls, shot).dropped.join() === String(POOL_CUE)) return shot;
    }
  return null;
}

function log(puzzle: FullPuzzle, end: End): AuditInput {
  const p = puzzle as unknown as { seed: number; level?: "easy" | "hard" | "expert"; poolRev: number };
  const shots = (witness[`${p.level ?? "normal"}:${p.seed}`] ?? []).map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! }));
  const game = poolGameFor(p.poolRev, undefined, p.level);
  const events: ArcadeInputEvent[] = [];
  let s = game.init(p.seed);
  let next = 0;
  let still = 0;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    still = s.phase === POOL_AIM ? still + 1 : 0;
    let e: ArcadeInputEvent | null = null;
    const last = next === shots.length - 1;
    const stop = end === "clock" && next >= 4;
    // The jaw loss's and the scratch's last shot goes with a second and a half left, so the clock runs out while it rolls.
    if (still > 24 && next < shots.length && !stop && !(last && (end === "jaw" || end === "scratch") && s.tick + s.lost < 5310)) {
      const shot = last && (end === "jaw" || end === "scratch") ? (blackShot(s.balls, end) ?? shots[next]!) : shots[next]!;
      next++;
      recordInput(events, { t, k: POOL_INPUT_SHOT, a: shot.a, b: shot.b, c: shot.c, d: shot.d }, game.inputRanges);
      e = events[events.length - 1]!;
    }
    s = game.step(s, e);
  }
  return { events };
}

/** Mid-play: the cue drawn half back behind the white, as the signed frames have it. */
async function pullBack({ wait }: DriverCtx): Promise<void> {
  await wait(1200);
}

export default {
  easy: { level: "easy", play: pullBack },
  expert: { level: "expert", play: pullBack },
  win: { audit: (p) => log(p, "win") },
  "loss-clock": { audit: (p) => log(p, "clock") },
  "loss-scratch": { audit: (p) => log(p, "scratch") },
  "loss-jaw": { audit: (p) => log(p, "jaw") },
} satisfies Recipes;
