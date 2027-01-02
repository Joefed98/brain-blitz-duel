/**
 * All-Rounder's events (docs/arcade-standard/allrounder.md "The picture"; display only): the lights down the lane, the pit, the two bars
 * and their mats, the hammer's cage and ring, the pole. Each only stands where `arPicture` says it does.
 */
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, type Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from "three";
import { AR_HAMMER, AR_HIGH, AR_LONG, AR_SPRINT, AR_VAULT } from "@/lib/arcade/allrounder";
import { type ArPicture, BALL_R, ballAt, BOX_Y, HIGH, HIGH_HALF, LONG_X, RING, VAULT, VAULT_BAR_Y, VAULT_HALF } from "@/lib/arcade/allrounder.picture";
import { at, C, curve, disc, flat, ground, plain, stripe, word } from "./allrounderStadium";
import { canvasTex, clamp, glow, lit, mat, merge, mesh, rng, rod, smooth } from "./nightKit";

type P3 = readonly [number, number, number];
const over = (color: string, k = 1, o: ConstructorParameters<typeof MeshBasicMaterial>[0] = {}) =>
  new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: DoubleSide, ...o });

/** A round tube through points, set every frame. */
export class Tube {
  readonly mesh: Mesh;
  constructor(private readonly n: number, m: Material, private readonly seg = 7) {
    const g = new BufferGeometry();
    for (const k of ["position", "normal"] as const) g.setAttribute(k, new Float32BufferAttribute(new Float32Array((n + 1) * (seg + 1) * 3), 3).setUsage(DynamicDrawUsage));
    const I: number[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
    g.setIndex(I);
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
  }
  set(pts: readonly P3[], r0: number, r1 = r0): void {
    const P = this.mesh.geometry.getAttribute("position"), N = this.mesh.geometry.getAttribute("normal");
    const a = new Vector3(), d = new Vector3(), s = new Vector3(), t = new Vector3(), o = new Vector3();
    for (let i = 0; i <= this.n; i++) {
      const f = (i / this.n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), p = pts[k]!, q = pts[k + 1]!;
      a.set(...at(p[0] + (q[0] - p[0]) * (f - k), p[1] + (q[1] - p[1]) * (f - k), p[2] + (q[2] - p[2]) * (f - k)));
      d.set(...at(q[0] - p[0], q[1] - p[1], q[2] - p[2])).normalize();
      s.crossVectors(d, Math.abs(d.x) > 0.9 ? o.set(0, 1, 0) : o.set(1, 0, 0)).normalize();
      t.crossVectors(d, s);
      const r = r0 + (r1 - r0) * (i / this.n);
      for (let j = 0; j <= this.seg; j++) {
        const w = (j / this.seg) * Math.PI * 2;
        o.copy(s).multiplyScalar(Math.cos(w)).addScaledVector(t, Math.sin(w));
        P.setXYZ(i * (this.seg + 1) + j, a.x + o.x * r, a.y + o.y * r, a.z + o.z * r);
        N.setXYZ(i * (this.seg + 1) + j, o.x, o.y, o.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

/** A band through points on the ground (or anywhere, lying flat), set when they change; uv.x along it. */
class Band {
  readonly mesh: Mesh;
  constructor(private readonly n: number, m: Material, order = 3) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array((n + 1) * 6), 3).setUsage(DynamicDrawUsage));
    const U: number[] = [], I: number[] = [];
    for (let i = 0; i <= n; i++) U.push(i / n, 0, i / n, 1);
    for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute("uv", new Float32BufferAttribute(U, 2));
    g.setIndex(I);
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }
  set(pts: readonly P3[], w: number, z = 0.03): void {
    const P = this.mesh.geometry.getAttribute("position");
    for (let i = 0; i <= this.n; i++) {
      const f = (i / this.n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), p = pts[k]!, q = pts[k + 1]!;
      const x = p[0] + (q[0] - p[0]) * (f - k), y = p[1] + (q[1] - p[1]) * (f - k);
      const a = pts[Math.max(0, k - 1)]!, b = pts[Math.min(pts.length - 1, k + 2)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
      P.setXYZ(i * 2, ...at(x - nx, y - ny, p[2] + z));
      P.setXYZ(i * 2 + 1, ...at(x + nx, y + ny, p[2] + z));
    }
    P.needsUpdate = true;
  }
}

/** Sand thrown up, or paper and sparks: many small pieces in one draw, each on its own arc. */
class Bits {
  readonly mesh: InstancedMesh;
  private readonly s: { v: P3; o: P3; size: number; spin: number; w: number }[] = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly k = new Vector3();
  private readonly ax = new Vector3();
  constructor(private readonly n: number, private readonly sand: boolean, seed: number) {
    const r = rng(seed);
    this.mesh = new InstancedMesh(sand ? new IcosahedronGeometry(1, 0) : new PlaneGeometry(1, 1.7), sand ? new MeshStandardMaterial({ roughness: 0.9 }) : new MeshBasicMaterial({ side: DoubleSide, fog: false }), n);
    const tint = sand ? ["#d9a24a", "#f0c070", "#b57f33"] : ["#22E4FF", "#FFC04A", "#ffffff", "#7fd8ff", "#ffe09a"]; // design-lint-ignore: 3D game art
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, f = r();
      this.s.push(sand
        ? { v: [Math.cos(a) * (0.4 + 2.1 * f), Math.sin(a) * (0.3 + 1.5 * f) + 0.7, 1.2 + 3 * r()], o: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.7, 0], size: 0.012 + 0.03 * r() ** 2, spin: r() * 6, w: a }
        : { v: [Math.cos(a) * (0.7 + 2.6 * f), Math.sin(a) * (0.5 + 2.2 * f), 0.8 + 2.6 * r()], o: [(r() - 0.5) * 3.4, (r() - 0.5) * 1.2, (r() - 0.4) * 1.6], size: 0.02 + 0.03 * r(), spin: 2 + r() * 7, w: a });
      this.mesh.setColorAt(i, new Color(tint[Math.floor(r() * tint.length)]!));
    }
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  set(b: ArPicture["burst"], rain = false): void {
    const want = this.sand ? "sand" : "spark";
    const on = !!b && b.kind === want && b.t >= 0;
    this.mesh.visible = on;
    if (!on) return;
    const t = b.t / 60;
    for (let i = 0; i < this.n; i++) {
      const s = this.s[i]!;
      // Sand falls; paper flutters, and the winner's keeps on coming down.
      const drop = this.sand ? 4.9 : 0.9;
      const slow = this.sand ? 1 : 1 / (1 + 1.4 * t);
      const go = rain ? (t + i * 0.021) % 4.2 : t;
      let z = b.at[2] + s.o[2] + s.v[2] * go * slow - drop * go * go * (this.sand ? 1 : 0.55);
      let gone = false;
      if (z < 0.02) {
        gone = this.sand ? t > 1.6 : true;
        z = 0.02;
      }
      const wob = this.sand ? 0 : Math.sin(go * 5 + s.w) * 0.12;
      this.p.set(...at(b.at[0] + s.o[0] + s.v[0] * go * slow + wob, b.at[1] + s.o[1] + s.v[1] * go * slow, z));
      this.ax.set(Math.cos(s.w), Math.sin(s.w), 0.4).normalize();
      this.q.setFromAxisAngle(this.ax, s.spin * go);
      this.k.setScalar(gone ? 0 : s.size);
      this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q, this.k));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Posts, a bar between them and the mat behind: both jumps. */
class Jump {
  readonly root = new Group();
  private readonly bar: Mesh;
  constructor(private readonly c: P3, private readonly half: number, high: number, pad: { from: number; to: number; w: number; h: number }, private readonly barY: number) {
    const [x, y] = c;
    const body = mat("#16245c", 0.55, 0.05, 0.9); // design-lint-ignore: 3D game art
    const box = (w: number, d: number, h: number, px: number, py: number, pz: number, m: Material, cast = false) => mesh(new BoxGeometry(w, h, d), m, at(px, py, pz), cast, true);
    const dep = pad.to - pad.from, my = y + (pad.from + pad.to) / 2;
    this.root.add(box(pad.w, dep, pad.h, x, my, pad.h / 2, body, true));
    this.root.add(box(pad.w + 0.02, dep + 0.02, 0.045, x, my, pad.h * 0.62, lit("#e8a93a", 0.9))); // design-lint-ignore: 3D game art
    this.root.add(box(pad.w + 0.5, dep + 0.6, 0.06, x, my, 0.03, mat("#0a0f22", 0.7))); // design-lint-ignore: 3D game art
    const name = new Mesh(new PlaneGeometry(1.55, 0.44), new MeshBasicMaterial({ map: canvasTex(384, 110, (g) => word(g, "JOULZ", 192, 58, 96, "#ffffff")), transparent: true, fog: false, depthWrite: false })); // design-lint-ignore: 3D game art
    name.position.set(...at(x, y + pad.from - 0.015, pad.h * 0.33));
    this.root.add(name);
    const dark = mat("#131c3c", 0.4, 0.5), cyan = lit(C.cyan, 0.95); // design-lint-ignore: 3D game art
    for (const s of [-1, 1]) {
      const px = x + s * (half + 0.06);
      this.root.add(rod(at(px, barY, 0), at(px, barY, high), 0.045, dark, 10, true), rod(at(px - s * 0.012, barY - 0.045, 0.1), at(px - s * 0.012, barY - 0.045, high - 0.05), 0.018, cyan, 6));
      this.root.add(box(0.62, 0.62, 0.08, px + s * 0.16, barY, 0.05, dark, true));
      const halo = glow(C.cyan, 0.9, 0.16, at(px, barY - 0.05, high * 0.6));
      halo.scale.set(0.5, high, 1);
      this.root.add(halo);
    }
    this.bar = new Mesh(new CylinderGeometry(0.026, 0.026, half * 2, 10), lit("#7ff0ff", 1.05)); // design-lint-ignore: 3D game art
    this.bar.castShadow = true;
    this.pegs = [-1, 1].map((s) => box(0.13, 0.16, 0.1, x + s * (half + 0.02), barY - 0.03, 0, dark));
    this.root.add(this.bar, ...this.pegs);
  }
  private readonly pegs: Mesh[];
  /** The bar at `z`; `fallen` 0 on its pegs, 1 on the ground before the mat. `gold` when it is won. */
  set(z: number, fallen: number, gold: number): void {
    const [x] = this.c, e = fallen * fallen;
    const low = 0.06 + 0.5 * (1 - fallen);
    this.bar.position.set(...at(x + 0.2 * fallen, this.barY - 1.1 * fallen, fallen ? z + (low - z) * e : z));
    this.bar.rotation.set(0, 0.5 * fallen, Math.PI / 2 + 0.28 * Math.sin(Math.min(1, fallen) * Math.PI) + 0.1 * fallen);
    (this.bar.material as MeshBasicMaterial).color.set("#7ff0ff").lerp(new Color(C.gold), gold); // design-lint-ignore: 3D game art
    for (const p of this.pegs) p.position.y = z - 0.07;
  }
}

/** The hammer's ring: the ball's wake round it, and the gold he lets go in. `u` is the sim's angle, 0 to 1. */
function ringGeometry(r0: number, r1: number, n = 120): BufferGeometry {
  const P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * 65536, b = ballAt(th);
    for (const [r, v] of [[r0, 0], [r1, 1]] as const) {
      const f = r / BALL_R;
      P.push(...at(RING[0] + (b[0] - RING[0]) * f, RING[1] + (b[1] - RING[1]) * f, 1.42 + (b[2] - 1.42) * f - 0.02));
      U.push(i / n, v);
    }
  }
  for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

export class Kit {
  readonly root = new Group();
  private readonly of: Record<number, Group> = {};
  private readonly lamps: InstancedMesh;
  private readonly sand = new Bits(110, true, 3);
  private readonly paper = new Bits(190, false, 11);
  private readonly high: Jump;
  private readonly vault: Jump;
  private readonly light: Mesh;
  private readonly sign: Mesh;
  private readonly path: Band;
  private readonly core: Band;
  private readonly stretch: Mesh;
  private readonly best: Mesh;
  private readonly arc: InstancedMesh;
  private readonly wake: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly gold: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly ball = new Group();
  private readonly wire: Mesh;
  private readonly pole: Tube;
  private readonly tail: Tube;
  private goldKey = "";
  private pathKey = "";

  constructor(blue: Material, white: Material) {
    for (const e of [AR_SPRINT, AR_LONG, AR_HIGH, AR_HAMMER, AR_VAULT]) this.root.add((this.of[e] = new Group()));

    // Each event's own ground: a blue fan or a runway, and its white lines.
    const lay = (e: number, blues: BufferGeometry[], lines: BufferGeometry[]): void => void this.of[e]!.add(ground(new Mesh(merge(blues.map(plain)), blue)), ground(new Mesh(merge(lines.map(plain)), white)));
    const runway = (x: number, y0: number, y1: number): BufferGeometry => flat([[x - 0.61, y0], [x + 0.61, y0], [x + 0.61, y1], [x - 0.61, y1]], 0.014);
    const edges = (x: number, y0: number, y1: number): BufferGeometry[] => [-1, 1].map((e) => stripe([x + e * 0.61, y0], [x + e * 0.61, y1], 0.07, 0.022));
    lay(AR_LONG, [runway(LONG_X, -44, 0)], edges(LONG_X, -44, 0));
    lay(AR_VAULT, [runway(VAULT[0], VAULT[1] - 45, VAULT[1] + 0.2)], edges(VAULT[0], VAULT[1] - 45, VAULT[1] + 0.2));
    lay(AR_HIGH, [disc([HIGH[0], HIGH[1] - 3], 13, 0.012, 64)], [curve([HIGH[0], HIGH[1] - 3], 13, 0.08, 0, Math.PI * 2, 96, 0.02)]);
    const H0 = (17.5 * Math.PI) / 180;
    lay(AR_HAMMER, [disc(RING, 5.2, 0.012, 48)], [
      curve(RING, 5.2, 0.08, 0, Math.PI * 2, 72, 0.02),
      ...[-1, 1].map((e) => stripe([RING[0] + e * 1.35 * Math.sin(H0), RING[1] + 1.35 * Math.cos(H0)], [RING[0] + e * 92 * Math.sin(H0), RING[1] + 92 * Math.cos(H0)], 0.09, 0.024)),
      ...[50, 60, 70, 80, 90].map((d) => curve(RING, d, 0.14, Math.PI / 2 - H0, Math.PI / 2 + H0, 24, 0.024)),
    ]);
    const name = canvasTex(512, 160, (g) => word(g, "JOULZ", 256, 84, 138, "#ffffff")); // design-lint-ignore: 3D game art
    this.sign = new Mesh(flat([[HIGH[0] - 2.6, HIGH[1] - 8.9], [HIGH[0] + 2.6, HIGH[1] - 8.9], [HIGH[0] + 2.6, HIGH[1] - 7.1], [HIGH[0] - 2.6, HIGH[1] - 7.1]], 0.022, [[0, 0], [1, 0], [1, 1], [0, 1]]), over("#3f6cff", 1, { map: name, opacity: 0.6 })); // design-lint-ignore: 3D game art

    this.of[AR_HIGH]!.add(this.sign);

    /* Sprint: squares of light, each with its own glow on the lane. */
    const tile = canvasTex(128, 128, (g) => {
      const q = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      q.addColorStop(0, "rgba(255,255,255,.55)"); // design-lint-ignore: 3D game art
      q.addColorStop(1, "rgba(255,255,255,0)"); // design-lint-ignore: 3D game art
      g.fillStyle = q;
      g.fillRect(0, 0, 128, 128);
      // A bright frame round a brighter middle, as signed.
      for (const [tone, a] of [["#c4c4c4", 30], ["#fff", 40]] as const) { // design-lint-ignore: 3D game art
        g.fillStyle = tone;
        g.beginPath();
        g.roundRect(a, a, 128 - 2 * a, 128 - 2 * a, 5);
        g.fill();
      }
    });
    this.lamps = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), over("#ffffff", 1, { map: tile }), 14); // design-lint-ignore: 3D game art
    this.lamps.frustumCulled = false;
    this.lamps.renderOrder = 3;
    this.lamps.setColorAt(0, new Color());
    this.of[AR_SPRINT]!.add(this.lamps);

    /* Long jump: the board, the pit, its marks. */
    const L = this.of[AR_LONG]!;
    const X = LONG_X;
    L.add(mesh(flat([[X - 0.61, -0.2], [X + 0.61, -0.2], [X + 0.61, 0], [X - 0.61, 0]], 0.026), lit("#f6f9ff", 0.95)), mesh(flat([[X - 0.61, 0], [X + 0.61, 0], [X + 0.61, 0.09], [X - 0.61, 0.09]], 0.027), lit("#ff4a4a", 1))); // design-lint-ignore: 3D game art
    const grit = canvasTex(256, 256, (g, w, h) => {
      const r = rng(6);
      g.fillStyle = "#e0ac58"; // design-lint-ignore: 3D game art (sand)
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(120,74,20,.28)" : "rgba(255,226,160,.3)"; // design-lint-ignore: 3D game art (sand)
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    }, { repeat: [1, 1] });
    const sandMat = mat("#ffffff", 0.95, 0, 0.35); // design-lint-ignore: 3D game art
    sandMat.map = grit;
    L.add(mesh(flat([[X - 1.5, 1], [X + 1.5, 1], [X + 1.5, 10.6], [X - 1.5, 10.6]], 0.03), sandMat, undefined, false, true));
    const rim = mat("#1a2340", 0.5, 0.3); // design-lint-ignore: 3D game art
    for (const [w, d, x, y] of [[0.14, 9.9, X - 1.57, 5.8], [0.14, 9.9, X + 1.57, 5.8], [3.28, 0.14, X, 0.93], [3.28, 0.14, X, 10.67]] as const) L.add(mesh(new BoxGeometry(w, 0.1, d), rim, at(x, y, 0.05), false, true));
    L.add(mesh(merge([5, 6, 7, 8, 9].map((m) => stripe([X - 1.5, m], [X + 1.5, m], 0.045, 0.036))), lit("#fff6e0", 0.9))); // design-lint-ignore: 3D game art
    for (const m of [6, 8]) {
      const t = canvasTex(96, 96, (g) => {
        g.fillStyle = "#0a1026"; // design-lint-ignore: 3D game art
        g.fillRect(0, 0, 96, 96);
        word(g, String(m), 48, 52, 62, "#ffffff"); // design-lint-ignore: 3D game art
      });
      const b = new Mesh(new PlaneGeometry(0.62, 0.62), new MeshBasicMaterial({ map: t, side: DoubleSide, fog: false }));
      b.position.set(...at(X + 2.05, m, 0.42));
      L.add(b);
    }
    this.stretch = new Mesh(new BufferGeometry(), over(C.gold, 1.1));
    this.stretch.frustumCulled = false;
    this.stretch.renderOrder = 3;
    this.best = mesh(stripe([X - 1.5, 0], [X + 1.5, 0], 0.07, 0.04), lit(C.cyan, 1));
    this.arc = new InstancedMesh(new SphereGeometry(1, 8, 6), lit("#ffdf9a", 1.1), 26); // design-lint-ignore: 3D game art
    this.arc.frustumCulled = false;
    L.add(this.stretch, this.best, this.arc);

    /* High jump. */
    const H = this.of[AR_HIGH]!;
    this.high = new Jump([HIGH[0], HIGH[1], 0], HIGH_HALF, 2.72, { from: 0.45, to: 4, w: 5.4, h: 0.66 }, HIGH[1]);
    H.add(this.high.root);
    this.path = new Band(60, over(C.cyan, 0.9, { opacity: 0.42, blending: AdditiveBlending }));
    this.core = new Band(60, over("#dffbff", 1, { opacity: 0.85 }), 4); // design-lint-ignore: 3D game art
    this.light = mesh(merge([curve([0, 0], 0.27, 0.1, 0, Math.PI * 2, 32, 0.05), disc([0, 0], 0.16, 0.05, 24)].map((g) => (g.deleteAttribute("color"), g))), over(C.gold, 1.15));
    this.light.renderOrder = 5;
    H.add(this.path.mesh, this.core.mesh, this.light);

    /* Hammer. */
    const K = this.of[AR_HAMMER]!;
    K.add(mesh(disc(RING, 1.07, 0.03, 48), mat("#8d97ad", 0.8, 0, 0.4), undefined, false, true), mesh(curve(RING, 1.1, 0.09, 0, Math.PI * 2, 64, 0.045), lit("#ffffff", 1))); // design-lint-ignore: 3D game art
    const post = mat("#1d3a8a", 0.4, 0.5), gap = (62 * Math.PI) / 360; // design-lint-ignore: 3D game art
    const cage: BufferGeometry[] = [];
    const net: BufferGeometry[] = [];
    const turn = 7;
    const corner = (i: number): [number, number] => {
      const a = Math.PI / 2 + gap + ((Math.PI * 2 - 2 * gap) * i) / turn;
      return [RING[0] + 3.7 * Math.cos(a), RING[1] + 3.7 * Math.sin(a)];
    };
    for (let i = 0; i <= turn; i++) {
      const [x, y] = corner(i);
      const c = new CylinderGeometry(0.05, 0.05, 6.2, 8);
      c.translate(...at(x, y, 3.1));
      cage.push(c);
      if (i === turn) break;
      const [x1, y1] = corner(i + 1);
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute([...at(x, y, 0), ...at(x1, y1, 0), ...at(x1, y1, 6.1), ...at(x, y, 6.1)], 3));
      g.setAttribute("normal", new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
      g.setAttribute("uv", new Float32BufferAttribute([0, 0, 9, 0, 9, 18, 0, 18], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      net.push(g);
    }
    K.add(mesh(merge(cage), post, undefined, true));
    const netTex = canvasTex(64, 64, (g) => {
      g.strokeStyle = "rgba(150,180,240,.9)"; // design-lint-ignore: 3D game art
      g.lineWidth = 3;
      g.strokeRect(0, 0, 64, 64);
    }, { repeat: [1, 1] });
    const mesh0 = new Mesh(merge(net), new MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false, fog: false }));
    mesh0.renderOrder = 4;
    K.add(mesh0);
    for (const [m, s] of [[50, -1], [70, -1], [60, 1], [80, 1]] as const) {
      const a = (17.5 * Math.PI) / 180;
      const t = canvasTex(128, 80, (g) => {
        g.fillStyle = "#0a1434"; // design-lint-ignore: 3D game art
        g.fillRect(0, 0, 128, 80);
        word(g, String(m), 64, 44, 56, "#ffffff"); // design-lint-ignore: 3D game art
      });
      const b = new Mesh(new PlaneGeometry(3.6, 2.2), new MeshBasicMaterial({ map: t, fog: false }));
      b.position.set(...at(RING[0] + s * (m * Math.sin(a) + 2.4), RING[1] + m * Math.cos(a), 1.2));
      K.add(b);
    }
    const paint = (frag: string, blend = true) => new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, ...(blend ? { blending: AdditiveBlending } : {}), uniforms: { at: { value: 0 }, way: { value: 1 }, k: { value: 0 }, half0: { value: 0.1 } },
      vertexShader: "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform float at,way,k,half0; varying vec2 u; void main(){ ${frag} }`,
    });
    this.wake = new Mesh(ringGeometry(1.52, 2.02), paint("float b=fract((at-u.x)*way); float s=1.-abs(u.y*2.-1.); float a=(.16+.84*pow(1.-b,1.6))*smoothstep(0.,.35,s); vec3 c=mix(vec3(.02,.55,.85),vec3(.55,.98,1.),pow(s,2.5)*(1.-b)); gl_FragColor=vec4(c*a*(.55+.45*k),1.);"));
    this.gold = new Mesh(ringGeometry(2.06, 2.3), paint("float d=abs(fract(u.x-at+.5)-.5); if(d>half0) discard; float e=smoothstep(half0,half0-.006,d); gl_FragColor=vec4(mix(vec3(1.,.72,.24),vec3(1.,.93,.72),k)*1.05,e);", false));
    this.wake.renderOrder = 4;
    this.gold.renderOrder = 5;
    this.wake.frustumCulled = this.gold.frustumCulled = false;
    this.ball.add(mesh(new SphereGeometry(0.13, 20, 14), lit("#d9fbff", 1)), mesh(new SphereGeometry(0.19, 16, 12), over("#8feeff", 0.9, { opacity: 0.3, blending: AdditiveBlending })), glow(C.cyan, 1.1, 0.55)); // design-lint-ignore: 3D game art
    this.wire = mesh(new CylinderGeometry(0.011, 0.011, 1, 6), lit("#e9fbff", 0.95)); // design-lint-ignore: 3D game art
    this.tail = new Tube(18, over(C.cyan, 0.9, { opacity: 0.5, blending: AdditiveBlending, side: DoubleSide }));
    K.add(this.wake, this.gold, this.ball, this.wire, this.tail.mesh);

    /* Vault. */
    const V = this.of[AR_VAULT]!;
    this.vault = new Jump([VAULT[0], VAULT[1], 0], VAULT_HALF, 6.6, { from: 0.3, to: 5.6, w: 5.6, h: 0.85 }, VAULT_BAR_Y);
    V.add(this.vault.root);
    const grey = mat("#a9b4cc", 0.35, 0.7); // design-lint-ignore: 3D game art
    V.add(mesh(new BoxGeometry(0.62, 0.05, 0.9), mat("#0a0f22", 0.6), at(VAULT[0], BOX_Y - 0.3, 0.018)), mesh(new BoxGeometry(0.44, 0.03, 0.7), grey, at(VAULT[0], BOX_Y - 0.3, 0.04)), mesh(stripe([VAULT[0] - 0.3, BOX_Y], [VAULT[0] + 0.3, BOX_Y], 0.07, 0.06), lit("#ffffff", 1))); // design-lint-ignore: 3D game art
    this.pole = new Tube(26, new MeshStandardMaterial({ color: "#ffc458", roughness: 0.28, metalness: 0.25, emissive: "#c77a10", emissiveIntensity: 0.55 })); // design-lint-ignore: 3D game art
    this.pole.mesh.castShadow = true;
    V.add(this.pole.mesh);
    this.root.add(this.sand.mesh, this.paper.mesh);
  }

