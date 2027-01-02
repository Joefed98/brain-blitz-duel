/**
 * Rally rallyRev 17 (22 Dec 2026, docs/gameplay/games/rally.md; docs/arcade-standard/rally.md "rallyRev 17"): keep blue
 * alive while setting up and finishing attacks with gold.
 *
 *  - rallyRev 16's court, balls, paddle, bumpers and spin, with no random angles: a wall mirrors the ball, the spot on
 *    the paddle alone sets a return's angle, and a moving paddle adds spin. No Overcharge, corner pads, gold targets,
 *    streak or spin points.
 *  - A gold ball you return onto a pink pad is a setup: it lights that ball's next return as a finish. The far wall
 *    holds two finish panels, the wide standard one and the narrow difficult one; the lit return that strikes one scores
 *    it, by the side walls too. A finishing return that strikes neither is spent; the setup's points stay. Each gold ball
 *    carries its own chance, so two may be lit at once, on the same two panels.
 *  - Pads and panels sit in four lanes of the wall, dealt again after an attack ends, never while a returned gold ball is
 *    still on its way up. The k-th layout, gold ball and serve are the same for everyone.
 *  - Losing blue costs a life and puts out every lit chance; it serves again after a moment while gold and the clock run
 *    on. A lost gold ball costs only its own chance and is replaced. The last life, 200 or the minute ends the run.
 *
 * Score (arcadeStandard.ts): finishes 15 or 20 each to 80, gold returns 5 each to 50, setups 10 each to 40, blue returns
 * 2 each to 30. Trial numbers: rallyAttackTuning.ts. This file is imported by rally.ts, so nothing of rally.ts's may be
 * read while it loads (the game is built on first use).
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, isqrt, rngBelow, setLength, ARCADE_INPUT_DRAG, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, bandInit, bandStep } from "./scoreBands";
import { RALLY_ATTACK_LEVELS, RALLY_ATTACK_TUNING as T, RALLY_BUILD_LEVELS, type RallyAttackLv } from "./rallyAttackTuning";
import {
  rallyBonusInit, rallyCurveSpinFrom, rallyPaddleWOf, RALLY_BUMPER_R, RALLY_HUD_H, RALLY_MIN_VY, RALLY_PADDLE_LIFT, RALLY_RUN_TICKS, RALLY_SPEED_CAP,
  RALLY_SPEED_START, RALLY_TARGET_W, RALLY_V10_H, RALLY_V10_W, RALLY_V11_SPIN_DECAY, RALLY_V11_SPIN_END, RALLY_V11_STEEP, RALLY_V12_KICK_DEN,
  RALLY_V12_KICK_NUM, RALLY_V13_SERVE_Y, RALLY_V16_BALL_R, RALLY_WALL, type RallyBall, type RallyState,
} from "./rally";

export const RALLY_REV_ATTACK = 17;
/**
 * rallyRev 18 (2 Jan 2027, the difficulty pass): the attack pays. Finishes 26 or 33 each to 130, setups 5 each to 20, gold
 * returns 3 each to 30, blue returns 2 each to 20; a lit chance stays lit until it scores or its ball is lost; gold comes
 * with the first rally; its own levels (RALLY_BUILD_LEVELS).
 */
export const RALLY_REV_BUILD = 18;
/** The latest strike's kind (render only; rallyRev 16's kinds are 1 to 4). */
export const RALLY_KIND_SETUP = 11;
export const RALLY_KIND_STANDARD = 12;
export const RALLY_KIND_DIFFICULT = 13;
export const RALLY_KIND_MISSED = 14;

/** The far wall's lanes, and the clear edge each piece keeps inside its own. */
export const RALLY_LANES = 4;
export const RALLY_LANE_EDGE = 6;

export interface RallyAttack {
  lv: RallyAttackLv;
  /** The standard and difficult finish panels' left edges on the far wall, px (always there; lit while a gold ball's chance is). */
  standard: number;
  difficult: number;
  setups: number;
  standards: number;
  difficults: number;
  /** Finishing returns that struck neither panel. */
  missed: number;
  /** Per gold ball: the tick it arrives (0 while it is in play). */
  due: number[];
  /** 1 once an attack has ended and the wall is waiting to be dealt again. */
  stale: number;
  /** The three seeded streams: the wall's layouts, the gold balls' arrivals, blue's serves. */
  wallRng: number;
  goldRng: number;
  serveRng: number;
  /** The tick the run reached 200 (0 before). */
  doneAt: number;
  /** rallyRev 18 and later: the stamp. */
  rev?: number;
}

