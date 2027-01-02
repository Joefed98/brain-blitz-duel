/** Top Bins, freekickRev 11: draw the shot from the ball (sports feel, 30 Dec 2026, docs/arcade-standard/freekick.md). */
import { freekickCheckpoint, freekickGameFor, freekickStdParts, FREEKICK_CHECKPOINT_INTERVAL, FREEKICK_CHECKPOINT_KEYS } from "../../src/lib/arcade/freekick";
import {
  FK10_LEVEL_SETTINGS, FK11_LEVEL_SETTINGS, FK8_AIM, FK8_BALL_R, FK8_FLIGHT, FK8_INPUT_FLICK, FK8_INPUT_LINE, FK8_INPUT_MODE, FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_MISTIMED, FK8_OUT_SAVED, FK8_OUT_UNTAKEN, FK8_OUT_WALL,
  FK8_RUN_TICKS, FREEKICK_REV_11, FREEKICK_V11_STD_SPEC, FREEKICK_V9_STD_SPEC, fk10Finish, fk10Pitch, fk10Tick, fk11Kick, fk8Hoop, fk8Init, fk8IsOver, fk8KeeperStart, fk8MeetTick, fk8Plan, fk8Score, fk8Step, type Fk8State,
} from "../../src/lib/arcade/freekickV8";
import { FK10_CHEST, FK10_KEEPER_Z, FK10_WALL, fk10Keeper, fk10Saves, type Fk10Fly } from "../../src/lib/arcade/freekickV10";
import { FK11_RUN, fk11Path, fk11Shot, type Fk11Line } from "../../src/lib/arcade/freekickV11";
import { fk11Preview, fk11Read, fk11Tip, type Fk11Point } from "../../src/lib/arcade/freekickV11.view";
import { FK10_LIMBS } from "../../src/lib/arcade/freekickV8.renderer";
import { fk10KeeperJoints } from "../../src/lib/arcade/freekickV10.pose";
import { FK8_H, fk8BallPx, fk8Camera, fk8Px, fk8PxPerMetre, fk8View } from "../../src/lib/arcade/freekickV8.view";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/freekickDealV11.server";
import { LEVELS, REACT_TICKS, type GameplayProof } from "../sports-gameplay/proof";
import { FK11_ROOM, fk11Plan, fk11Play, fk11Try } from "./freekick-oracle";

const drawn = (t: number, f: Fk11Line): ArcadeInputEvent => ({ t, k: FK8_INPUT_LINE, a: f.a, b: f.b, c: f.c, d: f.d });
const step = (s: Fk8State, to: number, e: ArcadeInputEvent | null = null): Fk8State => {
  let n = s;
  while (n.tick < to) n = fk8Step(n, e && e.t === n.tick + 1 ? e : null);
  return n;
};

