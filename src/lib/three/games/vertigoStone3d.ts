/**
 * Vertigo's signed look in 3D (every race, vertigoRev 2 on; the December 2026 looks build; display only, never read by the
 * sim). The mockup's own models, cut down for a phone (scripts/three-art/action_models.py), its road, islands, light and
 * finishing curve: a stone road through floating islands, and a polished steel ball that rolls.
 *
 * Where everything stands, and from where it is seen, comes from today's painter itself (castStone): it draws the frame's
 * light, marks and figures, and this canvas under it shows the solid things on the same laid-out course (vertigoView.ts), so
 * a deck, a tile, a platform and the ball are exactly where the sim judges them. The sky, the mountains and the valley are
 * the look's own pictures.
 */
import {
  type BufferGeometry, CanvasTexture, Color, ConeGeometry, CustomBlending, CustomToneMapping, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, FogExp2, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, type Material,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshMatcapMaterial, MeshStandardMaterial, BackSide, BufferGeometry as Geometry, OctahedronGeometry, OneMinusSrcAlphaFactor, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, RepeatWrapping,
  Scene, ShaderChunk, ShaderMaterial, SphereGeometry, SRGBColorSpace, SrcAlphaFactor, Texture, Vector3,
} from "three";
import { courseGhostsMost } from "@/lib/arcade/courseGhosts.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { VG_GAP, VG_GEM_R, VG_GLASS, VG_MOVER, VG_MOVER_LEAD, VG_MOVER_PW, VG_STRIP_IN, VG_STRIP_OUT, VG_TILE_COLS, VG_TILES, VG_U, vgMoverX, vgNext, type VgPiece, type VgState } from "@/lib/arcade/vertigo";
import { drawVertigo, vgLiveView } from "@/lib/arcade/vertigo.renderer";
import { KIT, vertigoArtReady, vgImage } from "@/lib/arcade/vertigoArt.renderer";
import { VG_BALL, type VgBallPose } from "@/lib/arcade/vertigoBall";
import { castStone, ISLE_R, islesWith, pierAt, solid, type Isle, type StoneCast } from "@/lib/arcade/vertigoStone.renderer";
import { VG_HOVER, vgHeading, vgPieceLayout, vgScenePt, vgStateLayout, type VgLayout } from "@/lib/arcade/vertigoView";
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import type { ThreeHost } from "../host";
import { loadProps, type PropSet } from "../loader";
import { RivalGhost3d } from "../rivalGhost3d";
import { foot3d } from "./actionFoot3d";
import type { ThreeView } from "../view";
import type { CameraMatrices } from "../projection";
import { VERTIGOSTONE_3D_BOUNDS, VERTIGOSTONE_3D_URL } from "./vertigoStone3d.data";

const TAU = Math.PI * 2;
const sim = (n: number) => n / VG_U;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Soft noise, 0 to 1, a few octaves deep. */
const cell = (x: number, y: number) => {
  const h = Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263) + 0x51ed27, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
export function noise(x: number, y: number, octaves: number): number {
  let sum = 0;
  let w = 0.5;
  for (let k = 0; k < octaves; k++) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = x - i;
    const v = y - j;
    const a = u * u * (3 - 2 * u);
    const b = v * v * (3 - 2 * v);
    sum += w * lerp(lerp(cell(i, j), cell(i + 1, j), a), lerp(cell(i, j + 1), cell(i + 1, j + 1), a), b);
    w *= 0.5;
    x = x * 2.03 + 3.1;
    y = y * 2.03 + 3.1;
  }
  return sum / (1 - 0.5 ** octaves);
}

/** The mockup's late sun, its sky (what bare metal mirrors) and its finishing curve. */
const SUN = new Vector3(-0.62, 0.6, -0.36).normalize();
const HAZE = "#a9cbe6"; // design-lint-ignore: 3D game art (the air)
const SKY = `uniform vec3 uS; varying vec3 vD;
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.), s=max(dot(d,uS),0.);
 vec3 c=mix(vec3(.62,.80,.95),vec3(.055,.24,.62),smoothstep(0.,.42,pow(y,.72))); c=mix(c,vec3(1.05,.93,.78),exp(-y*15.)*.45); c+=vec3(1.,.82,.55)*(pow(s,6.)*.22+pow(s,300.)*6.);
 c=mix(c,vec3(1.2,1.12,1.),.34*smoothstep(.1,.4,d.y)); if(d.y<0.) c=mix(vec3(.70,.82,.90),vec3(.30,.46,.36),smoothstep(0.,-.5,d.y)); gl_FragColor=vec4(c,1.); }`;
const GRADE = `vec3 CustomToneMapping( vec3 color ) {
 vec3 c=pow(ACESFilmicToneMapping(color),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.30); float l=dot(c,vec3(.3,.59,.11)); return pow(max(mix(vec3(l),c,1.24),0.),vec3(2.2)); }`;
const EXPOSURE = 0.74;

/* ================================ The road, laid as the mockup lays it ================================ */

/** Triangles gathered for one material. */
export class Heap {
  readonly at: number[] = [];
  readonly uv: number[] = [];
  readonly tint: number[] = [];
  readonly ix: number[] = [];
  point(p: readonly number[], u = 0, v = 0, c?: readonly number[]): number {
    this.at.push(p[0]!, p[1]!, p[2]!);
    this.uv.push(u, v);
    if (c) this.tint.push(c[0]!, c[1]!, c[2]!);
    return this.at.length / 3 - 1;
  }
  geometry(): BufferGeometry {
    const g = new Geometry();
    g.setAttribute("position", new Float32BufferAttribute(this.at, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    if (this.tint.length) g.setAttribute("color", new Float32BufferAttribute(this.tint, 3));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    return g;
  }
}
type Profile = readonly (readonly [number, number])[];
interface RibbonOpts {
  step?: number;
  uv?: (u: number, s: number) => readonly [number, number];
  tint?: (u: number, s: number, y: number) => readonly number[];
}
/** A strip along the course: `across(s)` is its outline there, left to right. */
function ribbon(h: Heap, M: VgLayout, s0: number, s1: number, across: (s: number) => Profile, { step = 0.42, uv = (u, s) => [u / 2 + 0.5, s / 4], tint }: RibbonOpts = {}): void {
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  let last: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = lerp(s0, s1, i / n);
    const row = across(s).map(([u, y]) => h.point(vgScenePt(M, s, u, y), ...uv(u, s), tint?.(u, s, y)));
    for (let j = 0; i && j < row.length - 1; j++) h.ix.push(last[j]!, last[j + 1]!, row[j + 1]!, last[j]!, row[j + 1]!, row[j]!);
    last = row;
  }
}
/** A square-edged bar along the course: its two sides and top (each face its own, so its edges stay hard). */
function bar(h: Heap, M: VgLayout, s0: number, s1: number, u0: number, u1: number, y0: number, y1: number): void {
  for (const side of [[[u0, y0], [u0, y1]], [[u0, y1], [u1, y1]], [[u1, y1], [u1, y0]]] as const) ribbon(h, M, s0, s1, () => side);
  for (const [s, turn] of [[s0, 0], [s1, 1]] as const) {
    const q = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => h.point(vgScenePt(M, s, u!, y)));
    h.ix.push(...(turn ? [q[0]!, q[2]!, q[1]!, q[0]!, q[3]!, q[2]!] : [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]));
  }
}

export const ROCK = [0.47, 0.39, 0.33] as const;
export const LEAF = [0.2, 0.4, 0.09] as const;
/** Turf hanging over the edge, then rock. */
function earth(M: VgLayout, s: number, u: number, y: number): readonly number[] {
  const q = vgScenePt(M, s, u);
  const n = noise(q[0] * 1.7 + 3, q[2] * 1.7 + y * 2.2, 3);
  const k = smooth(-0.3, -0.1, y + (n - 0.5) * 0.36);
  return ROCK.map((v, i) => lerp(v * (0.55 + n * 0.95), LEAF[i]! * (0.7 + n * 0.8), k));
}

