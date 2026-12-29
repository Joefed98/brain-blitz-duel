/**
 * Downhill's 3D world (Sports, Dec 2026; display only, never read by the sim): Joe's signed-off gallery (#724, round 5,
 * docs/mockups/downhill-gallery/src/downhillScene.js) ported to the app and laid out from the sim's own course.
 *
 * Golden hour on the piste: a sky dome with the low sun's glow, the lit mountain range and snow-laden pines (Blender
 * renders, scripts/three-art/downhill_world.py), groomed corduroy snow that sparkles, floodlights with warm pools, orange
 * safety netting on the sim's fence line, slalom gates (two poles a side with a numbered cloth panel, solid in the sim),
 * gold flags, spectators and the lit finish arch with its timing board; Captain Joulz on skis as the gallery's jointed
 * figure (lit suit, gold rim light, cape) with its poses (carve, tuck, the pole push's plant and drive, victory).
 *
 * Sizes that collide come from downhill3dLayout.ts (DH3D): the poles' radius, the outer pole's place, the gold flag's
 * span, the netting's line, Captain's width. Canvas textures are made only where a document exists (a check in Bun
 * builds the same geometry without them).
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  FrontSide,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  PointLight,
  Points,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShaderMaterial,
  ShapeGeometry,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Camera,
  type Material,
  type Texture,
} from "three";
import { downhillPoles, type DownhillLevel, type DownhillGate, type DownhillGold } from "@/lib/arcade/downhill";
import type { PropSet } from "../loader";
import { DOWNHILL_3D_RENDERS } from "./downhill3d.data";
import { DV_FLAT, type DvHill } from "@/lib/arcade/downhillView";
import { DH3D, dh3dP, dh3dS, dh3dWidths, dh3dX, type Dh3dWidths } from "./downhill3dLayout";

/* ================================ Helpers ================================ */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const P = (x: number, s: number, h = 0, hill: DvHill = DV_FLAT): Vector3 => {
  const [a, b, c] = dh3dP(x, s, h, hill);
  return new Vector3(a, b, c);
};

/** Deterministic random (the gallery's), so every frame and every phone draws the same scenery. */
export function rng(seed = 1): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hasDom = (): boolean => typeof document !== "undefined";

/** A canvas texture (null with no document: a check builds the geometry only). */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { repeat?: [number, number]; srgb?: boolean } = {}): Texture | null {
  if (!hasDom()) return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  draw(g, w, h);
  const t = new CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

let softDot: Texture | null = null;
function softDotTex(): Texture | null {
  if (softDot) return softDot;
  softDot = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  return softDot;
}

function loadTex(url: string): Texture | null {
  if (!hasDom()) return null;
  const t = new TextureLoader().load(url);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ================================ The light ================================ */

/** Golden hour: the sun low on the left (the Blender renders' light). */
export const SUN_DIR = new Vector3(-0.967, 0.191, 0.17).normalize();
export const HAZE = 0xc9b6bd;

/* ================================ Snow ================================ */

function snowTex(seed: number): Texture | null {
  const r = rng(seed);
  return canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#aab7d6";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(110,130,175,${r() * 0.08})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 6 + r() * 26, 3 + r() * 10, 0, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`;
        g.fillRect(r() * w, r() * h, 1, 1);
      }
    },
    { repeat: [10, 60] },
  );
}

/** Groomed snow: corduroy ridges down the hill, a colour map and a matching normal map so the low sun rakes them. */
function corduroyMaps(seed: number): { colour: Texture | null; normal: Texture | null } {
  if (!hasDom()) return { colour: null, normal: null };
  const r = rng(seed);
  const W = 512, H = 512;
  const height = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ridge = 0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * 14 + Math.sin(y / 37) * 0.15);
      height[y * W + x] = ridge * 0.7;
    }
  for (let i = 0; i < 1200; i++) {
    const x = (r() * W) | 0, y = (r() * H) | 0;
    height[y * W + x]! += (r() - 0.5) * 0.4;
  }
  const colour = canvasTex(W, H, (g) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const band = Math.floor((x / W) * 2) % 2 ? 3 : -2;
        const v = 226 + band + height[y * W + x]! * 10;
        const i = (y * W + x) * 4;
        img.data[i] = v - 6;
        img.data[i + 1] = v - 1;
        img.data[i + 2] = Math.min(255, v + 12);
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  }, { repeat: [3, 60] });
  const normal = canvasTex(W, H, (g) => {
    const img = g.createImageData(W, H);
    const n = new Vector3();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const hx = height[y * W + ((x + 1) % W)]! - height[y * W + ((x + W - 1) % W)]!;
        const hy = height[((y + 1) % H) * W + x]! - height[((y + H - 1) % H) * W + x]!;
        n.set(-hx * 2.2, -hy * 2.2, 1).normalize();
        const i = (y * W + x) * 4;
        img.data[i] = (n.x * 0.5 + 0.5) * 255;
        img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
        img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  }, { repeat: [3, 60], srgb: false });
  return { colour, normal };
}

/** Snow that sparkles in the low sun: an ice facet in each 4 cm cell glints when it mirrors the sun to the eye. */
function sparkleSnow<M extends Material>(mat: M, density = 0.995, power = 5): M {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms["uSun"] = { value: SUN_DIR };
    sh.uniforms["uSpark"] = { value: power };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; uniform vec3 uSun; uniform float uSpark;\nfloat hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }")
      .replace(
        "#include <dithering_fragment>",
        `{
          vec3 cell = floor(vWP * 26.0);
          float a = hh(cell), b = hh(cell + 17.3), c = hh(cell + 41.1);
          float dist = length(cameraPosition - vWP);
          if (a > ${density.toFixed(4)} && dist < 46.0) {
            vec3 fn = normalize(vec3(b - 0.5, 0.55, c - 0.5));
            vec3 V = normalize(cameraPosition - vWP);
            float g = pow(max(dot(reflect(-uSun, fn), V), 0.0), 26.0);
            vec2 f = fract(vWP.xz * 26.0) - 0.5;
            float dotk = smoothstep(0.22, 0.0, length(f));
            gl_FragColor.rgb += vec3(1.0, 0.93, 0.8) * g * dotk * uSpark * (1.0 - dist / 46.0);
          }
        }
        #include <dithering_fragment>`,
      );
  };
  return mat;
}

function netTex(): Texture | null {
  return canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,92,40,0.95)";
    g.lineWidth = 2;
    for (let x = -h; x < w + h; x += 16) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + h, h);
      g.moveTo(x + h, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.fillStyle = "#e8401f";
    g.fillRect(0, 0, w, 12);
    g.fillStyle = "#ffffff";
    for (let x = 0; x < w; x += 64) g.fillRect(x + 6, 3, 30, 6);
    g.fillStyle = "rgba(230,60,30,0.85)";
    g.fillRect(0, h - 10, w, 10);
  }, { repeat: [60, 1] });
}

function numberTex(n: number, red: boolean): Texture | null {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = red ? "#e5303f" : "#2563eb";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(0, 0, w, 14);
    g.fillStyle = "#fff";
    g.font = "900 70px Archivo, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), w / 2, h / 2 + 6);
  });
}

/* ================================ Ribbons and tracks ================================ */

