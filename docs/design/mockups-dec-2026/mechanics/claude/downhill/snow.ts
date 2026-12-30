/** Downhill's snow for the mock-ups: the hill, the running avalanche, the loaded slab, banked ruts and thrown billows, all in the game's own materials. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { clamp, ease, mix, rand } from "../_rig/kit";
import { fbm, noise2, Puffs } from "@/lib/three/games/nightKit";
import { dvHill } from "@/lib/arcade/downhillView";
import { mtnHill } from "@/lib/three/games/downhillMtnLayout";
import { downhillInit } from "@/lib/arcade/downhill";

export const plan = downhillInit(231797883, "normal", 4).plan;
export const hill = mtnHill(dvHill(plan), plan.finish / 20);
export const GATES = plan.gates.map((g) => ({ x: (g.x - 195) / 20, s: g.y / 20 }));
export const N = noise2(77);
export const keep = <O extends T.Object3D>(o: O): O => { o.traverse((q) => (q.userData.keep = true)); return o; };
const snowMat = (o: Partial<T.MeshStandardMaterialParameters> = {}) => new T.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.75, envMapIntensity: 0.75, side: T.DoubleSide, ...o });
const mesh = (g: T.BufferGeometry, m: T.Material, shadow = true) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = shadow; q.frustumCulled = false; return keep(q); };
export const tiltAt = (s: number) => Math.atan(hill.slope(s));

/** A sheet of points (nu × nv) that is laid again each frame, coloured by a blue-to-white value. */
export class Sheet {
  readonly mesh: T.Mesh;
  private p: Float32Array; private c: Float32Array;
  constructor(readonly nu: number, readonly nv: number, o: Partial<T.MeshStandardMaterialParameters> = {}) {
    const g = new T.BufferGeometry(), I: number[] = [];
    this.p = new Float32Array(nu * nv * 3); this.c = new Float32Array(nu * nv * 3);
    g.setAttribute("position", new T.BufferAttribute(this.p, 3)); g.setAttribute("color", new T.BufferAttribute(this.c, 3));
    for (let j = 1; j < nv; j++) for (let i = 1; i < nu; i++) { const a = (j - 1) * nu + i - 1; I.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu); }
    g.setIndex(I);
    this.mesh = mesh(g, snowMat({ vertexColors: true, ...o }));
  }
  /** `f(i, j)` gives x, height over the hill, s and how lit (0 blue shade … 1 white). */
  lay(f: (i: number, j: number) => [number, number, number, number], dark = [0.4, 0.56, 0.86]) {
    let k = 0;
    for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++, k += 3) {
      const [x, h, s, l] = f(i, j);
      this.p[k] = x; this.p[k + 1] = hill.y(s) + h; this.p[k + 2] = -s;
      this.c[k] = mix(dark[0]!, 1, l); this.c[k + 1] = mix(dark[1]!, 1, l); this.c[k + 2] = mix(dark[2]!, 1.02, l);
    }
    const g = this.mesh.geometry; g.attributes.position!.needsUpdate = g.attributes.color!.needsUpdate = true; g.computeVertexNormals();
    return this.mesh;
  }
}

/** The game's own billows, each one placed: [x, y, z, size, alpha, turn]. */
export class Cloud {
  readonly points: T.Points;
  private own: any;
  constructor(colour: string, readonly n: number, hard = false) {
    this.own = new Puffs(colour, () => 844, hard ? { hard: true, round: true } : { op: 1, snow: true });
    this.points = keep(this.own.points);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("look", new T.BufferAttribute(new Float32Array(n * 3), 3));
    this.points.geometry = g;
    this.points.material = this.own.points.material;
    (this.points.material as any).uniforms.k.value = 844;
  }
  set(rows: number[][]) {
    rows.sort((a, b) => a[2]! - b[2]!);
    const p = this.points.geometry.attributes.position!.array as Float32Array, l = this.points.geometry.attributes.look!.array as Float32Array;
    for (let i = 0; i < this.n; i++) { const r = rows[i]; p.set(r ? r.slice(0, 3) : [0, -999, 0], i * 3); l.set(r ? [r[3]!, r[4]!, r[5] ?? 0] : [0, 0, 0], i * 3); }
    this.points.geometry.attributes.position!.needsUpdate = this.points.geometry.attributes.look!.needsUpdate = true;
    return this.points;
  }
}

