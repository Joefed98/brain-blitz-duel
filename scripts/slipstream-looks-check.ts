/**
 * slipstream-looks-check (looks build, 24 Dec 2026; no browser): Slipstream's signed look on slipstreamRev 2
 * (src/lib/three/games/slipstreamDay*.ts, slipstreamRiders.ts, src/lib/arcade/slipstream2End.ts, slipstream2.renderer.ts)
 * against its rules.
 *
 *  1. The bounds rule (CLAUDE.md rule 3): the drawn slipstream spans exactly the sim's own reach and lane, the gold arrows
 *     exactly the sim's dive window and the riders stand on their own lanes, within 2 px through the play camera.
 *  2. The signed camera, all the way round the lap in either lane and up the banking, at both phone sizes: he stands in
 *     the lower right, whole, and the rider in front of him is in the picture.
 *  3. Observe only (rule 1): the view's own readings leave the state byte-identical.
 *  4. The end: a race finished in any place scores 150 or more and is the win; an unwon one is outsprinted when a rival he
 *     had passed was back in front at the end, else the clock's; an older deal has no such end; the finish lengths are 2.5
 *     to 4 seconds; he only rolls forward, over the line and no farther than two metres.
 *  5. The first stamp keeps its night view, and the flat view's files import no three.js.
 *
 *   bun scripts/slipstream-looks-check.ts
 */
import { readFileSync } from "node:fs";
import { Scene, type BufferGeometry, type Mesh } from "three";
import { slipstreamGameFor, slipstreamPlace, slipstreamScore, slipstreamStdParts, SLIPSTREAM_REV_2, SLIPSTREAM_REV_4, SS_M, type SlipstreamState } from "../src/lib/arcade/slipstream";
import { slipstreamEnd, slipstreamEndRun, slipstreamOutcome, SLIPSTREAM2_FINISH_MS } from "../src/lib/arcade/slipstream2End";
import { SV_HIGH_E, SV_LAP, trackE, trackPoint } from "../src/lib/arcade/slipstreamView";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";
import { finishLength } from "../src/lib/roundEnd/types";
import { cameraMatrices, project } from "../src/lib/three/projection";
import { ss3dDraftBound, ss3dFrame, SS3D, SS3D_EXITS } from "../src/lib/three/games/slipstream3dLayout";
import { dayOn, dayPose } from "../src/lib/three/games/slipstreamDayLayout";
import { Chevrons, Threads } from "../src/lib/three/games/slipstreamDayWorld";
import { slipstreamBoxLine, slipstreamBoxParts, slipstreamRoundEnd } from "../src/puzzles/slipstreamBox";
import { figuresStored, type StoredRun } from "../src/lib/roundEnd/storedRun";
import { stdLines, stdSum } from "../src/lib/arcade/arcadeStandard";
import { losing, states } from "./shots/stills/slipstream";

let failures = 0;
const ok = (good: boolean, msg: string) => {
  if (!good) failures++;
  console.log(`${good ? "PASS" : "FAIL"} ${msg}`);
};
const SIZES = [[390, 792], [375, 615]] as const, LEVELS = ["easy", "normal", "hard", "expert"] as const;
/** A scene point as race metres (near `s0`) and metres up the banking. */
function onTrack(p: readonly [number, number, number], s0: number): { s: number; e: number } {
  let best = { s: s0, d: Infinity };
  for (const step of [0.5, 0.02, 0.001]) {
    const mid = best.s, span = step === 0.5 ? 12 : step * 30;
    for (let s = mid - span; s <= mid + span; s += step) {
      const c = trackPoint(s, 0), dx = p[0] - c.x, dz = -p[2] - c.z, q = trackPoint(s + 0.01, 0), l = Math.hypot(q.x - c.x, q.z - c.z), along = Math.abs((dx * (q.x - c.x) + dz * (q.z - c.z)) / l);
      if (along < best.d) best = { s, d: along };
    }
    best.d = Infinity;
    const s = best.s;
    best = { s, d: Infinity };
  }
  // Up the banking, square to it: what is laid a hair off the boards still reads where it lies.
  const c = trackPoint(best.s, 0), a = ss3dFrame(best.s, 1).across;
  return { s: best.s, e: (p[0] - c.x) * a[0] + (p[1] - c.y) * a[1] + (p[2] + c.z) * a[2] };
}
const points = (m: Mesh): [number, number, number][] => {
  const P = (m.geometry as BufferGeometry).getAttribute("position");
  return Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i), P.getZ(i)]);
};
/** The most px a metre on the boards is drawn at from his wheels on: the lens over the camera's distance to him. */
const PX = 792 / 2 / Math.tan((62 * Math.PI) / 360) / Math.hypot(4.2, 3.6);

