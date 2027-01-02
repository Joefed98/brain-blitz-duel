/** Ringer, alleyRollRev 5 (docs/arcade-standard/alleyroll.md "alleyRollRev 5"): the throw you can judge. */
import {
  AR2_POCKETS, AR2_POCKET_R, AR2_VMIN, AR_BALL_R, AR_CHECKPOINT_INTERVAL, AR_CHECKPOINT_KEYS, AR_FLY, AR_INPUT_ROLL, AR_RELEASE_MAX, AR_ROLL, AR_RUN_TICKS, AR_SHOW,
  AR_WAIT, alleyRollGameFor, alleyRollStdParts, arCheckpoint, type ArBall, type ArState,
} from "../../src/lib/arcade/alleyroll";
import { ringer5Power, ringer5Speed, ringer5SpeedFor, ringer5Spin, ringer5SwipeInput } from "../../src/lib/arcade/alleyrollSwipe";
import {
  ALLEYROLL_REV_FEEL, ALLEYROLL_REV_SUM, AR3_F_BANK, AR4_LEVELS, AR5_BACK_TICKS, AR5_HOLD_TICKS, AR5_SHOW_TICKS, AR5_STD_SPEC, AR5_VMAX, arInitV3, ar3Cups, stepV3, type Ar3State,
} from "../../src/lib/arcade/ringer3";
import { r3NewView } from "../../src/lib/arcade/ringer3.renderer";
import { ar5Landing, ar5Lead } from "../../src/lib/arcade/ringerAim";
import { rl5Aim, rl5Follow, rl5Frame, rl5Takes } from "../../src/lib/arcade/ringerFeel.renderer";
import { rlAt, rlBall, rlBoard, rlCup, rlFrame, rlReleaseAt } from "../../src/lib/arcade/ringerLook.renderer";
import * as dealt from "../../src/lib/duel/alleyrollDealV5.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import { ringer3OracleEvents } from "../ringer3-oracle";
import { LEVELS, type GameplayProof } from "../sports-gameplay/proof";

const REV = ALLEYROLL_REV_FEEL;
const ball = (points: number, f = 0): ArBall => ({ release: 0, points, x: 0, y: 0, f });
const score = (pts: number[]) => alleyRollGameFor(REV, "normal").score({ ...arInitV3(1, "normal", REV), acted: 1, ended: 1, balls: pts.map((p) => ball(p)) } as ArState);
const roll = (a: number, b: number, c: number, d = 0) => ({ t: 1, k: AR_INPUT_ROLL, a, b, c, d });
const SIZES = [{ width: 390, height: 844, foot: 0 }, { width: 375, height: 667, foot: 0 }, { width: 390, height: 844, foot: 34 }, { width: 430, height: 932, foot: 34 }, { width: 360, height: 640, foot: 0 }];

