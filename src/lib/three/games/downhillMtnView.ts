/**
 * Downhill's signed look (downhillRev 3; looks build, December 2026; display only, never read by the sim): the raised
 * chase camera over the bright mountain (downhillMtnWorld.ts), the skier's cut lines and thrown snow, and his finishes,
 * all on the run's own camera. Nothing is written over the run: the split stands on its timing arch. The first two
 * stamps keep the view they were played in (downhill3d.ts). The race's own (downhillRev 5: the push's weight, falls, grooves, the five
 * others) is downhillRaceLayer.ts's.
 */
import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, PlaneGeometry, RingGeometry, type Sprite, type SpriteMaterial } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { downhillBeat, downhillGateLit, DH_BEAT, DH_LEAN_MAX, type DownhillState } from "@/lib/arcade/downhill";
import { downhillEnd, DOWNHILL3_FINISH_MS, mtnEndPlace, shadeRound } from "@/lib/arcade/downhill3End";
import { courseGhostsMost } from "@/lib/arcade/courseGhosts.renderer";
import { downhillSplitShown } from "@/lib/arcade/downhillBest";
import { dvHill, type DvHill } from "@/lib/arcade/downhillView";
import type { ThreeHost } from "../host";
import type { PropSet } from "../loader";
import { cameraMatrices, project } from "../projection";
import { RivalGhost3d } from "../rivalGhost3d";
import type { ThreeView } from "../view";
import type { V3 } from "./athleteRig";
import { ghostly, Rivals3D } from "./rivals3d";
import { dh3dHeading, dh3dMps, dh3dPlayPose, dh3dRing, dh3dS, dh3dWidths, dh3dX, easeK, type DownhillCamEase } from "./downhill3dLayout";
import { SkiCaptain } from "./downhillCaptain";
import { MTN_GOLD, MTN_MARK, mtnFill, mtnHill, mtnWinBack } from "./downhillMtnLayout";
import { MountainWorld } from "./downhillMtnWorld";
import { mtnRace, RaceLayer, type RaceFrame } from "./downhillRaceLayer";
import { aimSun, freeTextures, glow, lerp, Puffs, smooth } from "./nightKit";

const RED = "#d3202f"; // design-lint-ignore: 3D game art (the penalty flag)
const GROOVE = "#3f66b4"; // design-lint-ignore: 3D game art (the push beat, pressed into the snow)
const TRACK = 90;

