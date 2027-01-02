/**
 * Slipstream's five rivals and its bell judge (slipstreamRev 2's look, December 2026; display only): the signed mockup's
 * rigged riders and track bike (riders.glb), one body in five painted suits. They pedal, get out of the saddle, sit up
 * and throw their arms wide by moving their hips, hands and feet; athleteRig.ts solves the rest.
 */
import { Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, SRGBColorSpace, TextureLoader, type Skeleton, type Texture } from "three";
import { captain3D, type Captain3D } from "../captain3d";
import type { PropSet } from "../loader";
import { mixPose, Rig, rigMesh, rigPaint, rigRot, rigSkeleton, type Pose, type RigData, type V3 } from "./athleteRig";
import { contact } from "./nightKit";
import { CAP_M, ridePoseCaptain } from "./sportsCaptainPose";
import { SLIPSTREAM_KIT, SLIPSTREAM_RIG, SLIPSTREAM_SUITS } from "./slipstreamRiders3d.data";

/** Skin and socks, by rider (1 to 5: red, blue, green, purple, white), as the mockup cast them. */
const CAST = [["#8a5638", "#d0102a"], ["#cf9873", "#d0102a"], ["#d2a077", "#d0102a"], ["#5e3825", "#d0102a"], ["#e0af90", "#d0102a"]] as const; // design-lint-ignore: 3D game art (skin and socks)
const KIT: Readonly<Record<string, string>> = {
  glove: "#10131c", trim: "#10131c", shoe: "#15171e", sole: "#d8dbe2", helmet: "#1c3a8c", visor: "#0b0e16", frame: "#1a1d27", carbon: "#14161b", tape: "#0d0e12", tyre: "#101114", disc: "#1e222d", chrome: "#c8cdd6", // design-lint-ignore: 3D game art (kit)
};
/** The bike's own places (gear.py's BIKE), metres. */
const BIKE = { bb: 0.285, rear: [0.335, -0.405], front: [0.335, 0.605], crank: 0.165, wheel: 0.335 } as const;
const RIGS = { rider: new Rig(SLIPSTREAM_RIG.rider as unknown as RigData), judge: new Rig(SLIPSTREAM_RIG.judge as unknown as RigData) };

let suits: Promise<Texture[]> | null = null;
export function loadSuits(): Promise<Texture[]> {
  suits ??= Promise.all(
    SLIPSTREAM_SUITS.map((u) =>
      new TextureLoader().loadAsync(u).then((t) => {
        t.flipY = false;
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      }),
    ),
  );
  suits.catch(() => (suits = null));
  return suits;
}

/** The rig's rotation applied to a point. */
const turn = (r: V3, p: V3): V3 => {
  const m = rigRot(r);
  return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
};
export type RideKind = "drops" | "sprint" | "aloft" | "sit";
/** riders.py's `ride`: a rider on the bike with the crank at `a` radians. */
export function ridePose(a: number, kind: RideKind): Pose {
  const body: Record<RideKind, [V3, V3, V3, V3]> = {
    drops: [[0, 1.055, -0.13], [0, 56, 0], [0, 76, 0], [0, 14, 0]],
    sprint: [[0, 1.16, 0.1], [0, 52, 0], [0, 66, 0], [0, 10, 0]],
    aloft: [[0, 1.052, -0.15], [0, 4, 0], [0, -8, 0], [0, -14, 0]],
    sit: [[0, 1.052, -0.15], [0, 18, 0], [0, 26, 0], [0, 44, 0]],
  };
  const [pelvis, hips, chest, head] = body[kind];
  const side = (x: number, off: number) => {
    const q = a + off, toe = 16 + 10 * Math.sin(q), f = turn([0, toe, 0], [0, 0.098, -0.125]);
    const foot: V3 = [0.12 * x + f[0], BIKE.bb - Math.sin(q) * BIKE.crank + f[1], Math.cos(q) * BIKE.crank + f[2]];
    const drops = kind === "drops" || kind === "sprint";
    const hand: V3 = kind === "aloft" ? [0.52 * x, 2.02, 0.02] : kind === "sit" ? [0.1 * x, 0.86, 0.5] : [0.22 * x, 0.78, 0.5];
    const elbow: V3 = kind === "aloft" ? [0.6 * x, -0.4, -0.6] : kind === "sit" ? [0.7 * x, -0.3, -0.7] : [0.75 * x, 0.1, -0.7];
    const palm: readonly [V3, V3] = kind === "aloft" ? [[0.35 * x, 1, 0.1], [0, 0, 1]] : drops ? [[-0.1 * x, -0.62, 0.75], [-x, -0.15, -0.1]] : [[0, -0.35, 1], [0, -1, -0.3]];
    return { foot, toe: [0, toe, 0] as V3, knee: [0.02 * x, 0.3, 1] as V3, hand, elbow, palm };
  };
  const L = side(1, 0), R = side(-1, Math.PI);
  return { pelvis, hips, chest, head, footL: L.foot, footR: R.foot, footrotL: L.toe, footrotR: R.toe, kneeL: L.knee, kneeR: R.knee, handL: L.hand, handR: R.hand, elbowL: L.elbow, elbowR: R.elbow, palmL: L.palm, palmR: R.palm };
}

