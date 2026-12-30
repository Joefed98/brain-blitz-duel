/** Top Bins, freekickRev 10: flick through the ball (23 Dec 2026, docs/gameplay/games/freekick.md). */
import { freekickCheckpoint, freekickGameFor, freekickStdParts, FREEKICK_CHECKPOINT_INTERVAL, FREEKICK_CHECKPOINT_KEYS } from "../../src/lib/arcade/freekick";
import {
  FK10_LEVEL_SETTINGS, FK8_AIM, FK8_BALL_R, FK8_FLIGHT, FK8_INPUT_FLICK, FK8_INPUT_MODE, FK8_INPUT_RUN, FK8_INPUT_SHOT, FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_MISTIMED, FK8_OUT_SAVED, FK8_OUT_UNTAKEN,
  FK8_GOAL_H, FK8_OUT_WALL, FK8_RUN_TICKS, FK8_SQUARE, FK8_WALL_H, FK8_WALL_SPACING, fk8Hoop, FK9_LEVEL_SETTINGS, FREEKICK_REV_10, FREEKICK_V10_STD_SPEC, FREEKICK_V9_STD_SPEC, fk10Finish, fk10Kick, fk10Tick, fk8Init, fk8IsOver, fk8KeeperStart,
  fk8MeetTick, fk8Plan, fk8Score, fk8Step, type Fk8State,
} from "../../src/lib/arcade/freekickV8";
import { FK10_CHEST, FK10_KEEPER_Z, FK10_SPEED_MAX, FK10_SPEED_MIN, FK10_STRETCH, fk10Keeper, fk10Low, fk10Pace, fk10Pack, fk10Saves, fk10Side, type Fk10Fly } from "../../src/lib/arcade/freekickV10";
import { fk10Hero, fk10KeeperJoints } from "../../src/lib/arcade/freekickV10.pose";
import { FK10_LIMBS, FK8_MAN_W, fk8PlayerBox, fk8WallMen } from "../../src/lib/arcade/freekickV8.renderer";
import { FK8_H, FK8_W, fk10Direction, fk8Camera, fk8Px, fk8PxPerMetre } from "../../src/lib/arcade/freekickV8.view";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/freekickDealV10.server";
import { LEVELS, REACT_TICKS, type GameplayProof } from "../sports-gameplay/proof";
import { FK10_ROOM, fk10Plan, fk10Play, fk10Try } from "./freekick-oracle";

const flick = (t: number, a: number, b: number, low: number, d = 0, side = 0): ArcadeInputEvent => ({ t, k: FK8_INPUT_FLICK, a, b, c: fk10Pack(low, side), d });
const step = (s: Fk8State, to: number, e: ArcadeInputEvent | null = null): Fk8State => {
  let n = s;
  while (n.tick < to) n = fk8Step(n, e && e.t === n.tick + 1 ? e : null);
  return n;
};

