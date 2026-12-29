/** Top Bins' pictures for its flat view: the stand, the wall, the keeper, the number 10 and the ball, from its 3D view. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Object3D } from "three";
import { fk8Init, type Fk8State } from "../../../src/lib/arcade/freekickV8";
import { fk10CameraAt, fk8Px, fk8PxPerMetre } from "../../../src/lib/arcade/freekickV8.view";
import { cameraMatrices } from "../../../src/lib/three/projection";
import { createHost } from "../../../src/lib/three/host";
import { loadProps } from "../../../src/lib/three/loader";
import { FREEKICK_3D_URL } from "../../../src/lib/three/games/freekick3d.data";
import { loadFaces } from "../../../src/lib/three/games/footballers";
import { Freekick10View } from "../../../src/lib/three/games/freekick10View";
import { FK10_ARMS, FK10_HEADS, fk10KeepLying, fk10HeroPlaced, fk10KeeperPose, fk10WallPose, runPose } from "../../../src/lib/three/games/freekick10Pose";
import { fk10KeeperJoints } from "../../../src/lib/arcade/freekickV10.pose";
import { FK10_KEEPER_Z } from "../../../src/lib/arcade/freekickV10";
import { cutOut, pack, type Cut } from "./kit";

const W = 390, H = 792;
const canvas = document.createElement("canvas");
const [props, faces] = await Promise.all([loadProps(FREEKICK_3D_URL), loadFaces()]);
await document.fonts.load("800 40px Archivo", "JOULZ10");
const host = createHost(canvas, () => {}, { alpha: true })!;
const view = new Freekick10View(host, props, faces) as any;
const Z = 22_000;
const base = fk8Init(1042622528, "normal", 10) as Fk8State;
view.draw(base, { width: W, height: H }, 1, 1000);
const root = view.root.children as Object3D[];
const shown = new Map(root.map((o) => [o, o.visible]));
const dome = (host.scene.children as Object3D[]).filter((o) => (o as any).isMesh);
for (const d of dome) d.visible = false;
const cuts: Cut[] = [];
const extra: Record<string, { note: string; value: Record<string, number[]> }> = {};
const cam = fk10CameraAt(0, Z, H);
/** One figure alone at (x, z), its feet the anchor. */
function man(name: string, f: any, pose: unknown, x: number, z: number, yaw: number, ratio: number, height = 1, from = cam, az = z): void {
  for (const o of root) o.visible = o === f.g;
  f.pose(pose);
  f.put(x, 0, z, yaw, height);
  view.key.target.position.set(x, 0, z);
  view.key.position.set(x - 13, 24, z + 15);
  view.key.target.updateMatrixWorld();
  host.renderer.toneMappingExposure = 1;
  host.setCamera(from);
  host.render(W, H, ratio);
  const at = fk8Px(from, x * 1000, 0, az * 1000);
  cuts.push(cutOut(name, canvas, at.x * ratio, at.y * ratio, fk8PxPerMetre(from, x * 1000, 900, az * 1000) * ratio));
}
/* The number 10, where he stands to a ball 22 m out, on the kick's own camera. */
const s0 = { ...base } as any;
const placed = fk10HeroPlaced(s0);
const hx = 0, hz = Z / 1000 + 0.52, R1 = 1.35;
const hero = (name: string, pose: unknown) => man(name, view.hero, pose, hx, hz, Math.PI, R1);
const run = (n: number) => fk10HeroPlaced({ ...s0, phase: 1, runAt: 0, tick: n } as any).pose;
const struck = (t: number) => fk10HeroPlaced({ ...s0, phase: 2, tick: t, kickTick: 0, fly: {} } as any).pose;
hero("ready", placed.pose);
hero("run1", run(2));
hero("run2", run(4));
hero("back", run(9));
hero("hit", struck(1));
hero("follow", struck(8));
hero("watch", struck(27));
hero("arms", FK10_ARMS);
hero("heads", FK10_HEADS);
/* The wall and the pass's defender, seen as they stand 9 m from the ball. */
const wz = 13, R2 = 2.2;
for (let i = 0; i < 5; i++) {
  man(`wall${i}`, view.wall[i], fk10WallPose(i, 0), 0, wz, ((i - 1.5) * 2 * Math.PI) / 180, R2, 1.85 / 1.79);
  man(`jump${i}`, view.wall[i], fk10WallPose(i, 1), 0, wz, ((i - 1.5) * 2 * Math.PI) / 180, R2, 1.85 / 1.79);
}
for (let i = 0; i < 4; i++) man(`run${i + 3}`, view.defender, runPose((i * Math.PI) / 2), 0, wz, 0.5, R2 * 0.8);
/* The keeper: crouched, his dives to his left (the flat view turns them round for his right), down, up with the ball. */
const kz = FK10_KEEPER_Z / 1000, R3 = 2.4;
const mid = (st: any): number[] => {
  const j = fk10KeeperJoints(st);
  return [j.pelvis[0], j.pelvis[1], (j.haL[0] + j.haR[0]) / 2, (j.haL[1] + j.haR[1]) / 2].map((v) => Math.round(v * 1000) / 1000);
};
const joints: Record<string, number[]> = {};
const keeper = (name: string, st: any) => {
  joints[name] = mid(st);
  man(name, view.keeper, fk10KeeperPose(st), 0, 0, 0, R3, 1, cam, kz);
};
const dive = (tx: number, ty: number, t: number, over = false) => ({ ...s0, k: 0, phase: over ? 4 : 2, tick: t + 5, outs: over ? [4, ...s0.outs.slice(1)] : s0.outs, fly: { t: over ? t + 60 : t, outT: over ? t : 0, k0: 0, tx, ty, out: over ? 4 : 0, past: 1 } });
keeper("kready", { ...s0, fly: null, sides: [], tick: 0 });
for (const [n, tx, ty] of [["Low", 2300, 250], ["Mid", 2300, 1200], ["Top", 2300, 2200], ["Up", 500, 2200], ["Down", 500, 250]] as const)
  for (const [m, t] of [["1", 28], ["2", 38], ["3", 60]] as const) keeper(`k${n}${m}`, dive(tx, ty, t));
