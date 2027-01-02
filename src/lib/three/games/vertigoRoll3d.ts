/**
 * Vertigo's rolling race in 3D (vertigoRev 4, 31 Dec 2026; display only, never read by the sim): the signed stone look
 * (vertigoStone3d.ts: its sky, islands, light, gate and steel ball) round a course of three heights. The roads, the raised
 * kerbs, the speed strips, the rounded slab and its wall are laid here from the places vertigoRollView.ts gives them, so what
 * is seen is what the sim judges.
 *
 * Everything is laid before the race begins, in stretches, so that nothing is built while the ball runs. Once a road is taken
 * at a split the others thin out and go (a fine grain of holes, no see-through sorting), and so does a wall between the eye and
 * the ball. Under a slab a second light comes up from the valley.
 */
import { type BufferGeometry, DirectionalLight, Group, InstancedMesh, type Material, Matrix4, Mesh, Vector3 } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import type { VgState } from "@/lib/arcade/vertigo";
import { vertigoArtReady, vgImage } from "@/lib/arcade/vertigoArt.renderer";
import { vgLiveView } from "@/lib/arcade/vertigo.renderer";
import type { StoneCast } from "@/lib/arcade/vertigoStone.renderer";
import { drawVertigoRoll, rollIsles, vrKerbAt, VR_KERB, VR_WALL, vrWallBlocks } from "@/lib/arcade/vertigoRoll.renderer";
import { VG_BALL } from "@/lib/arcade/vertigoBall";
import { VR_EV, VR_GAP, VR_SLAB, VR_U, vrCourseOf, vrHalf, type VrState } from "@/lib/arcade/vertigoRoll";
import { vrHead, vrPathOf, vrPt, vrRound, vrShown, vrWallShown, vrWorld, vrBody, VR_R, VR_ROUND, type VrFrame, type VrPath, type VrRace, type VrWorld } from "@/lib/arcade/vertigoRollView";
import type { ThreeHost } from "../host";
import { loadProps, type PropSet } from "../loader";
import type { CameraMatrices } from "../projection";
import { ghostly, Rivals3D, RivalTrail, type RivalFigure } from "./rivals3d";
import { clamp, Heap, layRoad, LEAF, lerp, noise, pose, ROCK, smooth, stream, VertigoStoneView } from "./vertigoStone3d";
import { VERTIGOSTONE_3D_URL } from "./vertigoStone3d.data";

const uu = (n: number) => n / VR_U;
type Put = (s: number, u: number, y: number) => readonly [number, number, number];
type Line = readonly (readonly [number, number])[];
interface Opts { step?: number; uv?: (u: number, s: number, k: number) => readonly [number, number]; tint?: (u: number, s: number, y: number) => readonly number[] }
/** A strip along the road: `across(s)` is its outline there, left to right. */
function strip(h: Heap, put: Put, s0: number, s1: number, across: (s: number) => Line, { step = 0.42, uv = (u, s) => [u / 2 + 0.5, s / 4], tint }: Opts = {}): void {
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  let last: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = lerp(s0, s1, i / n), row = across(s).map(([u, y], k) => h.point(put(s, u, y), ...uv(u, s, k), tint?.(u, s, y)));
    for (let j = 0; i && j < row.length - 1; j++) h.ix.push(last[j]!, last[j + 1]!, row[j + 1]!, last[j]!, row[j + 1]!, row[j]!);
    last = row;
  }
}
/** A square-edged rail along the road (each face its own, so that its edges stay hard). */
function rail(h: Heap, put: Put, s0: number, s1: number, face: (s: number) => readonly [number, number, number, number], step = 0.42): void {
  for (const k of [0, 1, 2] as const) strip(h, put, s0, s1, (s) => { const [a, b, y0, y1] = face(s), q = [[a, y0], [a, y1], [b, y1], [b, y0]] as const; return [q[k]!, q[k + 1]!]; }, { step });
}

