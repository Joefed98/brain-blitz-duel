/**
 * The brkRev 16 oracle: clears Breaker's wall by choosing where on the paddle each ball lands. For the next ball to come
 * down it tries every landing, plays each one on in the sim, and keeps the one that takes most out of the wall while the
 * ball after it can still be reached. It plays by a player's limits: the paddle slides at most ORACLE16_SLIDE px a tick,
 * it starts ORACLE16_REACT ticks after the last return, and a tap is never closer than ORACLE16_GAP ticks to another.
 */
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BRK16_LASER, BRK16_LASER_BRICKS, brk16Next, brkPaddleY, BRK_BRICK_H, BRK_CHECKPOINT_INTERVAL, BRK_REV_CHARGE, BRK_ROW_PITCH, BRK_V9_W, BRK_WALL, BRK_WALL_Y, brkBrickAtDeep, brkCheckpoint, breakerGameFor, type BrkState } from "../src/lib/arcade/breaker";
import { encodeBreakerRun, replayBreakerRun } from "../src/lib/duel/breaker";
import type { Level } from "../src/lib/levels/levels";

/** 0.25 s to react, 0.15 s between taps, 600 px a second. */
export const ORACLE16_REACT = 15;
export const ORACLE16_GAP = 9;
export const ORACLE16_SLIDE = 10;

export interface Oracle16Opts {
  /** Ticks after the landing a choice is played on for. */
  horizon?: number;
  /** Px between the landings tried. */
  grid?: number;
}

const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });

export function breaker16Oracle(seed: number, level: Level, o: Oracle16Opts = {}) {
  const game = breakerGameFor(BRK_REV_CHARGE, level);
  const horizon = o.horizon ?? 150;
  const grid = o.grid ?? 3;
  let s = game.init(seed);
  const lineY = brkPaddleY(s) * 256;
  const half = s.lv16!.paddle / 2;
  const lo = BRK_WALL + half;
  const hi = BRK_V9_W - BRK_WALL - half;
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof brkCheckpoint>[] = [];
  let lastTap = -99;
  let free = 0;
  let target: number | null = null;

  const slideTo = (st: BrkState, to: number): ArcadeInputEvent | null => {
    if (st.paddleX === to) return null;
    const d = Math.max(-ORACLE16_SLIDE, Math.min(ORACLE16_SLIDE, to - st.paddleX));
    return ev(st.tick + 1, ARCADE_INPUT_DRAG, st.paddleX + d);
  };
  const play = (input: ArcadeInputEvent | null) => {
    if (input) recordInput(events, input, game.inputRanges);
    s = game.step(s, input);
    if (s.tick % BRK_CHECKPOINT_INTERVAL === 0) checkpoints.push(brkCheckpoint(s));
  };
  /** The next ball to reach the paddle's line from `st`: when and where, the paddle held out of its way. */
  const landing = (st: BrkState, limit = 260): { t: number; x: number; i: number } | null => {
    let c = st;
    for (let n = 0; n < limit && !game.isOver(c); n++) {
      const i = c.balls.findIndex((b) => b.vy > 0 && b.y + 6 * 256 >= lineY - b.vy);
      if (i >= 0) return { t: c.tick + 1, x: Math.round(c.balls[i]!.x / 256), i };
      c = game.step(c, null);
      if (c.pause > 0) return null;
    }
    return null;
  };
  /** Worth of holding the paddle at `to`: what the wall loses after the landing, sooner better; -1 for a ball that cannot be reached after it. */
  const worth = (st: BrkState, land: { t: number }, to: number): number => {
    let c = st;
    while (c.tick < land.t + 2 && !game.isOver(c)) c = game.step(c, c.tick >= free ? slideTo(c, to) : null);
    let w = (c.powerUps - st.powerUps) * 9;
    let seen: { t: number; x: number } | null = null;
    const end = land.t + horizon;
    while (c.tick < end && !game.isOver(c)) {
      const before = c.hits;
      if (!seen) {
        const b = c.balls.find((k) => k.vy > 0 && k.y + 6 * 256 >= lineY - k.vy);
        if (b) seen = { t: c.tick + 1, x: b.x / 256 };
      }
      c = game.step(c, null);
      if (c.hits > before) w += (c.hits - before) * (2 - (c.tick - land.t) / horizon) * 5;
    }
    if (c.cleared) w += 400 - (c.endedTick - land.t);
    if (seen && Math.abs(seen.x - to) - half > Math.max(0, seen.t - land.t - ORACLE16_REACT) * ORACLE16_SLIDE) w -= 200;
    return w;
  };
  const laserPays = (st: BrkState): boolean => {
    let n = 0;
    for (let row = st.lv16!.rows - 1; row >= 0; row--) {
      const i = brkBrickAtDeep(st, st.paddleX, BRK_WALL_Y + row * BRK_ROW_PITCH + BRK_BRICK_H / 2, st.tick + 1);
      if (i >= 0 && st.bricks[i]! > 0) n++;
    }
    const left = st.bricks.filter((hp) => hp > 0).length;
    return n >= Math.min(BRK16_LASER_BRICKS, left);
  };

  let planned = -1;
  let losses = 0;
  while (!game.isOver(s)) {
    if (s.losses > losses) {
      losses = s.losses;
      target = null;
      planned = -1;
      free = s.tick + ORACLE16_REACT;
    }
    if (s.pause > 0) {
      play(s.tick >= Math.max(free, ORACLE16_REACT) && s.tick - lastTap >= ORACLE16_GAP ? ((lastTap = s.tick), ev(s.tick + 1, ARCADE_INPUT_BUTTON, 0)) : null);
      planned = -1;
      continue;
    }
    // A power that can act is spent at once; the Laser waits for a full column.
    const at = brk16Next(s);
    if (at >= 0 && s.tick - lastTap >= ORACLE16_GAP && s.tick >= free && (s.queue![at] !== BRK16_LASER || laserPays(s))) {
      lastTap = s.tick;
      play(ev(s.tick + 1, ARCADE_INPUT_BUTTON, 0));
      planned = -1;
      continue;
    }
    if (planned < 0) {
      const land = landing(s);
      if (land) {
        planned = land.t;
        const reach = Math.max(0, land.t - Math.max(free, s.tick)) * ORACLE16_SLIDE;
        let best = -1e9;
        target = Math.round(Math.max(lo, Math.min(hi, land.x)));
        const fine = s.bricks.filter((hp) => hp > 0).length < 14 ? 1 : grid;
        for (let dx = -Math.trunc(half) - 3; dx <= half + 3; dx += fine) {
          const to = Math.round(Math.max(lo, Math.min(hi, land.x - dx)));
          if (Math.abs(to - s.paddleX) > reach || Math.abs(to - land.x) > half + 4) continue;
          const w = worth(s, land, to) - Math.abs(dx) * 0.01;
          if (w > best) {
            best = w;
            target = to;
          }
        }
      }
    }
    play(target !== null && s.tick >= free ? slideTo(s, target) : null);
    if (planned >= 0 && s.tick > planned) {
      planned = -1;
      free = s.tick + ORACLE16_REACT;
    }
  }
  const raw = encodeBreakerRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { events, raw, state: s, result: replayBreakerRun(seed, raw, BRK_REV_CHARGE, level) };
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 3);
  for (const level of (process.argv[3]?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    const out: string[] = [];
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const { result: r, state } = breaker16Oracle(1000 + i * 77, level);
      out.push(`${r.score}${r.flagged ? "!" : ""}@${(state.endedTick / 60).toFixed(0)}s L${state.losses} c${state.charged} left${r.bricksLeft}`);
    }
    console.log(level, `${Math.round((Date.now() - t0) / n)} ms`, out.join("  "));
  }
}