/** A flat ribbon on the snow along points [x, s] (left / right of the line by `off`), for ski tracks. */
export function ribbon(pts: readonly (readonly [number, number])[], off: number, w: number, mat: Material, lift = 0.02, hill: DvHill = DV_FLAT): Mesh {
  const geo = new BufferGeometry();
  const pos = new Float32Array(pts.length * 6);
  const idx: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, s] = pts[i]!;
    const [x2, s2] = pts[Math.min(pts.length - 1, i + 1)]!;
    const [x0, s0] = pts[Math.max(0, i - 1)]!;
    const dx = x2 - x0, ds = s2 - s0 || 1;
    const nx = ds / Math.hypot(dx, ds);
    const a = P(x + nx * (off - w / 2), s, lift, hill);
    const b = P(x + nx * (off + w / 2), s, lift, hill);
    pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    if (i < pts.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const m = new Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

/** His fresh tracks: two grooves (a dark carved line with a lit lip) along his last few seconds, rebuilt as he goes. */
export function skiTracks(scene: Scene, hill: DvHill = DV_FLAT): { update(pts: readonly (readonly [number, number])[]): void } {
  const groove = new MeshBasicMaterial({ color: 0x7486b8, transparent: true, opacity: 0.55, depthWrite: false });
  const lip = new MeshBasicMaterial({ color: 0xffe9cf, transparent: true, opacity: 0.55, depthWrite: false });
  let meshes: Mesh[] = [];
  return {
    update(pts) {
      for (const m of meshes) {
        scene.remove(m);
        m.geometry.dispose();
      }
      meshes = [];
      if (pts.length < 2) return;
      for (const off of [-0.13, 0.13]) meshes.push(ribbon(pts, off, 0.075, groove, 0.022, hill), ribbon(pts, off - 0.06, 0.03, lip, 0.024, hill));
      for (const m of meshes) scene.add(m);
    },
  };
}

/* ================================ Particles ================================ */

export interface Particles extends Points {
  setP(i: number, x: number, y: number, z: number, size: number, alpha: number): void;
  tint(i: number, hex: number): void;
  commit(): void;
  setScale(px: number): void;
}

function particles(count: number, colour: number, opacity: number): Particles {
  const geo = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const al = new Float32Array(count);
  geo.setAttribute("alpha", new BufferAttribute(al, 1));
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("color", new BufferAttribute(col, 3));
  geo.setAttribute("size", new BufferAttribute(sz, 1));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: { map: { value: softDotTex() }, opacity: { value: opacity }, scale: { value: 800 } },
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
      uniform float scale;
      void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.0);
      gl_PointSize = min(size * scale * 0.5 / -mv.z, scale * 0.18); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a*opacity*vA); }`,
  });
  const pts = new Points(geo, mat) as unknown as Particles;
  pts.frustumCulled = false;
  const base = new Color(colour);
  for (let i = 0; i < count; i++) col.set([base.r, base.g, base.b], i * 3);
  const c = new Color();
  pts.setP = (i, x, y, z, size, alpha) => {
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    sz[i] = size;
    al[i] = alpha;
  };
  pts.tint = (i, hex) => {
    c.setHex(hex);
    col.set([c.r, c.g, c.b], i * 3);
  };
  pts.commit = () => {
    geo.attributes["position"]!.needsUpdate = true;
    geo.attributes["size"]!.needsUpdate = true;
    geo.attributes["alpha"]!.needsUpdate = true;
    geo.attributes["color"]!.needsUpdate = true;
  };
  pts.setScale = (px) => {
    mat.uniforms["scale"]!.value = px;
  };
  return pts;
}

/** Snow spray off the ski tails: each flake lives 0.5 s, launched sideways and up from where `at` puts the tails. */
export function sprayFx(scene: Scene, count = 220, seed = 9) {
  const pts = particles(count, 0xfff0dc, 0.9);
  scene.add(pts);
  const R2 = rng(seed);
  const seeds = Array.from({ length: count }, () => [R2(), R2(), R2(), R2()] as const);
  return {
    pts,
    update(t: number, at: (born: number) => { x: number; y: number; z: number; side: number; k: number } | null) {
      for (let i = 0; i < count; i++) {
        const [a, b, c, d] = seeds[i]!;
        const life = 0.5;
        const born = t - ((a * life + t) % life);
        const age = t - born;
        const src = at(born);
        if (!src || src.k <= 0.02) {
          pts.setP(i, 0, -999, 0, 0, 0);
          continue;
        }
        const v = 2.2 + 3.5 * b;
        const x = src.x + src.side * (v * age * src.k + 0.1) + (c - 0.5) * 0.4;
        const y = src.y + age * (2.4 + d * 1.6) - 6 * age * age + 0.05;
        const z = src.z + age * (1.2 + c * 2.6);
        pts.setP(i, x, y, z, 0.18 + age * 1.6, (1 - age / life) * src.k);
      }
      pts.commit();
    },
  };
}

/** Speed streaks at the screen's sides (the tuck, a push). */
export function streaksFx(scene: Scene) {
  const N = 40;
  const geo = new BufferGeometry();
  const pos = new Float32Array(N * 6);
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  const mat = new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const lines = new LineSegments(geo, mat);
  lines.frustumCulled = false;
  scene.add(lines);
  const R3 = rng(31);
  const seeds = Array.from({ length: N }, () => [R3(), R3(), R3()] as const);
  const f = new Vector3(), r = new Vector3(), u = new Vector3(), p0 = new Vector3(), p1 = new Vector3();
  return {
    update(camera: Camera, t: number, k: number) {
      mat.opacity = 0.55 * k;
      lines.visible = k > 0.01;
      if (!lines.visible) return;
      f.set(0, 0, -1).applyQuaternion(camera.quaternion);
      r.set(1, 0, 0).applyQuaternion(camera.quaternion);
      u.set(0, 1, 0).applyQuaternion(camera.quaternion);
      for (let i = 0; i < N; i++) {
        const [a, b, c] = seeds[i]!;
        const side = a < 0.5 ? -1 : 1;
        const phase = (t * 2.2 + c) % 1;
        const d = 9 - phase * 8.5;
        p0.copy(camera.position).addScaledVector(f, d).addScaledVector(r, side * (2.2 + b * 2.4) * (d / 6)).addScaledVector(u, (c - 0.6) * 3 * (d / 6));
        p1.copy(p0).addScaledVector(f, 1.4 + 1.4 * k);
        pos.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], i * 6);
      }
      geo.attributes["position"]!.needsUpdate = true;
    },
  };
}

/** Confetti for the win: gold and white flakes bursting from the arch. */
export function confettiFx(scene: Scene) {
  const N = 220;
  const pts = particles(N, 0xf2c75c, 1);
  scene.add(pts);
  const R4 = rng(41);
  const seeds = Array.from({ length: N }, () => [R4(), R4(), R4(), R4()] as const);
  for (let i = 0; i < N; i += 3) pts.tint(i, 0xffffff);
  return {
    pts,
    update(t: number, origin: Vector3) {
      for (let i = 0; i < N; i++) {
        const [a, b, c, d] = seeds[i]!;
        if (t <= 0) {
          pts.setP(i, 0, -999, 0, 0, 0);
          continue;
        }
        const ang = a * Math.PI * 2;
        const sp = 3 + b * 6;
        const x = origin.x + Math.cos(ang) * sp * Math.min(t, 1.2) * 0.8 + Math.sin(t * 3 + c * 9) * 0.3;
        const y = origin.y + (4 + d * 5) * Math.min(t, 1.4) - 3.2 * t * t * 0.6;
        const z = origin.z + Math.sin(ang) * sp * Math.min(t, 1.2) * 0.5;
        pts.setP(i, x, y, z, 0.5 + c * 0.6, clamp(1.6 - t * 0.35, 0, 1));
      }
      pts.commit();
    },
  };
}

/* ================================ The course ================================ */

export interface CourseSpec {
  gates: readonly DownhillGate[];
  gold: readonly DownhillGold[];
  finish: number;
  lv: DownhillLevel;
  /** The hill it lies on and the stamp whose widths it has (absent: the first two stamps' even slope and width). */
  hill?: DvHill;
  rev?: number;
}

export interface Lamp {
  s: number;
  head: Mesh;
  glow: Sprite;
  pool: Mesh;
}

export interface GateMesh {
  group: Group;
  s: number;
  dashMat: MeshBasicMaterial;
  /** The drawn poles and panels (the check reads their geometry). */
  solids: Mesh[];
}

export interface GoldMesh {
  group: Group;
  s: number;
  flg: Mesh;
  halo: Sprite;
  /** The drawn pole, pennant and the pickup's glow on the snow (the check reads their geometry). */
  solids: Mesh[];
}

export interface Finish {
  group: Group;
  bulbMat: MeshBasicMaterial;
  glowMat: SpriteMaterial;
  archLight: PointLight;
  setBoard(top: string, big: string, colour?: string): void;
}

export interface DownhillWorld {
  sky: Mesh<SphereGeometry, ShaderMaterial>;
  ridges: Group;
  range: Mesh<PlaneGeometry, MeshBasicMaterial>;
  sun: DirectionalLight;
  warm: PointLight;
  lamps: Lamp[];
  gates: GateMesh[];
  golds: GoldMesh[];
  finish: Finish;
  finishS: number;
  /** The hill's own shape. */
  hill: DvHill;
  /** What stands at a place down a long hill, shown only while he is near it (cull). */
  near: { s: number; what: Object3D[] }[];
}

/** A hill longer than this (m) shows only the gates and lamps near him: the haze hides the rest anyway. */
const LONG_HILL = 600;
const NEAR_BACK = 24;
const NEAR_AHEAD = 270;
/** Shows what is near `s` metres down a long hill, and nothing else (a short one shows it all). */
export function cullMountain(w: DownhillWorld, s: number): void {
  for (const n of w.near) {
    const on = n.s > s - NEAR_BACK && n.s < s + NEAR_AHEAD;
    for (const o of n.what) o.visible = on;
  }
}

/** The whole mountain for one course (the sim's plan), into `scene`. */
export function buildMountain(scene: Scene, course: CourseSpec, props: PropSet | null): DownhillWorld {
  scene.background = new Color(0x6d86b8);
  scene.fog = new Fog(HAZE, 60, 260);
  const finishS = dh3dS(course.finish);
  const hill = course.hill ?? DV_FLAT;
  const wide = dh3dWidths(course.rev ?? 1);
  const PISTE = wide.piste;
  const NET = wide.fence;
  /** A long hill's meshes are cut finer (its slope bends) and its textures repeat at the short one's scale. */
  const long = finishS > LONG_HILL;
  const stretch = long ? (finishS + 320) / 709 : 1;
  const near: DownhillWorld["near"] = [];

  // The sky: deep blue overhead to a warm band behind the range, the low sun's glow at the upper left.
  const sky = new Mesh(
    new SphereGeometry(900, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uSunSky: { value: new Vector3(-0.21, -0.1, -0.97).normalize() }, uDim: { value: 1 } },
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 vD; uniform vec3 uSunSky; uniform float uDim;
        void main(){
          float y = vD.y;
          vec3 hor = vec3(1.0, 0.58, 0.36);
          vec3 mid = vec3(0.42, 0.44, 0.7);
          vec3 top = vec3(0.07, 0.15, 0.38);
          vec3 c = mix(hor, mid, smoothstep(-0.3, -0.12, y));
          c = mix(c, top, smoothstep(-0.12, 0.14, y));
          float d = max(dot(vD, uSunSky), 0.0);
          c += vec3(1.0, 0.6, 0.3) * (pow(d, 12.0) * 0.55 + pow(d, 80.0) * 0.8);
          c = mix(c, vec3(1.0, 0.92, 0.74) * 2.4, smoothstep(0.99935, 0.99965, d));
          gl_FragColor = vec4(c * uDim, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // The lit range (a Blender render), drawn without fog and carried with the camera.
  const ridges = new Group();
  const dist = 720;
  const rh = 250;
  const rw = rh * 4;
  const rBase = -Math.tan((18.5 * Math.PI) / 180) * dist;
  const range = new Mesh(new PlaneGeometry(rw, rh), new MeshBasicMaterial({ map: loadTex(DOWNHILL_3D_RENDERS.range), transparent: true, fog: false, depthWrite: false, color: 0xffffff }));
  range.position.set(0, rBase + rh / 2, -dist);
  range.renderOrder = -9;
  ridges.add(range);
  const hazeBand = new Mesh(
    new PlaneGeometry(rw * 1.2, 120),
    new MeshBasicMaterial({
      map: canvasTex(8, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(255,255,255,0)");
        gr.addColorStop(0.55, "rgba(255,255,255,0.85)");
        gr.addColorStop(1, "rgba(255,255,255,1)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }),
      color: HAZE,
      transparent: true,
      fog: false,
      depthWrite: false,
    }),
  );
  hazeBand.position.set(0, rBase + 22, -dist + 2);
  hazeBand.renderOrder = -8;
  ridges.add(hazeBand);
  scene.add(ridges);

  // Light: the low sun from the left, the sky's cool fill, a warm bounce near him.
  scene.add(new HemisphereLight(0x9fb4e8, 0x8a6f68, 0.85));
  const sun = new DirectionalLight(0xffb27a, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -16;
  sc.right = 16;
  sc.top = 18;
  sc.bottom = -18;
  sc.near = 1;
  sc.far = 120;
  sun.shadow.bias = -0.0025;
  sun.shadow.normalBias = 0.05;
  sun.shadow.intensity = 0.7;
  scene.add(sun, sun.target);
  const warm = new PointLight(0xffc890, 12, 22, 1.6);
  scene.add(warm);

  // The ground: off-piste powder, the groomed piste on top with corduroy, both sparkling.
  const ground = (w: number, len: number, mat: Material, lift: number) => {
    const geo = long ? new PlaneGeometry(w, len, lift < 0 ? 40 : 6, Math.round(len / (lift < 0 ? 3 : 1.5))) : new PlaneGeometry(w, len, 40, 160);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes["position"]!;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) - len / 2 + 60;
      const x = p.getX(i);
      let y = hill.y(-z) + (long && lift < 0 ? lift * 4 : lift);
      if (lift < 0 && Math.abs(x) > PISTE + 0.5) {
        const far = Math.abs(x) - PISTE;
        y += Math.min(far, 30) * 0.06 + Math.sin(x * 0.3 + z * 0.05) * 0.35 + Math.sin(z * 0.11 - x * 0.07) * 0.5;
      }
      p.setZ(i, z);
      p.setY(i, y);
    }
    geo.computeVertexNormals();
    const m = new Mesh(geo, mat);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const cord = corduroyMaps(6);
  const powder = snowTex(5);
  for (const t of [cord.colour, cord.normal, powder]) if (t && long) t.repeat.y *= stretch;
  if (long) for (const t of [cord.colour, cord.normal]) if (t) t.repeat.x *= PISTE / DH3D.pisteHalf;
  ground(260, finishS + 320, sparkleSnow(new MeshStandardMaterial({ map: powder, roughness: 0.82, color: 0xf2f4ff })), -0.02);
  ground(
    PISTE * 2 + 1,
    finishS + 320,
    sparkleSnow(new MeshStandardMaterial({ map: cord.colour, normalMap: cord.normal, roughness: 0.8, color: 0xffffff }), 0.994, 6),
    0.0,
  );

  // Faint tracks of earlier skiers.
  const oldTrack = new MeshBasicMaterial({ color: 0x8796bf, transparent: true, opacity: 0.18, depthWrite: false });
  const R0 = rng(71);
  for (let k = 0; k < 7; k++) {
    const x0 = (R0() * 2 - 1) * (PISTE - 3.75), amp = 1 + R0() * 3, per = 18 + R0() * 16, ph = R0() * 6;
    const pts: [number, number][] = [];
    for (let s = -20; s < finishS + 20; s += long ? 2 : 1) pts.push([x0 + Math.sin(s / per + ph) * amp, s]);
    for (const off of [-0.13, 0.13]) scene.add(ribbon(pts, off, 0.07, oldTrack, 0.015, hill));
  }

  // Floodlights on poles, their warm pools on the snow.
  const dot = softDotTex();
  const poolMat = new MeshBasicMaterial({ map: dot, color: 0xffc77a, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false });
  const lampHeadMat = new MeshBasicMaterial({ color: 0xfff1cf });
  const lampPoleMat = new MeshStandardMaterial({ color: 0x2a3146, roughness: 0.6, metalness: 0.4 });
  const lampGlowMat = new SpriteMaterial({ map: dot, color: 0xffd9a0, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.9 });
  const lampPoleGeo = new CylinderGeometry(0.09, 0.13, 11, 8);
  const lampHeadGeo = new BoxGeometry(1.1, 0.25, 0.5);
  const poolGeo = new PlaneGeometry(16, 20);
  const lamps: Lamp[] = [];
  for (let s = 8; s < finishS + 80; s += 34) {
    for (const side of [-1, 1]) {
      const x = side * (PISTE + 3.2);
      const ls = s + (side > 0 ? 17 : 0);
      const base = P(x, ls, 0, hill);
      const pole = new Mesh(lampPoleGeo, lampPoleMat);
      pole.position.copy(base).add(V(0, 5.5, 0));
      pole.castShadow = true;
      scene.add(pole);
      const head = new Mesh(lampHeadGeo, lampHeadMat.clone());
      head.position.copy(base).add(V(-side * 0.5, 11, 0));
      scene.add(head);
      const glow = new Sprite(lampGlowMat.clone());
      glow.scale.set(4, 4, 1);
      glow.position.copy(head.position);
      scene.add(glow);
      const pool = new Mesh(poolGeo, poolMat.clone());
      pool.rotation.x = -Math.PI / 2 - Math.atan(hill.slope(ls));
      pool.position.copy(P(x - side * 6.5, ls, 0.04, hill));
      scene.add(pool);
      lamps.push({ s: ls, head, glow, pool });
      if (long) near.push({ s: ls, what: [pole, head, glow, pool] });
    }
  }

  // Safety netting on the sim's fence line: orange A-net on posts with a padded top band, sagging between posts.
  const mesh = netTex();
  if (mesh && long) mesh.repeat.x *= stretch;
  const nMat = new MeshStandardMaterial({ map: mesh, transparent: true, side: DoubleSide, alphaTest: 0.08, roughness: 0.8, color: hasDom() ? 0xffffff : 0xff5c28 });
  const postMat = new MeshStandardMaterial({ color: 0xd9dde8, roughness: 0.4, metalness: 0.5 });
  const NH = DH3D.netH;
  for (const side of [-1, 1]) {
    const len = finishS + 120;
    const geo = new PlaneGeometry(len, NH, long ? Math.round(len / 1.2) : 480, 2);
    const p = geo.attributes["position"]!;
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i) + len / 2 - 40;
      const hgt = p.getY(i) + NH / 2;
      const ph = ((s % 6) + 6) % 6;
      // The net sags outwards only (away from the piste), so it never stands inside the fence line.
      const sag = Math.sin((ph / 6) * Math.PI) * 0.12 * (hgt / NH);
      const v = P(side * (NET + sag), s, hgt - sag * 0.6, hill);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new Mesh(geo, nMat);
    scene.add(m);
    const posts = new InstancedMesh(new CylinderGeometry(0.04, 0.05, NH + 0.2, 6), postMat, Math.ceil(len / 6) + 2);
    const d = new Object3D();
    let n = 0;
    for (let s = -40; s < finishS + 80; s += 6) {
      d.position.copy(P(side * (NET + 0.05), s, (NH + 0.2) / 2, hill));
      d.updateMatrix();
      posts.setMatrixAt(n++, d.matrix);
    }
    posts.count = n;
    scene.add(posts);
  }

  // The forest: rows of snow-laden pines (Blender renders) along the netting, thinning and hazing out up the sides.
  const RT = rng(77);
  const pineUrls = [DOWNHILL_3D_RENDERS.pine0, DOWNHILL_3D_RENDERS.pine1, DOWNHILL_3D_RENDERS.pine2, DOWNHILL_3D_RENDERS.pine3];
  const spots: [number, number, number][][] = [[], [], [], []];
  const addTree = (x: number, s: number, k: number) => spots[(RT() * 4) | 0]!.push([x, s, k]);
  for (let s = -40; s < finishS + 300; s += 1.15) {
    for (const side of [-1, 1]) {
      if (RT() < 0.18) continue;
      addTree(side * (PISTE + 3.0 + RT() * 3.5), s + RT(), 0.85 + RT() * 0.5);
      if (RT() < 0.8) addTree(side * (PISTE + 7 + Math.pow(RT(), 1.3) * 60), s + RT() * 1.2, 0.8 + RT() * 0.7);
      if (RT() < 0.6) addTree(side * (PISTE + 30 + RT() * 90), s + RT() * 1.2, 0.9 + RT() * 0.8);
    }
  }
  for (let i = 0; i < 1400; i++) addTree((RT() * 2 - 1) * 140, finishS + 40 + RT() * 260, 0.9 + RT() * 0.8);
  const card = new PlaneGeometry(5.2, 10.4);
  card.translate(0, 5.0, 0);
  const dd = new Object3D();
  spots.forEach((list, ti) => {
    const map = loadTex(pineUrls[ti]!);
    const mat = new MeshStandardMaterial({ map, alphaTest: 0.45, roughness: 0.9, side: DoubleSide });
    mat.onBeforeCompile = (sh) => {
      // The render carries its own Blender lighting: taken as it is, the scene light only warms it a little.
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = diffuseColor.rgb * 0.92 + outgoingLight * 0.25;\n#include <opaque_fragment>");
    };
    const im = new InstancedMesh(card, mat, list.length);
    list.forEach(([x, s, k], i) => {
      const lift = Math.abs(x) > PISTE + 0.5 ? Math.min(Math.abs(x) - PISTE, 30) * 0.06 : 0;
      dd.position.copy(P(x, s, lift - 0.3, hill));
      dd.scale.set(k * (RT() < 0.5 ? -1 : 1), k, k);
      dd.rotation.set(0, 0, 0);
      dd.updateMatrix();
      im.setMatrixAt(i, dd.matrix);
    });
    scene.add(im);
  });

  const gates = course.gates.map((g, i) => buildGate(scene, course.lv, g, i, props, hill));
  const golds = course.gold.map((f) => buildGoldFlag(scene, f, props, hill));
  const finish = buildFinish(scene, finishS, wide, hill);
  buildCrowd(scene, finishS, wide, hill);
  if (long) for (const g of gates) near.push({ s: g.s, what: [g.group] });
  return { sky, ridges, range, sun, warm, lamps, gates, golds, finish, finishS, hill, near };
}

/** A slalom gate: each side an inner and an outer pole with a numbered cloth panel between, solid in the sim. */
function buildGate(scene: Scene, lv: DownhillLevel, g: DownhillGate, i: number, props: PropSet | null, hill: DvHill = DV_FLAT): GateMesh {
  const grp = new Group();
  const red = i % 2 === 0;
  const poleMat = new MeshStandardMaterial({ color: red ? 0xe5303f : 0x2563eb, roughness: 0.3, metalness: 0.1 });
  const whiteMat = new MeshStandardMaterial({ color: 0xf4f6fb, roughness: 0.4 });
  const tex = numberTex(i + 1, red);
  const panelMat = new MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : red ? 0xe5303f : 0x2563eb, side: DoubleSide, roughness: 0.75, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: tex ? 0.12 : 0 });
  const poleProp = props?.get("pole");
  const poleGeo = poleProp ? poleProp.geometry : new CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
  const s = dh3dS(g.y);
  const solids: Mesh[] = [];
  const [l, r] = downhillPoles(lv, g);
  for (const [innerPx, side] of [[l / 256, -1], [r / 256, 1]] as const) {
    const inner = dh3dX(innerPx);
    const outer = inner + side * DH3D.panelW;
    for (const x of [inner, outer]) {
      const pole = new Mesh(poleGeo, poleProp ? [poleMat, whiteMat] : poleMat);
      pole.scale.set(DH3D.poleR, DH3D.poleH, DH3D.poleR);
      pole.position.copy(P(x, s, 0, hill));
      pole.castShadow = true;
      grp.add(pole);
      solids.push(pole);
    }
    // The panel: cloth between the poles' inner faces with a small billow (only out of the gate's line, never across).
    const w = DH3D.panelW - DH3D.poleR * 2;
    const hgt = DH3D.panelHi - DH3D.panelLo;
    const pg = new PlaneGeometry(w, hgt, 8, 4);
    const pp = pg.attributes["position"]!;
    for (let k = 0; k < pp.count; k++) {
      const u = pp.getX(k) / w + 0.5;
      pp.setZ(k, Math.sin(u * Math.PI) * 0.04 * (0.6 + 0.4 * Math.sin(i + u * 3)));
    }
    pg.computeVertexNormals();
    const panel = new Mesh(pg, panelMat);
    panel.position.copy(P((inner + outer) / 2, s, (DH3D.panelLo + DH3D.panelHi) / 2, hill));
    panel.castShadow = true;
    grp.add(panel);
    solids.push(panel);
  }
  // The pass line: dashes across the gate.
  const dashMat = new MeshBasicMaterial({ color: 0x9fb0d6, transparent: true, opacity: 0.85 });
  const gw = (r - l) / 256 / 20;
  const x0 = dh3dX(l / 256);
  const dashGeo = new PlaneGeometry(0.42, 0.09);
  for (let k = 0; k < 7; k++) {
    const d = new Mesh(dashGeo, dashMat);
    d.rotation.x = -Math.PI / 2 - Math.atan(hill.slope(s));
    d.position.copy(P(x0 + 0.45 + k * ((gw - 0.9) / 6), s, 0.03, hill));
    grp.add(d);
  }
  scene.add(grp);
  return { group: grp, s, dashMat, solids };
}

/** A gold flag: its pole at the pickup disc's left edge, the pennant reaching its right edge; a glow on the snow. */
function buildGoldFlag(scene: Scene, f: DownhillGold, props: PropSet | null, hill: DvHill = DV_FLAT): GoldMesh {
  const grp = new Group();
  const s = dh3dS(f.y);
  const x = dh3dX(f.x);
  const r = DH3D.goldR;
  const poleX = x - r + DH3D.goldPoleR;
  const base = P(poleX, s, 0, hill);
  const pole = new Mesh(new CylinderGeometry(DH3D.goldPoleR, DH3D.goldPoleR, DH3D.goldH, 6), new MeshStandardMaterial({ color: 0xd8d8de, metalness: 0.6, roughness: 0.3 }));
  pole.position.copy(base).add(V(0, DH3D.goldH / 2, 0));
  grp.add(pole);
  const flagMat = new MeshStandardMaterial({ color: 0xf2c75c, emissive: 0x7a5200, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3, side: DoubleSide });
  const pen = props?.get("pennant");
  let flg: Mesh;
  const len = 2 * r - DH3D.goldPoleR;
  if (pen) {
    flg = new Mesh(pen.geometry, flagMat);
    flg.scale.set(len, len, 1);
  } else {
    const shape = new Shape();
    shape.moveTo(0, 0);
    shape.lineTo(len, -0.293 * len);
    shape.lineTo(0, -0.613 * len);
    shape.closePath();
    flg = new Mesh(new ShapeGeometry(shape), flagMat);
  }
  flg.position.copy(base).add(V(DH3D.goldPoleR, DH3D.goldH - 0.02, 0));
  grp.add(flg);
  const dot = softDotTex();
  // The glow on the snow is the pickup's disc, exactly its width (rule 3: what is drawn is what collects).
  const glow = new Mesh(new PlaneGeometry(2 * r, 2 * r), new MeshBasicMaterial({ map: dot, color: 0xffcc55, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2 - Math.atan(hill.slope(s));
  glow.position.copy(P(x, s, 0.05, hill));
  grp.add(glow);
  const halo = new Sprite(new SpriteMaterial({ map: dot, color: 0xffd36a, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
  halo.scale.set(1.2, 1.2, 1);
  halo.position.copy(P(x, s, 1.4, hill));
  grp.add(halo);
  scene.add(grp);
  return { group: grp, s, flg, halo, solids: [pole, flg, glow] };
}

function chequer(): Texture | null {
  return canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = "#0b0e18";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#0b0e18" : "#f4f4f4";
        g.fillRect((i * w) / 32, j * 14, w / 32, 14);
        g.fillRect((i * w) / 32, h - 28 + j * 14, w / 32, 14);
      }
    g.fillStyle = "#f2c75c";
    g.font = "900 46px Archivo, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("FINISH", w / 2, h / 2 + 2);
  });
}

/** The lit finish arch: the gold LED strip, the chequered FINISH banner both ways, its bulbs, the timing board. */
function buildFinish(scene: Scene, finishS: number, wide: Dh3dWidths, hill: DvHill): Finish {
  const grp = new Group();
  const base = P(0, finishS, 0, hill);
  const AH = DH3D.archH;
  const AW = wide.arch;
  const curve = new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
    const a = Math.PI * (i / 24);
    return base.clone().add(V(-Math.cos(a) * AW, Math.sin(a) * AH, 0));
  }));
  const archMat = new MeshStandardMaterial({ color: 0x141a2c, roughness: 0.35, metalness: 0.5 });
  const arch = new Mesh(new TubeGeometry(curve, 96, 0.55, 14, false), archMat);
  arch.castShadow = true;
  grp.add(arch);
  const ledMat = new MeshBasicMaterial({ color: 0xffd27a });
  const led = new Mesh(new TubeGeometry(curve, 96, 0.09, 8, false), ledMat);
  led.position.z += 0.5;
  grp.add(led);
  const led2 = new Mesh(new TubeGeometry(curve, 96, 0.06, 8, false), ledMat);
  led2.position.z -= 0.5;
  grp.add(led2);
  const glowMat = new SpriteMaterial({ map: softDotTex(), color: 0xffc560, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.35 });
  for (let i = 0; i <= 16; i++) {
    const sp = new Sprite(glowMat);
    sp.position.copy(curve.getPoint(i / 16)).add(V(0, 0, 0.6));
    sp.scale.set(2.4, 2.4, 1);
    grp.add(sp);
  }
  for (const side of [-1, 1]) {
    const foot = new Mesh(new BoxGeometry(1.5, 0.7, 1.5), archMat);
    foot.position.copy(base).add(V(side * AW, 0.35, 0));
    grp.add(foot);
    const band = new Mesh(new BoxGeometry(1.52, 0.12, 1.52), ledMat);
    band.position.copy(base).add(V(side * AW, 0.62, 0));
    grp.add(band);
  }
  const bannerTex = chequer();
  const half = wide.fence;
  const banner = new Mesh(new PlaneGeometry(half * 2 - 0.2, 1.6), new MeshStandardMaterial({ map: bannerTex, emissive: 0xffffff, emissiveMap: bannerTex, emissiveIntensity: bannerTex ? 0.55 : 0, side: FrontSide }));
  banner.position.copy(base).add(V(0, 5.0, 0));
  grp.add(banner);
  const bannerBack = banner.clone();
  bannerBack.rotation.y = Math.PI;
  bannerBack.position.z -= 0.04;
  grp.add(bannerBack);
  const cableMat = new MeshBasicMaterial({ color: 0x0b0e18 });
  for (const side of [-1, 1]) {
    const c = new Mesh(new CylinderGeometry(0.02, 0.02, 2.6, 4), cableMat);
    c.position.copy(base).add(V(side * (half - 1.6), 7.0, 0));
    grp.add(c);
  }
  const bulbMat = new MeshBasicMaterial({ color: 0xfff4d6 });
  const bulbGeo = new SphereGeometry(0.11, 8, 6);
  for (let i = 0; i < 20; i++) {
    const b = new Mesh(bulbGeo, bulbMat);
    b.position.copy(base).add(V(-half + 0.9 + i * ((half * 2 - 1.8) / 19), 4.08, 0.05));
    grp.add(b);
  }
  const line = new Mesh(
    new PlaneGeometry(half * 2, 0.5),
    new MeshBasicMaterial({
      map: canvasTex(256, 16, (g, w, h) => {
        for (let i = 0; i < 32; i++)
          for (let j = 0; j < 2; j++) {
            g.fillStyle = (i + j) % 2 ? "#151a2a" : "#f4f4f4";
            g.fillRect((i * w) / 32, (j * h) / 2, w / 32, h / 2);
          }
      }),
    }),
  );
  line.rotation.x = -Math.PI / 2 - Math.atan(hill.slope(finishS));
  line.position.copy(base).add(V(0, 0.03, 0));
  grp.add(line);
  const pool = new Mesh(new PlaneGeometry(half * 2.4, 12), new MeshBasicMaterial({ map: softDotTex(), color: 0xffb860, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2 - Math.atan(hill.slope(finishS));
  pool.position.copy(base).add(V(0, 0.05, 0));
  grp.add(pool);
  const archLight = new PointLight(0xffc070, 40, 26, 1.5);
  archLight.position.copy(base).add(V(0, 6, 1));
  grp.add(archLight);
  // The timing board hung from the arch above the banner: a canvas written as the run goes.
  const board = hasDom() ? document.createElement("canvas") : null;
  let boardTex: CanvasTexture | null = null;
  if (board) {
    board.width = 512;
    board.height = 192;
    boardTex = new CanvasTexture(board);
    boardTex.colorSpace = SRGBColorSpace;
  }
  const boardMesh = new Mesh(new PlaneGeometry(3.6, 1.35), new MeshBasicMaterial({ map: boardTex, color: boardTex ? 0xffffff : 0x070a14 }));
  boardMesh.position.copy(base).add(V(0, 7.0, 0.1));
  grp.add(boardMesh);
  const boardBack = boardMesh.clone();
  boardBack.rotation.y = Math.PI;
  boardBack.position.z = boardMesh.position.z - 0.2;
  grp.add(boardBack);
  let last = "";
  const setBoard = (top: string, big: string, colour = "#f2c75c") => {
    const key = `${top}|${big}|${colour}`;
    if (!board || key === last) return;
    last = key;
    const g = board.getContext("2d");
    if (!g) return;
    g.fillStyle = "#070a14";
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = "#2f4a94";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 506, 186);
    g.fillStyle = "#b5c6dd";
    g.font = "800 34px Archivo, sans-serif";
    g.textAlign = "center";
    g.fillText(top, 256, 52);
    g.fillStyle = colour;
    g.font = "900 92px Archivo, sans-serif";
    g.fillText(big, 256, 160);
    if (boardTex) boardTex.needsUpdate = true;
  };
  setBoard("CAPTAIN JOULZ", "0:00.0", "#eef2ff");
  scene.add(grp);
  return { group: grp, bulbMat, glowMat, archLight, setBoard };
}

/** Spectators near the finish: rows behind the netting on both sides, in winter jackets and hats, some with flags. */
function buildCrowd(scene: Scene, finishS: number, wide: Dh3dWidths, hill: DvHill): void {
  const R = rng(88);
  const body = new CylinderGeometry(0.24, 0.24, 1.1, 8);
  const headG = new SphereGeometry(0.15, 10, 8);
  const hatG = new SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const N = 300;
  const jackets = [0xd8314c, 0x2f6fe0, 0xf2c75c, 0x1f2433, 0xf4f4f4, 0x22a06b, 0xff7a1a, 0x7b4ad8];
  const ib = new InstancedMesh(body, new MeshStandardMaterial({ roughness: 0.7 }), N);
  const ih = new InstancedMesh(headG, new MeshStandardMaterial({ color: 0xe6b99a, roughness: 0.6 }), N);
  const it = new InstancedMesh(hatG, new MeshStandardMaterial({ roughness: 0.8 }), N);
  const d = new Object3D();
  const col = new Color();
  const flags = new Group();
  const flagGeo = new PlaneGeometry(0.7, 0.45);
  const stickGeo = new CylinderGeometry(0.012, 0.012, 1.0, 4);
  const stickMat = new MeshStandardMaterial({ color: 0xe6b99a, roughness: 0.6 });
  let n = 0;
  for (let s = finishS - 46; s < finishS + 34 && n < N; s += 0.62) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3 && n < N; row++) {
        if (R() < 0.3) continue;
        const x = side * (wide.fence + 0.7 + row * 0.85 + R() * 0.3);
        const lift = row * 0.45;
        const h = 0.92 + R() * 0.18;
        const base = P(x, s + R() * 0.4, lift, hill);
        d.position.copy(base).add(V(0, 0.55 * h, 0));
        d.scale.set(1, h, 1);
        d.rotation.set(0, side * 0.5 + (R() - 0.5) * 0.6, 0);
        d.updateMatrix();
        ib.setMatrixAt(n, d.matrix);
        ib.setColorAt(n, col.setHex(jackets[(R() * jackets.length) | 0]!));
        d.position.copy(base).add(V(0, 1.22 * h, 0));
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        ih.setMatrixAt(n, d.matrix);
        d.position.y += 0.03;
        d.updateMatrix();
        it.setMatrixAt(n, d.matrix);
        it.setColorAt(n, col.setHex(jackets[(R() * jackets.length) | 0]!));
        if (R() < 0.12) {
          const f = new Mesh(flagGeo, new MeshStandardMaterial({ color: [0xd8314c, 0xf2c75c, 0x2f6fe0][(R() * 3) | 0]!, side: DoubleSide }));
          f.position.copy(base).add(V(side * -0.3, 2.0 * h, 0));
          f.rotation.y = Math.PI / 2 + (R() - 0.5);
          const st = new Mesh(stickGeo, stickMat);
          st.position.copy(base).add(V(side * -0.3 - 0.35 * Math.cos(f.rotation.y), 1.75 * h, 0));
          flags.add(f, st);
        }
        n++;
      }
    }
  }
  ib.count = ih.count = it.count = n;
  ib.castShadow = true;
  scene.add(ib, ih, it, flags);
}

/* ================================ Captain Joulz ================================ */

type Joint =
  | "hip" | "chest" | "neck" | "head"
  | "lHip" | "lKnee" | "lAnk" | "rHip" | "rKnee" | "rAnk"
  | "lSh" | "lEl" | "lHand" | "lBasket" | "rSh" | "rEl" | "rHand" | "rBasket";
export type Pose = Record<Joint, Vector3>;
export type PoseName = "stand" | "tuck" | "plant" | "drive" | "victory";

/**
 * His poses: joint positions in metres from the point between his boots (facing −z, +x his right). The gallery's,
 * but for the pole baskets and the planted hands, brought in to his gloves' width (DH3D.skierR: the sim's disc) so his
 * widest point standing is the skier's collision radius (CLAUDE.md rule 3).
 */
const POSES: Record<PoseName, Pose> = {
  stand: {
    hip: V(0, 0.92, 0.06), chest: V(0, 1.3, -0.08), neck: V(0, 1.47, -0.12), head: V(0, 1.62, -0.15),
    lHip: V(-0.12, 0.9, 0.06), lKnee: V(-0.13, 0.52, -0.14), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.9, 0.06), rKnee: V(0.13, 0.52, -0.14), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.41, -0.06), lEl: V(-0.33, 1.15, -0.2), lHand: V(-0.335, 1.0, -0.42), lBasket: V(-0.33, 0.05, 0.42),
    rSh: V(0.21, 1.41, -0.06), rEl: V(0.33, 1.15, -0.2), rHand: V(0.335, 1.0, -0.42), rBasket: V(0.33, 0.05, 0.42),
  },
  tuck: {
    hip: V(0, 0.64, 0.22), chest: V(0, 0.86, -0.18), neck: V(0, 0.96, -0.36), head: V(0, 1.03, -0.5),
    lHip: V(-0.12, 0.63, 0.22), lKnee: V(-0.13, 0.42, -0.24), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.63, 0.22), rKnee: V(0.13, 0.42, -0.24), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.2, 0.92, -0.26), lEl: V(-0.2, 0.74, -0.44), lHand: V(-0.1, 0.86, -0.62), lBasket: V(-0.32, 0.62, 0.95),
    rSh: V(0.2, 0.92, -0.26), rEl: V(0.2, 0.74, -0.44), rHand: V(0.1, 0.86, -0.62), rBasket: V(0.32, 0.62, 0.95),
  },
  plant: {
    hip: V(0, 0.95, 0.04), chest: V(0, 1.33, -0.14), neck: V(0, 1.48, -0.2), head: V(0, 1.62, -0.25),
    lHip: V(-0.12, 0.93, 0.04), lKnee: V(-0.13, 0.54, -0.12), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.93, 0.04), rKnee: V(0.13, 0.54, -0.12), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.43, -0.12), lEl: V(-0.34, 1.3, -0.4), lHand: V(-0.335, 1.22, -0.68), lBasket: V(-0.33, 0.0, -0.42),
    rSh: V(0.21, 1.43, -0.12), rEl: V(0.34, 1.3, -0.4), rHand: V(0.335, 1.22, -0.68), rBasket: V(0.33, 0.0, -0.42),
  },
  victory: {
    hip: V(0, 0.94, 0.04), chest: V(0, 1.33, -0.02), neck: V(0, 1.5, -0.03), head: V(0, 1.66, -0.02),
    lHip: V(-0.12, 0.92, 0.04), lKnee: V(-0.14, 0.53, -0.1), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.92, 0.04), rKnee: V(0.14, 0.53, -0.1), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.43, -0.02), lEl: V(-0.4, 1.68, -0.04), lHand: V(-0.56, 1.95, -0.05), lBasket: V(-1.0, 3.02, 0.1),
    rSh: V(0.21, 1.43, -0.02), rEl: V(0.4, 1.68, -0.04), rHand: V(0.56, 1.95, -0.05), rBasket: V(1.0, 3.02, 0.1),
  },
  drive: {
    hip: V(0, 0.84, 0.1), chest: V(0, 1.12, -0.24), neck: V(0, 1.24, -0.38), head: V(0, 1.36, -0.48),
    lHip: V(-0.12, 0.83, 0.1), lKnee: V(-0.13, 0.48, -0.16), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.83, 0.1), rKnee: V(0.13, 0.48, -0.16), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.17, -0.26), lEl: V(-0.32, 0.98, 0.02), lHand: V(-0.335, 0.86, 0.36), lBasket: V(-0.33, 0.08, 1.15),
    rSh: V(0.21, 1.17, -0.26), rEl: V(0.32, 0.98, 0.02), rHand: V(0.335, 0.86, 0.36), rBasket: V(0.33, 0.08, 1.15),
  },
};
const JOINTS = Object.keys(POSES.stand) as Joint[];

export function poseMix(weights: Partial<Record<PoseName, number>>): Pose {
  const o = {} as Pose;
  for (const k of JOINTS) o[k] = V(0, 0, 0);
  let tot = 0;
  for (const w of Object.values(weights)) tot += w ?? 0;
  for (const [name, w] of Object.entries(weights) as [PoseName, number][]) {
    if (!w) continue;
    for (const k of JOINTS) o[k].addScaledVector(POSES[name][k], w / tot);
  }
  return o;
}

/** The gold rim light on his suit: a fresnel edge glow, strongest at his outline, so he reads against the snow. */
function rimLight<M extends Material>(mat: M, hex: number, strength: number): M {
  const c = new Color(hex);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms["uRim"] = { value: new Vector3(c.r, c.g, c.b).multiplyScalar(strength) };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <opaque_fragment>",
        "{ float fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0); outgoingLight += uRim * fr; }\n#include <opaque_fragment>",
      );
  };
  return mat;
}

export interface PoseOpts {
  lean?: number;
  speed?: number;
  t?: number;
  skiSpread?: number;
  plough?: number;
}

export interface Captain extends Group {
  pose(J: Pose, opts?: PoseOpts): void;
  /** Every mesh of him (the check measures his drawn extent). */
  parts: Mesh[];
}

/** Captain Joulz on skis: the gallery's jointed figure (black suit with gold piping, gold boots, cape, helmet). */
export function buildCaptain(props: PropSet | null): Captain {
  const root = new Group() as Captain;
  const body = new Group();
  root.add(body);
  const parts: Mesh[] = [];
  const add = <T extends Mesh>(m: T): T => {
    body.add(m);
    parts.push(m);
    return m;
  };
  const black = rimLight(new MeshPhysicalMaterial({ color: 0x10131c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.6, sheenColor: 0x6a7aa8 }), 0xffc45a, 2.6);
  const gold = new MeshStandardMaterial({ color: 0xe0b55a, metalness: 1, roughness: 0.26, emissive: 0x3a2400, emissiveIntensity: 0.4 });
  const visor = new MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.2 });
  const cyl = new CylinderGeometry(1, 1, 1, 14, 1, true);
  const sph = new SphereGeometry(1, 16, 12);
  const up = V(0, 1, 0);
  const bones: { a: Joint; b: Joint; r: number; m: Mesh; p: Mesh | null; ends: [Joint, Mesh][] }[] = [];
  const bone = (a: Joint, b: Joint, r: number, pipe = true) => {
    const m = add(new Mesh(cyl, black));
    m.castShadow = true;
    const p = pipe ? add(new Mesh(cyl, gold)) : null;
    const ends = ([a, b] as const).map((k): [Joint, Mesh] => {
      const s = add(new Mesh(sph, black));
      s.scale.setScalar(r);
      s.castShadow = true;
      return [k, s];
    });
    bones.push({ a, b, r, m, p, ends });
  };
  bone("hip", "chest", 0.15, false);
  bone("chest", "neck", 0.135, false);
  for (const s of ["l", "r"] as const) {
    bone(`${s}Hip`, `${s}Knee`, 0.075);
    bone(`${s}Knee`, `${s}Ank`, 0.064);
    bone(`${s}Sh`, `${s}El`, 0.056);
    bone(`${s}El`, `${s}Hand`, 0.05);
  }
  const knob = (r: number, mat: Material) => {
    const m = add(new Mesh(sph, mat));
    m.scale.setScalar(r);
    m.castShadow = true;
    return m;
  };
  const gloves = { l: knob(0.065, gold), r: knob(0.065, gold) };
  const bootProp = props?.get("boot");
  const mkBoot = () => {
    const m = bootProp ? new Mesh(bootProp.geometry, gold) : new Mesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), gold);
    m.scale.set(0.15, 0.2, 0.32);
    return add(m);
  };
  const boots = { l: mkBoot(), r: mkBoot() };
  const poleMat = new MeshStandardMaterial({ color: 0xc9d3ea, metalness: 0.8, roughness: 0.25 });
  const shaftGeo = new CylinderGeometry(1, 1, 1, 6);
  const basketGeo = new TorusGeometry(0.06, 0.012, 6, 12);
  const poles: Record<"l" | "r", { shaft: Mesh; basket: Mesh }> = {
    l: { shaft: add(new Mesh(shaftGeo, poleMat)), basket: add(new Mesh(basketGeo, gold)) },
    r: { shaft: add(new Mesh(shaftGeo, poleMat)), basket: add(new Mesh(basketGeo, gold)) },
  };
  // Skis under the boots, tips turned up (the Blender ski, 1.75 m).
  const skiProp = props?.get("ski");
  const skiMat = new MeshStandardMaterial({ color: 0x10131c, roughness: 0.35, metalness: 0.2 });
  const skiTop = new MeshStandardMaterial({ color: 0xf2c75c, metalness: 0.7, roughness: 0.3, emissive: 0x4a3000, emissiveIntensity: 0.5 });
  const mkSki = () => {
    const g = new Group();
    const plank = skiProp ? new Mesh(skiProp.geometry, [skiMat, skiTop]) : new Mesh(new BoxGeometry(0.057, 0.02, 1), skiMat);
    plank.scale.set(1.75, 1.75, 1.75);
    plank.castShadow = true;
    // Named for three-downhill-check, which reports the skis' reach past his disc apart from his body's.
    plank.name = "ski";
    g.add(plank);
    parts.push(plank);
    body.add(g);
    return g;
  };
  const skis = { l: mkSki(), r: mkSki() };
  // The helmet (Blender: shell, visor, crest).
  const head = new Group();
  const helmetProp = props?.get("helmet");
  const helmet = helmetProp ? new Mesh(helmetProp.geometry, [black, visor, gold]) : new Mesh(sph, black);
  helmet.scale.set(0.13, 0.135, 0.14);
  helmet.castShadow = true;
  head.add(helmet);
  parts.push(helmet);
  body.add(head);
  const boltShape = new Shape();
  ([[0.02, 0.13], [-0.07, -0.01], [-0.005, -0.01], [-0.03, -0.13], [0.07, 0.03], [0.005, 0.03]] as const).forEach(([x, y], i) => (i ? boltShape.lineTo(x, y) : boltShape.moveTo(x, y)));
  const bolt = add(new Mesh(new ShapeGeometry(boltShape), new MeshBasicMaterial({ color: 0xf6d27a, side: DoubleSide })));
  const belt = add(new Mesh(new TorusGeometry(0.15, 0.02, 8, 24), gold));
  // The cape: a strip of cloth pinned across the shoulders that streams back and up with speed.
  const CW = 0.5;
  const CL = 0.95;
  const capeGeo = new PlaneGeometry(1, 1, 8, 14);
  const capeMat = rimLight(new MeshPhysicalMaterial({ color: 0xf0bd52, emissive: 0x3a2200, metalness: 0.3, roughness: 0.38, sheen: 1, sheenColor: 0xfff0b0, side: DoubleSide }), 0xffd27a, 1.2);
  const cape = add(new Mesh(capeGeo, capeMat));
  cape.castShadow = true;
  cape.frustumCulled = false;

  const tmp = V(0, 0, 0);
  const place = (m: Mesh, a: Vector3, b: Vector3, r: number) => {
    const d = b.clone().sub(a);
    const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(r, len, r);
    m.quaternion.setFromUnitVectors(up, d.normalize());
  };
  root.pose = (J, { lean = 0, speed = 0.6, t = 0, skiSpread = 0.26, plough = 0 } = {}) => {
    body.rotation.z = -lean * 0.42;
    for (const bn of bones) {
      place(bn.m, J[bn.a], J[bn.b], bn.r);
      if (bn.p) {
        const out = J[bn.a].x < 0 ? -1 : 1;
        place(bn.p, J[bn.a].clone().add(V(out * bn.r * 0.92, 0, 0)), J[bn.b].clone().add(V(out * bn.r * 0.85, 0, 0)), 0.012);
      }
      for (const [k, s] of bn.ends) s.position.copy(J[k]);
    }
    for (const s of ["l", "r"] as const) {
      gloves[s].position.copy(J[`${s}Hand`]);
      boots[s].position.copy(J[`${s}Ank`]).add(V(0, -0.12, -0.03));
      const ps = poles[s];
      place(ps.shaft, J[`${s}Hand`], J[`${s}Basket`], 0.02);
      ps.basket.position.copy(J[`${s}Basket`]).lerp(J[`${s}Hand`], 0.08);
      ps.basket.rotation.x = Math.PI / 2;
      const side = s === "l" ? -1 : 1;
      skis[s].position.set(side * (skiSpread * 0.5 + plough * 0.5), 0.0, -0.08);
      skis[s].rotation.set(0, side * plough, 0);
    }
    head.position.copy(J.head);
    head.lookAt(J.head.clone().add(V(0, -0.15, -1)));
    head.rotateY(Math.PI);
    const back = J.chest.clone().lerp(J.hip, 0.45);
    const fwd = J.neck.clone().sub(J.hip).normalize();
    bolt.position.copy(back).add(V(0, 0, 0.152));
    bolt.quaternion.setFromUnitVectors(V(0, 1, 0), fwd);
    belt.position.copy(J.hip).add(V(0, 0.03, 0));
    belt.quaternion.setFromUnitVectors(V(0, 0, 1), fwd);
    const p = capeGeo.attributes["position"]!;
    const uvA = capeGeo.attributes["uv"]!;
    const sh = J.lSh.clone().lerp(J.rSh, 0.5).add(V(0, 0.02, 0.1));
    const lift = clamp(speed, 0, 1);
    const dir = V(0, -1 + lift * 0.86, 0.35 + lift * 1.05).normalize();
    for (let i = 0; i < p.count; i++) {
      const u = uvA.getX(i);
      const v = 1 - uvA.getY(i);
      const w = CW * (0.85 + 0.5 * v);
      const ripple = Math.sin(v * 7 - t * 15 + u * 2) * 0.07 * v * (0.3 + lift) + Math.sin(u * 9 + t * 11) * 0.02 * v;
      tmp.copy(sh).add(V((u - 0.5) * w, 0, 0)).addScaledVector(dir, v * CL).add(V(0, ripple, ripple * 0.4 * -lift));
      p.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    p.needsUpdate = true;
    capeGeo.computeVertexNormals();
  };
  root.parts = parts;
  root.pose(POSES.stand);
  return root;
}

/* ================================ The push ring and the tuck's arcs ================================ */

export interface PushRing {
  group: Group;
  target: Mesh<RingGeometry, MeshBasicMaterial>;
  approach: Mesh<RingGeometry, MeshBasicMaterial>;
  flash: Mesh<CircleGeometry, MeshBasicMaterial>;
}

export function buildPushRing(scene: Scene): PushRing {
  const group = new Group();
  const mat = (c: number, o: number) => new MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: DoubleSide });
  const target = new Mesh(new RingGeometry(0.98, 1.12, 48), mat(0xf2c75c, 0.95));
  const approach = new Mesh(new RingGeometry(0.96, 1.04, 48), mat(0xffffff, 0.9));
  const flash = new Mesh(new CircleGeometry(1.1, 40), mat(0xffd77a, 0.5));
  target.rotation.x = approach.rotation.x = flash.rotation.x = -Math.PI / 2;
  group.add(target, approach, flash);
  group.visible = false;
  scene.add(group);
  return { group, target, approach, flash };
}

/** One of the tuck's turn-preview arcs on the snow ahead (tucked: wide and gold; standing: tight and faint). */
export function buildArc(scene: Scene, colour: number, opacity: number, w: number, hill: DvHill = DV_FLAT) {
  const m = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, side: DoubleSide }));
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  const n = 24;
  const pos = new Float32Array((n + 1) * 6);
  m.geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
  const idx: number[] = [];
  for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  m.geometry.setIndex(idx);
  return {
    mesh: m,
    set(s0: number, x0: number, h0: number, radius: number, side: number) {
      const pts: [number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 0.9;
        const along = Math.sin(a) * radius;
        const across = (1 - Math.cos(a)) * radius * side;
        const ca = Math.cos(h0), sa = Math.sin(h0);
        pts.push([x0 + across * ca + along * sa, s0 + along * ca - across * sa]);
      }
      for (let i = 0; i < pts.length; i++) {
        const [x, s] = pts[i]!;
        const [x2, s2] = pts[Math.min(pts.length - 1, i + 1)]!;
        const [x1, s1] = pts[Math.max(0, i - 1)]!;
        const dx = x2 - x1, ds = s2 - s1;
        const l = Math.hypot(dx, ds) || 1;
        const nx = ds / l, ns = -dx / l;
        const a = P(x + nx * w, s + ns * w, 0.04, hill);
        const b = P(x - nx * w, s - ns * w, 0.04, hill);
        pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
      }
      m.geometry.attributes["position"]!.needsUpdate = true;
    },
  };
}

/** The reveal's picture: his line in gold on the snow, and a green mark by each gate he took. */
export function buildRevealLine(scene: Scene, line: readonly (readonly [number, number])[], gates: readonly { x: number; s: number; ok: boolean }[], hill: DvHill = DV_FLAT): void {
  if (line.length >= 2) {
    const curve = new CatmullRomCurve3(line.map(([x, s]) => P(x, s, 0.08, hill)));
    scene.add(new Mesh(new TubeGeometry(curve, Math.min(600, line.length * 4), 0.32, 6, false), new MeshBasicMaterial({ color: 0xf2c75c, fog: false })));
    scene.add(new Mesh(new TubeGeometry(curve, Math.min(600, line.length * 4), 0.9, 6, false), new MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.18, depthWrite: false, fog: false })));
  }
  const ok = new MeshBasicMaterial({ color: 0x57e08a, fog: false });
  const bad = new MeshBasicMaterial({ color: 0xe8374a, fog: false });
  const disc = new CircleGeometry(1.0, 20);
  for (const g of gates) {
    const m = new Mesh(disc, g.ok ? ok : bad);
    m.rotation.x = -Math.PI / 2 - Math.atan(hill.slope(g.s));
    m.position.copy(P(g.x + (g.x > 0 ? 3.4 : -3.4), g.s, 0.1, hill));
    scene.add(m);
  }
}
