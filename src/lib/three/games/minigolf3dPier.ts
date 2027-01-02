/**
 * Crazy Golf's pier at dusk (the signed look of December 2026; display only, never read by the sim or the server): the
 * world round the hole and the things held up to the camera, ported from the signed mockup's own scene code
 * (claude/sports-mockups-b-dec22, docs/design/mockups-dec-2026/claude/sports/source/scenes/minigolf.ts) and cut down for
 * a phone: the still parts merged by material, every glow in one instanced draw, the textures painted once at a quarter
 * of the mockup's pixels, the cut pile thinned. Nothing is downloaded: every shape and texture is made here in code.
 *
 * Metres, as the hole (minigolf3dLayout.ts). What the ball can hit is built in minigolf3d.ts on its collision bounds.
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  ShapeUtils,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
  type Texture,
  type WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
/** Anything freed with the view. */
export type Owned = { dispose(): void }[];

export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mixc = (a: readonly number[], b: readonly number[], t: number): number[] => a.map((v, i) => lerp(v, b[i]!, t));

/** A seeded random stream (display only: the same grass and stones every time). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================== Painted textures (once a visit) ============================== */

type Noise = (x: number, y: number) => number;
function noise2(seed: number): Noise {
  const r = rng(seed);
  const p = new Float32Array(65536).map(() => r());
  return (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = x - i;
    const v = y - j;
    const a = u * u * (3 - 2 * u);
    const b = v * v * (3 - 2 * v);
    const r0 = (i & 255) << 8;
    const r1 = ((i + 1) & 255) << 8;
    const c0 = j & 255;
    const c1 = (j + 1) & 255;
    return (p[r0 | c0]! * (1 - a) + p[r1 | c0]! * a) * (1 - b) + (p[r0 | c1]! * (1 - a) + p[r1 | c1]! * a) * b;
  };
}
function fbm(n: Noise, x: number, y: number, o: number): number {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * n(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    a *= 0.5;
  }
  return s;
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function paint(w: number, h: number, fn: (x: number, y: number) => readonly number[]): HTMLCanvasElement {
  const c = canvas(w, h);
  const g = c.getContext("2d")!;
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const q = fn(x, y);
      const o = (y * w + x) * 4;
      im.data[o] = q[0]!;
      im.data[o + 1] = q[1]!;
      im.data[o + 2] = q[2]!;
      im.data[o + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return c;
}

const PAINTERS = {
  /** The dusk sky: gold at the sea, coral, violet, night blue, long lit clouds. */
  sky: (N: Noise) =>
    paint(768, 384, (x, y) => {
      const h = (1 - y / 384 - 0.5) * 2;
      if (h < 0) return [70, 56, 92];
      const u = Math.abs(x / 768 - 0.75) * 4;
      const base = h < 0.09 ? mixc([255, 186, 112], [250, 132, 104], h / 0.09) : h < 0.26 ? mixc([250, 132, 104], [150, 84, 142], (h - 0.09) / 0.17) : mixc([150, 84, 142], [34, 38, 96], clamp((h - 0.26) / 0.42));
      const m = smooth(0.48, 0.7, fbm(N, x / 60, y / 7.5, 4)) * Math.exp(-((h - 0.2) ** 2) * 22);
      const q = mixc(base, mixc([255, 164, 118], [104, 62, 124], clamp(h * 3)), m * 0.75);
      const sunk = Math.exp(-(u * u) * 9 - h * h * 46);
      return [q[0]! + sunk * 90, q[1]! + sunk * 70, q[2]! + sunk * 30];
    }),
  /** Three metres of mown turf, a stripe every 0.75 m. */
  turf: (N: Noise) =>
    paint(512, 512, (x, y) => {
      const Z = (y / 512) * 3;
      const st = Math.floor(Z / 0.75) % 2;
      const k = 1 + (N(x * 0.9, y * 0.9) - 0.5) * 0.3 + (N(x * 0.45 + 99, y * 0.45) - 0.5) * 0.2;
      return st ? [66 * k, 150 * k, 62 * k] : [50 * k, 128 * k, 54 * k];
    }),
  deck: (N: Noise) => wood(N, [158, 132, 112], [108, 88, 80], 512, 7),
  bridge: (N: Noise) => wood(N, [214, 160, 104], [160, 110, 72], 256, 9),
  sand: (N: Noise) =>
    paint(256, 256, (px, py) => {
      const X = (px / 256) * 2 - 1;
      const Y = (py / 256) * 2 - 1;
      const rk = Math.sin(Y * 34 + N(X * 2.2 + 9, Y * 2.2) * 13 + X * 5) * 0.5 + 0.5;
      const k = 0.84 + rk * 0.2 + (N(px * 0.8, py * 0.8) - 0.5) * 0.16;
      return [246 * k, 214 * k, 160 * k];
    }),
  /** Ripples (a bump map), joined at its sides so the sea can repeat it. */
  ripple: (N: Noise) =>
    paint(256, 256, (x, y) => {
      const v = lerp(fbm(N, x / 15, y / 10, 3), fbm(N, (x - 256) / 15, y / 10, 3), x / 256) * 255;
      return [v, v, v];
    }),
  /** Steel brushed along its length (a roughness map). */
  brushed: (N: Noise) => {
    const r = rng(5);
    const row = Array.from({ length: 256 }, () => r());
    return paint(256, 256, (x, y) => {
      const v = 120 + (N(x / 45, y * 0.9) * 0.55 + row[y]! * 0.45) * 135;
      return [v, v, v];
    });
  },
  /** The ball's dimples (a bump map). */
  dimples: () =>
    paint(512, 256, (x, y) => {
      const row = Math.floor(y / 11);
      const ring = Math.max(0.2, Math.sin((((row + 0.5) * 11) / 256) * Math.PI));
      const st = 16 / ring;
      const k = x + ((row & 1) * 8) / ring;
      const e = Math.hypot(Math.abs((k % st) - st / 2) * ring, (y % 11) - 5.5);
      const v = e < 4 ? 120 + e * 20 : 220;
      return [v, v, v];
    }),
  spring: (N: Noise) =>
    paint(128, 128, (px, py) => {
      const g = 1 + (N(px * 0.9, py * 0.9) - 0.5) * 0.2;
      const ring = 0.5 + 0.5 * Math.sin((py / 128) * 26);
      return [lerp(120, 156, ring) * g, lerp(205, 226, ring) * g, lerp(70, 92, ring) * g];
    }),
} satisfies Record<string, (N: Noise) => HTMLCanvasElement>;

function wood(N: Noise, a: number[], b: number[], size: number, planks: number): HTMLCanvasElement {
  const s = 1024 / size;
  return paint(size, size, (x, y) => {
    const p = Math.floor((y / size) * planks);
    const e = ((y / size) * planks) % 1;
    const g = fbm(N, x * s * 0.012 + p * 31, y * s * 0.4, 3);
    const k = (0.82 + N(p * 7.3, 3) * 0.3) * (e < 0.035 || e > 0.965 ? 0.35 : 1);
    const c = mixc(a, b, clamp((g - 0.3) * 1.8));
    return [c[0]! * k, c[1]! * k, c[2]! * k];
  });
}

export type PierCanvases = { [K in keyof typeof PAINTERS]: HTMLCanvasElement };
let painted: Promise<PierCanvases> | null = null;
/** Paints the pier's textures once, one a task, so the round's intro never misses a frame for all of them together. */
export function pierCanvases(): Promise<PierCanvases> {
  painted ??= (async () => {
    const N = noise2(7);
    const out: Partial<PierCanvases> = {};
    for (const [name, fn] of Object.entries(PAINTERS) as [keyof PierCanvases, (n: Noise) => HTMLCanvasElement][]) {
      out[name] = fn(N);
      await new Promise((r) => setTimeout(r, 0));
    }
    return out as PierCanvases;
  })().catch((error) => {
    // A temporary canvas allocation failure must not poison the next round.
    painted = null;
    throw error;
  });
  return painted;
}

export function textureOf(c: HTMLCanvasElement, owned: Owned, o: { linear?: boolean; repeat?: [number, number] } = {}): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = o.linear ? NoColorSpace : SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...o.repeat);
  }
  owned.push(t);
  return t;
}
export function drawn(w: number, h: number, owned: Owned, draw: (g: CanvasRenderingContext2D) => void, o: Parameters<typeof textureOf>[2] = {}): CanvasTexture {
  const c = canvas(w, h);
  draw(c.getContext("2d")!);
  return textureOf(c, owned, o);
}
/** Upright stripes, a and b by turns. */
export const stripes = (a: string, b: string, n: number, owned: Owned): CanvasTexture =>
  drawn(256, 8, owned, (g) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? a : b;
      g.fillRect((i * 256) / n, 0, 256 / n + 1, 8);
    }
  });