/** A model laid along the road and bent with it: its long side (z, `long` units) runs from s0 to s1, its x across, its y up. */
function bend(h: Heap, g: BufferGeometry, long: number, s0: number, s1: number, at: (s: number, x: number, y: number) => readonly [number, number, number]): void {
  const P = g.getAttribute("position"), T = g.getAttribute("uv"), I = g.getIndex()!, first = h.at.length / 3;
  for (let i = 0; i < P.count; i++) h.point(at(lerp(s0, s1, clamp(0.5 - P.getZ(i) / long)), P.getX(i), P.getY(i)), T.getX(i), T.getY(i));
  for (let i = 0; i < I.count; i++) h.ix.push(first + I.getX(i));
}

type Stuff = "lawn" | "pave" | "earth" | "amber" | "bronze" | "stone" | "kerb";
interface Laid { heaps: Record<Stuff, Heap>; tufts: Matrix4[] }
const laid = (): Laid => ({ heaps: { lawn: new Heap(), pave: new Heap(), earth: new Heap(), amber: new Heap(), bronze: new Heap(), stone: new Heap(), kerb: new Heap() }, tufts: [] });

/** One piece of the course. `on`: how far along its way it starts, so that the paving runs on from the piece before. */
function layPiece(out: Laid, w: VrWorld, i: number, on: number, kerb: BufferGeometry): void {
  const p = w.c.pieces[i]!;
  if (p.kind === VR_GAP) return;
  const { heaps: H } = out, len = w.laid[i]!.len, k = Math.abs(w.laid[i]!.k), r = stream(77 + i * 131), step = clamp(Math.sqrt(0.045 / Math.max(k, 0.01)), 0.16, 0.5);
  const put: Put = (s, u, y) => { const q = vrPt(w, i, s, u, y); return [q[0], q[2], -q[1]]; };
  const half = (s: number) => uu(vrHalf(p, clamp(s, 0, len) * VR_U)), before = w.back[i]! >= 0 ? w.c.pieces[w.back[i]!]! : null;
  const t = p.strip;
  if (t) {
    const a = uu(t.a), b = uu(t.b), lo = uu(t.lo), hi = uu(t.hi), y = t.under ? -2 * VR_ROUND : 0, d = t.under ? -1 : 1;
    // Laid the other way round underneath, so that it faces out of the stone there too.
    const row: Line = t.under ? [[hi, y - 0.006], [lo, y - 0.006]] : [[lo, y + 0.006], [hi, y + 0.006]];
    strip(H.amber, put, a, b, () => row, { step, uv: (u, s) => [(u - lo) / (hi - lo), s / 1.6] });
    for (const e of [lo, hi]) rail(H.bronze, put, a, b, () => [e - 0.018 * d, e + 0.018 * d, y, y + 0.028 * d], step);
  }
  if (p.kind === VR_SLAB) {
    const hw = uu(p.hw), all = 4 * hw + 2 * Math.PI * VR_ROUND, cut: number[] = [], arc = Math.PI * VR_ROUND;
    // Round from the middle of the underside: flat, the left edge, the top, the right edge, flat again.
    const from = -(2 * hw + arc);
    for (const q of [from, -hw - arc, ...[1, 2, 3, 4, 5, 6, 7].map((n) => -hw - arc + (arc * n) / 8), -hw, 0, hw, ...[1, 2, 3, 4, 5, 6, 7].map((n) => hw + (arc * n) / 8), hw + arc, -from]) cut.push(q);
    const line = cut.map((q) => { const g = vrRound(q, hw); return [g.u, g.y] as const; }), wide = Math.max(1, Math.round(all / 2));
    strip(H.pave, put, 0, len, () => line, { step: 0.5, uv: (_u, s, n) => [((cut[n]! - from) / all) * wide + 0.5, (on + s) / 4] });
    for (const [s, d] of [[0, 1], [len, -1]] as const) {
      const mid = H.stone.point(put(s, 0, -VR_ROUND)), rim = line.map(([u, y]) => H.stone.point(put(s, u, y)));
      for (let n = 1; n < rim.length; n++) H.stone.ix.push(...(d > 0 ? [mid, rim[n]!, rim[n - 1]!] : [mid, rim[n - 1]!, rim[n]!]));
    }
    // Moss along both edges.
    for (let n = 0; n < len / 0.4; n++) for (const e of [-1, 1]) if (r() < 0.7) {
      const g = vrRound(e * (hw + 0.05 + r() * 0.3), hw);
      out.tufts.push(pose(put(0.1 + r() * (len - 0.2), g.u, g.y - 0.02), r() * 6, 0.1 + r() * 0.07));
    }
    return;
  }
  const more = p.kerb ? VR_KERB.w + 0.05 : 0, turfAt = p.kerb ? 0.1 : 0.27;
  strip(H.lawn, put, 0, len, (s) => { const h = half(s) + more - 0.02; return [[-h, -0.012], [0, -0.012], [h, -0.012]]; }, { step, uv: (u, s) => [u * 0.9, (on + s) * 0.9] });
  strip(H.pave, put, 0, len, (s) => { const h = half(s) - turfAt; return [[-h, 0], [0, 0.004], [h, 0]]; }, { step, uv: (u, s) => [u / 2 + 0.5, (on + s) / 4] });
  // The kerb's stones: low ones set in the edge, or standing ones with a bronze rail on the side the ball meets.
  const each = clamp(Math.sqrt(1.2 / Math.max(k, 0.05)), 0.9, p.kerb ? 1.5 : 2), n = Math.max(1, Math.round(len / each));
  for (let j = 0; j < n; j++) for (const e of [-1, 1]) {
    const a = (len * j) / n, b = (len * (j + 1)) / n;
    if (!p.kerb) bend(H.kerb, kerb, 2, a, b, (s, x, y) => put(s, e * (half(s) - 0.071) + x, y - 0.035));
    else bend(H.kerb, kerb, 2, a, b, (s, x, y) => { const q = vrKerbAt(i, w, s)!; return put(s, e * (q.in + 0.022 + VR_KERB.w / 2) + (x / 0.141) * VR_KERB.w, ((y + 0.107) / 0.211) * (q.h + 0.08) - 0.08); });
  }
  if (p.kerb) for (const e of [-1, 1]) rail(H.bronze, put, 0, len, (s) => { const q = vrKerbAt(i, w, s)!, a = e * q.in, b = e * (q.in + 0.03); return [Math.min(a, b), Math.max(a, b), q.h - 0.09, q.h - 0.02]; }, step * 0.7);
  // The ground it stands on: turf hanging over the edge, then rock.
  const nearOpen = !before || before.kind === VR_GAP, far = p.nx.map((q) => w.c.pieces[q.to]!), farOpen = far.length > 0 && far[0]!.kind === VR_GAP;
  const deep = (s: number, q: number) => { const m = put(s, q, 0); return noise(m[0] * 0.9 + q * 7, m[2] * 0.9, 3) - 0.5; };
  const soil = (u: number, s: number, y: number) => {
    const q = put(s, u, 0), m = noise(q[0] * 1.7 + 3, q[2] * 1.7 + y * 2.2, 3), g = smooth(-0.3, -0.1, y + (m - 0.5) * 0.36);
    return ROCK.map((v, c) => lerp(v * (0.55 + m * 0.95), LEAF[c]! * (0.7 + m * 0.8), g));
  };
  strip(H.earth, put, 0, len, (s) => {
    const h = half(s) + more, q = 0.36 + 0.64 * smooth(0, 1.3, Math.min(nearOpen ? s : 9, farOpen ? len - s : 9)), d = [1, 2, 3, 4, 5].map((m) => deep(s, m)) as [number, number, number, number, number];
    return [
      [h, -0.02], [h + 0.05 + d[0] * 0.1, -0.12], [h * 0.96 + d[1] * 0.2, -0.3 + d[1] * 0.2], [h * 0.72 + d[2] * 0.4, (-0.62 + d[2] * 0.6) * q], [d[3] * 0.4, (-0.92 + d[3] * 0.9) * q],
      [-h * 0.72 + d[4] * 0.4, (-0.62 + d[4] * 0.6) * q], [-h * 0.96 - d[1] * 0.2, -0.3 + d[0] * 0.2], [-h - 0.05 - d[2] * 0.1, -0.12], [-h, -0.02],
    ];
  }, { step: Math.min(0.3, step), tint: soil });
  for (const [s, d, open] of [[0, 1, nearOpen || (before!.nx.length === 1 && half(0) > uu(before!.hw2) + 0.2)], [len, -1, farOpen || far.length > 1]] as const) {
    if (!open) continue;
    const h = half(s) + more, first = H.earth.at.length / 3, nx = 22;
    // A low sill of stones across a lip, and the broken end under it.
    if (d > 0 ? nearOpen : farOpen) {
      const m = Math.max(1, Math.round(half(s))), wide = (2 * half(s) - 0.02) / m;
      for (let q = 0; q < m; q++) bend(H.kerb, kerb, 2, -half(s) + 0.01 + q * wide, -half(s) + 0.01 + (q + 1) * wide, (u, x, y) => put(s + d * (0.063 - x * 0.9), u, y * 1.1 - 0.045));
    }
    for (let j = 0; j <= 5; j++) for (let q = 0; q <= nx; q++) {
      const x = (q / nx) * 2 - 1, y = -0.03 - (j / 5) * (0.15 + 0.34 * (1 - Math.abs(x) ** 3)), g = put(s, x * h, y), m = noise(g[0] * 2.6 + x * 5, g[2] * 2.6 + y * 5, 3) - 0.5;
      H.earth.point(put(s + d * (0.01 + 0.16 * (j / 5) + (j ? m * 0.16 : 0)), x * h * (1 - 0.05 * (j / 5)), y), 0, 0, soil(x * h, s, y));
      if (!j || !q) continue;
      const e = first + j * (nx + 1) + q, f = e - nx - 1;
      H.earth.ix.push(...(d > 0 ? [f - 1, e - 1, e, f - 1, e, f] : [f - 1, e, e - 1, f - 1, f, e]));
    }
  }
  for (const e of [-1, 1]) for (const [side, y, size, many] of (p.kerb ? [[-0.06, -0.02, 0.1, 6], [0.27, -0.08, 0.2, 8]] : [[-0.2, -0.02, 0.13, 8], [0.045, -0.13, 0.2, 9]]) as [number, number, number, number][])
    for (let m = Math.floor(len * many); m > 0; m--) {
      const s = r() * len, h = size * (0.7 + r() * 0.8);
      out.tufts.push(pose(put(s, e * (half(s) + side) + (r() - 0.5) * 0.07, y), r() * 6, h, h * (0.8 + r() * 0.5), h));
    }
}

