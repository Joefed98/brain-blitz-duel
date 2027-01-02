/**
 * downhill-looks-check (looks build, 24 Dec 2026; no browser): Downhill's signed look on downhillRev 3, 4 and 5
 * (src/lib/three/games/downhillMtn*.ts, src/lib/arcade/downhill3End.ts, downhill3.renderer.ts) against its rules.
 *
 *  1. The bounds rule (CLAUDE.md rule 3), on a dealt course of every level: each gate side's drawn poles and panel reach
 *     within 2 px of the sim's own solid span (downhillPoles, DH_PANEL_W, DH_POLE_R) through the play camera, beside him.
 *     The Captain, standing or tucked, keeps his joints (shoulders to boots) inside the sim's disc across the hill too.
 *  2. The way is clear: from the start to the line nothing but the gates and the nets (in the race, also the netted trees that
 *     part its two ways, no wider than the sim's own line round them) stands inside the sim's fences, the
 *     nets stand on them, and every timing arch's beam hangs over the camera's own path.
 *  3. Observe only (rule 1): the end readings, the split boards and the finish places leave the state byte-identical.
 *  4. The end: crossing the line is the win; out of time reads as the shared downhillSetback does: a missed gate, a split
 *     behind par, or the clock when neither happened; an older deal has no such end; the finish lengths are 2.5 to 4 seconds; he only ever slides forward and stands still at the end.
 *  5. The first two stamps keep their night view, and the flat view's files import no three.js.
 *
 *   bun scripts/downhill-looks-check.ts
 */
import { readFileSync } from "node:fs";
import { Box3, InstancedMesh, Matrix4, Mesh, Scene, Vector3, type Object3D } from "three";
import { downhillGameFor, downhillPoles, downhillSplitGates, downhillSplitPar, downhillStdParts, DH_PANEL_W, DH_POLE_R, type DownhillLevel, type DownhillState } from "../src/lib/arcade/downhill";
import { downhillEnd, downhillOutcome, DOWNHILL3_FINISH_MS, mtnEndPlace } from "../src/lib/arcade/downhill3End";
import { downhillSplitShown } from "../src/lib/arcade/downhillBest";
import { DV3_CAM, dvHill, dvX } from "../src/lib/arcade/downhillView";
import { DOWNHILL3_DEAL } from "../src/lib/duel/downhillDealV3.server";
import { DOWNHILL4_DEAL } from "../src/lib/duel/downhillDealV4.server";
import { DOWNHILL5_DEAL } from "../src/lib/duel/downhillDealV5.server";
import { DOWNHILL6_DEAL } from "../src/lib/duel/downhillDealV6.server";
import { mtnRace } from "../src/lib/three/games/downhillRaceLayer";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";
import { finishLength } from "../src/lib/roundEnd/types";
import { DH3D, dh3dPlayPose, dh3dS, dh3dWidths } from "../src/lib/three/games/downhill3dLayout";
import { mtnHill } from "../src/lib/three/games/downhillMtnLayout";
import { MountainWorld } from "../src/lib/three/games/downhillMtnWorld";
import { CAP_M, SKI_POSES } from "../src/lib/three/games/sportsCaptainPose";
import { captainJoints } from "../src/lib/three/captainPose";
import type { ThreeHost } from "../src/lib/three/host";
import { downhillBoxLine, downhillRoundEnd } from "../src/puzzles/downhillBox";
import { figuresStored, type StoredRun } from "../src/lib/roundEnd/storedRun";
import { stdLines, stdSum } from "../src/lib/arcade/arcadeStandard";
import { states } from "./shots/stills/downhill";