/* ============================== Merged still parts ============================== */

const UP = new Vector3(0, 1, 0);
/** Gathers still geometry by material and adds it as one mesh a material: a whole pier in a dozen draws. */
export class Batch {
  private readonly parts = new Map<Material, { geos: BufferGeometry[]; cast: boolean }>();
  constructor(private readonly cast = true) {}
  add(g: BufferGeometry, m: Material, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]): this {
    return this.addM(g, m, new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale)));
  }
  addM(g: BufferGeometry, m: Material, matrix: Matrix4): this {
    const flat = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    for (const name of Object.keys(flat.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") flat.deleteAttribute(name);
    if (!flat.attributes["normal"]) flat.computeVertexNormals();
    if (!flat.attributes["uv"]) flat.setAttribute("uv", new Float32BufferAttribute(new Float32Array(flat.attributes["position"]!.count * 2), 2));
    flat.applyMatrix4(matrix);
    const part = this.parts.get(m) ?? { geos: [], cast: this.cast };
    part.geos.push(flat);
    this.parts.set(m, part);
    return this;
  }
  /** A round bar between two points. */
  rod(a: V3, b: V3, r: number, m: Material, seg = 8, r2 = r): this {
    const A = new Vector3(...a);
    const B = new Vector3(...b);
    const d = B.clone().sub(A);
    const q = new Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    return this.addM(new CylinderGeometry(r2, r, d.length(), seg), m, new Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
  }
  into(group: Object3D, owned: Owned): void {
    for (const [m, { geos, cast }] of this.parts) {
      const g = mergeGeometries(geos);
      for (const x of geos) x.dispose();
      if (!g) continue;
      owned.push(g);
      const mesh = new Mesh(g, m);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.parts.clear();
  }
}

/* ============================== Glows ============================== */

export interface Glow {
  at: V3;
  size: number;
  color: string;
  op: number;
}
/** A soft round light at each place, always facing the camera, in one draw. `gain` turns the whole set up or down. */
export function glows(list: readonly Glow[], owned: Owned, gain = { value: 1 }): Mesh {
  const quad = new PlaneGeometry(1, 1);
  const g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute("position", quad.attributes["position"]!);
  g.setAttribute("at", new InstancedBufferAttribute(new Float32Array(list.flatMap((q) => [...q.at, q.size])), 4));
  const c = new Color();
  g.setAttribute("tint", new InstancedBufferAttribute(new Float32Array(list.flatMap((q) => (c.set(q.color), [c.r, c.g, c.b, q.op]))), 4));
  g.instanceCount = list.length;
  const m = new ShaderMaterial({
    uniforms: { gain },
    vertexShader:
      "attribute vec4 at; attribute vec4 tint; varying vec2 v; varying vec4 t; void main(){ v = position.xy * 2.; t = tint; vec4 p = modelViewMatrix * vec4(at.xyz, 1.); p.xy += position.xy * at.w; gl_Position = projectionMatrix * p; }",
    fragmentShader:
      "uniform float gain; varying vec2 v; varying vec4 t; void main(){ float r = clamp(1. - length(v), 0., 1.); gl_FragColor = vec4(t.rgb * t.a * gain * pow(r, 2.6), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  owned.push(g, m);
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  return mesh;
}

/* ============================== Light to reflect ============================== */

/** An environment for reflections and soft fill: a vertical gradient with bright panels, prefiltered once. */
export function environment(renderer: WebGLRenderer, owned: Owned, top: string, mid: string, low: string, panels: { dir: V3; size: number; color: string; power: number }[]): Texture {
  const s = new Scene();
  const mine: Owned = [];
  const g = new SphereGeometry(50, 32, 20);
  const m = new ShaderMaterial({
    side: BackSide,
    uniforms: { a: { value: new Color(top) }, b: { value: new Color(mid) }, c: { value: new Color(low) } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader:
      "uniform vec3 a, b, c; varying vec3 p; void main(){ float y = p.y; vec3 q = y > 0. ? mix(b, a, pow(clamp(y, 0., 1.), .6)) : mix(b, c, pow(clamp(-y * 3., 0., 1.), .7)); gl_FragColor = vec4(q, 1.); }",
  });
  mine.push(g, m);
  s.add(new Mesh(g, m));
  for (const p of panels) {
    const pg = new CircleGeometry(p.size, 20);
    const pm = new MeshBasicMaterial({ color: new Color(p.color).multiplyScalar(p.power), side: DoubleSide });
    mine.push(pg, pm);
    const q = new Mesh(pg, pm);
    q.position.copy(new Vector3(...p.dir).normalize().multiplyScalar(40));
    q.lookAt(0, 0, 0);
    s.add(q);
  }
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(s, 0.02);
  pmrem.dispose();
  for (const x of mine) x.dispose();
  owned.push(target);
  return target.texture;
}
/** The dusk over the sea, for the world. */
export const duskEnvironment = (r: WebGLRenderer, owned: Owned): Texture =>
  environment(r, owned, "#4a4f9e", "#ff9f74", "#5a4a58", [
    { dir: [0.35, 0.16, -1], size: 7, color: "#ffc07a", power: 20 },
    { dir: [-0.7, 0.9, 0.6], size: 12, color: "#c7ccff", power: 3.6 },
  ]);
/** A small neutral light room with one warm wall, for the two things held up to the camera: the ball and the club. */
export const roomEnvironment = (r: WebGLRenderer, owned: Owned): Texture =>
  environment(r, owned, "#eef1f7", "#b4b7c1", "#5f6672", [
    { dir: [-0.5, 0.8, 0.5], size: 15, color: "#ffffff", power: 2.4 },
    { dir: [0.5, 0.35, -1], size: 9, color: "#ffc79a", power: 3 },
    { dir: [0.9, 0.25, 0.5], size: 5, color: "#1c2030", power: 1 },
  ]);

/* ============================== The shared paints ============================== */

export interface Paints {
  turf: MeshStandardMaterial;
  bed: MeshStandardMaterial;
  cream: MeshStandardMaterial;
  red: MeshStandardMaterial;
  navy: MeshStandardMaterial;
  brass: MeshStandardMaterial;
  iron: MeshStandardMaterial;
  steel: MeshStandardMaterial;
  white: MeshStandardMaterial;
  copper: MeshStandardMaterial;
  dark: MeshStandardMaterial;
  sand: MeshStandardMaterial;
  sandLip: MeshStandardMaterial;
  water: MeshStandardMaterial;
  stoneA: MeshStandardMaterial;
  stoneB: MeshStandardMaterial;
  rock: MeshStandardMaterial;
  leaf: MeshStandardMaterial;
  pot: MeshStandardMaterial;
  deck: MeshStandardMaterial;
  bridge: MeshStandardMaterial;
  spring: MeshStandardMaterial;
  tower: MeshStandardMaterial;
  towerNavy: MeshStandardMaterial;
  ribbon: MeshStandardMaterial;
  sailRed: MeshStandardMaterial;
  sailNavy: MeshStandardMaterial;
  /** Lit things: they glow whatever the light. */
  globe: MeshBasicMaterial;
  bulb: MeshBasicMaterial;
  window: MeshBasicMaterial;
}
export function paints(c: PierCanvases, owned: Owned): Paints {
  const std = (color: string, roughness: number, metalness = 0, extra: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) => {
    const m = new MeshStandardMaterial({ color, roughness, metalness, ...extra });
    owned.push(m);
    return m;
  };
  const lit = (color: string, k: number) => {
    const m = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k) });
    owned.push(m);
    return m;
  };
  const sandT = textureOf(c.sand, owned, { repeat: [0.7, 0.7] });
  const ripple = textureOf(c.ripple, owned, { linear: true, repeat: [1, 1] });
  return {
    turf: std("#fff", 0.9, 0, { map: textureOf(c.turf, owned, { repeat: [1 / 3, 1 / 3] }), envMapIntensity: 0.55 }),
    bed: std("#2c1c16", 0.95),
    cream: std("#f3e7d2", 0.4, 0, { side: DoubleSide }),
    red: std("#c0344a", 0.42),
    navy: std("#2b4f9e", 0.5),
    brass: std("#d9a441", 0.28, 0.85),
    iron: std("#1d2a4d", 0.35, 0.6),
    steel: std("#dfe6f2", 0.2, 0.95),
    white: std("#f7f3ea", 0.3),
    copper: std("#2f8f86", 0.36, 0.35),
    dark: std("#0a0d14", 0.9),
    sand: std("#fff", 0.96, 0, { map: sandT, bumpMap: sandT, bumpScale: 2, side: DoubleSide, envMapIntensity: 0.6 }),
    sandLip: std("#3f8f3c", 0.9),
    water: std("#1c6f9e", 0.07, 0.15, { bumpMap: ripple, bumpScale: 4, envMapIntensity: 1.3 }),
    stoneA: std("#d9cdbd", 0.75),
    stoneB: std("#c3b4a6", 0.8),
    rock: std("#c3b4a6", 0.85, 0, { flatShading: true }),
    leaf: std("#2f6b34", 0.85, 0, { flatShading: true }),
    pot: std("#f3e7d2", 0.5),
    deck: std("#fff", 0.78, 0, { map: textureOf(c.deck, owned, { repeat: [6, 8] }), envMapIntensity: 0.55 }),
    bridge: std("#fff", 0.65, 0, { map: textureOf(c.bridge, owned, { repeat: [1, 1] }), side: DoubleSide }),
    spring: std("#fff", 0.6, 0, { map: textureOf(c.spring, owned), envMapIntensity: 0.6 }),
    tower: std("#fff", 0.5, 0, { map: stripes("#c0344a", "#f6ecd9", 24, owned) }),
    towerNavy: std("#fff", 0.5, 0, { map: stripes("#2b4f9e", "#f6ecd9", 24, owned) }),
    ribbon: std("#fff", 0.85, 0, { map: textureOf(c.turf, owned, { repeat: [1 / 3, 1 / 3] }), side: DoubleSide, envMapIntensity: 0.6 }),
    sailRed: std("#c0344a", 0.8, 0, { side: DoubleSide }),
    sailNavy: std("#2b4f9e", 0.8, 0, { side: DoubleSide }),
    globe: lit("#ffe2ae", 1.5),
    bulb: lit("#ffdf9e", 1.5),
    window: lit("#ffcf87", 1.4),
  };
}

/* ============================== The pier ============================== */

/** A string of bulbs sagging from a to b. */
export function bulbString(b: Batch, p: Paints, a: V3, e: V3, n: number, sag: number, out: Glow[]): void {
  const at = (t: number): V3 => [lerp(a[0], e[0], t), lerp(a[1], e[1], t) - Math.sin(Math.PI * t) * sag, lerp(a[2], e[2], t)];
  b.add(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new Vector3(...at(i / 12)))), 24, 0.012, 4), p.iron);
  for (let i = 0; i < n; i++) {
    const q = at((i + 0.5) / n);
    const spot: V3 = [q[0], q[1] - 0.06, q[2]];
    b.add(new SphereGeometry(0.052, 8, 6), p.bulb, spot);
    out.push({ at: spot, size: 0.42, color: "#ffb968", op: 0.5 });
  }
}