/** Broken snow blocks: rough lumps, tumbling. */
function lump(seed: number) {
  const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position!, r = rand(seed), k = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!k.has(id)) k.set(id, 0.72 + r() * 0.5); const q = k.get(id)!; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * 0.8, p.getZ(i) * q); }
  g.computeVertexNormals();
  return g;
}
export class Blocks {
  readonly meshes = [3, 8, 15].map((s) => { const m = new T.InstancedMesh(lump(s), snowMat({ flatShading: true }), 140); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return keep(m); });
  private M = new T.Matrix4(); private Q = new T.Quaternion(); private E = new T.Euler();
  /** Rows: [x, y, z, size, turn a, turn b]. */
  set(rows: number[][]) {
    const n = [0, 0, 0];
    rows.forEach((r, i) => { const k = i % 3; if (n[k]! >= 140) return; this.meshes[k]!.setMatrixAt(n[k]!++, this.M.compose(new T.Vector3(r[0], r[1], r[2]), this.Q.setFromEuler(this.E.set(r[4]!, r[5]!, r[4]! * 0.7)), new T.Vector3(r[3], r[3], r[3]))); });
    this.meshes.forEach((m, k) => { m.count = n[k]!; m.instanceMatrix.needsUpdate = true; });
    return this.meshes;
  }
}