/** The two cut lines his edges leave: a blue groove and its lit lip each, over the last few seconds. */
class Tracks {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly p = new Float32Array(TRACK * 8 * 3);
  private readonly c = new Float32Array(TRACK * 8 * 4);
  constructor() {
    const g = new BufferGeometry(), I: number[] = [];
    g.setAttribute("position", new BufferAttribute(this.p, 3));
    g.setAttribute("color", new BufferAttribute(this.c, 4));
    for (let i = 1; i < TRACK; i++) for (const j of [0, 2, 4, 6]) {
      const a = (i - 1) * 8 + j;
      I.push(a, a + 1, a + 8, a + 1, a + 9, a + 8);
    }
    g.setIndex(I);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  /** `way`: his places, newest first, [x, s, how hard he was carving (0…1)]. */
  set(way: readonly (readonly [number, number, number])[], hill: DvHill): void {
    const count = Math.min(TRACK, way.length);
    this.mesh.geometry.setDrawRange(0, Math.max(0, count - 1) * 24);
    for (let i = 0; i < count; i++) {
      const a = way[Math.min(i, way.length - 1)] ?? [0, 0, 0], b = way[Math.min(i + 1, way.length - 1)] ?? a, f = i < way.length ? smooth(1, 0.75, i / TRACK) * smooth(0, 3, i) : 0;
      const height = hill.y(a[1]) + 0.02;
      [-1, 1].forEach((e, k) => {
        const gap = lerp(0.16, 0.3, a[2]), slip = Math.abs(a[0] - b[0]) / Math.max(0.05, Math.abs(a[1] - b[1])), w = 0.06 + Math.min(0.08, slip * 0.1), x = a[0] + e * gap, s = a[1];
        [[-w * 0.6, 1], [w * 0.6, 1], [w * 0.6, 0], [w * 1.2, 0]].forEach(([q, dark], j) => {
          const o = (i * 8 + k * 4 + j) * 3, u = (i * 8 + k * 4 + j) * 4;
          this.p.set([x + q!, height, -s], o);
          this.c.set(dark ? [0.27, 0.41, 0.68, 0.55 * f] : [1.2, 1.2, 1.2, 0.95 * f], u);
        });
      });
    }
    this.mesh.geometry.attributes["position"]!.needsUpdate = true;
    this.mesh.geometry.attributes["color"]!.needsUpdate = true;
  }
}

export class DownhillMtnView implements ThreeView<DownhillState> {
  readonly world: MountainWorld;
  readonly cap: SkiCaptain;
  /** The opponent in a ranked race. */
  private readonly ghost: RivalGhost3d<SkiCaptain>;
  private readonly hill: DvHill;
  private readonly finishS: number;
  private readonly tracks = new Tracks();
  private readonly billow: Puffs;
  private readonly grains: Puffs;
  /** Round flakes: the finishes' thrown snow. */
  private readonly flakes: Puffs;
  private readonly flash: Sprite;
  /** The win's gold light: one from each side of the line and one on the snow round him. Laid over, not added: the snow is near white. */
  private readonly gold = [0, 1, 2].map(() => {
    const g = glow("#ffdf84", 1, 0); // design-lint-ignore: 3D game art (the win's light)
    g.material.blending = NormalBlending;
    g.visible = false;
    return g;
  });
  /** The win's two striped flags, springing up beside him as he crosses, a star of gold light at each one's head and its beam on the snow. */
  private readonly marks: { flag: Group; star: Sprite; ray: Mesh<BufferGeometry, MeshBasicMaterial> }[] = [];
  private readonly penalty = new Group();
  /** The push beat, as marks in the snow: one ring round his boots, one closing on it. */
  private readonly beat = [0.9, 0.9].map((r) => new Mesh(new RingGeometry(r - 0.07, r, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: GROOVE, transparent: true, opacity: 0.5, depthWrite: false })));
  private readonly ease: DownhillCamEase = { tuck: 0, push: 0 };
  private way: [number, number, number][] = [];
  private lastNow: number | null = null;
  private lastTick = -1;
  private endAt: number | null = null;
  private shade = 0;
  /** downhillRev 5: the race's own. */
  private readonly race: RaceLayer | null;
  private readonly over2d: HTMLCanvasElement | null;
  private readonly rivals: Rivals3D<DownhillState>;

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement | null, captain: PropSet | null, state: Readonly<DownhillState>) {
    const s = host.scene, plan = state.plan;
    this.finishS = dh3dS(plan.finish);
    this.hill = mtnHill(dvHill(plan), this.finishS);
    this.world = new MountainWorld(host, { gates: plan.gates, finish: plan.finish, lv: state.lv }, this.hill, dh3dWidths(state.rev), plan.race ? mtnRace(state) : undefined);
    this.cap = new SkiCaptain(captain, host.software, plan.race ? {} : undefined);
    this.race = plan.race ? new RaceLayer(s, captain, state, this.hill, this.finishS) : null;
    this.ghost = new RivalGhost3d(host, () => {
      const model = new SkiCaptain(captain, true, plan.race ? {} : undefined);
      return { root: model, model, free: () => model.dispose() };
    });
    const px = () => host.renderer?.domElement.height || 800;
    this.billow = new Puffs("#ffffff", px, { op: 0.9, snow: true }); // design-lint-ignore: 3D game art (thrown snow)
    this.grains = new Puffs("#ffffff", px, { hard: true }); // design-lint-ignore: 3D game art (thrown snow)
    this.flakes = new Puffs("#ffffff", px, { hard: true, round: true }); // design-lint-ignore: 3D game art (thrown snow)
    this.flash = glow("#ffe6a0", 1, 0); // design-lint-ignore: 3D game art (the arch lighting up)
    const soft = host.software, pole = new Mesh(new PlaneGeometry(0.07, 2.1).translate(0, 1.05, 0), new MeshStandardMaterial({ color: RED, side: DoubleSide }));
    const cloth = new Mesh(new PlaneGeometry(0.95, 0.72).translate(-0.48, 1.74, 0), new MeshStandardMaterial({ color: RED, side: DoubleSide, emissive: RED, emissiveIntensity: soft ? 0.4 : 0.2 }));
    const red = new MeshStandardMaterial({ color: RED, roughness: 0.4 }), tall = MTN_MARK.tall, [clothW, clothH] = MTN_MARK.cloth, staff = new CylinderGeometry(0.05, 0.05, tall, 10).translate(0, tall / 2, 0);
    for (const e of [-1, 1]) {
      const flag = new Group(), banner = new Mesh(new PlaneGeometry(clothW, clothH).translate(e * (clothW / 2 + 0.02), tall - clothH / 2 - 0.03, 0), this.world.stripe ?? red), stick = new Mesh(staff, red);
      stick.castShadow = banner.castShadow = true;
      flag.add(stick, banner);
      const star = glow("#ffd36a", 1, 0), g = new BufferGeometry(); // design-lint-ignore: 3D game art (the win's light)
      star.material.blending = NormalBlending;
      g.setAttribute("position", new BufferAttribute(new Float32Array([0, tall - 0.02, 0.03, -e * 2.4, 0.05, 0.5, -e * 0.1, 0.05, 0.5]), 3));
      g.setAttribute("color", new BufferAttribute(new Float32Array([1, 0.86, 0.5, 0.75, 1, 0.93, 0.7, 0.05, 1, 0.93, 0.7, 0.05]), 4));
      const ray = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }));
      star.position.set(0, tall - 0.02, 0.08);
      ray.renderOrder = 7;
      flag.add(star, ray);
      flag.visible = false;
      this.marks.push({ flag, star, ray });
      s.add(flag);
    }
    this.penalty.add(pole, cloth);
    this.penalty.visible = false;
    s.add(this.cap, this.tracks.mesh, this.billow.points, this.grains.points, this.flakes.points, this.flash, ...this.gold, this.penalty, ...this.beat);
    if (host.renderer) host.renderer.toneMappingExposure = 1.02;
    // The loss's shade lies on the view's own canvas, over the whole play area.
    this.over2d = canvas && typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (this.over2d && canvas?.parentElement) {
      this.over2d.setAttribute("data-three-hud", "downhill");
      this.over2d.setAttribute("aria-hidden", "true");
      // Out of the layout until a loss places it: in the flow it would take room from the play box.
      this.over2d.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none";
      canvas.parentElement.insertBefore(this.over2d, canvas.nextSibling);
    }
    this.rivals = new Rivals3D(s, canvas, () => {
      const cap = new SkiCaptain(captain, true, { cape: "#ffffff" }); // design-lint-ignore: 3D game art (a cape to be dyed)
      return { root: cap, paint: ghostly(cap), stand: (run) => this.race?.rival(cap, run, this.at) ?? null, dispose: () => cap.dispose() };
    }, 1.2);
  }
  /** How far down the hill he is drawn, m. */
  private at = 0;

  /** His pose: standing, folded into the tuck, and his poles swinging to each beat while the skis run flat. */
  private pose(state: Readonly<DownhillState>, pushAge: number, half: boolean): { tuck: number; plant: number; drive: number } {
    const w = { tuck: this.ease.tuck, plant: 0, drive: 0 };
    if (pushAge < 0.75) {
      const k = half ? 0.7 : 1, drive = pushAge < 0.24 ? easeK(pushAge, 0, 0.2) : 1 - easeK(pushAge, 0.24, 0.75), plant = 1 - easeK(pushAge, 0, 0.2);
      return { ...w, plant: plant * k, drive: drive * k };
    }
    if (state.flat > 0 && !state.ended && w.tuck < 0.3) {
      const { off } = downhillBeat(state.flat), to = off <= 0 ? -off : DH_BEAT - off, reach = (1 - smooth(2, 22, to)) * 0.75;
      return { ...w, plant: reach };
    }
    return w;
  }

  draw(state: Readonly<DownhillState>, size: CanvasSize, ratio: number, nowMs: number): void {
    if (state.tick < this.lastTick || state.tick > this.lastTick + 90) {
      this.way = [];
      this.endAt = null;
      this.billow.clear();
      this.grains.clear();
      this.flakes.clear();
      this.ease.tuck = state.tuck;
      this.ease.push = 0;
    }
    this.race?.see(state);
    const dt = this.lastNow === null ? 16 : Math.max(0, Math.min(100, nowMs - this.lastNow)), now = nowMs / 1000, hill = this.hill;
    const W = this.canvas?.clientWidth || size.width, H = this.canvas?.clientHeight || size.height;
    this.lastNow = nowMs;
    const over = state.ended !== 0, end = downhillEnd(nowMs), home = state.ended === 1, win = end?.win ?? home, cause = end?.cause ?? "clock";
    if (!over) this.endAt = null;
    else this.endAt ??= nowMs;
    // The finish runs on the shared sequence's own clock; before it starts (or with none) it runs from the last tick.
    const ms = win ? DOWNHILL3_FINISH_MS.win : DOWNHILL3_FINISH_MS[cause];
    const t = !over ? 0 : end ? (end.p * ms) / 1000 : Math.min(ms, nowMs - this.endAt!) / 1000;

    let x = dh3dX(state.px / 256), s = dh3dS(state.py / 256), v = dh3dMps(state.vy), h = dh3dHeading(state.vx, state.vy), lean = state.lean / DH_LEAN_MAX;
    if (over) {
      ({ s, x, v } = mtnEndPlace(s, x, this.finishS, home, t));
      if (home) {
        h *= Math.max(0, 1 - t * 2.4);
        lean *= Math.max(0, 1 - t * 2.4);
      }
    }
    if (this.race && !over) lean = this.race.lean(state);
    this.ease.tuck += (((this.race ? this.race.tucks(state) : state.tuck) && !over ? 1 : 0) - this.ease.tuck) * (1 - Math.exp(-dt / (this.race ? 105 : 160)));
    const last = [...state.pops].reverse().find((p) => p.k === 7 || p.k === 8), pushAge = last && !over ? (state.tick - last.t) / 60 : 9;
    this.ease.push = Math.max(0, 1 - Math.abs(pushAge - 0.35) / 0.6) * (last?.k === 8 ? 0.7 : 1);

    const fall = Math.atan(hill.slope(s));
    this.cap.pose({ ...this.pose(state, pushAge, last?.k === 8), lean, rest: home ? smooth(0.2, 1.1, t) : 0 }, over ? state.tick / 60 + t : state.tick / 60, Math.min(1, v / 32), fall * (Math.cos(h) - 0.6));
    this.cap.rotation.set(-fall * 0.6, -h, 0, "YXZ");
    this.cap.position.set(x, hill.y(s), -s);
    const run: RaceFrame = { state, x, s, v, tuck: this.ease.tuck, over, rest: home ? smooth(0.2, 1.1, t) : 0, t: over ? state.tick / 60 + t : state.tick / 60, dt: dt / 1000 };
    this.at = s;
    if (this.race) {
      this.race.him(this.cap, run, h, lean);
      this.race.field(run);
      this.race.poles(state, (i, side, a) => this.world.bend(i, side, a));
    }
    this.ghost.see((cap, g) => {
      const X = dh3dX(g.gx / 256), S = dh3dS(g.gy / 256), along = dh3dS((g.vel?.[1] ?? 0) / 256), turn = Math.max(-0.9, Math.min(0.9, dh3dHeading(g.vel?.[0] ?? 0, g.vel?.[1] ?? 0)));
      const down = Math.atan(this.race?.slope(X, S) ?? hill.slope(S)), side = Math.max(-1, Math.min(1, turn / 0.55)) * smooth(2, 9, along);
      cap.pose({ lean: side, tuck: smooth(17, 25, along) * (1 - Math.abs(side)), plant: 0, drive: 0, rest: 0 }, state.tick / 60, Math.min(1, along / 32), down * (Math.cos(turn) - 0.6));
      cap.rotation.set(-down * 0.6, -turn, 0, "YXZ");
      cap.position.set(X, (this.race?.high(X, S) ?? hill.y(S)) + (g.gz ?? 0) / 5120, -S);
      return over ? 0 : smooth(0.5, 1.8, Math.hypot(X - x, S - s));
    });

    // His way down, a point every other tick; at the end his last metres.
    const ring = over ? null : dh3dRing(state), carve = Math.abs(lean);
    this.beat.forEach((m, i) => {
      m.visible = ring !== null;
      if (!ring) return;
      m.position.set(x, hill.y(s) + 0.04, -s);
      m.rotation.x = -Math.atan(hill.slope(s));
      m.scale.setScalar(i ? ring.scale : 1);
      m.material.opacity = i ? 0.55 * (ring.off > 0 ? Math.max(0, 1 - ring.off / 8) : 1) : 0.4;
    });
    if (state.tick !== this.lastTick || over) {
      const tail: [number, number, number] = [x - Math.sin(h) * 0.7, s - Math.cos(h) * 0.7, carve];
      if (!this.way.length || Math.abs(this.way[0]![1] - tail[1]) > 0.55) this.way.unshift(tail);
      if (this.way.length > TRACK) this.way.length = TRACK;
    }
    this.lastTick = state.tick;
    if (this.race) this.race.track();
    else this.tracks.set([[x - Math.sin(h) * 0.7, s - Math.cos(h) * 0.7, carve], ...this.way], hill);
    this.race?.snow(run, h, this.billow, this.grains, this.flakes, now);
    this.snow({ x, s, h, v, lean, over, win, t, pushAge }, now, dt / 1000);

    const chase = dh3dPlayPose(x, s, h, this.ease, size.width / size.height, hill), back = over && win ? mtnWinBack(t) : 0;
    if (back) {
      const v = chase.target.map((q, i) => q - chase.eye[i]!), k = back / Math.hypot(...v);
      chase.eye = [chase.eye[0] - v[0]! * k, chase.eye[1] - v[1]! * k, chase.eye[2] - v[2]! * k];
    }
    const pose = mtnFill(this.race ? this.race.camera(chase, run) : chase, size.height, H), cam = cameraMatrices(pose, W, H);
    this.host.setCamera(cam);
    this.rivals.pose(pose.eye, [x, hill.y(s) + 1, -s]);
    const cheer = over ? (win ? smooth(0, 0.5, t) : 0) : smooth(this.finishS - 160, this.finishS - 40, s) * 0.5, hush = over && !win ? smooth(0.2, 1.4, t) : 0;
    this.world.update(pose.eye as V3, s, home ? 1e6 : state.next, (i) => downhillGateLit(state, i), now, cheer, hush, this.race?.rank(state));
    // Two splits at most, each on its own arch once its gate is behind him. Raced live they keep the bolt: the race tells the splits.
    this.world.splits.forEach((_, i) => this.world.say(i, courseGhostsMost() ? null : downhillSplitShown(state, i)));
    aimSun(this.world.sun, [x, hill.y(s + 7), -(s + 7)]);

    // The arch lights as he crosses; a missed gate's flag stands beside him on the penalty.
    const on = over && win ? smooth(0.1, 0.4, t) * (1 - smooth(0.9, 2.2, t)) : 0;
    this.flash.visible = on > 0.004;
    if (on > 0.004) {
      this.flash.position.set(0, hill.y(this.finishS + 58) + 9.5, -(this.finishS + 57));
      this.flash.scale.set(34, 20, 1);
      (this.flash.material as SpriteMaterial).opacity = on;
    }
    const lit = over && win ? smooth(0.15, 0.5, t) * (1 - smooth(1.5, 2.6, t)) : 0;
    this.gold.forEach((g, i) => {
      g.visible = lit > 0.004;
      if (!g.visible) return;
      const e = [-1, 1, 0][i]!;
      g.position.set(x + e * 2.75, hill.y(this.finishS) + (e ? MTN_GOLD : 0.2), -(this.finishS + (e ? 0.4 : 1.2)));
      g.scale.set(e ? 4.4 : 9, e ? 6.6 : 3.4, 1);
      g.material.opacity = lit * (e ? 0.85 : 0.26);
    });
    this.marks.forEach(({ flag, star, ray }, i) => {
      flag.visible = over && win;
      if (!flag.visible) return;
      const up = smooth(0, 0.22, t), e = i ? 1 : -1, twinkle = lit * (0.85 + 0.15 * Math.sin(t * 17 + i * 2));
      flag.position.set(x + e * MTN_MARK.x, hill.y(this.finishS) - (MTN_MARK.tall + 0.2) * (1 - up), -this.finishS);
      flag.rotation.z = e * MTN_MARK.lean;
      star.visible = ray.visible = lit > 0.004;
      star.scale.set(1.5, 1.5, 1);
      star.material.opacity = twinkle;
      ray.material.opacity = lit * 0.9;
    });
    const flag = over && !win && cause === "penalty";
    this.penalty.visible = flag;
    if (flag) {
      const p = smooth(0.1, 0.5, t), q = s + 0.2, X = x - 1.35;
      this.penalty.position.set(X, hill.y(q) - 2.2 * (1 - p), -q);
      this.penalty.rotation.z = -0.14 + 0.16 * Math.exp(-Math.max(0, t - 0.4) * 3) * Math.sin(t * 15);
    }
    const foot = project(cam, [x, hill.y(s) + 0.9, -s]);
    if (import.meta.env?.DEV && typeof window !== "undefined" && (window as unknown as { __DUELZ_3D_SKIP__?: boolean }).__DUELZ_3D_SKIP__) return;
    this.host.render(W, H, ratio);
    this.rivals.names(cam, ratio);
    this.dim(over && !win ? smooth(0.35, 1.7, t) : 0, W, H, foot, ratio);
    this.grab();
  }

  /** The loss's dusk: the picture dims round a pool of light on him. */
  private dim(k: number, w: number, h: number, on: { x: number; y: number }, ratio: number): void {
    const c = this.over2d;
    if (!c || (k === 0 && this.shade === 0)) return;
    this.shade = k;
    if (this.canvas && c.style.cssText !== this.canvas.style.cssText) {
      c.className = this.canvas.className;
      c.style.cssText = this.canvas.style.cssText;
      c.style.pointerEvents = "none";
    }
    if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) {
      c.width = Math.round(w * ratio);
      c.height = Math.round(h * ratio);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    if (k > 0) shadeRound(g, w, h, on.x, on.y, k);
  }
  /** The review shots' frame grab (dev builds only), as racing3d.ts's. */
  private grab(): void {
    if (!import.meta.env?.DEV || typeof window === "undefined") return;
    const w = window as unknown as { __DUELZ_3D_GRAB__?: boolean | string }, gl = this.host.renderer?.domElement;
    if (w.__DUELZ_3D_GRAB__ !== true || !gl) return;
    const c = document.createElement("canvas");
    c.width = gl.width;
    c.height = gl.height;
    const g = c.getContext("2d");
    g?.drawImage(gl, 0, 0);
    if (this.over2d && this.shade) g?.drawImage(this.over2d, 0, 0, gl.width, gl.height);
    w.__DUELZ_3D_GRAB__ = c.toDataURL();
  }

  /** Snow off the outside edges in a carve, a dust behind a tuck and a push, a wall of it as he stops. */
  private snow(c: { x: number; s: number; h: number; v: number; lean: number; over: boolean; win: boolean; t: number; pushAge: number }, now: number, dt: number): void {
    const hard = Math.abs(c.lean), quick = Math.min(1, c.v / 14), side = c.lean > 0 ? -1 : 1, y = this.hill.y(c.s) + 0.05, z = -c.s, slope = this.hill.slope(c.s);
    // Follow the actual ski tails through a carve. Sample the snow at
    // the emission point so the uphill edge never sprays below the piste.
    const sin = Math.sin(c.h), cos = Math.cos(c.h);
    const tail = (edge: number): V3 => {
      const s = c.s - cos * 0.7 + sin * edge;
      return [c.x - sin * 0.7 + cos * edge, this.hill.y(s) + 0.05, -s];
    };
    const back = c.v * 0.22;
    const down = this.race?.off ?? false;
    if (!c.over && !down && hard > 0.12 && quick > 0.1) {
      const at = tail(side * lerp(0.16, 0.3, hard)), k = hard * quick;
      this.billow.emit(at, [side * 2.6 * k, 0.5, back - c.v * 0.55], 70 * k, dt, now, { big: 0.5 + 0.5 * k, life: 0.6, spread: 0.5 });
      this.grains.emit(at, [side * 3.4 * k, 1.5 * k, back - c.v * 0.5], 260 * k, dt, now, { big: 0.085, life: 0.65, spread: 0.8 });
    }
    if (!c.over && !down && (this.ease.tuck > 0.5 || c.pushAge < 0.3) && quick > 0.3) for (const e of [-1, 1]) this.grains.emit(tail(e * 0.18), [e * 0.6, 0.7, -c.v * 0.7], 34, dt, now, { big: 0.045, life: 0.5, spread: 0.25 });
    // The win's fountains: two walls of snow off the line, one each side of him, up for a second and a half.
    if (c.over && c.win && c.t < 1.7) {
      const k = smooth(0, 0.25, c.t) * (1 - smooth(1.1, 1.7, c.t)), f = this.finishS + 0.8;
      for (const e of [-1, 1]) {
        const at: V3 = [c.x + e * 1.75, this.hill.y(f) + 0.05, -f];
        this.flakes.emit(at, [e * 0.35, 5.2, 0.2], 150 * k, dt, now, { big: 0.13, life: 1.15, spread: 1.7 });
      }
    }
    if (c.over && c.t < 0.85) {
      const k = 1 - c.t / 0.85;
      for (const e of [-1, 1]) {
        const at: V3 = [c.x + e * (c.win ? 1.1 : 0.6), y, z - 0.2 * slope];
        this.billow.emit(at, [e * 1.6, 0.9, 0.4], 26 * k, dt, now, { big: 0.6, life: 0.8, spread: 1 });
        this.flakes.emit(at, [e * 1.7, 3.4, 0.6], (c.win ? 90 : 60) * k, dt, now, { big: 0.1, life: 1.1, spread: 1.4 });
      }
    }
    this.billow.update(now, dt);
    this.grains.update(now, dt);
    this.flakes.update(now, dt);
  }

  /** The stage's own 2D canvas stays clear: nothing is written over the run. */
  overlay(): void {
    /* drawn in draw() */
  }

  dispose(): void {
    freeTextures(this.host.scene);
    this.world.dispose();
    this.cap.dispose();
    this.ghost.drop();
    this.race?.dispose();
    this.rivals.dispose();
    this.over2d?.remove();
    this.host.dispose();
  }
}
