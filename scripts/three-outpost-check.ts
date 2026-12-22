/**
 * three-outpost-check (Dec 2026; no browser): Outpost's 3D view (src/lib/three/games/outpost3d.ts) and its 2D renderer
 * against the rules they must keep.
 *
 *  1. Projection: three.js's camera, set from the shared camera (outpost.renderer.ts opFieldCamera → opSceneCamera),
 *     projects every ground and tower point exactly where the 2D renderer's opProject does, at every field size the stage
 *     uses, at every level, in play and at the finish.
 *  2. The bounds rule (CLAUDE.md rule 3): over the oracle's runs at every level, with the real view placing every piece,
 *     on 375- and 390-px-wide fields: every live orb is drawn at the sim's own point on its road (within 2 px); every
 *     tower stands on its socket's centre (within 2 px), and its widest plinth stays inside the socket the sim builds on
 *     (OP_PADR, within 2 px); the core and the portals stand on the sim's core and gates.
 *  3. Tap circles: every socket and tower has a 48 px tap circle, and no two touch, at every level, at every field size,
 *     for every mix of built and empty sockets; a tap on each centre finds its own socket.
 *  4. Observe only (rule 1): the oracle's runs replay with the real view drawing every third state (on a host with no
 *     renderer): no state changes, and the score (200), final tick and state equal replayOutpostRun's.
 *  5. The switch and loading: the view is registered and loaded by a dynamic import, the stage asks for it, and the light
 *     modules (the scene numbers, the models, the 2D renderer, the sim, the stage, the replay) never import three.js.
 *
 *   bun scripts/three-outpost-check.ts
 */
