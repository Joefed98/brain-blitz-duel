/**
 * Flightpath's signed archery field in 3D (bullRev 11, today's stamp; Dec 2026; display only, never read by the sim): the
 * mock-up's own scene (branch claude/sports-mockups-a, scenes/flight.ts) with its Blender models, seen through its own
 * camera. As in the mock-up, the hills, trees and hedge are the lens's soft picture behind the lens's sharp things: the
 * stand and its straw butt, the flags, the arrows, the quiver and the walnut bow. Everything that moves is placed by the 2D
 * look's facts (flightLook.renderer.ts), so both views show the same picture; the 2D look is what a weak phone, reduced
 * motion or a phone without WebGL draws.
 *
 * Scene units are the mock-up's metres: x across, y up, the archer looking down -z.
 */
import {
  BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, Matrix4, Mesh, Vector3,
  type IUniform, type Material, type MeshBasicMaterial, type MeshPhysicalMaterial, type WebGLProgramParametersWithUniforms,
} from "three";
import {
  drawFlightLookAir, drawFlightLookGlow, drawFlightLookOver, drawFlightLookShades, drawFlightLookUnder, fpFaceAt, fpFacePoint, fpFieldAt, fpLookFrame, fpLookNow, fpMissedAt, fpQuiverAt,
  fpSightArcs, fpStuckBig, fpStuckShake, FP_NEAR, type FpNow,
} from "@/lib/arcade/flightLook.renderer";
import { fpLive, fpNewView } from "@/lib/arcade/flight10.renderer";
import { BULLSEYE_REV_TRUE, FP_PER_END, FP_FACE_R, fpSight, type FpState } from "@/lib/arcade/flight10";
import type { BullseyeState } from "@/lib/arcade/bullseye";
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp01, smooth } from "@/lib/arcade/lookKit.renderer";
import type { ThreeHost } from "../host";
import { cameraMatrices } from "../projection";
import type { ThreeView } from "../view";
import { b, framed, LookKit, PaintLayer, ScreenCard, type LookParts } from "./lookKit3d";

const EYE = [0.22, 1.66, 2.3] as const;
const AIM = [0.24, 1.05, -9] as const;
/** The signed screen's play area, and a metre at one metre off on it (px). */
const PLATE = { width: 390, height: 792 };
const CAM = cameraMatrices({ eye: [...EYE], target: [...AIM], up: [0, 1, 0], fovY: 35, near: 0.05, far: 260 }, PLATE.width, PLATE.height);
const FOCAL = PLATE.height / 2 / Math.tan((35 * Math.PI) / 360);
/** What the packed panorama was divided by (scripts/three-art/sports_a). */
const ENV_SCALE = 1.6;
/** The stand as the mock-up built it: how far it is, the height of its middle, how it leans. */
const HOME = 9, MID = 1.42, LEAN = -Math.PI / 20;
const FULL = 11.3;
/** The face's radius in the scene, and a sim cm. */
const FACE = 0.784;
const CM = FACE / FP_FACE_R;
const P = 256;
/** Drawn in this order, all among the solid things. */
const FIELD = 0, UNDER = 1, STAND = 2, SHADES = 3, STUCK = 4, AIR = 5, FLIGHT = 6, SIGHT = 7, OWN = 8;

const AWAY = new Vector3(...AIM).sub(new Vector3(...EYE)).normalize();
const RIGHT = new Vector3().crossVectors(AWAY, new Vector3(0, 1, 0)).normalize();
const UP = new Vector3().crossVectors(RIGHT, AWAY);
/** The point seen at (x, y) on the signed screen, `d` metres down the view. */
const seenAt = (x: number, y: number, d: number) =>
  new Vector3(...EYE).addScaledVector(AWAY, d).addScaledVector(RIGHT, ((x - PLATE.width / 2) / FOCAL) * d).addScaledVector(UP, ((PLATE.height / 2 - y) / FOCAL) * d);