/** A lamp post with its globe. */
export function lampPost(b: Batch, p: Paints, x: number, z: number, h: number, out: Glow[]): void {
  b.rod([x, 0, z], [x, h, z], 0.055, p.iron, 10, 0.04)
    .add(new CylinderGeometry(0.12, 0.16, 0.3, 12), p.iron, [x, 0.05, z])
    .add(new SphereGeometry(0.2, 18, 12), p.globe, [x, h + 0.2, z]);
  out.push({ at: [x, h + 0.2, z], size: 2.1, color: "#ffc47a", op: 0.55 });
}

/**
 * The world round every hole, in the mockup's own frame: x across, −z out to sea, the hole's far kerb at z = −9.1. The
 * view stands it on the hole in play.
 */
export function buildPier(c: PierCanvases, p: Paints, owned: Owned, gain: { value: number }): Group {
  const world = new Group();
  const sky = new Mesh(new SphereGeometry(700, 48, 24), new MeshBasicMaterial({ map: textureOf(c.sky, owned), side: BackSide, fog: false, depthWrite: false, toneMapped: false }));
  sky.rotation.y = Math.PI;
  sky.renderOrder = -10;
  world.add(sky);
  const seaT = textureOf(c.ripple, owned, { linear: true, repeat: [120, 120] });
  const sea = new Mesh(new PlaneGeometry(1400, 1400), new MeshStandardMaterial({ color: "#27406f", roughness: 0.18, metalness: 0.1, bumpMap: seaT, bumpScale: 5, envMapIntensity: 1.15 }));
  sea.position.set(0, -3.2, -300);
  sea.rotation.x = -Math.PI / 2;
  world.add(sea);
  const path = new Mesh(
    new PlaneGeometry(26, 260),
    new MeshBasicMaterial({
      map: drawn(64, 256, owned, (g) => {
        const q = rng(8);
        for (let i = 0; i < 1000; i++) {
          const y = Math.pow(q(), 0.8) * 256;
          const w = 3 + q() * 13 * (0.4 + y / 256);
          g.fillStyle = `rgba(255,205,150,${(0.1 + q() * 0.4).toFixed(3)})`;
          g.fillRect(32 + (q() + q() - 1) * 23 - w / 2, y, w, 1);
        }
      }),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      opacity: 0.5,
      fog: false,
    }),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(26, -3.1, -150);
  world.add(path);
  const deck = new Mesh(new BoxGeometry(17, 0.3, 27), p.deck);
  deck.position.set(0, -0.27, -3);
  deck.receiveShadow = true;
  world.add(deck);
  // The rail round it.
  const near = new Batch(false);
  const zr = -15.6;
  for (let x = -8.2; x <= 8.21; x += 2.05) near.rod([x, -0.1, zr], [x, 1.0, zr], 0.06, p.white, 8).add(new SphereGeometry(0.09, 10, 8), p.white, [x, 1.05, zr]);
  for (const y of [0.32, 0.64, 0.95]) near.rod([-8.3, y, zr], [8.3, y, zr], 0.03, p.white, 6);
  for (const sx of [-1, 1]) {
    for (let z = zr; z < 9; z += 2.05) near.rod([sx * 8.3, -0.1, z], [sx * 8.3, 1.0, z], 0.06, p.white, 8);
    for (const y of [0.32, 0.64, 0.95]) near.rod([sx * 8.3, y, zr], [sx * 8.3, y, 8.9], 0.03, p.white, 6);
  }
  near.into(world, owned);
  // The big wheel at the pier's end, and the striped halls beside it.
  const far = new Batch(false);
  const lights: Glow[] = [];
  const std = (color: string, r: number, m = 0) => {
    const x = new MeshStandardMaterial({ color, roughness: r, metalness: m });
    owned.push(x);
    return x;
  };
  const wm = std("#e9e4f2", 0.35, 0.4);
  const RW = 11;
  const W: V3 = [-9, 9.5, -46];
  const wheel = new Matrix4().compose(new Vector3(...W), new Quaternion().setFromEuler(new Euler(0, 0.42, 0)), new Vector3(1, 1, 1));
  const on = (g: BufferGeometry, m: Material, at: V3, rot: V3 = [0, 0, 0]) => far.addM(g, m, new Matrix4().multiplyMatrices(wheel, new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(1, 1, 1))));
  const place = (q: V3): V3 => new Vector3(...q).applyMatrix4(wheel).toArray() as V3;
  const bar = (a: V3, b: V3, r: number, m: Material, seg: number) => far.rod(place(a), place(b), r, m, seg);
  for (const z of [-0.7, 0.7]) {
    for (const r of [RW, RW * 0.86]) on(new TorusGeometry(r, 0.09, 5, 56), wm, [0, 0, z]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      bar([0, 0, z * 0.5], [Math.cos(a) * RW, Math.sin(a) * RW, z], 0.045, wm, 4);
    }
  }
  const cabs = ["#c8324a", "#2c56b8", "#e2aa3e", "#2a9d8f"].map((x) => std(x, 0.35, 0.1));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + 0.1;
    const x = Math.cos(a) * RW;
    const y = Math.sin(a) * RW;
    on(new CapsuleGeometry(0.62, 0.55, 4, 12), cabs[i % 4]!, [x, y - 1, 0], [0, 0, Math.PI / 2]);
    bar([x, y, -0.7], [x, y, 0.7], 0.06, wm, 5);
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 6.283;
    const q = place([Math.cos(a) * RW, Math.sin(a) * RW, 0.87]);
    far.add(new SphereGeometry(0.15, 6, 4), p.bulb, q);
    lights.push({ at: q, size: 1.5, color: i % 2 ? "#ffd486" : "#fff2d6", op: 0.5 });
  }
  for (const sx of [-1, 1]) for (const z of [-1.3, 1.3]) bar([0, 0, z], [sx * 5.4, -RW - 2.6, z * 1.6], 0.2, wm, 8);
  on(new CylinderGeometry(0.9, 0.9, 1.8, 20), p.brass, [0, 0, 0], [Math.PI / 2, 0, 0]);
  far.add(new BoxGeometry(60, 0.6, 16), std("#7a5344", 0.85), [W[0] + 8, -1.6, W[2]]);
  for (const [x, z, h, r, tint] of [
    [12, -44, 3.4, 4.4, "#c23a4d"],
    [23, -48, 4.2, 5.2, "#2b4f9e"],
  ] as const) {
    const roof = new MeshStandardMaterial({ map: stripes(tint, "#f3e8d8", 16, owned), roughness: 0.6 });
    owned.push(roof);
    far.add(new CylinderGeometry(r, r, h, 24, 1, true), p.cream, [x, h / 2 - 1.3, z])
      .add(new ConeGeometry(r * 1.18, 3.4, 24, 1), roof, [x, h + 0.4, z])
      .add(new SphereGeometry(0.3, 10, 8), p.brass, [x, h + 2.2, z]);
    for (let i = 0; i < 26; i++) {
      const q = (i / 26) * 6.283;
      lights.push({ at: [x + Math.cos(q) * r * 1.18, h - 1.35, z + Math.sin(q) * r * 1.18], size: 1, color: "#ffcb82", op: 0.7 });
    }
  }
  far.into(world, owned);
  world.add(glows(lights, owned, gain));
  return world;
}

