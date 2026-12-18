/**
 * Screenshot driver for Top Bins freekickRev 8 (comebacks build 2, 18 Dec 2026): the gallery's frames, played for real.
 * The earlier kicks of a frame come from the dev audit hook (auditInput.ts: an input log the stage applies tick by tick),
 * the line being drawn from real pointer moves on the canvas. FK8_SHOT picks the frame (a design tool, not a check):
 *
 *   start  kick 1 untouched (the coach);            draw  kick 4, a curler being drawn at the hoop (the default);
 *   pass   kick 6 on the short pass, mid-ring;       loss  ten kicks, the last saved where the keeper read it;
 *   win    (the solve) ten kicks, the last through the hoop.
 */
import type { Driver, DriverCtx } from "../driver";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import {
  FK8_AIM,
  FK8_INPUT_MODE,
  FK8_INPUT_SHOT,
  FK8_KICKS,
  FK8_LEVEL_SETTINGS,
  FK8_OUT_GOAL,
  FK8_OUT_SAVED,
  FK8_SQUARE,
  FREEKICK_REV_8,
  fk8Init,
  fk8IsOver,
  fk8KeeperStart,
  fk8LevelOf,
  fk8Plan,
  fk8Resolve,
  fk8Shot,
  fk8Step,
  fk8StrikePoint,
  freekickGameV8,
  type Fk8Level,
  type Fk8State,
} from "../../../src/lib/arcade/freekickV8";
import { FK8_W, fk8BallPx, fk8Camera, fk8Px, fk8PxPerMetre, fk8View } from "../../../src/lib/arcade/freekickV8.view";
import { fk8KickOptions, fk8OracleRun, fk8RunEvents, type Fk8Line } from "../../freekick-v8-oracle";
import { freekickCheckpoint, FREEKICK_CHECKPOINT_INTERVAL, type FreekickState } from "../../../src/lib/arcade/freekick";
import { encodeFreekickRun } from "../../../src/lib/duel/freekick";
import { freekickDriver } from "./sportsOverhaul";

type Plan = (Fk8Line | null)[];
const SHOT = process.env["FK8_SHOT"] ?? "draw";
const CANVAS = "[data-game-arena='canvas'] canvas";
const MISS: Fk8Line = { mode: 0, a: 450, b: 20, c: 0, d: 1000 };

/** Plays lines (null: a miss) through the sim: the log, the state at each kick's first aiming tick, and the end. */
function play(seed: number, level: Fk8Level, lines: Plan, upTo = FK8_KICKS): { events: ArcadeInputEvent[]; aimAt: Fk8State[]; end: Fk8State } {
  const events: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  const aimAt: Fk8State[] = [];
  let s = fk8Init(seed, level);
  let planned = -1;
  while (!fk8IsOver(s)) {
    if (s.phase === FK8_AIM && planned !== s.k) {
      planned = s.k;
      aimAt[s.k] = s;
      if (s.k >= upTo) break;
      const line = lines[s.k] ?? MISS;
      const t0 = s.tick + 1;
      const list = line.mode === 1 ? [{ t: t0, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 }, { t: t0 + FK8_SQUARE + FK8_LEVEL_SETTINGS[level].ring, k: FK8_INPUT_SHOT, a: line.a, b: line.b, c: line.c, d: line.d }] : [{ t: t0, k: FK8_INPUT_SHOT, a: line.a, b: line.b, c: line.c, d: line.d }];
      for (const e of list) {
        events.push(e);
        at.set(e.t, e);
      }
    }
    s = fk8Step(s, at.get(s.tick + 1) ?? null);
  }
  return { events, aimAt, end: s };
}