import { readFileSync } from "node:fs";
import { Box3, Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import {
  OP_CHECKPOINT_INTERVAL, OP_CHECKPOINT_KEYS, OP_FLYER, OP_LEVELS, OP_ORB_KEYS, OP_U, opCheckpoint, opCrossingDeal, opDealOf, opMap, opMapOf, opOrbXY,
  outpostGameFor, type OpCheckpoint, type OpLevel, type OpMapKey, type OpState,
} from "../src/lib/arcade/outpost";
import { OP_CROSSING_SETS } from "../src/lib/arcade/outpostCrossing";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { OP_FLY_Z, OP_ORB_LIFT, OP_ORB_R, OP_PADR, OP_TAP_PX, opProject, type OpKind, type Vec3 } from "../src/lib/arcade/outpostScene";
import { opFieldCamera, opPadAt, opTapCentres } from "../src/lib/arcade/outpost.renderer";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { replayOutpostRun } from "../src/lib/duel/outpost";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import { project, type CameraMatrices } from "../src/lib/three/projection";
import { opSceneCamera, outpostViewOn } from "../src/lib/three/games/outpost3d";
import { outpostOracleRun } from "./outpost-oracle";
import { crossingRunString, OUTPOST_CROSSING_BANK } from "./outpost-crossing-deal";
import { candidateSeed, readWitnesses } from "./strategy-deal-lib";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
const mu = (v: number) => v / OP_U;
const S = (p: Vec3): Vec3 => [p[0], p[2], -p[1]];
/** The play field's sizes (CSS px): the mockup's world, the stage's field on a 375 × 667 and a 390 × 844 phone, a taller one. */
const SIZES = [
  { width: 359, height: 471 },
  { width: 375, height: 455 },
  { width: 390, height: 616 },
  { width: 390, height: 700 },
];

/** `rev` 2 (22 Dec 2026): The Crossing, the stored runs of its proved deal. */
interface Run { seed: number; level: OpLevel; raw: string; rev: 1 | 2 }
const RUNS: Run[] = [];
for (const level of OP_LEVELS) for (const seed of [1, 77]) RUNS.push({ seed, level, raw: outpostOracleRun(seed, level).raw, rev: 1 });
for (const level of OP_LEVELS) {
  const w = readWitnesses(OUTPOST_CROSSING_BANK.witness).witnesses.find((v) => v.level === level)!;
  RUNS.push({ seed: candidateSeed(w.i), level, raw: crossingRunString(candidateSeed(w.i), level, decodeInputEvents(w.log)), rev: 2 });
}
/** Every map drawn: outpostRev 1's by level, and The Crossing with each of its socket sets. */
const MAPS: OpMapKey[] = [...OP_LEVELS, ...OP_LEVELS.flatMap((l) => OP_CROSSING_SETS[l].map((_, n) => `crossing-${l}-${n}` as OpMapKey))];
/** A state on each map (the tap circles go by the state). */
const stateOn = (key: OpMapKey): { seed: number; lv: number; rev: number } => {
  const level = (key.startsWith("crossing-") ? key.split("-")[1] : key) as OpLevel;
  const lv = OP_LEVELS.indexOf(level);
  if (key === level) return { seed: 1, lv, rev: 1 };
  for (let seed = 1; ; seed++) if (opCrossingDeal(seed, level).x!.mapKey === key) return { seed, lv, rev: 2 };
};

const runner = ({ level, rev }: Pick<Run, "level" | "rev">) =>
  makeArcadeRun<OpState, OpCheckpoint>({ tag: "outpost", game: outpostGameFor(level, rev), checkpoint: opCheckpoint, keys: OP_CHECKPOINT_KEYS, interval: OP_CHECKPOINT_INTERVAL });
function statesOf(run: Run, every: number): OpState[] {
  const out: OpState[] = [];
  runner(run).replay(run.seed, run.raw, (s) => {
    if (s.tick % every === 0 || s.ended) out.push(JSON.parse(JSON.stringify(s)) as OpState);
  });
  return out;
}
function fakeHost(): ThreeHost {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  return {
    renderer: null as never,
    scene,
    camera,
    lost: false,
    setCamera: (c: CameraMatrices) => applyToThreeCamera(camera, c),
    render: () => undefined,
    dispose: () => undefined,
  } as never;
}
const px = (cam: CameraMatrices, a: Vec3, b: Vec3): number => {
  const p = project(cam, a);
  const q = project(cam, b);
  return Math.hypot(p.x - q.x, p.y - q.y);
};

// ------------------------------------------------------------------------------------------------- 1. projection
{
  let worst = 0;
  let n = 0;
  for (const level of MAPS) {
    const mp = opMap(level);
    const pts: Vec3[] = [
      ...mp.pads.flatMap((q) => [[mu(q[0]), mu(q[1]), 0], [mu(q[0]), mu(q[1]), 1.35]] as Vec3[]),
      ...mp.paths.flatMap((p) => p.pts.map((q) => [mu(q[0]), mu(q[1]), p.flown ? OP_FLY_Z : 0] as Vec3)),
      [mu(mp.core[0]), mu(mp.core[1]), 2.4],
    ];
    for (const size of SIZES) {
      for (const kind of ["play", "fin"] as OpKind[]) {
        const cam = opFieldCamera(level, size.width, size.height, kind);
        const three = opSceneCamera(cam, size.width, size.height);
        for (const p of pts) {
          const a = opProject(cam, size.width, size.height, p);
          const b = project(three, S(p));
          worst = Math.max(worst, Math.hypot(a[0] - b.x, a[1] - b.y));
          n++;
        }
      }
    }
  }
  if (worst <= 0.01) pass(`projection: three.js's camera projects ${n.toLocaleString("en-GB")} socket, road and core points where the 2D renderer does at every level and field size, in play and at the finish (worst ${worst.toFixed(4)} px)`);
  else fail(`projection: three.js's camera is ${worst.toFixed(3)} px off the 2D renderer's`);
}

// --------------------------------------------------------------------------------------------------- 2. bounds
{
  const worst = { orb: 0, tower: 0, plinth: 0, core: 0, gate: 0 };
  const counts = { orb: 0, tower: 0, plinth: 0, core: 0, gate: 0 };
  const outside: string[] = [];
  const note = (k: keyof typeof worst, d: number, what: string) => {
    counts[k]++;
    worst[k] = Math.max(worst[k], d);
    if (d > 2 && outside.length < 10) outside.push(`${what}: ${d.toFixed(2)} px`);
  };
  for (const run of RUNS) {
    const states = statesOf(run, 30);
    const host = fakeHost();
    const view = outpostViewOn(host as never);
    const deal = opDealOf(states[0]!);
    const mp = opMapOf(deal);
    for (const s of states) {
      view.draw(s, SIZES[0]!, 1);
      host.scene.updateMatrixWorld(true);
      for (const size of SIZES.slice(1, 3)) {
        const cam = opFieldCamera(mp.level, size.width, size.height, s.ended ? "fin" : "play");
        const three = opSceneCamera(cam, size.width, size.height);
        // Orbs: the view's shell mesh against the sim's point.
        const shells = (view as unknown as { orbs: { shell: Mesh }[] }).orbs;
        deal.orbs.forEach((orb, i) => {
          if (s.st[i] !== 1) return;
          const mesh = shells[i]?.shell;
          if (!mesh || !mesh.visible) {
            note("orb", 99, `orb ${i} (seed ${run.seed}, ${run.level}, tick ${s.tick}) not drawn`);
            return;
          }
          const [ux, uy] = opOrbXY(deal, s, i);
          const z = orb.ty === OP_FLYER ? OP_FLY_Z : OP_ORB_R[OP_ORB_KEYS[orb.ty]!] + OP_ORB_LIFT;
          const at = mesh.getWorldPosition(new Vector3());
          note("orb", px(three, [at.x, at.y, at.z], S([mu(ux), mu(uy), z])), `orb ${i} (seed ${run.seed}, ${run.level}, tick ${s.tick}, ${size.width} px)`);
        });
        // Towers: the built group's meshes, one footprint per socket.
        const towers = (view as unknown as { towers: import("three").Group | null }).towers;
        if (towers) {
          const box = new Box3();
          s.tw.forEach((t, i) => {
            if (t < 0) return;
            const q = mp.pads[i]!;
            const cx = mu(q[0]);
            const cy = mu(q[1]);
            box.makeEmpty();
            towers.traverse((o) => {
              if (!(o instanceof Mesh)) return;
              const pos = o.geometry.getAttribute("position");
              const v = new Vector3();
              for (let k = 0; k < pos.count; k++) {
                v.set(pos.getX(k), pos.getY(k), pos.getZ(k)).applyMatrix4(o.matrixWorld);
                if (v.y >= 0.5) continue;
                // the vertex's own socket: the nearest built one
                let near = -1;
                let nd = Infinity;
                s.tw.forEach((tt, j) => {
                  if (tt < 0) return;
                  const dd = Math.hypot(v.x - mu(mp.pads[j]![0]), -v.z - mu(mp.pads[j]![1]));
                  if (dd < nd) {
                    nd = dd;
                    near = j;
                  }
                });
                if (near === i) box.expandByPoint(v);
              }
            });
            if (box.isEmpty()) {
              note("tower", 99, `tower ${i} (seed ${run.seed}, ${run.level}) not drawn`);
              return;
            }
            const c = box.getCenter(new Vector3());
            note("tower", px(three, [c.x, 0, c.z], S([cx, cy, 0])), `tower ${i}'s centre off its socket (seed ${run.seed}, ${run.level}, ${size.width} px)`);
            // The plinth's widest reach against the socket's edge, measured outward along the screen's across axis.
            const reach = Math.max(c.x - box.min.x, box.max.x - c.x, c.z - box.min.z, box.max.z - c.z);
            const over = Math.max(0, reach - OP_PADR);
            note("plinth", px(three, S([cx + OP_PADR, cy, 0]), S([cx + OP_PADR + over, cy, 0])), `tower ${i}'s plinth past its socket (seed ${run.seed}, ${run.level})`);
          });
        }
        // The core and the portals.
        const statics = (view as unknown as { statics: import("three").Group | null }).statics;
        if (statics) {
          const near = (x: number, y: number, r: number): Vector3 | null => {
            const b = new Box3();
            statics.traverse((o) => {
              if (!(o instanceof Mesh)) return;
              const pos = o.geometry.getAttribute("position");
              const v = new Vector3();
              for (let k = 0; k < pos.count; k++) {
                v.set(pos.getX(k), pos.getY(k), pos.getZ(k)).applyMatrix4(o.matrixWorld);
                if (Math.hypot(v.x - x, -v.z - y) < r) b.expandByPoint(v);
              }
            });
            return b.isEmpty() ? null : b.getCenter(new Vector3());
          };
          if (s.tick % 600 === 0 || s.ended) {
            const cc = near(mu(mp.core[0]), mu(mp.core[1]), 1.2);
            if (cc) note("core", px(three, [cc.x, 0, cc.z], S([mu(mp.core[0]), mu(mp.core[1]), 0])), `the core off the sim's core (${run.level})`);
            else note("core", 99, `no core drawn (${run.level})`);
            for (const g of mp.gates) {
              const gc = near(mu(g[0]), mu(g[1]), 0.9);
              if (gc) note("gate", px(three, [gc.x, 0, gc.z], S([mu(g[0]), mu(g[1]), 0])), `a portal off the sim's gate (${run.level})`);
              else note("gate", 99, `no portal drawn (${run.level})`);
            }
          }
        }
      }
    }
    view.dispose();
  }
  if (outside.length) for (const o of outside) fail(`bounds: ${o}`);
  else if (!counts.orb || !counts.tower || !counts.core || !counts.gate) fail(`bounds: nothing measured (${JSON.stringify(counts)})`);
  else
    pass(
      `bounds: over ${RUNS.length} oracle runs at every level on 375- and 390-px fields, orbs (${counts.orb.toLocaleString("en-GB")}) are drawn on the sim's point, towers (${counts.tower.toLocaleString("en-GB")}) on their socket with the plinth inside it, the core and portals (${counts.core + counts.gate}) on the sim's, all within 2 px (worst px: orb ${worst.orb.toFixed(2)}, tower ${worst.tower.toFixed(2)}, plinth ${worst.plinth.toFixed(2)}, core ${worst.core.toFixed(2)}, portal ${worst.gate.toFixed(2)})`,
    );
}

// ---------------------------------------------------------------------------------------------- 3. tap circles
{
  let closest = Infinity;
  let mixes = 0;
  const bad: string[] = [];
  for (const level of MAPS) {
    const on = stateOn(level);
    const n = opMap(level).pads.length;
    for (const size of SIZES) {
      for (let mask = 0; mask < 1 << n; mask++) {
        const tw = Array.from({ length: n }, (_, i) => ((mask >> i) & 1 ? 0 : -1));
        const s = { ...on, tw, ended: 0 };
        const c = opTapCentres(s, size);
        mixes++;
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const d = Math.hypot(c[i]![0] - c[j]![0], c[i]![1] - c[j]![1]);
            closest = Math.min(closest, d);
            if (d <= OP_TAP_PX && bad.length < 6) bad.push(`${level} at ${size.width}×${size.height}: sockets ${i} and ${j} ${d.toFixed(1)} px apart (built ${mask.toString(2)})`);
          }
          const r = OP_TAP_PX / 2;
          const inField = c[i]![0] - r >= 0 && c[i]![0] + r <= size.width && c[i]![1] - r >= 0 && c[i]![1] + r <= size.height;
          if (!inField && bad.length < 6) bad.push(`${level} at ${size.width}×${size.height}: socket ${i}'s circle leaves the field`);
          if (opPadAt(s, size, c[i]![0], c[i]![1]) !== i && bad.length < 6) bad.push(`${level} at ${size.width}×${size.height}: a tap on socket ${i}'s centre finds another`);
        }
      }
    }
  }
  if (bad.length) for (const b of bad) fail(`taps: ${b}`);
  else pass(`taps: every socket and tower has a ${OP_TAP_PX} px circle inside the field, no two touch (closest centres ${closest.toFixed(1)} px apart) and a tap on each finds its own socket, over ${mixes.toLocaleString("en-GB")} built/empty mixes at every level and field size`);
}