/** The wall across a slab: courses of its own stone, a lintel, grass on top. */
function layWall(w: VrWorld, i: number, at: number, door: number): { stones: Matrix4[]; tufts: Matrix4[] } {
  const hw = uu(w.c.pieces[i]!.hw), stones: Matrix4[] = [], tufts: Matrix4[] = [], th = vrHead(w, i, at) + Math.PI / 2, course = VR_WALL.lintel / 5;
  const put: Put = (s, u, y) => { const q = vrPt(w, i, at + s, u, y); return [q[0], q[2], -q[1]]; };
  for (const [l, r, y0, y1] of vrWallBlocks(hw, door)) {
    const n = Math.round((y1 - Math.max(0, y0)) / course), high = (y1 - Math.max(0, y0)) / n, many = Math.max(1, Math.round((r - l) / 1.5));
    for (let j = 0; j < n; j++) for (let q = 0; q < many; q++) for (const d of [-1, 1])
      stones.push(pose(put(d * (VR_WALL.deep / 2 - 0.075), l + ((r - l) * (q + 0.5)) / many, Math.max(0, y0) + (j + 0.5) * high), th + ((j + q) % 2 ? Math.PI : 0), 1.06, high / 0.205, (r - l) / many / 2 / 1.0));
  }
  const g = stream(9 + i);
  for (let q = 0; q < 34; q++) { const k = 0.12 + g() * 0.14; tufts.push(pose(put((g() - 0.5) * 0.24, (g() * 2 - 1) * (hw + VR_ROUND), VR_WALL.h - 0.02), g() * 6, k)); }
  return { stones, tufts };
}