export const RALLY_FINISH_PTS = { standard: 15, difficult: 20 } as const;
export const RALLY_FINISH_MAX = 80;
export const RALLY_GOLD_PTS = 5;
export const RALLY_GOLD_MAX = 50;
export const RALLY_SETUP_PTS = 10;
export const RALLY_SETUP_MAX = 40;
export const RALLY_BLUE_PTS = 2;
export const RALLY_BLUE_MAX = 30;

export const RALLY_ATTACK_STD: StdSpec = {
  field: "rallyRev",
  rev: RALLY_REV_ATTACK,
  parts: [
    { key: "core", label: "Finishes", max: RALLY_FINISH_MAX, how: `${RALLY_FINISH_PTS.standard} for each wide finish and ${RALLY_FINISH_PTS.difficult} for each narrow one` },
    { key: "gold", label: "Gold returns", max: RALLY_GOLD_MAX, how: `${RALLY_GOLD_PTS} each time you return a gold ball` },
    { key: "setups", label: "Setups", max: RALLY_SETUP_MAX, how: `${RALLY_SETUP_PTS} each time your gold return strikes a pink pad` },
    { key: "blue", label: "Blue returns", max: RALLY_BLUE_MAX, how: `${RALLY_BLUE_PTS} each time you return the blue ball` },
  ],
};
export const RALLY_BUILD_PTS = { standard: 26, difficult: 33, setup: 5, gold: 3, blue: 2 } as const;
export const RALLY_BUILD_MAX = { finishes: 130, setups: 20, gold: 30, blue: 20 } as const;
export const RALLY_BUILD_STD: StdSpec = {
  field: "rallyRev",
  rev: RALLY_REV_BUILD,
  parts: [
    { key: "core", label: "Finishes", max: RALLY_BUILD_MAX.finishes, how: `${RALLY_BUILD_PTS.standard} for each wide finish and ${RALLY_BUILD_PTS.difficult} for each narrow one` },
    { key: "setups", label: "Setups", max: RALLY_BUILD_MAX.setups, how: `${RALLY_BUILD_PTS.setup} each time your gold return strikes a pink pad` },
    { key: "gold", label: "Gold returns", max: RALLY_BUILD_MAX.gold, how: `${RALLY_BUILD_PTS.gold} each time you return a gold ball` },
    { key: "blue", label: "Blue returns", max: RALLY_BUILD_MAX.blue, how: `${RALLY_BUILD_PTS.blue} each time you return the blue ball` },
  ],
};
/** The core line LIVE_BANDS lists: finish points one for one to 80. */
export const RALLY_V17_BAND_CURVE = bandCurve([0, RALLY_FINISH_MAX], [0, RALLY_FINISH_MAX]);

export const RALLY_V18_BAND_CURVE = bandCurve([0, RALLY_BUILD_MAX.finishes], [0, RALLY_BUILD_MAX.finishes]);

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** rallyRev 17's parts (null on any other revision). */
export function rallyAttackParts(state: RallyState): StdPart[] | null {
  const a = state.atk;
  if (!a) return null;
  if (a.rev)
    return [
      stdPart(RALLY_BUILD_STD, "core", Math.min(RALLY_BUILD_MAX.finishes, a.standards * RALLY_BUILD_PTS.standard + a.difficults * RALLY_BUILD_PTS.difficult), `${a.difficults} narrow, ${a.standards} wide`),
      stdPart(RALLY_BUILD_STD, "setups", stdEach(a.setups, RALLY_BUILD_PTS.setup, RALLY_BUILD_MAX.setups), many(a.setups, "setup")),
      stdPart(RALLY_BUILD_STD, "gold", stdEach(state.goldHits, RALLY_BUILD_PTS.gold, RALLY_BUILD_MAX.gold), many(state.goldHits, "gold return")),
      stdPart(RALLY_BUILD_STD, "blue", stdEach(state.hits, RALLY_BUILD_PTS.blue, RALLY_BUILD_MAX.blue), many(state.hits, "blue return")),
    ];
  const finishes = a.standards * RALLY_FINISH_PTS.standard + a.difficults * RALLY_FINISH_PTS.difficult;
  return [
    stdPart(RALLY_ATTACK_STD, "core", Math.min(RALLY_FINISH_MAX, finishes), `${a.difficults} narrow, ${a.standards} wide`),
    stdPart(RALLY_ATTACK_STD, "gold", stdEach(state.goldHits, RALLY_GOLD_PTS, RALLY_GOLD_MAX), many(state.goldHits, "gold return")),
    stdPart(RALLY_ATTACK_STD, "setups", stdEach(a.setups, RALLY_SETUP_PTS, RALLY_SETUP_MAX), many(a.setups, "setup")),
    stdPart(RALLY_ATTACK_STD, "blue", stdEach(state.hits, RALLY_BLUE_PTS, RALLY_BLUE_MAX), many(state.hits, "blue return")),
  ];
}
const total = (state: RallyState): number => rallyAttackParts(state)!.reduce((sum, p) => sum + p.points, 0);