const WIDE = 13.5;
/** The front line's shape: how far the front at x lags behind its middle (m), rolling a little as it runs. */
export const lag = (x: number, t: number) => 0.028 * x * x + (fbm(N, x / 3.2 + 30, t * 0.9, 3) - 0.5) * 3.4;
/** The running mass's height, `d` metres behind its front at x. */
export function massAt(x: number, d: number, t: number, big: number, run: number): number {
  if (d <= 0) return -0.12;
  const lip = Math.sqrt(1 - (1 - Math.min(1, d / 1.7)) ** 2), churn = fbm(N, x / 2.1 + 9, d / 2.1 - run * 0.16 + 40, 4) - 0.5, roll = fbm(N, x / 5 + 60, d / 5 - run * 0.1, 3) - 0.5;
  return big * lip * (1.25 + roll * 1.5 + churn * 1.5 * Math.min(1, d / 1.2)) * mix(1, 0.72, clamp((d - 8) / 26));
}
export class Avalanche {
  private body = new Sheet(72, 86);
  private blocks = new Blocks();
  private under = new Cloud("#b4c8ea", 260);
  private white = new Cloud("#ffffff", 620);
  private grit = new Cloud("#ffffff", 420, true);
  private seeds = Array.from({ length: 900 }, ((r) => () => [r(), r(), r(), r(), r()])(rand(5)));
  /** `front`: s of the front's middle; `big` 0…1 how grown; `run` metres it has run; `cloud` 0…1; `cam`: its place, kept clear. */
  parts(front: number, t: number, big: number, run: number, cloud: number, cam: number[], him: number[]): T.Object3D[] {
    const F = (x: number) => front - lag(x, t), D = (j: number) => (j / 85) ** 1.7 * 46 - 0.25;
    this.body.lay((i, j) => {
      const x = mix(-WIDE, WIDE, i / 71), d = D(j), s = F(x) - d, h = massAt(x, d, t, big, run), c = fbm(N, x / 1.3, d / 1.3 - run * 0.2, 3);
      const rough = (fbm(N, x / 1.1 + 5, h / 0.9 + d - run * 0.25, 4) - 0.5) * 2 * Math.min(1, big) * clamp(1 - (d - 3) / 3);
      return [x, h, s + rough, clamp(0.12 + h * 0.42 / Math.max(0.3, big) + (c - 0.5) * 1.7)];
    });
    const lumps: number[][] = [], low: number[][] = [], high: number[][] = [], grit: number[][] = [], S = this.seeds;
    for (let i = 0; i < 380; i++) {
      const [a, b, c, e, f] = S[i]! as number[], x = mix(-WIDE + 0.4, WIDE - 0.4, a!), life = (b! + t * (0.55 + c! * 0.5)) % 1, near = i < 230;
      // A block is thrown over the lip, rolls down its face and is run over again.
      const d = near ? mix(3.2, -1.3 - 1.2 * c!, life) : 3 + e! * 24, size = (near ? 0.1 + 0.3 * c! * c! : 0.13 + 0.42 * c! * c!) * clamp(big * 1.4) * (near ? Math.min(1, life * 6, (1 - life) * 5) : 1);
      const h = Math.max(d > 0 ? massAt(x, d, t, big, run) : 0, 0) + (near ? (d > 0 ? 0.6 : 0.6 * (1 - life) * 4) * big * Math.sin(Math.PI * life) * e! : 0.05) + size * 0.25, s = F(x) - d;
      lumps.push([x, hill.y(s) + h, -s, size, t * 7 * (0.4 + e!) + f! * 6, f! * 6 + t * 3]);
    }
    // Thin where it would stand between the camera and him, or at the lens.
    const v = him.map((q, k) => q - cam[k]!), long = Math.hypot(...v);
    const far = (x: number, y: number, z: number) => {
      const w = [x - cam[0]!, y - cam[1]!, z - cam[2]!], k = clamp((w[0]! * v[0]! + w[1]! * v[1]! + w[2]! * v[2]!) / long / long), off = Math.hypot(...w.map((q, j) => q - v[j]! * k));
      return clamp((Math.hypot(...w) - 3.2) / 3.5) * mix(1, clamp((off - 0.7) / 1.5), k < 1 ? 1 : 0.3);
    };
    for (let i = 0; i < 820; i++) {
      const [a, b, c, e, f] = S[i]! as number[], x = mix(-WIDE + 0.5, WIDE - 0.5, a!), life = (b! + t * (0.3 + 0.35 * c!)) % 1, d = mix(0.2, 6 + 26 * e!, life ** 1.2), s = F(x) - d;
      const y = hill.y(s) + massAt(x, d, t, big, run) * 0.7 + (0.5 + life * (0.9 + 1.4 * f! * (big - 1 > 0 ? big : 0) + 4.2 * f! * clamp(d / 9))) * cloud, size = (0.9 + 2.6 * life + 1.2 * c!) * mix(0.5, 1, cloud), al = Math.min(1, life * 7) * (1 - life) ** 0.8 * cloud * far(x, y, -s);
      if (al < 0.02) continue;
      if (i % 4 === 0) low.push([x, y - 0.5, -s, size * 1.1, al * 0.85, f! * 6 + life * 1.4]); else high.push([x, y, -s, size, al * 0.85, f! * 6 + life * 1.4]);
    }
    for (let i = 0; i < 420; i++) {
      const [a, b, c, e, f] = S[i + 300]! as number[], x = mix(-WIDE + 0.5, WIDE - 0.5, a!), life = (b! + t * (1.1 + c!)) % 1, d = 1.6 - life * (2.4 + 2.6 * e!), s = F(x) - d, y = hill.y(s) + 1.2 * big + (2.6 * f! + 0.6) * big * life - 3.4 * big * life * life;
      if (y > hill.y(s)) grit.push([x, y, -s, 0.05 + 0.09 * c!, big * Math.min(1, (1 - life) * 4) * far(x, y, -s)]);
    }
    return [this.body.mesh, ...this.blocks.set(lumps), this.under.set(low), this.white.set(high), this.grit.set(grit)];
  }
}