/** A stretch of the course that is drawn, thinned or left out as one. */
interface Part { node: Group; i: number; wall: number; meshes: { m: Mesh; stuff: Material }[]; slot: number }

export class VertigoRollView extends VertigoStoneView {
  private readonly under = new DirectionalLight("#cfe6ff", 0); // design-lint-ignore: 3D game art (light from the valley)
  private readonly grain = [0, 1, 2].map(() => ({ value: 1 }));
  private readonly thin = new Map<Material, Material[]>();
  private parts: Part[] = [];
  private world: VrWorld | null = null;
  private low: VrPath | null = null;
  private jobs: (() => void)[] = [];
  private readonly rivals: Rivals3D<VrState>;

  constructor(host: ThreeHost, props: PropSet) {
    super(host, props);
    this.under.position.set(-6, -30, 10);
    host.scene.add(this.under, this.under.target);
    this.rivals = new Rivals3D(host.scene, host.renderer?.domElement ?? null, () => this.rival(), 2 * VR_R);
  }

  /** Lays the whole course before it is shown, a stretch at a time. */
  async ready(s: VrState): Promise<void> {
    this.begin(vrWorld(vrCourseOf(s)));
    for (let had = performance.now(); this.jobs.length; ) {
      this.jobs.shift()!();
      if (performance.now() - had > 10) { await new Promise((r) => setTimeout(r, 0)); had = performance.now(); }
    }
  }