let draft = 0, arrows = 0, looked = 0;
for (const rev of [SLIPSTREAM_REV_2, SLIPSTREAM_REV_4]) for (const level of LEVELS) {
  const lv = slipstreamGameFor(level === "normal" ? null : level, rev).init(1).lv;
  for (const [s, lat] of [[20, 0], [60, 256], [110, 90], [180, 256], [240, 0]] as const) {
    const t = new Threads(), sim = ss3dDraftBound(s, lat, lv);
    t.set(sim, 1, 0);
    const q = points(t.mesh).map((p) => onTrack(p, s - 2)), S = q.map((x) => x.s), E = q.map((x) => x.e);
    looked++;
    draft = Math.max(draft, Math.abs(Math.min(...S) - (s - lv.draftGap / SS_M)), Math.abs(Math.max(...S) - s), Math.abs(Math.min(...E) - sim.e0), Math.abs(Math.max(...E) - sim.e1));
  }
  const c = new Chevrons(new Scene(), lv);
  SS3D_EXITS.forEach((exit, k) => {
    const mine = c.bands.slice(k * 3, k * 3 + 3), g = lv.swoopGood / SS_M, p = lv.swoopPerfect / SS_M;
    arrows = Math.max(arrows, Math.abs(Math.min(...mine.map((b) => b.s0)) - (exit - g)), Math.abs(Math.max(...mine.map((b) => b.s1)) - (exit + g)), Math.abs(mine[0]!.s0 - (exit - p)), Math.abs(mine[0]!.s1 - (exit + p)));
    const drawn = points(mine[0]!.mesh).map((x) => onTrack(x, exit));
    arrows = Math.max(arrows, Math.abs(Math.min(...drawn.map((x) => x.s)) - (exit - p)), Math.abs(Math.max(...drawn.map((x) => x.s)) - (exit + p)), Math.abs(Math.min(...drawn.map((x) => x.e)) - SS3D.chevE0), Math.abs(Math.max(...drawn.map((x) => x.e)) - SS3D.chevE1));
  });
}
ok(draft * PX <= 2, `the drawn slipstream: ${looked} looked at, at most ${(draft * PX).toFixed(2)} px off the sim's reach and lane`);
ok(arrows * PX <= 2, `the gold arrows: at most ${(arrows * PX).toFixed(2)} px off the sim's dive window`);

let x0 = 1, x1 = 0, foot = 0, head = 1, seen = 0, rounds = 0;
for (const [w, h] of SIZES) for (let s = 0; s < SV_LAP; s += 1) for (const e of [trackE(0), trackE(128), trackE(256), SV_HIGH_E]) {
  const cam = cameraMatrices(dayPose(s, e, w / h), w, h), at = (d: number, u: number, up: number) => project(cam, dayOn(s + d, u, up)), body = at(0, e, 0.9), wheel = at(-0.75, e, 0), top = at(0.6, e, 1.55), next = at(5, e, 1);
  rounds++;
  x0 = Math.min(x0, body.x / w);
  x1 = Math.max(x1, body.x / w);
  foot = Math.max(foot, wheel.y / h);
  head = Math.min(head, top.y / h);
  if (next.x > 0 && next.x < w && next.y > 0 && next.y < h) seen++;
}
ok(x0 > 0.55 && x1 < 0.88, `he stands from ${(x0 * 100).toFixed(0)} to ${(x1 * 100).toFixed(0)}% across the picture all the way round`);
ok(foot < 0.95 && head > 0.3, `he is whole: his wheel at ${(foot * 100).toFixed(0)}% down at most, his helmet at ${(head * 100).toFixed(0)}% at least`);
ok(seen === rounds, `the wheel five metres ahead is in the picture at ${seen} of ${rounds} places`);

