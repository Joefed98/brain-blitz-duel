/**
 * three-curling-captain-check (Joe's review of #764, Dec 2026; no browser): Captain Joulz stays in frame through the
 * throw on Curl Champ's 3D view (curlRev 5, display only).
 *
 * For every throw of yours in the proven runs (10 Normal witnesses and 5 at each other level), every tick of the
 * delivery the view draws him on the throw camera to 1.6 s (every 3rd while he still holds the stone), on the world box a 375 × 667 phone gives (333 × 615) and a
 * 390 × 844 phone gives (390 × 720): he is posed and placed exactly as the view does (`curlCaptainPlace`, the
 * cape's cloth sim, then `curlCaptainAfterRelease` after the release), and while he is drawn at all (not behind the
 * camera, not faded out) every vertex of every mesh of him projects inside the world box. He holds the handle to the
 * mockup's 0.9 s release, and he is gone (faded) by 1.35 s, before the mockup's 1.4 s frame. The cameras and his
 * placing never write to the state.
 *
 *   bun scripts/three-curling-captain-check.ts
 */
import { readFileSync } from "node:fs";
import { CU, CURL_AIM, CURL_INPUT_THROW, CURL_TRAVEL, TEAM_MINE, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { project } from "../src/lib/three/projection";
import { curl3dCamera, curl3dShot, curl3dStoneAt } from "../src/lib/three/games/curling3dLayout";
import { RELEASE_S, buildCaptain, curlCaptainAfterRelease, curlCaptainPlace, curlCaptainSpeed } from "../src/lib/three/games/curling3d";

let passed = 0;
const failures: string[] = [];
const ok = (cond: boolean, what: string) => {
  if (cond) passed++;
  else failures.push(what);
};

const BOXES: [number, number][] = [
  [333, 615],
  [390, 720],
];

const witnesses = (() => {
  const out: { seed: number; level: string | undefined; throws: number[][] }[] = [];
  const normal = JSON.parse(readFileSync("scripts/fixtures/curling-witness-v5.json", "utf8")) as { seed: number; throws: number[][] }[];
  for (const w of normal.slice(0, 10)) out.push({ ...w, level: undefined });
  const levels = JSON.parse(readFileSync("scripts/fixtures/curling-witness-levels-v5.json", "utf8")) as Record<string, { seed: number; throws: number[][] }[]>;
  for (const l of ["easy", "hard", "expert"]) for (const w of (levels[l] ?? []).slice(0, 5)) out.push({ ...w, level: l });
  return out;
})();

/** Measured to 1.6 s of each delivery: past the 1.35 s by which his time fade has him gone (and asserted so below). */
const MEASURE_TICKS = 96;
ok(RELEASE_S === 0.9, "he lets go at the mockup's 0.9 s");

interface MeshLike {
  isMesh?: boolean;
  matrixWorld: { elements: ArrayLike<number> };
  geometry: { attributes: { position: { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number } } };
}

// One Captain, his cloth sim run on in order through a run (as the view's does): his pose and cape do not depend on the
// camera, so both boxes measure the same figure, each at its own place.
const cap = buildCaptain([]);
let drawn = 0;
let worst = -Infinity;
let latestShown = 0;
let heldFrames = 0;
for (const w of witnesses) {
  const game = curlingGameFor(5, w.level);
  let s: CurlingState = game.init(w.seed);
  let k = 0;
  let startX = 0;
  let v0 = 0;
  let key = "";
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = null;
    if (s.phase === CURL_AIM && k < w.throws.length) {
      const t = w.throws[k++]!;
      startX = t[0]!;
      ev = { t: s.tick + 1, k: CURL_INPUT_THROW, a: t[1]!, b: t[2]!, c: t[3]! * 2 + t[4]!, d: t[0]! };
    }
    // While he holds the stone his place against the camera is fixed (it eases only from 0.9 s): every 3rd tick then;
    // every tick from the release on (the cloth sim steps to each measured moment, so it is the view's either way).
    const measure = s.travelTicks / 60 >= RELEASE_S || s.travelTicks % 3 === 0;
    if (measure && s.phase === CURL_TRAVEL && s.active >= 0 && s.team[s.active] === TEAM_MINE && s.travelTicks < MEASURE_TICKS && curl3dShot(s) === "throw") {
      if (key !== `${s.thrown}`) {
        key = `${s.thrown}`;
        v0 = (Math.hypot(s.vx[s.active]!, s.vy[s.active]!) / CU / 100) * 60;
      }
      const before = JSON.stringify(s);
      const t = s.travelTicks / 60;
      const st = curl3dStoneAt(s, s.active);
      cap.update(t, curlCaptainSpeed(v0));
      const local = cap.outline();
      BOXES.forEach(([bw, bh]) => {
        const cam = curl3dCamera(s, bw, bh, startX);
        const [x, glideZ] = curlCaptainPlace(st, t, v0);
        let z = glideZ;
        let fade = 1;
        if (t > RELEASE_S) {
          const after = curlCaptainAfterRelease(cam, local, x, z, curlCaptainPlace(st, 0, v0)[1], t, bw, bh);
          z = after.z;
          fade = after.fade;
        } else heldFrames++;
        const shown = z - cam.pose.eye[2] >= 0.9 && fade > 0.01;
        if (!shown) return;
        latestShown = Math.max(latestShown, t);
        cap.group.position.set(x, 0, z);
        cap.group.updateMatrixWorld(true);
        let left = Infinity;
        let right = -Infinity;
        let top = Infinity;
        let bottom = -Infinity;
        let behind = false;
        cap.group.traverse((o) => {
          const m = o as unknown as MeshLike;
          if (!m.isMesh) return;
          const e = m.matrixWorld.elements;
          const p = m.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
            const wx = e[0]! * vx + e[4]! * vy + e[8]! * vz + e[12]!;
            const wy = e[1]! * vx + e[5]! * vy + e[9]! * vz + e[13]!;
            const wz = e[2]! * vx + e[6]! * vy + e[10]! * vz + e[14]!;
            const q = project(cam, [wx, wy, wz]);
            if (q.depth <= -1 || q.depth >= 1) behind = true;
            left = Math.min(left, q.x);
            right = Math.max(right, q.x);
            top = Math.min(top, q.y);
            bottom = Math.max(bottom, q.y);
          }
        });
        drawn++;
        const over = Math.max(-left, right - bw, -top, bottom - bh);
        worst = Math.max(worst, over);
        ok(!behind && over <= 0, `${w.seed} (${w.level ?? "normal"}) stone ${s.thrown} +${t.toFixed(2)} s ${bw}×${bh}: Captain Joulz drawn ${over.toFixed(1)} px past the world box's edge (box ${left.toFixed(0)}…${right.toFixed(0)} × ${top.toFixed(0)}…${bottom.toFixed(0)})`);
      });
      ok(JSON.stringify(s) === before, `${w.seed} tick ${s.tick}: placing the Captain leaves the state untouched`);
    }
    s = game.step(s, ev);
  }
}
ok(drawn > 1000 && heldFrames > 300, `the Captain was measured on many frames (${drawn} drawn, ${heldFrames} holding)`);
ok(latestShown < 1.35, `he is gone by 1.35 s, before the mockup's 1.4 s frame (last drawn at +${latestShown.toFixed(2)} s)`);

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL: ${f}`);
  console.log(`FAIL: ${failures.length} failed, ${passed} passed (three-curling-captain-check)`);
  process.exit(1);
}
console.log(`PASS: ${passed} three-curling-captain checks (the Captain on ${drawn} drawn frames, nearest the edge ${(-worst).toFixed(1)} px inside)`);