  set(p: ArPicture, hands: readonly [Vector3, Vector3] | null): void {
    const ev = p.mode === "end" ? AR_VAULT : p.ev;
    for (const k of Object.keys(this.of)) this.of[+k]!.visible = +k === ev;
    this.sand.set(p.burst);
    this.paper.set(p.burst, p.mode === "end");
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3();
    if (ev === AR_SPRINT) {
      const col = new Color();
      const list = p.lamps.slice(0, 14);
      this.lamps.count = list.length;
      list.forEach((l, i) => {
        const size = (l.kind === 0 ? 0.86 : l.kind < 3 ? 0.78 : 0.72) * (1 + 0.12 * l.k);
        this.lamps.setMatrixAt(i, m.compose(v.set(...at(l.x, l.y, 0.03)), q, s.set(size, 1, size)));
        this.lamps.setColorAt(i, l.kind === 0 ? col.set("#ffc763").multiplyScalar(1.9) : l.kind < 3 ? col.set("#f4f9ff").multiplyScalar(l.kind === 1 ? 1.25 : 1) : col.set(C.cyan).multiplyScalar(1.25)); // design-lint-ignore: 3D game art
      });
      this.lamps.instanceMatrix.needsUpdate = true;
      if (this.lamps.instanceColor) this.lamps.instanceColor.needsUpdate = true;
    } else if (ev === AR_LONG) {
      const key = p.golds.map((g) => g[0].toFixed(2)).join();
      if (key !== this.goldKey) {
        this.goldKey = key;
        const X = LONG_X, gs: BufferGeometry[] = [];
        for (const [a, b] of p.golds) {
          gs.push(stripe([X - 0.5, a + 0.05], [X + 0.5, a + 0.05], 0.1, 0.03), stripe([X - 0.5, b - 0.05], [X + 0.5, b - 0.05], 0.1, 0.03), stripe([X - 0.5, a], [X - 0.5, b], 0.05, 0.03), stripe([X + 0.5, a], [X + 0.5, b], 0.05, 0.03));
          const n = Math.max(1, Math.round((b - a) / 0.85));
          for (let i = 0; i < n; i++) {
            const y = a + ((i + 0.28) * (b - a)) / n;
            for (const e of [-1, 1]) gs.push(flat(e < 0 ? [[X - 0.36, y], [X, y + 0.24], [X, y + 0.36], [X - 0.36, y + 0.12]] : [[X, y + 0.24], [X + 0.36, y], [X + 0.36, y + 0.12], [X, y + 0.36]], 0.03));
          }
        }
        this.stretch.geometry.dispose();
        this.stretch.geometry = gs.length ? merge(gs) : new BufferGeometry();
      }
      this.stretch.visible = p.golds.length > 0;
      const mark = p.best ?? p.last;
      this.best.visible = mark !== null;
      if (mark !== null) this.best.position.z = -mark;
      this.arc.visible = !!p.arc;
      if (p.arc) for (let i = 0; i < 26; i++) {
        const t = (i + 1) / 26;
        const size = 0.035 + 0.02 * (1 - t);
        this.arc.setMatrixAt(i, m.compose(v.set(...at(LONG_X, p.arc.from + p.arc.far * t, 0.9 * (1 - t) + 4 * p.arc.rise * t * (1 - t) + 0.05)), q, s.setScalar(size)));
      }
      this.arc.instanceMatrix.needsUpdate = true;
    } else if (ev === AR_HIGH) {
      this.high.set(p.bar, p.fallen, 0);
      this.sign.position.x = p.side * 3.5;
      const on = !!p.path && p.path.length > 1;
      this.path.mesh.visible = this.core.mesh.visible = on;
      this.light.visible = on;
      if (on) {
        const a = p.path![0]!, b = p.path![p.path!.length - 1]!;
        const key = `${a[0].toFixed(3)},${a[1].toFixed(3)},${b[0].toFixed(3)},${p.path![12]?.[0].toFixed(3)}`;
        if (key !== this.pathKey) {
          this.pathKey = key;
          this.path.set(p.path!, 0.5);
          this.core.set(p.path!, 0.1, 0.035);
        }
        this.light.position.set(...at(b[0], b[1], 0));
      }
    } else if (ev === AR_HAMMER) {
      const spin = !!p.gold && !!p.ball;
      this.wake.visible = this.gold.visible = spin;
      const th = (((-p.angle / (Math.PI * 2)) % 1) + 1) % 1;
      if (spin) {
        const u = this.wake.material.uniforms, g = this.gold.material.uniforms;
        u["at"]!.value = th;
        u["way"]!.value = p.side;
        u["k"]!.value = p.spin;
        g["at"]!.value = (p.gold![0] + p.gold![1]) / 2 / 65536;
        g["half0"]!.value = (p.gold![1] - p.gold![0]) / 2 / 65536;
        const d = Math.abs(((((th * 65536 - (p.gold![0] + p.gold![1]) / 2) % 65536) + 98304) % 65536) - 32768);
        g["k"]!.value = d < (p.gold![1] - p.gold![0]) / 2 ? 1 : 0;
      }
      this.ball.visible = !!p.ball;
      this.wire.visible = spin && !!hands;
      if (p.ball) this.ball.position.set(...at(...p.ball));
      if (this.wire.visible && p.ball) {
        const a = hands![0].clone().add(hands![1]).multiplyScalar(0.5), b = new Vector3(...at(...p.ball)), d = b.clone().sub(a);
        this.wire.position.copy(a).addScaledVector(d, 0.5);
        this.wire.scale.y = d.length();
        this.wire.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
      }
      const far = p.ball ? Math.hypot(p.ball[0] - RING[0], p.ball[1] - RING[1]) : 0;
      this.ball.scale.setScalar(1 + clamp(far / 40) * 0.7);
      this.tail.mesh.visible = !!p.away && p.away.length > 1;
      if (p.away && p.away.length > 1) this.tail.set(p.away, 0.002, 0.05 + 0.03 * smooth(5, 50, far));
    } else {
      this.vault.set(p.mode === "end" && p.mood < 0 ? 0.06 : p.bar, p.fallen, Math.max(0, p.mood));
      this.pole.mesh.visible = !!p.pole;
      if (p.pole) this.pole.set(p.pole, 0.026, 0.022);
    }
  }
}