/** Five lanterns strung over the far end, one lit for each hole finished. */
export class Lanterns {
  readonly group = new Group();
  private readonly lamps: Mesh[] = [];
  private readonly halo: Mesh[] = [];
  private readonly lit: MeshBasicMaterial;
  private readonly unlit: MeshStandardMaterial;
  private shown = -1;
  constructor(p: Paints, owned: Owned, gain: { value: number }) {
    const map = drawn(16, 128, owned, (g) => {
      const q = g.createLinearGradient(0, 0, 0, 128);
      for (const [at, tint] of [[0, "#d9702a"], [0.3, "#ffb347"], [0.55, "#ffe2a0"], [0.75, "#ffb347"], [1, "#c9601f"]] as const) q.addColorStop(at, tint);
      g.fillStyle = q;
      g.fillRect(0, 0, 16, 128);
      g.fillStyle = "rgba(150,62,20,.4)";
      for (let i = 0; i < 11; i++) g.fillRect(0, 9 + i * 11, 16, 1.5);
    });
    this.lit = new MeshBasicMaterial({ map, color: new Color(1.25, 1.25, 1.25), fog: false });
    this.unlit = new MeshStandardMaterial({ color: "#d9c3b4", emissive: "#5a3f4a", emissiveIntensity: 0.35, roughness: 0.8 });
    const ball = new SphereGeometry(0.25, 20, 14);
    owned.push(this.lit, this.unlit, ball);
    const caps = new Batch(false);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 1.12;
      const y = -0.62 + Math.abs(i - 2) * 0.16;
      const l = new Mesh(ball, this.unlit);
      l.position.set(x, y, 0);
      l.scale.y = 1.12;
      this.lamps.push(l);
      this.group.add(l);
      for (const q of [-1, 1]) caps.add(new CylinderGeometry(0.09, 0.09, 0.05, 12), p.brass, [x, y + q * 0.28, 0]);
      const h = glows([{ at: [x, y, 0.1], size: 1.7, color: "#ffa53a", op: 0.6 }], owned, gain);
      h.visible = false;
      this.halo.push(h);
      this.group.add(h);
    }
    // The line they hang on.
    caps.add(new TubeGeometry(new CatmullRomCurve3([-3.4, -2.24, -1.12, 0, 1.12, 2.24, 3.4].map((x) => new Vector3(x, -0.3 + (Math.abs(x) / 1.12) * 0.16, 0))), 24, 0.012, 4), p.iron);
    caps.into(this.group, owned);
  }
  set(n: number): void {
    if (n === this.shown) return;
    this.shown = n;
    this.lamps.forEach((l, i) => {
      l.material = i < n ? this.lit : this.unlit;
      this.halo[i]!.visible = i < n;
    });
  }
}