let failures = 0;
const ok = (good: boolean, msg: string) => {
  if (!good) failures++;
  console.log(`${good ? "PASS" : "FAIL"} ${msg}`);
};
/** The most px a metre beside him is ever drawn at: the lens over the nearest the camera comes to a gate he passes. */
const PX = DV3_CAM.focal / Math.hypot(DV3_CAM.back - 1, DV3_CAM.up - 2);
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
let sides = 0, worst = 0, inside = 0, things = 0, netOff = 0, low = Infinity;
const raceDeal = (deal: typeof DOWNHILL5_DEAL) => Object.fromEntries(LEVELS.map((l) => [l, deal[l].slice(0, 1).map((r) => r[0]!)])) as unknown as typeof DOWNHILL4_DEAL;
/** How far the race's trees reach past the line the sim stops him on (m), and how many of them were measured. */
let trees = 0, treesOver = 0;
for (const [rev, deal] of [[3, DOWNHILL3_DEAL], [4, DOWNHILL4_DEAL], [5, raceDeal(DOWNHILL5_DEAL)], [6, raceDeal(DOWNHILL6_DEAL)]] as const) for (const level of LEVELS) {
  const seed = deal[level]?.[0];
  if (seed === undefined) continue;
  const s = downhillGameFor(level, rev).init(seed) as DownhillState, scene = new Scene(), F = dh3dS(s.plan.finish), hill = mtnHill(dvHill(s.plan), F), wide = dh3dWidths(rev);
  const world = new MountainWorld({ scene, software: true, renderer: null } as unknown as ThreeHost, { gates: s.plan.gates, finish: s.plan.finish, lv: s.lv as DownhillLevel }, hill, wide, s.plan.race ? mtnRace(s) : undefined);
  const stand = s.plan.race ? mtnRace(s).trees : null;
  /** A thing among the race's netted trees, measured at every corner against the sim's line there, not the open piste. */
  const amongTrees = (o: Mesh, at: Matrix4): boolean => {
    if (!stand) return false;
    const p = o.geometry.getAttribute("position"), v = new Vector3();
    let over = -Infinity;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p as never, i).applyMatrix4(at);
      if (-v.z < stand.from - 1 || -v.z > stand.to + 1) return false;
      over = Math.max(over, Math.abs(v.x - stand.x) - stand.half(Math.min(stand.to, Math.max(stand.from, -v.z))));
    }
    if (over > 2) return false;
    trees++;
    treesOver = Math.max(treesOver, over);
    return true;
  };
  /** The race's last length of snow is short; ground is what runs from net to net. */
  const ground = (b: Box3): boolean => rev >= 5 && b.min.x <= -wide.fence + 0.01 && b.max.x >= wide.fence - 0.01 && b.max.z - b.min.z > 20;
  scene.updateMatrixWorld(true);
  s.plan.gates.forEach((gate, i) => {
    const poles = downhillPoles(s.lv, gate), solids = world.gates[i]!.solids;
    for (const e of [0, 1] as const) {
      const inner = poles[e] / 256, dir = e ? 1 : -1, sim = [inner - dir * DH_POLE_R, inner + dir * (DH_PANEL_W + DH_POLE_R)].map(dvX).sort((a, b) => a - b), box = new Box3();
      for (const m of solids.slice(e * 3, e * 3 + 3)) box.expandByObject(m);
      sides++;
      worst = Math.max(worst, Math.abs(box.min.x - sim[0]!) * PX, Math.abs(box.max.x - sim[1]!) * PX);
    }
  });
  const gates = new Set<Object3D>(world.gates.flatMap((g) => g.group.children)), M = new Matrix4(), P = new Vector3(), fence = wide.fence;
  scene.traverse((o) => {
    if (gates.has(o) || !(o instanceof Mesh)) return;
    if (o instanceof InstancedMesh) {
      const b = new Box3().setFromBufferAttribute(o.geometry.getAttribute("position") as never);
      for (let k = 0; k < o.count; k++) {
        o.getMatrixAt(k, M);
        const q = b.clone().applyMatrix4(M), z = -q.getCenter(P).z;
        things++;
        if (z > 0 && z < F && q.min.x < fence - 0.2 && q.max.x > -(fence - 0.2) && !amongTrees(o, M)) inside++;
      }
      return;
    }
    const b = new Box3().setFromObject(o), z = -b.getCenter(P).z;
    // The ground, the nets and the far shapes are wider than the course; a thing standing on it is not.
    if (z <= 0 || z >= F - 1 || b.max.z - b.min.z > 60) return;
    things++;
    if (b.max.x > -(fence - 0.2) && b.min.x < fence - 0.2) {
      const truss = world.splits.some((a) => Math.abs(a.s - z) < 1.5);
      if (!truss && !ground(b) && !amongTrees(o, o.matrixWorld)) inside++;
    }
  });
  for (const a of world.splits) {
    const eye = Math.max(...[-6, 0, 6].map((d) => dh3dPlayPose(0, a.s + DV3_CAM.back + d, 0, { tuck: 0, push: 0 }, 0.5, hill).eye[1])), b = new Box3().setFromObject(a.board);
    low = Math.min(low, b.min.y - eye);
  }
  const net = world.fence();
  netOff = Math.max(netOff, Math.abs(net - fence));
}
ok(sides > 200 && worst <= 2, `the gates' drawn sides: ${sides}, at most ${worst.toFixed(2)} px off the sim's`);
// Him: from the poses alone, so no model is needed; the pictures of the flat view are cut from the same poses.
let wide = 0;
for (const name of ["stand", "tuck", "rest"] as const) {
  const j = captainJoints(SKI_POSES[name].pose);
  for (const s of [j.L, j.R]) for (const p of [s.shoulder, s.elbow, s.hip, s.knee, s.ankle]) wide = Math.max(wide, Math.abs(p[1]) * CAP_M);
}
const past = Math.max(0, (wide - DH3D.skierR) * PX);
ok(past <= 2, `the Captain upright: his joints reach ${wide.toFixed(2)} m to a side, the sim's disc ${DH3D.skierR.toFixed(2)} m (${past.toFixed(2)} px past it)`);
ok(things > 2000 && inside === 0, `a clear way: ${things} things drawn, ${inside} inside the fences before the line`);
ok(trees > 40 && treesOver * PX <= 2, `the race's netted trees: ${trees} things, at most ${(treesOver * PX).toFixed(2)} px past the sim's own line round them`);
ok(netOff < 0.01, `the nets stand on the sim's fences (${netOff.toFixed(3)} m off)`);
ok(low > 0, `the timing arches' boards hang ${low.toFixed(2)} m over the camera's path at least`);