const need = (props: PropSet, name: string) => {
  const p = props.get(name);
  if (!p) throw new Error(`riders.glb: no ${name}`);
  return p.geometry;
};
const paintOf = (skin: string, sock: string, more: Readonly<Record<string, string>> = {}) => (i: number): string | null => {
  const k = SLIPSTREAM_KIT[i] ?? "";
  return more[k] ?? (k === "skin" ? skin : k === "sock" ? sock : (KIT[k] ?? null));
};

/** The track bike's pieces on `g`: its wheels and cranks each turned about their own axle. */
function trackBike(g: Group, props: PropSet, paint: (i: number) => string | null, steel: MeshStandardMaterial | MeshLambertMaterial, shadows: boolean): { crank: Mesh; wheels: Mesh[] } {
  const part = (name: string, y: number, z: number): Mesh => {
    const x = new Mesh(rigPaint(need(props, `bike_${name}`), paint).translate(0, -y, -z), steel);
    x.position.set(0, y, z);
    x.castShadow = shadows;
    g.add(x);
    return x;
  };
  part("frame", 0, 0);
  const wheels = [part("rear", BIKE.rear[0], BIKE.rear[1]), part("front", BIKE.front[0], BIKE.front[1])];
  const c = contact(0.45);
  c.scale.set(0.6, 1.8, 1);
  c.position.y = 0.012;
  g.add(c);
  return { crank: part("crank", BIKE.bb, 0), wheels };
}

/** The Captain on his navy bike with gold tape, standing at the origin facing +z: the one final model, in the signed poses. */
export class CaptainRider {
  readonly g = new Group();
  readonly him: Captain3D | null;
  private readonly bike: { crank: Mesh; wheels: Mesh[] };
  constructor(props: PropSet, captain: PropSet | null, lite: boolean) {
    const kit = { frame: "#1b2468", disc: "#10131b", tape: "#f0ac1c", carbon: "#0e1015" }; // design-lint-ignore: 3D game art (his bike)
    this.bike = trackBike(this.g, props, paintOf("#000000", "#000000", kit), new MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: lite ? 0 : 0.2, envMapIntensity: 0.9 }), !lite); // design-lint-ignore: 3D game art (no skin shows)
    this.him = captain ? captain3D(captain, { lite, air: 0.15 }) : null;
    if (this.him) {
      this.him.root.rotation.y = -Math.PI / 2;
      this.him.root.scale.setScalar(CAP_M);
      this.g.add(this.him.root);
    }
    this.pose(0, 0, 0, 0, 0);
  }
  /** `a` the crank, `roll` the wheels (radians); `up` 0…1 out of the saddle; `sit` 0…1 sat up after the line; `wind` the cape's clock. */
  pose(a: number, roll: number, up: number, sit: number, wind: number): void {
    this.him?.pose(ridePoseCaptain(a, up * (1 - sit), sit, wind), Math.sin(wind) * 0.3);
    this.bike.crank.rotation.x = a;
    for (const w of this.bike.wheels) w.rotation.x = roll;
  }
  dispose(): void {
    this.him?.dispose();
  }
}