// ------------------------------------------------------------------------------------------------ 4. observe only
{
  let draws = 0;
  const bad: string[] = [];
  for (const run of RUNS) {
    let view: ReturnType<typeof outpostViewOn> | null = null;
    let n = 0;
    const observed = runner(run).replay(run.seed, run.raw, (state) => {
      if (n++ % 3 !== 0) return;
      const before = JSON.stringify(state);
      view ??= outpostViewOn(fakeHost() as never);
      view.draw(state, { width: 390, height: 616 }, 2);
      draws++;
      if (JSON.stringify(state) !== before && bad.length < 5) bad.push(`seed ${run.seed} (${run.level}): the view changed the state at tick ${state.tick}`);
    });
    (view as ReturnType<typeof outpostViewOn> | null)?.dispose();
    const server = replayOutpostRun(run.seed, run.raw, run.rev, run.level === "normal" ? undefined : run.level);
    const same = observed.score === server.score && observed.state.tick === server.state.tick && JSON.stringify(observed.state) === JSON.stringify(server.state) && server.score === 200;
    if (!same && bad.length < 5) bad.push(`seed ${run.seed} (${run.level}): ${observed.score} at tick ${observed.state.tick} with the view, ${server.score} at tick ${server.state.tick} on the server`);
  }
  if (bad.length) for (const b of bad) fail(`observe only: ${b}`);
  else pass(`observe only: ${RUNS.length} proved runs (3 a level) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score (200), final tick and state equals replayOutpostRun's`);
}

