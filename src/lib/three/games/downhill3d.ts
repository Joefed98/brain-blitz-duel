/**
 * Downhill's 3D view (Sports, Dec 2026; display only, never read by the sim). Joe's signed-off gallery (#724, round 5):
 * the chase camera close behind Captain Joulz on the lit piste at golden hour, the world built from the sim's own course
 * (downhill3dWorld.ts), the HUD drawn over it (downhillHud.renderer.ts, the same as the 2D view's).
 *
 * Everything follows the sim's state: his place, speeds, lean, tuck and the moments (pops) of gates, flags, pushes and
 * the finish. The camera, the poses' easing and the finishes' animations keep a little display memory of their own
 * (eased with the frame clock), which never reaches the sim. The finishes (round 5):
 *  - crossing the finish line: the camera stands on the slope below the arch looking back up; he hockey-stops 13 m
 *    past it and raises his poles in a V; the bulbs and the strip turn gold, confetti, the timing board shows his time
 *    against par, UNDER PAR on its dark plate;
 *  - the buzzer: the floodlights go out bank by bank from the far end, the sun sinks, he snowploughs to a stop, the
 *    camera drops low behind him, the board shows TIME in red.
 */
import { MeshBasicMaterial, SpriteMaterial } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { DH_GATES, DH_LEAN_MAX, DOWNHILL_REV_V3, downhillClock, downhillGateLit, downhillTime, type DownhillState } from "@/lib/arcade/downhill";
import { DV_FLAT, dvHill, type DvHill } from "@/lib/arcade/downhillView";
import { repaintBeyondFrom } from "@/lib/arcade/downhill.renderer";
import { drawDownhillHud, DH_HUD_H, DH_HUD_W, type HudFinish } from "@/lib/arcade/downhillHud.renderer";
import { createHost, type ThreeHost } from "../host";
import { CAPTAIN_3D_URL } from "../captain3d.data";
import { loadProps, type PropSet } from "../loader";
import { cameraMatrices, project, type CameraMatrices, type CameraPose } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { DOWNHILL_3D_URL } from "./downhill3d.data";
import { DownhillMtnView } from "./downhillMtnView";
import {
  DH3D_SLOPE,
  dh3dHeading,
  dh3dLossPlace,
  dh3dLossPose,
  dh3dMps,
  dh3dP,
  dh3dPlayPose,
  dh3dRing,
  dh3dS,
  dh3dWinPlace,
  dh3dWinPose,
  dh3dX,
  dh3dRevealPose,
  easeK,
  type DownhillCamEase,
} from "./downhill3dLayout";
import {
  buildArc,
  buildCaptain,
  buildMountain,
  buildPushRing,
  buildRevealLine,
  confettiFx,
  cullMountain,
  P,
  poseMix,
  skiTracks,
  sprayFx,
  streaksFx,
  type Captain,
  type DownhillWorld,
  type PoseName,
  SUN_DIR,
} from "./downhill3dWorld";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The pose weights and lean for a state in play (the push's plant and drive from its moment, the tuck eased). */
export function downhillPose(s: Readonly<DownhillState>, tuckEase: number): { w: Partial<Record<PoseName, number>>; lean: number } {
  let w: Partial<Record<PoseName, number>> = { stand: 1 - tuckEase, tuck: tuckEase };
  for (let i = s.pops.length - 1; i >= 0; i--) {
    const p = s.pops[i]!;
    if (p.k !== 7 && p.k !== 8) continue;
    const d = (s.tick - p.t) / 60;
    if (d > -0.12 && d < 0.75) {
      const plant = d < 0.08 ? easeK(d, -0.12, 0.05) : 1 - easeK(d, 0.08, 0.28);
      const drive = d < 0.08 ? 0 : d < 0.3 ? easeK(d, 0.08, 0.28) : 1 - easeK(d, 0.3, 0.75);
      const k = p.k === 8 ? 0.7 : 1;
      w = { stand: Math.max(0.05, 1 - (plant + drive) * k), plant: plant * k, drive: drive * k };
    }
    break;
  }
  return { w, lean: s.lean / DH_LEAN_MAX };
}

/** Where his head is in the scene for a state in play (for the words over him). */
const headAt = (x: number, s: number, tuck: number, hill: DvHill) => dh3dP(x, s, lerp(1.8, 1.2, tuck), hill);
/** How far down the hill the far snow is measured for the range behind it, and how far off the range stands (m). */
const FAR_SNOW = 240;
const RANGE_M = 720;

class DownhillView implements ThreeView<DownhillState> {
  private readonly world: DownhillWorld;
  private readonly cap: Captain;
  private readonly tracks: ReturnType<typeof skiTracks>;
  private readonly spray: ReturnType<typeof sprayFx>;
  private readonly puffs: ReturnType<typeof sprayFx>;
  private readonly streaks: ReturnType<typeof streaksFx>;
  private readonly confetti: ReturnType<typeof confettiFx>;
  private readonly ring: ReturnType<typeof buildPushRing>;
  private readonly arcTuck: ReturnType<typeof buildArc>;
  private readonly arcStand: ReturnType<typeof buildArc>;
  /** Display memory (eased with the frame clock; never read by the sim). */
  private readonly ease: DownhillCamEase = { tuck: 0, push: 0 };
  private lastNow = -1;
  private lastTick = -1;
  private path: [number, number, number][] = [];
  private endedAt: number | null = null;
  private endFrom: { x: number; s: number; v: number } | null = null;
  private cam: CameraMatrices | null = null;
  private head: { x: number; y: number } | null = null;
  private finishHud: HudFinish | null = null;
  private exposure = 1.05;

  constructor(
    private readonly host: ThreeHost,
    props: PropSet | null,
    state: Readonly<DownhillState>,
  ) {
    const scene = host.scene;
    this.world = buildMountain(scene, { gates: state.plan.gates, gold: state.plan.gold, finish: state.plan.finish, lv: state.lv, hill: dvHill(state.plan), rev: state.rev }, props);
    this.tracks = skiTracks(scene, this.world.hill);
    this.cap = buildCaptain(props);
    scene.add(this.cap);
    this.spray = sprayFx(scene);
    this.puffs = sprayFx(scene, 90, 13);
    this.streaks = streaksFx(scene);
    this.confetti = confettiFx(scene);
    this.ring = buildPushRing(scene);
    this.arcTuck = buildArc(scene, 0xf2c75c, 0.9, 0.16, this.world.hill);
    this.arcStand = buildArc(scene, 0xffffff, 0.45, 0.1, this.world.hill);
    if (host.renderer) {
      host.renderer.toneMappingExposure = this.exposure;
      if (host.software) host.renderer.shadowMap.enabled = false;
    }
  }

  draw(state: Readonly<DownhillState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const dt = this.lastNow < 0 ? 16 : Math.min(100, Math.max(0, nowMs - this.lastNow));
    this.lastNow = nowMs;
    const aspect = size.width / size.height;
    const w = this.world;
    const hill = w.hill;
    const tickT = state.tick / 60;

    // ---- where he is (the sim's place, or the finish's animation after it)
    let x = dh3dX(state.px / 256);
    let s = dh3dS(state.py / 256);
    let v = dh3dMps(state.vy);
    const h = dh3dHeading(state.vx, state.vy);
    if (state.ended && this.endedAt === null) {
      this.endedAt = nowMs;
      this.endFrom = { x, s, v };
    }
    if (!state.ended) {
      this.endedAt = null;
      this.endFrom = null;
    }
    const tEnd = this.endedAt === null ? 0 : (nowMs - this.endedAt) / 1000;
    if (state.ended === 1 && this.endFrom) ({ x, s, v } = dh3dWinPlace(w.finishS, this.endFrom.x, this.endFrom.v, tEnd));
    else if (state.ended === 2 && this.endFrom) ({ x, s, v } = dh3dLossPlace(this.endFrom.s, this.endFrom.x, this.endFrom.v, tEnd));

    // ---- display easing (tuck and the push pulse)
    const k = 1 - Math.exp(-dt / 160);
    this.ease.tuck += ((state.tuck && !state.ended ? 1 : 0) - this.ease.tuck) * k;
    const lastPush = [...state.pops].reverse().find((p) => p.k === 7 || p.k === 8);
    const pushAge = lastPush ? (state.tick - lastPush.t) / 60 : 9;
    this.ease.push = Math.max(0, 1 - Math.abs(pushAge - 0.35) / 0.6) * (lastPush?.k === 8 ? 0.7 : 1);

    // ---- pose
    let { w: weights, lean } = downhillPose(state, this.ease.tuck);
    let yaw = -h;
    let plough = 0;
    if (state.ended === 1) {
      const kk = easeK(tEnd, 0.05, 0.4);
      yaw = lerp(-h, Math.PI / 2, kk) - (Math.PI / 4) * easeK(tEnd, 0.8, 1.3);
      lean = -0.75 * kk * (1 - easeK(tEnd, 0.7, 1.2));
      const vk = easeK(tEnd, 0.8, 1.2);
      weights = { stand: 1 - vk, victory: Math.max(0.001, vk) };
    } else if (state.ended === 2) {
      plough = 0.32 * easeK(tEnd, 0.05, 0.5);
      lean *= 1 - easeK(tEnd, 0, 0.6);
      weights = { stand: 1, tuck: 0.25 * easeK(tEnd, 0.1, 0.5) };
      yaw = -h * (1 - easeK(tEnd, 0, 1.2));
    }
    const speedK = Math.min(1, Math.max(0, v / (hill === DV_FLAT ? 20 : 32)));
    const animT = state.ended ? tickT + tEnd : tickT;
    this.cap.pose(poseMix(weights), { lean, speed: speedK, t: animT, plough });
    this.cap.rotation.order = "YXZ";
    this.cap.rotation.y = yaw;
    this.cap.rotation.x = -Math.atan(hill.slope(s)) * 0.6;
    this.cap.position.copy(P(x, s, 0, hill));

    // ---- his tracks: the last few seconds of his path (one point a tick seen)
    if (state.tick !== this.lastTick) {
      if (state.tick < this.lastTick) this.path = [];
      this.lastTick = state.tick;
      this.path.push([x, s - 0.75, state.tick]);
      while (this.path.length > 0 && state.tick - this.path[0]![2] > 180) this.path.shift();
    }
    const trackPts = this.path.filter((_, i) => i % 3 === 0 || i === this.path.length - 1).map(([px, ps]) => [px, ps] as const);
    if (state.ended) trackPts.push([x, s - 0.75]);
    this.tracks.update(trackPts);

    // ---- spray, puffs, streaks
    const carve = state.lean / DH_LEAN_MAX;
    const sprayAmt = state.ended === 1 ? (1 - easeK(tEnd, 0.8, 1.5)) * easeK(tEnd, 0, 0.1) : state.ended === 2 ? (tEnd > 0.05 ? 0.55 * (1 - easeK(tEnd, 1.2, 2.2)) : 0) : Math.abs(carve) * 0.8 * Math.min(1, v / 8);
    const tailAt = P(x, s + 0.6, 0.05, hill);
    this.spray.update(animT, () => ({ x: tailAt.x, y: tailAt.y, z: tailAt.z, side: state.ended === 1 ? 0.4 : carve > 0 ? -1 : 1, k: sprayAmt * (state.ended === 1 ? 2.2 : 1) }));
    this.puffs.update(animT, (born) => {
      if (!lastPush || state.ended) return null;
      const tp = lastPush.t / 60;
      if (born < tp || born > tp + 0.16) return null;
      const side = Math.floor(born * 97) % 2 ? 1 : -1;
      const at = P(x + side * 0.45, s + 0.45, 0.05, hill);
      return { x: at.x, y: at.y, z: at.z, side: side * 0.3, k: lastPush.k === 8 ? 0.6 : 1 };
    });

    // ---- the camera
    let pose: CameraPose = dh3dPlayPose(x, s, state.ended ? 0 : h, this.ease, aspect, hill);
    if (state.ended === 1) pose = dh3dWinPose(w.finishS, aspect, hill);
    else if (state.ended === 2) pose = dh3dLossPose(pose, x, s, easeK(tEnd, 0.6, 2.4), aspect, hill);
    const cam = cameraMatrices(pose, size.width, size.height);
    this.cam = cam;
    this.host.setCamera(cam);
    const camera = this.host.camera;
    this.streaks.update(camera, animT, state.ended ? 0 : Math.max(this.ease.tuck * easeK(this.ease.tuck, 0.3, 1), 0.35 * this.ease.push));
    w.ridges.position.copy(camera.position);
    // On a hill whose slope changes, the range keeps to the far snow's line: it rises as a pitch opens under him.
    if (hill !== DV_FLAT) w.ridges.position.y += (DH3D_SLOPE - (hill.y(s) - hill.y(s + FAR_SNOW)) / FAR_SNOW) * RANGE_M;
    cullMountain(w, s);
    w.sun.target.position.copy(P(x, s + 6, 0, hill));
    w.sun.position.copy(w.sun.target.position).addScaledVector(SUN_DIR, 60);
    w.warm.position.copy(P(x + 2, s + 3, 6, hill));

    // ---- gates glow gold as he passes; gold flags wave, and go once taken
    for (const g of w.gates) g.dashMat.color.set(s > g.s && s - g.s < 6 ? 0xf2c75c : 0x9fb0d6);
    w.golds.forEach((f, i) => {
      f.flg.rotation.y = Math.sin(animT * 6 + i) * 0.35;
      f.group.visible = (state.got & (1 << i)) === 0;
      (f.halo.material as SpriteMaterial).opacity = 0.45 + 0.2 * Math.sin(animT * 5 + i);
    });

    // ---- the push's rings round his boots, while the skis run flat
    const ring = state.ended ? null : dh3dRing(state);
    this.ring.group.visible = !!ring;
    if (ring) {
      this.ring.group.position.copy(P(x, s - 0.1, 0.05, hill));
      this.ring.group.rotation.x = Math.atan(hill.slope(s));
      this.ring.approach.scale.setScalar(ring.scale);
      this.ring.approach.material.opacity = 0.9 * (ring.off > 0 ? Math.max(0, 1 - ring.off / 8) : 1);
      const hit = lastPush && lastPush.k === 7 && pushAge < 0.3;
      this.ring.flash.material.opacity = hit ? 0.6 * (1 - pushAge / 0.3) : 0;
    }

    // ---- the tuck's turn preview: the wide gold arc (tucked) beside the tight faint one (standing)
    const pk = state.ended ? 0 : easeK(this.ease.tuck, 0.6, 1);
    this.arcTuck.mesh.visible = this.arcStand.mesh.visible = pk > 0.01;
    if (pk > 0.01) {
      const side = state.lean < 0 ? -1 : 1;
      this.arcTuck.mesh.material.opacity = 0.9 * pk;
      this.arcStand.mesh.material.opacity = 0.45 * pk;
      this.arcTuck.set(s + 2.2, x, h, 26, side);
      this.arcStand.set(s + 2.2, x, h, 11, side);
    }

    // ---- the finish arch and its board
    const fin = w.finish;
    const par = state.plan.par;
    if (state.ended === 1) {
      const bulbsOn = easeK(tEnd, 0, 0.3);
      fin.bulbMat.color.setRGB(1, lerp(0.96, 0.78, bulbsOn), lerp(0.84, 0.3, bulbsOn));
      fin.setBoard(`CAPTAIN JOULZ · PAR ${downhillClock(par)}`, downhillClock(downhillTime(state)), downhillTime(state) <= par ? "#f2c75c" : "#eef2ff");
      this.confetti.update(Math.max(0, tEnd - 0.05), P(0, w.finishS, 4.6, hill));
      fin.glowMat.opacity = 0.35 + 0.5 * bulbsOn;
      fin.archLight.intensity = 40 + 60 * bulbsOn;
    } else {
      this.confetti.update(0, P(0, w.finishS, 4.6, hill));
      if (state.ended === 2) fin.setBoard("CAPTAIN JOULZ", "TIME", "#ff3b5c");
      else fin.setBoard("CAPTAIN JOULZ", downhillClock(state.tick), "#eef2ff");
    }

    // ---- the buzzer: the floodlights go out bank by bank from the far end towards him, the sun sinks
    const dim = state.ended === 2 ? easeK(tEnd, 0.2, 2.2) : 0;
    const lamps = [...w.lamps].sort((a, b) => b.s - a.s);
    lamps.forEach((l, i) => {
      const at = 0.1 + Math.floor(i / 2) * 0.16;
      const kk0 = state.ended === 2 ? 1 - easeK(tEnd, at, at + 0.12) : 1;
      const kk = l.s < s - 10 ? Math.max(kk0, 0.22) : kk0;
      (l.glow.material as SpriteMaterial).opacity = 0.9 * kk;
      (l.pool.material as MeshBasicMaterial).opacity = 0.16 * kk;
      (l.head.material as MeshBasicMaterial).color.setScalar(lerp(0.18, 1, kk));
    });
    w.warm.intensity = 12 * (1 - 0.8 * dim);
    w.sun.intensity = 2.6 * (1 - 0.7 * dim);
    w.sky.material.uniforms["uDim"]!.value = 1 - 0.45 * dim;
    w.range.material.color.setScalar(1 - 0.45 * dim);
    if (this.host.renderer) this.host.renderer.toneMappingExposure = this.exposure * (1 - 0.3 * dim);

    // ---- the HUD's places (world units of the 390 × 720 box)
    const toHud = (p: readonly [number, number, number]) => {
      const q = project(cam, p);
      return q.depth > 1 || q.depth < -1 ? null : { x: (q.x * DH_HUD_W) / size.width, y: (q.y * DH_HUD_H) / size.height };
    };
    this.head = state.ended ? null : toHud(headAt(x, s, this.ease.tuck, hill));
    this.finishHud = null;
    if (state.ended === 1) {
      const foot = toHud(dh3dP(x, s, 0, hill));
      this.finishHud = { ended: 1, t: tEnd, x: DH_HUD_W / 2, y: Math.min(DH_HUD_H - 120, (foot?.y ?? DH_HUD_H * 0.6) + 54), underPar: downhillTime(state) <= par };
    } else if (state.ended === 2) {
      const top = toHud(dh3dP(0, w.finishS, 10.4, hill));
      this.finishHud = { ended: 2, t: tEnd, x: DH_HUD_W / 2, y: Math.min(DH_HUD_H * 0.3, Math.max(96, (top?.y ?? 200) - 78)), underPar: false };
    }

    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<DownhillState>, size: CanvasSize): void {
    const cam = this.cam;
    ctx.save();
    ctx.scale(size.width / DH_HUD_W, size.height / DH_HUD_H);
    const projectPx = (xPx: number, yPx: number, up: number) => {
      if (!cam) return null;
      const q = project(cam, dh3dP(dh3dX(xPx), dh3dS(yPx), up, this.world.hill));
      if (q.depth > 1 || q.depth < -1) return null;
      return { x: (q.x * DH_HUD_W) / size.width, y: (q.y * DH_HUD_H) / size.height };
    };
    drawDownhillHud(ctx, state, projectPx, this.head, this.finishHud);
    ctx.restore();
    const gl = this.host.renderer?.domElement;
    if (gl) repaintBeyondFrom(gl);
  }

  dispose(): void {
    this.host.dispose();
  }
}

/** Every course has a 3D look (Downhill was born with it): any state is supported. */
export const threeView: ThreeViewModule<DownhillState> = {
  supports: (state) => state.plan.gates.length >= DH_GATES,
  preload: () =>
    loadProps(CAPTAIN_3D_URL).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    // The signed look's skier is the shared Captain; the older view has its own models.
    const props = await loadProps(state.rev >= DOWNHILL_REV_V3 ? CAPTAIN_3D_URL : DOWNHILL_3D_URL).catch(() => null);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    // downhillRev 3 has its signed look; the first two stamps keep the view they were played in.
    return state.rev >= DOWNHILL_REV_V3 ? new DownhillMtnView(host, canvas, props, state) : new DownhillView(host, props, state);
  },
};

