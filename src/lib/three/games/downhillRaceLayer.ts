/**
 * What the race adds to Downhill's signed mountain (downhillRev 5, 31 Dec 2026; display only, never read by the sim), as drawn and passed in
 * docs/design/mockups-dec-2026/races/downhill/: the push with its weight, the arm that takes a pole, a fall, the skis thrown across, the
 * groove a carve presses and the wide scrape a skid leaves, the snow each throws up, and the five others on the hill. The look, the camera
 * and the finishes stay downhillMtnView.ts's; it asks this for what is the race's own.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, type Object3D, type Scene } from "three";
import { withCharacter } from "@/lib/arcade/cast/cast";
import { courseGhostsMost } from "@/lib/arcade/courseGhosts.renderer";
import type { DownhillState } from "@/lib/arcade/downhill";
import { downhillIslandAt } from "@/lib/arcade/downhillRace";
import { raceBlock, raceEase, raceFall, raceLift, raceNear, raceRank, raceReach, raceRows, raceSquare, raceSwing, RaceMemory } from "@/lib/arcade/downhillRaceShow";
import { downhillRivals } from "@/lib/arcade/downhillRivals";
import type { DvHill } from "@/lib/arcade/downhillView";
import type { PropSet } from "../loader";
import type { CameraPose } from "../projection";
import type { V3 } from "./athleteRig";
import { dh3dHeading, dh3dMps, dh3dS, dh3dX } from "./downhill3dLayout";
import { SkiCaptain, skierPose } from "./downhillCaptain";
import type { MtnRace } from "./downhillMtnWorld";
import { blockPose, pushPose } from "./downhillRacePose";
import { lerp, type Puffs } from "./nightKit";

/** Rows of his track, a row every other tick. */
const ROWS = 76;
/** The others are drawn from this far behind him to this far ahead (m). */
const SEEN = [-9, 80] as const;

/** The race's mountain as the world builds it. */
export function mtnRace(state: Readonly<DownhillState>): MtnRace {
  const p = state.plan.race!, is = p.island;
  return {
    lift: (x, s) => raceLift(p, x, s),
    ends: p.parts.slice(0, -1).map((q) => q.y1 / 20),
    colours: raceRows(p),
    trees: { from: is.y0 / 20, to: is.y1 / 20, x: dh3dX(is.x), half: (s) => downhillIslandAt(is, Math.round(s * 20)) / 20 },
  };
}

/** His track: two grooves pressed into the snow with a lit lip each; a skid scrapes both wide. */
class Groove {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly p = new Float32Array(ROWS * 24);
  private readonly c = new Float32Array(ROWS * 32);
  constructor() {
    const g = new BufferGeometry(), I: number[] = [];
    g.setAttribute("position", new BufferAttribute(this.p, 3));
    g.setAttribute("color", new BufferAttribute(this.c, 4));
    for (let i = 1; i < ROWS; i++) for (const j of [0, 2, 4, 6]) {
      const a = (i - 1) * 8 + j;
      I.push(a, a + 1, a + 8, a + 1, a + 9, a + 8);
    }
    g.setIndex(I);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  set(m: RaceMemory, high: (x: number, s: number) => number): void {
    const way = m.way, n = Math.min(ROWS, Math.ceil(way.length / 2));
    this.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 24);
    for (let i = 0; i < n; i++) {
      const at = way.length - 1 - i * 2, q = way[at]!, old = 1 - i / ROWS, k = q.off ? 0 : old * Math.min(1, (i + 0.2) / 2), s = q.s - 0.5;
      // A scrape opens out of the grooves and closes into them again, its sides rough where the skis bit and slipped.
      let skid = 0;
      for (let j = -4; j <= 4; j++) skid += way[Math.max(0, Math.min(way.length - 1, at + j))]!.skid ? 1 / 9 : 0;
      const rough = 0.5 + 0.5 * Math.sin(q.tick * 2.4), w = lerp(0.1, 0.36 + 0.14 * rough, skid), gap = lerp(lerp(0.17, 0.26, Math.abs(q.edge)), 0.24, skid);
      [-1, 1].forEach((e, side) => {
        const x = q.x + e * gap;
        // The edge he is on cuts deeper.
        const deep = lerp(0.55 + 0.3 * Math.max(0, q.edge * e), 0.13 + 0.07 * rough, skid);
        [[-w / 2, 1], [w / 2, 1], [w / 2, 0], [w / 2 + 0.05, 0]].forEach(([d, dark], j) => {
          const o = i * 8 + side * 4 + j, X = x + d!;
          this.p.set([X, high(X, s) + 0.03, -s], o * 3);
          this.c.set(dark ? [0.2, 0.33, 0.62, deep * k] : [1.2, 1.2, 1.2, 0.55 * k], o * 4);
        });
      });
    }
    this.mesh.geometry.attributes["position"]!.needsUpdate = true;
    this.mesh.geometry.attributes["color"]!.needsUpdate = true;
  }
}

