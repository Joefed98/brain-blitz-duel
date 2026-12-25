/**
 * Apex's three signed circuits (racingRev 6; looks build, December 2026; display only, never read by a sim): Sunset Park at
 * dusk, Harbour Run by day and Ridge Loop at night, from the signed mockup's own scene (docs/design/mockups-dec-2026/
 * claude/sports/source/scenes/racing.ts on claude/sports-mockups-b-dec22), laid along the sim's own circuits. Road edges,
 * kerbs, barriers and the alternate lane stand exactly on the sim's lanes (racing3dLayout.ts); everything else stands
 * beyond the tyre walls. Built in chunks round the car; what is far away is drawn with fewer triangles.
 */
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Euler, Float32BufferAttribute, Fog, Group,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion,
  SphereGeometry, SpotLight, Vector3, type CanvasTexture, type Material, type Object3D, type Texture,
} from "three";
import { RACING_LAP_SEGS, RACING_LAPS, RACING_SEG, RACING_V6_TRIAL, racingAltMouth, racingAltOf, racingAltZone, racingCircuitOf, RACING_V2_LIGHTS, type RacingState } from "@/lib/arcade/racing";
import type { ThreeHost } from "../host";
import type { V3 } from "./athleteRig";
import { canvasTex, clamp, dome, envFrom, fbm, glow, lerp, merge, noise2, paint, painted, rng, smooth, sun } from "./nightKit";
import {
  CHUNK, cornerSideAt, FAR_PIECE, headingAt, LAT_M, NODE_LAST, NODES_BEFORE, onOwnGround, otherPartWithin, outfieldReach, pointAt, racingCornerFurniture, racingLanes, racingLineAt, SEG_M,
  type CornerFurniture, type RacingLanes, type RacingPath,
} from "./racing3dLayout";
import { RACING6_LINE, RACING6_SQUARES } from "./racing6Layout";

const N = noise2(11);
const RED = "#c8102e", GOLD = "#e2b04a", NAVY = "#14265e", CREAM = "#f4ecdc"; // design-lint-ignore: 3D game art (circuit paint)
const mixc = (a: readonly number[], b: readonly number[], t: number): number[] => a.map((v, i) => lerp(v, b[i]!, clamp(t)));
type RGB = [number, number, number];
/** A distance in metres as the sim's lateral units. */
const U = (m: number): number => m / LAT_M;

/* ---------------------------------------------------------------- painted surfaces */

const asphalt = (base: readonly number[], streak = 1) =>
  paint(256, 512, (x, y) => {
    const u = x / 256, g = N(x * 1.6, y * 0.11) - 0.5, h = N(x * 0.42 + 50, y * 0.024) - 0.5, f = N(x * 2, y * 1.8) - 0.5;
    const rub = Math.exp(-(((u - 0.434) / 0.026) ** 2)) + Math.exp(-(((u - 0.566) / 0.026) ** 2)), wide = Math.exp(-(((u - 0.5) / 0.17) ** 2));
    const k = (1 + (g * 0.3 + h * 0.26) * streak + f * 0.12) * (1 - 0.3 * rub - 0.17 * wide);
    return base.map((v) => v * k);
  }, { repeat: [1, 1] });
