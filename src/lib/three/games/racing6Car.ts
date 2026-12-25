/**
 * Apex's signed car (racingRev 6; display only): the mockup's own model (scripts/three-art/racing.py) in red, navy and
 * gold for the player and blue for everyone else, or in the player's Racing Stripes (the same car, repainted), with its wheels, lamp, contact shadow and the air off its wing tips.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, type Material, type Sprite, type SpriteMaterial } from "three";
import type { PropSet } from "../loader";
import type { V3 } from "./athleteRig";
import { contact, glow, paint, smooth, Wake } from "./nightKit";
import { CAR6_SCALE, frontHub6, WHEEL6 } from "./racing6Layout";
import { RACING_CAR_KIT } from "./racingCar3d.data";
import { carGlow, paintStudio } from "./skins3d";
import type { Owned } from "./sportsLiveKit";

export type Livery = "red" | "blue" | "stripes";
type RGB = [number, number, number];
const PAINT: Record<Livery, { body: RGB; trim: RGB; under: RGB }> = {
  red: { body: [168, 6, 26], trim: [226, 164, 58], under: [16, 32, 88] },
  blue: { body: [14, 104, 190], trim: [126, 214, 240], under: [8, 26, 62] },
  stripes: { body: [0, 40, 235], trim: [70, 214, 255], under: [2, 12, 74] },
};
/** The mockup's livery: u runs tail to nose, v round the body from the top. */
function livery(c: Livery, pod: boolean) {
  const { body: r, trim: g, under: n } = PAINT[c];
  // Racing Stripes: deep blue with a pair of white bands down its back, each edged by a line of cyan, over a dark floor.
  if (c === "stripes")
    return paint(512, 256, (x, y) => {
      const u = x / 512, v = y / 256, a = Math.abs(((v + 0.5) % 1) - 0.5) * 2, white: RGB = [244, 249, 255];
      const [lo, hi] = pod ? [0.13, 0.24] : [0.045, 0.2];
      if (a > lo && a < hi) return white;
      if (a > hi + 0.03 && a < hi + 0.055) return g;
      const e = pod ? 0.5 + 0.12 * smooth(0.2, 0.6, u) : 0.66 - 0.22 * smooth(0.55, 0.05, u);
      return a > e + 0.03 ? n : a > e ? g : r;
    });
  return paint(512, 256, (x, y) => {
    const u = x / 512, v = y / 256, a = Math.abs(((v + 0.5) % 1) - 0.5) * 2;
    if (pod) {
      const e = 0.34 + 0.2 * smooth(0.2, 0.6, u);
      if (a > e + 0.03) return n;
      if (a > e) return g;
      const q = u + a * 0.22;
      return q < 0.33 ? n : q < 0.352 ? g : q < 0.362 ? r : q < 0.37 ? g : r;
    }
    if (u > 0.6 && (a < 0.035 || (a > 0.055 && a < 0.075))) return g;
    const q = u + a * 0.2;
    if (q < 0.25) return n;
    if (q < 0.268) return g;
    const e = 0.62 - 0.32 * smooth(0.55, 0.05, u);
    if (a > e + 0.035) return n;
    if (a > e) return g;
    return u > 0.955 ? n : r;
  });
}
/** Each kit part's colour, and whether it shines. */
const PART: Record<(typeof RACING_CAR_KIT)[number], readonly [string, string, boolean]> = {
  carbon: ["#0b0d13", "#0b0d13", false], hole: ["#030304", "#030304", false], rubber: ["#15161a", "#15161a", false], disc: ["#383538", "#383538", false], band: ["#e2b04a", "#9fe3f5", false], // design-lint-ignore: 3D game art (car)
  wing: ["#14265e", "#0b2f66", true], paintw: ["#c8102e", "#1487d6", true], halo: ["#1a2036", "#1a2036", true], jz_shell: ["#0f2350", "#e8eef8", true], jz_visor: ["#12b4e6", "#20242e", true], // design-lint-ignore: 3D game art (car)
  jz_gold: ["#dfa43a", "#4aa8e0", true], glass: ["#c7d6e6", "#c7d6e6", true], metal: ["#4a3b33", "#4a3b33", false], rim: ["#3a3d48", "#3a3d48", true], nut: ["#dfa43a", "#9fe3f5", true], // design-lint-ignore: 3D game art (car)
};