  /** Another player's ball in a live race, and the line it has rolled: theirs alone, rolled by how far down its road it is. */
  private rival(): RivalFigure<VrState> {
    const root = new Group(), ball = new Group(), trail = new RivalTrail(46, 0.11, 0.7), to = (v: readonly number[]): [number, number, number] => [v[0]!, v[2]!, -v[1]!];
    ball.add(...this.ball.children.map((c) => c.clone()));
    ball.matrixAutoUpdate = false;
    root.add(ball, trail.mesh);
    const paint = ghostly(ball), k = VG_BALL.r / 0.3;
    return {
      root,
      paint: { dye: (colour) => (paint.dye(colour), trail.dye(colour)), fade: paint.fade },
      stand: (s, past) => {
        const w = this.world;
        if (!w || s.pi >= w.c.pieces.length) return null;
        const b = vrBody(w, s);
        if (Math.hypot(b.p[0] - this.eye.x, b.p[1] + this.eye.z, b.p[2] - this.eye.y) > 110) return null;
        const h = vrHead(w, s.pi, uu(s.at)), q = -uu(s.at) / VR_R, out = new Vector3(Math.cos(h), 0, Math.sin(h)), up = new Vector3(...to(b.n)), ahead = new Vector3().crossVectors(up, out).normalize();
        out.crossVectors(ahead, up).normalize();
        up.applyAxisAngle(out, q);
        ahead.applyAxisAngle(out, q);
        ball.matrix.makeBasis(out, up, ahead.negate()).scale(new Vector3(k, k, k)).setPosition(...to(b.p));
        ball.matrixWorldNeedsUpdate = true;
        const line = past.filter((r) => r.phase === 1 && !r.air).map((r) => vrBody(w, r)).filter((r) => r.foot);
        trail.set(line.map((r) => to([r.foot![0] + r.n[0] * 0.02, r.foot![1] + r.n[1] * 0.02, r.foot![2] + r.n[2] * 0.02])), [this.eye.x, this.eye.y, this.eye.z]);
        return to([b.p[0], b.p[1], b.p[2] + VR_R * 1.3]);
      },
    };
  }
  protected override after(cam: CameraMatrices): void {
    this.rivals.names(cam, this.ratio);
  }