export const proof: GameplayProof = {
  type: "freekick",
  field: "freekickRev",
  rev: FREEKICK_REV_10,
  laterPin: "sportsPreFeel",
  spec: FREEKICK_V10_STD_SPEC,
  game: (level) => freekickGameFor(FREEKICK_REV_10, level) as never,
  checkpoint: freekickCheckpoint,
  keys: FREEKICK_CHECKPOINT_KEYS,
  interval: FREEKICK_CHECKPOINT_INTERVAL,
  parts: freekickStdParts,
  puzzle: (level, seed) => ({ type: "freekick", seed, freekickRev: FREEKICK_REV_10, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const plan = fk10Plan(seed, level);
    return plan ? fk10Play(seed, level, plan, REACT_TICKS).events : null;
  },
  seeds: (level) => dealt.FREEKICK10_DEAL[level],
  dealFile: "src/lib/duel/freekickDealV10.server.ts",
  dealName: "freekick10",
  candidates: 80,
  levels: Object.fromEntries(LEVELS.map((l) => [l, { ...FK10_LEVEL_SETTINGS[l], wall: [FK10_LEVEL_SETTINGS[l].wall, FK10_LEVEL_SETTINGS[l].wall] }])),
  rules(ok) {
    const L = FK10_LEVEL_SETTINGS;
    ok(LEVELS.every((l, i) => i === 0 || (L[l].react < L[LEVELS[i - 1]!].react && L[l].speed > L[LEVELS[i - 1]!].speed && L[l].hoopR < L[LEVELS[i - 1]!].hoopR)), "each level's keeper goes sooner and faster, at smaller corners");
    ok(LEVELS.every((l) => JSON.stringify({ ...L[l], react: 0, speed: 0 }) === JSON.stringify({ ...FK9_LEVEL_SETTINGS[l], react: 0, speed: 0 })), "walls, wind, rain, pass and spots are freekickRev 9's");
    ok(JSON.stringify({ ...FREEKICK_V10_STD_SPEC, rev: 0 }) === JSON.stringify({ ...FREEKICK_V9_STD_SPEC, rev: 0 }), "scoring is freekickRev 9's");

    // The flick.
    let soft = true;
    for (let v = 1200; v * 1.1 <= 9000; v += 100) {
      const more = fk10Pace(Math.round(v * 1.1)) / fk10Pace(v);
      if (more < 1.03 || more > 1.045) soft = false;
    }
    ok(soft, "a 10% faster flick strikes 3 to 4.5% harder");
    ok([-100, -37, 0, 64, 100].every((low) => [-100, -1, 0, 88, 100].every((side) => fk10Low(fk10Pack(low, side)) === low && fk10Side(fk10Pack(low, side)) === side)), "the strike point packs and unpacks");
    const seed = dealt.FREEKICK10_DEAL.easy[0]!;
    const kick = fk8Plan(seed, "easy", FREEKICK_REV_10).kicks[0]!;
    const open = { ...kick, wx: 0, wz: 60_000, wind: 0 }; // no wall or wind in the way
    const at = (a: number, b: number, low: number, d = 0, side = 0): Fk10Fly => fk10Finish({ ...fk10Kick(open, "easy", 0, 20_000, { a, b, c: fk10Pack(low, side), d }, 0).fly, k0: -30_000, tx: -30_000 }, open, "easy");
    ok(at(1500, 4000, 0).cx > 600 && at(-1500, 4000, 0).cx < -600 && Math.abs(at(0, 4000, 0).cx) < 60, "the ball goes the way the flick points");
    ok(at(0, 4000, 100).cy > at(0, 4000, 20).cy + 400 && at(0, 4000, 20).cy > at(0, 4000, -60).cy, "struck lower it goes higher");
    ok(at(0, 7000, 0).outT < at(0, 2500, 0).outT, "a faster flick gets there sooner");
    const bent = fk10Kick(open, "easy", 0, 20_000, { a: 0, b: 4000, c: fk10Pack(60, 0), d: 200 }, 0).strike;
    ok(bent.vx > 0 && bent.spin < 0 && Math.abs(at(0, 4000, 60, 200).cx) < 700, "a flick curved out to the right starts the ball right and brings it back to the aim");
    ok(fk10Kick(open, "easy", 0, 20_000, { a: 0, b: 4000, c: fk10Pack(60, 60), d: 0 }, 0).strike.spin < 0, "struck right of centre it bends to the left");

    // The strike and the keeper, tick by tick.
    const s0 = step(fk8Init(seed, "easy", FREEKICK_REV_10), 60);
    ok(s0.phase === FK8_AIM, "the first kick is open");
    const run = fk8Step(s0, { t: 61, k: FK8_INPUT_RUN, a: 1, b: 0, c: 0, d: 0 });
    ok(run.runAt === 61 && run.phase === FK8_AIM && fk8Score(run) === 0, "the finger going down starts his run-up on its own tick and changes nothing else");
    const struck = fk8Step(run, flick(62, 0, 4000, 40));
    ok(struck.phase === FK8_FLIGHT && struck.fly!.t === 0 && struck.tick === 62, "the ball is struck on the tick the finger lifts");
    ok(fk8Step(struck, null).fly!.z < struck.fly!.z, "and is moving on the next");
    ok(fk8Step(s0, { t: 61, k: FK8_INPUT_SHOT, a: 0, b: 200, c: 0, d: 1000 }).phase === FK8_AIM, "freekickRev 9's drawn shot does nothing here");
    let same = true;
    let jumpy = 0;
    let seen = 0;
    let blind = 0;
    for (const level of LEVELS) for (const s1 of dealt.FREEKICK10_DEAL[level].slice(0, 4)) {
      const plan = fk8Plan(s1, level, FREEKICK_REV_10);
      plan.kicks.forEach((k, i) => {
        for (const a of [-1800, -900, 0, 900, 1800]) for (const low of [0, 60, 100]) {
          const k0 = fk8KeeperStart(level, i % 2 ? [1, 1] : [-1], FREEKICK_REV_10);
          let f = fk10Kick(k, level, k.bx, k.bz, { a, b: 4200, c: fk10Pack(low, 0), d: a / 12 }, k0).fly;
          const end = fk10Finish(f, k, level);
          let was = fk10Keeper(L[level], k0, f.tx, f.ty, 0);
          while (!f.out) {
            f = fk10Tick(f, k, level);
            const now = fk10Keeper(L[level], k0, f.tx, f.ty, f.t);
            jumpy = Math.max(jumpy, Math.hypot(now.hx - was.hx, now.hy - was.hy));
            if (Math.hypot(now.hx - k0, now.hy - FK10_CHEST) > FK10_STRETCH + 2) seen++;
            was = now;
          }
          if (f.out !== end.out || f.outT !== end.outT || f.cx !== end.cx) same = false;
          // A save is the ball on the body drawn that tick; a goal is one that body did not touch.
          if (f.out === FK8_OUT_SAVED && !(fk10Saves(was, f.cx, f.cy) && Math.abs(f.z / 256 - FK10_KEEPER_Z - FK8_BALL_R) <= 1)) blind++;
        }
      });
    }
    ok(same, "the kick played tick by tick ends exactly as it was judged");
    ok(jumpy <= L.expert.speed + 2 && seen === 0, `the keeper never moves faster than his level's speed (${jumpy.toFixed(0)} mm a tick) or past his stretch`);
    ok(blind === 0, "every save is the ball meeting the keeper's own body or gloves");

    // The bounds rule and the view, on dealt kicks of every level: the body drawn is the one that saves, the wall drawn
    // is the sim's, both corners are on the screen, and nothing hides the ball before it is struck.
    const near = (x: number, y: number, a: readonly number[], b: readonly number[]) => {
      const dx = b[0]! - a[0]!;
      const dy = b[1]! - a[1]!;
      const f = Math.max(0, Math.min(1, ((x - a[0]!) * dx + (y - a[1]!) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - a[0]! - dx * f, y - a[1]! - dy * f);
    };
    let through = 0;
    let ghostly = 0;
    let wall = 0;
    let off = 0;
    let hidden = 0;
    let small = 99;
    for (const level of LEVELS) for (const s1 of dealt.FREEKICK10_DEAL[level].slice(0, 10)) {
      const base = fk8Init(s1, level, FREEKICK_REV_10);
      fk8Plan(s1, level, FREEKICK_REV_10).kicks.forEach((k, i) => {
        const aim: Fk8State = { ...base, k: i, phase: FK8_AIM, phaseTick: 1000, tick: 1000 };
        const cam = fk8Camera(aim, FK8_H);
        const half = Math.trunc(((k.wallN - 1) * FK8_WALL_SPACING) / 2) + 260;
        const boxes = fk8WallMen(k).map((m) => fk8PlayerBox(cam, m.x, m.z, 0, FK8_MAN_W, FK8_WALL_H));
        const ends = [-half, half].map((o) => fk8Px(cam, k.wx + Math.trunc((o * k.ux) / 1000), FK8_WALL_H / 2, k.wz + Math.trunc((o * k.uz) / 1000)).x);
        wall = Math.max(wall, Math.abs(Math.min(...boxes.map((b) => b.left)) - Math.min(...ends)), Math.abs(Math.max(...boxes.map((b) => b.right)) - Math.max(...ends)));
        for (const side of [-1, 1]) {
          const h = fk8Hoop(k, side);
          const p = fk8Px(cam, h.x, h.y, 0);
          const r = (h.r / 1000) * fk8PxPerMetre(cam, h.x, h.y, 0);
          if (p.x - r < 0 || p.x + r > FK8_W || p.y - r < 0) off++;
        }
        const ball = fk8Px(cam, k.bx, FK8_BALL_R, k.bz);
        const ballR = (FK8_BALL_R / 1000) * fk8PxPerMetre(cam, k.bx, FK8_BALL_R, k.bz);
        small = Math.min(small, ballR);
        const hero = fk10Hero(aim);
        const onScreen = (q: readonly number[]) => fk8Px(cam, q[0]! * 1000, q[1]! * 1000, q[2]! * 1000);
        for (const [a, b, w] of FK10_LIMBS) {
          const p = onScreen(hero[a]);
          const q = onScreen(hero[b]);
          if (near(ball.x, ball.y, [p.x, p.y], [q.x, q.y]) < ballR + (w / 2) * fk8PxPerMetre(cam, hero[a][0] * 1000, hero[a][1] * 1000, hero[a][2] * 1000)) hidden++;
        }
        // Shots all over the goal: the ball against the drawn keeper as it crosses his plane.
        const ppm = fk8PxPerMetre(cam, 0, FK8_GOAL_H / 2, FK10_KEEPER_Z);
        const k0 = fk8KeeperStart(level, i % 2 ? [1, 1] : [-1], FREEKICK_REV_10);
        const free = { ...k, wx: 0, wz: 60_000 };
        for (const a of [-1900, -1200, -500, 200, 900, 1600]) for (const low of [20, 60, 90]) for (const b of [3000, 5500]) {
          let f = fk10Kick(free, level, k.bx, k.bz, { a, b, c: fk10Pack(low, 0), d: 0 }, k0).fly;
          let was = f;
          while (!f.out && f.z > FK10_KEEPER_Z * 256) (was = f), (f = fk10Tick(f, free, level));
          const saved = f.out === FK8_OUT_SAVED;
          if (!saved && f.z > FK10_KEEPER_Z * 256) continue;
          const u = saved ? 0 : (was.z - FK10_KEEPER_Z * 256) / Math.max(1, was.z - f.z);
          const x = saved ? f.cx : (was.x + (f.x - was.x) * u) / 256;
          const y = saved ? f.cy : (was.y + (f.y - was.y) * u) / 256;
          const drawn = fk10KeeperJoints({ ...aim, phase: FK8_FLIGHT, fly: { ...f, out: 0 }, kickTick: 1000, tick: 1000 + f.t });
          let gap = Math.min(...(["haL", "haR"] as const).map((h) => Math.hypot(x - drawn[h][0] * 1000, y - drawn[h][1] * 1000) - 90));
          gap = Math.min(gap, Math.hypot(x - drawn.head[0] * 1000, y - drawn.head[1] * 1000) - 120);
          for (const [p, q, w] of FK10_LIMBS) gap = Math.min(gap, near(x, y, drawn[p].map((v) => v * 1000), drawn[q].map((v) => v * 1000)) - w * 500);
          const px = ((gap - FK8_BALL_R) / 1000) * ppm;
          if (saved) ghostly = Math.max(ghostly, px);
          else through = Math.max(through, -px);
        }
      });
    }
    ok(ghostly <= 2, `a saved ball touches the keeper as drawn (at worst ${ghostly.toFixed(2)} px short)`);
    ok(through <= 2, `a ball that beats him clears the keeper as drawn (at worst ${through.toFixed(2)} px over him)`);
    ok(wall <= 2, `the wall's drawn ends sit ${wall.toFixed(2)} px off the sim's (2 at the most)`);
    ok(off === 0, `both corner targets are on the screen on every kick (${off} cut off)`);
    ok(hidden === 0, `the number 10 never covers the ball while he waits (${hidden})`);
    ok(small >= 17, `the ball is at least ${(small * 2).toFixed(0)} px across to strike`);

    // A flick points true on a screen of any shape: at a spot in an empty goal, it goes there.
    let astray = 0;
    for (const h of [440, 560, 680, 780]) for (const level of ["easy", "expert"] as const) for (const s1 of dealt.FREEKICK10_DEAL[level].slice(0, 5)) {
      const base = fk8Init(s1, level, FREEKICK_REV_10);
      fk8Plan(s1, level, FREEKICK_REV_10).kicks.forEach((k, i) => {
        const aim: Fk8State = { ...base, k: i, phase: FK8_AIM, phaseTick: 1000, tick: 1000 };
        const cam = fk8Camera(aim, h);
        const ball = fk8Px(cam, k.bx, FK8_BALL_R, k.bz);
        for (const x of [-3000, 0, 3000]) {
          const at = fk8Px(cam, x, 1400, 0);
          const a = fk10Direction(aim, at.x - ball.x, at.y - ball.y, h);
          const free = { ...k, wx: 0, wz: 60_000, wind: 0 };
          const end = fk10Finish({ ...fk10Kick(free, level, k.bx, k.bz, { a, b: 5000, c: fk10Pack(40, 0), d: 0 }, 0).fly, k0: -30_000, tx: -30_000 }, free, level);
          astray = Math.max(astray, Math.abs(end.cx - x));
        }
      });
    }
    ok(astray <= 60, `a flick at a spot in the goal goes there on any screen (at worst ${astray} mm off)`);

    // The flawless run: room to think, and the margins every flick used has.
    for (const level of LEVELS) {
      const s1 = dealt.FREEKICK10_DEAL[level][0]!;
      const plan = fk10Plan(s1, level)!;
      const slow = fk10Play(s1, level, plan, 120).state;
      ok(fk8Score(slow) === 200 && slow.tick < FK8_RUN_TICKS / 1.4, `${level}: the flawless run fits in ${Math.ceil(slow.tick / 60)} of the 90 seconds with two to think at each kick`);
      const missed = fk10Play(s1, level, plan.map((p, i) => (i === 4 ? { mode: 0 as const, a: 9000, b: 5000, low: 0, side: 0, d: 0 } : p)), 0).state;
      ok(missed.outs[4] !== FK8_OUT_GOAL && missed.outs.length === FK8_KICKS && fk8IsOver(missed) && fk8Score(missed) === 16 * missed.goals + 10 * Math.min(4, missed.targets), `${level}: a kick wide costs its own goal`);
      const kicks = fk8Plan(s1, level, FREEKICK_REV_10).kicks;
      const turn = Math.round((FK10_ROOM[level].angle * 65536) / 3600);
      const sides: number[] = [];
      let roomy = true;
      plan.forEach((f, i) => {
        const k = kicks[i]!;
        const k0 = fk8KeeperStart(level, sides, FREEKICK_REV_10);
        const pace = (n: number) => Math.round((f.b * (100 + n * FK10_ROOM[level].speed)) / 100);
        if (![{ ...f, a: f.a - turn }, { ...f, a: f.a + turn }, { ...f, b: pace(-1) }, { ...f, b: pace(1) }].every((g) => fk10Try(k, level, g, k0) > 0)) roomy = false;
        const end = fk10Finish(fk10Kick(k, level, f.mode ? k.px : k.bx, f.mode ? k.pz : k.bz, { a: f.a, b: f.b, c: fk10Pack(f.low, f.side), d: f.d }, k0).fly, k, level);
        sides.push(end.cx >= 0 ? 1 : -1);
      });
      ok(roomy, `${level}: every flick still scores ${FK10_ROOM[level].angle / 10}° or ${FK10_ROOM[level].speed}% of its speed off, either way`);
    }

    // The keeper reads shots, not only goals; the wall's block tells him nothing.
    const n0 = step(fk8Init(dealt.FREEKICK10_DEAL.normal[0]!, "normal", FREEKICK_REV_10), 60);
    const outcome = (want: number): Fk8State | null => {
      for (let a = -3000; a <= 3000; a += 150) for (const low of [100, 60, 20, -60]) for (const b of [2600, 4000, 6000]) {
        const s = step(n0, 260, flick(61, a, b, low));
        if (s.outs[0] === want) return s;
      }
      return null;
    };
    const saved = outcome(FK8_OUT_SAVED);
    const blocked = outcome(FK8_OUT_WALL);
    ok(!!saved && saved.goals === 0 && fk8KeeperStart("normal", saved.sides, FREEKICK_REV_10) === Math.sign(saved.at[0]!) * L.normal.lean, "a saved shot moves the keeper to its side for the next kick");
    ok(!!blocked && blocked.sides.length === 0, "a shot into the wall tells him nothing");

    // Time: a ball in the air is played out; a kick not struck is untaken.
    const good = fk10Plan(dealt.FREEKICK10_DEAL.normal[0]!, "normal")![0]!;
    const late: Fk8State = { ...n0, tick: FK8_RUN_TICKS - 10, phaseTick: FK8_RUN_TICKS - 60 };
    const last = step(late, FK8_RUN_TICKS, flick(FK8_RUN_TICKS - 5, good.a, good.b, good.low, good.d, good.side));
    ok(good.mode === 0 && last.outs[0] === FK8_OUT_GOAL && last.goals === 1 && fk8IsOver(last), "a ball struck before time is played out and counts");
    ok(step(late, FK8_RUN_TICKS).outs[0] === FK8_OUT_UNTAKEN, "a kick not struck by then is untaken");

    // The short pass: the flick is the timed strike.
    for (const level of LEVELS) {
      const p0 = fk8Init(dealt.FREEKICK10_DEAL[level][0]!, level, FREEKICK_REV_10);
      const meet = 60 + FK8_SQUARE + L[level].ring;
      const play = (t: number) => {
        let s = step(p0, 60, { t: 60, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 });
        ok(fk8MeetTick(s) === meet, `${level}: he meets the ring ${FK8_SQUARE + L[level].ring} ticks after the pass`);
        s = step(s, t + 200, flick(t, 1500, 4000, 0));
        return s.outs[0]!;
      };
      const w = L[level].window;
      ok(play(meet - w) !== FK8_OUT_MISTIMED && play(meet + w) !== FK8_OUT_MISTIMED && play(meet - w - 1) === FK8_OUT_MISTIMED && play(meet + w + 1) === FK8_OUT_MISTIMED, `${level}: the strike counts within ${w} ticks of his meeting the ring`);
    }
    ok(fk10Pace(0) === fk10Pace(FK10_SPEED_MIN) && fk10Pace(99_999) === fk10Pace(FK10_SPEED_MAX), "a flick's speed is held to its range");
  },
};
