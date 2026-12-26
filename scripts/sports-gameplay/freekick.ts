/** Top Bins, freekickRev 9 (docs/gameplay/games/freekick.md). */
import { freekickCheckpoint, freekickGameFor, freekickStdParts, FREEKICK_CHECKPOINT_INTERVAL, FREEKICK_CHECKPOINT_KEYS } from "../../src/lib/arcade/freekick";
import {
  FK8_AIM, FK8_FLIGHT, FK8_INPUT_MODE, FK8_INPUT_SHOT, FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_UNTAKEN, FK8_OUT_WALL, FK8_RUN_TICKS, FK8_SQUARE, FK8_WALL_H, FK8_WALL_SPACING,
  FK9_LEVEL_SETTINGS, FREEKICK_REV_8, FREEKICK_REV_9, FREEKICK_V9_STD_SPEC, fk8Hoop, fk8Init, fk8KeeperStart, fk8MeetTick, fk8Plan, fk8Resolve, fk8Score, fk8Shot, fk8Step, type Fk8State,
} from "../../src/lib/arcade/freekickV8";
import { FK8_MAN_W, FK8_RUNNER_H, fk8PlayerBox, fk8Pose, fk8RunnerSpot, fk8WallMen } from "../../src/lib/arcade/freekickV8.renderer";
import { FK8_H, FK8_W, fk8Camera, fk8Px, fk8PxPerMetre } from "../../src/lib/arcade/freekickV8.view";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import * as dealt from "../../src/lib/duel/freekickDealV9.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import { fk9Plan, fk9Play } from "./freekick-oracle";
import { LEVELS, REACT_TICKS, type GameplayProof } from "./proof";

const shotEvent = (t: number, a: number, b: number, c: number, d = 1000): ArcadeInputEvent => ({ t, k: FK8_INPUT_SHOT, a, b, c, d });
const step = (s: Fk8State, to: number, e: ArcadeInputEvent | null = null): Fk8State => {
  let n = s;
  while (n.tick < to) n = fk8Step(n, e && e.t === n.tick + 1 ? e : null);
  return n;
};
type Box = { left: number; top: number; right: number; bottom: number };
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