  private begin(w: VrWorld): void {
    if (this.world === w) return;
    for (const p of this.parts) this.stage(p.node);
    this.parts = [];
    this.world = w;
    const c = w.c, kerb = this.props.get("kerb")!.geometry;
    this.low = vrPathOf(w, 0);
    rollIsles(w, this.low);
    const runs: number[][] = [];
    c.pieces.forEach((p, i) => {
      const last = runs[runs.length - 1], q = last && c.pieces[last[0]!]!;
      if (q && q.sec === p.sec && q.way === p.way) last.push(i);
      else runs.push([i]);
    });
    this.jobs = runs.map((list) => () => {
      const out = laid(), P = vrPathOf(w, list[0]!);
      for (const i of list) layPiece(out, w, i, P.from[P.spot[i]!]!, kerb);
      this.part(out.heaps, [], out.tufts, list[0]!, -1);
      for (const i of list) (c.pieces[i]!.walls ?? []).forEach((q, n) => { const x = layWall(w, i, uu(q.at), uu(q.door)); this.part(null, x.stones, x.tufts, i, n); });
    });
    // The finish past the line, in the signed look's own road.
    this.jobs.push(() => {
      const L = this.low!.L, r = layRoad(L, (p) => p === L.course.pieces[L.course.pieces.length - 1]);
      this.part({ ...r, kerb: new Heap() }, r.kerbs, r.tufts, -1, -1);
    }, () => { this.setLand(this.low!.L); });
  }
  private part(heaps: Partial<Record<Stuff, Heap>> | null, stones: Matrix4[], tufts: Matrix4[], i: number, wall: number): void {
    const node = new Group(), meshes: Part["meshes"] = [], paints = this.roadPaints(), kerb = this.textured("kerb"), stuff: Record<Stuff, Material> = { ...paints, kerb };
    const add = (m: Mesh, cast: boolean) => { m.castShadow = cast; m.receiveShadow = true; meshes.push({ m, stuff: m.material as Material }); node.add(m); };
    for (const k of Object.keys(stuff) as Stuff[]) { const h = heaps?.[k]; if (h?.ix.length) add(new Mesh(h.geometry(), stuff[k]), k === "kerb" || k === "bronze" || k === "earth" || k === "pave"); }
    for (const [list, name, paint] of [[stones, "kerb", kerb], [tufts, "tuft", this.leaves("tuft", 0.22)]] as const) {
      if (!list.length) continue;
      const q = new InstancedMesh(this.props.get(name)!.geometry, paint, list.length);
      list.forEach((t, n) => q.setMatrixAt(n, t));
      q.computeBoundingSphere();
      if (name === "tuft") this.tinted(q, "tuft");
      add(q, name === "kerb");
    }
    this.host.scene.add(node);
    this.parts.push({ node, i, wall, meshes, slot: -1 });
  }