export const pose = (p: readonly number[], th: number, sx = 1, sy = sx, sz = sx, pitch = 0, roll = 0): Matrix4 =>
  new Matrix4().makeRotationY(-th).multiply(new Matrix4().makeRotationX(pitch)).multiply(new Matrix4().makeRotationZ(roll)).scale(new Vector3(sx, sy, sz)).setPosition(p[0]!, p[1]!, p[2]!);

export interface Road {
  lawn: Heap;
  pave: Heap;
  earth: Heap;
  amber: Heap;
  bronze: Heap;
  stone: Heap;
  glass: Heap;
  kerbs: Matrix4[];
  tufts: Matrix4[];
}
/** The whole course's road, once: everything on it that never moves. */
export function layRoad(L: VgLayout, keep: ((p: VgPiece) => boolean) | null): Road {
  const c = L.course;
  const r = stream(77);
  const out: Road = { lawn: new Heap(), pave: new Heap(), earth: new Heap(), amber: new Heap(), bronze: new Heap(), stone: new Heap(), glass: new Heap(), kerbs: [], tufts: [] };
  c.pieces.forEach((p, i) => {
    if (keep && !keep(p)) return;
    const M = vgPieceLayout(L, i);
    const hw = sim(p.hw);
    const a = sim(p.s1);
    const b = sim(p.s2);
    const put = (s: number, u: number, y: number) => vgScenePt(M, s, u, y);
    if (p.kind === VG_GLASS) {
      ribbon(out.glass, M, a, b, () => [[-hw, 0], [hw, 0]]);
      for (const e of [-1, 1]) bar(out.bronze, M, a, b, e * (hw - 0.035) - 0.035, e * (hw - 0.035) + 0.035, -0.12, 0.03);
      const n = Math.max(1, Math.round((b - a) / 0.8));
      for (let k = 0; k <= n; k++) bar(out.bronze, M, lerp(a, b - 0.05, k / n), lerp(a + 0.05, b, k / n), -hw, hw, -0.14, -0.07);
      return;
    }
    if (p.kind === VG_TILES) {
      for (const u of [-hw * 0.62, hw * 0.62]) bar(out.bronze, M, a, b, u - 0.05, u + 0.05, -0.32, -0.21);
      for (let k = 0; k <= p.rows.length; k++) {
        const s = clamp(sim(p.s1 + k * p.rowLen), a + 0.03, b - 0.03);
        bar(out.bronze, M, s - 0.025, s + 0.025, 0.05 - hw, hw - 0.05, -0.26, -0.21);
      }
      return;
    }
    if (!solid(p)) return;
    ribbon(out.lawn, M, a, b, () => [[-hw + 0.02, -0.012], [0, -0.012], [hw - 0.02, -0.012]], { uv: (u, s) => [u * 0.9, s * 0.9] });
    const left = p.strip < 0 ? hw * 0.6 : hw - 0.27;
    const right = p.strip > 0 ? hw * 0.6 : hw - 0.27;
    ribbon(out.pave, M, a, b, () => [[-left, 0], [0, 0.004], [right, 0]]);
    if (p.strip) {
      const e0 = (hw * VG_STRIP_IN) / 100;
      const e1 = (hw * VG_STRIP_OUT) / 100;
      ribbon(out.amber, M, a, b, () => (p.strip > 0 ? [[e0, 0.006], [e1, 0.006]] : [[-e1, 0.006], [-e0, 0.006]]), { uv: (u, s) => [(Math.abs(u) - e0) / (e1 - e0), s / 1.6] });
      for (const e of [e0, e1]) bar(out.bronze, M, a, b, p.strip * e - 0.018, p.strip * e + 0.018, 0, 0.028);
    }
    // The kerb: the model is four blocks, two units long.
    for (let s = a; s < b - 0.12; s += 2) {
      const f = Math.min(1, (b - s) / 2);
      for (const e of [-1, 1]) out.kerbs.push(pose(put(s + f, e * (hw - 0.071), -0.035), vgHeading(M, s + f), 1, 1, f));
    }
    // The ground it stands on.
    const deep = (s: number, k: number) => {
      const q = put(s, k, 0);
      return noise(q[0] * 0.9 + k * 7, q[2] * 0.9, 3) - 0.5;
    };
    ribbon(out.earth, M, a, b, (s) => {
      const t = 0.36 + 0.64 * smooth(0, 1.3, Math.min(s - a, b - s));
      const d = [1, 2, 3, 4, 5].map((k) => deep(s, k)) as [number, number, number, number, number];
      return [
        [hw, -0.02], [hw + 0.05 + d[0] * 0.1, -0.12], [hw * 0.96 + d[1] * 0.2, -0.3 + d[1] * 0.2], [hw * 0.72 + d[2] * 0.4, (-0.62 + d[2] * 0.6) * t], [d[3] * 0.4, (-0.92 + d[3] * 0.9) * t],
        [-hw * 0.72 + d[4] * 0.4, (-0.62 + d[4] * 0.6) * t], [-hw * 0.96 - d[1] * 0.2, -0.3 + d[0] * 0.2], [-hw - 0.05 - d[2] * 0.1, -0.12], [-hw, -0.02],
      ];
    }, { step: 0.26, tint: (u, s, y) => earth(M, s, u, y) });
    const prev = c.pieces.find((_, j) => vgNext(c, j).includes(i));
    const next = vgNext(c, i).map((j) => c.pieces[j]!);
    const nearOpen = !prev || !solid(prev);
    const farOpen = next.length === 0 || (next.length === 1 && !solid(next[0]!));
    for (const [s, d, open, broken] of [[a, 1, nearOpen, nearOpen || hw > sim(prev.hw) + 0.2], [b, -1, farOpen, farOpen || next.length > 1]] as const) {
      const th = vgHeading(M, s);
      const n = Math.max(1, Math.round(hw));
      const w = (2 * hw - 0.02) / n;
      for (let k = 0; open && k < n; k++) out.kerbs.push(pose(put(s + d * 0.063, -hw + 0.01 + (k + 0.5) * w, -0.045), th + Math.PI / 2, 0.9, 1.1, w / 2));
      if (!broken) continue;
      // Its broken end: earth and stone, leaning in.
      const first = out.earth.at.length / 3;
      const nx = 22;
      for (let j = 0; j <= 5; j++)
        for (let k = 0; k <= nx; k++) {
          const x = (k / nx) * 2 - 1;
          const y = -0.03 - (j / 5) * (0.15 + 0.34 * (1 - Math.abs(x) ** 3));
          const q = put(s, x * hw, y);
          const m = noise(q[0] * 2.6 + x * 5, q[2] * 2.6 + y * 5, 3) - 0.5;
          out.earth.point(put(s + d * (0.01 + 0.16 * (j / 5) + (j ? m * 0.16 : 0)), x * hw * (1 - 0.05 * (j / 5)), y), 0, 0, earth(M, s, x * hw, y));
          if (!j || !k) continue;
          const e = first + j * (nx + 1) + k;
          const f = e - nx - 1;
          out.earth.ix.push(...(d > 0 ? [f - 1, e - 1, e, f - 1, e, f] : [f - 1, e, e - 1, f - 1, f, e]));
        }
    }
    // A high bridge's front, down to the road it leaps from; and at a fork, the brass lip of the way on to one.
    if (p.fl && nearOpen) {
      const q = [[-hw, 0], [hw, 0], [hw, -sim(p.fl)], [-hw, -sim(p.fl)]].map(([u, y]) => out.stone.point(put(a - 0.012, u!, y!)));
      out.stone.ix.push(q[0]!, q[2]!, q[1]!, q[0]!, q[3]!, q[2]!);
    }
    for (const j of next.length > 1 ? vgNext(c, i) : []) {
      const n = c.pieces[j]!;
      if (n.kind !== VG_GAP) continue;
      const N = vgPieceLayout(L, j);
      const wide = sim(n.hw);
      for (const [x0, x1, y] of [[0.34, 0, 0.012], [0.24, 0.17, 0.03], [0.12, 0.05, 0.03]] as const) bar(out.bronze, N, b - x0, b - x1, -wide, wide, 0, y);
    }
    for (const e of [-1, 1])
      for (const [u, y, k, many] of [[e * (hw - 0.2), -0.02, 0.13, p.strip === e ? 0 : 8], [e * (hw + 0.045), -0.13, 0.2, 9]] as const)
        for (let n = Math.floor((b - a) * many); n > 0; n--) {
          const s = a + r() * (b - a);
          const h = k * (0.7 + r() * 0.8);
          out.tufts.push(pose(put(s, u + (r() - 0.5) * 0.07, y), r() * 6, h, h * (0.8 + r() * 0.5), h));
        }
  });
  return out;
}