/** Two colours in soft blocks along the road, streaked. */
const blocks = (a: string, b: string, soft = 6) =>
  canvasTex(64, 256, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 256), s = soft / 512;
    for (const [t, c] of [[0, a], [0.25 - s, a], [0.25 + s, b], [0.75 - s, b], [0.75 + s, a], [1, a]] as const) q.addColorStop(t, c);
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 256);
    const R = rng(4);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(20,20,30,${(R() * 0.09).toFixed(3)})`; // design-lint-ignore: 3D game art (wear)
      g.fillRect(R() * 64, 0, 1 + R() * 3, 256);
    }
  }, { repeat: [1, 1] });
const grassTex = (a: readonly number[], b: readonly number[]) =>
  paint(256, 256, (x, y) => {
    // The noise wraps at 256, so the tile does too.
    const g = N(x, y * 0.25) - 0.5, h = (N(x / 16, y / 16) + N(x / 32 + 40, y / 32 + 40)) / 2 - 0.5, f = N(x + 9, y) - 0.5;
    return mixc(a, b, 0.5 + h * 1.3).map((v) => v * (1 + g * 0.4 + f * 0.3));
  }, { repeat: [1, 1] });
const brickTex = () =>
  paint(256, 512, (x, y) => {
    const r = Math.floor(y / 12.8), X = x + ((r & 1) * 32) / 2, j = X % 32 < 1.6 || y % 12.8 < 1.6;
    const t = N(Math.floor(X / 32) * 7.7 + 3, r * 3.1), g = N(x * 1.6, y * 0.6) - 0.5, u = x / 256;
    const rub = Math.exp(-(((u - 0.32) / 0.06) ** 2)) + Math.exp(-(((u - 0.68) / 0.06) ** 2));
    const k = (j ? 0.66 : 0.86 + t * 0.3) * (1 + g * 0.22) * (1 - rub * 0.25);
    return [232 * k, 178 * k, 128 * k];
  }, { repeat: [1, 1] });
const slabTex = (base: RGB, joints: number) =>
  paint(256, 512, (x, y) => {
    const j = y % (512 / joints) < 3 || (joints > 2 && Math.abs(x - 128) < 1.5), g = N(x * 1.6, y * 0.12) - 0.5, u = x / 256;
    const rub = Math.exp(-(((u - 0.32) / 0.05) ** 2)) + Math.exp(-(((u - 0.68) / 0.05) ** 2));
    const k = (j ? 0.62 : 0.95 + N(9, Math.floor((y * joints) / 512) * 3.3) * 0.12) * (1 + g * 0.24) * (1 - rub * 0.28);
    return base.map((v) => v * k);
  }, { repeat: [1, 1] });

/* ---------------------------------------------------------------- geometry along the circuit */

/** A point of a cross-section: metres from the centre line (+ right), metres up, and u. */
type Pt = readonly [number, number, number];
/** A strip along nodes i0…i1 with cross-section `prof(i)`, relative to `o`; `tile` lays the texture over the ground instead. */
function strip(path: RacingPath, o: V3, i0: number, i1: number, prof: (i: number) => readonly Pt[], vm: number, tile = 0): BufferGeometry {
  const P: number[] = [], T: number[] = [], I: number[] = [];
  let k = 0;
  for (let i = i0; i <= i1; i++) {
    const row = prof(i);
    k = row.length;
    for (const [x, y, u] of row) {
      const q = pointAt(path, i * RACING_SEG, U(x), y);
      P.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
      if (tile) T.push(q[0] / tile, q[2] / tile);
      else T.push(u, (i * SEG_M) / vm);
    }
    if (i > i0) for (let j = 0; j < k - 1; j++) {
      const a = (i - i0 - 1) * k + j;
      I.push(a, a + 1, a + k, a + 1, a + k + 1, a + k);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new Float32BufferAttribute(T, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** Flat strip facing up between two offsets (metres). */
const flat = (a: number, b: number, y: number): Pt[] => (a < b ? [[a, y, 0], [b, y, 1]] : [[b, y, 1], [a, y, 0]]);

/** The runs of i0…i1 where `on` holds, each closed on its last node. */
function spans(i0: number, i1: number, on: (i: number) => boolean): [number, number][] {
  const out: [number, number][] = [];
  let from: number | null = null;
  for (let i = i0; i < i1; i++) {
    if (on(i)) from ??= i;
    else if (from !== null) {
      out.push([from, i]);
      from = null;
    }
  }
  if (from !== null) out.push([from, i1]);
  return out;
}
const lapSeg = (i: number): number => ((i % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS;

/* ---------------------------------------------------------------- trees */

/** A pine: skirts of drooping boughs, each edge cut into branch tips. Unit height. */
function pine(seed: number, K: number, n: number): BufferGeometry {
  const R = rng(seed), gs = [painted(new CylinderGeometry(0.014, 0.026, 0.3, 5).translate(0, 0.15, 0).toNonIndexed(), () => [0.12, 0.07, 0.05])];
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1), y0 = 0.13 + 0.72 * t, r = 0.235 * Math.pow(1 - t, 0.85) + 0.03, h = (0.2 - 0.07 * t) * (K < 7 ? 1.5 : 1), P: number[] = [], C: number[] = [], turn = R() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283, d = 6.283 / n, L = r * (0.8 + R() * 0.38), dr = (0.03 + R() * 0.05) * (1.2 - t);
      const v = (q: number, rr: number, y: number) => [Math.cos(q) * rr, y, Math.sin(q) * rr];
      const top = v(a, 0.004, y0 + h), tip = v(a, L, y0 - dr), l = v(a - d * 0.62, r * 0.56, y0 + 0.012), m = v(a + d * 0.62, r * 0.56, y0 + 0.012);
      const lo = [0.018, 0.05, 0.026], hi = [0.09, 0.19, 0.07], md = [0.04, 0.105, 0.044];
      P.push(...top, ...m, ...tip, ...top, ...tip, ...l);
      C.push(...lo, ...md, ...hi, ...lo, ...hi, ...md);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("color", new Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    const q = g.getAttribute("normal"), v = new Vector3();
    for (let i = 0; i < q.count; i++) {
      v.set(q.getX(i) + P[i * 3]! * 6, Math.abs(q.getY(i)) + 0.35, q.getZ(i) + P[i * 3 + 2]! * 6).normalize();
      q.setXYZ(i, v.x, v.y, v.z);
    }
    gs.push(g);
  }
  return merge(gs, true);
}
/** A broad park tree: a crown of leaf clumps over a trunk. Unit height. */
function oak(seed: number, n: number, seg: number): BufferGeometry {
  const R = rng(seed), gs = [painted(new CylinderGeometry(0.022, 0.04, 0.42, 6).translate(0, 0.21, 0), () => [0.13, 0.08, 0.055])];
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, e = (i + R()) / n, rr = 0.24 * Math.sqrt(1 - (e * 1.6 - 0.75) ** 2 * 0.7), x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = 0.45 + e * 0.38, s = (0.13 + R() * 0.07) * (n < 12 ? 1.35 : 1);
    const g = new SphereGeometry(1, seg, Math.ceil(seg * 0.7)), P = g.getAttribute("position");
    for (let j = 0; j < P.count; j++) {
      const vx = P.getX(j), vy = P.getY(j), vz = P.getZ(j), m = 0.72 + 0.55 * fbm(N, vx * 2.6 + i * 9 + 40, vy * 2.6 + vz * 2.9 + 40, 3);
      P.setXYZ(j, vx * m * s + x, vy * m * s * 0.82 + y, vz * m * s + z);
    }
    g.computeVertexNormals();
    gs.push(painted(g, (_x, yy) => {
      const k = smooth(0.32, 0.95, yy) * 0.75 + 0.25 + (R() - 0.5) * 0.22;
      return [0.085 * k, 0.17 * k, 0.045 * k];
    }));
  }
  return merge(gs, true);
}

/* ---------------------------------------------------------------- the three places */

export type Place = 0 | 1 | 2;
interface Air {
  fog: [string, number, number];
  hemi: [string, string, number];
  sun: { colour: string; power: number; from: V3 };
  env: Parameters<typeof envFrom> extends [unknown, unknown, ...infer E] ? E : never;
  sky: () => CanvasTexture;
  /** Far hills: radius, height, colour at the top and the foot, roughness. */
  ridges: readonly (readonly [number, number, string, string, number, number])[];
}
const AIR: readonly Air[] = [
  {
    fog: ["#e58f6e", 60, 520], // design-lint-ignore: 3D game art (Sunset Park's haze)
    hemi: ["#b7a6ff", "#7a5a3a", 0.7], // design-lint-ignore: 3D game art (Sunset Park's fill)
    sun: { colour: "#ffc48a", power: 3.9, from: [-10, 17, 8] }, // design-lint-ignore: 3D game art (Sunset Park's sun)
    env: ["#6a63b0", "#ff9d6c", "#5c4a44", [{ dir: [0.3, 0.24, -1], size: 7, color: "#ffc684", power: 26 }, { dir: [0.5, 1, 0.9], size: 14, color: "#c9c4ff", power: 3.4 }, { dir: [-1, 0.3, 0.4], size: 8, color: "#ffb0a0", power: 3 }], 0.85], // design-lint-ignore: 3D game art (Sunset Park's reflections)
    ridges: [[620, 74, "#8d5480", "#e08a72", 2, 0.7], [560, 40, "#6d4470", "#c87868", 5, 1.2], [500, 20, "#4d3a55", "#96605e", 8, 2]], // design-lint-ignore: 3D game art (Sunset Park's hills)
    sky: () =>
      paint(1024, 512, (x, y) => {
        const h = (1 - y / 512 - 0.5) * 2, hh = clamp(h), u = x / 1024;
        if (h < -0.02) return [150, 96, 92];
        const base = hh < 0.07 ? mixc([255, 196, 120], [255, 146, 92], hh / 0.07) : hh < 0.22 ? mixc([255, 146, 92], [206, 96, 128], (hh - 0.07) / 0.15) : hh < 0.46 ? mixc([206, 96, 128], [92, 74, 150], (hh - 0.22) / 0.24) : mixc([92, 74, 150], [36, 44, 108], (hh - 0.46) / 0.4);
        const du = (((u - 0.79 + 1.5) % 1) - 0.5) * 6.283;
        // The cloud wraps round the seam behind the start.
        const c = (X: number) => fbm(N, X / 35, y / 4.5, 5), w = lerp(c(x), c(x - 1024), smooth(0.8, 1, u)), m = smooth(0.47, 0.6, w) * Math.exp(-((hh - 0.26) ** 2) * 14);
        const lit = mixc([255, 190, 128], [150, 70, 118], hh * 2.4), dv = (((u - 0.08 + 1.5) % 1) - 0.5) * 6.283, sg = Math.exp(-(du * du + (hh - 0.15) ** 2 * 3.2) * 26) + 0.8 * Math.exp(-(dv * dv * 0.6 + (hh - 0.1) ** 2 * 3.2) * 14), dsk = smooth(0.0016, 0.001, du * du + (hh - 0.15) ** 2 * 2.47), q = mixc(base, lit, m * 0.8);
        return [Math.min(255, q[0]! + sg * 90 + dsk * 255), Math.min(255, q[1]! + sg * 80 + dsk * 255), Math.min(255, q[2]! + sg * 36 + dsk * 120)];
      }),
  },
  {
    fog: ["#b9dbee", 90, 620], // design-lint-ignore: 3D game art (Harbour Run's haze)
    hemi: ["#cfe6ff", "#8a8f98", 0.9], // design-lint-ignore: 3D game art (Harbour Run's fill)
    sun: { colour: "#fff1d6", power: 4.1, from: [-13, 24, -7] }, // design-lint-ignore: 3D game art (Harbour Run's sun)
    env: ["#5f9be0", "#cfe6f5", "#7d8590", [{ dir: [-0.42, 0.62, -0.75], size: 5, color: "#fff4de", power: 30 }, { dir: [0.4, 1, 0.8], size: 16, color: "#eaf4ff", power: 2.6 }], 0.85], // design-lint-ignore: 3D game art (Harbour Run's reflections)
    ridges: [[700, 46, "#86a9c6", "#b9d8ea", 4, 0.6]], // design-lint-ignore: 3D game art (Harbour Run's far coast)
    sky: () =>
      paint(1024, 512, (x, y) => {
        const h = (1 - y / 512 - 0.5) * 2, hh = clamp(h);
        if (h < -0.02) return [150, 180, 200];
        const base = hh < 0.16 ? mixc([206, 232, 246], [128, 190, 236], hh / 0.16) : mixc([128, 190, 236], [38, 98, 190], (hh - 0.16) / 0.5);
        const k = smooth(0.8, 1, x / 1024), c = (X: number, Y: number, o: number) => lerp(fbm(N, X / 55, Y / 26, o), fbm(N, (X - 1024) / 55, Y / 26, o), k);
        const m = smooth(0.5, 0.62, c(x, y, 5)) * smooth(0.02, 0.1, hh) * smooth(0.62, 0.3, hh), sh = clamp((c(x + 7, y + 8, 4) - 0.42) * 3);
        return mixc(base, mixc([255, 255, 255], [178, 196, 220], sh), m * 0.95);
      }),
  },
  {
    fog: ["#3c3d72", 60, 460], // design-lint-ignore: 3D game art (Ridge Loop's haze)
    hemi: ["#7f93e6", "#2f2a3c", 1.25], // design-lint-ignore: 3D game art (Ridge Loop's fill)
    sun: { colour: "#b9c8ff", power: 2.3, from: [12, 20, -5] }, // design-lint-ignore: 3D game art (Ridge Loop's moonlight)
    env: ["#28336e", "#54508a", "#1b1d33", [{ dir: [0.3, 0.5, -1], size: 6, color: "#dfe6ff", power: 12 }, { dir: [-0.6, 0.9, 0.7], size: 10, color: "#ffd9a0", power: 6 }, { dir: [0.9, 0.7, 0.3], size: 7, color: "#ffd9a0", power: 5 }], 0.9], // design-lint-ignore: 3D game art (Ridge Loop's reflections)
    ridges: [[620, 110, "#30356e", "#4a4a86", 3, 0.8], [540, 54, "#232752", "#3b3a70", 7, 1.2]], // design-lint-ignore: 3D game art (Ridge Loop's mountains)
    sky: () =>
      paint(1024, 512, (x, y) => {
        const h = (1 - y / 512 - 0.5) * 2, hh = clamp(h);
        if (h < -0.02) return [40, 38, 70];
        const base = hh < 0.12 ? mixc([96, 84, 140], [48, 58, 122], hh / 0.12) : mixc([48, 58, 122], [12, 18, 54], (hh - 0.12) / 0.5);
        const k = smooth(0.8, 1, x / 1024), c = (X: number) => fbm(N, X / 45, y / 6.5, 5), m = smooth(0.48, 0.66, lerp(c(x), c(x - 1024), k)) * Math.exp(-((hh - 0.2) ** 2) * 18);
        const du = (x / 1024 - 0.789) * 6.283, dv = (hh - 0.265) * 1.571, r = Math.hypot(du, dv), moon = smooth(0.046, 0.041, r), crat = fbm(N, x / 3.5, y / 3.5, 3), halo = Math.exp(-r * r * 40);
        const st = hh > 0.16 && N(x * 1.86 + 3, y * 1.86) > 0.965 && N(x * 1.86 + 40, y * 1.86 + 9) > 0.55 ? 150 : 0;
        const o = mixc(base, [128, 122, 176], m * 0.75).map((v, i) => v + halo * [70, 84, 120][i]! + st * (1 - m));
        return mixc(o, [252 - crat * 34, 246 - crat * 34, 228 - crat * 30], moon);
      }),
  },
];

interface Mats {
  road: Material; apron: Material; line: Material; kerb: Material; wall: Material; ground: Material; run: Material; gravel: Material; skirt: Material; amber: Material; chequer: Material;
  lane: Material; laneKerb: Material; laneWall: Material; stone: Material; cream: Material; frame: Material; dark: Material; lamp: Material; tree: Material; box: Material; rock: Material; lining: Material; portal: Material; ring: Material; crowd: Material; step: Material; pit: Material; hedge: Material;
}
export interface Gantry6 {
  group: Group;
  lamps: Mesh[][];
  glows: Object3D[];
  on: Material;
  off: Material;
}
interface Lane {
  side: 1 | -1;
  zone: (i: number) => 0 | 1 | 2;
  /** Metres from the centre line: the road side of the divider, its lane side, the tyre wall. */
  a: number;
  b: number;
  c: number;
}

const WALL_H = 0.92;
/** The tyre wall: its face exactly on the sim's line, a seam and a rounded top standing outside it. */
const wallProf = (side: 1 | -1, at: number, h = WALL_H): Pt[] => {
  const p: [number, number, number][] = [[0, 0, 0], [0, h * 0.44, 0.22], [0.035, h * 0.47, 0.25], [0, h * 0.5, 0.28], [0, h * 0.86, 0.42], [0.1, h, 0.52], [0.34, h, 0.66], [0.45, h * 0.88, 0.76], [0.45, 0, 1]];
  const q = p.map(([x, y, u]): Pt => [side * (at + x), y, u]);
  return side > 0 ? q : q.reverse();
};
/** The low gold and navy kerb between the road and the lane: both faces on the sim's lines. */
const dividerProf = (side: 1 | -1, a: number, b: number, h: number): Pt[] => {
  const m = (b - a) * 0.22, q: Pt[] = [[side * a, 0, 0], [side * a, h * 0.8, 0.25], [side * (a + m), h, 0.4], [side * (b - m), h, 0.6], [side * b, h * 0.8, 0.75], [side * b, 0, 1]];
  return side > 0 ? q : q.reverse();
};
const LANE_KERB_H = 0.42;
/** Trees nearer than this many chunks have every bough. */
const NEAR_CHUNKS = 3;

/** One circuit's place: its materials, its sky and light, and the pieces the view asks for. */
export class Racing6World {
  readonly place: Place;
  readonly lanes: RacingLanes;
  readonly gantry: Gantry6;
  readonly sun: DirectionalLight;
  private readonly m: Mats;
  private readonly lane: Lane | null;
  private readonly road: number;
  private readonly kerb: number;
  private readonly wall: number;
  private readonly trees: { full: BufferGeometry; low: BufferGeometry }[];
  private readonly furniture: CornerFurniture[];
  private readonly sky = new Group();
  private readonly base: Mesh;
  private readonly lights: (SpotLight | PointLight)[] = [];
  private readonly boards = new Map<number, Material>();
  private readonly signs = new Map<number, Material>();
  private readonly free: (() => void)[] = [];
  private readonly shared: BufferGeometry[] = [];
  private readonly aids: number;
  private readonly boxGeo = new BoxGeometry(2.44, 2.58, 12.2);
  private readonly domeGeo = new SphereGeometry(0.14, 10, 5, 0, 6.283, 0, 1.571);
  private readonly glowMat: PointsMaterial;

  constructor(private readonly host: ThreeHost, readonly path: RacingPath, state: Readonly<RacingState>) {
    this.place = racingCircuitOf(state.seed) as Place;
    this.lanes = racingLanes(state.lv);
    this.road = this.lanes.road * LAT_M;
    this.kerb = this.lanes.kerb * LAT_M;
    this.wall = this.lanes.wall * LAT_M;
    this.aids = state.lv ? state.lv.aids : 1;
    this.furniture = racingCornerFurniture(state);
    const plan = racingAltOf(state), mouth = racingAltMouth(state);
    this.lane = plan ? { side: plan.side as 1 | -1, zone: (i) => racingAltZone(plan, mouth, lapSeg(i)), a: this.kerb, b: this.kerb + RACING_V6_TRIAL.divider * LAT_M, c: this.wall } : null;
    this.m = this.materials();
    this.trees = this.place === 2
      ? [{ full: pine(3, 9, 12), low: pine(3, 5, 7) }, { full: pine(9, 8, 12), low: pine(9, 5, 7) }]
      : [{ full: pine(3, 9, 12), low: pine(3, 5, 7) }, { full: oak(5, 15, 10), low: oak(5, 7, 6) }, { full: pine(9, 8, 12), low: pine(9, 5, 7) }, { full: oak(8, 15, 10), low: oak(8, 7, 6) }];
    for (const t of this.trees) this.shared.push(t.full, t.low);
    this.shared.push(this.boxGeo, this.domeGeo);
    const spot = glow("#ffffff", 1).material; // design-lint-ignore: 3D game art (lamp glow)
    this.glowMat = new PointsMaterial({ map: spot.map, color: this.lampColour(), size: 2.1, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, fog: false });

    const s = host.scene, A = AIR[this.place]!;
    // The signed look is drawn at the fork, so Harbour Run's and Ridge Loop's light and sky come from where they stand there. Sunset
    // Park's is signed at the line too, where its sun already falls as drawn.
    const turn = this.place ? this.forkHeading() : 0, ct = Math.cos(turn), st = Math.sin(turn), about = ([x, y, z]: V3): V3 => [x * ct - z * st, y, x * st + z * ct];
    this.sky.rotation.y = -turn;
    const t = A.sky();
    this.sky.add(dome(t, 900));
    A.ridges.forEach(([r, h, a, b, k, j], i) => this.sky.add(this.ridge(r, h, a, b, k, j, -6 + i)));
    if (this.place === 0) this.sky.add(this.treeline("#33402a", 430, 17)); // design-lint-ignore: 3D game art (far treeline)
    if (this.place === 2) this.sky.add(this.city());
    s.add(this.sky);
    s.fog = new Fog(...A.fog);
    if (host.renderer) this.free.push(envFrom(host.renderer, s, A.env[0], A.env[1], A.env[2], A.env[3].map((p) => ({ ...p, dir: about(p.dir as V3) })), A.env[4]));
    s.add(new HemisphereLight(...A.hemi));
    this.sun = sun(s, A.sun.colour, A.sun.power, about(A.sun.from).map((v) => v * 2.4) as unknown as V3, [0, 0, 0], host.software ? 0 : 30, 2048, 3);
    this.base = this.floor();
    s.add(this.base);
    if (this.place === 1) {
      this.ships();
      this.forkCrane();
    }
    if (this.place === 2) this.forkRock();
    this.gantry = this.buildGantry();
    s.add(this.gantry.group);
    if (this.place === 2 && !host.software) {
      // The road's own lamps: two that follow the car, and the tunnel's light on it while it is inside.
      for (let i = 0; i < 2; i++) {
        const l = new SpotLight("#ffe0ae", 420, 30, 0.95, 0.8, 1.7); // design-lint-ignore: 3D game art (road lamps)
        this.lights.push(l);
        s.add(l, l.target);
      }
      const p = new PointLight("#ffb35c", 0, 18, 1.7); // design-lint-ignore: 3D game art (tunnel light)
      this.lights.push(p);
      s.add(p);
    }
  }

  private lampColour(): string {
    return ["#ffb347", "#ffa21c", "#ff9d3a"][this.place]!; // design-lint-ignore: 3D game art (lane lamps)
  }

  private mat(o: { map?: Texture; color?: string; rough?: number; metal?: number; env?: number; double?: boolean; vertex?: boolean; glow?: [string, number]; flat?: boolean }): Material {
    const common = { color: o.color ?? "#ffffff", map: o.map ?? null, vertexColors: o.vertex ?? false, side: o.double ? DoubleSide : 0, ...(o.glow ? { emissive: o.glow[0], emissiveIntensity: o.glow[1] } : {}) } as const; // design-lint-ignore: 3D game art (plain white base)
    if (this.host.software) return new MeshLambertMaterial(common);
    return new MeshStandardMaterial({ ...common, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 0.55, flatShading: o.flat ?? false });
  }

  private materials(): Mats {
    const P = this.place, tar: RGB[] = [[78, 80, 94], [72, 78, 90], [74, 78, 98]];
    const grass = P === 0 ? grassTex([116, 122, 58], [78, 98, 46]) : P === 2 ? grassTex([58, 66, 70], [38, 48, 54]) : paint(512, 512, (x, y) => {
      const j = x % 256 < 3 || y % 256 < 3, g = N(x, y * 0.25) - 0.5, f = (N(x / 16, y / 16) + N(x / 32, y / 32)) / 2 - 0.5, t = N(Math.floor(x / 256) * 9 + 2, Math.floor(y / 256) * 7), k = (j ? 0.68 : 0.92 + t * 0.14) * (1 + g * 0.18 + f * 0.3);
      return [118 * k, 124 * k, 132 * k];
    }, { repeat: [1, 1] });
    const sand = P === 0 ? [196, 160, 116] : P === 1 ? [176, 170, 156] : [104, 102, 120];
    const gravel = paint(128, 128, (x, y) => {
      const k = 0.78 + N(x * 2, y * 2) * 0.3 + (N(x + 40, y + 9) - 0.5) * 0.25;
      return sand.map((v) => v * k);
    }, { repeat: [1, 1] });
    const chequer = canvasTex(RACING6_SQUARES * 32, 64, (g) => {
      for (let i = 0; i < RACING6_SQUARES; i++) for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#15171f" : "#f6f3ec"; // design-lint-ignore: 3D game art (chequered line)
        g.fillRect(i * 32, j * 32, 32, 32);
      }
    }, { repeat: [1, 1] });
    const worn = paint(64, 256, (x, y) => {
      const k = 0.86 + (N(x * 0.7, y * 0.12) - 0.5) * 0.34;
      return [255 * k, 168 * k, 22 * k];
    }, { repeat: [1, 1] });
    const st = paint(128, 128, (x, y) => {
      const r = Math.floor(y / 16), X = x + (r & 1) * 16, j = X % 32 < 1.5 || y % 16 < 1.5, k = (j ? 0.6 : 0.85 + N(Math.floor(X / 32) * 5, r * 3) * 0.3) * (0.9 + N(x, y) * 0.2);
      return [222 * k, 196 * k, 168 * k];
    }, { repeat: [1, 1] });
    const steel = canvasTex(256, 128, (g) => {
      g.fillStyle = "#e4e4e4"; // design-lint-ignore: 3D game art (container steel)
      g.fillRect(0, 0, 256, 128);
      for (let x = 7; x < 250; x += 7) {
        const q = g.createLinearGradient(x, 0, x + 7, 0);
        for (const [t, v] of [[0, 255], [0.35, 237], [0.55, 156], [0.8, 185], [1, 255]] as const) q.addColorStop(t, `rgb(${v},${v},${v})`); // design-lint-ignore: 3D game art (container ribs)
        g.fillStyle = q;
        g.fillRect(x, 7, 7, 114);
      }
      g.fillStyle = "#c9c9c9"; // design-lint-ignore: 3D game art (container frame)
      for (const [x, y, w, h] of [[0, 0, 256, 6], [0, 122, 256, 6], [0, 0, 6, 128], [250, 0, 6, 128]] as const) g.fillRect(x, y, w, h);
    });
    const rock = P === 2 ? paint(256, 256, (x, y) => {
      const v = lerp(fbm(N, x / 20, y / 15, 5), fbm(N, (x - 256) / 20, y / 15, 5), x / 256), k = 0.45 + v * 1.05;
      return [150 * k, 142 * k, 158 * k];
    }, { repeat: [1, 1] }) : null;
    const tile = P === 2 ? paint(256, 256, (x, y) => {
      const k = (y % 64 < 2 || x % 32 < 1 ? 0.7 : 1) * (0.9 + N(x * 1.4, y * 0.4) * 0.2);
      return [214 * k, 200 * k, 184 * k];
    }, { repeat: [1, 1] }) : null;
    const lane = P === 0 ? brickTex() : P === 1 ? slabTex([168, 158, 138], 4) : slabTex([176, 168, 164], 2);
    const crowd = canvasTex(256, 128, (g) => {
      g.fillStyle = "#3d4162"; // design-lint-ignore: 3D game art (stand)
      g.fillRect(0, 0, 256, 128);
      const R = rng(9), shirts = [RED, "#e9edf6", "#1b3f9c", "#d8a63c", "#39415a", RED, "#2d7d74"], skin = ["#8a5a3c", "#e2b190", "#c98f68", "#5b3a28", "#f0c5a4"]; // design-lint-ignore: 3D game art (crowd)
      for (let r = 0; r < 8; r++) for (let i = 0; i < 26; i++) {
        if (R() < 0.08) continue;
        const x = i * 10 + (r % 2) * 5 + R() * 2, y = r * 16 + 3 + R() * 2;
        g.fillStyle = shirts[Math.floor(R() * shirts.length)]!;
        g.beginPath();
        g.roundRect(x, y + 5, 8, 10, 3);
        g.fill();
        g.fillStyle = skin[Math.floor(R() * skin.length)]!;
        g.beginPath();
        g.arc(x + 4, y + 3, 2.7, 0, 7);
        g.fill();
      }
    }, { repeat: [1, 1] });
    const pit = canvasTex(256, 64, (g) => {
      g.fillStyle = "#f1e8d8"; // design-lint-ignore: 3D game art (pits)
      g.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 8; i++) {
        const q = g.createLinearGradient(0, 26, 0, 64);
        q.addColorStop(0, "#ffd48c"); // design-lint-ignore: 3D game art (pits)
        q.addColorStop(1, "#7a4a34"); // design-lint-ignore: 3D game art (pits)
        for (const [c, x, y, w, h] of [["#1b2443", 4, 26, 24, 38], [q, 5.5, 28, 21, 36], [RED, 0, 19, 32, 3.5], ["#41548a", 2, 3, 28, 12]] as const) { // design-lint-ignore: 3D game art (pits)
          g.fillStyle = c;
          g.fillRect(i * 32 + x, y, w, h);
        }
      }
    }, { repeat: [1, 1] });
    const night = P === 2, M = (o: Parameters<Racing6World["mat"]>[0]) => this.mat(o);
    const road = asphalt(tar[P]!);
    return {
      road: M({ map: road, rough: night ? 0.62 : 0.82, env: 0.6 }),
      apron: M({ map: asphalt(tar[P]!.map((v) => v * 1.12), 0.5), rough: 0.85, env: 0.4 }),
      line: M({ color: "#f3f1ea", rough: 0.6 }), // design-lint-ignore: 3D game art (road paint)
      kerb: M({ map: blocks("#d11f35", "#f6f2ea", 4), rough: 0.75, env: 0.45 }), // design-lint-ignore: 3D game art (kerbs)
      wall: M({ map: blocks("#cc2034", "#f3eee4", 5), rough: 0.6, env: 0.6 }), // design-lint-ignore: 3D game art (tyre walls)
      ground: M({ map: grass, rough: 0.95, env: 0.5 }),
      run: M({ map: grass, rough: 0.95, env: 0.5 }),
      gravel: M({ map: gravel, rough: 0.95, env: 0.4 }),
      skirt: M(P === 1 ? { color: "#c9ccca", rough: 0.95, double: true } : { map: grass, rough: 0.95, env: 0.5, double: true }), // design-lint-ignore: 3D game art (banks)
      amber: M({ map: worn, rough: 0.55, glow: ["#ffab1c", 0.32] }), // design-lint-ignore: 3D game art (racing line)
      chequer: M({ map: chequer, rough: 0.6 }),
      lane: M({ map: lane, rough: night ? 0.6 : 0.8, env: P === 2 ? 0.7 : 0.4 }),
      laneKerb: M({ map: blocks(GOLD, NAVY, 4), rough: 0.6, env: 0.6, double: true }),
      laneWall: M({ map: blocks(GOLD, NAVY, 4), rough: 0.5, env: 0.7 }),
      stone: M({ map: st, rough: 0.85 }),
      cream: M({ color: CREAM, rough: 0.5 }),
      frame: M({ color: "#1b2547", rough: 0.35, metal: 0.5, env: 0.9 }), // design-lint-ignore: 3D game art (gantry)
      dark: M({ color: "#262b3d", rough: 0.6 }), // design-lint-ignore: 3D game art (posts)
      lamp: new MeshBasicMaterial({ color: new Color(["#ffe2a6", "#ffc14d", "#ffd08a"][P]!).multiplyScalar(1.6), fog: false }), // design-lint-ignore: 3D game art (lane lamps)
      tree: M({ vertex: true, rough: 0.85, env: 0.7, double: true }),
      box: M({ map: steel, rough: 0.55, metal: 0.15, env: 0.7 }),
      rock: M({ ...(rock ? { map: rock } : { color: "#8a8494" }), rough: 0.9, env: 0.6, double: true }), // design-lint-ignore: 3D game art (rock)
      lining: M({ ...(tile ? { map: tile } : {}), rough: 0.55, env: 0.25, double: true, glow: ["#ff9d4a", 0.42] }), // design-lint-ignore: 3D game art (tunnel lining)
      portal: M({ color: "#ece4d6", rough: 0.55 }), // design-lint-ignore: 3D game art (tunnel mouth)
      ring: new MeshBasicMaterial({ color: new Color("#ffc36b").multiplyScalar(1.7), fog: false }), // design-lint-ignore: 3D game art (tunnel lights)
      crowd: M({ map: crowd, rough: 0.9 }),
      step: M({ color: "#5b5f86", rough: 0.9 }), // design-lint-ignore: 3D game art (stand)
      pit: M({ map: pit, rough: 0.6, ...(night ? { glow: ["#ffcf8a", 0.12] as [string, number] } : {}) }), // design-lint-ignore: 3D game art (pits)
      hedge: M({ map: grassTex([52, 84, 38], [30, 58, 28]), rough: 0.95 }),
    };
  }

  /* ------------------------------------------------------------ what stands far off */

  private ridge(r: number, h: number, top: string, low: string, seed: number, jag: number, y: number): Mesh {
    const n = 240, P: number[] = [], C: number[] = [], I: number[] = [], a = new Color(top), b = new Color(low);
    const H = (t: number) => {
      const f = (q: number) => fbm(N, q * 60 * jag + seed * 17, seed * 3.3, 5);
      return h * (0.35 + 0.9 * lerp(f(t), f(t - 1), smooth(0.85, 1, t)));
    };
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = t * 6.28319, x = Math.sin(q) * r, z = -Math.cos(q) * r;
      P.push(x, y + H(t === 1 ? 0 : t), z, x, y - 46, z);
      C.push(a.r, a.g, a.b, b.r, b.g, b.b);
      if (i) {
        const k = i * 2;
        I.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("color", new Float32BufferAttribute(C, 3));
    g.setIndex(I);
    const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide, toneMapped: false, depthWrite: false }));
    m.renderOrder = -9 + seed / 100;
    m.frustumCulled = false;
    return m;
  }
  /** The far edge of the woods: crowns against the hills. */
  private treeline(colour: string, r: number, h: number): Mesh {
    const n = 900, P: number[] = [], C: number[] = [], I: number[] = [], a = new Color(colour), b = new Color("#6d5a3c"), R = rng(77); // design-lint-ignore: 3D game art (far treeline)
    for (let i = 0; i <= n; i++) {
      const q = (i / n) * 6.28319, k = 0.6 + 0.4 * Math.abs(Math.sin(i * 0.9 + Math.sin(i * 0.23) * 3)) + (R() < 0.16 ? 0.35 : 0) * R(), x = Math.sin(q) * r, z = -Math.cos(q) * r;
      P.push(x, h * k - 4, z, x, -50, z);
      C.push(a.r, a.g, a.b, b.r, b.g, b.b);
      if (i) {
        const j = i * 2;
        I.push(j - 2, j - 1, j, j - 1, j + 1, j);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("color", new Float32BufferAttribute(C, 3));
    g.setIndex(I);
    const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide, depthWrite: false }));
    m.renderOrder = -8;
    m.frustumCulled = false;
    return m;
  }
  /** The lit city far below the ridge. */
  private city(): Points {
    const P: number[] = [], C: number[] = [], R = rng(6), K = [[1, 0.78, 0.45], [1, 0.92, 0.75], [0.7, 0.85, 1], [1, 0.6, 0.35]];
    for (let i = 0; i < 1900; i++) {
      const q = (R() + R() + R()) * 2.1 - 0.4, r = 380 + R() * 130, k = K[Math.floor(R() * 4)]!, b = 0.5 + R() * 0.9;
      P.push(Math.sin(q) * r, -16 + Math.pow(R(), 3) * 30, -Math.cos(q) * r);
      C.push(k[0]! * b, k[1]! * b, k[2]! * b);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("color", new Float32BufferAttribute(C, 3));
    const p = new Points(g, new PointsMaterial({ size: 3.2, map: glow("#ffffff", 1).material.map, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false })); // design-lint-ignore: 3D game art (city lights)
    p.frustumCulled = false;
    return p;
  }
  private floor(): Mesh {
    const g = new PlaneGeometry(3200, 3200);
    g.rotateX(-Math.PI / 2);
    let m: Material = this.m.ground;
    if (this.place === 1) {
      const ripple = paint(256, 256, (x, y) => {
        const p = (X: number) => fbm(N, X / 13, y / 6, 4), v = lerp(p(x), p(x - 256), x / 256) * 255;
        return [v, v, v];
      }, { linear: true, repeat: [200, 200] });
      m = this.host.software ? new MeshLambertMaterial({ color: "#0f5f92" }) : new MeshStandardMaterial({ color: "#0f5f92", roughness: 0.16, metalness: 0.05, bumpMap: ripple, bumpScale: 6, envMapIntensity: 1.1 }); // design-lint-ignore: 3D game art (sea)
    } else {
      const t = g.getAttribute("uv");
      for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 200, t.getY(i) * 200);
    }
    const x = new Mesh(g, m);
    x.position.y = this.low() - (this.place === 1 ? 3.4 : 9);
    x.receiveShadow = false;
    return x;
  }
  private low(): number {
    let y = Infinity;
    for (let i = 0; i < RACING_LAP_SEGS; i++) y = Math.min(y, this.path.py[i + NODES_BEFORE]!);
    return y;
  }
  /** The side of the road the sea lies on. */
  private get seaward(): 1 | -1 {
    return this.path.winding > 0 ? -1 : 1;
  }
  private ships(): void {
    const sea = this.base.position.y, R = rng(31);
    let put = 0;
    for (let i = 60; i < RACING_LAP_SEGS && put < 4; i += 40) {
      const p = pointAt(this.path, i * RACING_SEG, U(this.seaward * 92));
      if (otherPartWithin(this.path, i, p[0], p[2], 95)) continue;
      put++;
      i += 150;
      const G = new Group();
      const hull = new Mesh(new CylinderGeometry(9.5, 8, 15, 4, 1), this.mat({ color: "#17355f", rough: 0.5, env: 0.8 })); // design-lint-ignore: 3D game art (ship)
      hull.rotation.y = Math.PI / 4;
      const H = new Group();
      H.add(hull);
      H.scale.set(1.42, 1, 10);
      H.position.y = 4;
      const deck = new Mesh(new BoxGeometry(19.4, 1, 134), this.m.cream);
      deck.position.y = 11.6;
      const tower = new Mesh(new BoxGeometry(17, 20, 10), this.m.cream);
      tower.position.set(0, 21, 54);
      const n = 6 * 8 * 3, im = new InstancedMesh(this.boxGeo, this.m.box, n), M = new Matrix4();
      let k = 0;
      for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 3; c++) {
        if (c === 2 && R() < 0.4) continue;
        im.setMatrixAt(k, M.makeTranslation((a - 2.5) * 2.6, 13.4 + c * 2.62, 38 - b * 13));
        im.setColorAt(k++, new Color(this.boxColour(R())));
      }
      im.count = k;
      im.frustumCulled = false;
      G.add(H, deck, tower, im);
      G.position.set(p[0], sea, p[2]);
      G.rotation.y = -headingAt(this.path, i * RACING_SEG);
      this.host.scene.add(G);
    }
  }
  private boxColour(r: number): string {
    const C = ["#b5402e", "#1f5f8f", "#d8d4c8", "#c98a2b", "#2d7d74", "#26375f", "#8c3140", "#6d7f8d"]; // design-lint-ignore: 3D game art (containers)
    return C[Math.floor(r * C.length)]!;
  }

  /* ------------------------------------------------------------ the gantry over the line */

  private buildGantry(): Gantry6 {
    const g = new Group(), m = this.m, x0 = this.wall + 1.0, H = 6.6;
    const bar = (a: V3, b: V3, r: number, mt: Material) => {
      const A = new Vector3(...a), d = new Vector3(...b).sub(A), c = new Mesh(new CylinderGeometry(r, r, d.length(), 8), mt);
      c.position.copy(A).addScaledVector(d, 0.5);
      c.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
      c.castShadow = true;
      return c;
    };
    for (const q of [-1, 1]) {
      for (const d of [-0.45, 0.45]) g.add(bar([q * x0, -1, d], [q * x0, H + 1.6, d], 0.13, m.frame));
      for (let y = 0.4; y < H; y += 1.3) g.add(bar([q * x0, y, -0.45], [q * x0, y + 1.2, 0.45], 0.05, m.frame));
    }
    const w = x0 * 2 + 0.8;
    const box = (mt: Material, W: number, h: number, d: number, y: number) => {
      const b = new Mesh(new BoxGeometry(W, h, d), mt);
      b.position.y = y;
      b.castShadow = true;
      g.add(b);
    };
    box(m.frame, w, 1.5, 1.15, H + 0.95);
    box(m.cream, w + 0.3, 0.12, 1.3, H + 1.76);
    box(m.cream, w + 0.3, 0.12, 1.3, H + 0.16);
    const chq = canvasTex(256, 32, (c) => {
      for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 2 ? "#15171f" : "#f6f3ec"; // design-lint-ignore: 3D game art (chequered beam)
        c.fillRect((i * 256) / 24, (j * 32) / 3, 256 / 24 + 1, 11);
      }
    });
    const face = new Mesh(new PlaneGeometry(w * 0.7, 1.05), new MeshBasicMaterial({ map: chq }));
    face.position.set(0, H + 0.96, 0.59);
    g.add(face);
    const on = new MeshBasicMaterial({ color: new Color("#ff2b20").multiplyScalar(1.7), fog: false }); // design-lint-ignore: 3D game art (start lights)
    const off = this.mat({ color: "#2a1014", rough: 0.3 }); // design-lint-ignore: 3D game art (start lights)
    const lamps: Mesh[][] = [], glows: Object3D[] = [], dark = this.mat({ color: "#0a0d18", rough: 0.4 }); // design-lint-ignore: 3D game art (start lights)
    for (let i = 0; i < RACING_V2_LIGHTS; i++) {
      const x = (i - 2) * 1.15, b = new Mesh(new BoxGeometry(0.86, 1.5, 0.4), dark), pair: Mesh[] = [], gl = new Group();
      b.position.set(x, H - 0.72, 0.2);
      g.add(b);
      for (const y of [-0.38, -1.05]) {
        const l = new Mesh(new CircleGeometry(0.27, 20), off);
        l.position.set(x, H + y, 0.41);
        pair.push(l);
        g.add(l);
        gl.add(glow("#ff3a2a", 1.9, 0.6, [x, H + y, 0.5])); // design-lint-ignore: 3D game art (start lights)
      }
      lamps.push(pair);
      glows.push(gl);
      g.add(gl);
    }
    return { group: g, lamps, glows, on, off };
  }

  /* ------------------------------------------------------------ pieces of the circuit */

  private add(g: Group, geo: BufferGeometry, m: Material, o: { cast?: boolean; order?: number } = {}): Mesh {
    const x = new Mesh(geo, m);
    x.receiveShadow = true;
    x.castShadow = o.cast ?? false;
    if (o.order) x.renderOrder = o.order;
    g.add(x);
    return x;
  }
  /** How far the ground past a wall reaches (m). */
  private reach(i: number, side: 1 | -1): number {
    const w = this.wall + 0.45, r = outfieldReach(this.path, i, side, U(w)) * LAT_M;
    return this.place === 1 && side === this.seaward ? Math.min(r, w + 34) : r;
  }

  /** The road, its run-off, walls and ground over nodes i0…i1: what both the near chunks and the far layer draw. */
  private track(g: Group, o: V3, i0: number, i1: number, far: boolean): void {
    const { path, m, road, kerb, wall, lane } = this, S = (a: number, b: number, prof: (i: number) => readonly Pt[], vm: number, tile = 0) => strip(path, o, a, b, prof, vm, tile);
    const ground: BufferGeometry[] = [], walls: BufferGeometry[] = [], skirts: BufferGeometry[] = [];
    this.add(g, S(i0, i1, () => [[-road, 0.012, 0], [0, 0.012, 0.5], [road, 0.012, 1]], 14), m.road);
    const open = (i: number, side: number) => (lane && lane.side === side ? lane.zone(i) : 0);
    for (const side of [1, -1] as const) {
      const back = wall + 0.45, R = new Map<number, number>();
      for (let i = i0; i <= i1; i++) R.set(i, this.reach(i, side));
      ground.push(S(i0, i1, () => flat(side * kerb, side * wall, 0.006), 1, 14));
      ground.push(S(i0, i1, (i) => flat(side * back, side * R.get(i)!, 0), 1, 14));
      skirts.push(S(i0, i1, (i) => [[side * R.get(i)!, 0.01, 0], [side * (R.get(i)! + 6), -24, 1.8]], 14));
      // The tyre wall runs red and white, and low, gold and navy where the other road runs inside it.
      for (const [a, b] of spans(i0, i1, (i) => open(i, side) === 0)) walls.push(S(a, b, () => wallProf(side, wall), 6.4));
      for (const [a, b] of spans(i0, i1, (i) => open(i, side) > 0)) this.add(g, S(a, b, () => wallProf(side, wall, LANE_KERB_H), 2.6), m.laneWall);
    }
    this.add(g, merge(ground), m.ground);
    if (walls.length) this.add(g, merge(walls), m.wall, { cast: !far });
    this.add(g, merge(skirts), m.skirt);
    if (lane) {
      const { side, a: A, b: B, c: C } = lane;
      for (const [a, b] of spans(i0, i1, (i) => lane.zone(i) > 0)) this.add(g, S(a, b, () => flat(side * A, side * C, 0.02), 16), m.lane, { order: 1 });
      const div = spans(i0, i1, (i) => lane.zone(i) === 2);
      for (const [a, b] of div) this.add(g, S(a, b, () => dividerProf(side, A, B, LANE_KERB_H), 2.6), m.laneWall, { cast: !far });
      if (this.place === 2) for (const [a, b] of div) this.mountain(g, o, a, b);
    }
  }

  /** The bore's outline, from the divider's foot over to the tyre wall's (m from the centre line, m up). */
  private bore(grow: number): [number, number][] {
    const { a, b, c } = this.lane!, x0 = (a + b) / 2 - grow, x1 = c + 0.25 + grow, cx = (x0 + x1) / 2, r = (x1 - x0) / 2, top = Math.max(5.0, r + 2.4) + grow, y0 = top - r * 1.05, out: [number, number][] = [[x0, 0]];
    for (let i = 0; i <= 16; i++) {
      const q = Math.PI * (1 - i / 16);
      out.push([cx + Math.cos(q) * r, y0 + Math.sin(q) * r * 1.05]);
    }
    out.push([x1, 0]);
    return out;
  }
  /** Ridge Loop's mountain with the lit tunnel through it, standing from the divider outwards. */
  private mountain(g: Group, o: V3, i0: number, i1: number): void {
    const { path, m } = this, lane = this.lane!, side = lane.side, S = (a: number, b: number, prof: (i: number) => readonly Pt[], vm: number) => strip(path, o, a, b, prof, vm);
    const starts = lane.zone(i0 - 1) !== 2, ends = lane.zone(i1) !== 2;
    const order = (p: Pt[]) => (side > 0 ? p : p.reverse());
    const n = (x: number, y: number) => fbm(N, x / 5 + 30, y / 4 + 30, 4) - 0.47;
    // The rock over it: up from the divider's top, out over the tunnel and down behind it.
    const prof = (i: number, k: number): Pt[] => {
      const q: Pt[] = [], roof = this.bore(0.5), top = roof.reduce((h, p) => Math.max(h, p[1]), 0), x0 = roof[0]![0] + 0.18, far = Math.min(74, Math.max(lane.c + 14, this.reach(i, side) - 6));
      const steps: [number, number][] = [[x0, 0], [x0 + 0.02, top * 0.5], [x0 + 0.3, top * 0.92], [x0 + 1.6, top + 2.2], [x0 + 3.4, top + 7], [x0 + 7, top + 13], [x0 + 12, top + 19], [x0 + 20, top + 25], [x0 + 32, top + 24], [lerp(x0 + 32, far, 0.55), top + 12], [far, -2]];
      steps.forEach(([x, y], j) => {
        const f = smooth(1.5, 5, j), w = i * SEG_M;
        const X = x + n(w, j * 7) * 5 * f, Y = y + n(w + 40, j * 5 + 11) * 11 * f, low = j > 2 ? (Y > top ? top + (Y - top) * lerp(0.4, 1, k) : Y) : Y;
        // Never down into the bore: the rock stays clear of the arch wherever it stands over it.
        q.push([side * X, Math.max(j > 2 && j < 9 ? top + 0.7 : -2, low), (j / 10) * 6]);
      });
      return order(q);
    };
    const ease = (i: number) => {
      let a = 0, b = 0;
      while (a < 14 && lane.zone(i - a - 1) === 2) a++;
      while (b < 14 && lane.zone(i + b + 1) === 2) b++;
      return smooth(0, 14, Math.min(a, b));
    };
    this.add(g, S(i0, i1, (i) => prof(i, ease(i)), 9), m.rock, { cast: true });
    const lin = (grow: number) => order(this.bore(grow).map(([x, y], j): Pt => [side * x, y, (j / 18) * 3]));
    this.add(g, S(i0, i1, () => lin(0), 8), m.lining);
    // Rings of light along the bore, a pale portal at each mouth.
    const ring = (at: number, r: number, w: number, mt: Material) => {
      const pts = this.bore(r), a = pts.map(([x, y]) => pointAt(path, at * RACING_SEG - (w * RACING_SEG) / SEG_M, U(side * x), y)), b = pts.map(([x, y]) => pointAt(path, at * RACING_SEG + (w * RACING_SEG) / SEG_M, U(side * x), y));
      const P: number[] = [], I: number[] = [], T: number[] = [];
      a.forEach((p, i) => {
        for (const q of [p, b[i]!]) P.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]), T.push(0, 0);
        if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
      });
      const q = new BufferGeometry();
      q.setAttribute("position", new Float32BufferAttribute(P, 3));
      q.setAttribute("uv", new Float32BufferAttribute(T, 2));
      q.setIndex(I);
      q.computeVertexNormals();
      this.add(g, q, mt);
    };
    for (let i = Math.ceil(i0 / 3) * 3; i < i1; i += 3) ring(i, -0.06, 0.07, m.ring);
    for (const [on, at, dir] of [[starts, i0, -1], [ends, i1, 1]] as const) {
      if (!on) continue;
      // The face of the rock round the mouth, then the portal's ring standing proud of it.
      const inner = this.bore(0.1), outer = prof(at, 0).map(([x, y]) => [Math.abs(x), y] as [number, number]);
      if (side < 0) outer.reverse();
      const P: number[] = [], I: number[] = [], T: number[] = [], nv = 5, nu = inner.length;
      for (let v = 0; v <= nv; v++) for (let u = 0; u < nu; u++) {
        const e = (u / (nu - 1)) * (outer.length - 1), k = Math.min(outer.length - 2, Math.floor(e)), O = [lerp(outer[k]![0], outer[k + 1]![0], e - k), lerp(outer[k]![1], outer[k + 1]![1], e - k)], t = v / nv, x = lerp(inner[u]![0], O[0]!, t), y = lerp(inner[u]![1], O[1]!, t);
        const lean = t * (1 - t) * 3 * (n(x * 2, y * 2) + 0.3), q = pointAt(path, at * RACING_SEG + (dir * lean * RACING_SEG) / SEG_M, U(side * x), y);
        P.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
        T.push(x / 9, y / 9);
        if (v && u) {
          const a = (v - 1) * nu + u - 1;
          I.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu);
        }
      }
      const f = new BufferGeometry();
      f.setAttribute("position", new Float32BufferAttribute(P, 3));
      f.setAttribute("uv", new Float32BufferAttribute(T, 2));
      f.setIndex(I);
      f.computeVertexNormals();
      this.add(g, f, m.rock, { cast: true });
      const rim = (grow: number, w: number): Pt[] => lin(grow).map(([x, y]) => [x, y, w] as Pt);
      const s0 = at * RACING_SEG, back = (dir * 0.7 * RACING_SEG) / SEG_M, R0 = rim(-0.02, 0), R1 = rim(0.42, 1), Q: number[] = [], J: number[] = [], V: number[] = [];
      const loop = [[R0, 0], [R0, back], [R1, back], [R1, 0]] as const;
      loop.forEach(([r, d], a) => r.forEach(([x, y], i) => {
        const q = pointAt(path, s0 + d, U(x), y);
        Q.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
        V.push(0, 0);
        if (a && i) {
          const e = (a - 1) * r.length + i - 1, L = r.length;
          J.push(e, e + 1, e + L, e + 1, e + L + 1, e + L);
        }
      }));
      const pg = new BufferGeometry();
      pg.setAttribute("position", new Float32BufferAttribute(Q, 3));
      pg.setAttribute("uv", new Float32BufferAttribute(V, 2));
      pg.setIndex(J);
      const flatG = pg.toNonIndexed();
      flatG.computeVertexNormals();
      const px = this.add(g, flatG, m.portal, { cast: true });
      (px.material as MeshStandardMaterial).side = DoubleSide;
      const c = pointAt(path, s0, U(side * ((lane.b + lane.c) / 2)), 2.6), gl = glow("#ffa94d", 9, 0.4, [c[0] - o[0], c[1] - o[1], c[2] - o[2]]); // design-lint-ignore: 3D game art (tunnel glow)
      g.add(gl);
    }
  }

  /** One far piece of a closed lap (drawn where no near chunk stands). */
  far(p: number): Group {
    const i0 = p * FAR_PIECE, i1 = Math.min(RACING_LAP_SEGS, i0 + FAR_PIECE), g = new Group(), o = pointAt(this.path, i0 * RACING_SEG, 0);
    g.position.set(...o);
    this.track(g, o, i0, i1, true);
    this.scatter(g, o, i0, i1, 0xfa4 + p * 977, 26, true);
    return g;
  }

  chunk(c: number): Group {
    const i0 = Math.max(-NODES_BEFORE, c * CHUNK), i1 = Math.min(NODE_LAST, (c + 1) * CHUNK), g = new Group(), o = pointAt(this.path, i0 * RACING_SEG, 0);
    g.position.set(...o);
    g.userData["chunk"] = c;
    if (i1 <= i0) return g;
    const { path, m, road, kerb, wall, lane } = this, track = path.track;
    const S = (a: number, b: number, prof: (i: number) => readonly Pt[], vm: number, tile = 0) => strip(path, o, a, b, prof, vm, tile);
    this.track(g, o, i0, i1, false);
    const corner = (i: number) => cornerSideAt(track, i), lines: BufferGeometry[] = [];
    const laneAt = (i: number, side: number) => (lane && lane.side === side ? lane.zone(i) : 0);
    for (const side of [1, -1] as const) {
      lines.push(S(i0, i1, () => flat(side * (road - 0.32), side * (road - 0.1), 0.02), 8));
      for (const [a, b] of spans(i0, i1, (i) => corner(i).inCorner && laneAt(i, side) !== 1)) this.add(g, S(a, b, () => {
        const p: Pt[] = [[side * road, 0.014, 0], [side * lerp(road, kerb, 0.2), 0.05, 0.2], [side * lerp(road, kerb, 0.8), 0.075, 0.8], [side * kerb, 0.02, 1]];
        return side > 0 ? p : p.reverse();
      }, 2.6), m.kerb);
      for (const [a, b] of spans(i0, i1, (i) => !corner(i).inCorner || laneAt(i, side) === 1)) this.add(g, S(a, b, () => flat(side * road, side * kerb, 0.012), 14), m.apron);
      const outside = (i: number) => {
        const k = corner(i);
        return k.inCorner && k.dir !== 0 && -k.dir === side && laneAt(i, side) === 0;
      };
      for (const [a, b] of spans(i0, i1, outside)) this.add(g, S(a, b, (i) => {
        // The trap narrows in to nothing at its ends.
        let e = 0;
        while (e < 6 && outside(i - e - 1) && outside(i + e + 1)) e++;
        return flat(side * lerp(wall, kerb, smooth(0, 5, e)), side * wall, 0.012);
      }, 1, 3), m.gravel, { order: 1 });
    }
    this.add(g, merge(lines), m.line);
    for (let lap = 0; lap <= RACING_LAPS; lap++) {
      const at = lap * RACING_LAP_SEGS;
      if (at < i0 || at >= i1) continue;
      this.add(g, this.band(o, at * RACING_SEG, RACING6_LINE, road), m.chequer, { order: 2 });
      if (lap === 0) this.grid(g, o);
    }
    if (this.aids >= 1) this.add(g, S(i0, i1, (i) => {
      const x = racingLineAt(track, i, this.lanes.road) * LAT_M;
      return flat(x - 0.19, x + 0.19, 0.034);
    }, 3), m.amber, { order: 3 });
    this.dressLane(g, o, i0, i1);
    this.dressCorners(g, o, i0, i1);
    this.dressStart(g, o, i0, i1);
    if (this.place === 1) this.quay(g, o, i0, i1, c);
    else this.scatter(g, o, i0, i1, 0x7ee5 + c * 7919, this.place === 0 ? 34 : 24, false);
    if (this.place === 2) this.roadLamps(g, o, i0, i1);
    return g;
  }

  /** A band across the road, `deep` metres long from race distance `s`. */
  private band(o: V3, s: number, deep: number, half: number): BufferGeometry {
    const P: number[] = [], I: number[] = [], T: number[] = [];
    for (let x = 0; x <= 8; x++) for (const k of [0, 1]) {
      const q = pointAt(this.path, s + (k * deep * RACING_SEG) / SEG_M, U(lerp(-half, half, x / 8)), 0.026);
      P.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
      T.push(x / 8, k);
      if (x && k) I.push(x * 2 - 2, x * 2, x * 2 - 1, x * 2, x * 2 + 1, x * 2 - 1);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new Float32BufferAttribute(T, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }
  private at(o: V3, i: number, x: number, y = 0): V3 {
    const p = pointAt(this.path, i * RACING_SEG, U(x), y);
    return [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
  }
  private stand(g: Group, geo: BufferGeometry, m: Material, o: V3, i: number, x: number, y: number, cast = true): Mesh {
    const b = this.add(g, geo, m, { cast });
    b.position.set(...this.at(o, i, x, y));
    b.rotation.y = -headingAt(this.path, i * RACING_SEG);
    return b;
  }

  /** The grid's boxes behind the line. */
  private grid(g: Group, o: V3): void {
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 2.4 : -2.4, n = -(1.2 + i * 5.2) / SEG_M;
      for (const [w, d, X, Z] of [[2.6, 0.14, 0, 0], [0.14, 1.6, -1.23, 0.8], [0.14, 1.6, 1.23, 0.8]] as const) this.stand(g, new PlaneGeometry(w, d).rotateX(-Math.PI / 2), this.m.line, o, n - Z / SEG_M, x + X, 0.024, false);
    }
  }

  /** The other road's own edge: painted kerb over its open mouths, studs, lamps on its kerbs, a drum at the split and its gateway. */
  private dressLane(g: Group, o: V3, i0: number, i1: number): void {
    const lane = this.lane;
    if (!lane) return;
    const { side, a, b, c, zone } = lane, m = this.m, lamps: V3[] = [];
    for (const [p, q] of spans(i0, i1, (i) => zone(i) === 1)) this.add(g, strip(this.path, o, p, q, () => {
      const r: Pt[] = [[side * (a - 0.44), 0.022, 0], [side * (a - 0.2), 0.05, 0.5], [side * a, 0.024, 1]];
      return side > 0 ? r : r.reverse();
    }, 2.6), m.laneKerb, { order: 2 });
    const top = LANE_KERB_H + 0.01;
    for (let i = i0; i < i1; i++) {
      const z = zone(i);
      if (!z) continue;
      const k = lapSeg(i);
      if (k % 2 === 0) lamps.push(this.at(o, i, side * (c + 0.22), top));
      if (z === 2 && k % 2 === 0) lamps.push(this.at(o, i, side * ((a + b) / 2), top));
      if (z === 1 && k % 3 === 0) lamps.push(this.at(o, i, side * (a - 0.2), 0.04));
    }
    if (lamps.length) {
      const im = new InstancedMesh(this.domeGeo, m.lamp, lamps.length), M = new Matrix4(), P: number[] = [];
      lamps.forEach((p, i) => {
        im.setMatrixAt(i, M.makeTranslation(...p));
        P.push(p[0], p[1] + 0.1, p[2]);
      });
      im.frustumCulled = false;
      const gg = new BufferGeometry();
      gg.setAttribute("position", new Float32BufferAttribute(P, 3));
      const pts = new Points(gg, this.glowMat);
      pts.renderOrder = 4;
      g.add(im, pts);
    }
    for (let i = i0; i < i1; i++) {
      if (zone(i) === 2 && zone(i - 1) !== 2) this.split(g, o, i);
      // The last braking board before the way in, on the left verge, whole on the narrowest screen.
      if (zone(i) === 1 && zone(i - 1) === 0 && this.aids >= 1) this.board(g, o, i - 2, -(this.wall + 1.15), 2, 1.3);
    }
  }
  private split(g: Group, o: V3, i: number): void {
    const { side, a, b, c } = this.lane!, m = this.m, mid = side * ((a + b) / 2), w = b - a;
    // A drum as wide as the divider: its sides are the lines a car meets.
    this.stand(g, new CylinderGeometry(0.5, 0.5, 1.1, 24).scale(w, 1, 1.25), m.laneWall, o, i + 0.3, mid, 0.55);
    this.stand(g, new CylinderGeometry(0.5, 0.5, 0.1, 24).scale(w, 1, 1.25), m.cream, o, i + 0.3, mid, 1.15);
    if (this.place !== 0) return;
    for (const [x, W] of [[mid, w], [side * (c + 0.95), 1]] as const) {
      const n = i + 3;
      this.stand(g, new BoxGeometry(W, 3.4, 1), m.stone, o, n, x, 1.7);
      this.stand(g, new BoxGeometry(W * 1.02, 0.22, 1.3), m.cream, o, n, x, 3.5);
      this.stand(g, new SphereGeometry(0.3, 14, 10), m.lamp, o, n, x, 3.92, false);
      g.add(glow("#ffb968", 3.4, 0.6, this.at(o, n, x, 3.92))); // design-lint-ignore: 3D game art (gate lamps)
    }
  }

  private board(g: Group, o: V3, i: number, x: number, bars: number, k: number): void {
    let m = this.boards.get(bars);
    if (!m) {
      const t = canvasTex(128, 192, (c) => {
        c.fillStyle = "#f7f3ea"; // design-lint-ignore: 3D game art (braking boards)
        c.fillRect(0, 0, 128, 192);
        c.fillStyle = RED;
        for (let j = 0; j < bars; j++) {
          c.save();
          c.translate(64, 96 + (j - (bars - 1) / 2) * 52);
          c.rotate(-0.5);
          c.fillRect(-80, -13, 160, 26);
          c.restore();
        }
      });
      m = this.mat({ map: t, rough: 0.5 });
      const s = m as MeshStandardMaterial;
      s.emissive.set("#ffffff"); // design-lint-ignore: 3D game art (reflective sheeting)
      s.emissiveMap = t;
      s.emissiveIntensity = 0.35;
      this.boards.set(bars, m);
    }
    const d = this.m.dark;
    this.stand(g, new BoxGeometry(0.95 * k, 1.4 * k, 0.05), d, o, i, x, 1.55 * k);
    this.stand(g, new PlaneGeometry(0.95 * k, 1.4 * k), m, o, i - 0.03, x, 1.55 * k, false);
    for (const q of [-0.3, 0.3]) this.stand(g, new CylinderGeometry(0.035 * k, 0.035 * k, 1.4, 6), d, o, i, x + q * k, 0.4);
  }
  /** A corner's speed, on a round road sign. */
  private sign(g: Group, o: V3, i: number, x: number, kmh: number): void {
    let m = this.signs.get(kmh);
    if (!m) {
      const t = canvasTex(128, 128, (c) => {
        c.fillStyle = RED;
        c.beginPath();
        c.arc(64, 64, 63, 0, 7);
        c.fill();
        c.fillStyle = "#f7f3ea"; // design-lint-ignore: 3D game art (speed signs)
        c.beginPath();
        c.arc(64, 64, 49, 0, 7);
        c.fill();
        c.fillStyle = "#11152a"; // design-lint-ignore: 3D game art (speed signs)
        c.font = "800 50px Archivo, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(kmh), 64, 67);
      });
      m = this.mat({ map: t, rough: 0.5 });
      const s = m as MeshStandardMaterial;
      s.emissive.set("#ffffff"); // design-lint-ignore: 3D game art (reflective sheeting)
      s.emissiveMap = t;
      s.emissiveIntensity = 0.3;
      this.signs.set(kmh, m);
    }
    this.stand(g, new CylinderGeometry(0.05, 0.05, 3, 6), this.m.dark, o, i, x, 1.3);
    this.stand(g, new CircleGeometry(0.78, 28), m, o, i - 0.06, x, 2.75, false);
  }
  private dressCorners(g: Group, o: V3, i0: number, i1: number): void {
    const x = this.wall + 1.25;
    for (const f of this.furniture) for (const lap of f.laps) {
      const at = (s: number) => s / RACING_SEG;
      if (this.aids >= 1) lap.boards.forEach((s, k) => {
        if (at(s) >= i0 && at(s) < i1) this.board(g, o, at(s), f.outside * x, 3 - k, 1.1);
      });
      if (at(lap.sign) >= i0 && at(lap.sign) < i1) this.sign(g, o, at(lap.sign), f.outside * x, f.kmh);
    }
  }

  /** The pit straight at each lap's line: the main stand on the right, the pits on the left, flags. */
  private dressStart(g: Group, o: V3, i0: number, i1: number): void {
    const m = this.m, back = this.wall + 0.45;
    for (let lap = 0; lap <= RACING_LAPS; lap++) {
      const b = lap * RACING_LAP_SEGS;
      const own = (n: number, side: 1 | -1, deep: number) => onOwnGround(this.path, n, side, back + deep, U(back));
      for (const [a, z] of spans(Math.max(i0, b - 34), Math.min(i1, b + 40), (n) => own(n, 1, 15))) {
        const rows: Pt[] = [];
        for (let r = 0; r < 9; r++) rows.push([back + 1.6 + r * 1.2, 0.9 + r * 0.72, 0], [back + 2.8 + r * 1.2, 0.9 + r * 0.72, 0]);
        this.add(g, strip(this.path, o, a, z, () => [[back + 1.6, -1, 0], ...rows, [back + 12.5, -1, 0]], 4), m.step, { cast: true });
        // The crowd leans back over the steps, a sheet of supporters eight rows deep.
        this.add(g, strip(this.path, o, a, z, () => [[back + 1.9, 1.5, 0], [back + 12.4, 7.9, 1]], 8.6), m.crowd);
        this.add(g, strip(this.path, o, a, z, () => [[back + 1.2, -1, 0], [back + 1.2, 1.7, 0], [back + 1.35, 1.7, 0], [back + 1.35, -1, 0]], 4), m.frame);
        this.add(g, strip(this.path, o, a, z, () => [[back + 1.8, 11.4, 0], [back + 1.8, 11.7, 0], [back + 13.6, 12.9, 0], [back + 13.6, 12.5, 0], [back + 1.8, 11.4, 0]], 4), m.cream, { cast: true });
        for (let n = Math.ceil(a / 6) * 6; n < z; n += 6) this.stand(g, new CylinderGeometry(0.2, 0.2, 13.6, 8), m.frame, o, n, back + 13, 5.8);
      }
      for (const [a, z] of spans(Math.max(i0, b - 34), Math.min(i1, b + 40), (n) => own(n, -1, 13))) {
        this.add(g, strip(this.path, o, a, z, () => [[-(back + 3), 7.2, 1], [-(back + 3), 0, 0]], 24), m.pit, { cast: true });
        this.add(g, strip(this.path, o, a, z, () => [[-(back + 13), 7.4, 0], [-(back + 1.6), 7.4, 1], [-(back + 1.6), 7.1, 1]], 8), m.cream, { cast: true });
      }
    }
  }

  /** Trees past the walls, from the piece's own seed, on this part's own ground and clear of every road. */
  private scatter(g: Group, o: V3, i0: number, i1: number, seed: number, want: number, far: boolean): void {
    if (this.place === 1) return;
    const R = rng(seed), wall = this.wall, spots: { p: V3; h: number }[] = [];
    const near0 = wall + (this.place === 0 ? 5.5 : 6), busy = (i: number, side: number, d: number) => {
      const k = lapSeg(Math.round(i)), start = k < 46 || k > RACING_LAP_SEGS - 40;
      if (start && d < wall + 17) return true;
      // The mountain, and the gate's stone by the lane.
      return !!this.lane && this.lane.side === side && this.lane.zone(Math.round(i)) > 0 && d < (this.place === 2 ? 80 : wall + 6);
    };
    for (let t = 0; t < want * 3 && spots.length < want; t++) {
      const i = lerp(i0, i1, R()), side = R() < 0.5 ? -1 : 1, d = near0 + Math.pow(R(), 1.6) * 78;
      const ri = Math.round(i);
      if (busy(i, side, d) || d + 3 > this.reach(ri, side as 1 | -1)) continue;
      const p = pointAt(this.path, i * RACING_SEG, U(side * d));
      if (this.close(i, p, wall + 4.6)) continue;
      // No tree shades the car at Sunset Park's fork: the signed road there is in full sun.
      if (this.place === 0 && this.shadesFork(p)) continue;
      const h = this.place === 0 ? 8 + R() * 8 : 5 + R() * 7;
      spots.push({ p: [p[0] - o[0], p[1] - o[1] - 0.15, p[2] - o[2]], h });
    }
    const M = new Matrix4(), q = new Quaternion(), C = new Color(), up = new Vector3(0, 1, 0);
    this.trees.forEach((t, k) => {
      const L = spots.filter((_, i) => i % this.trees.length === k);
      if (!L.length) return;
      const im = new InstancedMesh(far ? t.low : t.full, this.m.tree, L.length);
      im.userData["tree"] = k;
      L.forEach((a, i) => {
        const w = a.h * (0.9 + R() * 0.25);
        im.setMatrixAt(i, M.compose(new Vector3(...a.p), q.setFromAxisAngle(up, R() * 6.283), new Vector3(w, a.h, w)));
        const b = 0.75 + R() * 0.6;
        im.setColorAt(i, C.setRGB(b * (0.95 + R() * 0.25), b, b * (0.8 + R() * 0.2)));
      });
      im.castShadow = !far;
      im.receiveShadow = !far;
      im.computeBoundingSphere();
      g.add(im);
    });
  }
  private shadesFork(p: V3): boolean {
    const f = (this.lit ??= pointAt(this.path, (this.fork + 2) * RACING_SEG, 0)), [x, , z] = AIR[0]!.sun.from, L = Math.hypot(x, z), dx = p[0] - f[0], dz = p[2] - f[2], along = (dx * x + dz * z) / L;
    return along > 0 && along < 34 && Math.abs(dx * z - dz * x) / L < 13;
  }
  private lit: V3 | null = null;
  private close(i: number, p: V3, r: number): boolean {
    for (let j = Math.floor(i) - 8; j <= i + 8; j++) {
      const q = pointAt(this.path, j * RACING_SEG, 0);
      if ((q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 < r * r) return true;
    }
    return otherPartWithin(this.path, Math.round(i), p[0], p[2], r);
  }

  /** Harbour Run's own ground: stacks of containers behind the walls, cranes striding the quay, bollards along its edge. */
  private quay(g: Group, o: V3, i0: number, i1: number, c: number): void {
    const R = rng(0x51e + c * 613), sea = this.seaward, spots: { p: V3; h: number; k: number }[] = [], start = (i: number) => lapSeg(i) < 46 || lapSeg(i) > RACING_LAP_SEGS - 40;
    for (let i = i0 + 3; i < i1 - 2; i += 7) for (const side of [1, -1] as const) {
      if (start(i)) continue;
      const rows = side === sea ? 1 : 3, h = -headingAt(this.path, i * RACING_SEG);
      for (let r = 0; r < rows; r++) {
        const x = this.wall + 3.6 + r * 2.75 + (side === sea ? 1 : 0);
        if (R() < (r === 0 ? 0.3 : 0.12) || x + 3 > this.reach(i, side)) continue;
        const p = pointAt(this.path, i * RACING_SEG, U(side * x));
        if (this.close(i, p, this.wall + 2.2)) continue;
        // The signed fork has the yard's stacks standing high on the outside of the road.
        const high = side === this.lane?.side && r < 2 && Math.abs(lapSeg(i) - this.fork - 44) < 34;
        for (let n = 1 + Math.floor(R() * (high ? 2 : r === 0 ? 2.4 : 4)) + (high ? 2 : 0), l = 0; l < n; l++) spots.push({ p: [p[0] - o[0], p[1] - o[1] + 1.29 + l * 2.62, p[2] - o[2]], h, k: R() });
      }
    }
    if (spots.length) {
      const im = new InstancedMesh(this.boxGeo, this.m.box, spots.length), M = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1);
      spots.forEach((s, i) => {
        im.setMatrixAt(i, M.compose(new Vector3(...s.p), q.setFromEuler(new Euler(0, s.h, 0)), one));
        im.setColorAt(i, new Color(this.boxColour(s.k)));
      });
      im.castShadow = im.receiveShadow = true;
      im.computeBoundingSphere();
      g.add(im);
    }
    if (lapSeg(c * CHUNK) % 48 === 0 && !start(i0)) this.crane(g, o, i0 + 12, sea);
    const cap = new CylinderGeometry(0.34, 0.24, 0.6, 12), im = new InstancedMesh(cap, this.mat({ color: "#f0b32b", rough: 0.5 }), CHUNK), M = new Matrix4(); // design-lint-ignore: 3D game art (bollards)
    let n = 0;
    for (let i = i0; i < i1; i += 5) {
      const p = this.at(o, i, sea * (this.reach(i, sea) - 0.8), 0.3);
      im.setMatrixAt(n++, M.makeTranslation(...p));
    }
    im.count = n;
    im.frustumCulled = false;
    g.add(im);
  }
  private crane(g: Group, o: V3, i: number, side: 1 | -1): void {
    const x = this.reach(i, side) - 8.5;
    if (x < this.wall + 9) return;
    const G = this.craneModel();
    G.position.set(...this.at(o, i, side * x));
    G.rotation.y = -headingAt(this.path, i * RACING_SEG) + (side > 0 ? 0 : Math.PI);
    g.add(G);
  }
  /** The node the signed picture stands on: a little before the other road opens. */
  private get fork(): number {
    if (this.forkAt !== null) return this.forkAt;
    let from = 0;
    while (from < RACING_LAP_SEGS && this.lane && this.lane.zone(from) === 0) from++;
    return (this.forkAt = this.lane ? from - 24 : 0);
  }
  private forkAt: number | null = null;
  private forkHeading(): number {
    return headingAt(this.path, this.fork * RACING_SEG);
  }
  /** The first spot ahead of the fork that stands `need` metres clear of every road. */
  private aheadOfFork(need: number, near: number, across: readonly number[]): { x: number; z: number; h: number } | null {
    if (!this.lane) return null;
    const p = pointAt(this.path, this.fork * RACING_SEG, 0), h = this.forkHeading(), f = [Math.sin(h), -Math.cos(h)] as const;
    for (let d = near; d <= near + 108; d += 6) for (const r of across) {
      const x = p[0] + f[0] * d - f[1] * r, z = p[2] + f[1] * d + f[0] * r;
      let gap = Infinity;
      for (let i = 0; i < RACING_LAP_SEGS; i += 2) gap = Math.min(gap, Math.hypot(this.path.px[i + NODES_BEFORE]! - x, this.path.pz[i + NODES_BEFORE]! - z));
      if (gap >= need) return { x, z, h };
    }
    return null;
  }
  /** One crane stands ahead of the fork, where the signed picture has it, on the first spot clear of every road. */
  private forkCrane(): void {
    const at = this.aheadOfFork(this.wall + 15, 112, [-6, 4, -16, 14, 24, -28]);
    if (!at) return;
    const G = this.craneModel();
    G.position.set(at.x, this.base.position.y, at.z);
    G.rotation.y = -at.h + 0.5;
    this.host.scene.add(G);
  }
  /** Ridge Loop's rock face, standing over the trees ahead of the fork as it is signed. */
  private forkRock(): void {
    const R = 34, at = this.aheadOfFork(this.wall + R + 3, 84, [-14, -22, -6, -32, 2, 12, -42]);
    if (!at) return;
    const nu = 56, nv = 18, H = 66, P: number[] = [], T: number[] = [], I: number[] = [];
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) {
      const a = (u / nu) * 6.28319, t = v / nv, cx = Math.cos(a), cz = Math.sin(a);
      const big = fbm(N, cx * 1.7 + 20, cz * 1.7 + 20 + t * 1.6, 3) - 0.47, small = fbm(N, cx * 6 + 60, cz * 6 + 60 + t * 9, 4) - 0.47;
      // Steep sides under a broken crown; it leans in as it climbs and never reaches past its own foot.
      const r = Math.min(R, R * (0.93 - 0.34 * t * t - 0.5 * smooth(0.82, 1, t)) * (1 + big * 0.5) + small * 7), y = H * t * (0.86 + (fbm(N, cx * 2.3 + 80, cz * 2.3 + 80, 3) - 0.3) * 0.7 * t);
      P.push(cx * r, y - 6, cz * r);
      T.push((u / nu) * 22, y / 9);
      if (v && u) {
        const q = (v - 1) * (nu + 1) + u - 1;
        I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new Float32BufferAttribute(T, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new Mesh(g, this.m.rock);
    m.position.set(at.x, this.base.position.y + 9, at.z);
    this.host.scene.add(m);
  }
  private craneModel(): Group {
    const G = new Group(), red = this.mat({ color: "#d23a2e", rough: 0.45 }), w = this.mat({ color: "#f2efe8", rough: 0.45 }); // design-lint-ignore: 3D game art (cranes)
    const gs: Record<"r" | "w", BufferGeometry[]> = { r: [], w: [] };
    const B = (a: V3, b: V3, t: number, k: "r" | "w" = "r") => {
      const A = new Vector3(...a), D = new Vector3(...b), d = D.clone().sub(A), q = new BoxGeometry(t, t, d.length()), M = new Matrix4().lookAt(D, A, Math.abs(d.y) > d.length() * 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0));
      q.applyMatrix4(M.setPosition(A.add(D).multiplyScalar(0.5)));
      gs[k].push(q);
    };
    for (const u of [-4.6, 5.6]) for (const v of [-5, 5]) B([u, 0, v], [u, 25, v], 0.85, "w");
    for (const v of [-5, 5]) {
      B([-4.6, 9, v], [5.6, 9, v], 0.8, "w");
      B([-4.6, 9.4, v], [5.6, 24, v], 0.4, "w");
      B([-26, 25.4, v * 0.4], [22, 25.4, v * 0.4], 0.95);
      B([0, 25, v * 0.6], [0, 39, 0], 0.55);
      B([0, 39, 0], [-24, 26, v * 0.4], 0.16);
      B([0, 39, 0], [18, 26, v * 0.4], 0.16);
    }
    for (const u of [-4.6, 5.6]) B([u, 24.6, -5], [u, 24.6, 5], 0.9);
    for (let u = -25; u <= 21; u += 4.8) B([u, 25.4, -2], [u, 25.4, 2], 0.3);
    gs.w.push(new BoxGeometry(3, 2.2, 3).translate(-9, 23.4, 0));
    gs.r.push(new BoxGeometry(6, 3, 3.6).translate(11, 27.6, 0));
    for (const [k, m] of [["r", red], ["w", w]] as const) this.add(G, merge(gs[k]), m, { cast: true });
    return G;
  }

  /** Ridge Loop's road lamps: a post, its arm, its bloom and its pool of light on the road. */
  private roadLamps(g: Group, o: V3, i0: number, i1: number): void {
    const lane = this.lane!, x0 = this.wall + 1.1, P: number[] = [], posts: BufferGeometry[] = [], pools: BufferGeometry[] = [], side = -lane.side;
    for (let i = Math.ceil(i0 / 12) * 12; i < i1; i += 12) {
      const a = this.at(o, i, side * x0, -1), t = this.at(o, i, side * x0, 7), b = this.at(o, i, side * (x0 - 2.8), 7.2);
      for (const [p, q, r] of [[a, t, 0.09], [t, b, 0.06]] as const) {
        const A = new Vector3(...p), d = new Vector3(...q).sub(A), L = d.length(), geo = new CylinderGeometry(r, r, L, 6);
        geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()));
        geo.translate(p[0] + d.x / 2, p[1] + d.y / 2, p[2] + d.z / 2);
        posts.push(geo);
      }
      P.push(...b);
      const w = 6.5;
      pools.push(strip(this.path, o, i - 4, i + 4, (n) => [[side * (x0 - 4) - w, 0.045, 0], [side * (x0 - 4) + w, 0.045, 1]].map(([x, y, u]) => [clamp(x!, -this.kerb, this.kerb), y!, u!] as Pt), 8 * SEG_M));
    }
    if (!posts.length) return;
    this.add(g, merge(posts), this.m.dark);
    const q = new BufferGeometry();
    q.setAttribute("position", new Float32BufferAttribute(P, 3));
    const pts = new Points(q, this.poolGlow ??= new PointsMaterial({ map: this.glowMat.map, color: "#ffe2ae", size: 5, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, fog: false })); // design-lint-ignore: 3D game art (road lamps)
    pts.renderOrder = 4;
    g.add(pts);
  }
  private poolGlow: PointsMaterial | null = null;

  /* ------------------------------------------------------------ each frame */

  /** The sky goes with the eye; trees far down the road lose their boughs; the night's lamps keep over the car. */
  update(eye: V3, car: V3, s: number, inTunnel: number, chunks: Iterable<Group>): void {
    this.sky.position.set(eye[0], eye[1] - 4, eye[2]);
    const c0 = Math.floor(s / RACING_SEG / CHUNK);
    for (const g of chunks) {
      const near = Math.abs((g.userData["chunk"] as number) - c0) <= NEAR_CHUNKS;
      if (g.userData["near"] === near) continue;
      g.userData["near"] = near;
      for (const o of g.children) {
        const k = o.userData["tree"] as number | undefined;
        if (k !== undefined) (o as InstancedMesh).geometry = near ? this.trees[k]!.full : this.trees[k]!.low;
      }
    }
    if (!this.lights.length) return;
    const side = -this.lane!.side, x0 = this.wall - 1.7, n = Math.round(s / RACING_SEG / 12) * 12;
    for (let i = 0; i < 2; i++) {
      const l = this.lights[i] as SpotLight, k = n + i * 12, p = pointAt(this.path, k * RACING_SEG, U(side * x0), 7.2), q = pointAt(this.path, k * RACING_SEG, U(side * 2));
      l.position.set(...p);
      l.target.position.set(...q);
      l.target.updateMatrixWorld();
    }
    const t = this.lights[2] as PointLight;
    t.intensity = 60 * inTunnel;
    t.position.set(car[0], car[1] + 3.4, car[2]);
  }

  /** Frees a piece's own geometry; what pieces share stays. */
  drop(g: Group): void {
    g.traverse((x) => {
      const m = x as Mesh;
      if (m.geometry && !this.shared.includes(m.geometry)) m.geometry.dispose();
      if ((x as InstancedMesh).isInstancedMesh) (x as InstancedMesh).dispose();
    });
  }
  dispose(): void {
    for (const f of this.free) f();
    for (const g of this.shared) g.dispose();
  }
}

