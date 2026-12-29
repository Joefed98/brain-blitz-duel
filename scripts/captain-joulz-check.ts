/**
 * captain-joulz-check (24 Dec 2026): the one Captain Joulz, in both his versions (docs/build-dec-2026/README.md "Captain Joulz").
 *
 *  1. The 3D model file is the one the data was written with (size and hash), and every surface it needs is in it.
 *  2. Every signed pose stands on real numbers: each bone is a true rotation, no limb is longer than it is, and half way
 *     between any two poses in a row is too.
 *  3. The cape is one cloth: the same length in every pose, no hole or point at nowhere.
 *  4. Every 2D pose has its phone and its large drawing, readable outlines inside its box, and the places a scene holds him by.
 *  5. The 3D Captain is imported only inside src/lib/three (three is imported nowhere else), and the 2D one brings no three.
 *
 *   bun scripts/captain-joulz-check.ts
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CAPTAIN_3D_BYTES, CAPTAIN_3D_URL, CAPTAIN_BIND, CAPTAIN_BONES, CAPTAIN_POSES } from "../src/lib/three/captain3d.data";
import { capeSheet, captainBones, captainJoints, FORE, mixPose, SHIN, THIGH, UPPER, type CaptainPose } from "../src/lib/three/captainPose";
import type { CaptainDrawing } from "../src/lib/arcade/captain2d.renderer";

let checks = 0;
const failures: string[] = [];
const check = (ok: boolean, what: string): void => {
  checks++;
  if (!ok) failures.push(what);
};

// 1. the model
const glb = readFileSync(`public${CAPTAIN_3D_URL.split("?")[0]}`);
check(glb.length === CAPTAIN_3D_BYTES, `captain.glb is ${glb.length} bytes, the data says ${CAPTAIN_3D_BYTES}`);
check(["sha1", "sha256", "md5"].some((h) => createHash(h).update(glb).digest("hex").startsWith(CAPTAIN_3D_URL.split("v=")[1]!)), "captain.glb is not the one its URL's stamp names");
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")) as { nodes: { name: string }[] };
const nodes = json.nodes.map((n) => n.name);
for (const n of ["cloth", "armour", "heavy", "gold", "dark", "seal", "boot", "glove", "collar", "visor", "light", "bolt", "glove_fist", "glove_open", "glove_flat", "glove_rest"]) check(nodes.includes(n), `captain.glb has no ${n}`);

// 2 and 3. the poses
type V = readonly [number, number, number];
const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const [nu, nv] = [25, 41];
const at = new Float32Array(nu * nv * 3);
const print = new Float32Array(nu * nv * 2);
function stands(name: string, p: CaptainPose): void {
  const j = captainJoints(p);
  const bones = captainBones(j);
  check(bones.length === CAPTAIN_BONES.length, `${name}: ${bones.length} bones, the model has ${CAPTAIN_BONES.length}`);
  bones.forEach((b, i) => {
    const [x, y, z] = b.frame;
    const det = x[0] * (y[1] * z[2] - y[2] * z[1]) - y[0] * (x[1] * z[2] - x[2] * z[1]) + z[0] * (x[1] * y[2] - x[2] * y[1]);
    check(b.at.every(Number.isFinite) && Math.abs(det - 1) < 1e-6, `${name}: the ${CAPTAIN_BONES[i]} is not a turn (${det})`);
  });
  for (const [s, side] of [["left", j.L], ["right", j.R]] as const) {
    check(Math.abs(far(side.shoulder, side.elbow) - UPPER) < 1e-6 && Math.abs(far(side.elbow, side.wrist) - FORE) < 1e-6, `${name}: the ${s} arm changes length`);
    check(Math.abs(far(side.hip, side.knee) - THIGH) < 1e-6 && Math.abs(far(side.knee, side.ankle) - SHIN) < 1e-6, `${name}: the ${s} leg changes length`);
  }
  capeSheet(j, p.cape, nu, nv, at, print);
  check([...at, ...print].every(Number.isFinite), `${name}: the cape goes nowhere`);
  // Down the middle of the cape, folds and all.
  let run = 0;
  for (let i = 1; i < nv; i++) {
    const [a, b] = [((i - 1) * nu + (nu >> 1)) * 3, (i * nu + (nu >> 1)) * 3];
    run += Math.hypot(at[b]! - at[a]!, at[b + 1]! - at[a + 1]!, at[b + 2]! - at[a + 2]!);
  }
  check(run > 1.1 && run < 1.4, `${name}: the cape is ${run.toFixed(2)} long`);
}
stands("bind", CAPTAIN_BIND);
const poses = Object.entries(CAPTAIN_POSES) as [string, CaptainPose][];
check(poses.length >= 24, `${poses.length} signed poses`);
poses.forEach(([name, p], i) => {
  stands(name, p);
  const [next, q] = poses[(i + 1) % poses.length]!;
  stands(`half way from ${name} to ${next}`, mixPose(p, q, 0.5));
});

// 4. the drawings
const DIR = "src/lib/arcade/captain2d";
const files = readdirSync(DIR).filter((f) => f.endsWith(".data.ts"));
const names = files.map((f) => f.slice(0, -8));
for (const n of names.filter((n) => !n.endsWith("Large"))) check(names.includes(`${n}Large`), `${n}: no large drawing`);
for (const n of ["front", "threeQuarter", "side", "back", "run", "climb", "swing", "crouch", "celebrate", "ready", "coil", "wall", "hang", "hanglow", "soar", "dangle", "danglelow", "victor", "aboveWalk", "aboveSack1", "aboveSack2", "aboveSack3", "aboveSpent"]) check(names.includes(n), `no drawing of ${n}`);
for (const n of names) {
  const d = ((await import(join("..", DIR, `${n}.data.ts`))) as Record<string, CaptainDrawing>)[n]!;
  const [x0, y0, x1, y1] = d.box as [number, number, number, number];
  check(d.layers.length > 10, `${n}: ${d.layers.length} layers`);
  let inside = true;
  for (const [, path] of d.layers as [string, string][])
    for (const outline of path.split("M").slice(1)) {
      check(/^-?\d+ -?\d+l[-\d ]+z$/.test(outline), `${n}: an outline Canvas can't read`);
      const [x, y, ...step] = (outline.match(/-?\d+/g) ?? []).map(Number) as [number, number, ...number[]];
      let [u, v] = [x / 2, y / 2];
      for (let i = 0; i <= step.length; i += 2) {
        inside &&= u >= x0 - 1 && u <= x1 + 1 && v >= y0 - 1 && v <= y1 + 1;
        u += (step[i] ?? 0) / 2;
        v += (step[i + 1] ?? 0) / 2;
      }
    }
  check(inside, `${n}: an outline leaves its box`);
  for (const place of n.startsWith("above") ? ["chest"] : ["handL", "handR", "soleL", "soleR", "head", "chest", "hip"]) {
    const p = d.at[place as "chest"];
    check(!!p && p[0]! >= x0 - 12 && p[0]! <= x1 + 12 && p[1]! >= y0 - 12 && p[1]! <= y1 + 12, `${n}: no ${place} on him`);
  }
}

// 5. who imports them
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
for (const f of walk("src")) {
  const text = readFileSync(f, "utf8");
  if (!f.startsWith("src/lib/three/")) check(!/from "[^"]*captain3d"/.test(text), `${f} imports the 3D Captain outside src/lib/three`);
  if (f.includes("captain2d")) check(!/three/.test(text.replace(/three-art|threeQuarter|three-quarter/g, "")), `${f}: the drawn Captain brings three`);
}

console.log(failures.length ? `captain-joulz-check: FAIL (${failures.length} of ${checks})\n${failures.slice(0, 30).map((f) => `  FAIL ${f}`).join("\n")}` : `captain-joulz-check: PASS (${checks} checks; ${poses.length} 3D poses, ${names.length} drawings)`);
process.exit(failures.length ? 1 : 0);