const depthOf = (v: Vector3) => v.clone().sub(new Vector3(...EYE)).dot(AWAY);
const onScreen = (v: Vector3) => {
  const o = v.clone().sub(new Vector3(...EYE));
  const d = o.dot(AWAY);
  return { x: PLATE.width / 2 + (o.dot(RIGHT) * FOCAL) / d, y: PLATE.height / 2 - (o.dot(UP) * FOCAL) / d, d };
};
/** So many signed px across and down, at a depth. */
const shifted = (x: number, y: number, d: number) => new Vector3().addScaledVector(RIGHT, (x * d) / FOCAL).addScaledVector(UP, (-y * d) / FOCAL);

/** A point of the target's face: across, up it, and out of it towards the archer (metres), with the stand `far` down the lane. */
const faceAt = (far: number, x: number, v: number, n = 0) => b(x, far - n * Math.cos(LEAN) - v * Math.sin(LEAN), MID + v * Math.cos(LEAN) - n * Math.sin(LEAN));
const FACING = faceAt(0, 0, 0, 1).sub(faceAt(0, 0, 0)).normalize();
/** How the five arrows of a set stand in the straw. */
const STANCE = [[0.1, -0.07], [-0.06, -0.1], [0.04, -0.05], [0.02, -0.12], [-0.09, -0.03]] as const;

const BOW = { at: b(0.344, -1.42, 1.6), size: 0.51 };
const NOCK = (k: number) => b(0.332 + 0.008 * k, -1.72 - 0.2 * k, 1.548);
const POINT = (k: number) => b(0.318 + 0.004 * k, -1.4, 1.622);
const LIMB_TIP = 0.835;
/** How far a limb's end stands forward when the bow is not drawn (its own units), up from the riser's end. */
const LIMB = { from: 0.334, over: 0.261, by: 0.0447, power: 1.7 };
const limbAt = (u: number, rest: number) => rest * LIMB.by * Math.pow(Math.max(0, (u - LIMB.from) / LIMB.over), LIMB.power);
/** The riser's belly, up from the grip (two bends), where the lit strips lie. */
const RISER: [number, number][] = [[[0, 0], [0.055, 0.05], [0.075, 0.13], [0.045, 0.2]], [[0.045, 0.2], [0.02, 0.25], [0.01, 0.28], [0.03, 0.335]]].flatMap((p, k) =>
  Array.from({ length: k ? 24 : 25 }, (_, i) => {
    const t = (i + k) / 24;
    const u = 1 - t;
    return [0, 1].map((j) => p[0]![j]! * u ** 3 + 3 * p[1]![j]! * t * u * u + 3 * p[2]![j]! * t * t * u + p[3]![j]! * t ** 3) as [number, number];
  }),
);
const STRIP_CUTS = 128;
const QUIVER = { at: b(-0.155, 1.3, 0), size: 0.95 };