/** What a stamp pays for a finish or a setup (render only). */
export const rallyPtsOf = (a: RallyAttack): { standard: number; difficult: number; setup: number } => (a.rev ? RALLY_BUILD_PTS : { ...RALLY_FINISH_PTS, setup: RALLY_SETUP_PTS });

/** Whether a gold ball's chance is lit (its next return is a finish, or is on its way to one). */
export function rallyAttackLit(state: RallyState): boolean {
  return state.golds.some((g) => g.lit === 1);
}
export function rallyAttackOver(state: RallyState): boolean {
  return state.dead || state.tick >= RALLY_RUN_TICKS || state.atk!.doneAt > 0;
}

/** The next wall: the two pads and the two panels, each in a lane of its own. */
function layWall(atk: RallyAttack): { spots: number[]; standard: number; difficult: number; wallRng: number } {
  let rng = atk.wallRng;
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const lanes = Array.from({ length: RALLY_LANES }, (_, i) => i);
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [lanes[i], lanes[j]] = [lanes[j]!, lanes[i]!];
  }
  const laneW = Math.trunc((RALLY_V10_W - 2 * RALLY_WALL) / RALLY_LANES);
  const left = (i: number, w: number) => RALLY_WALL + lanes[i]! * laneW + RALLY_LANE_EDGE + draw(laneW - w - 2 * RALLY_LANE_EDGE + 1);
  const a = left(0, RALLY_TARGET_W);
  const b = left(1, RALLY_TARGET_W);
  const standard = left(2, atk.lv.standardW);
  const difficult = left(3, atk.lv.difficultW);
  return { spots: [Math.min(a, b), Math.max(a, b)], standard, difficult, wallRng: rng };
}

function attackInit(seed: number, level: Level, rev: number): RallyState {
  const lv = (rev >= RALLY_REV_BUILD ? RALLY_BUILD_LEVELS : RALLY_ATTACK_LEVELS)[level];
  const base = rallyBonusInit(seed, 4);
  const opening = setLength(base.vx, base.vy, lv.startSpeed);
  const atk: RallyAttack = {
    lv, standard: 0, difficult: 0, setups: 0, standards: 0, difficults: 0, missed: 0, due: lv.goldAtS.map((s) => s * TICKS_PER_SECOND), stale: 0,
    wallRng: (seed ^ 0x57a11a7) | 0, goldRng: (seed ^ 0x601dba11) | 0, serveRng: (seed ^ 0x5e27e) | 0, doneAt: 0,
    ...(rev >= RALLY_REV_BUILD ? { rev } : {}),
  };
  const wall = layWall(atk);
  return bandInit({
    ...base,
    rng: 0,
    vx: opening.vx,
    vy: opening.vy,
    speed: lv.startSpeed,
    entries: [],
    bonus: [],
    spots: wall.spots,
    live: [0, 1],
    // The level's settings where the shared paddle, bumper and drawing helpers read them (the lines are not used).
    lv: { lives: lv.lives, fullAt: 0, paddleStart: lv.paddleStart, paddleMin: lv.paddleMin, capPct: lv.capPct, bumper1S: lv.bumper1S, bumper2S: lv.bumper2S },
    lives: lv.lives,
    relaunch: 0,
    lostAt: 0,
    spinScores: 0,
    spinAt: 0,
    place: 1,
    ret: 0,
    placeAt: 0,
    placeKind: 0,
    placeX: 0,
    atk: { ...atk, standard: wall.standard, difficult: wall.difficult, wallRng: wall.wallRng },
  });
}

