/**
 * sports-looks-3d-check (Dec 2026; no browser): the 3D views of Sports part A's signed looks (Flightpath, Swish, Ringer,
 * Puck Rush), built here from the very models the app ships, on a host with no renderer.
 *
 *   bounds    each thing that can be hit stands where the sim has it, its model's own outline within 2 px of the sim's size
 *             (CLAUDE.md rule 3), at 375x667 and 390x844, through the 2D look's own camera;
 *   observe   whole runs drawn: no state is changed;
 *   weight    each game's models and pictures are the packed ones (bytes and bounds) and inside their budget;
 *   loading   the view is asked for on today's stamp, and only the 3D chunk holds three.js.
 *
 *   bun scripts/sports-looks-3d-check.ts [game…]
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { Box3, BufferAttribute, BufferGeometry, Mesh, MeshPhysicalMaterial, PerspectiveCamera, Scene, Vector3, type Object3D } from "three";

import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import type { LookParts } from "../src/lib/three/games/lookKit3d";
import type { PropSet } from "../src/lib/three/loader";
import type { CameraMatrices } from "../src/lib/three/projection";

let failed = 0;
export const ok = (pass: boolean, text: string) => {
  console.log(`${pass ? "PASS" : "FAIL"} ${text}`);
  if (!pass) failed++;
};
export const SCREENS = [{ width: 375, height: 615 }, { width: 390, height: 792 }] as const;
/** And a phone whose home bar covers the scenery's foot (Flightpath, Swish and Ringer run on under it; SceneFoot.tsx). */
const FEET = [...SCREENS.map((s) => ({ ...s, foot: 0 })), { width: 390, height: 779, foot: 34 }] as const;

/** The packed file's models, geometry and material names (its pictures are not needed here). */
export function models(path: string): LookParts {
  const buf = readFileSync(path);
  const n = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + n).toString("utf8"));
  const bin = buf.subarray(28 + n);
  const T = { 5120: Int8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const;
  const read = (i: number, w: number) => {
    const a = json.accessors[i];
    const v = json.bufferViews[a.bufferView];
    const A = T[a.componentType as 5120];
    const step = (v.byteStride ?? w * A.BYTES_PER_ELEMENT) / A.BYTES_PER_ELEMENT;
    const raw = new A(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + v.byteLength));
    const max = a.normalized ? { 5120: 127, 5122: 32767, 5123: 65535 }[a.componentType as 5120]! : 1;
    return Array.from({ length: a.count * w }, (_, k) => raw[Math.floor(k / w) * step + (k % w)]! / max);
  };
  const props = new Map() as Map<string, { geometry: BufferGeometry; material: MeshPhysicalMaterial | MeshPhysicalMaterial[] }>;
  for (const node of json.nodes) {
    const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
    const g = new BufferGeometry();
    const mats = json.meshes[node.mesh].primitives.map((p: { attributes: Record<string, number>; indices: number; material: number }, m: number) => {
      const base = pos.length / 3;
      read(p.attributes["POSITION"]!, 3).forEach((v, i) => pos.push(v * node.scale[i % 3] + (node.translation?.[i % 3] ?? 0)));
      nrm.push(...read(p.attributes["NORMAL"]!, 3));
      uv.push(...(p.attributes["TEXCOORD_0"] === undefined ? Array(((pos.length / 3 - base) * 2)).fill(0) : read(p.attributes["TEXCOORD_0"], 2)));
      const ix = read(p.indices, 1);
      g.addGroup(idx.length, ix.length, m);
      idx.push(...ix.map((i) => i + base));
      const mat = new MeshPhysicalMaterial();
      mat.name = json.materials[p.material].name;
      return mat;
    });
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(nrm), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    if (mats.length === 1) g.clearGroups();
    props.set(node.name, { geometry: g, material: mats.length === 1 ? mats[0] : mats });
  }
  return { props: props as unknown as PropSet, pictures: {} };
}

