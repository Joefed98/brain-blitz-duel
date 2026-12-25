/** Apex's pictures for its flat view, one sheet a circuit: the car, a rival, the sky all round, and what stands by the road. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { InstancedMesh, Mesh, type Object3D } from "three";
import { racingGameFor, racingLevelOf, RACING_SEG } from "../../../src/lib/arcade/racing";
import { cameraMatrices, project } from "../../../src/lib/three/projection";
import { createHost } from "../../../src/lib/three/host";
import { loadProps } from "../../../src/lib/three/loader";
import { RACING_CAR_URL } from "../../../src/lib/three/games/racingCar3d.data";
import { Racing6View } from "../../../src/lib/three/games/racing6View";
import { headingAt, pointAt, racingCamera, S_M, LAT_M } from "../../../src/lib/three/games/racing3dLayout";
import { CAR6_SCALE, CAR6_STEER_MAX, CAR6_YAW_MAX, car6Fit, chase6Pose } from "../../../src/lib/three/games/racing6Layout";
import { cutOut, pack, type Cut } from "./kit";

const part = (window as any).__PART as "park" | "harbour" | "ridge";
const seed = { park: 3, harbour: 1, ridge: 2 }[part];
const W = 390, H = 792;
const canvas = document.createElement("canvas");
const props = await loadProps(RACING_CAR_URL);
const host = createHost(canvas, () => {}, { alpha: true })!;
const view = new Racing6View(host, null, { ...(racingGameFor(6, racingLevelOf("normal")) as any).init(seed), s: 60 * RACING_SEG } as any, props) as any;
const base = { ...(racingGameFor(6, racingLevelOf("normal")) as any).init(seed), s: 60 * RACING_SEG, tick: 900 } as any;
view.draw(base, { width: W, height: H }, 1, 1000);
const scene = host.scene, all = scene.children as Object3D[], cuts: Cut[] = [];
const only = (...keep: Object3D[]) => {
  for (const o of all) if (!(o as any).isLight) o.visible = keep.includes(o);
};
scene.fog = null;
/* The car as the chase camera sees it on a straight, turned as far as it ever is. */
const s = base.s, path = view.path, h0 = headingAt(path, s), at = pointAt(path, s, 0);
const cam = racingCamera(chase6Pose(path, s, 0, W, H, { heading: h0 }), W, H);
const ppmAt = (c: any, p: readonly number[], h: number) => {
  const a = project(c, [p[0]! - Math.cos(h) * 0.5, p[1]!, p[2]! - Math.sin(h) * 0.5]), b = project(c, [p[0]! + Math.cos(h) * 0.5, p[1]!, p[2]! + Math.sin(h) * 0.5]);
  return Math.hypot(b.x - a.x, b.y - a.y);
};
function car(name: string, c: any, yaw: number, ratio: number, camera = cam, place = at): void {
  only(c.root);
  c.root.visible = true;
  for (const b of [c.bloom]) b.visible = false;
  c.root.children.at(-1).visible = false; // the contact shade is drawn by the flat view
  const steer = (yaw / CAR6_YAW_MAX) * CAR6_STEER_MAX, f = car6Fit(yaw, steer);
  c.place([place[0]! + f.shift * Math.cos(h0), place[1]!, place[2]! + f.shift * Math.sin(h0)], h0 + yaw, f.k, { steer, roll: 0, pitch: 0, dist: 0, brake: 0 });
  host.setCamera(camera);
  host.renderer.toneMappingExposure = part === "harbour" ? 0.72 : 1;
  host.render(camera.width, H, ratio);
  host.renderer.toneMappingExposure = 1;
  const q = project(camera, place as any);
  const ppm = ppmAt(camera, place, h0);
  cuts.push(cutOut(name, canvas, q.x * ratio, q.y * ratio, ppm * ratio));
  // Where its tail lamp and its rear wing's two tips are, in metres on the picture from its anchor.
  marks[name] = [[2.52, 0, 0.385], [2.35, -0.49, 0.95], [2.35, 0.49, 0.95]].flatMap(([b, x, u]) => {
    const y = h0 + yaw, m = [place[0]! + (-Math.sin(y) * b! + Math.cos(y) * x!) * CAR6_SCALE, place[1]! + u! * CAR6_SCALE, place[2]! + (Math.cos(y) * b! + Math.sin(y) * x!) * CAR6_SCALE], r = project(camera, m as any);
    return [Math.round(((r.x - q.x) / ppm) * 1000) / 1000, Math.round(((r.y - q.y) / ppm) * 1000) / 1000];
  });
}
const marks: Record<string, number[]> = {};
[-1, -0.5, 0, 0.5, 1].forEach((k, i) => car(`car${i}`, view.car, k * CAR6_YAW_MAX, 1.35));
const beside = (dx: number, ahead: number) => pointAt(path, s + ahead / S_M, dx / LAT_M);
const wide = racingCamera(chase6Pose(path, s, 0, W, H, { heading: h0 }), 760, H);
([[-1.2, 0.9], [0.8, 1.05], [3, 1.2], [6, 1.5], [12, 2.1]] as const).forEach(([ahead, ratio], i) => car(`r${i}`, view.rivals[0], 0, ratio, wide, beside(-2.5, ahead)));