/** A plan kick by kick: `want(k, options)` picks a goal line (or null to miss), in order, the keeper reading as it goes. */
function plan(seed: number, level: Fk8Level, want: (k: number, opts: ReturnType<typeof fk8KickOptions>, sides: number[]) => Fk8Line | null): Plan {
  const p = fk8Plan(seed, level);
  const lines: Plan = [];
  const sides: number[] = [];
  for (let k = 0; k < FK8_KICKS; k++) {
    const line = want(k, fk8KickOptions(p.kicks[k]!, level, sides.slice(-2)), sides);
    lines.push(line);
    if (line) {
      const kick = p.kicks[k]!;
      const shot = fk8Shot(kick, level, line.mode ? kick.px : kick.bx, line.mode ? kick.pz : kick.bz, line.a, line.b, line.c, line.d, line.mode === 1);
      if (fk8Resolve(kick, level, shot, sides.slice(-2)).out === FK8_OUT_GOAL) sides.push(shot.cx >= 0 ? 1 : -1);
    }
  }
  return lines;
}

const levelOf = (puzzle: { level?: unknown }) => fk8LevelOf(puzzle.level);
const isV8 = (puzzle: { freekickRev?: number }) => (puzzle.freekickRev ?? 0) >= FREEKICK_REV_8;

/**
 * The win frame's run: the best score, then the most goals (the oracle stops at its first 200, which often skips kicks
 * because Goals is full at 8). Searched over the oracle's own kick options; the run is played through the sim.
 */
export function showcase(seed: number, level: Fk8Level): Plan {
  const p = fk8Plan(seed, level);
  const memoOpts = new Map<string, ReturnType<typeof fk8KickOptions>>();
  const opts = (k: number, sides: number[]) => {
    const key = `${k}:${sides.slice(-2).join(",")}`;
    let o = memoOpts.get(key);
    if (!o) memoOpts.set(key, (o = fk8KickOptions(p.kicks[k]!, level, sides.slice(-2))));
    return o;
  };
  const tally = (g: number, h: number, u: number, ps: number, five: boolean) => Math.floor((100 * Math.min(g, 8)) / 8) + 10 * Math.min(h, 4) + 5 * Math.min(u, 4) + 5 * Math.min(ps, 5) + (five ? 15 : 0);
  type R = { score: number; goals: number; lines: Plan };
  const better = (a: R, b: R) => a.score > b.score || (a.score === b.score && a.goals > b.goals);
  const memo = new Map<string, R>();
  const go = (k: number, sides: number[], g: number, h: number, u: number, ps: number, st: number, five: boolean): R => {
    if (k === FK8_KICKS) return { score: tally(g, h, u, ps, five), goals: 0, lines: [] };
    const key = `${k}|${sides.slice(-2).join(",")}|${g}|${Math.min(h, 4)}|${Math.min(u, 4)}|${Math.min(ps, 5)}|${Math.min(st, 5)}|${five ? 1 : 0}`;
    const hit = memo.get(key);
    if (hit) return hit;
    const m = go(k + 1, sides, g, h, u, ps, 0, five);
    let best: R = { score: m.score, goals: m.goals, lines: [null, ...m.lines] };
    for (const o of opts(k, sides)) {
      const s = st + 1;
      const r = go(k + 1, [...sides.slice(-1), o.side], g + 1, h + (o.hoop ? 1 : 0), u + (o.under ? 1 : 0), ps + (o.pass ? 1 : 0), s, five || s >= 5);
      const cand: R = { score: r.score, goals: r.goals + 1, lines: [o.line, ...r.lines] };
      if (better(cand, best)) best = cand;
    }
    memo.set(key, best);
    return best;
  };
  return go(0, [], 0, 0, 0, 0, 0, false).lines;
}

/** Direct goals for the first kicks, a curler at the hoop where there is one. */
const opening = (seed: number, level: Fk8Level) => plan(seed, level, (_k, opts) => (opts.find((o) => !o.pass && o.hoop) ?? opts.find((o) => !o.pass))?.line ?? null);