/* ============================== The club ============================== */

/** A machined block: a drawn outline with flat faces, a wall and polished round edges. */
function milled(o: Shape, depth: number, r: number): BufferGeometry {
  const raw = o.getSpacedPoints(120).slice(0, -1);
  const n = raw.length;
  const way = ShapeUtils.area(raw) > 0 ? 1 : -1;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  const rows: [number, number, number, number][] = [];
  const STEPS = 4;
  for (const [base, s] of [[0, -1], [depth, 1]] as const)
    for (let k = 0; k <= STEPS; k++) {
      const a = ((s < 0 ? 1 - k / STEPS : k / STEPS) * Math.PI) / 2;
      rows.push([Math.cos(a) * r, base + s * Math.sin(a) * r, Math.cos(a), s * Math.sin(a)]);
    }
  for (const [out, z, c, d] of rows)
    for (let i = 0; i <= n; i++) {
      const p = raw[i % n]!;
      const e = raw[(i + 1) % n]!.clone().sub(raw[(i + n - 1) % n]!).normalize();
      const x = e.y * way;
      const y = -e.x * way;
      pos.push(p.x + x * out, p.y + y * out, z);
      nor.push(x * c, y * c, d);
      uv.push(p.x * 3, z * 7);
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + n + 1;
      if (way > 0) ix.push(a, a + 1, b, a + 1, b + 1, b);
      else ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const tri = ShapeUtils.triangulateShape(raw as Vector2[], []) as [number, number, number][];
  for (const [z, up] of [[-r, -1], [depth + r, 1]] as const) {
    const at = pos.length / 3;
    for (const p of raw) {
      pos.push(p.x, p.y, z);
      nor.push(0, 0, up);
      uv.push(p.x * 3, p.y * 7);
    }
    for (const [a, b, c] of tri) ix.push(at + a, ...(up * way > 0 ? [at + b, at + c] : [at + c, at + b]));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}

/** How far the club's face stands ahead of its own origin (m): the putter's front edge, the wedge's leading edge. */
export const CLUB_FACE = 0.043;
const PIPS = 8;

/**
 * The putter or the wedge, its face square to −z, its shaft leaning away to the player's right. The head's top carries
 * the strokes left to par as small lamps.
 */
export class Club {
  readonly group = new Group();
  private readonly on: Mesh[] = [];
  private readonly off: Mesh[] = [];
  private readonly halo: Mesh[] = [];
  private key = "";
  constructor(private readonly chip: boolean, c: PierCanvases, room: Texture | null, owned: Owned) {
    const G = this.group;
    const metal = (color: string, roughness: number, metalness: number, k: number, extra: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) => {
      const m = new MeshStandardMaterial({ color, roughness, metalness, envMap: room, envMapIntensity: k, ...extra });
      owned.push(m);
      return m;
    };
    const head = metal(chip ? "#8f96a3" : "#cfd5e0", chip ? 0.5 : 0.46, room ? 1 : 0.3, 0.95, { side: DoubleSide, roughnessMap: textureOf(c.brushed, owned, { linear: true, repeat: [1, 1] }) });
    const steel = metal("#d5dbe6", 0.13, room ? 1 : 0.3, 1);
    const brass = metal("#d9a441", 0.25, room ? 1 : 0.4, 1);
    const grip = metal("#15181f", 0.78, 0, 0.55);
    const seamM = metal("#4a515f", 0.7, 0, 0.6);
    const dark = metal("#14224e", 0.3, 0.3, 0.6);
    const own = <T extends BufferGeometry>(g: T): T => (owned.push(g), g);
    const add = (g: BufferGeometry, m: Material, to: Object3D = G) => {
      const x = new Mesh(own(g), m);
      x.castShadow = true;
      to.add(x);
      return x;
    };
    if (chip) {
      const f = new Shape();
      f.moveTo(-0.15, 0);
      f.lineTo(0.11, -0.005);
      f.quadraticCurveTo(0.165, 0, 0.165, 0.06);
      f.quadraticCurveTo(0.16, 0.145, 0.08, 0.142);
      f.quadraticCurveTo(-0.035, 0.128, -0.13, 0.075);
      f.quadraticCurveTo(-0.16, 0.05, -0.15, 0);
      const blade = new Group();
      add(milled(f, 0.022, 0.007), head, blade);
      for (let i = 0; i < 6; i++) add(new BoxGeometry(0.17, 0.0035, 0.003), dark, blade).position.set(0.03, 0.022 + i * 0.016, -0.0078);
      blade.rotation.x = 0.82;
      G.add(blade);
    } else {
      const w = 0.31;
      const o = new Shape();
      o.moveTo(-w / 2, -0.035);
      o.lineTo(w / 2, -0.035);
      o.lineTo(w / 2, 0.012);
      o.quadraticCurveTo(w / 2 - 0.01, 0.075, 0, 0.082);
      o.quadraticCurveTo(-w / 2 + 0.01, 0.075, -w / 2, 0.012);
      o.closePath();
      const h = add(milled(o, 0.05, 0.008), head);
      h.position.y = 0.058;
      h.rotation.x = Math.PI / 2;
      add(new BoxGeometry(w * 0.8, 0.004, 0.03), dark).position.set(0, 0.0665, -0.012);
    }
    // The shaft, the brass rings and the rubber grip with its spiral seam.
    const a: V3 = chip ? [0.13, 0.05, 0.02] : [0.115, 0.06, 0.03];
    const e: V3 = [0.62, 1.02, 0.62];
    const at = (t: number): V3 => [lerp(a[0], e[0], t), lerp(a[1], e[1], t), lerp(a[2], e[2], t)];
    const b = new Batch();
    b.rod(a, at(0.075), 0.0115, steel, 16, 0.0095)
      .rod(at(0.07), at(0.082), 0.0112, brass, 16)
      .rod(at(0.08), at(0.4), 0.0068, steel, 16, 0.0076)
      .rod(at(0.262), at(0.274), 0.0125, brass, 16)
      .rod(at(0.272), at(1.02), 0.0125, grip, 20, 0.024);
    const axis = new Vector3(...at(1)).sub(new Vector3(...at(0))).normalize();
    const u = new Vector3(0, 1, 0).cross(axis).normalize();
    const v = axis.clone().cross(u);
    const seam: Vector3[] = [];
    for (let i = 0; i <= 300; i++) {
      const t = i / 300;
      const r = lerp(0.0126, 0.0238, t);
      const q = t * Math.PI * 2 * 26;
      seam.push(new Vector3(...at(lerp(0.276, 1, t))).addScaledVector(u, Math.cos(q) * r).addScaledVector(v, Math.sin(q) * r));
    }
    b.add(new TubeGeometry(new CatmullRomCurve3(seam), 420, 0.0011, 3), seamM);
    b.into(G, owned);
    const pip = own(new CylinderGeometry(0.0125, 0.0125, 0.006, 14));
    const lamp = new MeshBasicMaterial({ color: new Color("#fff0c4").multiplyScalar(1.5) });
    const out = metal("#050a1c", 0.4, 0, 0.4);
    owned.push(lamp);
    for (let i = 0; i < PIPS; i++) {
      for (const [list, m] of [[this.on, lamp], [this.off, out]] as const) {
        const x = new Mesh(pip, m);
        list.push(x);
        G.add(x);
      }
      const h = glows([{ at: [0, 0, 0], size: 0.06, color: "#ffca86", op: 0.3 }], owned);
      this.halo.push(h);
      G.add(h);
    }
  }
  /** `left` lamps lit of `of`. */
  lamps(left: number, of: number): void {
    const n = Math.min(PIPS, of);
    const key = `${left}/${n}`;
    if (key === this.key) return;
    this.key = key;
    for (let i = 0; i < PIPS; i++) {
      const lit = i < n && i < left;
      this.on[i]!.visible = lit;
      this.off[i]!.visible = i < n && !lit;
      this.halo[i]!.visible = lit && !this.chip;
      const x = (i - (n - 1) / 2) * 0.052;
      const at: V3 = this.chip ? [x * 0.8, 0.123, 0.128] : [x, 0.069, -0.012];
      this.on[i]!.position.set(...at);
      this.off[i]!.position.set(...at);
      this.halo[i]!.position.set(at[0], at[1] + 0.012, at[2]);
    }
  }
}

/* ============================== The aim ============================== */

/**
 * Power, at the ball: a ring on the turf that fills from behind the ball towards its notch as you pull back, white, then
 * gold, then orange. One flat quad.
 */
export class PowerRing {
  readonly mesh: Mesh;
  private readonly p = { value: 0 };
  constructor(owned: Owned) {
    const g = new PlaneGeometry(1, 1);
    const m = new ShaderMaterial({
      uniforms: { p: this.p },
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      // v is in metres round the ball, +y towards the shot: the ring's radius is 0.23, its band 0.05.
      fragmentShader: `uniform float p; varying vec2 v;
float band(float d, float w, float a){ return 1. - smoothstep(w - a, w + a, abs(d)); }
void main(){
  float r = length(v), a = fwidth(r) * .75 + .0004, back = abs(atan(v.x, -v.y));
  float shade = band(r - .23, .036, a) * .3, base = band(r - .23, .025, a) * (1. - smoothstep(2.70 - .02, 2.70 + .02, back)) * .24;
  float fill = band(r - .23, .025, a) * (1. - smoothstep(2.70 * p - .015, 2.70 * p + .015, back)) * step(.002, p);
  vec2 q = vec2(abs(v.x), v.y - .31); float tri = (1. - smoothstep(-a, a, q.x - .095 * (1. - q.y / .19))) * smoothstep(-a, a, q.y);
  vec3 hot = p > .85 ? vec3(1., .19, .07) : p > .55 ? vec3(1., .64, .13) : vec3(1.);
  float white = max(base, tri);
  vec3 c = mix(vec3(1.), hot, fill); float al = max(max(white, fill), shade);
  if (al < .004) discard;
  gl_FragColor = vec4(mix(vec3(.001, .002, .004), c, clamp(max(white, fill) / al, 0., 1.)), al);
  #include <colorspace_fragment>
}`,
    });
    owned.push(g, m);
    this.mesh = new Mesh(g, m);
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 5;
    this.mesh.frustumCulled = false;
  }
  set(at: V3, dx: number, dz: number, power: number): void {
    this.mesh.position.set(at[0], 0.012, at[2]);
    this.mesh.rotation.set(-Math.PI / 2, Math.atan2(-dx, -dz), 0);
    this.p.value = power;
  }
}

/** A ribbon lying along points, fading out along its length: the short aim line and the strokes already played. */
export class Ribbon {
  readonly mesh: Mesh;
  private readonly pos: BufferAttribute;
  private readonly col: BufferAttribute;
  constructor(private readonly max: number, owned: Owned, private readonly fade: boolean, private readonly alpha: number, order: number) {
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(max * 6), 3);
    this.col = new BufferAttribute(new Float32Array(max * 8).fill(1), 4);
    g.setAttribute("position", this.pos);
    g.setAttribute("color", this.col);
    const ix: number[] = [];
    for (let i = 1; i < max; i++) {
      const a = i * 2;
      ix.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
    g.setIndex(ix);
    const m = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false, toneMapped: false });
    owned.push(g, m);
    this.mesh = new Mesh(g, m);
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  /** `cuts`: a gap before each of these points (the ball went underground or round the loop there). */
  set(pts: readonly (readonly [number, number, number])[], w0: number, w1: number, cuts?: ReadonlySet<number>): void {
    const n = Math.min(this.max, pts.length);
    this.mesh.visible = n > 1;
    if (n < 2) return;
    for (let i = 0; i < n; i++) {
      const p = pts[i]!;
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(n - 1, i + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      const t = i / (n - 1);
      const w = lerp(w0, w1, t);
      const nx = (-(b[2] - a[2]) / l) * w;
      const nz = ((b[0] - a[0]) / l) * w;
      this.pos.setXYZ(i * 2, p[0] - nx, p[1], p[2] - nz);
      this.pos.setXYZ(i * 2 + 1, p[0] + nx, p[1], p[2] + nz);
      const k = cuts?.has(i) || cuts?.has(i + 1) ? 0 : this.alpha * (this.fade ? 1 - smooth(0.35, 1, t) : 1);
      this.col.setW(i * 2, k);
      this.col.setW(i * 2 + 1, k);
    }
    this.pos.needsUpdate = true;
    this.col.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, (n - 1) * 6);
  }
}

/* ============================== The cut pile ============================== */

/**
 * The turf's blades where the camera is close enough to see them: one fixed patch laid ahead of and behind the ball,
 * coloured by the mown stripe it stands on, and none where the hole's mask says it isn't turf.
 */
export class Pile {
  readonly mesh: InstancedMesh;
  private readonly uniforms = { mask: { value: null as Texture | null }, box: { value: [0, 0, 1, 1] as number[] } };
  constructor(n: number, owned: Owned) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.1, 1, 0.4], 3));
    g.setAttribute("normal", new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    const m = new MeshStandardMaterial({ color: "#fff", roughness: 0.9, envMapIntensity: 0.55, side: DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms["mask"] = this.uniforms.mask;
      s.uniforms["box"] = this.uniforms.box;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D mask; uniform vec4 box; varying float stripe;")
        .replace(
          "#include <begin_vertex>",
          "vec3 transformed = position;\n vec4 root = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);\n vec2 on = (root.xz - box.xy) / box.zw;\n transformed *= (on.x < 0. || on.y < 0. || on.x > 1. || on.y > 1.) ? 0. : step(.5, texture2D(mask, vec2(on.x, 1. - on.y)).r);\n stripe = mod(floor(root.z / .75), 2.);",
        )
        // Every blade is lit as the turf it stands on, from either face.
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);")
        .replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float stripe;")
        .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(vec3(.05, .29, .05), vec3(.072, .385, .062), stripe);")
        .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;");
    };
    owned.push(g, m);
    this.mesh = new InstancedMesh(g, m, n);
    const r = rng(21);
    const M = new Matrix4();
    const q = new Quaternion();
    const e = new Euler();
    const c = new Color();
    for (let i = 0; i < n; i++) {
      const d = -0.95 + 3.6 * Math.pow(r(), 1.5);
      const side = (r() * 2 - 1) * (0.34 + (d + 0.95) * 0.32);
      e.set((r() - 0.5) * 0.7, r() * 6.283, (r() - 0.5) * 0.7);
      this.mesh.setMatrixAt(i, M.compose(new Vector3(side, 0, -d), q.setFromEuler(e), new Vector3(0.0052, (0.007 + r() * 0.009) * smooth(2.65, 1.4, d) + 0.001, 0.012)));
      const k = lerp(1, 0.86 + r() * 0.4, smooth(2.7, 1.2, d));
      this.mesh.setColorAt(i, c.setRGB(k, k, k));
    }
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  /** The turf mask (red ≥ half is turf) over a box of the scene. */
  on(mask: Texture, x: number, z: number, w: number, h: number): void {
    this.uniforms.mask.value = mask;
    this.uniforms.box.value = [x, z, w, h];
  }
  stand(x: number, z: number, dx: number, dz: number): void {
    this.mesh.position.set(x, 0, z);
    this.mesh.rotation.y = Math.atan2(-dx, -dz);
  }
}