/** What Racing Stripes repaints of them. */
const STRIPES: Partial<Record<(typeof RACING_CAR_KIT)[number], string>> = {
  carbon: "#0a0f1c", band: "#37d2ff", wing: "#0a3cf0", paintw: "#f2f7ff", halo: "#0b1a4c", jz_visor: "#28d4ff", jz_gold: "#dfe9ff", metal: "#7c8cb0", rim: "#dbe6ff", nut: "#37d2ff", // design-lint-ignore: 3D game art (car)
};

/** A kit split into what shines and what doesn't, its parts coloured and its occlusion multiplied in. */
function split(g: BufferGeometry, c: Livery): { matte: BufferGeometry; gloss: BufferGeometry } {
  const src = g.getAttribute("color"), n = src.count, C = new Float32Array(n * 3), part = new Uint8Array(n), k = new Color();
  for (let i = 0; i < n; i++) {
    const p = Math.round(src.getY(i) * 255), shiny = PART[RACING_CAR_KIT[p]!]![2], ao = shiny ? 0.82 + 0.18 * src.getX(i) : 0.35 + 0.65 * src.getX(i);
    part[i] = p;
    const name = RACING_CAR_KIT[p]!;
    k.set((c === "stripes" && STRIPES[name]) || PART[name]![c === "blue" ? 1 : 0]);
    C.set([k.r * ao, k.g * ao, k.b * ao], i * 3);
  }
  const I = g.index!, A: number[] = [], B: number[] = [];
  for (let i = 0; i < I.count; i += 3) (PART[RACING_CAR_KIT[part[I.getX(i)]!]!]![2] ? B : A).push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
  const make = (ix: number[]) => {
    const q = new BufferGeometry();
    q.setAttribute("position", g.getAttribute("position"));
    q.setAttribute("normal", g.getAttribute("normal"));
    q.setAttribute("color", new BufferAttribute(C, 3));
    q.setIndex(ix);
    return q;
  };
  return { matte: make(A), gloss: make(B) };
}
/** The painted shell's own geometry with its occlusion as a plain grey. */
function shell(g: BufferGeometry): BufferGeometry {
  const src = g.getAttribute("color"), C = new Float32Array(src.count * 3);
  for (let i = 0; i < src.count; i++) C.fill(0.45 + 0.55 * src.getX(i), i * 3, i * 3 + 3);
  const q = new BufferGeometry();
  q.setAttribute("position", g.getAttribute("position"));
  q.setAttribute("normal", g.getAttribute("normal"));
  q.setAttribute("uv", g.getAttribute("uv"));
  q.setAttribute("color", new BufferAttribute(C, 3));
  q.setIndex(g.index);
  return q;
}

export class Car6 {
  readonly root = new Group();
  readonly body = new Group();
  private readonly fronts: Group[] = [];
  private readonly spins: Group[] = [];
  private readonly lamp = new MeshBasicMaterial({ color: "#ff2a1e", fog: false }); // design-lint-ignore: 3D game art (tail lamp)
  private readonly bloom: Sprite;
  private readonly mats: Material[] = [];
  private readonly owned: Owned = [];
  readonly wakes = [new Wake(10, 0.02, 0.4), new Wake(10, 0.02, 0.4)] as const;
  private spin = 0;

