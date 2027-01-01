/**
 * Downhill's pictures for its flat view, all from its own signed 3D view: the final Captain on his skis from the chase
 * camera at every lean and turn it shows; the chalets, spruces, church and people beside the course; the sky and peaks.
 */
import { Group, Mesh, type BufferGeometry, type InstancedMesh, type Object3D } from "three";
import type { DownhillState } from "../../../src/lib/arcade/downhill";
import { mtnHill } from "../../../src/lib/three/games/downhillMtnLayout";
import { dvHill } from "../../../src/lib/arcade/downhillView";
import { dh3dPlayPose, dh3dS } from "../../../src/lib/three/games/downhill3dLayout";
import { DownhillMtnView } from "../../../src/lib/three/games/downhillMtnView";
import { SkiCaptain, skierPose, type SkierPose } from "../../../src/lib/three/games/downhillCaptain";
import { blockPose, pushPose } from "../../../src/lib/three/games/downhillRacePose";
import type { SkiPose } from "../../../src/lib/three/games/sportsCaptainPose";
import { CAST_SHINE } from "../../../src/lib/three/captain3d";
import { CAPTAIN_3D_URL } from "../../../src/lib/three/captain3d.data";
import { createHost } from "../../../src/lib/three/host";
import { loadProps } from "../../../src/lib/three/loader";
import { cameraMatrices, project } from "../../../src/lib/three/projection";
import { DOWNHILL_LEANS, DOWNHILL_YAWS } from "../../../src/lib/arcade/downhillCuts";
import { downhillGameFor } from "../../../src/lib/arcade/downhill";
import { withCharacter, type CharacterId } from "../../../src/lib/arcade/cast/cast";
import { loadModelColours } from "../../../src/lib/arcade/cast/castModel";
import { cutOut, pack, type Cut } from "./kit";

const who = (window as unknown as { __CAST?: CharacterId | null }).__CAST ?? null;
CAST_SHINE.on = false; // colours alone: the flat view lays them at the Captain's own brightness
await loadModelColours(who);

const W = 390, H = 792, RATIO = 1.35;
const canvas = document.createElement("canvas"), host = createHost(canvas, () => {}, { alpha: true })!;
const state = downhillGameFor("normal", 3).init(231797883) as DownhillState;
const view = new DownhillMtnView(host, null, await loadProps(CAPTAIN_3D_URL), state);
const hill = mtnHill(dvHill(state.plan), dh3dS(state.plan.finish)), S = 200, y = hill.y(S);
view.draw(state, { width: W, height: H }, 1, 0);
const keep = (o: Object3D): boolean => o === view.cap || "isLight" in o || (o as { isDirectionalLight?: boolean }).isDirectionalLight === true;
for (const o of host.scene.children) if (!keep(o)) o.visible = false;
// Lights may stand in a group: show those groups with only their lights.
host.scene.traverse((o) => {
  if (!("isLight" in o)) return;
  for (let p = o.parent; p && p !== host.scene; p = p.parent) {
    if (p.visible) continue;
    p.visible = true;
    for (const c of p.children) if (!("isLight" in c)) c.visible = false;
  }
});
host.scene.background = null;
host.scene.fog = null;
const cam = cameraMatrices(dh3dPlayPose(0, S, 0, { tuck: 0, push: 0 }, W / H, hill), W, H);
view.world.sun.position.sub(view.world.sun.target.position).add({ x: 0, y, z: -S } as never);
view.world.sun.target.position.set(0, y, -S);
view.world.sun.target.updateMatrixWorld();
const cuts: Cut[] = [];
const full = (p: Partial<SkierPose>): SkiPose => skierPose({ lean: 0, tuck: 0, plant: 0, drive: 0, rest: 0, ...p });
function man(name: string, p: Partial<SkierPose>, yaw: number, cap = view.cap, q = full(p)): void {
  withCharacter(who, () => cap.stand(q, 0.35, 0.5, Math.atan(hill.slope(S)) * (Math.cos(yaw) - 0.6)));
  cap.rotation.set(-Math.atan(hill.slope(S)) * 0.6, -yaw, 0, "YXZ");
  cap.position.set(0, y, -S);
  host.setCamera(cam);
  host.render(W, H, RATIO);
  const at = project(cam, [0, y, -S]), a = project(cam, [-0.5, y, -S]), b = project(cam, [0.5, y, -S]);
  cuts.push(cutOut(name, canvas, at.x * RATIO, at.y * RATIO, (b.x - a.x) * RATIO));
}
const part = (window as unknown as { __PART: string }).__PART;
if (part === "skier") {
  DOWNHILL_LEANS.forEach((lean, i) => DOWNHILL_YAWS.forEach((yaw, j) => man(`s${i}${j}`, { lean }, yaw)));
  DOWNHILL_LEANS.forEach((lean, i) => man(`t${i}`, { lean, tuck: 1 }, lean * 0.12));
  man("half", { tuck: 0.5 }, 0);
  man("plant", { plant: 1 }, 0);
  man("drive", { drive: 1 }, 0);
  man("rest", { rest: 1 }, 0);
  pack(cuts, 1400, who ? 0.6 : 0.82);
}