  /** The same paint with a grain of holes in it, as many as `grain` leaves out. */
  private thinned(m: Material, slot: number): Material {
    let all = this.thin.get(m);
    if (!all) this.thin.set(m, (all = []));
    if (all[slot]) return all[slot]!;
    const q = this.own(m.clone()), base = m.onBeforeCompile, key = m.customProgramCacheKey, k = this.grain[slot]!;
    q.onBeforeCompile = (h, r) => {
      base.call(m, h, r);
      h.uniforms["uShown"] = k;
      h.fragmentShader = "uniform float uShown;\n" + h.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
 { vec2 q = mod(floor(gl_FragCoord.xy), 4.); vec2 a = mod(q, 2.), b = floor(q * .5); float t = 4. * (a.x * 2. + a.y * 3. - a.x * a.y * 4.) + (b.x * 2. + b.y * 3. - b.x * b.y * 4.); if ((t + .5) / 16. > uShown) discard; }`);
    };
    q.customProgramCacheKey = () => `${key.call(m)}-thin`;
    return (all[slot] = q);
  }
  private show(p: Part, a: number, slot: number): void {
    p.node.visible = a > 0.03;
    const use = a > 0.98 ? -1 : slot;
    if (use >= 0) this.grain[use]!.value = a;
    if (!p.node.visible || p.slot === use) return;
    p.slot = use;
    for (const q of p.meshes) q.m.material = use < 0 ? q.stuff : this.thinned(q.stuff, use);
  }
  /** Every paint a race can show, seen once by the compiler. */
  warm(): Promise<boolean> {
    const done: Part[] = [];
    for (const [slot, p] of [[0, this.parts.find((q) => q.i >= 0 && this.world!.c.pieces[q.i]!.way > 0)], [1, this.parts.find((q) => q.wall >= 0)]] as const) if (p) { this.show(p, 0.5, slot); done.push(p); }
    return this.host.compile(2500).then((ok) => { for (const p of done) this.show(p, 1, -1); return ok; });
  }

  protected override paint2d(ctx: CanvasRenderingContext2D, s: VgState, size: CanvasSize): void {
    drawVertigoRoll(ctx, s as unknown as VrState, size, vgLiveView()?.roll ?? null);
  }
  protected override gain(s: VgState): number {
    const q = s as unknown as VrState, on = q.ev === VR_EV.strip || q.ev === VR_EV.shot || q.ev === VR_EV.run;
    return q.ended || q.phase !== 1 || !on ? 0 : clamp(1 - (q.tick - q.evT) / 30);
  }
  protected override lay(k: StoneCast, v: NonNullable<StoneCast["scene"]>): void {
    const f: VrFrame = (v.s as VrRace).frame!, c = f.w.c, over = v.s.ended !== 0;
    this.begin(f.w);
    // Only if a course is shown that was never made ready (a new round on the same view): a stretch a frame.
    if (this.jobs.length) for (let n = this.parts.length < 4 ? 4 : 1; n > 0 && this.jobs.length; n--) this.jobs.shift()!();
    const pieces = v.L.course.pieces, eye = this.eye;
    for (const p of this.parts) {
      if (p.i < 0) { this.show(p, 1, -1); continue; }
      const q = c.pieces[p.i]!, on = f.path.spot[p.i]!;
      let a = over ? (on >= 0 ? 1 : 0) : vrShown(c, f.s, p.i), slot = Math.max(0, q.way - 1);
      if (on >= 0 && k.shown && !k.shown(pieces[f.path.as[on]!]!)) a = 0;
      if (p.wall >= 0 && !over) { a = vrWallShown(f.sp, f.path.from[on]! + uu(q.walls![p.wall]!.at), f.under); slot = p.wall % 3; }
      this.show(p, a, slot);
      // Far beyond the haze's reach nothing is drawn.
      if (p.node.visible) { const b = p.meshes[0]?.m as (Mesh & { boundingSphere?: { center: { x: number; y: number; z: number }; radius: number } }) | undefined, g = b?.boundingSphere ?? b?.geometry.boundingSphere; if (g && Math.hypot(g.center.x - eye.x, g.center.y - eye.y, g.center.z - eye.z) > g.radius + 95) p.node.visible = false; }
    }
    this.rivals.pose([eye.x, eye.y, eye.z], [f.body.p[0], f.body.p[2], -f.body.p[1]]);
    this.under.intensity = 2.6 * f.under;
    if (this.low && !this.jobs.length) { this.setLand(this.low.L, v.land); this.stand(eye); }
  }
  override dispose(): void {
    for (const p of this.parts) this.stage(p.node);
    this.parts = [];
    this.rivals.dispose();
    super.dispose();
  }
}

export async function createVertigoRollView(host: ThreeHost, s: VrState): Promise<VertigoRollView> {
  const [props] = await Promise.all([loadProps(VERTIGOSTONE_3D_URL), vertigoArtReady()]);
  for (const n of ["sky", "range", "valley", "kit"] as const) if (!vgImage(n)) throw new Error(`no ${n}`);
  const view = new VertigoRollView(host, props);
  await view.ready(s);
  await view.warm();
  return view;
}