export interface RaceFrame {
  state: Readonly<DownhillState>;
  /** Where the view stands him (m), his speed (m/s), and how tucked he is drawn. */
  x: number;
  s: number;
  v: number;
  tuck: number;
  over: boolean;
  rest: number;
  /** Seconds, for what waves. */
  t: number;
  dt: number;
}

export class RaceLayer {
  readonly memory = new RaceMemory();
  private readonly groove = new Groove();
  private readonly others: { him: SkiCaptain; at: ReturnType<typeof downhillRivals>[number]["at"] }[];
  private near = 0;
  private fresh = true;
  private seen = -1;
  /** How far his weight is on the poles (0 … 1). */
  private down = 0;

  constructor(private readonly scene: Scene, captain: PropSet | null, state: Readonly<DownhillState>, private readonly hill: DvHill, private readonly finishS: number) {
    scene.add(this.groove.mesh);
    this.others = courseGhostsMost() ? [] : withCharacter(null, () => downhillRivals(state.plan).map((r) => ({ him: new SkiCaptain(captain, true, { cape: r.cape }), at: r.at })));
    for (const o of this.others) scene.add(o.him);
  }

  /** The snow's height at (x, s) metres. */
  high = (x: number, s: number): number => this.hill.y(s) + (this.plan ? raceLift(this.plan, x, s) : 0);
  /** He is off the snow, or down on it: his skis throw none. */
  off = false;
  private plan: DownhillState["plan"]["race"] = undefined;
  /** The slope along his way at (x, s). */
  slope = (x: number, s: number): number => (this.high(x, s - 0.4) - this.high(x, s + 0.4)) / 0.8;

  see(state: Readonly<DownhillState>): void {
    this.plan = state.plan.race;
    this.off = state.ski!.air > 0 || state.ski!.hold > 0;
    if (this.memory.see(state)) {
      this.fresh = true;
      this.seen = state.tick;
    }
  }
  /** Whether his going down has turned into a tuck: a push looks the same until he has held it. */
  tucks(state: Readonly<DownhillState>): boolean {
    const q = state.ski!, p = this.memory.push(state);
    return q.down > 0 && !q.hold && (!p || p.age > 0.22);
  }
  lean(state: Readonly<DownhillState>): number {
    return Math.max(-1, Math.min(1, (state.ski!.edge / 4096) * 1.15)) * (1 - 0.94 * raceSquare(state));
  }

  /** Poses him and stands him on the snow. `h` is where his skis point. */
  him(cap: SkiCaptain, f: RaceFrame, h: number, lean: number): void {
    const { state, x, s } = f, q = state.ski!, push = f.over ? null : this.memory.push(state);
    const base = skierPose({ lean: q.hold ? 0 : lean, tuck: f.tuck, plant: 0, drive: 0, rest: f.rest });
    const p = pushPose(base, push, f.over ? 0 : raceReach(state), push ? s - push.s : 0), arm = f.over ? { k: 0, side: 1 as const } : raceBlock(state);
    this.down = p.down;
    const pitch = Math.atan(this.slope(x, s));
    cap.stand(blockPose(p.q, arm.k, arm.side), f.t, Math.min(1, f.v / 32), pitch * (Math.cos(h) - 0.6));
    cap.rotation.set(-pitch * 0.6, -h - (f.over ? 0 : raceSwing(state)), 0, "YXZ");
    cap.position.set(x, this.high(x, s) + (f.over ? 0 : q.h / 256 / 20), -s);
    const fall = f.over ? null : raceFall(state);
    if (fall) {
      const k = fall.down * (1 - fall.up);
      cap.rotation.x += -1.35 * k + pitch * 0.6 * k;
      cap.rotation.y += fall.side * 1.5 * k;
      cap.rotation.z = fall.side * 0.7 * k;
      cap.position.y += 0.22 * Math.sin(Math.PI * Math.min(1, fall.age / 0.24)) + 0.1 * k;
    }
  }