/** The loaded slope: deep wind-blown snow lying proud of the piste from `a` to `b`, that cracks along a line and goes in plates. */
export class Slab {
  private sheet = new Sheet(64, 40);
  private crack = new Sheet(120, 5, { roughness: 1 });
  private plates: { m: T.Mesh; x: number; s: number; r: number[] }[] = [];
  constructor(readonly a: number, readonly b: number, readonly line: number, readonly deep = 0.75) {
    const r = rand(12), nx = 9, ns = 7, pts = Array.from({ length: ns + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => [mix(-WIDE, WIDE, i / nx) + (i && i < nx ? (r() - 0.5) * 1.9 : 0), j === 0 ? this.jag(mix(-WIDE, WIDE, i / nx)) : mix(line, b, j / ns) + (j < ns ? (r() - 0.5) * 1.9 : (r() - 0.5) * 0.8)] as const));
    const top = snowMat(), edge = snowMat({ color: "#a9c0ea" });
    for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) {
      const q = [pts[j]![i]!, pts[j]![i + 1]!, pts[j + 1]![i + 1]!, pts[j + 1]![i]!], cx = q.reduce((v, p) => v + p[0] / 4, 0), cs = q.reduce((v, p) => v + p[1] / 4, 0), P: number[] = [], h = (x: number, s: number) => this.rise(x, s), at = (p: readonly [number, number], y: number) => [p[0] - cx, hill.y(p[1]) - hill.y(cs) + y, -(p[1] - cs)];
      const n = 5, U = (u: number, v: number): [number, number] => { const e = (a2: number) => mix(q[0]![a2 as 0], q[1]![a2 as 0], u) * (1 - v) + mix(q[3]![a2 as 0], q[2]![a2 as 0], u) * v; return [e(0), e(1)]; };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = [U(x / n, y / n), U((x + 1) / n, y / n), U((x + 1) / n, (y + 1) / n), U(x / n, (y + 1) / n)].map((p) => at(p, h(p[0], p[1]))); P.push(...c[0]!, ...c[1]!, ...c[2]!, ...c[0]!, ...c[2]!, ...c[3]!); }
      const tops = P.length / 3;
      for (let k = 0; k < 4; k++) { const p = q[k]!, w = q[(k + 1) % 4]!; const A = at(p, h(...p)), B = at(w, h(...w)), C = at(w, 0), E = at(p, 0); P.push(...A, ...B, ...C, ...A, ...C, ...E); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.addGroup(0, tops, 0); g.addGroup(tops, P.length / 3 - tops, 1);
      const m = mesh(g, top); m.material = [top, edge] as any;
      this.plates.push({ m, x: cx, s: cs, r: [r(), r(), r(), r()] });
    }
  }
  jag(x: number) { return this.line + (fbm(N, x / 2.4 + 3, 8, 4) - 0.5) * 3.2 + Math.abs(((x * 0.8 + 50) % 2) - 1) * 0.55; }
  rise(x: number, s: number) { const e = clamp((s - this.a) / 2.4), f = clamp((this.b - s) / 1.1); return this.deep * Math.sqrt(1 - (1 - e) ** 2) * Math.sqrt(1 - (1 - f) ** 2) * (1 + (fbm(N, x / 6 + 11, s / 3.4, 3) - 0.5) * 0.9) + 0.02; }
  /** `reach`: how far the crack has run each way from x0 (m); `go`: seconds since it let go. */
  parts(x0: number, reach: number, go: number): T.Object3D[] {
    const cut = go > 0;
    this.sheet.lay((i, j) => { const x = mix(-WIDE, WIDE, i / 63), k = j / 39, s = cut ? mix(this.a - 0.4, this.jag(x), k) : mix(this.a - 0.4, this.b + 0.1, k); return [x, k >= 1 && cut ? this.rise(x, s) : this.rise(x, s) - (j === 0 || (j === 39 && !cut) ? 0.1 : 0), s, clamp(0.55 + this.rise(x, s) * 0.6 + (fbm(N, x / 5 + 11, s / 2.2, 3) - 0.5) * 0.9)]; });
    const out: T.Object3D[] = [this.sheet.mesh];
    if (reach > 0 && go < 0.02) out.push(this.crack.lay((i, j) => { const x = x0 + mix(-reach, reach, i / 119), q = clamp(x, -WIDE, WIDE), w = 0.3 * (0.35 + 1.1 * N(q * 1.3 + 7, 3)) * Math.sqrt(1 - (Math.abs(i / 59.5 - 1)) ** 2) * clamp(reach / 5) + 0.015, k = j / 4 - 0.5; return [q, this.rise(q, this.jag(q)) + 0.03, this.jag(q) + k * 2 * w, k > 0.3 ? 0.9 : k > 0 ? 0.3 : 0]; }, [0.17, 0.27, 0.46]));
    if (cut) for (const p of this.plates) {
      // The lower plates go first; each slides, tips and sinks into the running snow.
      const wait = (this.b - p.s) * 0.012 + p.r[0]! * 0.12, k = Math.max(0, go - wait), run = 0.5 * 26 * k * k + 1.2 * k + go * 0.6, s = p.s + run;
      p.m.position.set(p.x + (p.r[1]! - 0.5) * k * 1.6, hill.y(s) + 0.25 * Math.sin(Math.min(k * 3, 1.5)) - 1.3 * ease(k, 0.75, 1.35), -s);
      p.m.rotation.set((p.r[2]! - 0.35) * 0.55 * ease(k, 0, 0.8), (p.r[3]! - 0.5) * 0.7 * ease(k, 0, 1), (p.r[1]! - 0.5) * 0.6 * ease(k, 0, 0.8));
      p.m.visible = k < 1.35;
      if (p.m.visible) out.push(p.m);
    }
    return out;
  }
}