/** One rival on their bike, standing at the origin facing +z. */
export class TrackRider {
  readonly g = new Group();
  private readonly sk: Skeleton = rigSkeleton();
  private readonly bike: { crank: Mesh; wheels: Mesh[] };
  constructor(props: PropSet, suit: Texture | null, i: number, shadows: boolean) {
    const [skin, sock] = CAST[i]!, paint = paintOf(skin, sock);
    const m = (rough: number, map: Texture | null = null, metal = 0) => shadows
      ? new MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, map, envMapIntensity: 0.9 })
      : new MeshLambertMaterial({ vertexColors: true, map });
    this.g.add(rigMesh(rigPaint(need(props, "rider_suit"), () => null), m(0.62, suit), this.sk, shadows), rigMesh(rigPaint(need(props, "rider_kit"), paint), m(0.42), this.sk, shadows));
    this.bike = trackBike(this.g, props, paint, m(0.34, null, 0.1), shadows);
  }
  private opacity = 1;
  /** See-through (1 opaque) while this rider is between the camera and you. */
  fade(k: number): void {
    // Most riders never pass between the rider and the camera.
    if (this.opacity === k) return;
    this.opacity = k;
    this.g.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | MeshLambertMaterial | undefined;
      if (!m || !("vertexColors" in m) || !m.vertexColors) return;
      const clear = k < 0.995;
      if (m.transparent !== clear) {
        m.transparent = clear;
        m.needsUpdate = true;
      }
      m.opacity = k;
    });
  }
  /** `a` the crank, `roll` the wheels (radians); `up` 0…1 out of the saddle; `end` 0…1 sat up, or arms wide. */
  pose(a: number, roll: number, up: number, end = 0, wide = false): void {
    // Only build both skeleton poses while the rider is getting out of the saddle.
    let p = up <= 0 ? ridePose(a, "drops")
      : up >= 1 ? ridePose(a, "sprint")
      : mixPose(ridePose(a, "drops"), ridePose(a, "sprint"), up);
    if (end > 0) p = mixPose(p, ridePose(a, wide ? "aloft" : "sit"), end);
    // The shoulders work with the pedals, harder out of the saddle.
    const sway = Math.sin(a) * (0.012 + 0.03 * up) * (1 - end);
    RIGS.rider.apply({ ...p, pelvis: [p.pelvis[0] - sway, p.pelvis[1], p.pelvis[2]] }, this.sk);
    this.bike.crank.rotation.x = a;
    for (const w of this.bike.wheels) w.rotation.x = roll;
  }
}

const STAND: Pose = { pelvis: [0, 0.96, 0], chest: [0, -3, 0], footL: [0.15, 0.078, 0.03], footR: [-0.15, 0.078, -0.02], footrotL: [12, 0, 0], footrotR: [-12, 0, 0], handL: [0.07, 0.98, -0.2], handR: [-0.06, 1.01, -0.22], elbowL: [1, 0, -0.5], elbowR: [-1, 0, -0.5], palmL: [[-0.8, -0.3, 0], [0, 0, -1]], palmR: [[0.8, -0.3, 0], [0, 0, -1]] };
const CALL: Pose = { pelvis: [0, 0.95, 0], hips: [0, 0, -2], chest: [-4, -5, 4], head: [-4, 2, 0], footL: [0.17, 0.078, 0.05], footR: [-0.15, 0.078, -0.05], footrotL: [16, 0, 0], footrotR: [-14, 0, 0], handR: [-0.3, 2.08, 0.1], elbowR: [-1, 0, 0], palmR: [[-0.05, 1, 0.05], [0.1, 0, 1]], handL: [0.24, 1.04, 0.05], elbowL: [1, 0.1, -0.35], palmL: [[-0.7, -0.35, 0.5], [-0.6, 0.2, -0.6]] };

/** The bell judge: hands behind their back, then an arm up for the last lap. */
export class BellJudge {
  readonly g = new Group();
  private readonly sk: Skeleton = rigSkeleton();
  constructor(props: PropSet, shadows: boolean) {
    const more = { shirt: "#f3f6fb", pants: "#14265e", trim: "#14265e", belt: "#14161d", hair: "#2a1a10" }; // design-lint-ignore: 3D game art (the judge)
    this.g.add(rigMesh(rigPaint(need(props, "judge_kit"), paintOf("#cf9873", "#14161d", more)), new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), this.sk, shadows)); // design-lint-ignore: 3D game art (the judge)
    const c = contact(0.45);
    c.position.y = 0.02;
    this.g.add(c);
    this.pose(0, 0);
  }
  pose(up: number, t: number): void {
    const p = mixPose(STAND, CALL, up), w = Math.sin(t * 5) * 0.09 * up;
    RIGS.judge.apply({ ...p, handR: [p.handR[0] + w, p.handR[1] - Math.abs(w) * 0.3, p.handR[2]] }, this.sk);
  }
}
