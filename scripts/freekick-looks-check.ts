/**
 * freekick-looks-check (looks build, 24 Dec 2026; no browser): Top Bins' signed night stadium on freekickRev 10
 * (src/lib/three/games/freekick10View.ts, freekick10Pose.ts, freekickV8.end.ts) against the rules it must keep.
 *
 *  1. The bounds rule (CLAUDE.md rule 3), on every state of the oracle's runs: once the keeper has gone, each drawn glove
 *     sits within 2 px of the sim's own glove line at a 390-px-wide screen; a wall man's crown is the sim's 1.85 m.
 *  2. Observe only (rule 1): every pose, place and end reading leaves the state byte-identical.
 *  3. The end: 150 or more is the win, an untaken kick is the clock, and the last miss names the loss; the finish lengths
 *     are 2.5 to 4 seconds.
 *
 *   bun scripts/freekick-looks-check.ts
 */
import { FK8_AIM, FK8_FLIGHT, FK8_INPUT_FLICK, FK8_INPUT_MODE, FK8_INPUT_RUN, FK8_LEVELS, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_UNTAKEN, FK8_OUT_WIDE, FK8_WALL_H, fk8Init, fk8IsOver, fk8MeetTick, fk8Score, fk8Settings, fk8Step, type Fk8State } from "../src/lib/arcade/freekickV8";
import { fk10Pack } from "../src/lib/arcade/freekickV10";
import { fk10KeeperJoints } from "../src/lib/arcade/freekickV10.pose";
import { fk8Camera, fk8PxPerMetre } from "../src/lib/arcade/freekickV8.view";
import { fk8Outcome } from "../src/lib/arcade/freekickV8.end";
import { FREEKICK10_DEAL } from "../src/lib/duel/freekickDealV10.server";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";
import { finishLength } from "../src/lib/roundEnd/types";
import { Rig, type RigData } from "../src/lib/three/games/athleteRig";
import { FK10_GLOVE_BACK, FK10_MAN_H, fk10HeroPlaced, fk10KeeperPose, fk10WallPose } from "../src/lib/three/games/freekick10Pose";
import { FREEKICK_3D_BOUNDS, FREEKICK_3D_RIG } from "../src/lib/three/games/freekick3d.data";
import { freekickRoundEnd } from "../src/puzzles/freekickBox";
import { FK10_RUN, fk10Plan } from "./sports-controls/freekick-oracle";

let failures = 0;
const ok = (good: boolean, msg: string) => {
  if (!good) failures++;
  console.log(`${good ? "PASS" : "FAIL"} ${msg}`);
};
const keep = new Rig(FREEKICK_3D_RIG.keep as unknown as RigData);
let states = 0, gone = 0, worst = 0, where = "", moved = 0;
let last: Fk8State | null = null;
for (const level of FK8_LEVELS) {
  for (const seed of FREEKICK10_DEAL[level].slice(0, 2)) {
    const plan = fk10Plan(seed, level)!;
    let s = fk8Init(seed, level, 10), ran = -1;
    while (!fk8IsOver(s)) {
      const t = s.tick + 1, f = plan[s.k]!;
      let e: unknown = null;
      if (s.phase === FK8_AIM) {
        if (s.mode !== f.mode) e = { t, k: FK8_INPUT_MODE, a: f.mode, b: 0, c: 0, d: 0 };
        else if (s.k !== ran && (f.mode === 0 || s.tick >= fk8MeetTick(s) - FK10_RUN)) (ran = s.k), (e = { t, k: FK8_INPUT_RUN, a: 1, b: 0, c: 0, d: 0 });
        else if (s.k === ran && s.tick >= (s.runAt ?? 0) + FK10_RUN) e = { t, k: FK8_INPUT_FLICK, a: f.a, b: f.b, c: fk10Pack(f.low, f.side), d: f.d };
      }
      s = fk8Step(s, e as never);
      states++;
      const before = JSON.stringify(s);
      const pose = fk10KeeperPose(s);
      fk10HeroPlaced(s);
      fk10WallPose(s.k % 5, 0.5);
      fk8Outcome(s);
      if (JSON.stringify(s) !== before) moved++;
      const L = fk8Settings(s.level, s.freekickRev);
      if (s.phase === FK8_FLIGHT && s.fly && s.fly.t >= L.react + 5) {
        gone++;
        const j = fk10KeeperJoints(s), o = keep.solve(pose), cam = fk8Camera(s);
        for (const [side, ha] of [["L", j.haL], ["R", j.haR]] as const) {
          const w = o.pos[`wrist.${side}`]!, d = pose[`palm${side}`]![0], n = Math.hypot(...d);
          const g = [0, 1].map((i) => w[i]! + (d[i]! / n) * FK10_GLOVE_BACK);
          const px = Math.hypot(g[0]! - ha[0], g[1]! - ha[1]) * fk8PxPerMetre(cam, ha[0] * 1000, ha[1] * 1000, ha[2] * 1000);
          if (px > worst) (worst = px), (where = `${level} ${seed} kick ${s.k + 1} +${s.fly.t}`);
        }
      }
    }
    last = s;
  }
}
ok(worst <= 2 && gone > 200, `the keeper's gloves: ${gone} states in the dive, at most ${worst.toFixed(2)} px off the sim's glove line (${where})`);
const crown = Math.max(...[0, 1, 2, 3].map((i) => FREEKICK_3D_BOUNDS[`head${i}_skin`]!.max[1]!));
ok(Math.abs((crown / FK10_MAN_H) * (FK8_WALL_H / 1000) - FK8_WALL_H / 1000) < 0.06, `a wall man's crown stands at ${((crown / FK10_MAN_H) * 1.85).toFixed(3)} m of the sim's ${FK8_WALL_H / 1000}`);
ok(moved === 0, `observe only: ${states} states byte-identical after every pose, place and end reading`);

const end = last!;
const outs = (o: number[]) => ({ ...end, goals: 6, targets: 0, outs: o }) as Fk8State;
const g = FK8_OUT_GOAL;
ok(fk8Score(end) >= 150 && fk8Outcome(end).result === "win", `a run at ${fk8Score(end)} is a win`);
const causes = [
  [[g, g, g, g, g, g, FK8_OUT_WIDE, g, FK8_OUT_SAVED, g], "save"],
  [[g, g, g, g, g, g, FK8_OUT_SAVED, g, FK8_OUT_WIDE, g], "woodwork"],
  [[g, g, g, g, g, g, FK8_OUT_SAVED, FK8_OUT_UNTAKEN, FK8_OUT_UNTAKEN, FK8_OUT_UNTAKEN], "clock"],
] as const;
for (const [o, cause] of causes) {
  const r = fk8Outcome(outs([...o]));
  ok(r.result === "loss" && r.cause === cause, `the loss by ${cause} reads as ${r.result === "loss" ? r.cause : "a win"}`);
}
const ms = [{ result: "win" } as const, ...["clock", "save", "woodwork"].map((cause) => ({ result: "loss", cause }) as const)].map((o) => finishLength(freekickRoundEnd.finishMs, o));
ok(ms.every((x) => x >= ROUND_END_FINISH_MIN_MS && x <= ROUND_END_FINISH_MAX_MS), `finish lengths ${ms.join(", ")} ms`);
console.log(failures ? `freekick-looks-check: FAIL (${failures})` : "freekick-looks-check: all PASS");
process.exit(failures ? 1 : 0);