export const proof: GameplayProof = {
  type: "freekick",
  field: "freekickRev",
  rev: FREEKICK_REV_9,
  spec: FREEKICK_V9_STD_SPEC,
  game: (level) => freekickGameFor(FREEKICK_REV_9, level) as never,
  checkpoint: freekickCheckpoint,
  keys: FREEKICK_CHECKPOINT_KEYS,
  interval: FREEKICK_CHECKPOINT_INTERVAL,
  parts: freekickStdParts,
  puzzle: (level, seed) => ({ type: "freekick", seed, freekickRev: FREEKICK_REV_9, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const plan = fk9Plan(seed, level);
    return plan ? fk9Play(seed, level, plan, REACT_TICKS).events : null;
  },
  seeds: (level) => dealt.FREEKICK_DEAL[level],
  dealFile: "src/lib/duel/freekickDealV9.server.ts",
  dealName: "freekick",
  laterPin: "sportsPreControls",
  candidates: 160,
  rules(ok) {
    const L = FK9_LEVEL_SETTINGS;
    ok(L.easy.wall === 3 && L.easy.reads === 0 && !L.easy.late && L.easy.wind === 0 && !L.easy.defender && L.easy.window > L.normal.window && L.easy.speed < L.normal.speed && L.easy.react > L.normal.react, "easy: three defenders, forgiving timing, a slower keeper who doesn't read, and nothing else in the way");
    ok(L.normal.reads > 0 && L.normal.wind > 0 && L.normal.late && L.normal.defender, "normal: the keeper adapts, the wind blows, a wall jumps late and a defender closes the runner");
    ok(LEVELS.every((l, i) => i === 0 || (L[l].across! > L[LEVELS[i - 1]!].across! && L[l].far > L[LEVELS[i - 1]!].far)), "each level takes its kicks from wider and further out than the one before");
    ok(L.hard.feint && L.expert.feint, "hard and expert: the keeper feints");

    for (const level of LEVELS) {
      const seed = dealt.FREEKICK_DEAL[level][0]!;
      const plan = fk9Plan(seed, level)!;
      const kicks = fk8Plan(seed, level, FREEKICK_REV_9).kicks;
      ok(kicks.length === FK8_KICKS && kicks.every((k) => k.both === true && fk8Hoop(k, -1).x === -fk8Hoop(k, 1).x && fk8Hoop(k, -1).y === fk8Hoop(k, 1).y && fk8Hoop(k, 1).r === L[level].hoopR), `${level}: ten kicks, a target of one size in each upper corner on every one`);
      // Two seconds to think before every kick still leaves half the clock.
      const slow = fk9Play(seed, level, plan, 120).state;
      ok(fk8Score(slow) === 200 && slow.tick < FK8_RUN_TICKS / 1.5, `${level}: the flawless run fits in ${Math.ceil(slow.tick / 60)} of the 90 seconds with two to think at each kick`);
      const missed = fk9Play(seed, level, plan.map((p, i) => (i === 4 ? { mode: 0 as const, a: 440, b: 200, c: 60 } : p)), 0).state;
      ok(missed.goals === 9 && fk8Score(missed) === 9 * 16 + 10 * Math.min(4, missed.targets), `${level}: one kick wide costs its own goal and nothing for the run it broke`);
    }

    // Built tallies.
    const seed = dealt.FREEKICK_DEAL.normal[0]!;
    const base = fk8Init(seed, "normal", FREEKICK_REV_9);
    const at = (over: Partial<Fk8State>) => fk8Score({ ...base, acted: 1, ...over });
    ok(Array.from({ length: 11 }, (_, g) => at({ goals: g, units: g })).every((p, g) => p === (g ? 16 * g : 1)) && at({ goals: 10 }) === 160, "a goal is 16, up to 160");
    ok(at({ goals: 10, targets: 3 }) === 190 && at({ goals: 10, targets: 4 }) === 200 && at({ goals: 10, targets: 9 }) === 200, "a top corner adds 10, the first four only");
    ok(at({ goals: 6, targets: 1, curled: 4, passGoals: 5, best: 6 }) === at({ goals: 6, targets: 1 }), "nothing for how a goal was struck or for goals in a row");

    // Both corners pay on the same kick, whichever is aimed at.
    const kick = fk8Plan(seed, "easy", FREEKICK_REV_9).kicks[0]!;
    const both = [-1, 1].map((side) => {
      const h = fk8Hoop(kick, side);
      for (const c of [-220, -160, -110, -60, 60, 110, 160, 220]) for (let b = 150; b <= 225; b += 5) {
        const r = fk8Resolve(kick, "easy", fk8Shot(kick, "easy", kick.bx, kick.bz, Math.trunc(h.x / 10), b, c, 1000, false, FREEKICK_REV_9), [], FREEKICK_REV_9);
        if (r.out === FK8_OUT_GOAL && r.hoop) return true;
      }
      return false;
    });
    ok(both[0] === true && both[1] === true, "either upper corner pays on the same kick");

    // The keeper reads shots, not only goals: a save to one side moves him there for the next kick; the wall's block doesn't.
    const lean = FK9_LEVEL_SETTINGS.normal.lean;
    const outcome = (want: number): Fk8State | null => {
      for (let a = -330; a <= 330; a += 15) for (const c of [0, -110, 110]) for (const b of [30, 100, 150]) {
        const s = step(base, 41 + REACT_TICKS + 110, shotEvent(41 + REACT_TICKS, a, b, c));
        if (s.outs[0] === want) return s;
      }
      return null;
    };
    const saved = outcome(FK8_OUT_SAVED);
    const blocked = outcome(FK8_OUT_WALL);
    ok(!!saved && saved.goals === 0 && fk8KeeperStart("normal", saved.sides, FREEKICK_REV_9) === Math.sign(saved.at[0]!) * lean, "a saved shot moves the keeper to its side for the next kick");
    ok(!!blocked && blocked.sides.length === 0, "a shot into the wall tells him nothing");

    // Time: a kick already struck is played out; one not struck is untaken.
    const idx = 0;
    const goalLine = fk9Plan(seed, "normal")![idx]!;
    ok(goalLine.mode === 0, "the sample's first kick is a direct one");
    const late = { ...base, k: idx, phase: FK8_AIM, tick: FK8_RUN_TICKS - 10, phaseTick: FK8_RUN_TICKS - 60 };
    const struck = step(late, FK8_RUN_TICKS, shotEvent(FK8_RUN_TICKS - 5, goalLine.a, goalLine.b, goalLine.c));
    const judged = fk8Resolve(fk8Plan(seed, "normal", FREEKICK_REV_9).kicks[idx]!, "normal", struck.shot!, [], FREEKICK_REV_9);
    ok(struck.outs[idx] === judged.out && struck.goals === (judged.out === FK8_OUT_GOAL ? 1 : 0), "a kick struck before time counts as it would have");
    ok(step(late, FK8_RUN_TICKS).outs[idx] === FK8_OUT_UNTAKEN, "a kick not struck by then is untaken");
    const before = { ...fk8Init(seed, "normal", FREEKICK_REV_8), k: 0, phase: FK8_AIM, tick: FK8_RUN_TICKS - 10, phaseTick: FK8_RUN_TICKS - 60 };
    ok(step(before, FK8_RUN_TICKS, shotEvent(FK8_RUN_TICKS - 5, 0, 30, 0)).outs[0] === FK8_OUT_UNTAKEN, "freekickRev 8's clock is as it was");

    // The short pass: inside the window the strike is judged; outside it he has gone.
    for (const level of LEVELS) {
      const s0 = fk8Init(dealt.FREEKICK_DEAL[level][0]!, level, FREEKICK_REV_9);
      const meet = 60 + FK8_SQUARE + L[level].ring;
      const play = (t: number) => {
        let s = step(s0, 60, { t: 60, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 });
        ok(fk8MeetTick(s) === meet, `${level}: he meets the ring ${FK8_SQUARE + L[level].ring} ticks after the pass`);
        s = step(s, t, shotEvent(t, 300, 30, 0));
        return s.phase === FK8_FLIGHT ? s.res!.out : s.outs[0]!;
      };
      ok(play(meet - L[level].window) !== 7 && play(meet + L[level].window) !== 7 && play(meet - L[level].window - 1) === 7 && play(meet + L[level].window + 1) === 7, `${level}: the strike counts within ${L[level].window} ticks either side of the ring, the same for everyone`);
    }

    // The bounds rule and the view, on every dealt kick: the wall, the goal on the screen, and the runner clear of the wall.
    let wall = 0;
    let off = 0;
    let covered = 0;
    let unseen = 0;
    for (const level of LEVELS) for (const s1 of dealt.FREEKICK_DEAL[level]) {
      const s0 = fk8Init(s1, level, FREEKICK_REV_9);
      fk8Plan(s1, level, FREEKICK_REV_9).kicks.forEach((k, i) => {
        const aim: Fk8State = { ...s0, k: i, phase: FK8_AIM, phaseTick: 1000, tick: 1000 };
        const cam = fk8Camera(aim, FK8_H);
        const boxes = fk8WallMen(k).map((m) => fk8PlayerBox(cam, m.x, m.z, 0, FK8_MAN_W, FK8_WALL_H));
        const half = Math.trunc(((k.wallN - 1) * FK8_WALL_SPACING) / 2) + 260;
        const ends = [-half, half].map((o) => fk8Px(cam, k.wx + Math.trunc((o * k.ux) / 1000), FK8_WALL_H / 2, k.wz + Math.trunc((o * k.uz) / 1000)).x);
        wall = Math.max(wall, Math.abs(Math.min(...boxes.map((b) => b.left)) - Math.min(...ends)), Math.abs(Math.max(...boxes.map((b) => b.right)) - Math.max(...ends)));
        for (const side of [-1, 1]) {
          const h = fk8Hoop(k, side);
          const p = fk8Px(cam, h.x, h.y, 0);
          const r = (h.r / 1000) * fk8PxPerMetre(cam, h.x, h.y, 0);
          if (p.x - r < 0 || p.x + r > FK8_W || p.y - r < 0) off++;
        }
        const pass: Fk8State = { ...aim, mode: 1, passAt: 1000 };
        for (let t = 1000; t <= fk8MeetTick(pass) + L[level].window; t += 2) {
          const s: Fk8State = { ...pass, tick: t };
          const pcam = fk8Camera(s, FK8_H);
          const spot = fk8RunnerSpot(s);
          const runner = fk8PlayerBox(pcam, spot.x, spot.z, 0, FK8_MAN_W, FK8_RUNNER_H);
          if (fk8WallMen(k).some((m) => overlap(runner, fk8PlayerBox(pcam, m.x, m.z, 0, FK8_MAN_W, FK8_WALL_H)))) {
            covered++;
            break;
          }
          if (L[level].defender && !fk8Pose(s).defender) unseen++;
        }
      });
    }
    ok(wall <= 2, `the wall's drawn ends sit ${wall.toFixed(2)} px off the sim's (2 at the most)`);
    ok(off === 0, `both corner targets are on the screen on every dealt kick (${off} cut off)`);
    ok(covered === 0, `the runner never covers a wall man (${covered} kicks)`);
    ok(unseen === 0, "the defender who closes the runner is shown");
  },
};