// Down along the grass once beaten, and with the ball he has gathered held in both hands.
keeper("kland", dive(2300, 250, 60, true));
man("kclaim", view.keeper, fk10KeepLying(1, 0, 0), 0, 0.45, 0, R3);
extra["FREEKICK_KEEPER_AT"] = { note: "Where each keeper's middle and gloves are in his picture (m from the anchor): [x, y, x, y].", value: joints };
/* The ball. */
for (const o of root) o.visible = o === view.ball;
view.ball.position.set(0, 0.11, Z / 1000);
view.ball.scale.setScalar(0.11);
view.ball.rotation.set(0.45, 0.9, 0.2);
host.setCamera(cam);
host.render(W, H, 2.4);
const b = fk8Px(cam, 0, 110, Z);
cuts.push(cutOut("ball", canvas, b.x * 2.4, b.y * 2.4, fk8PxPerMetre(cam, 0, 110, Z) * 2.4));
/* The stand, three goals wide: as it is, and on its feet. */
const WIDE = 820, SR = 1.5, pose = cam.pose, wide = cameraMatrices(pose, WIDE, H);
const people = view.stadium.people.material.uniforms;
const hide = new Set<Object3D>([view.goal, view.turf, view.ball, view.ballPatch, view.wake.mesh, view.ring, view.spot, view.pool, view.rain, view.flag, view.stadium.roof, ...view.patches, view.hero.g, view.keeper.g, view.defender.g, ...view.wall.map((f: any) => f.g)]);
const goalParts = new Set<Object3D>();
for (const o of root) {
  const box = o as any;
  o.visible = shown.get(o)! && !hide.has(o);
  void box;
}
// The goal's own pieces were added straight to the root before the stand's: everything between the turf and the crowd.
const from = root.indexOf(view.turf) + 1, to = root.indexOf(view.stadium.roof);
root.slice(from, to).forEach((o) => goalParts.add(o));
for (const o of goalParts) o.visible = false;
for (const f of view.stadium.flags) f.m.visible = true;
people.cap.value.set(0, 99999);
for (const [name, up] of [["stand", 0], ["feet", 1]] as const) {
  people.up.value = up;
  people.hush.value = 0;
  people.dim.value = 1;
  people.t.value = up ? 0.4 : 0;
  view.stadium.wave(up ? 0.4 : 0, up);
  host.setCamera(wide);
  host.render(WIDE, H, SR);
  const at = fk8Px(wide, 0, 0, -4000);
  const top = fk8Px(wide, 0, 6400, -11000).y;
  cuts.push(cutOut(name, canvas, (at.x + 0) * SR, at.y * SR, fk8PxPerMetre(wide, 0, 500, -4000) * SR, 1, { x0: 0, y0: Math.max(0, Math.floor(top * SR)), x1: WIDE * SR - 1, y1: Math.ceil(at.y * SR) }));
}
pack(cuts, 1240, 0.72, extra);