  /** Another player in a live race, from their own run alone: on this hill, where and as their sim has them. */
  rival(cap: SkiCaptain, state: Readonly<DownhillState>, from: number): V3 | null {
    const q = state.ski!, x = dh3dX(state.px / 256), s = dh3dS(state.py / 256), away = s - from;
    if (away < SEEN[0] || away > 130) return null;
    const h = dh3dHeading(state.vx, state.vy), v = dh3dMps(state.vy), last = [...state.pops].reverse().find((p) => p.k === 7 || p.k === 8), age = last ? (state.tick - last.t) / 60 : 9;
    const p = pushPose(skierPose({ lean: q.hold ? 0 : this.lean(state), tuck: q.down > 0 && !q.hold && age > 0.3 ? 1 : 0, plant: 0, drive: 0, rest: 0 }), last && age < 1 ? { age, let: age > 0.13 ? age - 0.13 : -1, worth: 1, x: dh3dX(last.x), s: last.y / 20 } : null, raceReach(state), last ? s - last.y / 20 : 0);
    const pitch = Math.atan(this.slope(x, s)), fall = raceFall(state), k = fall ? fall.down * (1 - fall.up) : 0;
    cap.stand(p.q, state.tick / 60, Math.min(1, v / 32), pitch * (Math.cos(h) - 0.6));
    cap.rotation.set(-pitch * 0.6 * (1 - k) - 1.35 * k, -h - raceSwing(state) + (fall ? fall.side * 1.5 * k : 0), fall ? fall.side * 0.7 * k : 0, "YXZ");
    cap.position.set(x, this.high(x, s) + q.h / 256 / 20 + 0.1 * k, -s);
    return [x, this.high(x, s) + 2.05, -s];
  }

  /** The five others, where the deal has them (none in a live race: the hill is the players' own). */
  field(f: RaceFrame): void {
    withCharacter(null, () => {
      for (const [i, { him, at }] of this.others.entries()) {
        const q = at(f.state.tick), away = q.s - f.s;
        him.visible = away > SEEN[0] && away < SEEN[1] && q.s < this.finishS + 50;
        if (!him.visible) continue;
        // Nobody skis through him, or stands between him and the camera.
        const x = q.x + this.memory.aside(i, q.x - f.x, away, f.s, f.state.tick);
        const pitch = Math.atan(this.slope(x, q.s)), rest = skierPose({ lean: q.lean, tuck: q.tuck ? 1 : 0, plant: 0, drive: 0, rest: 0 }), bit = q.push < 0.7 ? at(f.state.tick - Math.round(q.push * 60)) : null;
        const p = pushPose(rest, bit ? { age: q.push, let: q.push > 0.13 ? q.push - 0.13 : -1, worth: 1, x: bit.x, s: bit.s } : null, f.state.tick < 20 ? 1 : q.push < 9 ? raceEase(q.push, 0.42, 0.58) : 0, bit ? q.s - bit.s : 0);
        him.stand(p.q, f.t + q.s, Math.min(1, q.v / 32), pitch * (Math.cos(q.th) - 0.6));
        him.rotation.set(-pitch * 0.6, -q.th, 0, "YXZ");
        him.position.set(x, this.high(x, q.s), -q.s);
      }
    });
  }

  track(): void {
    this.groove.set(this.memory, this.high);
  }

  /** Nearer out of the hut and after a fall; it nods as his weight comes down on the poles, and jolts when he falls or lands heavily. */
  camera(pose: CameraPose, f: RaceFrame): CameraPose {
    // At the start all six are in the picture; it comes in on him as they string out.
    const want = f.over ? 0 : raceNear(f.state.ski!.hold ? 0 : f.v) * (f.state.ski!.falls ? 1 : 0.1 + 0.6 * raceEase(f.state.tick, 170, 400));
    this.near = this.fresh ? want : this.near + (want - this.near) * (1 - Math.exp(-f.dt / (want > this.near ? 0.22 : 0.4)));
    this.fresh = false;
    const k = this.near, me = [f.x, this.high(f.x, f.s) + 1, -f.s], on = [f.x, this.high(f.x, f.s + 7) + 0.4, -(f.s + 7)];
    const mix = (a: CameraPose["eye"], b: number[]): [number, number, number] => [lerp(a[0], b[0]!, k), lerp(a[1], b[1]!, k), lerp(a[2], b[2]!, k)], eye = mix(pose.eye, me), target = mix(pose.target, on);
    const hit = f.over ? undefined : [...f.state.pops].reverse().find((p) => p.k === 13 || p.k === 16 || p.k === 3), age = hit ? (f.state.tick - hit.t) / 60 : 9, big = hit?.k === 13 ? 0.13 : hit?.k === 16 ? 0.09 : 0.035;
    const jolt = age < 0.3 ? Math.sin(age * 60) * big * (1 - age / 0.3) : 0;
    eye[1] -= 0.2 * this.down;
    if (hit?.k === 16) eye[1] += jolt;
    else eye[0] += jolt;
    return { ...pose, eye, target };
  }