export const proof: GameplayProof = {
  type: "alleyroll",
  field: "alleyRollRev",
  rev: REV,
  spec: AR5_STD_SPEC,
  game: (level) => alleyRollGameFor(REV, level),
  checkpoint: arCheckpoint,
  keys: AR_CHECKPOINT_KEYS,
  interval: AR_CHECKPOINT_INTERVAL,
  parts: alleyRollStdParts,
  puzzle: (level, seed) => ({ type: "alleyroll", seed, alleyRollRev: REV, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => ringer3OracleEvents(seed, level, REV),
  seeds: (level) => dealt.ALLEYROLL5_DEAL[level],
  dealFile: "src/lib/duel/alleyrollDealV5.server.ts",
  dealName: "alleyroll5",
  candidates: 200,
  levels: AR4_LEVELS,
  rules(ok) {
    ok(score([24, 24, 24, 24, 24, 20, 20, 20, 20]) === 200 && score(Array.from({ length: 9 }, () => 24)) === 200 && score([2, 4, 6, 8, 10, 12]) === 42, "rev 4's values, summed and held to 200");
    // The same throw, from the same state, lands in the same place for the same points on rev 4 and rev 5.
    let same = true;
    for (let n = 0; n < 80; n++) {
      const level = LEVELS[n % 4]!;
      const run = (rev: number) => {
        let s = stepV3({ ...arInitV3(n * 31 + 7, level, rev), tick: 40 + n }, roll(((n * 37) % 160) - 80, ((n * 101) % 900) - 450, 2700 + ((n * 61) % 700), (n % 13) - 6));
        while (s.phase !== AR_SHOW) s = stepV3(s, null);
        return JSON.stringify([s.tick, s.balls]);
      };
      if (run(ALLEYROLL_REV_SUM) !== run(REV)) same = false;
    }
    ok(same, "the lane, the board and the flight are rev 4's: 80 throws land alike");
    // The hold and the kept swipe.
    const landed = (rev: number) => {
      let s = stepV3(arInitV3(3, "easy", rev), roll(0, 0, 3100));
      while (s.phase !== AR_SHOW) s = stepV3(s, null);
      return s;
    };
    const until = (s: Ar3State) => { const from = s.tick; while (s.phase === AR_SHOW) s = stepV3(s, null); return s.tick - from; };
    ok(until(landed(REV)) === AR5_SHOW_TICKS && until(landed(ALLEYROLL_REV_SUM)) === 40, `a landed ball holds ${AR5_HOLD_TICKS} ticks and the lane is back ${AR5_BACK_TICKS} later (rev 4: 40)`);
    let s = landed(REV);
    const soon = stepV3(s, roll(10, 0, 3000));
    ok(soon.rejects === 1 && !soon.next, "a swipe during the hold is not a throw");
    while (s.tick - s.phaseTick < AR5_HOLD_TICKS + 4) s = stepV3(s, null);
    s = stepV3(s, roll(20, 100, 3050, 2));
    ok(s.phase === AR_SHOW && s.rejects === 0 && s.next?.a === 20, "a swipe while the camera comes back is kept");
    while (s.phase === AR_SHOW) s = stepV3(s, null);
    let live = landed(REV);
    while (live.phase === AR_SHOW) live = stepV3(live, null);
    ok(s.phase === AR_ROLL && s.balls.length === 2 && s.balls[1]!.release === 20 && !s.next && s.phaseTick === live.phaseTick, "and rolls on the tick the ball is live");
    let ran = arInitV3(3, "easy", REV);
    while (ran.tick < AR_RUN_TICKS - 40) ran = stepV3(ran, null);
    ran = stepV3(ran, roll(0, 0, 3000));
    while (!ran.ended) ran = stepV3(ran, null);
    ok(ran.ended === 2 && ran.phase !== AR_FLY && ran.balls[0]!.y > 0, "a ball rolled before the clock runs out still lands and counts");

    // The swipe.
    let back = 0;
    let up = true;
    for (let c = AR2_VMIN; c <= AR5_VMAX; c += 7) back = Math.max(back, Math.abs(ringer5Power(ringer5SpeedFor(c)) - c));
    for (let v = 0; v < 5; v += 0.01) if (ringer5Power(v + 0.01) < ringer5Power(v) || ringer5Power(v) < AR2_VMIN || ringer5Power(v) > AR5_VMAX) up = false;
    ok(back <= 1 && up, "a faster swipe never rolls softer, and every power has its swipe");
    const steady = Array.from({ length: 12 }, (_, i) => ({ x: 200, y: 700 - i * 30, at: i * 16 }));
    const lifted = [...steady, { x: 200, y: 366, at: 192 }, { x: 200, y: 364, at: 208 }];
    ok(Math.abs(ringer5Speed(steady) - 30 / 16) < 0.01 && Math.abs(ringer5Speed(lifted) - 30 / 16) < 0.2, "a finger that slows as it lifts keeps the speed it swiped at");
    const arc = (turn: number) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return { x: 200 - 4 * u * (1 - u) * (turn / 4) * 260, y: 700 - 260 * u }; });
    ok([-0.2, -0.1, 0, 0.1, 0.2].every((t) => ringer5Spin(arc(t)) === 0) && ringer5Spin(arc(0.5)) > 0 && ringer5Spin(arc(-0.5)) < 0 && ringer5Spin(arc(0.9)) === 6, "a wobble is straight, a bend right spins right, a full curve spins in full");
    const q = ringer5SwipeInput(12, arc(0), 1.6)!;
    ok(q.a === 12 && q.b === 0 && q.d === 0 && ringer5SwipeInput(0, [{ x: 0, y: 0 }, { x: 40, y: -4 }], 1) === null, "a straight swipe rolls straight from where it began; a sideways one is no throw");

    // The camera: still while a ball waits, one path with no jump, the ball and its landing in view, the state untouched.
    let still = true;
    let jump = 0;
    let out = 0;
    let pure = true;
    let near = 9;
    let told = true;
    for (const [n, level] of LEVELS.entries()) {
      const seed = dealt.ALLEYROLL5_DEAL[level][0]!;
      const at = new Map(ringer3OracleEvents(seed, level, REV)!.map((e) => [e.t, e]));
      const size = SIZES[n]!;
      for (const three of [true, false]) {
        const home = JSON.stringify(rl5Aim(size, three));
        let x = arInitV3(seed, level, REV);
        let was = 0;
        let promised: ReturnType<typeof ar5Landing> = null;
        while (!x.ended) {
          x = stepV3(x, at.get(x.tick + 1) ?? null);
          if (x.ended) break;
          const before = JSON.stringify(x);
          const f = rl5Frame(x, size, three);
          const { k } = rl5Follow(x);
          if (x.phase === AR_WAIT && JSON.stringify(f) !== home) still = false;
          jump = Math.max(jump, Math.abs(k - was));
          was = k;
          const land = ar5Landing(x);
          if (land && x.phase === AR_ROLL) promised = land;
          if (x.phase === AR_SHOW && x.tick === x.phaseTick) {
            const b = x.balls.at(-1)!;
            if (!promised || promised.x !== b.x || promised.y !== b.y || promised.points !== b.points || promised.tick !== x.tick) told = false;
          }
          const p = x.phase === AR_FLY ? rlAt(f, rlBoard(x.x / 256, x.y / 256, x.z / 256, 0.07)) : x.phase === AR_SHOW ? rlAt(f, rlBoard(x.balls.at(-1)!.x, x.balls.at(-1)!.y)) : null;
          if (p && (p.x < 8 || p.x > size.width - 8 || p.y < 8 || p.y > size.height - size.foot - 8)) out++;
          if (x.phase === AR_SHOW && x.tick - x.phaseTick === 10) {
            const r = (g: typeof f) => rlCup(g, x, 0, 254).r;
            near = Math.min(near, r(f) / r(rlFrame(size)));
          }
          if (JSON.stringify(x) !== before) pure = false;
        }
      }
    }
    ok(still, "the camera never moves while a ball waits");
    ok(jump <= 0.09, `the camera eases: at most ${(jump * 100).toFixed(1)}% of its way in a tick`);
    ok(out === 0, "the ball in the air and the place it landed are always on screen");
    ok(near >= 1.35, `the cups are drawn at least ${near.toFixed(2)} times rev 4's size as a ball drops in`);
    ok(told, "the closing ring is where the ball lands, for what it pays");
    ok(pure, "the camera and the marks change nothing in the run");
    // The touch: a finger on the lane has the ball under it, in both views, wherever the camera is.
    let slip = 0;
    let whole = true;
    for (const size of SIZES)
      for (const three of [true, false]) {
        const f = rl5Aim(size, three);
        for (const x of [-80, -30, 0, 55, 80]) {
          const b = rlBall(f, x, 40);
          slip = Math.max(slip, Math.abs((rlReleaseAt(size, b.x, b.y, f) ?? 999) - x));
          if (!rl5Takes(size, three, b.y)) whole = false;
        }
        for (const x of [-AR_RELEASE_MAX, 0, AR_RELEASE_MAX]) {
          const b = rlBall(f, x, 0);
          if (b.y + b.r > size.height - size.foot - 16 || b.x - b.r < 2 || b.x + b.r > size.width - 2) whole = false;
        }
        for (const p of AR2_POCKETS) {
          const e = rlAt(f, rlBoard(p.x + Math.sign(p.x) * (AR2_POCKET_R + AR_BALL_R) * 0.8, p.y));
          if (e.x < 0 || e.x > size.width) whole = false;
        }
      }
    ok(slip <= 1, `a finger on the lane puts the ball under it, within ${slip} of the sim's px, in 3D and 2D`);
    ok(whole, "the waiting ball stands clear of the edges and the home bar, and both pockets are on screen");
    // The gold ring: a straight ball swiped as it shows meets the gold cup.
    let hits = 0;
    let tries = 0;
    const view = r3NewView("easy", REV);
    for (let n = 0; n < 40; n++) {
      let x: Ar3State = { ...arInitV3(n * 977 + 5, "easy", REV) };
      for (let t = 0; t < 30 + n; t++) x = stepV3(x, null);
      const lead = ar5Lead(x);
      if (lead.y > 288 || Math.abs(lead.x) > 24) continue; // at the cushion, or over a speed lane
      tries++;
      for (let t = 0; t < 8; t++) x = stepV3(x, null);
      x = stepV3(x, roll(Math.round(lead.x), 0, Math.round(lead.c)));
      while (x.phase !== AR_SHOW) x = stepV3(x, null);
      if (x.balls[0]!.points === 24) hits++;
    }
    ok(tries >= 10 && hits === tries, `a straight ball at the gold ring drops in the gold cup (${hits} of ${tries})`);
    ok(view.power === undefined && ar3Cups(arInitV3(1, "easy", REV).r3, 5).length === 6 && AR3_F_BANK === 2, "a new view shows no power");
  },
};