/** Absorbing turf: deep, dark and shaggy, so you can see it swallow a ball. */
export function plush(x: number, z: number, r: number, owned: Owned): InstancedMesh {
  const R = rng(5);
  const n = Math.round(20000 * r * r);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.36, 0.6, 0.12, -0.5, 0, 0, 0.36, 0.6, 0.12, 0.1, 1, 0.5], 3));
  g.setAttribute("normal", new Float32BufferAttribute(Array(6).fill([0, 0.9, 0.3]).flat() as number[], 3));
  const m = new MeshStandardMaterial({ color: "#fff", roughness: 0.75, envMapIntensity: 0.5, side: DoubleSide });
  owned.push(g, m);
  const im = new InstancedMesh(g, m, n);
  const M = new Matrix4();
  const q = new Quaternion();
  const e = new Euler();
  const c = new Color();
  for (let i = 0; i < n; i++) {
    const d = Math.sqrt(R()) * 0.96;
    const t = R() * 6.283;
    e.set((R() - 0.5) * 0.5, R() * 6.283, (R() - 0.5) * 0.5);
    im.setMatrixAt(i, M.compose(new Vector3(x + Math.cos(t) * d * r, 0, z + Math.sin(t) * d * r), q.setFromEuler(e), new Vector3(0.013, (0.055 + R() * 0.05) * (1 - 0.45 * smooth(0.8, 1, d)), 0.05)));
    const k = 0.55 + R() * 0.7;
    im.setColorAt(i, c.setRGB(0.012 * k, 0.17 * k, 0.05 * k));
  }
  im.receiveShadow = true;
  return im;
}