/** A ball after a mirror bounce or a bumper, never flatter than the tuning's steepest share. */
function steep(vx: number, vy: number, speed: number): { vx: number; vy: number } {
  const out = setLength(vx, vy, speed);
  const floor = Math.max(RALLY_MIN_VY, Math.trunc((speed * T.steepest) / 256));
  if (Math.abs(out.vy) >= floor) return out;
  const side = isqrt(speed * speed - floor * floor);
  return { vx: out.vx < 0 ? -side : side, vy: out.vy < 0 ? -floor : floor };
}

function stepAttack(state: RallyState, input: ArcadeInputEvent | null): RallyState {
  if (rallyAttackOver(state)) return state;
  const tick = state.tick + 1;
  const W = RALLY_V10_W;
  const lv = state.atk!.lv;
  const aimX = input && input.k === ARCADE_INPUT_DRAG ? clampInt(input.a, 0, W) : state.aimX;
  const width = rallyPaddleWOf(state);
  const half = Math.trunc(width / 2);
  const paddleX = clampInt(aimX, RALLY_WALL + half, W - RALLY_WALL - half);
  const pv = Math.trunc((3 * (state.pv ?? 0) + 256 * (paddleX - state.paddleX)) / 4);
  const atk: RallyAttack = { ...state.atk!, due: [...state.atk!.due] };
  const next: RallyState = { ...state, tick, aimX, paddleX, pv, atk };

  const R = RALLY_V16_BALL_R;
  const RFP = R * 256;
  const top = (RALLY_HUD_H + RALLY_WALL) * 256;
  const leftWall = RALLY_WALL * 256;
  const rightWall = (W - RALLY_WALL) * 256;
  const paddleY = (RALLY_V10_H - RALLY_PADDLE_LIFT) * 256;
  const cap = Math.trunc((RALLY_SPEED_CAP * lv.capPct) / 100);
  const bumpers = [state.bumper!, state.bumper2!].filter((_, i) => tick >= (i ? lv.bumper2S : lv.bumper1S) * TICKS_PER_SECOND);
  const strike = (kind: number, x: number) => {
    next.placeAt = tick;
    next.placeKind = kind;
    next.placeX = Math.trunc(x / 256);
  };
  const over = (x: number, left: number, w: number) => x + RFP >= left * 256 && x - RFP <= (left + w) * 256;

  /** A returned gold ball at the far wall: a finish, a setup, or nothing. */
  const farWall = (ball: RallyBall) => {
    if (ball.ret !== 1) return;
    const finishing = ball.fin === 1;
    if (finishing) {
      // rallyRev 18: the chance stays lit until it scores.
      const hit = over(ball.x, atk.difficult, lv.difficultW) || over(ball.x, atk.standard, lv.standardW);
      if (atk.rev && !hit) {
        ball.fin = 0;
        atk.missed += 1;
        strike(RALLY_KIND_MISSED, ball.x);
        return;
      }
      ball.lit = 0;
      ball.fin = 0;
      atk.stale = 1;
      if (over(ball.x, atk.difficult, lv.difficultW)) {
        atk.difficults += 1;
        strike(RALLY_KIND_DIFFICULT, ball.x);
        return;
      }
      if (over(ball.x, atk.standard, lv.standardW)) {
        atk.standards += 1;
        strike(RALLY_KIND_STANDARD, ball.x);
        return;
      }
      atk.missed += 1;
      strike(RALLY_KIND_MISSED, ball.x);
    }
    const pad = state.spots!.find((left) => over(ball.x, left, RALLY_TARGET_W));
    if (pad !== undefined) {
      atk.setups += 1;
      next.targetHits = (next.targetHits ?? 0) + 1;
      next.struckTick = tick;
      next.struckLeft = pad;
      ball.lit = 1;
      strike(RALLY_KIND_SETUP, ball.x);
    }
  };

  /** One ball for a tick, moved in place; false once it has fallen off the near end. */
  const move = (b: RallyBall, gold: boolean): boolean => {
    let spin = b.spin ?? 0;
    if (spin !== 0) {
      const speed = isqrt(b.vx * b.vx + b.vy * b.vy);
      const out = setLength(b.vx + Math.trunc((spin * speed) / (16 * RALLY_SPEED_START)), b.vy, speed);
      if (Math.abs(out.vy) < Math.trunc((speed * RALLY_V11_STEEP) / 256) && Math.abs(out.vy) < Math.abs(b.vy)) spin = 0;
      else {
        b.vx = out.vx;
        b.vy = out.vy;
        const wear = Math.max(1, Math.trunc(Math.abs(spin) / RALLY_V11_SPIN_DECAY));
        spin = spin > 0 ? spin - wear : spin + wear;
        if (Math.abs(spin) < RALLY_V11_SPIN_END) spin = 0;
      }
    }
    for (let sub = 0; sub < 4; sub++) {
      b.x += sub === 3 ? b.vx - 3 * Math.trunc(b.vx / 4) : Math.trunc(b.vx / 4);
      if (b.x - RFP < leftWall || b.x + RFP > rightWall) {
        b.x = b.x - RFP < leftWall ? leftWall + RFP : rightWall - RFP;
        b.vx = -b.vx;
        spin = -spin;
      }
      b.y += sub === 3 ? b.vy - 3 * Math.trunc(b.vy / 4) : Math.trunc(b.vy / 4);
      if (b.y - RFP < top && b.vy < 0) {
        b.y = top + RFP;
        b.vy = -b.vy;
        spin = 0;
        if (gold) farWall(b);
        b.ret = 0;
      }
      for (const [i, bumper] of bumpers.entries()) {
        const dx = b.x - bumper.x * 256;
        const dy = b.y - bumper.y * 256;
        const reach = (RALLY_BUMPER_R + R) * 256;
        if (Math.abs(dx) >= reach || Math.abs(dy) >= reach) continue;
        const d = isqrt(dx * dx + dy * dy);
        if (d >= reach) continue;
        // A dead-centre hit would bounce between the bumper and the wall for ever: it leaves towards the court's middle.
        const lean = Math.abs(dx) * 32 < d ? (bumper.x < W / 2 ? 32 : -32) : 0;
        const nx = d > 0 ? Math.trunc((dx * 1024) / d) + lean : lean;
        const ny = d > 0 ? Math.trunc((dy * 1024) / d) : -1024;
        b.x = bumper.x * 256 + Math.trunc((nx * reach) / 1024);
        b.y = bumper.y * 256 + Math.trunc((ny * reach) / 1024);
        const vn = Math.trunc((b.vx * nx + b.vy * ny) / 1024);
        if (vn < 0) {
          const speed = isqrt(b.vx * b.vx + b.vy * b.vy);
          const out = steep(b.vx - Math.trunc((2 * vn * nx) / 1024), b.vy - Math.trunc((2 * vn * ny) / 1024), speed);
          b.vx = out.vx;
          b.vy = out.vy;
          next.bounces = (next.bounces ?? 0) + 1;
          next.bumped = i;
        }
      }
      if (b.vy > 0 && b.y + RFP >= paddleY && b.y < paddleY + 4 * 256) {
        const offset = b.x - paddleX * 256;
        if (Math.abs(offset) <= (half + R) * 256) {
          if (gold) next.goldHits += 1;
          else next.hits += 1;
          next.speed = Math.min(cap, Math.trunc((next.speed * T.growPct) / 100));
          const speed = next.speed;
          // The contact point alone sets the angle.
          const vx = Math.trunc((clampInt(offset, -half * 256, half * 256) * speed * T.steer) / (half * 65536));
          b.vx = vx;
          b.vy = -isqrt(speed * speed - vx * vx);
          b.y = paddleY - RFP;
          // A swipe sends the ball off its way and curves it back (rallyRev 12's spin).
          spin = rallyCurveSpinFrom(pv);
          if (spin !== 0) {
            const kicked = steep(b.vx + Math.trunc((spin * RALLY_V12_KICK_NUM) / RALLY_V12_KICK_DEN), b.vy, speed);
            b.vx = kicked.vx;
            b.vy = kicked.vy;
            spin = -spin;
          }
          b.spun = spin !== 0 ? 1 : 0;
          if (b.fin === 1) {
            // A finishing return that a bumper sent back never reached the wall: the chance is spent.
            atk.missed += 1;
            if (!atk.rev) {
              b.fin = 0;
              b.lit = 0;
              atk.stale = 1;
            }
          } else if (b.lit === 1) b.fin = 1;
          b.ret = 1;
        }
      }
      if (b.y - RFP > RALLY_V10_H * 256) return false;
    }
    b.spin = spin;
    if (spin === 0) b.spun = 0;
    return true;
  };

  // Gold balls: those in play move, those due arrive at the far wall.
  const golds: RallyBall[] = [];
  for (const g of state.golds) {
    const ball = { ...g };
    if (move(ball, true)) golds.push(ball);
    else {
      atk.due[g.id!] = tick + T.goldBackTicks;
      if (g.lit) atk.stale = 1;
    }
  }
  atk.due.forEach((at, id) => {
    if (at !== tick) return;
    const spot = rngBelow(atk.goldRng, W - 2 * (RALLY_WALL + R));
    const lean = rngBelow(spot.state, 2 * T.goldLean + 1);
    atk.goldRng = lean.state;
    atk.due[id] = 0;
    const vx = Math.trunc((next.speed * (lean.value - T.goldLean)) / 256);
    golds.push({ x: (RALLY_WALL + R + spot.value) * 256, y: top + RFP, vx, vy: isqrt(next.speed * next.speed - vx * vx), spin: 0, spun: 0, ret: 0, lit: 0, fin: 0, id });
  });
  next.golds = golds;

  // Blue: waiting at the serve spot, served, or in play.
  if ((state.relaunch ?? 0) > tick) {
    // Still waiting.
  } else if ((state.relaunch ?? 0) > 0) {
    const lean = rngBelow(atk.serveRng, 2 * T.goldLean + 1);
    atk.serveRng = lean.state;
    next.vx = Math.trunc((next.speed * (lean.value - T.goldLean)) / 256);
    next.vy = -isqrt(next.speed * next.speed - next.vx * next.vx);
    next.relaunch = 0;
  } else {
    const blue: RallyBall = { x: state.x, y: state.y, vx: state.vx, vy: state.vy, spin: state.spin ?? 0, spun: state.spun ?? 0, ret: state.ret ?? 0 };
    const kept = move(blue, false);
    Object.assign(next, { x: blue.x, y: blue.y, vx: blue.vx, vy: blue.vy, spin: blue.spin, spun: blue.spun, ret: blue.ret });
    if (!kept) {
      next.lives = (state.lives ?? 0) - 1;
      next.lostAt = tick;
      // Losing blue puts out every lit chance.
      if (golds.some((g) => g.lit)) atk.stale = 1;
      for (const g of golds) g.lit = g.fin = 0;
      if (next.lives <= 0) next.dead = true;
      else Object.assign(next, { relaunch: tick + T.blueBackTicks, x: Math.trunc(W / 2) * 256, y: RALLY_V13_SERVE_Y * 256, vx: 0, vy: 0, spin: 0, spun: 0, ret: 0 });
    }
  }

  // The wall is dealt again once an attack is over and no gold ball is aimed at it.
  if (atk.stale && !golds.some((g) => g.ret === 1 || g.lit === 1)) {
    const wall = layWall(atk);
    Object.assign(atk, { standard: wall.standard, difficult: wall.difficult, wallRng: wall.wallRng, stale: 0 });
    next.spots = wall.spots;
  }
  if (!next.dead && total(next) >= 200) atk.doneAt = tick;
  if (rallyAttackOver(next)) next.endedTick = tick;
  return next;
}