/** Run one's way down the first gates, and the ruts it left: a polished groove whose outside wall is the snow he threw. */
const WAY = [[0, 0], ...GATES.slice(0, 5).map((g) => [g.s, g.x * 0.93])] as [number, number][];
export const wayX = (s: number) => { for (let i = 1; i < WAY.length; i++) if (s <= WAY[i]![0]) return mix(WAY[i - 1]![1], WAY[i]![1], ease(s, WAY[i - 1]![0], WAY[i]![0])); return WAY.at(-1)![1]; };
/** How hard and which way the turn banks at s (− its wall is on the left). */
export const bankAt = (s: number) => { let v = 0; for (let i = 1; i < WAY.length - 1; i++) { const out = Math.sign(WAY[i]![1] - (WAY[i - 1]![1] + WAY[i + 1]![1]) / 2); v += out * Math.exp(-(((s - WAY[i]![0]) / 8.5) ** 2)); } return v; };
const WALL = 1.75;
const profile = (u: number, b: number) => (u < 0 ? 0.03 + (0.1 + 0.08 * b) * Math.exp(-(((u + 0.72) / 0.2) ** 2)) : u < WALL ? 0.03 + (0.12 + 1.25 * b) * (u / WALL) ** 1.7 : (0.15 + 1.25 * b) * clamp(1 - (u - WALL) / 0.85) ** 1.3);
/** His height on the wall `u` metres up from the groove. */
export const wallAt = (s: number, u: number) => profile(u, Math.min(1, Math.abs(bankAt(s))));
const ACROSS = [-1.15, -0.92, -0.72, -0.52, -0.3, 0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.68, 1.8, 2, 2.25, 2.65];
export class Ruts {
  private sheet = new Sheet(ACROSS.length, 440, { roughness: 0.45 });
  private crumbs = new Blocks();
  private row = Array.from({ length: 330 }, ((r) => () => [r(), r(), r(), r()])(rand(21)));
  /** Cut as far as `to` (m). */
  parts(to: number): T.Object3D[] {
    const done = (s: number) => clamp((to - s) / 3.5), side = (s: number) => clamp(bankAt(s) * 6, -1, 1) || 1;
    this.sheet.lay((i, j) => {
      const s = -2 + (j / 439) * 190, b = Math.min(1, Math.abs(bankAt(s))), e = side(s), u = ACROSS[i]!, k = done(s), rough = (fbm(N, s / 0.9, u * 2 + 5, 3) - 0.5) * (u > 1.1 && u < 2.4 ? 0.34 * (0.3 + b) : 0.03), h = i === 0 || i === ACROSS.length - 1 ? -0.06 : (profile(u, b) + rough) * k - 0.06 * (1 - k) * 2;
      const groove = Math.exp(-(((Math.abs(u) - 0.17) / 0.08) ** 2)) * 0.5, streak = (N(u * 9, s / 7) - 0.5) * 0.5;
      return [wayX(s) + e * u, h, s, clamp(u > -0.55 && u < 1.35 ? 0.5 + u * 0.22 + streak - groove : 1 + rough)];
    });
    const rows = this.row.map(([a, b, c, d]) => { const s = a! * 186, q = Math.min(1, Math.abs(bankAt(s))), u = 1.55 + b! * (0.7 + 0.9 * q), size = (0.05 + 0.17 * c! * c!) * (0.4 + q) * done(s); return [wayX(s) + side(s) * u, hill.y(s) + profile(u, q) + size * 0.4, -s, size, d! * 6, c! * 6]; }).filter((r) => r[3]! > 0.01);
    return [this.sheet.mesh, ...this.crumbs.set(rows)];
  }
}