/* ============================== Under and over things ============================== */

/** A soft dark patch under something standing on the ground. */
export function contact(owned: Owned, op: number): Mesh {
  const map = drawn(
    64,
    64,
    owned,
    (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (let i = 0; i <= 12; i++) {
        const v = Math.round(255 * Math.pow(1 - i / 12, 1.7));
        r.addColorStop(i / 12, `rgb(${v},${v},${v})`);
      }
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    },
    { linear: true },
  );
  const g = new PlaneGeometry(1.35, 1.35);
  const m = new MeshBasicMaterial({ alphaMap: map, color: "#000", transparent: true, opacity: op, depthWrite: false, fog: false });
  owned.push(g, m);
  const x = new Mesh(g, m);
  x.rotation.order = "YXZ";
  x.rotation.x = -Math.PI / 2;
  x.renderOrder = 2;
  return x;
}

/**
 * The evening going out at a loss: the whole picture darkens but for a soft pool of light on the cup. One quad over the
 * frame; `k` 0 to 1, the pool's middle in the picture's own 0 to 1.
 */
export class Dusk {
  readonly mesh: Mesh;
  private readonly u = { k: { value: 0 }, at: { value: new Vector2(0.5, 0.6) }, aspect: { value: 0.5 } };
  constructor(owned: Owned) {
    const g = new PlaneGeometry(2, 2);
    const m = new ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader:
        "uniform float k, aspect; uniform vec2 at; varying vec2 v; void main(){ vec2 d = vec2((v.x - at.x) * aspect, (v.y - at.y) * (v.y > at.y ? 1.6 : 1.)); float pool = exp(-dot(d, d) * 17.); gl_FragColor = vec4(.018, .016, .05, k * mix(.62, .06, pool)); }",
    });
    owned.push(g, m);
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 60;
    this.mesh.visible = false;
  }
  set(k: number, x: number, y: number, aspect: number): void {
    this.mesh.visible = k > 0.004;
    this.u.k.value = k;
    this.u.at.value.set(x, 1 - y);
    this.u.aspect.value = aspect;
  }
}