/** A line (a, b, c) for kick `k` at state `s` → world px points from the ball, a quadratic bend for the curl. */
function strokeFor(s: Fk8State, line: Fk8Line, share = 1): { x: number; y: number }[] {
  const cam = fk8Camera(s);
  const ball = fk8BallPx(s);
  const end = fk8Px(cam, line.a * 10, line.b * 10, 0);
  const sp = fk8StrikePoint(s);
  const ppm = fk8PxPerMetre(cam, sp.x / 2, 1000, sp.z / 2);
  const dx = end.x - ball.x;
  const dy = end.y - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const h = 2 * (line.c / 100) * ppm;
  const cx = (ball.x + end.x) / 2 + nx * h;
  const cy = (ball.y + end.y) / 2 + ny * h;
  const pts: { x: number; y: number }[] = [];
  const n = Math.max(2, Math.round(24 * share));
  for (let i = 0; i <= n; i++) {
    const t = (i / 24) * 1;
    const u = 1 - t;
    pts.push({ x: u * u * ball.x + 2 * u * t * cx + t * t * end.x, y: u * u * ball.y + 2 * u * t * cy + t * t * end.y });
  }
  return pts;
}

async function drawLive(ctx: DriverCtx, s: Fk8State, line: Fk8Line, share: number) {
  const box = await ctx.page.locator(CANVAS).first().boundingBox();
  if (!box) throw new Error("no canvas");
  const k = box.width / FK8_W;
  // The world as the page draws it: 390 wide and as tall as its canvas (the stage fills its slot).
  fk8View.h = box.height / k;
  const pts = strokeFor(s, line, share);
  const scr = (p: { x: number; y: number }) => ({ x: box.x + p.x * k, y: box.y + p.y * k });
  const first = scr(pts[0]!);
  await ctx.page.mouse.move(first.x, first.y);
  await ctx.page.mouse.down();
  for (const p of pts.slice(1)) {
    const q = scr(p);
    await ctx.page.mouse.move(q.x, q.y, { steps: 2 });
  }
}

/** Waits on the sim itself (the stage's dev-only state hook), not the wall clock: the stage starts before the driver. */
async function untilTick(ctx: DriverCtx, t: number) {
  await ctx.page.waitForFunction((at) => ((window as unknown as { __DUELZ_FK8_STATE__?: Fk8State }).__DUELZ_FK8_STATE__?.tick ?? -1) >= at, t, { timeout: 150_000, polling: 16 }).catch(async (e: unknown) => {
    const s = await liveState(ctx).catch(() => null);
    throw new Error(`sim never reached tick ${t} (at ${s ? `tick ${s.tick} kick ${s.k} phase ${s.phase}` : "no state"}): ${String(e)}`);
  });
}

const liveState = async (ctx: DriverCtx) => (await ctx.page.evaluate(() => (window as unknown as { __DUELZ_FK8_STATE__?: unknown }).__DUELZ_FK8_STATE__)) as Fk8State;

function frameRun(puzzle: { seed: number; level?: unknown }) {
  const level = levelOf(puzzle);
  const seed = puzzle.seed;
  if (SHOT === "loss") {
    // Four goals, then the last kick hit where the keeper reads it: saved.
    let goals = 0;
    const lines = plan(seed, level, (k, opts, sides) => {
      if (k < FK8_KICKS - 1) {
        if (goals >= 4 || k % 2 === 1) return null;
        const o = opts.find((x) => !x.pass);
        if (o) goals++;
        return o?.line ?? null;
      }
      const lean = fk8KeeperStart(level, sides.slice(-2));
      const kick = fk8Plan(seed, level).kicks[k]!;
      for (let a = Math.round(lean / 10) - 60; a <= Math.round(lean / 10) + 60; a += 5) {
        for (const b of [60, 90, 120]) {
          const shot = fk8Shot(kick, level, kick.bx, kick.bz, a, b, 0, 1000, false);
          if (fk8Resolve(kick, level, shot, sides.slice(-2)).out === FK8_OUT_SAVED) return { mode: 0, a, b, c: 0, d: 1000 };
        }
      }
      return null;
    });
    return play(seed, level, lines);
  }
  if (SHOT === "pass") return play(seed, level, opening(seed, level), 5);
  if (SHOT === "draw") return play(seed, level, opening(seed, level), 3);
  return play(seed, level, [], 0);
}

