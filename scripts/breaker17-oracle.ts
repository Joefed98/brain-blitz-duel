/**
 * The brkRev 17 oracle: brkRev 16's (breaker16-oracle.ts) on the longer, stronger charge and the last launch. For the next
 * ball to come down it tries every landing, plays each one on in the sim, and keeps the one that takes most out of the wall,
 * a charged ball's hits first until their part is full, while the ball after it can still be reached. A held ball is aimed the
 * same way: every direction the drag can reach is played on. It keeps a player's limits, brkRev 16's own: the paddle and the
 * aim slide at most ORACLE16_SLIDE px a tick, they start ORACLE16_REACT ticks after the last return or the catch, and a tap is
 * never closer than ORACLE16_GAP ticks to another.
 */
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BRK16_LASER, BRK16_LASER_BRICKS, brk16Next, brkPaddleY, BRK_BRICK_H, BRK_CHECKPOINT_INTERVAL, BRK_REV_LAUNCH, brk17RodeFull, BRK17_AIM_PX, BRK_ROW_PITCH, BRK_V9_W, BRK_WALL, BRK_WALL_Y, brkBrickAtDeep, brkCheckpoint, breakerGameFor, type BrkState } from "../src/lib/arcade/breaker";
import { encodeBreakerRun, replayBreakerRun } from "../src/lib/duel/breaker";
import type { Level } from "../src/lib/levels/levels";
import { ORACLE16_GAP, ORACLE16_REACT, ORACLE16_SLIDE } from "./breaker16-oracle";

export interface Oracle17Opts {
  /** Ticks after the landing a choice is played on for. */
  horizon?: number;
  /** Px between the landings tried. */
  grid?: number;
}

const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });

export function breaker17Oracle(seed: number, level: Level, o: Oracle17Opts = {}) {
  const game = breakerGameFor(BRK_REV_LAUNCH, level);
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
  const full = brk17RodeFull(s);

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
    const rides = (a: BrkState, b: BrkState) => Math.max(0, Math.min(full, b.rode!) - Math.min(full, a.rode!));
    // Until the charged hits are full a plain hit only uses the wall up.
    const plain = st.rode! < full ? 1 : 5;
    w += rides(st, c) * 9;
    while (c.tick < end && !game.isOver(c)) {
      // A hold is a hit all but made, and sooner is better.
      if (c.hold! > 0) return w + 24 - (c.tick - land.t) / 20;
      const before = c.hits;
      const from = c;
      if (!seen) {
        const b = c.balls.find((k) => k.vy > 0 && k.y + 6 * 256 >= lineY - k.vy);
        if (b) seen = { t: c.tick + 1, x: b.x / 256 };
      }
      c = game.step(c, null);
      w += rides(from, c) * 9;
      if (c.hits > before) w += (c.hits - before) * (2 - (c.tick - land.t) / horizon) * plain;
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

  /** The aim for a held ball: each direction the drag can reach in time, fired and played on. */
  const launch = (): number => {
    let best = -1e9;
    let pick = s.aimX;
    let wait = s;
    for (let i = 0; i < ORACLE16_REACT - 1; i++) wait = game.step(wait, null);
    for (let d = -BRK17_AIM_PX; d <= BRK17_AIM_PX; d += 2) {
      const to = s.paddleX + d;
      if (to < 0 || to > BRK_V9_W) continue;
      let c = wait;
      while (c.aimX !== to && c.hold! > 1) c = game.step(c, turn(c, to));
      c = game.step(c, ev(c.tick + 1, ARCADE_INPUT_BUTTON, 0));
      let w = -Math.abs(d) * 0.01;
      for (let i = 0; i < 170 && !game.isOver(c); i++) {
        const before = c.hits;
        c = game.step(c, null);
        w += (c.hits - before) * (2 - i / 170);
      }
      if (c.cleared) w += 400 - (c.endedTick - s.tick);
      if (w > best) {
        best = w;
        pick = to;
      }
    }
    return pick;
  };
  const turn = (st: BrkState, to: number) => ev(st.tick + 1, ARCADE_INPUT_DRAG, st.aimX + Math.max(-ORACLE16_SLIDE, Math.min(ORACLE16_SLIDE, to - st.aimX)));

  let planned = -1;
  let losses = 0;
  let shot: { to: number; from: number } | null = null;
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
    if (s.hold! > 0) {
      shot ??= { to: launch(), from: s.tick + ORACLE16_REACT - 1 };
      if (s.tick < shot.from) play(null);
      else if (s.aimX !== shot.to) play(turn(s, shot.to));
      else if (s.tick - lastTap >= ORACLE16_GAP) {
        lastTap = s.tick;
        play(ev(s.tick + 1, ARCADE_INPUT_BUTTON, 0));
        free = s.tick + ORACLE16_REACT;
      } else play(null);
      planned = -1;
      continue;
    }
    shot = null;
    // A power that can act is spent once the charged hits are full; the Laser waits for a full column.
    const at = brk16Next(s);
    if (at >= 0 && s.rode! >= full && s.tick - lastTap >= ORACLE16_GAP && s.tick >= free && (s.queue![at] !== BRK16_LASER || laserPays(s))) {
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
  return { events, raw, state: s, result: replayBreakerRun(seed, raw, BRK_REV_LAUNCH, level) };
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 3);
  for (const level of (process.argv[3]?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    const out: string[] = [];
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const { result: r, state } = breaker17Oracle(1000 + i * 77, level);
      out.push(`${r.score}${r.flagged ? "!" : ""}@${(state.endedTick / 60).toFixed(0)}s L${state.losses} c${state.charged} r${state.rode}/${brk17RodeFull(state)} shots${state.shots} left${r.bricksLeft}`);
    }
    console.log(level, `${Math.round((Date.now() - t0) / n)} ms`, out.join("  "));
  }
}
