/**
 * Downhill's skier on its signed look (downhillRev 3; December 2026; display only): the one final Captain
 * (../captain3d.ts) on gold race skis with thin white poles, in the signed mockup's own poses (sportsCaptainPose.ts). He
 * faces -z with his boots either side of the origin, as the old skier did, and carves by pose: never by tipping him over.
 */
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { captain3D, type Captain3D } from "../captain3d";
import type { PropSet } from "../loader";
import { rigRot, type V3 } from "./athleteRig";
import { smooth } from "./nightKit";
import { CAP_M, SKI_POSES, mixSki, type SkiPose } from "./sportsCaptainPose";

const GOLD = "#f0ac1c", WHITE = "#e6ecf6", DARK = "#14171c"; // design-lint-ignore: 3D game art (his skis and poles)
/** The race's poles. */
const RACE_POLE = "#2a3140"; // design-lint-ignore: 3D game art (his poles)
const SOLE = 0.108 * CAP_M, LONG = 1.72;

/** One race ski, its boot's sole over the origin, tip towards +z (the mockup's gear.py). */
function skiShape(): BufferGeometry {
  const N = 28, P: number[] = [], I: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, z = (t - 0.44) * LONG;
    let w = 0.031 + 0.013 * (2 * t - 1) ** 2 + 0.004 * t;
    if (t > 0.93) w *= Math.sqrt(Math.max(0.02, 1 - ((t - 0.93) / 0.07) ** 2));
    const y = 0.004 + (t > 0.86 ? 0.13 * ((t - 0.86) / 0.14) ** 2 : 0) + (t < 0.05 ? 0.02 * ((0.05 - t) / 0.05) ** 2 : 0);
    P.push(-w, y, z, w, y, z, -w, y + 0.014, z, w, y + 0.014, z);
    if (i) for (const [a, b, c, d] of [[2, 3, 6, 7], [1, 0, 5, 4], [0, 2, 4, 6], [3, 1, 7, 5]] as const) {
      const q = (i - 1) * 4;
      I.push(q + a, q + c, q + b, q + b, q + c, q + d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** What he is doing: how far he leans (-1 left … 1 right), tucks, and how far into the push's plant and drive he is; `rest` stood at the end. */
export interface SkierPose {
  lean: number;
  tuck: number;
  plant: number;
  drive: number;
  rest: number;
}
export function skierPose(p: SkierPose): SkiPose {
  let q = mixSki(SKI_POSES.stand, SKI_POSES.tuck, p.tuck);
  const push = Math.min(1, p.plant + p.drive);
  if (push > 0) q = mixSki(q, mixSki(SKI_POSES.plant, SKI_POSES.drive, p.drive / (p.plant + p.drive)), push);
  q = mixSki(q, SKI_POSES.rest, p.rest);
  // A turn is a whole turn: he is right over on his edges, cape flung, from under half the lean on, as signed.
  const k = smooth(0, 0.4, Math.abs(p.lean)) * (1 - 0.3 * p.tuck);
  return mixSki(q, p.lean > 0 ? SKI_POSES.right : SKI_POSES.left, k);
}

const UP = new Vector3(0, 1, 0), D = new Vector3(), Q = new Quaternion();
export class SkiCaptain extends Group {
  readonly him: Captain3D | null;
  private readonly skis: Mesh[];
  private readonly poles: { shaft: Mesh; grip: Mesh; basket: Mesh }[];
  /** `race` (downhillRev 5): dark poles, thicker than the white ones, as the push is all in the poles and white cannot be seen on snow; `cape`, a rival's own. */
  constructor(captain: PropSet | null, lite: boolean, race?: { cape?: string }) {
    super();
    const kit = new Group();
    // His kit is laid out x to his left and z the way he faces; the view has him face -z.
    kit.rotation.y = Math.PI;
    this.add(kit);
    this.him = captain ? captain3D(captain, { lite, air: 0.25 }) : null;
    if (this.him) {
      this.him.root.rotation.y = -Math.PI / 2;
      this.him.root.scale.setScalar(CAP_M);
      kit.add(this.him.root);
    }
    const mat = (color: string, roughness: number, metalness: number) => new MeshStandardMaterial({ color, roughness, metalness: lite ? 0 : metalness, side: DoubleSide });
    const gold = mat(GOLD, 0.28, 0.2), white = mat(race ? RACE_POLE : WHITE, 0.3, 0.4), dark = mat(DARK, 0.6, 0);
    const add = (g: BufferGeometry, m: MeshStandardMaterial, name: string): Mesh => {
      const x = new Mesh(g, m);
      x.name = name;
      x.castShadow = true;
      kit.add(x);
      return x;
    };
    const plank = skiShape(), rod = new CylinderGeometry(0.0085, 0.006, 1, 8), top = new CylinderGeometry(0.018, 0.015, 0.17, 10), cup = new CylinderGeometry(0.01, 0.045, 0.02, 14);
    this.skis = [0, 1].map(() => add(plank, gold, "ski"));
    this.poles = [0, 1].map(() => ({ shaft: add(rod, white, "pole"), grip: add(top, dark, "pole"), basket: add(cup, white, "pole") }));
    if (race) for (const p of this.poles) {
      p.shaft.scale.x = p.shaft.scale.z = 2.1;
      p.basket.scale.setScalar(1.7);
    }
    if (race?.cape && this.him) this.dye(race.cape);
    this.pose({ lean: 0, tuck: 0, plant: 0, drive: 0, rest: 0 }, 0);
  }
  /** His cape and its gold in another colour (his own materials, so nobody else's change). */
  private dye(colour: string): void {
    this.him!.root.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !/^(cape|collar|capein|gold|bolt)/.test(m.name)) return;
      const of = m.material as MeshStandardMaterial, own = of.clone();
      own.onBeforeCompile = of.onBeforeCompile;
      own.customProgramCacheKey = of.customProgramCacheKey;
      own.color = new Color(colour).multiplyScalar(m.name === "capein" ? 0.75 : 1);
      m.material = own;
    });
  }
  /** `t` seconds, for the cape: it ripples with `speed` (0…1). `lie`: how much steeper the snow is than he is pitched (radians): his skis lie flat on it. */
  pose(p: SkierPose, t: number, speed = 0, lie = 0): void {
    this.stand(skierPose(p), t, speed, lie);
  }
  /** Him in a pose of his own, kit and all. */
  stand(q: SkiPose, t: number, speed = 0, lie = 0): void {
    this.him?.pose(q.pose, Math.sin(t * 9) * 0.5 * (0.2 + speed) + t * 3 * speed);
    q.ankle.forEach((a, i) => {
      const m = rigRot(q.boot[i as 0]), at = (v: V3): V3 => [a[0] + m[0] * v[0] + m[1] * v[1] + m[2] * v[2], a[1] + m[3] * v[0] + m[4] * v[1] + m[5] * v[2], a[2] + m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
      const s = this.skis[i]!;
      s.position.set(...at([0, -SOLE, 0.053]));
      s.rotation.set(lie, 0, (-q.boot[i as 0][2] * Math.PI) / 180);
      const h = q.hand[i as 0], e = q.tip[i as 0], pole = this.poles[i]!;
      D.set(e[0] - h[0], e[1] - h[1], e[2] - h[2]);
      const long = D.length();
      Q.setFromUnitVectors(UP, D.normalize().negate());
      pole.shaft.position.set((h[0] + e[0]) / 2, (h[1] + e[1]) / 2, (h[2] + e[2]) / 2);
      pole.shaft.scale.y = long;
      pole.grip.position.set(...h);
      pole.basket.position.set(e[0] + D.x * 0.07, e[1] + D.y * 0.07, e[2] + D.z * 0.07);
      for (const o of [pole.shaft, pole.grip, pole.basket]) o.quaternion.copy(Q);
    });
  }
  override dispose(): void {
    this.him?.dispose();
  }
}