const all = states("normal"), last = all[all.length - 1]!, cause = (s: DownhillState) => {
  const o = downhillOutcome(s);
  return o?.result === "loss" ? o.cause : (o?.result ?? "none");
};
let moved = 0;
for (let i = 0; i < all.length; i += 9) {
  const s = all[i]!, was = JSON.stringify(s);
  downhillOutcome(s);
  downhillEnd(1000);
  downhillSplitShown(s, 0);
  mtnEndPlace(dh3dS(s.py / 256), 0, dh3dS(s.plan.finish), false, 1);
  if (JSON.stringify(s) !== was) moved++;
}
ok(moved === 0, `observe only: ${Math.ceil(all.length / 9)} states byte-identical after every reading`);
ok(last.ended === 1 && cause(last) === "win", "crossing the line is the win");
const mid = { ...all[2000]!, ended: 2, splits: [] } as DownhillState;
ok(cause(mid) === "clock", `out of time alone reads as ${cause(mid)}`);
ok(cause({ ...mid, gmask: mid.gmask & ~(1 << (mid.next - 1)) }) === "penalty", "out of time after a missed gate reads as the penalty");
const split = downhillSplitGates(mid.plan.gates.length)[0]!, late = { ...all.find((s) => s.next > split)!, ended: 2, splits: [downhillSplitPar(mid.plan, 0) + 60] } as DownhillState;
ok(cause(late) === "slower", `out of time with the last split behind par reads as ${cause(late)}`);
ok(cause({ ...late, gmask: late.gmask & ~1 }) === "slower" && cause({ ...late, gmask: late.gmask & ~(1 << (split - 1)) }) === "penalty", "the one further down the hill counts, the missed gate on a tie");
ok(cause({ ...mid, rev: 2 }) === "none" && cause({ ...last, rev: 2 }) === "none", "a deal older than downhillRev 3 keeps its own end");
const ms = [{ result: "win" } as const, ...(["clock", "penalty", "slower"] as const).map((k) => ({ result: "loss", cause: k }) as const)].map((o) => finishLength(downhillRoundEnd.finishMs, o));
ok(ms.every((x) => x >= ROUND_END_FINISH_MIN_MS && x <= ROUND_END_FINISH_MAX_MS), `finish lengths ${ms.join(", ")} ms`);
let forward = true;
for (const won of [true, false]) for (let t = 0, was = -1; t < 3.4; t += 0.05) {
  const e = mtnEndPlace(500, 0, 500, won, t);
  if (e.s < was) forward = false;
  was = e.s;
}
ok(forward && mtnEndPlace(500, 0, 500, true, DOWNHILL3_FINISH_MS.win / 1000).v < 0.01, "he only slides forward, and stands at the end");

/** A box line as the stored result would show it: its own words, every figure in them stored. */
const said = (line: string | null, run: StoredRun): string => (line && figuresStored(line, run) ? line : `not shown (${line})`);
const lineOf = (s: DownhillState): string => {
  const parts = downhillStdParts(s)!, run = { puzzle: {}, score: 1, msRemaining: 0, extra: { finished: s.ended === 1, missed: s.missed, reveal: { lines: stdLines(parts, stdSum(parts)) } }, parts: [], line: parts[0]!.detail } as unknown as StoredRun;
  return said(downhillBoxLine(run), run);
};
const home = { ...all[all.length - 1]!, ended: 1 } as DownhillState;
ok(/^Finished · \d+\.\d s$/.test(lineOf({ ...home, missed: 0 })) && /^Missed gate · \d+\.\d s adjusted$/.test(lineOf({ ...home, missed: 1 })) && /^3 missed gates · \d+\.\d s adjusted$/.test(lineOf({ ...home, missed: 3 })), `a finish's line from the stored result: ${lineOf({ ...home, missed: 0 })}, ${lineOf({ ...home, missed: 1 })}`);
ok(lineOf(mid) === "Time ran out on the slope", "out of time says so");

const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
ok(["lib/arcade/downhill3.renderer.ts", "lib/arcade/downhill3End.ts", "lib/three/games/downhillMtnLayout.ts", "puzzles/downhillBox.tsx"].every((f) => !/^(import|export) .*from ".*(\/three|^three|downhillMtnWorld|downhillMtnView|downhill3d)"/m.test(read(f)) && !/from "three"/.test(read(f))), "the flat view, the end, the layout and the box load no three.js");
ok(/s\.rev >= DOWNHILL_REV_V3\) return drawDownhillDay/.test(read("lib/arcade/downhill.renderer.ts")) && /state\.rev >= DOWNHILL_REV_V3 \? new DownhillMtnView/.test(read("lib/three/games/downhill3d.ts")), "only downhillRev 3 on takes the new look; the first two stamps keep theirs");
console.log(failures ? `downhill-looks-check: FAIL (${failures})` : "downhill-looks-check: all PASS");
process.exit(failures ? 1 : 0);