/* ================================ What grows, and the islands ================================ */

type Tree = "pine" | "oak" | "bush";
const TREES: readonly Tree[] = ["pine", "oak", "bush"];
const TINTS: Readonly<Record<Tree | "tuft", readonly string[]>> = { // design-lint-ignore: 3D game art (leaves)
  pine: ["#6fae4c", "#5c9c4a", "#83bd55"], oak: ["#8fd24a", "#a6da4e", "#74bf44", "#e0c24a"], bush: ["#93d850", "#b4e060", "#f0a8c0", "#7cc648"], tuft: ["#8fdc4a", "#a8e65a", "#6fc23c", "#c8ee72"], // design-lint-ignore: 3D game art (leaves)
};
interface Land {
  at: Matrix4;
  centre: Vector3;
  R: number;
  kind: number;
  trees: Record<Tree, Matrix4[]>;
  trunks: Matrix4[];
}

/* ================================ Paint ================================ */

/** Lit paint: a phone with a GPU has the mockup's own; without one, plain light. */
export interface PaintOpts {
  color?: string;
  map?: Texture | null;
  normalMap?: Texture | null;
  vertexColors?: boolean;
  metalness?: number;
  roughness?: number;
  env?: number;
  emissive?: string;
  glow?: number;
  emissiveMap?: Texture;
  transparent?: boolean;
  opacity?: number;
  double?: boolean;
}

const canvasOf = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
};
const wrapped = (c: HTMLCanvasElement) => {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
};
/** The mockup's turf: soft clumps of two greens and a grain. It meets itself at its edges. */
function turf(): Texture {
  const n = 160;
  const { c, g } = canvasOf(n, n);
  const d = g.createImageData(n, n);
  const r = stream(9);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n;
      const y = j / n;
      const f = (a: number, b: number) => noise((x + a) * 9 + 21, (y + b) * 9 + 35, 3);
      const k = clamp((f(0, 0) * (1 - x) * (1 - y) + f(-1, 0) * x * (1 - y) + f(0, -1) * (1 - x) * y + f(-1, -1) * x * y) * 1.5 - 0.25) + (r() - 0.5) * 0.34;
      d.data.set([lerp(44, 136, k), lerp(104, 184, k), lerp(26, 58, k), 255], (j * n + i) * 4);
    }
  g.putImageData(d, 0, 0);
  return wrapped(c);
}
/** The boost strip's chevrons. */
function chevrons(): Texture {
  const { c, g } = canvasOf(128, 256);
  const l = g.createLinearGradient(0, 0, 128, 0);
  for (const [t, col] of [[0, "#ff8a00"], [0.5, "#ffb21e"], [1, "#ff8a00"]] as const) l.addColorStop(t, col); // design-lint-ignore: 3D game art
  g.fillStyle = l;
  g.fillRect(0, 0, 128, 256);
  g.lineWidth = 17;
  g.strokeStyle = "#fff1be"; // design-lint-ignore: 3D game art
  for (let i = -1; i < 5; i++) {
    g.beginPath();
    g.moveTo(20, i * 64 + 58);
    g.lineTo(64, i * 64 + 20);
    g.lineTo(108, i * 64 + 58);
    g.stroke();
  }
  return wrapped(c);
}
/** A fall of water: streaks that break up on the way down. */
function water(): Texture {
  const w = 48;
  const h = 192;
  const { c, g } = canvasOf(w, h);
  const d = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const e = Math.abs(x / w - 0.5) * 2;
      const n = noise(x * 0.34 + 4, y * 0.03 + noise(x * 0.13, y * 0.05, 2), 4);
      const t = y / h;
      const a = smooth(1, 0.55, e + (n - 0.5) * 0.9 + t * 0.25) * smooth(0.28 + t * 0.1, 0.56, n + 0.16 * (1 - t)) * (1 - smooth(0.62, 1, t)) * smooth(0.02, 0.09, t);
      const v = 205 + 50 * n;
      d.data.set([v * 0.9, v * 0.98, 255, 255 * clamp(a * 1.25)], (y * w + x) * 4);
    }
  g.putImageData(d, 0, 0);
  return wrapped(c);
}
const pictureTexture = (img: HTMLCanvasElement | HTMLImageElement): Texture => {
  const t = new Texture(img);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};

/* ================================ Far off: the sky, the mountains, the valley ================================ */