  /** Every pole he has knocked: flat under his arm, then up again behind him. */
  poles(state: Readonly<DownhillState>, bend: (i: number, side: -1 | 1, a: number) => void): void {
    for (const i of this.memory.flat.keys()) {
      const o = this.memory.over(state, i);
      if (o) bend(i, o.side, Math.abs(o.a) < 0.003 ? 0 : o.a);
    }
  }
  rank = (state: Readonly<DownhillState>): ((i: number) => number) => raceRank(state);

  /** The snow he throws: a wall off a skid, two bursts where the poles bite, a cloud where he lands or falls or a pole goes over. */
  snow(f: RaceFrame, h: number, billow: Puffs, grains: Puffs, flakes: Puffs, now: number): void {
    const { state, x, s } = f, q = state.ski!, at = (X: number, S: number, up = 0.05): V3 => [X, this.high(X, S) + up, -S];
    if (!f.over && q.skid && !q.air && !q.hold) {
      const e = Math.sign(q.edge) || 1, k = Math.min(1, f.v / 16), sin = Math.sin(h), cos = Math.cos(h);
      for (const a of [-0.55, 0.1, 0.6]) {
        const S = s + a * cos, X = x + a * sin - e * 0.35, on = at(X, S);
        billow.emit(on, [-e * 3.6 * k, 1.5 * k, -f.v * 0.3], 46 * k, f.dt, now, { big: 1.1, life: 0.6, spread: 0.6 });
        grains.emit(on, [-e * 4.4 * k, 2.6 * k, -f.v * 0.3], 190 * k, f.dt, now, { big: 0.09, life: 0.7, spread: 0.9 });
      }
    }
    for (const p of state.pops) {
      if (p.t <= this.seen || state.tick - p.t > 20) continue;
      const X = dh3dX(p.x), S = p.y / 20;
      if (p.k === 7 || p.k === 8 || p.k === 9) {
        const n = p.k === 7 ? 1 : p.k === 8 ? 0.7 : 0.35;
        for (const e of [-1, 1]) {
          const on = at(X + e * 0.44, S + 0.66);
          billow.emit(on, [e * 0.4, 0.5, 0.6], Math.round(8 * n), 1, now, { big: 0.42, life: 0.45, spread: 0.14 });
          flakes.emit(on, [e * 0.7, 1.5 * n, 1.1], Math.round(16 * n), 1, now, { big: 0.05, life: 0.5, spread: 0.2 });
        }
      } else if (p.k === 13 || p.k === 16 || p.k === 17) {
        const big = p.k === 13 ? 1.7 : p.k === 16 ? 1 : 0.4;
        billow.emit(at(X, S), [0, 0.9 * big, -0.6], Math.round(26 * big), 1, now, { big: 0.9 * big, life: 0.8, spread: 1.5 * big });
        flakes.emit(at(X, S), [0, 2.6 * big, -1], Math.round(60 * big), 1, now, { big: 0.08, life: 0.9, spread: 1.3 * big });
      } else if (p.k === 3) {
        const e = Math.sign(X - x) || 1;
        billow.emit(at(X + e * 0.4, S + 0.6), [e * 1.2, 0.8, -1.2], 12, 1, now, { big: 0.6, life: 0.6, spread: 0.9 });
        flakes.emit(at(X, S + 0.3), [e * 1.4, 2, -2], 20, 1, now, { big: 0.06, life: 0.6, spread: 0.6 });
      }
    }
    this.seen = state.tick;
  }

  dispose(): void {
    for (const o of this.others) {
      this.scene.remove(o.him as Object3D);
      o.him.dispose();
    }
  }
}