/** For the checks: the view over a host they make (no WebGL needed to step it). */
export function downhillViewFor(host: ThreeHost, props: PropSet | null, state: Readonly<DownhillState>): ThreeView<DownhillState> {
  return state.rev >= DOWNHILL_REV_V3 ? new DownhillMtnView(host, null, props, state) : new DownhillView(host, props, state);
}

/**
 * The reveal's picture (display only; puzzles/downhill.tsx DownhillRunPicture): the whole course from high above the
 * start, the run's line in gold and each gate's mark (green made, red missed), drawn once on `canvas` at `size`. The
 * finish board shows the run's time. Resolves to a dispose function, or null without WebGL (the 2D picture then).
 */
export async function paintDownhillReveal(
  canvas: HTMLCanvasElement,
  state: Readonly<DownhillState>,
  line: readonly (readonly [number, number])[],
  size: CanvasSize,
  ratio: number,
): Promise<(() => void) | null> {
  const props = await loadProps(DOWNHILL_3D_URL).catch(() => null);
  const host = createHost(canvas, () => undefined);
  if (!host) return null;
  const world = buildMountain(host.scene, { gates: state.plan.gates, gold: state.plan.gold, finish: state.plan.finish, lv: state.lv, hill: dvHill(state.plan), rev: state.rev }, props);
  world.golds.forEach((f, i) => (f.group.visible = (state.got & (1 << i)) === 0));
  const par = state.plan.par;
  if (state.ended === 1) world.finish.setBoard(`CAPTAIN JOULZ · PAR ${downhillClock(par)}`, downhillClock(downhillTime(state)), downhillTime(state) <= par ? "#f2c75c" : "#eef2ff");
  else world.finish.setBoard("CAPTAIN JOULZ", "TIME", "#ff3b5c");
  buildRevealLine(
    host.scene,
    line.map(([x, y]) => [dh3dX(x), dh3dS(y)] as const),
    state.plan.gates.map((g, i) => ({ x: dh3dX(g.x), s: dh3dS(g.y), ok: downhillGateLit(state, i) })),
    world.hill,
  );
  host.setCamera(cameraMatrices(dh3dRevealPose(world.finishS, world.hill), size.width, size.height));
  host.render(size.width, size.height, ratio);
  // The painted mountains and pines arrive as textures a moment later: drawn again as they land (a still picture).
  let gone = false;
  const again = [300, 900, 2000].map((ms) => setTimeout(() => !gone && host.render(size.width, size.height, ratio), ms));
  return () => {
    gone = true;
    again.forEach(clearTimeout);
    host.dispose();
  };
}