export const proof: GameplayProof = {
  type: "freekick",
  field: "freekickRev",
  rev: FREEKICK_REV_11,
  spec: FREEKICK_V11_STD_SPEC,
  game: (level) => freekickGameFor(FREEKICK_REV_11, level) as never,
  checkpoint: freekickCheckpoint,
  keys: FREEKICK_CHECKPOINT_KEYS,
  interval: FREEKICK_CHECKPOINT_INTERVAL,
  parts: freekickStdParts,
  puzzle: (level, seed) => ({ type: "freekick", seed, freekickRev: FREEKICK_REV_11, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const plan = fk11Plan(seed, level);
    return plan ? fk11Play(seed, level, plan, REACT_TICKS).events : null;
  },
  seeds: (level) => dealt.FREEKICK11_DEAL[level],
  dealFile: "src/lib/duel/freekickDealV11.server.ts",
  dealName: "freekick11",
  candidates: 100,
  levels: Object.fromEntries(LEVELS.map((l) => [l, { ...FK11_LEVEL_SETTINGS[l], wall: [FK11_LEVEL_SETTINGS[l].wall, FK11_LEVEL_SETTINGS[l].wall] }])),
  rules(ok) {
    const L = FK11_LEVEL_SETTINGS;
    const deal = dealt.FREEKICK11_DEAL;
    ok(LEVELS.every((l, i) => i === 0 || (L[l].react < L[LEVELS[i - 1]!].react && L[l].speed > L[LEVELS[i - 1]!].speed && L[l].hoopR < L[LEVELS[i - 1]!].hoopR)), "each level's keeper goes sooner and faster, at smaller corners");
    ok(LEVELS.every((l) => JSON.stringify({ ...L[l], react: 0, speed: 0, lean: 0, stretch: undefined }) === JSON.stringify({ ...FK10_LEVEL_SETTINGS[l], react: 0, speed: 0, lean: 0 })), "walls, wind, rain, pass, corners and spots are freekickRev 10's");
    ok(JSON.stringify({ ...FREEKICK_V11_STD_SPEC, rev: 0 }) === JSON.stringify({ ...FREEKICK_V9_STD_SPEC, rev: 0 }), "scoring is freekickRev 9's");

    // The line's end is where the ball goes, from every dealt spot, bent either way, whatever its pace.
    let astray = 0;
    let slower = 0;
    let shots = 0;
    let bent = 0;
    let wrong = 0;
    let unlike = 0;
    let jumpy = 0;
    let past = 0;
    let differs = 0;
    let through = 0;
    for (const level of LEVELS) for (const seed of deal[level].slice(0, 3)) {
      fk8Plan(seed, level, FREEKICK_REV_11).kicks.forEach((k, i) => {
        const pitch = fk10Pitch(k);
        const open = { ...k, wx: 0, wz: 60_000 }; // no wall in the way
        for (const a of [-320, -150, 0, 200, 330]) for (const b of [20, 120, 215]) for (const c of [-150, 0, 150]) {
          const soft = fk11Shot(open, L[level], pitch, k.bx, k.bz, { a, b, c, d: 100 });
          const hard = fk11Shot(open, L[level], pitch, k.bx, k.bz, { a, b, c, d: 900 });
          for (const s of [soft, hard]) {
            const way = fk11Path(open, L[level], pitch, k.bx, k.bz, s.strike);
            astray = Math.max(astray, Math.abs(way.cx - a * 10), b > 45 ? Math.abs(way.cy - b * 10) : 0);
            if (b <= 45 && way.cy > 700) wrong++;
            if (c && L[level].curlPermille === 1000) {
              // Its middle stands off the straight on the bow's own side.
              const m = way.pts[Math.floor(way.pts.length / 2)]!;
              const u = 1 - m.z / k.bz;
              if (Math.sign(m.x - (k.bx + (a * 10 - k.bx) * u)) !== Math.sign(c)) wrong++;
              bent++;
            }
          }
          if (hard.strike.pace < soft.strike.pace) slower++;
          // Against the wall it was dealt: the preview is the flight, and a shot shown clear is never blocked.
          const line = { a, b, c, d: 700 };
          const shot = fk11Shot(k, L[level], pitch, k.bx, k.bz, line);
          const seen = fk11Path(k, L[level], pitch, k.bx, k.bz, shot.strike);
          const k0 = fk8KeeperStart(level, i % 2 ? [1, 1] : [-1], FREEKICK_REV_11);
          let f = fk11Kick(k, level, k.bx, k.bz, line, k0).fly;
          const end = fk10Finish(f, k, level, FREEKICK_REV_11);
          let was = fk10Keeper(L[level], k0, f.tx, f.ty, 0);
          let n = 0;
          while (!f.out) {
            f = fk10Tick(f, k, level, FREEKICK_REV_11);
            n++;
            if (!f.out && Math.hypot(f.x / 256 - seen.pts[n]!.x, f.y / 256 - seen.pts[n]!.y, f.z / 256 - seen.pts[n]!.z) > 1) unlike++;
            const now = fk10Keeper(L[level], k0, f.tx, f.ty, f.t);
            jumpy = Math.max(jumpy, (Math.hypot(now.hx - was.hx, now.hy - was.hy) - L[level].speed) | 0);
            if (Math.hypot(now.hx - k0, now.hy - FK10_CHEST) > L[level].stretch! + 2) past++;
            was = now;
          }
          shots++;
          if ((f.out === FK8_OUT_WALL) !== !!shot.blocked || (seen.out === FK10_WALL) !== !!shot.blocked) unlike++;
          if (f.out !== end.out || f.outT !== end.outT || f.cx !== end.cx) differs++;
          if (f.out === FK8_OUT_SAVED && !(fk10Saves(was, f.cx, f.cy) && Math.abs(f.z / 256 - FK10_KEEPER_Z - FK8_BALL_R) <= 1)) through++;
        }
      });
    }
    ok(astray <= 30, `the ball crosses where the line ends, soft or hard, straight or bent (at worst ${astray} mm off)`);
    ok(slower === 0, "a brisk line is never the slower shot");
    ok(wrong === 0 && bent > 0, `a bow to a side bends the ball out on that side, and a low line stays low (${bent} bent)`);
    ok(unlike === 0, `the line shown is the flight flown, tick for tick, and says when the wall stops it (${shots} shots)`);
    ok(differs === 0, "the kick played tick by tick ends exactly as it was judged");
    ok(jumpy <= 2 && past === 0, "the keeper never moves faster than his level's speed or past his stretch");
    ok(through === 0, "every save is the ball meeting the keeper's own body or gloves");

    // The body drawn is the one that saves.
    const near = (x: number, y: number, a: readonly number[], b: readonly number[]) => {
      const dx = b[0]! - a[0]!;
      const dy = b[1]! - a[1]!;
      const f = Math.max(0, Math.min(1, ((x - a[0]!) * dx + (y - a[1]!) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - a[0]! - dx * f, y - a[1]! - dy * f);
    };
    let ghostly = 0;
    let over = 0;
    for (const level of LEVELS) for (const seed of deal[level].slice(0, 5)) {
      const base = fk8Init(seed, level, FREEKICK_REV_11);
      fk8Plan(seed, level, FREEKICK_REV_11).kicks.forEach((k, i) => {
        const aim: Fk8State = { ...base, k: i, phase: FK8_AIM, phaseTick: 1000, tick: 1000 };
        const ppm = fk8PxPerMetre(fk8Camera(aim, FK8_H), 0, 1200, FK10_KEEPER_Z);
        const k0 = fk8KeeperStart(level, i % 2 ? [1, 1] : [-1], FREEKICK_REV_11);
        const free = { ...k, wx: 0, wz: 60_000 };
        for (const a of [-330, -220, -90, 60, 180, 300]) for (const b of [15, 110, 200]) for (const d of [200, 900]) {
          let f: Fk10Fly = fk11Kick(free, level, k.bx, k.bz, { a, b, c: 0, d }, k0).fly;
          let was = f;
          while (!f.out && f.z > FK10_KEEPER_Z * 256) {
            was = f;
            f = fk10Tick(f, free, level, FREEKICK_REV_11);
          }
          const saved = f.out === FK8_OUT_SAVED;
          if (!saved && f.z > FK10_KEEPER_Z * 256) continue;
          const u = saved ? 0 : (was.z - FK10_KEEPER_Z * 256) / Math.max(1, was.z - f.z);
          const x = saved ? f.cx : (was.x + (f.x - was.x) * u) / 256;
          const y = saved ? f.cy : (was.y + (f.y - was.y) * u) / 256;
          const j = fk10KeeperJoints({ ...aim, phase: FK8_FLIGHT, fly: { ...f, out: 0 }, kickTick: 1000, tick: 1000 + f.t });
          let gap = Math.min(...(["haL", "haR"] as const).map((h) => Math.hypot(x - j[h][0] * 1000, y - j[h][1] * 1000) - 90));
          gap = Math.min(gap, Math.hypot(x - j.head[0] * 1000, y - j.head[1] * 1000) - 120);
          for (const [p, q, w] of FK10_LIMBS) gap = Math.min(gap, near(x, y, j[p].map((v) => v * 1000), j[q].map((v) => v * 1000)) - w * 500);
          const px = ((gap - FK8_BALL_R) / 1000) * ppm;
          if (saved) ghostly = Math.max(ghostly, px);
          else over = Math.max(over, -px);
        }
      });
    }
    ok(ghostly <= 2, `a saved ball touches the keeper as drawn (at worst ${ghostly.toFixed(2)} px short)`);
    ok(over <= 2, `a ball that beats him clears the keeper as drawn (at worst ${over.toFixed(2)} px over him)`);

    // The hand: a finger drawn so its sight stands on a spot sends the ball to that spot, on a screen of any shape.
    let missed = 0;
    let slack = 0;
    for (const h of [440, 560, 680, 780]) for (const level of ["easy", "expert"] as const) for (const seed of deal[level].slice(0, 4)) {
      fk8View.h = h;
      const base = fk8Init(seed, level, FREEKICK_REV_11);
      fk8Plan(seed, level, FREEKICK_REV_11).kicks.forEach((k, i) => {
        const s: Fk8State = { ...base, k: i, phase: FK8_AIM, phaseTick: 1000, tick: 1000 };
        const cam = fk8Camera(s);
        const ball = fk8BallPx(s);
        const draw = (x: number, y: number, ms: number): Fk11Line | null => {
          const tip = fk11Tip(ball, fk8Px(cam, x, y, 0));
          const pts: Fk11Point[] = Array.from({ length: 21 }, (_, n) => ({ x: ball.x + ((tip.x - ball.x) * n) / 20, y: ball.y + ((tip.y - ball.y) * n) / 20, at: (n * ms) / 20 }));
          return fk11Read(s, pts);
        };
        for (const [x, y] of [[-1500, 1200], [0, 1500], [1800, 900]] as const) {
          const l = draw(x, y, 300);
          missed = Math.max(missed, l ? Math.hypot(l.a * 10 - x, l.b * 10 - y) : 9999);
          if (!l || l.c !== 0 && Math.abs(l.c) > 2) slack++;
        }
        for (const side of [-1, 1]) {
          // Anywhere in the ring drawn is a corner, to its very edge.
          const c = fk8Hoop(k, side);
          const l = draw(c.x - side * (c.r - 15), c.y, 300);
          if (!l || Math.hypot(l.a * 10 - c.x, l.b * 10 - c.y) > c.r - 110 || fk11Preview(s, l).pts.length < 2) slack++;
        }
        if (draw(1000, 1200, 160)!.d <= draw(1000, 1200, 900)!.d) slack++;
        if (fk11Read(s, [{ x: ball.x, y: ball.y, at: 0 }, { x: ball.x + 12, y: ball.y - 20, at: 80 }])) slack++;
      });
    }
    fk8View.h = FK8_H;
    ok(missed <= 25, `a line drawn to a spot in the goal goes there on any screen (at worst ${missed.toFixed(0)} mm off)`);
    ok(slack === 0, `a straight line has no bend, the whole ring is a corner, a brisk line is harder and a finger still at the ball is no shot (${slack})`);

    // The strike on its ticks.
    const seed = deal.easy[0]!;
    const s0 = step(fk8Init(seed, "easy", FREEKICK_REV_11), 60);
    ok(s0.phase === FK8_AIM, "the first kick is open");
    const line = { a: 0, b: 150, c: 0, d: 700 };
    const cued = fk8Step(s0, drawn(61, line));
    ok(cued.phase === FK8_AIM && cued.runAt === 61 && !!cued.cue, "lifting starts his run-up");
    const again = fk8Step(cued, drawn(62, { ...line, a: 300 }));
    ok(JSON.stringify(again.cue) === JSON.stringify(cued.cue), "a second line changes nothing once he runs");
    const struck = step(cued, 61 + FK11_RUN);
    ok(struck.phase === FK8_FLIGHT && struck.fly!.t === 0 && step(cued, 60 + FK11_RUN).phase === FK8_AIM, `the ball is struck ${FK11_RUN} ticks after the lift`);
    ok(fk8Step(s0, { t: 61, k: FK8_INPUT_FLICK, a: 0, b: 4000, c: 0, d: 0 }).phase === FK8_AIM, "freekickRev 10's flick does nothing here");

    // The flawless run: room to think, and the margin every line used has.
    for (const level of LEVELS) {
      const s1 = deal[level][0]!;
      const plan = fk11Plan(s1, level)!;
      const slow = fk11Play(s1, level, plan, 120).state;
      ok(fk8Score(slow) === 200 && slow.tick < FK8_RUN_TICKS, `${level}: the flawless run fits in ${Math.ceil(slow.tick / 60)} of the 90 seconds with two to think at each kick`);
      const wide = fk11Play(s1, level, plan.map((p, i) => (i === 4 ? { mode: 0 as const, a: 560, b: 100, c: 0, d: 500 } : p)), 0).state;
      ok(wide.outs[4] !== FK8_OUT_GOAL && wide.outs.length === FK8_KICKS && fk8IsOver(wide) && fk8Score(wide) === 16 * wide.goals + 10 * Math.min(4, wide.targets), `${level}: a kick wide costs its own goal`);
      const kicks = fk8Plan(s1, level, FREEKICK_REV_11).kicks;
      const sides: number[] = [];
      const room = FK11_ROOM[level].end;
      let roomy = true;
      plan.forEach((f, i) => {
        const k0 = fk8KeeperStart(level, sides, FREEKICK_REV_11);
        if (![{ ...f, a: f.a - room }, { ...f, a: f.a + room }, { ...f, b: f.b - room }, { ...f, b: f.b + room }].every((g) => fk11Try(kicks[i]!, level, g, k0).got > 0)) roomy = false;
        sides.push(fk11Try(kicks[i]!, level, f, k0).side);
      });
      ok(roomy, `${level}: every line still scores with its end ${room} cm off, any way`);
    }

    // The pass: its strike is timed, and only a line lifted in the window is struck true.
    const p0 = fk8Step(step(fk8Init(deal.normal[0]!, "normal", FREEKICK_REV_11), 60), { t: 61, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 });
    const meet = fk8MeetTick(p0);
    const on = step(p0, meet, drawn(meet, line));
    const late = step(p0, meet + L.normal.window + 2, drawn(meet + L.normal.window + 2, line));
    ok(on.phase === FK8_FLIGHT && on.kickTick === meet && on.fly!.out !== FK8_OUT_MISTIMED, "on the pass a line lifted as he meets the ball is struck then");
    ok(late.outs[0] === FK8_OUT_MISTIMED || late.fly?.out === FK8_OUT_MISTIMED || step(late, late.tick + 60).outs[0] === FK8_OUT_MISTIMED, "lifted too late it skews wide");

    // Time: a line already drawn is played out; a kick not drawn is untaken.
    const good = fk11Plan(deal.normal[0]!, "normal")![0]!;
    const last = { ...step(fk8Init(deal.normal[0]!, "normal", FREEKICK_REV_11), 60), tick: FK8_RUN_TICKS - 3, phaseTick: FK8_RUN_TICKS - 100 };
    const go = (s: Fk8State): Fk8State => {
      let n = s;
      for (let i = 0; i < 400 && !fk8IsOver(n); i++) n = fk8Step(n, null);
      return n;
    };
    const kept = go(fk8Step(last, drawn(FK8_RUN_TICKS - 2, { ...good })));
    ok(good.mode === 1 || (kept.goals === 1 && kept.outs.slice(1).every((o) => o === FK8_OUT_UNTAKEN)), "a shot drawn before time still counts, and the kicks left are untaken");
    ok(go(last).outs.every((o) => o === FK8_OUT_UNTAKEN) && fk8Score(go(last)) === 0, "no line, no kick");
  },
};