// ------------------------------------------------------------------------------------------- 5. switch and loading
{
  const gate = readFileSync(new URL("../src/lib/three/gate.ts", import.meta.url), "utf8");
  const stage = readFileSync(new URL("../src/puzzles/outpost.tsx", import.meta.url), "utf8");
  const light = [
    "src/lib/arcade/outpostScene.ts", "src/lib/arcade/outpostModel.ts", "src/lib/arcade/outpost.renderer.ts", "src/lib/arcade/outpost.ts",
    "src/lib/arcade/outpostMap.data.ts", "src/lib/arcade/outpostCrossing.ts", "src/lib/arcade/outpostCrossing.data.ts", "src/puzzles/outpost.tsx", "src/lib/duel/outpost.ts",
  ];
  const heavy = light.filter((f) => /from\s+["']three["']|import\(\s*["']three["']\)/.test(readFileSync(new URL(`../${f}`, import.meta.url), "utf8")));
  const ok = typeof THREE_VIEWS["outpost" as keyof typeof THREE_VIEWS] === "function" && /outpost:\s*\(\)\s*=>\s*import\("@\/lib\/three\/games\/outpost3d"\)/.test(gate) && /view3d/.test(stage);
  if (ok && !heavy.length) pass("switch: the 3D view is registered by a dynamic import, the stage asks for it, and the light modules never import three.js");
  else fail(`switch: registered ${ok}; three.js imported by ${heavy.join(", ") || "none"}`);
}

if (failures) {
  console.log(`FAIL three-outpost-check: ${failures} failed`);
  process.exit(1);
}
console.log("PASS three-outpost-check");