export function blindHost(): ThreeHost {
  const camera = new PerspectiveCamera();
  return { renderer: null, scene: new Scene(), camera, lost: false, software: false, setCamera: (c: CameraMatrices) => applyToThreeCamera(camera, c), render: () => undefined, dispose: () => undefined } as unknown as ThreeHost;
}

/** Every vertex of a thing, in the scene. */
export function points(o: Object3D): Vector3[] {
  // from the scene down, as a drawn frame does it
  let top = o;
  while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
  const out: Vector3[] = [];
  o.traverse((m) => {
    if (!(m instanceof Mesh) || !m.visible) return;
    const p = m.geometry.getAttribute("position");
    const ix = m.geometry.index;
    const used = ix ? new Set(ix.array) : null;
    for (let i = 0; i < p.count; i++) if (!used || used.has(i)) out.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
  return out;
}
/** How far a round thing reaches from an upright line at (x, z), scene units. */
export const reach = (o: Object3D, x: number, z: number) => Math.max(...points(o).map((p) => Math.hypot(p.x - x, p.z - z)));
export const box = (o: Object3D) => new Box3().setFromPoints(points(o));

/** Where a thing's own outline falls on the screen, css px, through the host's camera as the view last set it. */
export function outline(host: ThreeHost, size: { width: number; height: number }, o: Object3D): { x0: number; x1: number; y0: number; y1: number } {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  host.camera.updateMatrixWorld(true);
  for (const p of points(o)) {
    p.project(host.camera);
    const [x, y] = [((p.x + 1) / 2) * size.width, ((1 - p.y) / 2) * size.height];
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
  }
  return b;
}

/** The packed files against what the app's data says of them. */
export function weight(name: string, id: string, file: string, bytes: number, bounds: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>>, budget: number): void {
  const dir = `public/3d/${id}`;
  const files = readdirSync(dir).filter((f) => f === `${file}.glb` || f.startsWith(`${file}-`));
  const size = files.reduce((a, f) => a + statSync(`${dir}/${f}`).size, 0);
  const { props } = models(`${dir}/${file}.glb`);
  let off = 0;
  for (const [n, b] of Object.entries(bounds)) {
    const g = props.get(n)?.geometry;
    if (!g) { off = Infinity; continue; }
    const got = new Box3().setFromBufferAttribute(g.getAttribute("position") as BufferAttribute);
    [...got.min.toArray().map((v, i) => v - b.min[i]!), ...got.max.toArray().map((v, i) => v - b.max[i]!)].forEach((d) => (off = Math.max(off, Math.abs(d))));
  }
  ok(size === bytes && off < 1e-3 && size <= budget, `${name} 3D weight: ${size.toLocaleString("en-GB")} bytes in ${files.length} files (at most ${budget.toLocaleString("en-GB")}), ${props.size} models as the data file has them`);
}
export function loading(name: string, id: string, supports: boolean, light: readonly string[]): void {
  const heavy = light.filter((f) => !existsSync(f) || /from\s+["']three(\/[^"']*)?["']|import\(["']three|from\s+["']@\/lib\/three\/(games|host|loader)/.test(readFileSync(f, "utf8")));
  const gate = readFileSync("src/lib/three/gate.ts", "utf8");
  ok(supports && heavy.length === 0 && new RegExp(`${id}: \\(\\) => import\\(`).test(gate), `${name} 3D loading: drawn on today's stamp, fetched only by gate.ts; ${light.length} modules of the game hold no three.js${heavy.length ? ` (but ${heavy.join(", ")})` : ""}`);
}

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const wanted = (id: string) => !only.length || only.includes(id);

/* ------------------------------------------------------------------ Flightpath */
if (wanted("bullseye")) {
  const F = await import("../src/lib/arcade/flight10");
  const { default: recipes } = await import("./shots/round-ends/bullseye");
  const L = await import("../src/lib/arcade/flightLook.renderer");
  const { fpLive } = await import("../src/lib/arcade/flight10.renderer");
  const { archeryFieldOn } = await import("../src/lib/three/games/field3d");
  const { FIELD_3D_BOUNDS, FIELD_3D_BYTES } = await import("../src/lib/three/games/field3d.data");
  const { threeView } = await import("../src/lib/three/games/flight3d");
  const parts = models("public/3d/bullseye/field.glb");
  let off = 0, seen = 0, drawn = 0, same = true;
  const judge = (...pairs: [number, number][]) => { for (const [a, b] of pairs) off = Math.max(off, Math.abs(a - b)); seen++; };
  for (const [k, level] of (["easy", "normal", "hard", "expert"] as const).entries()) {
    const G = F.flightGame(level, F.BULLSEYE_REV_SETS);
    let s = G.init(11 + k);
    const host = blindHost();
    const view = archeryFieldOn(host, parts) as unknown as { draw(s: unknown, size: object, ratio: number): void; butt: Mesh; solid: { o: Object3D }[] };
    // a whole round as the recipes play it: twelve scoring arrows, or arrows all over the face and the last past it
    const run = recipes[k % 2 ? "loss-wide" : "win"].audit({ seed: 11 + k, level, bullRev: F.BULLSEYE_REV_SETS } as never);
    const at = new Map(run.events.map((e) => [e.t, e]));
    while (!G.isOver(s)) {
      s = G.step(s, at.get(s.tick + 1) ?? null);
      const before = JSON.stringify(s);
      const size = FEET[Math.floor(s.tick / 37) % 3]!;
      if (fpLive.view) fpLive.view.foot = size.foot;
      view.draw(s, size, 1);
      drawn++;
      if (JSON.stringify(s) !== before) same = false;
      if (s.tick % 37 || G.isOver(s)) continue;
      const now = L.fpLookNow(s, size, { foot: size.foot });
      const { f, pct, shift } = now;
      // the ten rings' edge, round the sim's face
      const groups = view.butt.geometry.groups;
      const mats = view.butt.material as unknown as { name: string }[];
      const only = groups.find((g) => mats[g.materialIndex!]!.name === "face")!;
      const pos = view.butt.geometry.getAttribute("position");
      const ix = view.butt.geometry.index!;
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      view.butt.updateWorldMatrix(true, false);
      host.camera.updateMatrixWorld(true);
      for (let i = only.start; i < only.start + only.count; i++) {
        const p = new Vector3().fromBufferAttribute(pos, ix.getX(i)).applyMatrix4(view.butt.matrixWorld).project(host.camera);
        const [x, y] = [((p.x + 1) / 2) * size.width, ((1 - p.y) / 2) * size.height];
        b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      }
      if (now.jolt === 0) {
        const seenAt = (x: number, y: number) => { const q = L.fpFacePoint(pct, shift.x + x, shift.y + y); return { x: f.ox + q.x * f.s, y: f.oy + q.y * f.s }; };
        const R = F.FP_FACE_R;
        judge([b.x0, seenAt(-R, 0).x], [b.x1, seenAt(R, 0).x], [b.y0, seenAt(0, R).y], [b.y1, seenAt(0, -R).y]);
        // each arrow in it, where it struck
        now.landed.filter((l) => l.stuck && l.alpha === 1).forEach((l) => {
          const q = seenAt(l.a.lx / 256, l.a.ly / 256);
          const d = Math.min(...view.solid.filter((a) => a.o.visible).map((a) => { const p = a.o.position.clone().project(host.camera); return Math.hypot(((p.x + 1) / 2) * size.width - q.x, ((1 - p.y) / 2) * size.height - q.y); }));
          judge([d, 0]);
        });
      }
    }
  }
  ok(off <= 2, `Flightpath 3D bounds: ${seen.toLocaleString("en-GB")} faces and landed arrows within ${off.toFixed(2)} px of the sim's`);
  ok(same, `Flightpath 3D observe: ${drawn.toLocaleString("en-GB")} states of 4 runs drawn, none changed`);
  weight("Flightpath", "bullseye", "field", FIELD_3D_BYTES, FIELD_3D_BOUNDS, 450_000);
  loading("Flightpath", "bullseye", threeView.supports(F.flightGame("normal", F.BULLSEYE_REV_SETS).init(1) as never), ["src/lib/arcade/bullseye.ts", "src/lib/arcade/flight10.ts", "src/lib/arcade/flight10.renderer.ts", "src/lib/arcade/flightLook.renderer.ts", "src/puzzles/bullseye.tsx"]);
}

/* ------------------------------------------------------------------ Puck Rush */
if (wanted("puckrush")) {
  const P = await import("../src/lib/arcade/puckrush");
  const V = await import("../src/lib/arcade/puckrushView");
  const { puckHallOn } = await import("../src/lib/three/games/puckhall3d");
  const { PUCKHALL_3D_BOUNDS, PUCKHALL_3D_BYTES } = await import("../src/lib/three/games/puckhall3d.data");
  const { threeView } = await import("../src/lib/three/games/puckrush3d");
  const tu = (v: number) => v / P.PR_U;
  const parts = models("public/3d/puckrush/puckhall.glb");
  let course = true, bars = 0;
  let off = 0, seen = 0, drawn = 0, same = true;
  for (const rev of [P.PUCKRUSH_REV_STICK, P.PUCKRUSH_REV_BUILD]) for (const level of P.PR_LEVEL_ORDER)
    for (const seed of [2, 4242]) {
      const body = P.prBodyOf({ rev });
      const at = new Map(P.prOracleEvents(seed, level, rev).map((e) => [e.t, e]));
      let s = P.puckRushGameFor(level, rev).init(seed);
      const view = puckHallOn(blindHost(), parts, s) as unknown as { place(s: unknown, view: object): void; draw(s: unknown, size: object, ratio: number): void; keeper: Object3D; puck: Object3D; stick: Object3D; pillars: Object3D[]; bar: Object3D | null };
      while (!s.ended) {
        s = P.prStep(s, at.get(s.tick + 1) ?? null);
        const before = JSON.stringify(s);
        view.draw(s, SCREENS[s.tick % 2]!, 1);
        drawn++;
        if (JSON.stringify(s) !== before) same = false;
        if (s.tick % 97 || s.ended) continue;
        // this serve's own pillars and bar, and no others
        const rules = P.prDealOf(s).rules;
        if (view.pillars.filter((p) => p.visible).length !== rules.pillars.length || !!view.bar?.visible !== !!rules.bar) course = false;
        for (const size of SCREENS) {
          const cam = V.prCamera(size.width, size.height, V.prPlayCam({ rev }));
          const round = (o: Object3D, x: number, y: number, r: number) => {
            off = Math.max(off, Math.abs(reach(o, x, -y) - r) * V.prScaleAt(cam, x, y));
            seen++;
          };
          round(view.stick, tu(s.mx ?? 0), tu(s.my ?? 0), tu(body.stickR));
          round(view.keeper, tu(s.kx), tu(P.PR_KY), tu(rules.keeperR));
          if (s.phase === P.PR_LIVE) round(view.puck, tu(s.x), tu(s.y), tu(body.puckR));
          rules.pillars.forEach(([x, y], i) => round(view.pillars[i]!, tu(x), tu(y), tu(body.pillarR)));
          if (rules.bar && view.bar) {
            bars++;
            const b = box(view.bar);
            const [x, y] = [tu(P.prBarX(P.prDealOf(s), V.prBarClock(s))), tu(rules.bar.y)];
            const px = V.prScaleAt(cam, x, y);
            for (const d of [b.min.x - x + tu(rules.bar.half), b.max.x - x - tu(rules.bar.half), b.max.z + y - tu(P.PR_BAR_HALF_T), b.min.z + y + tu(P.PR_BAR_HALF_T)]) off = Math.max(off, Math.abs(d) * px);
            seen++;
          }
        }
      }
    }
  ok(off <= 2, `Puck Rush 3D bounds: ${seen.toLocaleString("en-GB")} pucks, sticks, keepers, pillars and bars within ${off.toFixed(2)} px of the sim's`);
  ok(course && bars > 0, `Puck Rush 3D course: each serve shows its own pillars and bar (${bars} bars)`);
  ok(same, `Puck Rush 3D observe: ${drawn.toLocaleString("en-GB")} states of 16 runs drawn, none changed`);
  weight("Puck Rush", "puckrush", "puckhall", PUCKHALL_3D_BYTES, PUCKHALL_3D_BOUNDS, 300_000);
  loading("Puck Rush", "puckrush", threeView.supports({ rev: P.PUCKRUSH_REV_STICK } as never), ["src/lib/arcade/puckrush.ts", "src/lib/arcade/puckrushView.ts", "src/lib/arcade/puckrushLook.renderer.ts", "src/lib/arcade/lookFinish.ts", "src/puzzles/puckrush.tsx"]);
}

/* ------------------------------------------------------------------ Ringer */
if (wanted("alleyroll")) {
  const A = await import("../src/lib/arcade/alleyroll");
  const W = await import("../src/lib/arcade/ringer3");
  const L = await import("../src/lib/arcade/ringerLook.renderer");
  const { r3Live } = await import("../src/lib/arcade/ringer3.renderer");
  const { ringer3OracleEvents } = await import("./ringer3-oracle");
  const { ringHallOn } = await import("../src/lib/three/games/ringhall3d");
  const { RINGHALL_3D_BOUNDS, RINGHALL_3D_BYTES } = await import("../src/lib/three/games/ringhall3d.data");
  const { threeView } = await import("../src/lib/three/games/ringer3d");
  type S = import("../src/lib/arcade/ringer3").Ar3State;
  const parts = models("public/3d/alleyroll/ringhall.glb");
  const R = A.AR_BALL_R / 132;
  let off = 0, seen = 0, drawn = 0, same = true;
  const judge = (...pairs: [number, number][]) => { for (const [a, b] of pairs) off = Math.max(off, Math.abs(a - b)); seen++; };
  for (const [k, level] of (["easy", "normal", "hard", "expert"] as const).entries()) {
    const seed = 7 + k;
    const G = W.ringer3Game(level, W.ALLEYROLL_REV_SUM);
    const at = new Map((ringer3OracleEvents(seed, level, W.ALLEYROLL_REV_SUM) ?? []).map((e) => [e.t, e]));
    let s = G.init(seed) as S;
    const host = blindHost();
    const view = ringHallOn(host, parts, s) as unknown as { draw(s: unknown, size: object, ratio: number): void; cups: { gold: Object3D; plain: Object3D }[]; balls: Object3D[]; pin: Object3D };
    while (!G.isOver(s)) {
      s = G.step(s, at.get(s.tick + 1) ?? null) as S;
      const before = JSON.stringify(s);
      const size = FEET[Math.floor(s.tick / 151) % 3]!;
      if (r3Live.view) r3Live.view.foot = size.foot;
      view.draw(s, size, 1);
      drawn++;
      if (JSON.stringify(s) !== before) same = false;
      if (s.tick % 151 || G.isOver(s)) continue;
      const f = L.rlFrame(size);
      W.ar3Cups(s.r3, s.tick).forEach((q, i) => {
        const c = view.cups[i]!;
        const r = s.r3.catchR + A.AR_BALL_R;
        const ring = Array.from({ length: 48 }, (_, n) => L.rlAt(f, L.rlBoard(q.x / 256 + r * Math.cos((n * Math.PI) / 24), q.y / 256 + r * Math.sin((n * Math.PI) / 24), W.AR3_RING_H)));
        const b = outline(host, size, c.gold.visible ? c.gold : c.plain);
        judge([b.x0, Math.min(...ring.map((p) => p.x))], [b.x1, Math.max(...ring.map((p) => p.x))], [b.y0, Math.min(...ring.map((p) => p.y))]);
      });
      if (s.r3.pinX !== null) {
        const b = outline(host, size, view.pin.children[1]!); // [its shade, its post, its cap]
        judge([b.x0, L.rlAt(f, L.rlLane(s.r3.pinX - W.AR3_PIN_R, W.AR3_PIN_Y)).x], [b.x1, L.rlAt(f, L.rlLane(s.r3.pinX + W.AR3_PIN_R, W.AR3_PIN_Y)).x]);
      }
      if (s.phase === A.AR_ROLL || s.phase === A.AR_WAIT) {
        const [x, y] = s.phase === A.AR_WAIT ? [0, 0] : [s.x / 256, s.y / 256];
        const ball = view.balls.find((o) => o.visible)!;
        const b = outline(host, size, ball);
        const c = L.rlBall(f, x, y);
        const r = L.rlPx(f, L.rlLane(x, y, R), R);
        if (s.phase === A.AR_ROLL) judge([b.x0, c.x - r], [b.x1, c.x + r], [b.y0, c.y - r]);
        else judge([b.x1 - b.x0, 2 * r]);
      }
    }
  }
  ok(off <= 2, `Ringer 3D bounds: ${seen.toLocaleString("en-GB")} cups, pins and balls within ${off.toFixed(2)} px of the sim's`);
  ok(same, `Ringer 3D observe: ${drawn.toLocaleString("en-GB")} states of 4 runs drawn, none changed`);
  weight("Ringer", "alleyroll", "ringhall", RINGHALL_3D_BYTES, RINGHALL_3D_BOUNDS, 700_000);
  loading("Ringer", "alleyroll", threeView.supports({ rev: W.ALLEYROLL_REV_SUM } as never), ["src/lib/arcade/alleyroll.ts", "src/lib/arcade/ringer3.ts", "src/lib/arcade/ringer3.renderer.ts", "src/lib/arcade/ringerLook.renderer.ts", "src/puzzles/alleyroll.tsx"]);
}

/* ------------------------------------------------------------------ Swish */
if (wanted("bintoss")) {
  const W = await import("../src/lib/arcade/swish10");
  const { SWISH12_DEAL } = await import("../src/lib/duel/swishDealV12.server");
  const { sw12OracleEvents } = await import("./sports-controls/swish-routes");
  const L = await import("../src/lib/arcade/swishLook.renderer");
  const { swLive } = await import("../src/lib/arcade/swish10.renderer");
  const { swPx, swScene, swScreen } = await import("../src/lib/arcade/swishLayout");
  const { swishHallOn } = await import("../src/lib/three/games/swishhall3d");
  const { SWISHHALL_3D_BOUNDS, SWISHHALL_3D_BYTES } = await import("../src/lib/three/games/swishhall3d.data");
  const { threeView } = await import("../src/lib/three/games/swish3d");
  const parts = models("public/3d/bintoss/swishhall.glb");
  let off = 0, seen = 0, drawn = 0, same = true;
  const judge = (...pairs: [number, number][]) => { for (const [a, b] of pairs) off = Math.max(off, Math.abs(a - b)); seen++; };
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const [seed, ...calls] = SWISH12_DEAL[level][1]! as [number, ...number[]];
    const G = W.swishGame(level, W.BINTOSS_REV_FLICK, calls);
    const at = new Map(sw12OracleEvents(seed, level, calls).map((e) => [e.t, e]));
    let s = G.init(seed);
    const host = blindHost();
    const view = swishHallOn(host, parts) as unknown as { draw(s: unknown, size: object, ratio: number): void; items: { at: Object3D; give: Object3D; head?: Object3D }[]; bin: Object3D; papers: { group: Object3D }[] };
    while (!G.isOver(s)) {
      s = G.step(s, at.get(s.tick + 1) ?? null);
      const before = JSON.stringify(s);
      const size = FEET[Math.floor(s.tick / 53) % 3]!;
      if (swLive.view) swLive.view.foot = size.foot;
      view.draw(s, size, 1);
      drawn++;
      if (JSON.stringify(s) !== before) same = false;
      if (s.tick % 53 || G.isOver(s)) continue;
      const f = L.swLookFrame(size);
      const p = (x: number, z: number, h: number) => swScreen(f.cam, swScene(x, z, h));
      const setup = s.setups[s.throwIndex]!;
      // what stands still: its solid block's sides and top (a fan is only wind: nothing hits it)
      if (s.phase === W.SW_READY)
        setup.items.forEach((it, i) => {
          if (it.kind === W.SW_FAN) return;
          const k = W.SW_ITEMS[it.kind]!;
          const c = L.swSimCorners(it, s.tick);
          const all = c.flatMap(([x, z]) => (it.kind === W.SW_GLASS ? [p(x, z, k.h1)] : [p(x, z, 0), p(x, z, k.h1)]));
          const b = outline(host, size, view.items[i]!.give);
          judge([b.x0, Math.min(...all.map((q) => q.x))], [b.x1, Math.max(...all.map((q) => q.x))], [b.y0, Math.min(...c.map(([x, z]) => p(x, z, k.h1).y))]);
        });
      const b = W.swBucketAt(setup, s.tick);
      const [bx, bz] = [b.x / 256, b.z / 256];
      const r = swPx(f.cam, swScene(bx, bz, W.SW_RIM_H), W.SW_RIM_R);
      const bin = outline(host, size, view.bin);
      judge([bin.x0, p(bx, bz, W.SW_RIM_H).x - r], [bin.x1, p(bx, bz, W.SW_RIM_H).x + r], [bin.y0, p(bx, bz + W.SW_RIM_R, W.SW_RIM_H).y]);
      if (s.phase === W.SW_FLY) {
        const [x, z, h] = [s.ball!.x / 256, s.ball!.z / 256, s.ball!.h / 256];
        const c = p(x, z, h);
        const q = swPx(f.cam, swScene(x, z, h), W.SW_BALL_R);
        const paper = view.papers.map((o) => o.group).filter((o) => o.visible).map((o) => outline(host, size, o)).sort((a, d) => Math.abs((a.x0 + a.x1) / 2 - c.x) + Math.abs((a.y0 + a.y1) / 2 - c.y) - Math.abs((d.x0 + d.x1) / 2 - c.x) - Math.abs((d.y0 + d.y1) / 2 - c.y))[0]!;
        judge([paper.x0, c.x - q], [paper.x1, c.x + q], [paper.y0, c.y - q]);
      }
    }
  }
  ok(off <= 2, `Swish 3D bounds: ${seen.toLocaleString("en-GB")} objects, bins and papers within ${off.toFixed(2)} px of the sim's`);
  ok(same, `Swish 3D observe: ${drawn.toLocaleString("en-GB")} states of 4 runs drawn, none changed`);
  weight("Swish", "bintoss", "swishhall", SWISHHALL_3D_BYTES, SWISHHALL_3D_BOUNDS, 950_000);
  loading("Swish", "bintoss", threeView.supports({ rev: W.BINTOSS_REV_FLICK } as never), ["src/lib/arcade/binToss.ts", "src/lib/arcade/swish10.ts", "src/lib/arcade/swish10.renderer.ts", "src/lib/arcade/swishLook.renderer.ts", "src/puzzles/binToss.tsx"]);
}

console.log(failed ? `FAIL sports-looks-3d: ${failed} failed` : "PASS sports-looks-3d");
process.exit(failed ? 1 : 0);