export const freekickV8Driver: Driver = {
  board: CANVAS,
  audit: (puzzle, part) => {
    if (!isV8(puzzle)) return null;
    if (part === "solve") {
      // A real flawless run (200, the most goals the deal allows), played through the sim.
      return { events: fk8RunEvents(puzzle.seed, levelOf(puzzle), showcase(puzzle.seed, levelOf(puzzle))).events };
    }
    const run = frameRun(puzzle);
    return { events: run.events };
  },
  partial: async (ctx) => {
    const puzzle = ctx.puzzle;
    if (!isV8(puzzle)) return;
    const level = levelOf(puzzle);
    const run = frameRun(puzzle);
    if (SHOT === "loss") {
      // Just after the last kick is saved: the finish holds on the pitch before the reveal.
      await untilTick(ctx, run.end.tick - 1);
      return;
    }
    if (SHOT === "start") {
      await untilTick(ctx, 45);
      return;
    }
    const k = SHOT === "pass" ? 5 : 3;
    const aim = run.aimAt[k]!;
    const opts = fk8KickOptions(fk8Plan(puzzle.seed, level).kicks[k]!, level, aim.sides.slice(-2));
    if (SHOT === "pass") {
      // The real control: Short pass in the footer, then the strike drawn as the runner meets the ring.
      await untilTick(ctx, aim.tick + 20);
      await ctx.page.locator("[data-mode='pass']").first().click();
      await ctx.page.waitForFunction((kk) => {
        const s = (window as unknown as { __DUELZ_FK8_STATE__?: Fk8State }).__DUELZ_FK8_STATE__;
        return !!s && s.k === kk && s.mode === 1;
      }, k, { timeout: 30_000, polling: 16 });
      const live = await liveState(ctx);
      const meet = live.passAt + FK8_SQUARE + FK8_LEVEL_SETTINGS[level].ring;
      await untilTick(ctx, meet - 120);
      const line = (opts.find((o) => o.pass) ?? opts[0])?.line ?? { mode: 1, a: 200, b: 200, c: 0, d: 1000 };
      await drawLive(ctx, await liveState(ctx), line, 0.92);
      // The capture shoots ~30 ticks after this returns: just before he meets the ring, the strike still held.
      await untilTick(ctx, meet - 36);
      return;
    }
    const line = (opts.find((o) => !o.pass && o.hoop && Math.abs(o.line.c) >= 40) ?? opts.find((o) => !o.pass && Math.abs(o.line.c) >= 40) ?? opts[0])?.line ?? { mode: 0, a: 300, b: 200, c: 100, d: 1000 };
    await untilTick(ctx, aim.tick + 20);
    await drawLive(ctx, aim, line, 0.96);
  },
  solveFromStart: true,
  solve: async (ctx) => {
    const puzzle = ctx.puzzle;
    const run = play(puzzle.seed, levelOf(puzzle), showcase(puzzle.seed, levelOf(puzzle)));
    // Resolves as the last kick lands (its flight over); the frames follow at solveShotsMs.
    const last = run.end.kickTick + (run.end.res?.endT ?? 60);
    await untilTick(ctx, last);
  },
  solveShotsMs: [400, 1400, 2600],
  answer: (puzzle) => {
    if (!isV8(puzzle)) return freekickDriver.answer!(puzzle);
    // The full reveal: the oracle's run on the puzzle's own seed and level.
    const level = levelOf(puzzle);
    const { events } = fk8OracleRun(puzzle.seed, level);
    const game = freekickGameV8(level);
    const at = new Map(events.map((e) => [e.t, e]));
    const checkpoints = [];
    let s = game.init(puzzle.seed);
    while (!game.isOver(s)) {
      s = game.step(s, at.get(s.tick + 1) ?? null);
      if (s.tick % FREEKICK_CHECKPOINT_INTERVAL === 0) checkpoints.push(freekickCheckpoint(s as unknown as FreekickState));
    }
    return encodeFreekickRun({ seed: puzzle.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  },
};