/** The win's light: a gold ring running out across the green and two soft beams resting on the cup. */
export class Ripple {
  readonly group = new Group();
  private readonly u = { r: { value: 0 }, k: { value: 0 } };
  private readonly beams: MeshBasicMaterial;
  constructor(owned: Owned) {
    const g = new PlaneGeometry(9, 9);
    const m = new ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader:
        "uniform float r, k; varying vec2 v; void main(){ float d = length(v), e = d - r; float line = exp(-e * e * 900.) + .45 * exp(-(e + .13) * (e + .13) * 1600.) + .3 * exp(-e * e * 40.); float pool = .8 * exp(-d * d * 1.7) * smoothstep(.1, .3, d); float a = clamp((line * .8 + pool) * k, 0., .9); gl_FragColor = vec4(mix(vec3(.96, .74, .3), vec3(1., .9, .58), clamp(line - .55, 0., 1.)), a); }",
    });
    owned.push(g, m);
    const ring = new Mesh(g, m);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    ring.renderOrder = 6;
    ring.frustumCulled = false;
    // Two shafts of light lying down the green towards the player.
    const pos: number[] = [];
    const uv: number[] = [];
    for (const [ax, bx, cx] of [[-0.42, -0.75, 0.05], [0.42, 0.15, 1.15]] as const) {
      pos.push(ax - 0.03, 0, -0.5, bx, 0, 2.3, ax + 0.03, 0, -0.5, ax + 0.03, 0, -0.5, bx, 0, 2.3, cx, 0, 2.3);
      uv.push(0.5, 1, 0.5, 0, 0.5, 1, 0.5, 1, 0.5, 0, 0.5, 0);
    }
    const bg = new BufferGeometry();
    bg.setAttribute("position", new Float32BufferAttribute(pos, 3));
    bg.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    const map = drawn(4, 64, owned, (q) => {
      const l = q.createLinearGradient(0, 0, 0, 64);
      l.addColorStop(0, "rgba(255,230,150,.95)");
      l.addColorStop(0.6, "rgba(255,222,140,.5)");
      l.addColorStop(1, "rgba(255,214,120,0)");
      q.fillStyle = l;
      q.fillRect(0, 0, 4, 64);
    });
    this.beams = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide, opacity: 0, fog: false, toneMapped: false });
    owned.push(bg, this.beams);
    this.group.add(ring);
    const shafts = new Mesh(bg, this.beams);
    shafts.position.y = 0.018;
    shafts.renderOrder = 5;
    this.group.add(shafts);
    this.group.visible = false;
  }
  /** `t` seconds since the ball dropped; `level` how bright it stands now. */
  set(x: number, z: number, yaw: number, t: number, level: number): void {
    this.group.visible = level > 0.004;
    this.group.position.set(x, 0, z);
    this.group.rotation.y = yaw;
    this.u.r.value = 0.2 + 1.45 * (1 - Math.exp(-Math.max(0, t) * 1.6));
    this.u.k.value = level;
    this.beams.opacity = Math.min(1, 1.5 * (level * 0.42));
  }
}
