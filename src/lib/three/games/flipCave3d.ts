/**
 * Roofbound's signed look in 3D (flipRev 16; the December 2026 looks build; display only, never read by the sim). The
 * mockup's own cave, taken apart by scripts/three-art/cave_models.py so that any dealt course can be built of it: basalt
 * over cooled lava, rows of red-edged obsidian, each surface in its rim, crystals in the corners of the roof. The one
 * Captain (captain3d.ts) runs it.
 *
 * What stands where, and the camera, come from today's painter itself (flipCave.renderer.ts castCave): it draws the frame's
 * embers, sparks and light trail, and this canvas under it shows the cave from the same eye, each stretch from its first
 * tick to its last at the depth he meets it. So what is drawn is what he touches.
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight, DodecahedronGeometry, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, type Material,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, NormalBlending, Plane, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, RepeatWrapping, Sprite, SpriteMaterial, SRGBColorSpace, Texture, Vector2, Vector3,
  Path,
  Shape,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CanvasSize } from "@/lib/arcade/engine";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { CAVE_CRUMBLE, CAVE_CRYSTAL, type CaveSpan, type CaveState } from "@/lib/arcade/flipCave";
import { castCave, type CaveCast, type CaveEye, type Course, drawCave, FAR, HALF, sunk, UNIT } from "@/lib/arcade/flipCave.renderer";
import { cvImage, flipCaveArtReady, type CvPose } from "@/lib/arcade/flipCaveArt.renderer";
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import { type Captain3D, loadCaptain } from "../captain3d";
import { CAPTAIN_POSES } from "../captain3d.data";
import { type CaptainPose, mixPose } from "../captainPose";
import { createHost, type ThreeHost } from "../host";
import { loadProps, type PropSet } from "../loader";
import { cameraMatrices } from "../projection";
import { foot3d } from "./actionFoot3d";
import type { ThreeView, ThreeViewModule } from "../view";
import { FLIPCAVE_3D_BOUNDS, FLIPCAVE_3D_URL } from "./flipCave3d.data";

const LEN = 11;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hash = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);
const turn = (w: number) => new Matrix4().makeRotationZ((w * Math.PI) / 2);
/** Standing on face `w`, `z` along the way (0 is where he runs, away from us is less). */
const onFace = (w: number, z: number, x = 0, up = 0) => turn(w).multiply(move(x, -HALF + up, z));
const grown = (m: Matrix4, x: number, y: number, z: number) => m.scale(new Vector3(x, y, z));

/** How high he stands: 1 is his middle, over his boots (flipCave.renderer.ts HIM). */
const HIM = 0.92;
const AIR = "#38202E"; // design-lint-ignore: 3D game art
const P = CAPTAIN_POSES;
const RUN: readonly CaptainPose[] = [P.roof0, P.roof1, P.roof2, P.roof3, P.roof4, P.roof5, P.roof6, P.roof7];
const FOLLOW: Partial<Record<CvPose, CaptainPose>> = { READY: P.set, SKID: P.brace, LANDED: P.absorb, TUMBLE: P.flail, SPENT: P.exhale };
const HELD: Readonly<Partial<Record<CvPose, CaptainPose>>> = { KEY: P.roofkey, PUSH: P.push, TUCK: P.tuck, LANDED: P.landed, READY: P.ready, TUMBLE: P.tumble, SKID: P.skid, SPENT: P.spent };

/** How he stands in a pose of the 2D sheet's; `beat` is how far through his stride. */
export function stands(pose: CvPose, beat = 0): CaptainPose | undefined {
  if (!pose.startsWith("RUN")) return HELD[pose];
  const i = Math.floor(beat);
  return mixPose(RUN[mod(i, 8)]!, RUN[mod(i + 1, 8)]!, beat - i);
}

/** Molten rock (the mockup's): slow folds of bright melt between darker skins. */
type Stops = readonly (readonly [number, readonly [number, number, number]])[];
const CRUST: Stops = [[0, [16, 9, 10]], [0.45, [30, 15, 14]], [0.68, [58, 18, 10]], [0.86, [122, 34, 10]], [1, [176, 66, 18]]];
const BURN: Stops = [[0, [214, 26, 2]], [0.28, [255, 62, 4]], [0.5, [255, 122, 12]], [0.7, [255, 190, 48]], [0.88, [255, 236, 140]], [1, [255, 252, 220]]];
function lava(stops: Stops): DataTexture {
  const n = 256;
  const at = (x: number, y: number, p: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = (x - i) ** 2 * (3 - 2 * (x - i));
    const v = (y - j) ** 2 * (3 - 2 * (y - j));
    const h = (a: number, b: number) => hash(mod(a, p) * 131 + mod(b, p) * 7 + p * 977);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
  const folds = (x: number, y: number) => 0.52 * at(x, y, 6) + 0.27 * at(2 * x, 2 * y, 12) + 0.14 * at(4 * x, 4 * y, 24) + 0.07 * at(8 * x, 8 * y, 48);
  const px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i / n) * 6;
      const y = (j / n) * 6;
      const a = folds(x, y);
      const v = clamp(1 - Math.abs(2 * folds(x + 2.7 + 1.6 * a, y + 5.1 + 1.6 * a) - 1) * 1.9) * 0.72 + a * 0.36;
      let k = 0;
      while (k < stops.length - 2 && v > stops[k + 1]![0]) k++;
      const [t0, c0] = stops[k]!;
      const [t1, c1] = stops[k + 1]!;
      const t = clamp((v - t0) / (t1 - t0));
      px.set([0, 1, 2].map((q) => c0[q]! + (c1[q]! - c0[q]!) * t).concat(255), (j * n + i) * 4);
    }
  const t = new DataTexture(px, n, n);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