/** Blended, yet drawn with the solid things and before them: what is see-through is otherwise laid over the whole road. */
const BEHIND = { transparent: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false } as const;
/** A ring of picture round the eye: azimuth along it, the tangent of the height up it. */
function ring(img: HTMLCanvasElement | HTMLImageElement, low: number, high: number, times: number, order: number): Mesh<BufferGeometry, MeshBasicMaterial> {
  const h = new Heap();
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const a = (i / n - 0.5) * TAU;
    // The picture's middle stands straight ahead (−z).
    for (const y of [low, high]) h.point([Math.sin(a) * 100, y * 100, -Math.cos(a) * 100], (i / n - 0.5) * times + 0.5, y === low ? 0.002 : 0.998);
    if (i) h.ix.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1);
  }
  const m = new Mesh(h.geometry(), new MeshBasicMaterial({ map: pictureTexture(img), side: DoubleSide, ...BEHIND, fog: false, toneMapped: false }));
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
}
const FLOOR = -58;
/** The valley's floor in its own picture, and the air between. */
function valley(img: HTMLCanvasElement | HTMLImageElement): Mesh<PlaneGeometry, ShaderMaterial> {
  // It is laid mirrored each way, so it meets itself.
  const t = pictureTexture(img);
  t.wrapS = t.wrapT = 1002 as Texture["wrapS"];
  const m = new Mesh(new PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { map: { value: t }, eye: { value: new Vector3() } },
    vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: `uniform sampler2D map; uniform vec3 eye; varying vec3 w; void main(){ float d=distance(w,eye); vec3 c=texture2D(map,vec2(w.x,-w.z)/400.).rgb*vec3(.5,.56,.52); 
 float a=clamp(1.-exp(-pow(d*.0066,2.))*.86,.14,1.); vec3 air=mix(pow(vec3(112.,150.,164.)/255.,vec3(2.2)),pow(vec3(209.,214.,217.)/255.,vec3(2.2)),smoothstep(140.,700.,d));
 c=pow(mix(pow(c,vec3(1./2.2)),pow(air,vec3(1./2.2)),a),vec3(2.2)); c*=mix(vec3(.84,.74,1.),vec3(1.),smoothstep(140.,700.,d)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -20;
  return m;
}
/** Cloud lying in the valley: soft round puffs that face the eye. */
function clouds(L: VgLayout): InstancedMesh<PlaneGeometry, ShaderMaterial> {
  const r = stream(15);
  const end = sim(L.course.gate);
  const n = Math.round(end * 0.5);
  const g = new PlaneGeometry(2, 1);
  const m = new InstancedMesh(g, new ShaderMaterial({
    ...BEHIND,
    vertexShader: "varying vec2 q; varying float a; void main(){ q=uv*2.-1.; vec4 c=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float s=length(instanceMatrix[0].xyz); a=smoothstep(12.,30.,-c.z)*exp(-c.z*c.z*.00004); c.xy+=position.xy*s; gl_Position=projectionMatrix*c; }",
    fragmentShader: "varying vec2 q; varying float a; void main(){ float r=max(0.,1.-length(q)); gl_FragColor=vec4(.62,.73,.78,r*r*.34*a);\n #include <colorspace_fragment>\n}",
  }), n);
  for (let i = 0; i < n; i++) {
    const p = vgScenePt(L, r() * end, 0);
    const a = r() * TAU;
    const d = 6 + r() * 60;
    m.setMatrixAt(i, pose([p[0] + Math.cos(a) * d, -15 - r() * 22, p[2] + Math.sin(a) * d], 0, 9 + r() * 18));
  }
  m.frustumCulled = false;
  m.renderOrder = -5;
  return m;
}

/* ================================ The view ================================ */

const MOST_TREES = 900;
const REACH = 78;

export class VertigoStoneView implements ThreeView<VgState> {
  protected readonly lite: boolean;
  protected readonly owned: { dispose(): void }[] = [];
  protected readonly paints = new Map<string, Material>();
  protected readonly far: Mesh[];
  protected readonly floor: Mesh<PlaneGeometry, ShaderMaterial>;
  protected readonly sun: DirectionalLight | null = null;
  protected readonly env: Texture | null = null;
  protected readonly lamp: Material & { emissiveIntensity: number };
  /** Amber light from the boost strip reflected in the lower hemisphere. */
  protected readonly stripLight = { value: 0 };
  protected readonly seam: Material & { emissiveIntensity: number };
  /** What the gate's lamps throw on its own stones and the road once it is crossed. */
  protected readonly blaze = new PointLight("#ffc35a", 0, 9, 1.4); // design-lint-ignore: 3D game art (light)
  protected readonly gate: Mesh;
  protected readonly grille: Mesh;
  protected readonly ball = new Group();
  private readonly ghost: RivalGhost3d<Group>;
  protected readonly tiles: Record<"slab" | "weak0" | "weak1", InstancedMesh>;
  protected readonly plats: InstancedMesh;
  protected readonly rods: InstancedMesh;
  protected readonly guides: InstancedMesh;
  protected readonly isles: InstancedMesh[];
  protected readonly woods: Record<Tree, InstancedMesh>;
  protected readonly trunks: InstancedMesh;
  /** What belongs to one course: made when it is first seen, and again when a finish leaves a road out. */
  protected road: { L: VgLayout; keep: string; all: Group } | null = null;
  protected land: { L: VgLayout; spot: string; list: Land[]; all: Group } | null = null;
  protected stood = NaN;
  protected ratio = 1;

  constructor(protected readonly host: ThreeHost, protected readonly props: PropSet) {
    this.lite = host.software;
    const s = host.scene;
    if (host.renderer) {
      ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", GRADE);
      host.renderer.toneMapping = CustomToneMapping;
      host.renderer.toneMappingExposure = EXPOSURE;
      host.renderer.setClearColor("#D1D6D9", 1); // design-lint-ignore: 3D game art (the haze)
    }
    s.fog = new FogExp2(HAZE, 0.0062);
    s.add(new HemisphereLight("#bfe0ff", "#5f7a3a", this.lite ? 2.1 : 0.62)); // design-lint-ignore: 3D game art (light)
    const sun = new DirectionalLight("#ffe2b2", 5); // design-lint-ignore: 3D game art (light)
    sun.position.copy(SUN).multiplyScalar(60);
    s.add(sun, sun.target, this.blaze);
    this.sun = sun;
    if (!this.lite) {
      sun.castShadow = true;
      const R = 11;
      Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 20, far: 90 });
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.02;
      sun.shadow.radius = 3;
      this.env = this.mirror();
      s.environment = this.env;
      s.environmentIntensity = 0.42;
    }
    const sky = ring(vgImage("sky")!, 0, 1.35, 1, -30);
    const top = new Mesh(new ConeGeometry(101, 60, 40, 1, true).translate(0, 164, 0), new MeshBasicMaterial({ color: "#3379c4", side: BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); // design-lint-ignore: 3D game art (sky)
    top.renderOrder = -31;
    top.frustumCulled = false;
    this.floor = valley(vgImage("valley")!);
    this.far = [top, sky, ring(vgImage("range")!, -0.14, 0.31, 5, -10)];
    s.add(...this.far, this.floor);

    const lamp = (this.lamp = this.paint("lamp", { color: "#fff0cc", emissive: "#ffcf72", glow: 2.6 }) as typeof this.lamp); // design-lint-ignore: 3D game art
    this.gate = this.solidOf("gate", { "coat-gate": this.textured("gate", { metalness: 0.12, roughness: 0.78 }), lamp });
    this.grille = this.solidOf("grille", { "coat-grille": this.textured("grille", { metalness: 0.45, roughness: 0.55 }, 2.7) });
    s.add(this.gate, this.grille);

    // The ball: its steel mirrors the road and the sky it was photographed under; what turns on it is the model's.
    const seam = (this.seam = this.paint("seam", { color: "#5a3206", emissive: "#ff9a12", glow: 1.1 }) as typeof this.seam); // design-lint-ignore: 3D game art
    const chrome = this.own(new MeshMatcapMaterial({ matcap: this.own(this.steelPicture()), toneMapped: false, fog: false }));
    if (!this.lite) chrome.onBeforeCompile = (shader) => {
      shader.uniforms["stripLight"] = this.stripLight;
      shader.fragmentShader = "uniform float stripLight;\n" + shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float band = max(0., 1. - abs(normal.y + .55) * 3.);
         outgoingLight += stripLight * vec3(1., .43, .075) * band * band;
         #include <opaque_fragment>`,
      );
    };
    const steel = this.solidOf("ball", {
      chrome, seam,
      gold: this.paint("gold", { color: "#ffb93a", metalness: 1, roughness: 0.18, env: 1.6 }), groove: this.paint("groove", { color: "#20242c", metalness: this.lite ? 0 : 0.6, roughness: 0.4 }), // design-lint-ignore: 3D game art
    });
    this.ball.add(steel);
    this.ball.matrixAutoUpdate = false;
    s.add(this.ball);
    // The opponent in a ranked race: the same ball in their colour, turning with the ground it covers.
    this.ghost = new RivalGhost3d(this.host, () => {
      const root = new Group();
      root.add(steel.clone());
      root.scale.setScalar(VG_BALL.r / 0.3);
      return { root, model: root };
    });

    const many = (geometry: BufferGeometry, material: Material | Material[], most: number, shadow = false) => {
      const m = new InstancedMesh(geometry, material, most);
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = shadow;
      m.receiveShadow = true;
      s.add(m);
      return this.own(m);
    };
    const prop = (name: string) => this.props.get(name)!;
    this.tiles = {
      slab: many(prop("slab").geometry, this.textured("slab"), 420, true),
      weak0: many(prop("weak0").geometry, this.textured("weak0", { color: "#ffb9a0" }), 160, true), // design-lint-ignore: 3D game art
      weak1: many(prop("weak1").geometry, this.textured("weak1", { color: "#ffb9a0" }), 160, true), // design-lint-ignore: 3D game art
    };
    const blue = this.paint("blue", { color: "#bff6ff", emissive: "#4fe2ff", glow: 3.2 }); // design-lint-ignore: 3D game art
    const bronze = this.bronze();
    this.plats = many(prop("plat").geometry, this.list("plat", { "coat-plat": this.textured("plat", { metalness: 0.5, roughness: 0.4 }), lamp: blue }), 24, true);
    this.rods = many(this.own(new CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2)), bronze, 160, true);
    const cut = this.own(new OctahedronGeometry(1, 0));
    this.guides = many(cut, this.paint("guide", { color: "#23c7e8", emissive: "#0aa6cc", glow: 0.75, roughness: 0.1, metalness: 0.1 }), 260); // design-lint-ignore: 3D game art
    (this.guides.material as MeshStandardMaterial).flatShading = true;
    this.isles = [0, 1, 2, 3].map((i) => many(prop(`isle${i}`).geometry, this.textured(`isle${i}`, { env: 0.7 }), 60));
    this.woods = { pine: many(prop("pine").geometry, this.leaves("pine", 0.16), MOST_TREES), oak: many(prop("oak").geometry, this.leaves("oak", 0.2), MOST_TREES), bush: many(prop("bush").geometry, this.leaves("bush", 0.2), MOST_TREES) };
    this.trunks = many(this.own(new CylinderGeometry(0.16, 0.26, 1, 5, 1, true)), this.paint("trunk", { color: "#5b4230", roughness: 1 }), MOST_TREES * 2); // design-lint-ignore: 3D game art
  }

  /* ------------------------------ paint ------------------------------ */

  protected own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }
  protected paint(name: string, o: PaintOpts): Material {
    const had = this.paints.get(name);
    if (had) return had;
    const common = {
      color: new Color(o.color ?? "#ffffff"), map: o.map ?? null, vertexColors: o.vertexColors ?? false, emissive: new Color(o.emissive ?? "#000000"), emissiveIntensity: o.glow ?? 1, // design-lint-ignore: 3D game art
      emissiveMap: o.emissiveMap ?? null, transparent: o.transparent ?? false, opacity: o.opacity ?? 1, depthWrite: !o.transparent, ...(o.double ? { side: DoubleSide } : {}),
    };
    const m = this.lite
      ? new MeshLambertMaterial(common)
      : new MeshStandardMaterial({ ...common, normalMap: o.normalMap ?? null, metalness: o.metalness ?? 0, roughness: o.roughness ?? 0.9, envMapIntensity: o.env ?? 1 });
    this.paints.set(name, m);
    return this.own(m);
  }
  protected bronze(): Material {
    return this.paint("bronze", { color: "#b87a42", metalness: this.lite ? 0 : 0.55, roughness: 0.36, env: 1.2 }); // design-lint-ignore: 3D game art
  }
  protected mapOf(name: string, node = name): Texture | null {
    const m = this.props.get(node)!.material;
    const hit = (Array.isArray(m) ? m : [m]).map((q) => (q as MeshStandardMaterial).map).find(Boolean) ?? null;
    if (hit) hit.anisotropy = 4;
    return hit;
  }
  protected textured(name: string, o: PaintOpts = {}, bright = 1): Material {
    const m = this.paint(name, { map: this.mapOf(name), ...o });
    if (bright !== 1) (m as MeshStandardMaterial).color.setRGB(bright * 0.96, bright, bright * 1.11);
    return m;
  }
  /** Leaves and grass: cut-out cards lit as one soft crown, with a little light through them. */
  protected leaves(name: string, through: number): Material {
    const m = this.paint(name, { map: this.mapOf(name), double: true, env: 0.8 });
    m.alphaTest = 0.42;
    m.onBeforeCompile = (h) => {
      h.fragmentShader = h.fragmentShader
        .replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;\nfloat faceDirection = 1.0;")
        .replace("#include <opaque_fragment>", `outgoingLight += diffuseColor.rgb * vec3(1.0,.92,.55) * ${through.toFixed(2)};\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `vertigo-leaf-${through}-${this.lite}`;
    return m;
  }
  protected list(node: string, by: Record<string, Material>): Material | Material[] {
    const m = this.props.get(node)!.material;
    return Array.isArray(m) ? m.map((q) => by[q.name.split(".")[0]!] ?? Object.values(by)[0]!) : (by[m.name.split(".")[0]!] ?? Object.values(by)[0]!);
  }
  protected solidOf(node: string, by: Record<string, Material>): Mesh {
    const m = new Mesh(this.props.get(node)!.geometry, this.list(node, by));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.matrixAutoUpdate = node === "ball";
    return m;
  }
  /** The ball's photograph, trimmed to its own round. */
  protected steelPicture(): Texture {
    const [x, y, w, h] = KIT.ball;
    const { c, g } = canvasOf(256, 256);
    g.drawImage(vgImage("kit")!, x, y, w, h, -7, -7, 270, 270);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }
  protected mirror(): Texture | null {
    if (!this.host.renderer) return null;
    const sky = new Scene();
    const ball = new SphereGeometry(50, 48, 32);
    const paint = new ShaderMaterial({ side: BackSide, uniforms: { uS: { value: SUN } }, vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: SKY });
    sky.add(new Mesh(ball, paint));
    const pm = new PMREMGenerator(this.host.renderer);
    const env = pm.fromScene(sky, 0, 0.1, 100).texture;
    pm.dispose();
    ball.dispose();
    paint.dispose();
    return this.own(env);
  }

  /* ------------------------------ the course ------------------------------ */

  protected stage(all: Group): void {
    const drop = (o: { geometry?: BufferGeometry; isInstancedMesh?: boolean }) => o.isInstancedMesh ? (o as unknown as InstancedMesh).dispose() : o.geometry?.dispose();
    all.traverse((o) => drop(o as never));
    this.host.scene.remove(all);
  }
  protected setRoad(L: VgLayout, shown: StoneCast["shown"]): void {
    const keep = shown ? L.course.pieces.map((p) => (shown(p) ? 1 : 0)).join("") : "";
    if (this.road?.L === L && this.road.keep === keep) return;
    if (this.road) this.stage(this.road.all);
    const r = layRoad(L, shown);
    const all = new Group();
    const add = (h: Heap, m: Material, cast = false) => {
      if (!h.ix.length) return;
      const q = new Mesh(h.geometry(), m);
      q.frustumCulled = false;
      q.castShadow = cast;
      q.receiveShadow = true;
      all.add(q);
    };
    const paints = this.roadPaints();
    add(r.lawn, paints.lawn);
    add(r.pave, paints.pave);
    add(r.earth, paints.earth);
    add(r.amber, paints.amber);
    add(r.bronze, paints.bronze, true);
    add(r.stone, paints.stone);
    add(r.glass, this.paint("glass", { color: "#c6f3f0", roughness: 0.03, transparent: true, opacity: 0.24, env: 1.8, double: true })); // design-lint-ignore: 3D game art
    const crowd = (name: string, m: Material, list: readonly Matrix4[], cast: boolean) => {
      const q = new InstancedMesh(this.props.get(name)!.geometry, m, Math.max(1, list.length));
      list.forEach((t, i) => q.setMatrixAt(i, t));
      q.count = list.length;
      q.castShadow = cast;
      q.receiveShadow = true;
      q.frustumCulled = false;
      all.add(q);
      return q;
    };
    crowd("kerb", this.textured("kerb"), r.kerbs, true);
    this.tinted(crowd("tuft", this.leaves("tuft", 0.22), r.tufts, false), "tuft");
    this.host.scene.add(all);
    this.road = { L, keep, all };
  }
  /** What the road is made of. */
  protected roadPaints(): Record<"lawn" | "pave" | "earth" | "amber" | "bronze" | "stone", Material> {
    const pave = this.props.get("paving")!.material as MeshStandardMaterial;
    for (const t of [pave.map, pave.normalMap]) if (t && t.wrapS !== RepeatWrapping) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
    const strips = this.paints.get("amber") ? null : this.own(chevrons());
    const grass = this.paints.get("lawn") ? null : this.own(turf());
    return {
      lawn: this.paint("lawn", { map: grass, roughness: 0.95, env: 0.6 }), pave: this.paint("pave", { map: pave.map, normalMap: pave.normalMap, roughness: 0.82, env: 0.8 }),
      earth: this.paint("earth", { vertexColors: true, roughness: 0.96, env: 0.6, double: true }), bronze: this.bronze(), stone: this.paint("stone", { color: "#b9aa8e", roughness: 0.88 }), // design-lint-ignore: 3D game art
      amber: this.paint("amber", { map: strips, ...(strips ? { emissiveMap: strips } : {}), emissive: "#ffffff", glow: 0.42, roughness: 0.4 }), // design-lint-ignore: 3D game art
    };
  }
  protected tinted(m: InstancedMesh, kind: Tree | "tuft"): void {
    const c = new Color();
    const r = stream(m.count + 5);
    for (let i = 0; i < m.count; i++) m.setColorAt(i, c.set(TINTS[kind][Math.floor(r() * TINTS[kind].length)]!).multiplyScalar(0.85 + r() * 0.5));
  }

  /** The islands with what grows on them, the piers that carry the road, and the water that falls from them. */
  protected setLand(L: VgLayout, under?: Isle): void {
    const spot = under?.w.join() ?? "";
    if (this.land?.L === L && this.land.spot === spot) return;
    if (this.land) this.stage(this.land.all);
    const all = new Group();
    const list: Land[] = [];
    const falls = new Heap();
    const stone = this.paint("stone", { color: "#b9aa8e", roughness: 0.88 }); // design-lint-ignore: 3D game art
    // Where each island's top is flat enough to grow on.
    const tops = [0, 1, 2, 3].map((i) => {
      const g = this.props.get(`isle${i}`)!.geometry;
      const P = g.getAttribute("position");
      const N = g.getAttribute("normal");
      const out: Vector3[] = [];
      for (let k = 0; k < P.count; k++) if (N.getY(k) > 0.8 && P.getY(k) > -ISLE_R[i]! * 0.09) out.push(new Vector3(P.getX(k), P.getY(k), P.getZ(k)));
      return out;
    });
    const mid = new Vector3();
    const island = (kind: number, x: number, y: number, z: number, k: number, turn: number, o: { full?: number; clear?: (v: Vector3) => boolean; fall?: boolean } = {}) => {
      const at = new Matrix4().makeRotationY(turn).scale(new Vector3(k, k, k)).setPosition(x, y, z);
      const r = stream(((x * 71 + z * 13) | 0) >>> 0);
      const spots = tops[kind]!;
      const land: Land = { at, centre: new Vector3(x, y, z), R: ISLE_R[kind]! * k * 1.25, kind, trees: { pine: [], oak: [], bush: [] }, trunks: [] };
      const want = (ISLE_R[kind]! * k) ** 2 * (this.lite ? 0.45 : 1) * (o.full ?? 1);
      for (let j = 0, n = 0; j < want * 5 && n < want; j++) {
        // Between a few of its top's own points, so they never stand in rows.
        const a = spots[Math.floor(r() * spots.length)]!;
        const v = a.clone().add(new Vector3((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5));
        if (Math.hypot(v.x, v.z) / ISLE_R[kind]! > 0.9) continue;
        v.applyMatrix4(at);
        if (o.clear?.(v)) continue;
        n++;
        const d = r();
        const tree: Tree = d < 0.34 ? "pine" : d < 0.72 ? "oak" : "bush";
        const h = tree === "bush" ? 0.16 + r() * 0.22 : 0.13 + r() * 0.13;
        land.trees[tree].push(pose(v.toArray(), r() * 6, h));
        if (tree !== "bush") land.trunks.push(pose([v.x, v.y + h * (tree === "pine" ? 1.2 : 1.3), v.z], 0, h * 0.95, h * 3.2, h * 0.95));
      }
      list.push(land);
      if (!o.fall) return;
      const a = r() * TAU;
      const dir = new Vector3(Math.cos(a), 0, Math.sin(a));
      let best = -9;
      const from = new Vector3();
      for (const s of spots) {
        mid.copy(s).applyMatrix4(at).sub(land.centre).setY(0);
        if (mid.length() / (ISLE_R[kind]! * k) < 0.85) continue;
        const q = mid.normalize().dot(dir);
        if (q > best) {
          best = q;
          from.copy(s).applyMatrix4(at);
        }
      }
      if (best < 0) return;
      dir.copy(from).sub(land.centre).setY(0).normalize();
      const w = 0.186 * ISLE_R[kind]! * k;
      const drop = 6 + w * 9;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const out = i ? 0.16 + 0.55 * Math.sqrt(t) * w : -0.12 * w;
        const wide = w * (0.5 + 0.35 * t);
        for (const e of [-1, 1]) falls.point([from.x + dir.x * out - dir.z * e * wide, from.y + 0.02 - drop * t * t, from.z + dir.z * out + dir.x * e * wide], (e + 1) / 2, 1 - t);
        const b = falls.at.length / 3 - 1;
        if (i) falls.ix.push(b - 3, b - 2, b, b - 3, b, b - 1);
      }
    };
    const turns = stream(41);
    for (const q of islesWith(L, under)) {
      const s = q.pier !== undefined ? q.pier : q.k === 0.8 ? pierAt(L, q) : null;
      const [x, y, z] = [q.w[0], q.w[2], -q.w[1]];
      island(q.i, x, y, z, q.k, turns() * TAU, { fall: q === under || turns() < 0.62, ...(q === under ? { full: 2 } : {}), ...(s === null ? {} : { clear: (v: Vector3) => Math.hypot(v.x - x, v.z - z) < 1.1 }) });
      if (s === null) continue;
      for (const u of [-0.55, 0.55]) {
        const p = vgScenePt(L, s, u, -0.5);
        const h = p[1] - (y + 0.2);
        for (const [low, high, tall, up] of [[0.28, 0.2, h, h / 2], [0.32, 0.32, 0.14, h - 0.12], [0.29, 0.29, 0.14, h / 2], [0.4, 0.4, 0.14, 0.15]] as const) {
          const m = new Mesh(new CylinderGeometry(high, low, tall, 14), stone);
          m.position.set(p[0], y + 0.2 + up, p[2]);
          all.add(m);
        }
      }
    }
    // The broad ones the start and the gate stand on.
    const last = L.course.pieces.length - 1;
    const M = vgPieceLayout(L, last);
    const end = vgScenePt(M, sim(L.course.pieces[last]!.s1) + 6.5, 0, -0.74);
    const g = sim(L.course.gate);
    const gate = vgScenePt(M, g, 0);
    const th = vgHeading(M, g);
    island(0, end[0], end[1], end[2], 1.12, 0.6, { clear: (v) => Math.abs((v.x - gate[0]) * Math.cos(th) + (v.z - gate[2]) * Math.sin(th)) < 3 || (v.x - gate[0]) * Math.sin(th) - (v.z - gate[2]) * Math.cos(th) < -0.4 });
    const start = vgScenePt(L, 0.5, 0, -0.52);
    const hw = sim(L.course.pieces[0]!.hw) + 0.9;
    const th0 = vgHeading(L, 0.5);
    island(2, start[0], start[1], start[2] + 1.4, 0.95, 2, { clear: (v) => Math.abs((v.x - start[0]) * Math.cos(th0) + (v.z - start[2]) * Math.sin(th0)) < hw });
    // Bushes at the gate's feet.
    const r = stream(8);
    const foot: Land = { at: new Matrix4(), centre: new Vector3(...gate), R: 3, kind: -1, trees: { pine: [], oak: [], bush: [] }, trunks: [] };
    for (const e of [-1, 1]) for (let i = 0; i < 12; i++) foot.trees.bush.push(pose(vgScenePt(M, g - 0.52 * (r() < 0.75 ? 1 : -1), e * (2.25 + r()), 0.02), r() * 6, 0.1 + r() * 0.12));
    list.push(foot);
    if (falls.ix.length) {
      const wet = this.paints.get("water") ? null : this.own(water());
      const m = new Mesh(falls.geometry(), this.paint("water", { map: wet, ...(wet ? { emissiveMap: wet } : {}), emissive: "#9fc8e6", glow: 0.32, roughness: 0.5, transparent: true, double: true })); // design-lint-ignore: 3D game art
      m.frustumCulled = false;
      all.add(m);
    }
    all.add(this.own(clouds(L)));
    this.host.scene.add(all);
    this.land = { L, spot, list, all };
    this.stood = NaN;
  }

  /** Fills the crowds with the islands near enough to see: done again only as the eye moves on. */
  protected stand(eye: Vector3): void {
    const step = Math.round((eye.x + eye.z * 1.7) / 4);
    if (step === this.stood) return;
    this.stood = step;
    const n = [0, 0, 0, 0];
    const t: Record<Tree, number> = { pine: 0, oak: 0, bush: 0 };
    let trunks = 0;
    const c = new Color();
    for (const q of this.land!.list) {
      const d = q.centre.distanceTo(eye);
      if (d > REACH + q.R) continue;
      if (q.kind >= 0 && n[q.kind]! < 60) this.isles[q.kind]!.setMatrixAt(n[q.kind]!++, q.at);
      if (d > 58) continue;
      for (const tree of TREES) {
        // Far ones keep every other tree.
        const all = q.trees[tree];
        for (let i = 0; i < all.length && t[tree] < MOST_TREES; i += d > 32 ? 2 : 1) {
          this.woods[tree].setMatrixAt(t[tree], all[i]!);
          const h = Math.imul(i * 31 + Math.round(q.centre.x * 10), 2654435761) >>> 0;
          this.woods[tree].setColorAt(t[tree]++, c.set(TINTS[tree][h % TINTS[tree].length]!).multiplyScalar(0.85 + ((h >>> 8) & 255) / 510));
        }
      }
      if (d < 26) for (const m of q.trunks) if (trunks < MOST_TREES * 2) this.trunks.setMatrixAt(trunks++, m);
    }
    this.isles.forEach((m, i) => this.fill(m, n[i]!));
    for (const tree of TREES) this.fill(this.woods[tree], t[tree]);
    this.fill(this.trunks, trunks);
  }
  protected fill(m: InstancedMesh, n: number): void {
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) (m.instanceColor as InstancedBufferAttribute).needsUpdate = true;
  }

  /* ------------------------------ one frame ------------------------------ */

  /** The tiles as they lie, sag and drop this tick, and the platforms where the sim has them. */
  protected moving(k: StoneCast, s: VgState): void {
    const v = k.scene!;
    const L = v.L;
    const n = { slab: 0, weak0: 0, weak1: 0 };
    let plats = 0;
    let rods = 0;
    const B = VERTIGOSTONE_3D_BOUNDS["plat"]!;
    L.course.pieces.forEach((p, i) => {
      if ((p.kind !== VG_TILES && p.kind !== VG_MOVER) || (k.shown && !k.shown(p)) || sim(p.s1) > k.to || sim(p.s2) < k.from) return;
      const M = vgPieceLayout(L, i);
      if (p.kind === VG_MOVER) {
        const m = sim(vgMoverX(p, s.tick));
        const pw = sim(Math.floor((L.course.rules.hw * VG_MOVER_PW) / 100));
        const s0 = sim(p.s1 + VG_MOVER_LEAD);
        const s1 = sim(p.s2 - VG_MOVER_LEAD);
        const at = (s0 + s1) / 2;
        if (plats < 24) this.plats.setMatrixAt(plats++, pose(vgScenePt(M, at, m, -0.04 - B.max[1]!), vgHeading(M, at), (pw * 2) / (B.max[0]! - B.min[0]!), 1, (s1 - s0) / (B.max[2]! - B.min[2]!)));
        const R = sim(p.swing) + pw + 0.25;
        for (const q of [s0 + 0.3, s1 - 0.3]) {
          const th = vgHeading(M, q);
          if (rods > 157) break;
          this.rods.setMatrixAt(rods++, pose(vgScenePt(M, q, 0, -0.42), th, R * 2, 0.07, 0.07));
          for (const e of [-1, 1]) this.rods.setMatrixAt(rods++, pose(vgScenePt(M, q, e * R, -0.42), th, 0.1, 0.16, 0.16));
        }
        return;
      }
      const hw = sim(p.hw);
      const w = (2 * hw) / VG_TILE_COLS;
      const here = !s.route ? !p.route : p.route === s.route;
      p.rows.forEach((bits, r) => {
        const t1 = sim(p.s1 + r * p.rowLen);
        const t2 = r === p.rows.length - 1 ? sim(p.s2) : sim(p.s1 + (r + 1) * p.rowLen);
        if (t2 < k.from || t1 > k.to || (v.gone !== undefined && t1 < v.gone - 0.01)) return;
        const mid = (t1 + t2) / 2;
        const ahead = mid - v.at;
        const th = vgHeading(M, mid);
        for (let col = 0; col < VG_TILE_COLS; col++) {
          const bad = ((bits >> col) & 1) === 1;
          const h = Math.imul(r * 31 + col * 7 + i * 13 + 5, 2654435761) >>> 0;
          let drop = 0;
          if (here && bad && ahead < 1.3) drop = (1.3 - ahead) * 1.6;
          if (here && ahead < -1.1) drop = Math.max(drop, (-1.1 - ahead) * 0.9);
          drop = drop * drop * 0.9;
          if (drop > 30) continue;
          const shake = here && bad && ahead >= 1.3 && ahead < 5.6 && !v.still ? 0.02 * Math.sin(s.tick * 0.57 + r * 1.7 + col * 2.3) : 0;
          const lean = bad ? (((h >>> 8) & 255) / 255 - 0.5) * 0.08 : 0;
          const name = bad ? (h & 1 ? "weak0" : "weak1") : "slab";
          if (n[name] >= this.tiles[name].instanceMatrix.count) continue;
          const tumble = Math.min(1.2, drop * 0.22) * (h & 4 ? 1 : -1);
          this.tiles[name].setMatrixAt(n[name]++, pose(vgScenePt(M, mid, (col - 1) * w, (bad ? -0.018 : 0) - drop), th + (h & 2 ? Math.PI : 0), w * 0.985, bad ? 1.15 : 1, (t2 - t1) * 0.985, lean * 0.6 + tumble, lean + shake + tumble * 0.4));
        }
      });
    });
    for (const name of ["slab", "weak0", "weak1"] as const) this.fill(this.tiles[name], n[name]);
    this.fill(this.plats, plats);
    this.fill(this.rods, rods);
    // The cut stones that mark the fast line.
    let g = 0;
    const r = sim(VG_GEM_R);
    const gems = L.course.gems;
    for (let i = k.guides ?? gems.length; i < gems.length && g < 260; i++) {
      const q = gems[i]!;
      const at = sim(q.s);
      if (at < v.at - 0.2 || at > v.at + 46) continue;
      const w = vgScenePt(vgStateLayout(L, q), at, sim(q.u), VG_HOVER + sim(q.h));
      if (Math.hypot(w[0] - this.eye.x, w[1] - this.eye.y, w[2] - this.eye.z) > 0.8) this.guides.setMatrixAt(g++, pose(w, i * 0.7, r, r * 1.5, r));
    }
    this.fill(this.guides, g);
  }
  protected readonly eye = new Vector3();

  protected roll(p: VgBallPose, alpha: number): void {
    this.ball.visible = alpha > 0.5;
    const to = (v: readonly number[]) => new Vector3(v[0], v[2], -v[1]!);
    const out = to(p.axle);
    const up = to(p.up);
    const back = to(p.ahead).negate();
    const k = (VG_BALL.r / 0.3) * (p.size ?? 1);
    this.ball.matrix.makeBasis(out, up, back).scale(new Vector3(k, k, k)).premultiply(new Matrix4().makeScale(1, p.squash, 1)).setPosition(to(p.centre));
    this.ball.matrixWorldNeedsUpdate = true;
  }

  draw(_state: Readonly<VgState>, _size: CanvasSize, ratio: number): void {
    leave3dIfSlow(this.host);
    this.ratio = ratio;
  }

  /** The 2D layer, the course as it stands this frame, and how much amber light is on the ball: the rolling race (vertigoRoll3d.ts) has its own. */
  protected paint2d(ctx: CanvasRenderingContext2D, s: VgState, size: CanvasSize): void {
    drawVertigo(ctx, s, size, vgLiveView());
  }
  protected lay(k: StoneCast, v: NonNullable<StoneCast["scene"]>, s: VgState): void {
    this.setRoad(v.L, k.shown);
    this.setLand(v.L, v.land);
    this.stand(this.eye);
    this.moving(k, s);
  }
  /** What the rolling race adds over the picture once it is drawn. */
  protected after(_cam: CameraMatrices): void {}
  protected gain(s: VgState): number {
    return s.ended ? 0 : Math.min(1, s.boost / 14);
  }

  // Software GL has no moving sun shadows. Once the ball has left the fixed
  // fall camera, the compositor can keep the last 3D frame. Save a copy for
  // the reflected strip, which still needs the changing 2D nightfall above it.
  private drop: { key: string; scene: HTMLCanvasElement } | null = null;

  /** The 2D layer and what stands under it are one frame, so they are drawn together. */
  overlay(ctx: CanvasRenderingContext2D, state: Readonly<VgState>, size: CanvasSize): void {
    const s = state as VgState;
    const k = castStone(() => this.paint2d(ctx, s, size), !this.lite);
    const v = k.scene;
    if (!v || !k.gate) return;
    let key = "";
    // A rival can still move after our own ball leaves the picture.
    if (v.dropView && this.lite && !this.host.lost && s.ended && courseGhostsMost() === 0) {
      // Test the entire ball against the bottom plane. The side bleed only
      // widens the horizontal view, so it cannot hide a visible ball here.
      const clip = new Matrix4().fromArray(v.cam.proj).multiply(new Matrix4().fromArray(v.cam.view)).elements;
      const a = clip[1]! + clip[3]!, b = clip[5]! + clip[7]!, c = clip[9]! + clip[11]!;
      const centre = k.ball?.pose.centre;
      if (!centre || a * centre[0] + b * centre[2] - c * centre[1] + clip[13]! + clip[15]! < -2 * VG_BALL.r * Math.hypot(a, b, c)) {
        const bleed = this.host.renderer.domElement.dataset;
        key = [size.width, size.height, this.ratio, bleed["bleedL"], bleed["bleedR"], s.tick, ...clip].join();
        if (this.drop?.key === key) {
          foot3d(ctx, this.drop.scene, size, v.holdFoot);
          return;
        }
      }
    }
    this.drop = null;
    this.eye.set(v.eye[0], v.eye[2], -v.eye[1]);
    this.lay(k, v, s);
    const g = k.gate;
    this.gate.matrix.copy(pose(vgScenePt(g.L, g.s, 0, g.lift), vgHeading(g.L, g.s)));
    this.grille.visible = g.grille !== null;
    this.grille.matrix.copy(pose(vgScenePt(g.L, g.s, 0, g.lift + (g.grille ?? 0)), vgHeading(g.L, g.s)));
    // In front of the arch and inside it, where the lamps are.
    this.blaze.position.set(0, 2.6, 1.1).applyMatrix4(this.gate.matrix);
    this.blaze.intensity = Math.max(0, v.lamps - 0.7) * 5;
    this.lamp.emissiveIntensity = 2.6 * (v.lamps / 0.55) ** 1.3;
    const boost = this.gain(s);
    this.stripLight.value = boost;
    this.seam.emissiveIntensity = 1.1 + 2.1 * boost;
    this.ball.visible = false;
    if (k.ball) this.roll(k.ball.pose, k.ball.alpha);
    this.ghost.see((ball, g) => {
      const at = new Vector3(g.gx, g.gz ?? 0, -g.gy).divideScalar(256), by = at.clone().sub(ball.position), far = by.length();
      if (far > 1e-4 && far < 2) ball.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0).cross(by).normalize(), far / VG_BALL.r));
      ball.position.copy(at);
      const c = k.ball?.pose.centre;
      return s.ended || !c ? 0 : clamp((at.distanceTo(new Vector3(c[0], c[2], -c[1])) - 0.2) / 0.5);
    });
    for (const m of this.far) m.position.copy(this.eye);
    this.floor.position.set(this.eye.x, FLOOR, this.eye.z);
    (this.floor.material.uniforms["eye"]!.value as Vector3).copy(this.eye);
    if (this.sun) {
      const c = k.ball ? k.ball.pose.centre : [this.eye.x, -this.eye.z, this.eye.y];
      // Held to whole steps, so the shadows' edges stand still as the ball runs.
      const f = v.fwd;
      const flat = Math.hypot(f[0], f[1]) || 1;
      const q = [c[0]! + (f[0] / flat) * 5, c[2]!, -(c[1]! + (f[1] / flat) * 5)].map((x) => Math.round(x * 2) / 2);
      this.sun.target.position.set(q[0]!, q[1]!, q[2]!);
      this.sun.position.copy(this.sun.target.position).addScaledVector(SUN, 50);
    }
    this.host.setCamera(v.cam);
    this.host.render(size.width, size.height, this.ratio);
    this.after(v.cam);
    if (key && typeof document !== "undefined") {
      const from = this.host.renderer.domElement;
      const scene = document.createElement("canvas");
      scene.width = from.width;
      scene.height = from.height;
      const copy = scene.getContext("2d");
      if (copy) {
        copy.drawImage(from, 0, 0);
        this.drop = { key, scene };
      }
    }
    if (v.rush) this.streak(ctx, v.rush, size);
    foot3d(ctx, this.host.renderer?.domElement, size, v.holdFoot);
  }

  protected readonly smear = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  /** The road nearest the eye streaks toward it: the picture's foot laid over itself, each time a little larger from where the road goes. */
  protected streak(ctx: CanvasRenderingContext2D, k: number, size: CanvasSize): void {
    const from = this.host.renderer?.domElement, g = this.smear;
    if (!from || !g || this.lite) return;
    // Soft anyway, so one pixel to a CSS one; only the last 40% of the picture.
    const w = Math.round(size.width), top = Math.round(size.height * 0.6), h = Math.round(size.height) - top, y = from.height * 0.6, eye = -h * 0.35;
    if (g.canvas.width !== w || g.canvas.height !== h) [g.canvas.width, g.canvas.height] = [w, h];
    g.globalCompositeOperation = "copy";
    g.globalAlpha = 1;
    g.drawImage(from, 0, y, from.width, from.height - y, 0, 0, w, h);
    g.globalCompositeOperation = "source-over";
    // Each time over itself doubles how many places it is blurred from: sixteen in four, so no single one shows.
    g.globalAlpha = 0.5;
    for (let i = 0; i < 4; i++) {
      const s = 1 + 0.0072 * 2 ** i * k;
      g.drawImage(g.canvas, 0, 0, w, h, (w / 2) * (1 - s), eye * (1 - s), w * s, h * s);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    const f = g.createLinearGradient(0, h * 0.18, 0, h * 0.55);
    f.addColorStop(0, "rgba(0,0,0,0)");
    f.addColorStop(1, `rgba(0,0,0,${Math.min(1, k * 2.4)})`);
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-over";
    ctx.drawImage(g.canvas, 0, top, w, h);
    ctx.restore();
  }

  dispose(): void {
    if (this.road) this.stage(this.road.all);
    if (this.land) this.stage(this.land.all);
    for (const m of [...this.far, this.floor]) {
      const q = m.material as MeshBasicMaterial;
      q.map?.dispose();
      q.dispose();
      m.geometry.dispose();
    }
    (this.floor.material.uniforms["map"]!.value as Texture).dispose();
    this.ghost.drop();
    for (const o of this.owned) o.dispose();
    // The models' shapes and pictures are the loader's, kept for the visit.
    this.host.scene.environment = null;
    this.host.scene.fog = null;
    this.host.scene.clear();
    this.host.dispose();
  }
}

export const preloadVertigoStone = (): Promise<unknown> => loadProps(VERTIGOSTONE_3D_URL);
export async function createVertigoStoneView(host: ThreeHost): Promise<VertigoStoneView> {
  const [props] = await Promise.all([loadProps(VERTIGOSTONE_3D_URL), vertigoArtReady()]);
  for (const n of ["sky", "range", "valley", "kit"] as const) if (!vgImage(n)) throw new Error(`no ${n}`);
  return new VertigoStoneView(host, props);
}