const won = states("normal"), lost = losing("normal"), last = won[won.length - 1]!, second = lost[lost.length - 1]!;
let moved = 0;
for (let i = 0; i < won.length; i += 9) {
  const s = won[i]!, was = JSON.stringify(s);
  slipstreamOutcome(s);
  slipstreamEnd(1000);
  if (JSON.stringify(s) !== was) moved++;
}
ok(moved === 0, `observe only: ${Math.ceil(won.length / 9)} states byte-identical after every reading`);
const cause = (s: SlipstreamState) => {
  const o = slipstreamOutcome(s);
  return o?.result === "loss" ? o.cause : (o?.result ?? "none");
};
ok(last.ended === 1 && slipstreamPlace(last) === 1 && cause(last) === "win", "first over the line is the win");
ok(second.ended === 1 && slipstreamPlace(second) > 1 && slipstreamScore(second) >= 150 && cause(second) === "win", `place ${slipstreamPlace(second)} at the line scores ${slipstreamScore(second)} and is the win`);
const idle = won[0]!, game = slipstreamGameFor(null, SLIPSTREAM_REV_2);
let left: SlipstreamState = idle;
while (!game.isOver(left)) left = game.step(left, null);
ok(slipstreamScore(left) === 0 && cause(left) === "outsprinted", `a race nobody rode scores ${slipstreamScore(left)} and reads as ${cause(left)}`);
const out = { ...won[2000]!, ended: 2 } as SlipstreamState;
ok(cause({ ...out, passed: 0, beaten: 0 }) === "clock" && cause({ ...out, passed: 3, beaten: 3 }) === "clock", "out of time with nobody back in front of him is the clock");
ok(cause({ ...out, passed: 3, beaten: 1 }) === "outsprinted", "out of time with a rival back in front of him is outsprinted");
ok(cause({ ...last, rev: 1 }) === "none", "a deal older than slipstreamRev 2 keeps its own end");
const ms = [{ result: "win" } as const, ...(["clock", "outsprinted"] as const).map((k) => ({ result: "loss", cause: k }) as const)].map((o) => finishLength(slipstreamRoundEnd.finishMs, o));
ok(ms.every((x) => x >= ROUND_END_FINISH_MIN_MS && x <= ROUND_END_FINISH_MAX_MS), `finish lengths ${ms.join(", ")} ms`);
let forward = true, far = 0;
for (const [w, c] of [[true, "clock"], [false, "outsprinted"], [false, "clock"]] as const) for (let t = 0, was = slipstreamEndRun(w, c, 0); t < 3.4; t += 0.05) {
  const r = slipstreamEndRun(w, c, t);
  if (r.on < was.on || r.ticks < was.ticks) forward = false;
  far = Math.max(far, r.on);
  was = r;
}
const settle = slipstreamEndRun(true, "clock", SLIPSTREAM2_FINISH_MS.win / 1000).on - slipstreamEndRun(true, "clock", SLIPSTREAM2_FINISH_MS.win / 1000 - 0.1).on;
ok(forward && far > 0 && far < 2 && settle < 0.01, `he only rolls forward, ${far.toFixed(1)} m past his last place, and stands at the end`);

/** A box line as the stored result would show it: its own words, every figure in them stored. */
const said = (line: string | null, run: StoredRun): string => (line && figuresStored(line, run) ? line : `not shown (${line})`);
const lineOf = (s: SlipstreamState): string => {
  const parts = slipstreamStdParts(s)!, score = slipstreamScore(s), run = { puzzle: {}, score, msRemaining: 0, extra: { finished: s.ended === 1, place: slipstreamPlace(s), reveal: { lines: stdLines(parts, score, score > 0) } }, parts: [], line: parts[0]!.detail } as unknown as StoredRun;
  return said(slipstreamBoxLine(run), run);
};
ok(/^1st place · \d+\.\d s$/.test(lineOf(last)) && /^2nd place · \d+\.\d s$/.test(lineOf(second)) && lineOf(left) === "Outsprinted", `the lines from the stored result: ${lineOf(last)}, ${lineOf(second)}, ${lineOf(left)}`);

const rows = (s: SlipstreamState) => slipstreamBoxParts(slipstreamScore(s), slipstreamStdParts(s)!.map((q) => ({ value: q.points })));
const adds = (s: SlipstreamState) => rows(s).reduce((n, q) => n + q.value, 0) === slipstreamScore(s);
ok(rows(last).length === 2 && rows(second).length === 2 && rows(left).length === 0 && [last, second, left].every(adds), "the box lists the stored parts, and none beside a race nobody rode (0): what it lists always adds up to its score");

const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
ok(["lib/arcade/slipstream2.renderer.ts", "lib/arcade/slipstream2End.ts", "lib/three/games/slipstreamDayLayout.ts", "puzzles/slipstreamBox.tsx"].every((f) => !/^(import|export) .*from ".*(\/three|^three|slipstreamDayWorld|slipstreamDayView|slipstreamRiders|slipstream3d|slipstream3dWorld)"/m.test(read(f)) && !/from "three"/.test(read(f))), "the flat view, the end, the layout and the box load no three.js");
ok(/dayLook = .*s\.rev >= SLIPSTREAM_REV_2/.test(read("lib/arcade/slipstream.renderer.ts")) && /const day = state\.rev >= SLIPSTREAM_REV_2/.test(read("lib/three/games/slipstream3d.ts")), "only slipstreamRev 2 takes the new look; the first stamp keeps its own");
console.log(failures ? `slipstream-looks-check: FAIL (${failures})` : "slipstream-looks-check: all PASS");
process.exit(failures ? 1 : 0);