function painted(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const fade = (g: CanvasGradient, stops: readonly (readonly [number, number])[]) => {
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`); // design-lint-ignore: 3D game art
  return g;
};

/** The slab that shuts the cave, its ring cut deep enough to read from where he stands; the four corner straps go flat. */
function carved(slab: BufferGeometry): BufferGeometry {
  const g = slab.clone();
  const at = g.getAttribute("position");
  const tone = g.getAttribute("color");
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    const y = at.getY(i);
    if (y < 0.56) continue;
    if (Math.hypot(x, z) > 2) at.setY(i, 0.5);
    else if (Math.hypot(x, z) > 1.2) tone.setXYZ(i, tone.getX(i) * 0.42, tone.getY(i) * 0.4, tone.getZ(i) * 0.42);
  }
  return g;
}
/** The mouth's posts and lintel: a wall about an opening with its corners cut, chipped along its edge. */
function postsShape(): BufferGeometry {
  const w = HALF - 0.12;
  const cut = 0.62;
  const s = new Shape([[-3.6, -HALF], [-3.6, 3.6], [3.6, 3.6], [3.6, -HALF]].map(([x, y]) => new Vector2(x, y)));
  const edge: (readonly [number, number])[] = [[-w, -HALF + 0.01], [-w, HALF - cut], [-w + cut, HALF - 0.14], [w - cut, HALF - 0.14], [w, HALF - cut], [w, -HALF + 0.01]];
  const hole: Vector2[] = [];
  for (let i = 0; i + 1 < edge.length; i++) {
    const [ax, ay] = edge[i]!;
    const [bx, by] = edge[i + 1]!;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 0.55));
    for (let k = 0; k < n; k++) {
      const chip = k ? (hash(i * 31 + k) - 0.5) * 0.13 : 0;
      hole.push(new Vector2(ax + ((bx - ax) * k) / n + (Math.abs(ax) === w && ax === bx ? chip : 0), ay + ((by - ay) * k) / n + (ay === by ? chip : 0)));
    }
  }
  hole.push(new Vector2(w, -HALF + 0.01));
  s.holes.push(new Path(hole.reverse()));
  return new ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.1, bevelSegments: 1 });
}
/** Grass over the sill, thick at both posts and thin where the path comes in. */
function grassShape(): BufferGeometry {
  const pos: number[] = [];
  const tone: number[] = [];
  const c = new Color();
  for (let i = 0; i < 420; i++) {
    const side = hash(i * 3) < 0.5 ? -1 : 1;
    const x = side * (HALF - 0.25 - hash(i * 5) ** 1.5 * 1.9);
    const z = hash(i * 7) * 1.5 * (Math.abs(x) / HALF);
    const tall = (0.22 + 0.34 * hash(i * 11)) * (0.5 + (0.5 * Math.abs(x)) / HALF);
    const lean = (hash(i * 13) - 0.5) * 0.24;
    pos.push(x - 0.028, -HALF + 0.06, z, x + 0.028, -HALF + 0.06, z, x + lean, -HALF + 0.06 + tall, z + 0.12 * hash(i * 17));
    c.set(["#7FA838", "#A6C04A", "#C8C95C", "#6E9A34"][i % 4]!); // design-lint-ignore: 3D game art
    tone.push(c.r * 0.7, c.g * 0.7, c.b * 0.7, c.r * 0.7, c.g * 0.7, c.b * 0.7, c.r, c.g, c.b);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(tone), 3));
  return g;
}

/** Obsidian: black glass whose every edge is red-hot, hotter to the tip. A far row's edges never fall under a pixel and a half. */
const OBSIDIAN = `
  float wide = fwidth(vColor.g), up = clamp(vColor.b, 0.0, 1.0), d = vColor.g / clamp(2.1 * wide, 0.22 + 0.20 * up, 0.80);
  float core = 1.0 - smoothstep(0.30, 0.75, d), bleed = 1.0 - smoothstep(0.30, 2.1, d), tip = smoothstep(0.58, 0.97, up);
  vec3 red = vec3(0.62, 0.012, 0.0), orange = vec3(0.92, 0.135, 0.0), yellow = vec3(1.02, 0.33, 0.012);
  vec3 blade = mix(mix(red, orange, smoothstep(0.05, 0.55, up)), yellow, smoothstep(0.62, 0.98, up));
  totalEmissiveRadiance += blade * max(core, tip * 0.80) + red * 0.34 * bleed * (0.35 + 0.65 * up);`;

/** Something drawn many times: filled afresh each frame. */
class Crowd {
  readonly mesh: InstancedMesh;
  private n = 0;
  constructor(scene: Group, geometry: BufferGeometry, material: Material, private readonly most: number, cast = false) {
    this.mesh = new InstancedMesh(geometry, material, most);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = cast;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }
  get size(): number {
    return this.n;
  }
  add(m: Matrix4, c?: Color): void {
    if (this.n >= this.most) return;
    this.mesh.setMatrixAt(this.n, m);
    if (c) this.mesh.setColorAt(this.n, c);
    this.n++;
  }
  done(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.n = 0;
  }
}

/** A bed of spikes `long` units deep: its rows stand inside it, the first and last with their feet at its ends. */
export function spikeRows(long: number): { rows: number; pitch: number; first: number } {
  const rows = Math.max(2, Math.round(long / 0.56));
  return { rows, pitch: (long - 2 * ROW_DEEP) / (rows - 1), first: ROW_DEEP };
}
/** How far a row reaches from its middle along the way, tips and all. */
const ROW_DEEP = Math.max(...[0, 1, 2, 3, 4, 5].flatMap((i) => [-FLIPCAVE_3D_BOUNDS[`row${i}`]!.min[2]!, FLIPCAVE_3D_BOUNDS[`row${i}`]!.max[2]!]));

/** A shape the other way round, its faces still facing out (instances cannot be mirrored: they would show their insides). */
function mirrored(g: BufferGeometry): BufferGeometry {
  const m = g.clone().scale(-1, 1, 1);
  const n = m.index ? m.index.count : m.getAttribute("position").count;
  const at = Array.from({ length: n }, (_, i) => (m.index ? m.index.getX(i) : i));
  for (let i = 0; i < n; i += 3) [at[i], at[i + 1]] = [at[i + 1]!, at[i]!];
  m.setIndex(at);
  return m;
}

/** Crystals in the corners of the roof: which, where, how far along, how turned, how big (the mockup's places). */
const CRYSTALS = [[1, -HALF + 0.75, HALF - 0.95, 2.2, -2.2, 1.05], [0, HALF - 0.3, HALF - 0.85, 12.6, 2.2, 1], [2, -HALF + 0.35, HALF - 0.6, 22, -2.3, 1.1], [1, HALF - 0.6, HALF - 0.85, 33, 2.2, 1.05]] as const;
const COOL = new Color("#E4F8FF"); // design-lint-ignore: 3D game art
const GOLD = new Color("#FFD43A"); // design-lint-ignore: 3D game art
const COOL_WASH = new Color("#7CCBFF"); // design-lint-ignore: 3D game art
const GOLD_WASH = new Color("#FFB21E"); // design-lint-ignore: 3D game art
const HOT = new Color("#FF5A1A"); // design-lint-ignore: 3D game art

class FlipCaveView implements ThreeView<CaveState> {
  private readonly lite: boolean;
  private readonly all = new Group();
  private readonly owned: { dispose(): void }[] = [];
  private readonly key: DirectionalLight;
  private readonly deep: DirectionalLight;
  private readonly lamps: PointLight[];
  /** The nearest things that burn, freeze, pay or open: the lights go round with them. */
  private readonly near: PointLight[];
  private readonly crowds: Record<string, Crowd> = {};
  private readonly flows: { map: Texture; speed: number }[] = [];
  private readonly worn = { value: 0 };
  /** Nothing of the cave stands past its mouth. */
  private readonly end = new Plane(new Vector3(0, 0, 1), 1e4);
  private readonly far: Sprite[];
  private readonly halos: Sprite[];
  private readonly day: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly white: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly pale: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly sunlit: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly edges: Mesh<BoxGeometry, MeshBasicMaterial>[];
  private readonly door: Mesh;
  private readonly posts: Mesh;
  private readonly grass: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly env: Texture | null = null;
  private readonly chips: { x: number; up: number; at: number; s: number; r: Quaternion }[];
  private ratio = 1;

  constructor(private readonly host: ThreeHost, props: PropSet, private readonly him: Captain3D) {
    const { scene, renderer } = host;
    this.lite = host.software;
    const prop = (n: string) => props.get(n)!.geometry;
    scene.background = new Color(AIR);
    scene.fog = new Fog(AIR, 13, 66);
    scene.add(this.all);
    if (renderer) renderer.localClippingEnabled = true;
    if (!this.lite && renderer) {
      const pm = new PMREMGenerator(renderer);
      this.env = this.own(pm.fromScene(new RoomEnvironment(), 0.04).texture);
      pm.dispose();
      scene.environment = this.env;
      scene.environmentIntensity = 0.16;
    }

    // The light: a cool key from behind keeps the rock's shape, the lava's comes up, the far chamber's comes back.
    scene.add(new HemisphereLight("#8C9CC8", "#8A5A48", this.lite ? 1.3 : 0.7)); // design-lint-ignore: 3D game art (light)
    this.key = new DirectionalLight("#E4E8FF", 2.1); // design-lint-ignore: 3D game art (light)
    if (!this.lite) {
      this.key.castShadow = true;
      Object.assign(this.key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 44 });
      this.key.shadow.mapSize.set(2048, 2048);
      Object.assign(this.key.shadow, { radius: 4, bias: -0.0006, normalBias: 0.03 });
    }
    const bounce = new DirectionalLight("#D89078", 0.7); // design-lint-ignore: 3D game art (light)
    bounce.position.set(0, -10, 7);
    this.deep = new DirectionalLight("#BFE2FF", 0.9); // design-lint-ignore: 3D game art (light)
    this.deep.position.set(0, 0.5, -20);
    // The rivers at his heels, and what is nearest ahead.
    this.lamps = [new PointLight("#FF7A24", 12, 6, 1.7), new PointLight("#74BFFF", 8, 6, 1.7)]; // design-lint-ignore: 3D game art (light)
    this.near = Array.from({ length: this.lite ? 1 : 4 }, () => new PointLight("#FFC24A", 0, 8, 1.6)); // design-lint-ignore: 3D game art (light)
    scene.add(this.key, this.key.target, bounce, this.deep, ...this.lamps, ...this.near);

    // The stone.
    const crowd = (name: string, node: string, m: Material, most: number, cast = false) => (this.crowds[name] = new Crowd(this.all, prop(node), m, most, cast));
    const rock = this.stone({ roughness: 0.74, env: 0.8 });
    const cooled = this.stone({ color: "#8A8488", roughness: 0.85, env: 0.6 }); // design-lint-ignore: 3D game art
    const heap = this.stone({ color: "#8C8688", roughness: 0.95, flat: true, double: true }); // design-lint-ignore: 3D game art
    const dull = this.stone({ color: "#DCCAC2", roughness: 0.95, env: 0.45 }); // design-lint-ignore: 3D game art
    crowd("floor", "floor", cooled, 9);
    crowd("wallA", "wallA", dull, 18);
    crowd("wallB", "wallB", dull, 18);
    crowd("roof", "roof", rock, 9);
    crowd("bank", "bank", heap, 18);
    crowd("crown", "crown", rock, 18);
    this.crowds["bankM"] = new Crowd(this.all, this.own(mirrored(prop("bank"))), heap, 9);
    this.crowds["crownM"] = new Crowd(this.all, this.own(mirrored(prop("crown"))), rock, 9);
    const spike = this.stone({ roughness: 0.55, env: 0.35, double: true, flat: true, fog: false, paint: "diffuseColor.rgb = vec3(0.012, 0.009, 0.013) * (0.4 + vColor.r);", light: OBSIDIAN, key: "obsidian" });
    for (let i = 0; i < 6; i++) crowd(`row${i}`, `row${i}`, spike, 40, true);
    const sill = this.stone({ roughness: 0.35, env: 1 });
    crowd("lip", "lip", sill, 40, true);
    crowd("side", "side", sill, 160);

    // The surfaces a gate deals, each in its rim. A stretch is cut from an 11-unit one: `long` is where it stops.
    const crack = `float gone = uWorn * smoothstep(2.4, 0.4, abs(vWay)); float line = smoothstep(0.22, 0.0, abs(sin(vWay * 5.1 + sin(vSide * 4.3) * 1.7)) * abs(sin(vSide * 3.7 + sin(vWay * 3.1) * 1.3)));
      diffuseColor.rgb *= 1.0 - gone * (0.35 + 0.65 * line);`;
    const kinds = {
      1: this.stone({ roughness: 0.14, env: 1.6, flat: true, own: 0.62, long: true }),
      2: this.stone({ roughness: 1, own: 0.26, long: true }),
      3: this.stone({ color: "#B4ACA4", roughness: 0.9, own: 0.09, long: true, paint: crack, key: "crumble" }), // design-lint-ignore: 3D game art
      4: this.stone({ roughness: 0.24, metalness: 0.55, env: 2.6, own: 0.5, long: true }),
      5: this.stone({ color: "#A89A80", roughness: 0.4, metalness: 0.4, env: 0.9, own: 0.12, long: true }), // design-lint-ignore: 3D game art
    };
    const rim = this.stone({ roughness: 0.7 });
    const rimGold = this.stone({ roughness: 0.24, metalness: 0.55, env: 2.6, own: 0.5 });
    for (const k of [1, 2, 3, 4, 5] as const) {
      const n = Math.min(4, k);
      const c = crowd(`pad${k}`, `pad${n}`, kinds[k], 24);
      const cuts = new Float32Array(24 * 2);
      const g = c.mesh.geometry.clone();
      g.setAttribute("cut", new InstancedBufferAttribute(cuts, 2));
      c.mesh.geometry = this.own(g);
      crowd(`rimside${k}`, `rimside${n}`, k > 3 ? rimGold : rim, 24, true);
      crowd(`rimend${k}`, `rimend${n}`, k > 3 ? rimGold : rim, 48, true);
    }

    // Melt: the skinned lake under the causeway, the open pools that kill, and the beds the spikes broke out of.
    const crust = this.own(lava(CRUST));
    const burn = this.own(lava(BURN));
    const sheet = (map: Texture, k: number, repeat: readonly [number, number], fog: boolean, speed: number) => {
      const t = this.own(map.clone());
      t.repeat.set(...repeat);
      t.needsUpdate = true;
      this.flows.push({ map: t, speed });
      return this.own(new MeshBasicMaterial({ map: t, color: new Color(k, k, k), fog, clippingPlanes: [this.end] }));
    };
    const flat = this.own(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    const lake = sheet(crust, 1.25, [1.7, 29], true, 0.0021);
    const back = sheet(crust, 0.8, [1.7, 29], true, 0.0021);
    for (let w = 0; w < 4; w++) {
      const m = new Mesh(flat, w ? back : lake);
      m.applyMatrix4(grown(onFace(w, -30, 0, w ? -0.13 : -0.17), 2 * HALF + (w ? 0 : 0.4), 1, 110));
      this.all.add(m);
    }
    this.crowds["melt"] = new Crowd(this.all, flat, sheet(burn, 1.15, [1.5, 1], false, 0.0021), 24);
    this.crowds["bed"] = new Crowd(this.all, flat, sheet(burn, 0.9, [1.4, 0.7], false, 0.0021), 24);
    this.crowds["under"] = new Crowd(this.all, flat, this.own(new MeshStandardMaterial({ color: "#ffffff", roughness: 1, clippingPlanes: [this.end] })), 24); // design-lint-ignore: 3D game art

    // Which way through: rails of light, a wash between them, and light standing out of the opening.
    const beam = this.own(painted(8, 128, (g) => {
      g.fillStyle = fade(g.createLinearGradient(0, 0, 0, 128), [[0, 0], [0.45, 0.22], [1, 1]]);
      g.fillRect(0, 0, 8, 128);
    }));
    const glowing = (o: ConstructorParameters<typeof MeshBasicMaterial>[0]) => this.own(new MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, ...o }));
    this.crowds["rail"] = new Crowd(this.all, this.own(new BoxGeometry(1, 1, 1)), this.own(new MeshBasicMaterial({ fog: false, toneMapped: false })), 200);
    this.crowds["wash"] = new Crowd(this.all, flat, glowing({}), 50);
    this.crowds["shaft"] = new Crowd(this.all, this.own(new PlaneGeometry(1, 1).translate(0, 0.5, 0)), glowing({ map: beam, blending: NormalBlending, opacity: 0.05 }), 200);
    this.crowds["shaftGold"] = new Crowd(this.all, this.own(new PlaneGeometry(1, 1).translate(0, 0.5, 0)), glowing({ map: beam, blending: NormalBlending, opacity: 0.08 }), 100);
    this.crowds["wash"].mesh.renderOrder = 1;
    this.crowds["shaft"].mesh.renderOrder = this.crowds["shaftGold"].mesh.renderOrder = 2;

    const cold = this.stone({ roughness: 0.1, env: 3, flat: true, own: 0.75 });
    [5, 6, 7].forEach((n, i) => crowd(`cluster${i}`, `cluster${n}`, cold, 4));
    this.crowds["chip"] = new Crowd(this.all, this.own(new DodecahedronGeometry(1, 0)), this.own(new MeshLambertMaterial({ color: "#ffffff", flatShading: true })), 160); // design-lint-ignore: 3D game art
    this.chips = Array.from({ length: 80 }, (_, i) => ({
      x: (hash(i * 37) - 0.5) * 2 * (HALF - 0.4), up: 1.7 * hash(i * 43), at: hash(i * 31), s: 0.014 + hash(i * 47) ** 2.4 * 0.052, r: new Quaternion(hash(i), hash(i + 99), hash(i + 199), 0.5).normalize(),
    }));

    // Soft light in the air.
    const soft = this.own(painted(128, 128, (g) => {
      g.fillStyle = fade(g.createRadialGradient(64, 64, 0, 64, 64, 64), [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]]);
      g.fillRect(0, 0, 128, 128);
    }));
    // The same light round what glows, facing us (each one's strength is in its colour).
    this.crowds["soft"] = new Crowd(this.all, this.own(new PlaneGeometry(1, 1)), glowing({ map: soft }), 200);
    this.crowds["soft"].mesh.renderOrder = 3;
    const halo = (color: string, opacity: number, size: number) => {
      const s = new Sprite(this.own(new SpriteMaterial({ map: soft, color, opacity, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false })));
      s.scale.setScalar(size);
      this.all.add(s);
      return s;
    };
    this.far = ([["#3F7FE0", 0.24, 26], ["#4F93E8", 0.1, 13], ["#A8DAFF", 0.05, 7]] as const).map(([color, opacity, size]) => halo(color, opacity, size)); // design-lint-ignore: 3D game art
    this.halos = Array.from({ length: 4 }, () => halo("#2F8CFF", 0.22, 2.6)); // design-lint-ignore: 3D game art

    // The day past the mouth and the stone that shuts it (the finishes).
    const wide = this.own(new PlaneGeometry(2 * HALF, 2 * HALF));
    const past = (o: ConstructorParameters<typeof MeshBasicMaterial>[0]) => {
      const m = new Mesh(wide, this.own(new MeshBasicMaterial({ fog: false, toneMapped: false, ...o })));
      m.visible = false;
      this.all.add(m);
      return m;
    };
    const picture = new Texture(cvImage("day")!);
    picture.colorSpace = SRGBColorSpace;
    picture.needsUpdate = true;
    this.day = past({ map: this.own(picture) });
    this.white = past({ color: "#FFFCF0", transparent: true, depthWrite: false }); // design-lint-ignore: 3D game art
    this.pale = past({ map: this.own(painted(64, 64, (g) => {
      const q = g.createRadialGradient(32, 32, 0, 32, 32, 46);
      for (const [at, c] of [[0, "#CCD5DC"], [0.4, "#C4D0DA"], [1, "#8FA8BA"]] as const) q.addColorStop(at, c); // design-lint-ignore: 3D game art
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 64);
    })) });
    this.door = new Mesh(this.own(carved(prop("door"))), this.stone({ roughness: 0.78, whole: true }));
    // The mouth's own stone: dark posts with their corners cut, and the meadow's grass over its sill.
    this.posts = new Mesh(this.own(postsShape()), this.own(new MeshStandardMaterial({ color: "#84563F", roughness: 0.85, flatShading: true }))); // design-lint-ignore: 3D game art
    this.grass = new Mesh(this.own(grassShape()), this.own(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false, toneMapped: false, transparent: true })));
    this.posts.visible = this.grass.visible = false;
    this.all.add(this.posts, this.grass);
    this.door.matrixAutoUpdate = this.door.visible = false;
    this.all.add(this.door);
    // Its light along the floor, strongest at the mouth; and gold down the floor's two edges.
    const lit = this.own(new PlaneGeometry(2 * HALF, 1, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, 0.5));
    const at = lit.getAttribute("position");
    const tone = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const k = 1 - at.getZ(i);
      tone.set([k ** 1.5, 0.84 * k ** 1.7, 0.56 * k ** 2], i * 3);
    }
    lit.setAttribute("color", new BufferAttribute(tone, 3));
    this.sunlit = new Mesh(lit, glowing({ vertexColors: true }));
    this.all.add(this.sunlit);
    const bar = this.own(new BoxGeometry(1, 1, 1));
    this.edges = ([[0.03, 0.95], [0.1, 0.22]] as const).flatMap(([w, a]) => [-1, 1].map((e) => {
      const m = new Mesh(bar, glowing({ color: "#FFD646", opacity: a })); // design-lint-ignore: 3D game art
      m.material.depthTest = false; // it lies on rough stone, and is one straight line
      m.renderOrder = 4;
      m.userData = { a, w, x: e * (HALF - 0.32) };
      this.all.add(m);
      return m;
    }));

    him.root.rotation.y = Math.PI / 2;
    him.root.scale.setScalar(HIM);
    this.all.add(this.body);
    him.root.position.y = -HIM;
    this.hip.add(him.root);
    this.hip.position.y = HIM;
    this.body.add(this.hip);
  }
  private readonly body = new Group();
  private readonly hip = new Group();

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }
  /** Painted rock: its colours are the model's. */
  private stone(o: { color?: string; roughness?: number; metalness?: number; env?: number; flat?: boolean; double?: boolean; fog?: boolean; own?: number; long?: boolean; whole?: boolean; paint?: string; light?: string; key?: string }): Material {
    const base = { vertexColors: true, color: o.color ?? "#ffffff", flatShading: o.flat ?? false, fog: o.fog ?? true, ...(o.double ? { side: DoubleSide } : {}), ...(o.whole ? {} : { clippingPlanes: [this.end] }) }; // design-lint-ignore: 3D game art
    const m = this.lite ? new MeshLambertMaterial(base) : new MeshStandardMaterial({ ...base, roughness: o.roughness ?? 0.9, metalness: o.metalness ?? 0, envMapIntensity: o.env ?? 1 });
    if (!o.own && !o.long && !o.paint && !o.light) return this.own(m);
    m.onBeforeCompile = (g) => {
      g.uniforms["uWorn"] = this.worn;
      if (o.long) {
        // `cut`: where along the way this stretch begins, and how long it is; the rest of the 11 units is not drawn.
        g.vertexShader = `attribute vec2 cut; varying float vLeft, vWay, vSide;\n${g.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLeft = cut.y + position.z * POSITION_LONG; vWay = cut.x + position.z * POSITION_LONG; vSide = position.x * POSITION_LONG;")}`;
        g.vertexShader = g.vertexShader.replaceAll("POSITION_LONG", "length(instanceMatrix[2].xyz)");
        g.fragmentShader = `varying float vLeft, vWay, vSide; uniform float uWorn;\n${g.fragmentShader.replace("#include <color_fragment>", `if (vLeft < 0.0) discard;\n#include <color_fragment>${o.paint ? `\n${o.paint}` : ""}`)}`;
      } else if (o.paint) g.fragmentShader = g.fragmentShader.replace("#include <color_fragment>", o.paint);
      const light = o.light ?? (o.own ? `totalEmissiveRadiance += vColor.rgb * ${o.own.toFixed(2)};` : "");
      g.fragmentShader = g.fragmentShader.replace("#include <emissivemap_fragment>", light);
    };
    m.customProgramCacheKey = () => `cave-${o.key ?? ""}-${o.own ?? 0}-${o.long ? 1 : 0}-${this.lite ? 1 : 0}`;
    return this.own(m);
  }

  draw(_state: Readonly<CaveState>, _size: CanvasSize, ratio: number): void {
    leave3dIfSlow(this.host);
    this.ratio = ratio;
  }

  /** The 2D layer and the cave under it are one frame, so they are drawn together. */
  overlay(ctx: CanvasRenderingContext2D, state: Readonly<CaveState>, size: CanvasSize): void {
    const k = castCave(() => drawCave(ctx, state as CaveState, size));
    const v = k.eye;
    if (!v || !k.course || !k.him) return;
    this.cave(v, k.mouth ? k.mouth.d : null);
    this.course(v, k.course);
    this.mouth(v, k.mouth);
    for (const [i, m] of this.far.entries()) {
      m.position.set(0, 0, v.back - FAR + 8 + i * 0.2);
      m.visible = k.chamber > 0;
    }
    this.captain(v, k.him);
    for (const c of Object.values(this.crowds)) c.done();
    for (const f of this.flows) f.map.offset.y = f.speed * v.now;

    const a = (v.roll * Math.PI) / 2;
    const right = [Math.cos(a), Math.sin(a)] as const;
    const up = [-Math.sin(a), Math.cos(a)] as const;
    const eye = [right[0] * v.ex + up[0] * v.ey, right[1] * v.ex + up[1] * v.ey, v.back] as const;
    this.key.position.set(-5 * right[0] + 11 * up[0], -5 * right[1] + 11 * up[1], 9);
    this.key.target.position.set(-up[0], -up[1], -6);
    this.host.setCamera(cameraMatrices({ eye, target: [eye[0], eye[1], eye[2] - 1], up: [up[0], up[1], 0], fovY: (2 * Math.atan(size.height / 2 / v.f) * 180) / Math.PI, near: 2, far: 130, centreDown: v.cy / size.height }, size.width, size.height));
    this.host.render(size.width, size.height, this.ratio);
    foot3d(ctx, this.host.renderer?.domElement, size);
  }

  /** The tunnel itself: 11 units at a time, every other one turned about. */
  private cave(v: CaveEye, mouth: number | null): void {
    const zm = mouth === null ? -1e4 : v.back - mouth;
    this.end.constant = -(zm - 0.2);
    const about = new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -LEN);
    const slide = mod(v.now * UNIT, 2 * LEN);
    for (let i = -1; i < 7; i++) {
      const z = LEN - 1.5 + slide - i * LEN;
      if (z < zm || z - LEN > v.back) continue;
      const odd = mod(i, 2) === 1;
      const lay = (n: string, w: number) => {
        const m = onFace(w, z);
        this.crowds[n]!.add(odd ? m.multiply(about) : m);
      };
      lay("floor", 0);
      lay(odd ? "wallB" : "wallA", 1);
      lay(odd ? "wallA" : "wallB", 3);
      lay("roof", 2);
      for (const sx of [1, -1]) {
        // Both run away from their corner: (-sx, 1) at the floor, (-sx, -1) at the roof.
        this.crowds[sx > 0 ? "bankM" : "bank"]!.add(move(sx * (HALF + 0.05), -HALF - 0.05, z));
        this.crowds[sx > 0 ? "crown" : "crownM"]!.add(move(sx * (HALF + 0.05), HALF + 0.05, z).multiply(turn(2)));
      }
    }
    CRYSTALS.forEach(([n, x, y, z0, lean, size], i) => {
      const z = -(mod(z0 - v.now * UNIT + 3, 33) - 3);
      const seen = z > zm + 2 && z > -44;
      this.halos[i]!.visible = seen;
      this.halos[i]!.position.set(x, y, z);
      if (seen) this.crowds[`cluster${n}`]!.add(grown(move(x, y, z).multiply(new Matrix4().makeRotationZ(lean)), size, size, size));
    });
  }

  private course(v: CaveEye, c: Course): void {
    const zAt = (t: number) => (v.now - t) * UNIT;
    const seen = (h: { a: number; b: number }) => zAt(h.b) < v.back - 2 && v.back - zAt(h.a) < v.far;
    this.worn.value = c.worn;
    this.lit.length = 0;
    // The blue the crystals throw on the rock round them.
    for (const [, x, y, z0] of CRYSTALS) {
      const z = -(mod(z0 - v.now * UNIT + 3, 33) - 3);
      if (v.back - z < v.far - 2 && z > -26) this.lit.push({ w: 0, z, color: "#3FA0FF", power: 20, at: [x * 0.72, y * 0.72] }); // design-lint-ignore: 3D game art (light)
    }
    const shine = (w: number, z: number, color: string, power: number) => void (z < 1.5 && z > -30 && this.lit.push({ w, z, color, power }));
    for (const h of c.haz) {
      if (!seen(h)) continue;
      const z = zAt(h.a);
      const long = (h.b - h.a) * UNIT;
      if (h.k) {
        this.crowds["melt"]!.add(grown(onFace(h.w, z - long / 2, 0, 0.1), 2 * HALF - 0.3, 1, long));
        shine(h.w, z - long / 2, "#FF4A12", 14); // design-lint-ignore: 3D game art (light)
        this.soft(h.w, z - 0.4, 0.3, 7.5, 2.4, HOT, 0.16);
        continue;
      }
      const low = sunk(v, c, h);
      if (low < 1) this.spikes(h, z, long, low * 1.6, (h.w - c.on) % 2 === 0);
    }
    for (const p of c.patches) if (seen(p)) this.surface(v, c, p, zAt(p.a), (p.b - p.a) * UNIT, shine);
    for (const q of c.ways) if (seen(q)) this.rails(v, c, q, zAt(q.a), (q.b - q.a) * UNIT, shine);
    this.lit.sort((a, b) => b.z - a.z);
    this.near.forEach((l, i) => {
      const at = this.lit[i];
      // It eases as he runs through it, or it would burn his cape white.
      l.intensity = at ? at.power * Math.min(1, 0.12 + (Math.abs(at.z) / 3.2) ** 2) : 0;
      if (!at) return;
      l.color.set(at.color);
      if (at.at) l.position.set(at.at[0], at.at[1], at.z + 0.3);
      else l.position.set(0, -HALF + 1.2, at.z).applyMatrix4(turn(at.w));
    });
  }
  private readonly lit: { w: number; z: number; color: string; power: number; at?: readonly [number, number] }[] = [];
  /** Light in the air over face `w`, `wide` along it and `tall` off it. */
  private soft(w: number, z: number, up: number, wide: number, tall: number, c: Color, a: number): void {
    if (a > 0.004) this.crowds["soft"]!.add(grown(onFace(w, z, 0, up), wide, tall, 1), c.clone().multiplyScalar(a));
  }
  /** `ways`: they stand on his own face or hang over him, so the rows he has run by sink out of the way of what comes. */
  private spikes(h: CaveSpan, z: number, long: number, low: number, ways: boolean): void {
    const { rows, pitch, first } = spikeRows(long);
    const by = (at: number) => (ways ? 1.6 * clamp((at - 0.2) * 0.9) : 0);
    const on = (at: number, up = 0) => onFace(h.w, at, 0, up - Math.max(low, by(at)));
    const near = ways ? Math.min(z, 1.3) : z;
    for (let r = 0; r < rows; r++) {
      if (z - first - r * pitch > near) continue;
      const m = on(z - first - r * pitch, 0.1);
      // Six rows, either way round: full rows of six and rows of five in between, as the mockup staggers them.
      const n = (Math.floor(hash(h.a * 5 + r) * 3) % 3) * 2 + (r % 2);
      this.crowds[`row${n}`]!.add(hash(h.a * 3 + r) > 0.5 ? m.multiply(new Matrix4().makeRotationY(Math.PI)) : m);
      this.crowds["side"]!.add(grown(on(z - (long * r) / rows, 0.1), 1, 1, long / rows / 0.56));
    }
    for (let r = 0; r < rows; r += 3) this.soft(h.w, z - 0.1 - r * pitch, 0.35 - low, 6, 2.2, HOT, 0.035);
    if (near === z) this.crowds["lip"]!.add(on(z, 0.1));
    this.crowds["lip"]!.add(on(z - long, 0.1).multiply(new Matrix4().makeRotationY(Math.PI)));
    this.crowds["bed"]!.add(grown(onFace(h.w, (near + z - long) / 2, 0, 0.16 - low), 2 * HALF - 0.75, 1, near - z + long));
  }
  private surface(v: CaveEye, c: Course, p: Course["patches"][number], z: number, long: number, shine: (w: number, z: number, color: string, power: number) => void): void {
    const won = p.gold && p.a === c.won;
    const kind = p.gold ? (won ? 5 : 4) : p.k === CAVE_CRYSTAL ? 1 : p.k === CAVE_CRUMBLE ? 3 : 2;
    // The model's own surfaces stand 0.2 up in a rim of 0.3: here they lie as low as he runs on them.
    const base = (at: number) => onFace(p.w, at, 0, -0.16);
    const pads = this.crowds[`pad${kind}`]!;
    const cuts = pads.mesh.geometry.getAttribute("cut") as BufferAttribute;
    for (let done = 0; done < long - 0.05; done += LEN) {
      const i = Math.min(23, pads.size);
      cuts.setXY(i, z - done, Math.min(LEN, long - done));
      pads.add(base(z - done));
    }
    cuts.needsUpdate = true;
    const sides = grown(base(z), 1, 1, long / 3);
    this.crowds[`rimside${kind}`]!.add(sides);
    this.crowds[`rimend${kind}`]!.add(base(z));
    this.crowds[`rimend${kind}`]!.add(base(z - long).multiply(new Matrix4().makeRotationY(Math.PI)));
    this.crowds["under"]!.add(grown(onFace(p.w, z - long / 2, 0, 0.02), 2 * HALF - 0.35, 1, long - 0.1), UNDER[kind]);
    if (p.gold && !won) {
      const far = clamp((-5.6 - (z - long / 2)) / 2.8);
      this.soft(p.w, z - long / 2, 0.7, 4.6, 2.8, GOLD_WASH, 0.26 * far);
      this.soft(p.w, z - long / 2, 0.7, 2.2, 1.3, GOLD_WASH, 0.36 * far);
    }
    if (p.gold) shine(p.w, z - long / 2, "#FFC24A", won ? 5 : 26); // design-lint-ignore: 3D game art (light)
    else if (kind === 1) shine(p.w, z - long / 2, "#3FA8FF", 16); // design-lint-ignore: 3D game art (light)
    if (kind !== 3) return;
    // Grit shaken loose, falling back.
    const face = turn(p.w);
    this.chips.forEach((q, i) => {
      const at = z - long * q.at;
      if (at < -26 || at > 6) return;
      const life = mod(q.at * 7 + v.now / 70, 1);
      const m = face.clone().multiply(move(q.x, -HALF + 0.3 + q.up * 4 * life * (1 - life), at)).multiply(new Matrix4().makeRotationFromQuaternion(q.r));
      this.crowds["chip"]!.add(grown(m, q.s * 1.3, q.s, q.s), CHIPS[i % 3]);
    });
  }
  /** Which way through (flipCave.renderer.ts rails: the same openings, left out for the same reasons). */
  private rails(v: CaveEye, c: Course, q: Course["ways"][number], z: number, long: number, shine: (w: number, z: number, color: string, power: number) => void): void {
    const same = mod(Math.round(v.roll) - q.w, 4) === 0;
    if (v.back - z > v.far - 4 || z - long > 2 || (same && z > 0) || (Math.abs(Math.round(q.w - v.roll)) % 2 === 0 && z > 1.2)) return;
    const x = HALF - 0.34;
    const col = q.gold ? GOLD : COOL;
    const bar = (at: number, on: number, w: number, l: number) => this.crowds["rail"]!.add(grown(onFace(q.w, on, at, 0.2), w, 0.06, l), col);
    bar(-x, z - long / 2, 0.06, long);
    bar(x, z - long / 2, 0.06, long);
    bar(0, z, 2 * x, 0.09);
    bar(0, z - long, 2 * x, 0.09);
    const on = c.patches.find((p) => p.w === q.w && p.a < q.b && p.b > q.a)?.k ?? 0;
    this.crowds["wash"]!.add(grown(onFace(q.w, z - long / 2, 0, 0.24), 2 * x, 1, long), (q.gold ? GOLD_WASH : COOL_WASH).clone().multiplyScalar(q.gold ? 0.12 : on === CAVE_CRYSTAL ? 0.05 : on === CAVE_CRUMBLE ? 0.04 : 0.16));
    this.soft(q.w, z - long / 2, 0.5, 5.6, 2.2, q.gold ? GOLD_WASH : COOL_WASH, 0.3);
    if (!q.gold && !on) shine(q.w, z - long / 2, "#7CCBFF", 16); // design-lint-ignore: 3D game art (light)
    const tall = q.gold ? 1.5 : 0.9;
    for (let i = 0; i < 7; i++) this.crowds[q.gold ? "shaftGold" : "shaft"]!.add(grown(onFace(q.w, z - 0.1 - ((long - 0.2) * i) / 6, 0, 0.2), 2 * x, tall, 1), col);
  }

  /** The end of the cave, in a finish. */
  private mouth(v: CaveEye, m: CaveCast["mouth"]): void {
    const z = m ? v.back - m.d : 0;
    const day = m?.day;
    const door = m?.door;
    this.day.visible = !!day && m.d < 118;
    this.white.visible = this.day.visible && day!.white > 0.01;
    this.sunlit.visible = !!day && day.floor > 0.01;
    this.posts.visible = !!day && m.d < 60;
    this.grass.visible = this.posts.visible && day!.white < 0.99;
    this.deep.intensity = door ? 0.9 * (1 - door.shut) : 0.9;
    if (day) {
      this.day.position.z = z;
      this.white.position.z = z + 0.05;
      this.posts.position.z = z + 0.3;
      this.grass.position.z = z + 0.2;
      this.grass.material.opacity = Math.min(1, (1 - day.white) * 1.3);
      this.white.material.opacity = day.white;
      const from = Math.max(z, v.back - FAR);
      // Just short of the mouth, or it would lie over the foot of the day itself.
      this.sunlit.position.set(0, -HALF + 0.12, from + 0.8);
      this.sunlit.scale.z = 7.2 - from;
      this.sunlit.material.opacity = 0.7 * day.floor;
    }
    for (const e of this.edges) {
      const { a, w, x } = e.userData as { a: number; w: number; x: number };
      e.visible = !!day && day.edge > 0;
      if (!day) continue;
      const from = Math.max(z, v.back - FAR);
      e.position.set(x, -HALF + 0.26, (from + 9) / 2);
      e.scale.set(w, 0.02, 9 - from);
      e.material.opacity = a * day.edge;
    }
    // In play the far end is a calm pane of daylight.
    this.pale.visible = !!door || (!m && v.back > 0);
    if (!m) {
      this.pale.position.z = v.back - FAR + 7;
      this.pale.material.color.setRGB(0.74, 0.67, 0.84);
    }
    this.door.visible = !!door && door.shut > 0;
    if (door) {
      this.pale.position.z = z - 0.4;
      this.pale.material.color.setRGB(0.93, 1.03, 1.28).multiplyScalar(1 - 0.66 * door.dark);
      this.door.matrix.copy(move(0, 2 * HALF * (1 - door.shut ** 2), z + 0.75)).multiply(new Matrix4().makeRotationX(Math.PI / 2));
      const lamp = this.near[0]!;
      lamp.distance = door.shut > 0.3 ? 14 : 8;
      if (door.shut > 0.3) {
        lamp.color.set("#FFB884"); // design-lint-ignore: 3D game art (light)
        lamp.intensity = 36 * (1 - 0.7 * door.dark);
        lamp.position.set(0, -0.6, z + 4.2);
      }
    }
  }

  private lastPose?: CvPose;
  private entered = 0;

  private captain(v: CaveEye, h: NonNullable<CaveCast["him"]>): void {
    const { me, pose, spin } = h;
    if (pose !== this.lastPose || v.now < this.entered) {
      this.entered = v.now;
      this.lastPose = pose;
    }
    // READY is held at tick zero. Only breathe on draws the game already requests.
    const age = pose === "READY" ? performance.now() * 0.06 : v.now - this.entered;
    const base = stands(pose, v.now / 3)!;
    // The impact compresses once, then releases. A held stance keeps breathing.
    const key = FOLLOW[pose] && !reducedMotion() ? FOLLOW[pose] : undefined;
    const impact = pose === "SKID" || pose === "LANDED";
    const amount = impact ? Math.sin(Math.PI * Math.min(1, age / 12)) ** 2
      : 0.5 - 0.5 * Math.cos(age * (pose === "TUMBLE" ? 0.24 : 0.053));
    this.him.pose(key ? mixPose(base, key, amount) : base, v.now * 0.09);
    const q = (me.q * Math.PI) / 2;
    this.body.position.set(me.x, me.y, 0);
    this.body.rotation.z = q;
    this.hip.rotation.z = -spin;
    // Spent, he stands half turned from us, a hand on his knee.
    this.hip.rotation.y = pose === "SPENT" ? -0.66 : 0;
    this.lamps.forEach((l, i) => l.position.set(me.x, me.y, 0.7).add(new Vector3((i ? 1 : -1) * 2, 0.6, 0).applyAxisAngle(new Vector3(0, 0, 1), q)));
  }

  dispose(): void {
    this.him.dispose();
    for (const c of Object.values(this.crowds)) c.mesh.dispose();
    for (const o of this.owned) o.dispose();
    // The models' shapes are the loader's, kept for the visit.
    this.host.scene.environment = null;
    this.host.scene.fog = null;
    this.host.scene.background = null;
    this.host.scene.clear();
    this.host.dispose();
  }
}
/** The dark under a surface, by its kind; and grit. */
const UNDER: Readonly<Record<number, Color>> = { 1: new Color("#06206A"), 2: new Color("#0E1013"), 3: new Color("#0C0605"), 4: new Color("#6A3A00"), 5: new Color("#3A2000") }; // design-lint-ignore: 3D game art
const CHIPS = ["#C9AC7E", "#9A8060", "#6B543C"].map((c) => new Color(c)); // design-lint-ignore: 3D game art

export const threeView: ThreeViewModule<CaveState> = {
  /** The cave of forty gates only: older corridors keep their 2D drawing. */
  supports: (s) => !!(s as Partial<CaveState>).cave,
  preload: () =>
    Promise.all([loadProps(FLIPCAVE_3D_URL), loadCaptain({ lite: true }).then((h) => h.dispose())]).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, _state, onLost) {
    const [props] = await Promise.all([loadProps(FLIPCAVE_3D_URL), flipCaveArtReady()]);
    if (!cvImage("day")) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new FlipCaveView(host, props, await loadCaptain({ lite: host.software, glow: 1, air: 0.6 }));
  },
};