  /** `props` is the .glb's parts; without them (a check with no loader) the car is an empty group in its place. */
  constructor(props: PropSet | null, private readonly colour: Livery, lite: boolean) {
    const put = (to: Group, g: BufferGeometry, m: Material) => {
      const x = new Mesh(g, m);
      x.castShadow = true;
      x.receiveShadow = true;
      to.add(x);
    };
    // The model's thin shells (tyres, wing plates) are seen from both sides, as the mockup drew them.
    // Racing Stripes is metallic paint under glass in its own blue studio; its light spills on the road beneath.
    const studio = colour === "stripes" && !lite ? paintStudio(this.owned) : null;
    const gloss = (o: { map?: ReturnType<typeof livery> }) => lite ? new MeshLambertMaterial({ vertexColors: true, map: o.map ?? null, side: DoubleSide }) : new MeshPhysicalMaterial({ vertexColors: true, map: o.map ?? null, side: DoubleSide, clearcoat: 1, clearcoatRoughness: 0.04, roughness: 0.32, metalness: 0.15, envMapIntensity: 1.15, ...(studio ? { envMap: studio, metalness: 0.7, roughness: 0.26, clearcoatRoughness: 0.02, envMapIntensity: 1.6 } : {}) });
    const matte = lite ? new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }) : new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.6, envMapIntensity: 0.4, ...(studio ? { envMap: studio } : {}) });
    const shine = gloss({});
    this.mats.push(matte, shine, this.lamp);
    this.bloom = glow("#ff3a2a", 0.7, 0.75, [0, 0.385, -2.52]); // design-lint-ignore: 3D game art (tail lamp)
    this.root.add(this.body);
    this.body.add(this.bloom);
    const P = (n: string) => props?.get(n)?.geometry;
    for (const [n, pod] of [["body_paint", false], ["body_pod", true]] as const) {
      const g = P(n);
      if (!g) continue;
      const m = gloss({ map: livery(colour, pod) });
      this.mats.push(m);
      put(this.body, shell(g), m);
    }
    const kit = P("body_kit");
    if (kit) {
      const s = split(kit, colour);
      put(this.body, s.matte, matte);
      put(this.body, s.gloss, shine);
    }
    const lamp = P("body_lamp");
    if (lamp) this.body.add(new Mesh(lamp, this.lamp));
    const wheel = P("wheel_kit"), w = wheel ? split(wheel, colour) : null;
    for (const s of [1, -1]) for (const z of [WHEEL6.front, WHEEL6.rear]) {
      const hub = new Group(), turn = new Group();
      hub.position.set(s * WHEEL6.x, WHEEL6.r, z);
      turn.rotation.y = s < 0 ? Math.PI : 0;
      hub.add(turn);
      const roll = new Group();
      roll.userData["side"] = s;
      turn.add(roll);
      if (w) {
        put(roll, w.matte, matte);
        put(roll, w.gloss, shine);
      }
      if (z > 0) this.fronts.push(hub);
      this.spins.push(roll);
      this.root.add(hub);
    }
    const shade = contact(0.72);
    shade.position.y = 0.045;
    shade.scale.set(3.2 / 1.35, 7.2 / 1.35, 1);
    shade.renderOrder = 4;
    this.root.add(shade);
    if (colour === "stripes") carGlow(this.root, 0x109cff, 1, this.owned, 3.7, 7.4, 0.06);
  }

  /** Frees what this car alone made (a repaint builds another); the model's own geometry stays with its loader. */
  dispose(): void {
    this.root.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) for (const x of [m.material].flat()) x.dispose();
    });
    for (const w of this.wakes) w.mesh.geometry.dispose();
    for (const x of this.owned.splice(0)) x.dispose();
  }

  /** Stands the car at a point of the road: nose `heading`, width `k` (the fit), wheels, lean and dive in radians. */
  place(at: V3, heading: number, k: number, o: { steer: number; roll?: number; pitch?: number; dist: number; brake: number }): void {
    this.root.position.set(...at);
    this.root.rotation.y = Math.PI - heading;
    this.root.scale.set(k, CAR6_SCALE, CAR6_SCALE);
    this.body.rotation.z = -(o.roll ?? 0);
    this.body.rotation.x = o.pitch ?? 0;
    for (const f of this.fronts) {
      f.rotation.y = -o.steer;
      f.position.x = Math.sign(f.position.x) * frontHub6(o.steer);
    }
    this.spin = o.dist / (WHEEL6.r * CAR6_SCALE);
    for (const r of this.spins) r.rotation.x = (r.userData["side"] as number) * (this.spin % (2 * Math.PI));
    this.lamp.color.set("#ff2a1e").multiplyScalar(1.3 + o.brake * 1.2); // design-lint-ignore: 3D game art (tail lamp)
    const b = 0.7 + o.brake * 1.7;
    this.bloom.scale.set(b, b, 1);
    const lit = this.bloom.material as SpriteMaterial;
    lit.opacity = 0.6 + 0.35 * o.brake;
    // The big brake glow reaches below the road: tested against it, the road would cut it in a hard line.
    lit.depthTest = o.brake === 0;
  }
  /** A rival with no contact fades while the two cars share the same road. */
  fade(op: number): void {
    for (const m of this.mats) {
      const t = op < 0.99;
      if (m.transparent !== t) {
        m.transparent = t;
        m.needsUpdate = true;
      }
      m.opacity = op;
      m.depthWrite = true;
    }
  }
  /** The wing tips in the scene (the rear wing's two ends). */
  tips(): [V3, V3] {
    this.root.updateMatrixWorld();
    return [1, -1].map((s) => {
      const v = new Vector3(s * 0.49, 0.95, -2.35).applyMatrix4(this.body.matrixWorld);
      return [v.x, v.y, v.z] as V3;
    }) as [V3, V3];
  }
  get livery(): Livery {
    return this.colour;
  }
}