/* The sky and what lies on the horizon, all the way round: 72 upright slices, 540 px to a radian. */
{
  const f = 540, wide = Math.round(f * Math.PI * 2), up = 0.36, down = 0.05, n = 72, tall = Math.round((up + down) * f);
  const pano = document.createElement("canvas");
  pano.width = wide;
  pano.height = tall;
  const g = pano.getContext("2d")!, eye = [at[0], at[1] + 5, at[2]] as [number, number, number];
  only(view.world.sky);
  view.world.sky.position.set(eye[0], eye[1] - 4, eye[2]);
  const sw = wide / n, w = Math.round(sw * 1.5), hh = tall * 2.2, fov = (2 * Math.atan(hh / 2 / f) * 180) / Math.PI;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    host.setCamera(cameraMatrices({ eye, target: [eye[0] + Math.sin(a) * 10, eye[1], eye[2] - Math.cos(a) * 10], up: [0, 1, 0], fovY: fov, near: 0.25, far: 1600 }, w, hh));
    host.render(w, hh, 1);
    // Height by angle: a flat slice's rows are tan(angle).
    for (let y = 0; y < tall; y++) {
      const e = up - (y / tall) * (up + down), yy = canvas.height / 2 - Math.tan(e) * f * (canvas.height / hh);
      g.drawImage(canvas, (canvas.width - (sw * canvas.width) / w) / 2, yy, (sw * canvas.width) / w, 1, i * sw, y, sw + 0.6, 1.4);
    }
  }
  cuts.push({ name: "sky", image: pano, ax: 0, ay: up * f, ppm: f });
}

/* What stands by the road, seen square on from 40 m, its foot the anchor. */
const M = view.world.m;
function thing(name: string, o: Object3D, tall: number, px: number, turn = 0, back = 40, eyeUp = 4, w = 900): void {
  const p = [at[0], at[1], at[2]] as const;
  if (!all.includes(o)) scene.add(o);
  only(o);
  o.position.set(p[0], p[1], p[2]);
  o.rotation.y = turn - h0;
  const hh = 700, eye = [p[0] - Math.sin(h0) * back, p[1] + eyeUp, p[2] + Math.cos(h0) * back] as [number, number, number];
  const c = cameraMatrices({ eye, target: [p[0], p[1] + tall * 0.5, p[2]], up: [0, 1, 0], fovY: (2 * Math.atan((tall * 0.75) / back) * 180) / Math.PI, near: 0.5, far: 1600 }, w, hh);
  view.world.sun.target.position.set(...p);
  view.world.sun.target.updateMatrixWorld();
  host.setCamera(c);
  host.render(w, hh, 1);
  const q = project(c, p as any), m = ppmAt(c, p, h0), cut = cutOut(name, canvas, q.x, q.y, m, 1);
  const k = px / cut.image.height, small = cutOut(name, canvas, q.x, q.y, m, k);
  cuts.push(small);
}
if (part !== "harbour") view.world.trees.forEach((t: any, i: number) => {
  const m = new Mesh(t.full, M.tree);
  m.scale.setScalar(10);
  thing(`tree${i}`, m, 10, part === "park" ? 190 : 170);
});
else {
  thing("crane", view.world.craneModel(), 40, 240, 0.5, 130, 6);
  const ship = all.find((o) => o.children.some((c) => (c as InstancedMesh).isInstancedMesh) && o.children.length === 4 && o !== view.world.gantry.group)!;
  thing("ship", ship, 34, 90, 1.25, 260, 14, 2400);
}
{
  const G = view.world.gantry;
  G.lamps.forEach((pair: any[], k: number) => pair.forEach((l) => (l.material = G.off), (G.glows[k].visible = false)));
  thing("gantry", G.group, 8.6, 150, 0, 34, 3, 2000);
}
pack(cuts, 3400, 0.8, { RACING_CAR_MARKS: { note: "Metres on the picture from a car's anchor: its tail lamp, its rear wing's left tip, its right tip (x, y each).", value: marks } });
