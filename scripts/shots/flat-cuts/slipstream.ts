/**
 * Slipstream's riders for its flat view, from its own signed 3D view and camera: the final Captain on his bike at eight
 * turns of the cranks, in the saddle and out of it, then sat up; and the five rivals at four turns, near, far and far
 * round a bend. Each picture's own lean on the screen is kept beside it, so the view can lay it on any banking.
 */
import { Matrix4, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { rigPaint } from "../../../src/lib/three/games/athleteRig";
import { slipstreamGameFor, type SlipstreamState } from "../../../src/lib/arcade/slipstream";
import { SS_CRANKS, SS_RIVAL_CRANKS, SS_SEEN } from "../../../src/lib/arcade/slipstreamCuts";
import { CAPTAIN_3D_URL } from "../../../src/lib/three/captain3d.data";
import { aimSun } from "../../../src/lib/three/games/nightKit";
import { DAY_BELL, DAY_JUDGE, dayFlat, dayOn, dayPose } from "../../../src/lib/three/games/slipstreamDayLayout";
import { SlipstreamDayView, stand } from "../../../src/lib/three/games/slipstreamDayView";
import { loadSuits } from "../../../src/lib/three/games/slipstreamRiders";
import { SLIPSTREAM_RIDERS_URL } from "../../../src/lib/three/games/slipstreamRiders3d.data";
import { createHost } from "../../../src/lib/three/host";
import { loadProps } from "../../../src/lib/three/loader";
import { cameraMatrices, project } from "../../../src/lib/three/projection";
import { cutOut, pack, type Cut } from "./kit";

// The play picture, on a wider canvas so nothing of him is cut off at its side.
const W = 390, H = 792, WIDE = 640, canvas = document.createElement("canvas"), host = createHost(canvas, () => {}, { alpha: true })!;
const state = slipstreamGameFor(null, 2).init(1130670622) as SlipstreamState;
const [riders, captain, suits] = await Promise.all([loadProps(SLIPSTREAM_RIDERS_URL), loadProps(CAPTAIN_3D_URL), loadSuits()]);
const view = new SlipstreamDayView(host, null, riders, captain, suits, state);
view.draw(state, { width: W, height: H }, 1, 0);
const people: Object3D[] = [view.you!.g, ...view.rivals.map((r) => r.g)];
for (const o of host.scene.children) if (!("isLight" in o)) o.visible = false;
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

const S = 6, E = 2.75, cuts: Cut[] = [], lean: number[] = [], names: string[] = [];
function shot(name: string, g: Object3D, s: number, e: number, yaw: number, ratio: number): void {
  for (const p of people) p.visible = p === g;
  stand(g as never, s, e, 0);
  if (yaw) g.matrix.multiply(new Matrix4().makeRotationY(yaw));
  aimSun(view.world.sun, dayFlat(s, 2, 0));
  const cam = cameraMatrices(dayPose(S, E, W / H), WIDE, H);
  host.setCamera(cam);
  host.render(WIDE, H, ratio);
  const foot = dayOn(s, e, 0), m = cam.viewProj, deep = m[3]! * foot[0] + m[7]! * foot[1] + m[11]! * foot[2] + m[15]!, at = project(cam, foot), up = project(cam, dayOn(s, e, 0.5));
  // The lens's own px a metre where he stands.
  cuts.push(cutOut(name, canvas, at.x * ratio, at.y * ratio, (H / 2 / Math.tan((cam.pose.fovY * Math.PI) / 360) / deep) * ratio));
  names.push(name);
  lean.push(Math.round(Math.atan2(up.x - at.x, at.y - up.y) * 1000) / 1000);
}
for (let i = 0; i < SS_CRANKS; i++) for (const up of [0, 1]) {
  const a = (i / SS_CRANKS) * Math.PI * 2;
  view.you!.pose(a, a, up, 0, i * 0.8);
  shot(`me${up}${i}`, view.you!.g, S, E, 0, 1.6);
}
view.you!.pose(0.6, 0.6, 0, 1, 1);
shot("meSat", view.you!.g, S, E, 0, 1.6);
view.rivals.forEach((r, n) => SS_SEEN.forEach(({ gap, yaw }, v) => {
  for (let i = 0; i < SS_RIVAL_CRANKS; i++) {
    const a = (i / SS_RIVAL_CRANKS) * Math.PI * 2;
    r.pose(a, a, 0);
    r.fade(1);
    shot(`r${n}${v}${i}`, r.g, S + gap, 1.3, yaw, v ? 2.2 : 1.6);
  }
}));
// The bell's stand, its bell and its judge, as they come up on the left of the straight.
for (const p of people) p.visible = false;
{
  const { bell, judge } = view.world, g = bell.g, swings = g.children.find((c) => "isGroup" in c)!, still = g.children.filter((c) => c !== swings);
  const cam = cameraMatrices(dayPose(14, 2, W / H), WIDE, H), m = cam.viewProj, ratio = 2.4;
  aimSun(view.world.sun, dayFlat(20, 0, 0));
  const take = (name: string, x: Object3D, foot: [number, number, number]): void => {
    host.scene.add(x);
    x.visible = true;
    host.setCamera(cam);
    host.render(WIDE, H, ratio);
    const deep = m[3]! * foot[0] + m[7]! * foot[1] + m[11]! * foot[2] + m[15]!, at = project(cam, foot);
    cuts.push(cutOut(name, canvas, at.x * ratio, at.y * ratio, (H / 2 / Math.tan((cam.pose.fovY * Math.PI) / 360) / deep) * ratio));
    x.visible = false;
  };
  bell.set(0, null, 0);
  const at = dayFlat(DAY_BELL.s, DAY_BELL.d);
  swings.visible = false;
  take("stand", g, at);
  swings.visible = true;
  for (const c of still) c.visible = false;
  take("bell", g, [at[0], 2.28, at[2]]);
  // Standing, then his arm up at each end of its wave.
  for (const [i, [up, t]] of ([[0, 0], [1, -Math.PI / 10], [1, Math.PI / 10]] as const).entries()) {
    judge!.pose(up, t);
    take(`judge${i}`, judge!.g, dayFlat(DAY_JUDGE.s, DAY_JUDGE.d));
  }
}
// The supporters: the four of them in the seven shirts, facing the track.
for (const p of people) p.visible = false;
const front = cameraMatrices({ eye: [0, 1.1, 60], target: [0, 1.1, 0], up: [0, 1, 0], fovY: 3, near: 1, far: 100 }, WIDE, H);
view.world.sun.position.set(24, 72, 44);
view.world.sun.target.position.set(0, 0, 0);
view.world.sun.target.updateMatrixWorld();
["#1b3f9c", "#eef1f7", "#c23342", "#e0a93a", "#27a0b6", "#39415a", "#7fb2ea"].forEach((shirt, n) => {
  for (let i = 0; i < 4; i++) {
    const k = n * 4 + i, paint = [shirt, "#1b2233", ["#f0c7a4", "#8a5a3c", "#d9a07a", "#7c4e34"][k % 4]!, ["#2a1c14", "#5a3a22", "#15100c"][k % 3]!];
    const m = new Mesh(rigPaint(riders.get(`fan${i}`)!.geometry, (j) => paint[j] ?? null), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    m.rotation.y = 0.25 * Math.sin(k * 2.4);
    host.scene.add(m);
    host.setCamera(front);
    host.render(WIDE, H, 1);
    const a = project(front, [0, 0, 0]), b = project(front, [1, 0, 0]);
    cuts.push(cutOut(`f${n}${i}`, canvas, a.x, a.y, b.x - a.x, 0.17));
    host.scene.remove(m);
  }
});
pack(cuts, 1500, 0.8, { SLIPSTREAM_CUT_LEAN: { note: "How far each picture's rider leans on the screen (radians, right is positive).", value: Object.fromEntries(names.map((n, i) => [n, [lean[i]!]])) } });