type Uniforms = Readonly<Record<string, IUniform<number>>>;
/** A line added where a shape's points are placed (and its normals, before that). */
function bend(m: Material, uniforms: Uniforms, key: string, place: string, normal = ""): Material {
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = `uniform float ${Object.keys(uniforms).join(",")};\n${sh.vertexShader.replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${normal}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${place}`)}`;
  };
  m.customProgramCacheKey = () => key;
  return m;
}

interface Arrow {
  o: Group;
  mats: MeshPhysicalMaterial[];
  flex: IUniform<number>;
}
interface Flag {
  at: Group;
  stiff: Mesh;
  slack: Mesh;
  u: { fPhase: IUniform<number>; fAmp: IUniform<number>; fSq: IUniform<number>; fHang: IUniform<number> };
}

export class ArcheryField implements ThreeView<BullseyeState> {
  private readonly kit: LookKit;
  private readonly field: ScreenCard;
  private readonly under: PaintLayer;
  private readonly shades: PaintLayer;
  private readonly air: PaintLayer;
  private readonly glow: PaintLayer;
  private readonly stand = new Group();
  private readonly frame: Mesh;
  private readonly butt: Mesh;
  private readonly flags: Flag[];
  private readonly solid: Arrow[] = [];
  private readonly faint: Arrow[] = [];
  private used = { solid: 0, faint: 0 };
  /** The bow, the quiver and what is in them: seen in the archer's own frame however close the target is looked at (bullRev 12). */
  private readonly own = new Group();
  private readonly quiver = new Group();
  private readonly seats: Arrow[] = [];
  private readonly stringTip = new Vector3();
  private readonly stringDirection = new Vector3();
  private readonly stringUp = new Vector3(0, 1, 0);
  private readonly bow = new Group();
  private readonly limbs: IUniform<number> = { value: 0 };
  private readonly strips: { breath: Mesh; pull: Mesh };
  private readonly strings: Mesh[];
  private readonly sight: ScreenCard;
  private sightDrawn = 0;
  private now: FpNow | null = null;

  constructor(
    private readonly host: ThreeHost,
    parts: LookParts,
  ) {
    const kit = (this.kit = new LookKit(host, parts));
    const { scene } = host;
    kit.panorama(parts.pictures["env"], ENV_SCALE, 0.5);
    // past the picture's foot, on a canvas taller than it
    scene.background = new Color("#4b7d12");
    scene.fog = new Fog("#e6e2cc", 12, 74);
    const sun = new DirectionalLight("#ffdda9", 3.96);
    sun.position.copy(b(-5.5, -1.5, 8.5));
    sun.target.position.copy(b(0, 6, 0.6));
    scene.add(sun, sun.target, new HemisphereLight("#c9e2ff", "#887044", 0.64));

    this.field = new ScreenCard(kit, "lay", FIELD, false);
    const picture = kit.map(parts.pictures["field"]);
    if (picture) picture.colorSpace = "";
    this.field.map.value = picture;
    this.under = new PaintLayer(kit, "lay", UNDER);
    this.shades = new PaintLayer(kit, "lay", SHADES);
    this.air = new PaintLayer(kit, "lay", AIR);
    this.glow = new PaintLayer(kit, "add", 60);

    // the timber stands; the straw butt with its face slides and bobs on it
    const part = (timber: boolean) => kit.prop("target", (m, name) => void (m.visible = (name === "wood") === timber));
    this.frame = part(true);
    this.butt = part(false);
    this.stand.add(this.frame, this.butt);
    scene.add(this.order(this.stand, STAND));
    this.flags = [-1.12, 1.24].map((x) => this.makeFlag(x));

    this.quiver.add(kit.prop("quiver"), kit.prop("quiverpics"));
    for (let i = 0; i < FP_PER_END; i++) {
      const a = this.makeArrow(false);
      a.o.scale.set(1.15, 1.15, 0.8);
      a.o.rotation.x = -Math.PI / 2;
      a.o.position.set((i - 1) * 0.072, 0.19, 0.099);
      this.quiver.add(a.o);
      this.seats.push(a);
    }
    this.own.matrixAutoUpdate = false;
    scene.add(this.own);
    this.own.add(this.order(this.quiver, OWN));

    const bow = kit.prop("bowplay", (m) => bend(m, { uRest: this.limbs }, "fp-limb", `transformed.z-=uRest*${LIMB.by}*pow(max(0.,(abs(position.y)-${LIMB.from})/${LIMB.over}),${LIMB.power});`));
    this.strips = { breath: this.strip(1, 0.28, 0.92, 0.022, 0.0026, "#5ff1ff", 1.1), pull: this.strip(-1, 0.28, 0.92, 0.022, 0.0026, "#ff8a14", 1) };
    const dark = kit.std("#0b1020", 0.25, 0, { clearcoat: 1, side: DoubleSide });
    this.bow.add(bow, this.strip(1, 0.27, 0.93, 0.03, 0.0012, dark), this.strip(-1, 0.27, 0.93, 0.03, 0.0012, dark), this.strips.breath, this.strips.pull);
    this.bow.rotation.set(0, 0.42, 0.05, "YXZ");
    this.bow.scale.setScalar(BOW.size);
    const gut = kit.std("#fff3d4", 0.5);
    const line = kit.own(new CylinderGeometry(0.0011, 0.0011, 1, 8));
    this.strings = [1, -1].map(() => new Mesh(line, gut));
    this.own.add(this.order(this.bow, OWN), ...this.strings.map((m) => this.order(m, OWN)));
    this.sight = new ScreenCard(kit, "lay", SIGHT, false);
  }

  /** (Not set on a group: that would put all of it before or after the rest.) */
  private order<T extends Group | Mesh>(o: T, at: number): T {
    o.traverse((m) => {
      if (m instanceof Mesh) m.renderOrder = at;
    });
    return o;
  }

  /* ---------------------------------------------------------------- made once */

  private makeFlag(x: number): Flag {
    const { kit } = this;
    const u = { fPhase: { value: 0 }, fAmp: { value: 0 }, fSq: { value: 1 }, fHang: { value: 0 } };
    // the mock-up's own ripple: it runs down the cloth, more the further from the pole
    const wave = "float fu=clamp(position.x/.7,0.,1.),fw=sin(fu*7.-fPhase),fv=sin(fu*5.-fPhase+1.1);";
    const cloth = bend(
      kit.std("#ff6416", 0.62, 0, { side: DoubleSide }), u, "fp-flag",
      `${wave}transformed.x=position.x*fSq+.02*fHang*fu*fv;transformed.y+=fHang*(-.62*fu-.1*fu*fu)+fAmp*.55*fu*fv;transformed.z+=fAmp*1.5*fu*fw;`,
      "{float nu=clamp(position.x/.7,0.,1.);objectNormal.x-=objectNormal.z*fAmp*1.5*(sin(nu*7.-fPhase)+nu*7.*cos(nu*7.-fPhase))/.7;objectNormal=normalize(objectNormal);}",
    );
    const [stiff, slack] = [kit.prop("flaghi", () => cloth), kit.prop("flaglo", () => cloth)];
    const at = new Group();
    at.add(stiff, slack);
    at.position.copy(b(x, 11.2, 3.42 - 0.99));
    this.host.scene.add(this.order(at, STAND));
    return { at, stiff, slack, u };
  }

  private makeArrow(faint: boolean): Arrow {
    const mats: MeshPhysicalMaterial[] = [];
    const flex = { value: 0 };
    const m = this.kit.prop("arrow", (q) => {
      if (faint) q.transparent = true;
      mats.push(q);
      return bend(q, { aFlex: flex }, "fp-arrow", "transformed.x+=aFlex*4.*position.z*(1.-position.z);");
    });
    m.frustumCulled = false;
    const o = new Group();
    o.add(m);
    return { o, mats, flex };
  }

  /** A flat light let into the belly, from `s0` to `s1` of one half of the riser. */
  private strip(half: 1 | -1, s0: number, s1: number, w: number, up: number, colour: string | Material, k = 1): Mesh {
    const n = RISER.length - 1;
    const pos: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= STRIP_CUTS; i++) {
      const q = s0 + ((s1 - s0) * i) / STRIP_CUTS;
      const j = Math.min(n - 1, Math.floor(q * n));
      const h = q * n - j;
      const [a, c] = [RISER[j]!, RISER[j + 1]!];
      const [df, du] = [c[0] - a[0], c[1] - a[1]];
      const off = (0.025 - 0.009 * Math.sin(Math.PI * q) + 0.003 * q + up) / Math.hypot(df, du);
      for (const e of [-1, 1]) pos.push((e * w) / 2, (a[1] + du * h + df * off) * half, -(a[0] + df * h - du * off));
      if (i < STRIP_CUTS) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    let m = colour;
    if (typeof m === "string") {
      const l: MeshBasicMaterial = this.kit.lit(m, k);
      l.side = DoubleSide;
      l.fog = false;
      m = l;
    }
    return this.kit.mesh(g, m);
  }

  /* ---------------------------------------------------------------- placed each frame */

  /** Its point at `pt`, flying along `dir`, `len` long and `wide` as thick as it was made. */
  private aim(o: Group, pt: Vector3, dir: Vector3, len: number, roll: number, wide = len * 1.25): void {
    const y = dir.clone().normalize();
    const x = new Vector3().crossVectors(y, new Vector3(0, 1, 0)).normalize();
    const m = new Matrix4().makeBasis(x, new Vector3().crossVectors(x, y), y.negate()).multiply(new Matrix4().makeRotationZ(roll));
    o.quaternion.setFromRotationMatrix(m);
    o.scale.set(wide, wide, len);
    o.position.copy(pt);
  }
  /** The next free arrow, solid or (as it comes or goes) faint. */
  private take(alpha: number, order: number): Arrow {
    const faint = alpha < 1;
    const [pool, key] = faint ? ([this.faint, "faint"] as const) : ([this.solid, "solid"] as const);
    let a = pool[this.used[key]];
    if (!a) {
      a = this.makeArrow(faint);
      pool.push(a);
    }
    const home = order === OWN ? this.own : this.host.scene;
    if (a.o.parent !== home) home.add(a.o);
    this.used[key]++;
    a.o.visible = true;
    a.flex.value = 0;
    if (faint) for (const m of a.mats) m.opacity = alpha;
    this.order(a.o, order);
    return a;
  }

  private placeStand({ pct, shift, jolt }: FpNow): number {
    const far = -EYE[2] + (FULL * 82) / pct;
    this.stand.position.set(shift.x * CM, 0, -(far - HOME));
    this.butt.position.copy(faceAt(0, 0, shift.y * CM).sub(faceAt(0, 0, 0))).addScaledVector(FACING, -0.06 * jolt);
    return far;
  }

  private placeLanded({ landed, pct, shift, fin, jolt }: FpNow, far: number): void {
    for (const l of landed) {
      const a = this.take(l.alpha, STUCK);
      const shake = fpStuckShake(l.since);
      if (l.stuck) {
        const [x, z] = STANCE[l.i % 5]!;
        const pt = faceAt(far, (shift.x + l.a.lx / P) * CM, (shift.y + l.a.ly / P) * CM, 0.115).addScaledVector(FACING, -0.06 * jolt);
        // The tip stays embedded while the shaft flexes between its ends.
        a.flex.value = shake * 0.14;
        // Fan the shafts out from their real strikes as the winning light rises.
        const open = fin?.win ? smooth(fin.t / 420) : 0;
        const side = l.i % FP_PER_END - 1;
        const dir = b(x, 1, z).applyAxisAngle(AWAY, shake);
        if (open) dir.lerp(b(-(side || 0.7) * 0.6, 1, side ? -0.39 : 0.51), open);
        const length = 0.8 * fpStuckBig(pct);
        this.aim(a.o, pt, dir, length, l.i * 0.7, length * (1.25 + open));
        continue;
      }
      // past the butt: on the stand's leg, or in the turf behind it
      const at = fpMissedAt(pct, shift, l.a);
      const d = (FULL * 82) / pct / (at.leg ? 1 : 0.86);
      const side = Math.sign(l.a.lx) || 1;
      const turn = shake * 1.5 + side * (at.leg ? 0.95 : 0.3);
      const seen = ((at.leg ? 58 : 34) * pct) / FP_NEAR;
      const tail = shifted(Math.sin(turn) * seen, -Math.cos(turn) * seen, d);
      tail.addScaledVector(AWAY, -Math.sqrt(Math.max(0.04, 0.64 - tail.lengthSq())));
      this.aim(a.o, seenAt(at.x, at.y, d), tail.clone().negate(), tail.length(), 0.4);
    }
  }

  private placeFlight({ flying }: FpNow): void {
    if (!flying) return;
    const a = this.take(1, FLIGHT);
    const [tip, tail] = [flying.tip, flying.tail].map(({ p, m }) => seenAt(p.x, p.y, FOCAL / m)) as [Vector3, Vector3];
    const way = tip.clone().sub(tail);
    // no thinner on the screen than two px and a third, however far
    const wide = 1.075 * Math.max(1, 2.3 / (0.0125 * flying.tip.m));
    this.aim(a.o, tip, way, way.length(), 0.4, wide);
    a.flex.value = (flying.flex * way.length()) / wide;
  }

  private placeFlags({ flag, s }: FpNow): void {
    this.flags.forEach(({ at, stiff, slack, u }, i) => {
      at.scale.set(0.95 * flag.side, 0.95, 0.95 * flag.side);
      stiff.visible = flag.kind === "hi";
      slack.visible = !stiff.visible;
      const none = flag.kind === "no";
      u.fPhase.value = ((s.tick / flag.pace + i * 3) * Math.PI) / 4;
      u.fAmp.value = flag.kind === "lo" ? 0.06 : 0.05;
      u.fSq.value = none ? 0.42 : 1;
      u.fHang.value = none ? 1 : 0;
    });
  }

  private placeQuiver({ own: f, left, lift, fin }: FpNow): void {
    this.quiver.visible = !fin || fin.t < 420;
    if (!this.quiver.visible) return;
    const q = fpQuiverAt(f, fin);
    const home = onScreen(QUIVER.at);
    // it keeps to the canvas's own corner: moved from the signed place by as much as the 2D look moves it
    this.quiver.position.copy(QUIVER.at).add(shifted((q.x - f.ox) / f.s - 65, (q.y - f.oy) / f.s - 895, home.d));
    const k = q.k / f.s;
    this.quiver.scale.setScalar(QUIVER.size * k);
    this.seats.forEach((a, i) => (a.o.visible = i < left));
    if (lift <= 0 || lift >= 1) return;
    this.quiver.updateMatrixWorld(true);
    const from = this.seats[left % FP_PER_END]!.o;
    const a = this.take(1 - lift, OWN);
    from.matrixWorld.decompose(a.o.position, a.o.quaternion, a.o.scale);
    a.o.position.add(shifted(30 * lift * k, -90 * lift * lift * k, depthOf(a.o.position)));
  }

  private placeBow({ own: f, bow }: FpNow): void {
    const d = depthOf(BOW.at);
    const move = shifted(f.edge + bow.dx, bow.dy, d);
    this.bow.position.copy(BOW.at).add(move);
    const rest = 1 - bow.draw;
    this.limbs.value = rest;
    const nock = NOCK(bow.draw).add(move);
    this.bow.updateMatrixWorld(true);
    this.strings.forEach((m, i) => {
      const tip = this.stringTip.set(0, i ? -LIMB_TIP : LIMB_TIP, 0.105 - limbAt(LIMB_TIP, rest)).applyMatrix4(this.bow.matrixWorld);
      const way = this.stringDirection.subVectors(nock, tip);
      m.position.copy(tip).addScaledVector(way, 0.5);
      m.scale.set(1, way.length(), 1);
      m.quaternion.setFromUnitVectors(this.stringUp, way.normalize());
    });
    for (const [m, k] of [[this.strips.breath, bow.breath], [this.strips.pull, bow.pull]] as const) {
      const n = Math.round(clamp01(k) * STRIP_CUTS);
      m.visible = n > 0 && k > 0.01;
      m.geometry.setDrawRange(0, n * 6);
    }
    if (bow.arrow <= 0) return;
    const slide = (1 - smooth(bow.arrow)) * 34;
    const come = shifted(slide, slide * 1.25, d).add(move);
    const [tip, tail] = [POINT(bow.draw).add(come), NOCK(bow.draw).add(come)];
    const way = tip.clone().sub(tail);
    this.aim(this.take(Math.min(1, bow.arrow * 1.6), OWN).o, tip, way, way.length(), 0.5);
  }

  /** Moves the archer's own things so that the closer look at the target leaves them where they were on the screen. */
  private holdOwn({ f, own }: FpNow): void {
    if (f === own) return;
    const k = own.s / f.s;
    const x = ((PLATE.width / 2) * (k - 1) + (own.ox - f.ox) / f.s) / FOCAL;
    const y = ((PLATE.height / 2) * (1 - k) - (own.oy - f.oy) / f.s) / FOCAL;
    // Across and up are scaled about the eye's line and slid by the depth, in the eye's own axes.
    const eye = new Matrix4().makeBasis(RIGHT, UP, AWAY).setPosition(...EYE);
    const slide = new Matrix4().set(k, 0, x, 0, 0, k, y, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    this.own.matrix.copy(eye).multiply(slide).multiply(eye.clone().invert());
    this.own.matrixWorldNeedsUpdate = true;
  }

  private placeSight(now: FpNow, size: CanvasSize): void {
    this.sight.mesh.visible = false;
    // bullRev 12's sight is drawn over the picture (drawTrueSight), at the screen's own sharpness.
    if (!now.sight || now.s.rev >= BULLSEYE_REV_TRUE || typeof document === "undefined") return;
    const { f, pct, s } = now;
    const r = fpFaceAt(pct).r * 0.325 * f.s;
    const wide = r + 4 * Math.max(1, f.s);
    if (Math.abs(this.sightDrawn - r) > 0.02) {
      this.sightDrawn = r;
      const have = this.sight.map.value as CanvasTexture | null;
      const c = (have?.image as HTMLCanvasElement | undefined) ?? document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d");
      if (!g) return;
      g.setTransform(128 / wide, 0, 0, 128 / wide, 128, 128);
      fpSightArcs(g, 0, 0, r, f.s);
      const t = have ?? this.kit.own(new CanvasTexture(c));
      t.premultiplyAlpha = true;
      t.needsUpdate = true;
      this.sight.map.value = t;
    }
    const at = fpSight(s);
    const q = fpFacePoint(pct, at.x / P, at.y / P);
    this.sight.place(size, { x: f.ox + q.x * f.s, y: f.oy + q.y * f.s }, { x: wide, y: 0 }, { x: 0, y: -wide });
  }

  /** Every piece where this state has it. */
  place(now: FpNow): void {
    this.used = { solid: 0, faint: 0 };
    this.own.matrix.identity();
    this.own.updateMatrixWorld(true);
    const far = this.placeStand(now);
    this.placeFlags(now);
    this.placeLanded(now, far);
    this.placeFlight(now);
    this.placeQuiver(now);
    this.placeBow(now);
    this.holdOwn(now);
    for (const [pool, n] of [[this.solid, this.used.solid], [this.faint, this.used.faint]] as const) for (let i = n; i < pool.length; i++) pool[i]!.o.visible = false;
  }

  private facts(state: Readonly<BullseyeState>, size: CanvasSize): FpNow {
    const view = (fpLive.view ??= fpNewView());
    // the finger reads both (bullseye.tsx), whichever view drew them
    view.last = state as unknown as FpState;
    view.size = { width: size.width, height: size.height };
    return (this.now = fpLookNow(view.last, size, view));
  }

  draw(state: Readonly<BullseyeState>, size: CanvasSize, ratio: number): void {
    const now = this.facts(state, size);
    const { f } = now;
    this.place(now);
    this.kit.look(framed(CAM, { x: f.ox, y: f.oy, k: f.s }, size), [...EYE]);
    const at = fpFieldAt(f);
    this.field.place(size, { x: at.x + at.w / 2, y: at.y + at.h / 2 }, { x: at.w / 2, y: 0 }, { x: 0, y: -at.h / 2 });
    this.under.lay(size, (g) => drawFlightLookUnder(g, now));
    this.shades.lay(size, (g) => drawFlightLookShades(g, now));
    this.air.lay(size, (g) => drawFlightLookAir(g, now));
    this.glow.lay(size, (g) => drawFlightLookGlow(g, now));
    this.placeSight(now, size);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<BullseyeState>, size: CanvasSize): void {
    const last = this.now;
    const now = last && last.s === (state as unknown) ? last : this.facts(state, size);
    drawFlightLookOver(ctx, now, size);
  }

  dispose(): void {
    this.kit.dispose();
    this.host.dispose();
  }
}

export const archeryFieldOn = (host: ThreeHost, parts: LookParts) => new ArcheryField(host, parts);