// The race's skier (downhillRev 5): his dark poles, the push and the arm over a pole.
if (part === "race") {
  const him = new SkiCaptain(await loadProps(CAPTAIN_3D_URL), false, {}), rest = full({}), over = { x: 0, s: 0 };
  host.scene.add(him);
  view.cap.visible = false;
  DOWNHILL_LEANS.forEach((lean, i) => DOWNHILL_YAWS.forEach((yaw, j) => man(`s${i}${j}`, { lean }, yaw, him)));
  DOWNHILL_LEANS.forEach((lean, i) => man(`t${i}`, { lean, tuck: 1 }, lean * 0.12, him));
  man("half", { tuck: 0.5 }, 0, him);
  man("rest", { rest: 1 }, 0, him);
  man("reach", {}, 0, him, pushPose(rest, null, 1, 0).q);
  man("bite", {}, 0, him, pushPose(rest, { age: 0, let: -1, worth: 1, ...over }, 0, 0).q);
  man("press", {}, 0, him, pushPose(rest, { age: 0.16, let: -1, worth: 1, ...over }, 0, 0.6).q);
  man("flung", {}, 0, him, pushPose(rest, { age: 0.32, let: 0.17, worth: 1, ...over }, 0, 2).q);
  man("overl", {}, 0, him, blockPose(full({ lean: -0.7 }), 1, -1));
  man("overr", {}, 0, him, blockPose(full({ lean: 0.7 }), 1, 1));
  him.visible = false;
  pack(cuts, 1400, who ? 0.6 : 0.82);
}

/* What stands beside the course, from 40 m back and 8 m up, its foot the anchor. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the world's own parts, read by a tool
const world = view.world as any;
view.cap.visible = false;
function thing(name: string, o: Object3D, tall: number, px: number, yaw = 0): void {
  host.scene.add(o);
  o.visible = true;
  o.position.set(0, y, -S);
  o.rotation.y = yaw;
  const w = 900, h = 700, eye = [0, y + 8, -S + 40] as [number, number, number];
  const c = cameraMatrices({ eye, target: [0, y + tall * 0.5, -S], up: [0, 1, 0], fovY: (2 * Math.atan((tall * 0.72) / 40) * 180) / Math.PI, near: 0.5, far: 1600 }, w, h);
  host.setCamera(c);
  host.render(w, h, 1);
  o.visible = false;
  const q = project(c, [0, y, -S]), a = project(c, [-0.5, y, -S]), b = project(c, [0.5, y, -S]), full = cutOut(name, canvas, q.x, q.y, b.x - a.x);
  cuts.push(cutOut(name, canvas, q.x, q.y, b.x - a.x, px / full.image.height));
}
if (part === "land") {
  const kinds = [...new Set<BufferGeometry>(world.trees.map((t: { full: BufferGeometry }) => t.full))];
  kinds.forEach((g, i) => {
    const m = new Mesh(g, world.trees[0].mesh.material);
    m.scale.setScalar(10);
    thing(`tree${i}`, m, 10, 230);
  });
  const chunk = world.near.map((n: { what: Object3D[] }) => n.what).find((w: Object3D[]) => w.length === 6 && w.every((o) => (o as InstancedMesh).isInstancedMesh)) as InstancedMesh[];
  for (const k of [0, 1, 2]) for (const e of [-1, 1]) {
    const g = new Group();
    for (const i of [k, 3, 4, 5]) g.add(new Mesh(chunk[i]!.geometry, chunk[i]!.material));
    g.traverse((o) => (o.castShadow = o.receiveShadow = true));
    thing(`home${k}${e < 0 ? "l" : "r"}`, g, 9, 190, -e * 0.73);
  }
  const church = world.near.map((n: { what: Object3D[] }) => n.what[0]).find((o: Object3D) => o.children.length > 5 && !(o as InstancedMesh).isInstancedMesh) as Object3D;
  thing("church", church, 34, 300);
  // Fourteen people of the painted crowd: arms up and clapping, in the seven jackets.
  const atlas = world.people[0].material.uniforms.map.value.image as HTMLCanvasElement;
  for (let way = 0; way < 7; way++) for (const [i, pose] of [0, 1].entries()) {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 148;
    c.getContext("2d")!.drawImage(atlas, pose * 96, (6 - way) * 148 + 9, 96, 139, 0, 9, 96, 139);
    cuts.push(cutOut(`fan${way * 2 + i}`, c, 48, 147, 73, 0.62));
  }
  pack(cuts, 1300, 0.8);
}

/* The sky and the far wall of the mountain, 0.8 radians either side of straight down the hill: rows by angle from level. */
if (part === "sky") {
  const f = 520, side = 0.8, up = 0.62, down = 0.1, n = 40, wide = Math.round(side * 2 * f), tall = Math.round((up + down) * f), pano = document.createElement("canvas");
  pano.width = wide;
  pano.height = tall;
  const g = pano.getContext("2d")!, eye = [0, y + 5, -S] as [number, number, number], far = world.far as Object3D, sw = wide / n, w = Math.round(sw * 1.5), hh = tall * 2.4, fov = (2 * Math.atan(hh / 2 / f) * 180) / Math.PI;
  far.visible = true;
  far.position.set(...eye);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * side * 2 - side;
    host.setCamera(cameraMatrices({ eye, target: [eye[0] + Math.sin(a) * 10, eye[1], eye[2] - Math.cos(a) * 10], up: [0, 1, 0], fovY: fov, near: 0.25, far: 2600 }, w, hh));
    host.render(w, hh, 1);
    for (let r = 0; r < tall; r++) {
      const e = up - (r / tall) * (up + down), yy = canvas.height / 2 - Math.tan(e) * f * (canvas.height / hh);
      g.drawImage(canvas, (canvas.width - (sw * canvas.width) / w) / 2, yy, (sw * canvas.width) / w, 1, i * sw, r, sw + 0.6, 1.4);
    }
  }
  pack([{ name: "sky", image: pano, ax: wide / 2, ay: up * f, ppm: f }], wide, 0.8);
}