const games = new Map<string, ArcadeGame<RallyState, ArcadeInputEvent | null>>();
/** rallyRev 17 at a level, on the older game's canvas and input range. */
export function rallyAttackFor(base: ArcadeGame<RallyState, ArcadeInputEvent | null>, level: Level = "normal", rev: number = RALLY_REV_ATTACK): ArcadeGame<RallyState, ArcadeInputEvent | null> {
  const key = `${rev}:${level}`;
  let game = games.get(key);
  if (!game) {
    game = { ...base, init: (seed) => attackInit(seed, level, rev), step: bandStep(stepAttack), isOver: rallyAttackOver, score: (state) => stdScore(rallyAttackParts(state)!, Boolean(state.acted)) };
    games.set(key, game);
  }
  return game;
}

/** The numbers a rallyRev 17 checkpoint adds. */
export function rallyAttackSums(state: RallyState): number[] {
  const a = state.atk!;
  return [
    a.setups, a.standards, a.difficults, a.missed, a.standard, a.difficult, a.wallRng, a.goldRng, a.serveRng, a.stale, a.doneAt, ...a.due, ...state.spots!, state.lives ?? 0,
    ...state.golds.flatMap((g) => [g.x, g.y, g.vx, g.vy, g.spin ?? 0, (g.ret ?? 0) + 2 * (g.lit ?? 0) + 4 * (g.fin ?? 0)]),
  ];
}
