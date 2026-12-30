/**
 * Slipstream's signed velodrome (slipstreamRev 2; looks build, December 2026; display only, never read by the sim): a
 * glass hall in daylight round the sim's own 250 m track. Pale pine boards with their painted lines, the blue band, the
 * grey infield and its white rails, navy boards with a run of bolts, eleven rows of supporters all the way round, white
 * ribs whose shadows fall across the track, and the bell on its stand by the line with a lamp for each lap ridden. The
 * signed mockup's scene (scenes/slipstream.ts on claude/sports-mockups-b-dec22), cut down for a phone and laid on the
 * game's track (slipstreamDayLayout.ts).
 */
import {
  AdditiveBlending, Box3, BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Fog, Frustum, Group, HemisphereLight, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, RingGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type DirectionalLight, type Material, type Sprite, type SpriteMaterial, type Texture,
} from "three";
import { SV_LAP } from "@/lib/arcade/slipstreamView";
import type { ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import type { PropSet } from "../loader";
import type { V3 } from "./athleteRig";
import { beam, canvasTex, clamp, crowd, crowdAtlas, dome, envFrom, fbm, glow, lerp, lit, mat, merge, mesh, noise2, paint, rng, rod, smooth, sun, type Atlas, type Crowd, type Fan } from "./nightKit";
import { ss3dChevronBands, ss3dFrame, SS3D, SS3D_EXITS } from "./slipstream3dLayout";
import { BellJudge } from "./slipstreamRiders";
import { DAY_BELL, DAY_FINISH, DAY_HALL, DAY_JUDGE, DAY_LINES, DAY_W, dayArch as arch, dayFlat, dayOn, daySeat as seat, type P3 } from "./slipstreamDayLayout";

const NAVY = "#14265e", GOLD = "#e2b04a", WHITE = "#f4f7fb", RED = "#d8203a", HAZE = "#dcebf5", INK = "#14161f"; // design-lint-ignore: 3D game art (the hall's paint)
const LAP = SV_LAP, SECTORS = 20, { rows: ROWS, out: OUT } = DAY_HALL;

/** A surface swept round the lap: `prof(s)` gives the points across, `us` their u; v runs `vm` metres a repeat. */
function lap(prof: (s: number) => P3[], us: readonly number[], vm: number, o: { s0?: number; s1?: number; step?: number; swap?: boolean } = {}): BufferGeometry {
  const s0 = o.s0 ?? 0, s1 = o.s1 ?? LAP, n = Math.max(1, Math.ceil((s1 - s0) / (o.step ?? 1))), k = us.length;
  const P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = lerp(s0, s1, i / n);
    prof(s).forEach((v, j) => {
      P.push(...v);
      if (o.swap) U.push(s / vm, us[j]!);
      else U.push(us[j]!, s / vm);
    });
    if (i) for (let j = 0; j < k - 1; j++) {
      const a = (i - 1) * k + j;
      I.push(a, a + 1, a + k, a + 1, a + k + 1, a + k);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const both = <M extends Material>(m: M): M => {
  m.side = DoubleSide;
  return m;
};
const repeat = (t: Texture): Texture => {
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

/** The house bolt, `h` px tall round (x, y). */
export function bolt(g: CanvasRenderingContext2D, x: number, y: number, h: number, col: string): void {
  g.fillStyle = col;
  g.beginPath();
  for (const [a, b] of [[0.18, -0.5], [-0.3, 0.06], [-0.02, 0.06], [-0.2, 0.5], [0.32, -0.12], [0.05, -0.12], [0.3, -0.5]] as const) g.lineTo(x + a * h, y + b * h);
  g.closePath();
  g.fill();
}

/** Pale pine laid along the lap: 7 m of boards across, 15 m along. */
function pineTex(): Texture {
  return repeat(canvasTex(1024, 2048, (g, W, H) => {
    const R = rng(23), n = 104, pw = W / n;
    const tone = (k: number, a = 1) => `rgba(${Math.round(232 * k)},${Math.round(178 * k)},${Math.round(116 * k)},${a})`; // design-lint-ignore: 3D game art (pine)
    for (let p = 0; p < n; p++) {
      let y = -R() * 640;
      while (y < H) {
        const k = 0.9 + R() * 0.16, x = p * pw;
        g.fillStyle = tone(k);
        g.fillRect(x, y, pw + 0.5, 640);
        for (let i = 0; i < 5; i++) {
          g.fillStyle = `rgba(150,92,46,${(0.04 + R() * 0.1).toFixed(3)})`; // design-lint-ignore: 3D game art (grain)
          g.fillRect(x + R() * pw, y + R() * 300, 0.7 + R() * 2.4, 120 + R() * 380);
        }
        g.fillStyle = "rgba(96,56,28,.5)"; // design-lint-ignore: 3D game art (a board's end)
        g.fillRect(x, y, pw, 3);
        y += 640;
      }
      g.fillStyle = "rgba(110,66,32,.34)"; // design-lint-ignore: 3D game art (between boards)
      g.fillRect(p * pw, 0, 1.2, H);
    }
    // The tyres' own line, worn into the racing lane.
    const d = g.createLinearGradient(0, 0, W * 0.5, 0);
    d.addColorStop(0, "rgba(90,58,40,0)"); // design-lint-ignore: 3D game art (wear)
    d.addColorStop(0.4, "rgba(90,58,40,.12)"); // design-lint-ignore: 3D game art (wear)
    d.addColorStop(1, "rgba(90,58,40,0)"); // design-lint-ignore: 3D game art (wear)
    g.fillStyle = d;
    g.fillRect(0, 0, W * 0.5, H);
  }));
}

/** The navy boards round the top of the track, 9 m a repeat. */
function boardTex(): Texture {
  return repeat(canvasTex(1024, 128, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 128);
    q.addColorStop(0, "#1f3a86"); // design-lint-ignore: 3D game art (boards)
    q.addColorStop(1, NAVY);
    g.fillStyle = q;
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = "#f3f6fb"; // design-lint-ignore: 3D game art (boards)
    g.fillRect(0, 0, 1024, 7);
    g.fillStyle = "#27b7d6"; // design-lint-ignore: 3D game art (boards)
    g.fillRect(0, 116, 1024, 12);
    for (let i = 0; i < 4; i++) bolt(g, 128 + i * 256, 62, 74, i % 2 ? "#f3f6fb" : GOLD); // design-lint-ignore: 3D game art (boards)
  }));
}

const tube = (pts: P3[], r: number, segs: number, sides: number, closed = false): BufferGeometry => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), closed), segs, r, sides, closed);

/** The bell on its frame, with one lamp for each lap ridden. */
class BellStand {
  readonly g = new Group();
  private readonly bell = new Group();
  private readonly lamps: { on: Mesh; off: Mesh; halo: Sprite }[] = [];
  private readonly halo: Sprite;
  private readonly waves: Mesh<RingGeometry, MeshBasicMaterial>[] = [];
  /** Where the ring is heard from (the scene). */
  readonly at: P3;
  constructor(shadows: boolean) {
    const G = this.g, at = dayFlat(DAY_BELL.s, DAY_BELL.d);
    G.position.set(...at);
    G.lookAt(new Vector3(...dayFlat(-16, 1.4)));
    this.at = [at[0], 1.75, at[2]];
    const nv = mat(NAVY, 0.35, 0.3), br = mat("#e8ab3c", 0.2, 0.85, 1.4), wh = mat("#f3f6fa", 0.4); // design-lint-ignore: 3D game art (the bell)
    const add = (g: BufferGeometry, m: Material, p?: V3) => G.add(mesh(g, m, p, shadows, shadows));
    add(new CylinderGeometry(0.92, 1, 0.36, 36), nv, [0, 0.18, 0]);
    add(new CylinderGeometry(0.93, 0.93, 0.05, 36), br, [0, 0.37, 0]);
    for (const x of [-0.78, 0.78]) {
      G.add(rod([x, 0.3, 0], [x * 0.92, 2.42, 0], 0.075, wh, 12, shadows));
      add(new SphereGeometry(0.12, 16, 12), br, [x * 0.92, 2.5, 0]);
    }
    G.add(rod([-0.8, 2.36, 0], [0.8, 2.36, 0], 0.085, wh, 12, shadows));
    const prof = [[0.0001, 0], [0.12, -0.01], [0.21, -0.07], [0.255, -0.2], [0.28, -0.42], [0.33, -0.62], [0.43, -0.78], [0.5, -0.86], [0.49, -0.9], [0.42, -0.87], [0.3, -0.7], [0.22, -0.3], [0.0001, -0.1]].map(([a, b]) => new Vector2(a, b));
    this.bell.position.set(0, 2.28, 0);
    this.bell.add(
      mesh(new LatheGeometry(prof, 32), br, undefined, shadows),
      mesh(new TorusGeometry(0.44, 0.02, 6, 32).rotateX(Math.PI / 2), br, [0, -0.75, 0]),
      mesh(new TorusGeometry(0.262, 0.013, 6, 28).rotateX(Math.PI / 2), br, [0, -0.24, 0]),
      mesh(new SphereGeometry(0.1, 14, 10), mat("#4a3420", 0.4, 0.6), [0, -0.9, 0]), // design-lint-ignore: 3D game art (the clapper)
    );
    G.add(this.bell);
    this.halo = glow("#ffc24a", 4.6, 0, [0.3, 1.7, 0.3]); // design-lint-ignore: 3D game art (the bell's glow)
    G.add(this.halo);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.4, z = Math.sqrt(0.97 ** 2 - x * x) + 0.02, g = new SphereGeometry(0.105, 16, 12);
      const l = { on: mesh(g, lit("#ffc34d", 1.4), [x, 0.2, z]), off: mesh(g, mat("#2c3b73", 0.3), [x, 0.2, z]), halo: glow("#ffb23a", 0.75, 0.65, [x, 0.2, z + 0.08]) }; // design-lint-ignore: 3D game art (the lamps)
      this.lamps.push(l);
      G.add(l.on, l.off, l.halo);
    }
    for (let i = 0; i < 3; i++) {
      const r = new Mesh(new RingGeometry(0.93, 1, 48), new MeshBasicMaterial({ color: "#ffcf5a", transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, fog: false })); // design-lint-ignore: 3D game art (the ring's waves)
      r.position.set(0, 1.75, 0.35);
      r.renderOrder = 9;
      this.waves.push(r);
      G.add(r);
    }
  }
  /** `laps` ridden; `ring` seconds since it was struck (null: still). `gold` 0…1 the win's waves. */
  set(laps: number, ring: number | null, gold: number): void {
    this.lamps.forEach((l, i) => {
      l.on.visible = l.halo.visible = i < laps;
      l.off.visible = i >= laps;
    });
    const a = ring === null ? 0 : 0.28 + 0.72 * Math.exp(-ring * 0.12);
    this.bell.rotation.z = ring === null ? 0 : Math.sin(ring * 7.4) * 0.5 * a;
    (this.halo.material as SpriteMaterial).opacity = ring === null ? 0 : 0.18 * a + 0.62 * gold;
    this.waves.forEach((w, i) => {
      const t = ring === null ? 0 : gold > 0 ? (ring * 0.8 + i / 3) % 1 : ring < 6 ? (ring * 0.85 + i / 3) % 1 : 0;
      w.visible = t > 0;
      w.scale.setScalar(0.5 + t * (gold > 0 ? 4 : 1.7));
      w.material.opacity = (1 - t) ** 1.5 * (gold > 0 ? 0.8 * gold : 0.3 * a);
    });
  }
}

/** How far ahead of the camera the win's light stands (m). */
const GALA = 40;

/**
 * Long strips round the hall span the entire lap, so Three's mesh bounds always pass.
 * Test short runs of their original triangles instead. Only indices change and the
 * visible triangles keep their order, normals and UVs, including at the lap seam.
 */
function visibleStrip(g: BufferGeometry, index: BufferAttribute): (view: Frustum) => void {
  const source = index.array.slice();
  const positions = g.getAttribute("position");
  const spans: { part: typeof source; box: Box3; visible: boolean }[] = [];
  const point = new Vector3();
  const step = 3 * 72;
  for (let i = 0; i < source.length; i += step) {
    const part = source.subarray(i, i + step);
    const box = new Box3();
    for (const vertex of part) box.expandByPoint(point.fromBufferAttribute(positions, vertex));
    spans.push({ part, box: box.expandByScalar(0.01), visible: true });
  }
  index.setUsage(DynamicDrawUsage);
  return (view) => {
    let changed = false;
    for (const span of spans) {
      const show = view.intersectsBox(span.box);
      if (show !== span.visible) changed = true;
      span.visible = show;
    }
    if (!changed) return;
    let count = 0;
    for (const span of spans) if (span.visible) {
      index.array.set(span.part, count);
      count += span.part.length;
    }
    g.setDrawRange(0, count);
    if (count) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, count);
      index.needsUpdate = true;
    }
  };
}

export class DayVelodrome {
  readonly sun: DirectionalLight;
  readonly bell: BellStand;
  readonly judge: BellJudge | null;
  private readonly atlas: Atlas | null = null;
  private readonly stands: { mesh: Crowd; at: P3 }[] = [];
  private readonly cheer: Sprite;
  /** The win's light, hung over the stand ahead of him. */
  private readonly gala = new Group();
  private readonly shafts: Mesh<CylinderGeometry, Material>[] = [];
  private readonly env: (() => void) | null = null;
  private readonly posts: InstancedMesh;

  constructor(host: ThreeHost, props: PropSet | null) {
    const { scene: s, renderer, software } = host, full = !software, N = noise2(23);
    const strips: ((view: Frustum) => void)[] = [];
    const add = (g: BufferGeometry, m: Material, cast = false, recv = full): Mesh => {
      const x = mesh(g, m, undefined, cast && full, recv);
      // Only the stationary world-space strips. Keep every caster on the shadowed tier.
      if (!x.castShadow && g.index && g.index.count >= 3000) strips.push(visibleStrip(g, g.index));
      s.add(x);
      return x;
    };
    s.fog = new Fog(HAZE, 70, 330);
    s.add(dome(paint(1024, 512, (x, y) => {
      const h = (0.5 - y / 512) * 2, c = [150, 176, 190];
      if (h < 0) return c;
      const mix = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => lerp(v, b[i]!, clamp(t)));
      const base = h < 0.2 ? mix([214, 236, 248], [120, 184, 236], h / 0.2) : mix([120, 184, 236], [36, 96, 196], (h - 0.2) / 0.55);
      const u = Math.min(x, 1024 - x) / 52, m = smooth(0.47, 0.58, fbm(N, u, y / 24, 5)) * smooth(0.02, 0.12, h);
      return m <= 0 ? base : mix(base, mix([255, 255, 255], [176, 198, 224], clamp((fbm(N, u + 0.12, y / 24 + 0.3, 3) - 0.42) * 3)), m * 0.95);
    }), 700));
    if (renderer) this.env = envFrom(renderer, s, "#8fc0f0", "#e3eef6", "#8a6a4a", [{ dir: [0.62, 1, -0.5], size: 6, color: "#fff1d8", power: 26 }, { dir: [-0.6, 0.8, 0.5], size: 14, color: "#f2f8ff", power: 2.6 }], 0.72, software ? 64 : 256); // design-lint-ignore: 3D game art (daylight)
    s.add(new HemisphereLight("#d9ebff", "#c79a6a", software ? 1.7 : 0.85)); // design-lint-ignore: 3D game art (daylight)
    this.sun = sun(s, "#fff0d2", 3.9, [31, 50, -25], [0, 0, 0], full ? 30 : 0, 2048, 2.6); // design-lint-ignore: 3D game art (daylight)

    // The boards, their lines and the finish across them.
    const at = [0, 0.14, 0.28, 0.42, 0.57, 0.71, 0.86, 1];
    add(lap((q) => at.map((t) => dayOn(q, Math.max(0.001, t * DAY_W))), at, 15), both(new MeshStandardMaterial({ map: pineTex(), roughness: 0.42, envMapIntensity: 0.62 })));
    const paintOn = (col: string, rough = 0.42) => {
      const m = both(mat(col, rough));
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
      return m;
    };
    [INK, RED, "#1f5fd6"].forEach((col, i) => add(lap((q) => [dayOn(q, DAY_LINES[i]! - 0.03, 0.012), dayOn(q, DAY_LINES[i]! + 0.03, 0.012)], [0, 1], 4), paintOn(col))); // design-lint-ignore: 3D game art (the stayers' line)
    add(lap((q) => [dayFlat(q, -2.6, 0.002), dayFlat(q, 0, 0.002)], [0, 1], 4), both(mat("#1f66c4", 0.42, 0, 0.6))); // design-lint-ignore: 3D game art (the band)
    const band = (a: number, b: number, col: string, h: number) => add(lap((q) => [0.02, DAY_W * 0.33, DAY_W * 0.66, DAY_W - 0.02].map((u) => dayOn(q, u, h)), [0, 0.33, 0.66, 1], 4, { s0: a, s1: b }), paintOn(col));
    for (const [a, b, ink] of DAY_FINISH) band(a, b, ["#f8f8f4", "#0c0e16", RED][ink]!, ink === 1 ? 0.022 : 0.016); // design-lint-ignore: 3D game art (the line)

    // The infield and its rails.
    const floor = repeat(paint(256, 256, (x, y) => {
      const k = 1 + (N(x * 0.9, y * 0.9) - 0.5) * 0.08 + (fbm(N, x / 35, y / 35, 3) - 0.45) * 0.22;
      return [116 * k, 130 * k, 154 * k];
    }));
    floor.repeat.set(12, 12);
    const inf = add(new PlaneGeometry(96, 140), new MeshStandardMaterial({ map: floor, roughness: 0.5, envMapIntensity: 0.6 }));
    inf.rotation.x = -Math.PI / 2;
    inf.position.y = -0.03;
    const rail = both(mat("#f3f6fa", 0.35)); // design-lint-ignore: 3D game art (rails)
    const post = new CylinderGeometry(0.025, 0.025, 1, 5).translate(0, 0.5, 0), n = Math.round(LAP / 2.5), posts = new InstancedMesh(post, rail, n), M = new Matrix4();
    for (let i = 0; i < n; i++) posts.setMatrixAt(i, M.makeTranslation(...dayFlat(i * 2.5, -5.56)));
    posts.castShadow = full;
    this.posts = posts;
    s.add(posts);
    add(merge([
      lap((q) => [dayFlat(q, -2.74, 0.004), dayFlat(q, -2.6, 0.004)], [0, 1], 4),
      ...[0.55, 1].map((y) => lap((q) => [[-5.6, y - 0.03], [-5.56, y + 0.03], [-5.52, y - 0.03]].map(([d, h]) => dayFlat(q, d!, h!)), [0, 0.5, 1], 4)),
      // The white cap along the top of the boards.
      lap((q) => {
        const b = dayOn(q, DAY_W), o = ss3dFrame(q, 1).out;
        return [[0, 1.05], [0.05, 1.14], [0.12, 1.14], [0.17, 1.05]].map(([d, h]) => [b[0] + o[0] * d!, b[1] + h!, b[2] + o[2] * d!] as P3);
      }, [0, 0.3, 0.6, 1], 4),
    ]), rail, true);
    add(lap((q) => {
      const b = dayOn(q, DAY_W);
      return [b, [b[0], b[1] + 1.05, b[2]]];
    }, [0, 1], 9.0367, { swap: true }), both(new MeshStandardMaterial({ map: boardTex(), roughness: 0.45 })), true);

    // The stands: eleven steps that follow the banking, a gangway each 12.5 m.
    add(lap((q) => {
      const b = seat(q), v: P3[] = [];
      for (let r = 0; r < ROWS; r++) v.push(dayFlat(q, b.d + r * 0.92, b.y + r * 0.56), dayFlat(q, b.d + (r + 1) * 0.92, b.y + r * 0.56));
      return v;
    }, Array.from({ length: ROWS * 2 }, (_, i) => i / (ROWS * 2)), 4, { step: 1.5 }), both(mat("#3a4a78", 0.85))); // design-lint-ignore: 3D game art (steps)
    if (props && renderer) {
      this.atlas = crowdAtlas(renderer, props, ["#1b3f9c", "#eef1f7", "#c23342", "#e0a93a", "#27a0b6", "#39415a", "#7fb2ea"].map((shirt) => ({ shirt })), { power: 2.7, amb: 1.7, key: "#fff1da", from: [2, 6, 3] }); // design-lint-ignore: 3D game art (the crowd)
      const gap = full ? 0.54 : 0.9, R = rng(14), L = LAP / SECTORS;
      let first: Crowd | null = null;
      for (let k = 0; k < SECTORS; k++) {
        const fans: Fan[] = [];
        for (let r = 0; r < ROWS; r++) for (let q = k * L + 0.62; q < (k + 1) * L - 0.55; q += gap) {
          if (R() < 0.05) continue;
          const b = seat(q);
          fans.push({ at: dayFlat(q + (R() - 0.5) * 0.16, b.d + r * 0.92 + 0.45, b.y + r * 0.56), lit: 0.92 + R() * 0.25 });
        }
        // Sorted from the middle of the hall: from anywhere on the track the back rows are drawn first.
        const c = crowd(this.atlas, fans, { eye: [0, 2, 0], seed: 4 + k, fog: { color: HAZE, near: 45, far: 200, max: 0.6 }, mix: [0.3, 0.38, 0.22, 0.1] });
        if (first) {
          c.material.dispose();
          c.material = first.material;
        } else first = c;
        const m = (k + 0.5) * L;
        this.stands.push({ mesh: c, at: dayFlat(m, seat(m).d + 5, 5) });
        s.add(c);
      }
    }

    // The hall: ribs from behind the seats to the ridge, hoops between them, and long banners.
    const steel = both(mat("#b7936c", 0.6, 0.05)), ribs: BufferGeometry[] = [], hoops: BufferGeometry[] = []; // design-lint-ignore: 3D game art (the timber ribs)
    for (let q = 0; q < LAP - 1; q += 6.25) ribs.push(tube([dayFlat(q, OUT, 0), dayFlat(q, OUT, 6), ...Array.from({ length: 9 }, (_, i) => arch(q, i / 8))], 0.15, 22, 6));
    for (const t of [0, 0.17, 0.34, 0.52, 0.7, 0.86, 1]) hoops.push(tube(Array.from({ length: 50 }, (_, i) => arch(i * 5, t)), t === 0 ? 0.3 : 0.075, 150, 5, true));
    for (const y of [4.2, 7.8]) hoops.push(tube(Array.from({ length: 50 }, (_, i) => dayFlat(i * 5, OUT, y)), 0.09, 150, 4, true));
    add(merge(ribs), steel, true);
    add(merge(hoops), steel, true);
    const flags = ([["#c23342", "#f3f6fb"], [NAVY, GOLD], ["#f3f6fb", NAVY], ["#1f8fa8", "#f3f6fb"]] as const).map(([a, b]) => canvasTex(128, 384, (g) => { // design-lint-ignore: 3D game art (banners)
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 384);
      g.fillStyle = b;
      g.fillRect(0, 0, 128, 8);
      g.fillRect(0, 356, 128, 6);
      bolt(g, 60, 180, 150, b);
    }));
    const cloth = flags.map(() => [] as BufferGeometry[]);
    for (let q = 3.1, i = 0; q < LAP; q += 12.5, i++) {
      const p = arch(q, 0.2), o = ss3dFrame(q, 0).out;
      cloth[i % 4]!.push(new PlaneGeometry(1.9, 5.6).rotateY(Math.atan2(-o[0], -o[2])).translate(p[0], p[1] - 3.1, p[2]));
    }
    cloth.forEach((g, i) => add(merge(g), new MeshStandardMaterial({ map: flags[i]!, side: DoubleSide, roughness: 0.8 }), false, false));

    // Outside: green ground and two lines of hills under the sky.
    const ground = add(new CircleGeometry(600, 40).rotateX(-Math.PI / 2), mat("#7f9f6a", 0.95), false, false); // design-lint-ignore: 3D game art (outside)
    ground.position.y = -0.2;
    for (let k = 0; k < 2; k++) {
      const P: number[] = [], I: number[] = [], C: number[] = [];
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * Math.PI * 2, r = 330 - k * 90, h = (k ? 12 : 26) + (k ? 18 : 34) * fbm(N, 20 + Math.cos(a) * 3 + k * 9, 20 + Math.sin(a) * 3, 4);
        P.push(Math.cos(a) * r, h, Math.sin(a) * r, Math.cos(a) * r, -2, Math.sin(a) * r);
        const t = k ? [0.42, 0.58, 0.5] : [0.56, 0.68, 0.74];
        C.push(...t, ...t);
        if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(P, 3));
      g.setAttribute("color", new Float32BufferAttribute(C, 3));
      g.setIndex(I);
      s.add(new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false })));
    }

    this.bell = new BellStand(full);
    s.add(this.bell.g);
    this.judge = props ? new BellJudge(props, full) : null;
    if (this.judge) {
      this.judge.g.position.set(...dayFlat(DAY_JUDGE.s, DAY_JUDGE.d));
      this.judge.g.lookAt(new Vector3(...dayFlat(-14, 0)));
      s.add(this.judge.g);
    }
    // The win: the far stand lights gold, and shafts of light fall from the roof.
    this.cheer = glow("#ffbe3a", 1, 0, [0, 8.5, 0]); // design-lint-ignore: 3D game art (the win)
    this.cheer.scale.set(74, 11, 1);
    this.cheer.material.depthTest = false;
    this.cheer.renderOrder = 9;
    this.gala.add(this.cheer);
    s.add(this.gala);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 6, b = beam([x * 0.7 - 3, 30, 8], [x * 1.5, 7, 2], 0.5, 3.4, i % 2 ? "#fff0c4" : "#ffc540", 0); // design-lint-ignore: 3D game art (the win)
      this.shafts.push(b);
      this.gala.add(b);
    }
    if (software) liteMaterials(s);
    const prior = s.onBeforeRender, clip = new Matrix4(), view = new Frustum();
    s.onBeforeRender = (...args) => {
      prior.apply(s, args);
      const camera = args[2];
      view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const draw of strips) draw(view);
    };
  }

  /** The camera's place and heading, the time (s), how far the crowd is on its feet, how quiet, and the win's light. */
  update(eye: V3, look: V3, t: number, up: number, hush: number, gold: number): void {
    const fx = look[0] - eye[0], fz = look[2] - eye[2], l = Math.hypot(fx, fz) || 1;
    for (const k of this.stands) {
      const x = k.at[0] - eye[0], z = k.at[2] - eye[2], d = Math.hypot(x, z);
      k.mesh.visible = d < 20 || (x * fx + z * fz) / (d * l) > 0.62;
    }
    const m = this.stands[0]?.mesh.material;
    if (m) {
      (m.uniforms["eye"]!.value as Vector3).set(eye[0], eye[1], eye[2]);
      m.uniforms["t"]!.value = t;
      m.uniforms["up"]!.value = up;
      m.uniforms["hush"]!.value = hush;
    }
    (this.cheer.material as SpriteMaterial).opacity = gold;
    this.gala.visible = this.cheer.visible = gold > 0.004;
    if (this.gala.visible) {
      // Always over the stand he rides towards, wherever the line is on the lap.
      this.gala.position.set(eye[0] + (fx / l) * GALA, 0, eye[2] + (fz / l) * GALA);
      this.gala.rotation.y = Math.atan2(-fx, -fz);
    }
    for (const b of this.shafts) {
      b.visible = gold > 0.004;
      const u = (b.material as unknown as { uniforms?: Record<string, { value: unknown }> }).uniforms;
      if (u?.["a"]) u["a"].value = 0.62 * gold;
    }
  }
  dispose(): void {
    this.env?.();
    this.atlas?.target.dispose();
    this.posts.dispose();
  }
}

/** The slipstream itself: threads of light air behind a wheel, over exactly the sim's own ground (ss3dDraftBound). */
export class Threads {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private static tex: Texture | null = null;
  private static N = 24;
  constructor() {
    Threads.tex ??= typeof document === "undefined" ? null : canvasTex(256, 512, (g) => {
      const R = rng(9);
      for (let i = 0; i < 40; i++) {
        const x = 128 + (R() + R() - 1) * 72, y = R() * 480, L = 220 + R() * 280, w = 2 + R() * 6, a = 0.5 + R() * 0.5, curl = 14 + R() * 12, turn = 0.6 + R() * 0.5;
        for (const o of [0, -512]) {
          const q = g.createLinearGradient(0, y + o, 0, y + o + L);
          q.addColorStop(0, "rgba(190,246,255,0)"); // design-lint-ignore: 3D game art (light air)
          q.addColorStop(0.35, `rgba(190,246,255,${a.toFixed(2)})`); // design-lint-ignore: 3D game art (light air)
          q.addColorStop(1, "rgba(190,246,255,0)"); // design-lint-ignore: 3D game art (light air)
          // Each thread curls across the lane as it streams back.
          g.strokeStyle = q;
          g.lineWidth = w;
          g.beginPath();
          for (let k = 0; k <= 24; k++) g.lineTo(x + curl * Math.sin(((y + (k / 24) * L) / 512) * Math.PI * 2 + turn), y + o + (k / 24) * L);
          g.stroke();
        }
      }
      const f = g.createLinearGradient(0, 0, 256, 0);
      for (const [p, a] of [[0, 0], [0.28, 0.3], [0.5, 0.46], [0.72, 0.3], [1, 0]] as const) f.addColorStop(p, `rgba(60,205,240,${a})`); // design-lint-ignore: 3D game art (light air)
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = f;
      g.fillRect(0, 0, 256, 512);
    });
    if (Threads.tex) Threads.tex.wrapT = RepeatWrapping;
    const n = Threads.N, g = new BufferGeometry(), I: number[] = [];
    g.setAttribute("position", new BufferAttribute(new Float32Array((n + 1) * 6), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array((n + 1) * 4), 2));
    g.setAttribute("color", new BufferAttribute(new Float32Array((n + 1) * 8), 4));
    for (let i = 1; i <= n; i++) {
      const a = i * 2;
      I.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
    g.setIndex(I);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ map: Threads.tex, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }
  /** The ground (null hides it), how strongly it shows (0…1), and the seconds that make it stream back. */
  set(b: { s0: number; s1: number; e0: number; e1: number } | null, op: number, t: number): void {
    this.mesh.visible = b !== null && op > 0.01;
    if (!b || !this.mesh.visible) return;
    const g = this.mesh.geometry, P = g.getAttribute("position") as BufferAttribute, U = g.getAttribute("uv") as BufferAttribute, C = g.getAttribute("color") as BufferAttribute, n = Threads.N;
    for (let i = 0; i <= n; i++) {
      const k = i / n, s = lerp(b.s1, b.s0, k), v = -(b.s1 - s) / 5 + t * 1.6, a = op * smooth(0, 0.12, k) * (1 - 0.65 * smooth(0.55, 1, k));
      [b.e0, b.e1].forEach((e, j) => {
        P.setXYZ(i * 2 + j, ...dayOn(s, Math.max(0.02, e), 0.03));
        U.setXY(i * 2 + j, j, v);
        C.setXYZW(i * 2 + j, 1, 1, 1, a);
      });
    }
    P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
  }
  static free(): void {
    Threads.tex?.dispose();
    Threads.tex = null;
  }
}


/** The swoop's mark: gold arrows painted high on the boards round each bend's exit, over exactly the sim's window. */
export class Chevrons {
  readonly bands: { mesh: Mesh<BufferGeometry, MeshStandardMaterial>; s0: number; s1: number; perfect: boolean }[] = [];
  private readonly inks: MeshStandardMaterial[];
  constructor(scene: { add(o: Mesh): unknown }, lv: { swoopPerfect: number; swoopGood: number }) {
    const t = typeof document === "undefined" ? null : repeat(canvasTex(256, 128, (g) => {
      g.lineCap = "round";
      g.lineJoin = "round";
      for (const [w, col] of [[21, "#8a5a1c"], [13, "#ffffff"]] as const) { // design-lint-ignore: 3D game art (arrows)
        g.strokeStyle = col;
        g.lineWidth = w;
        for (let i = 0; i < 4; i++) {
          const y = 32 + i * 64; // pointing on round the track
          g.beginPath();
          g.moveTo(y - 18, 92);
          g.lineTo(y, 40);
          g.lineTo(y + 18, 92);
          g.stroke();
        }
      }
    }));
    this.inks = [1, 0].map(() => new MeshStandardMaterial({ map: t, color: "#ffc53d", roughness: 0.5, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); // design-lint-ignore: 3D game art (arrows)
    const add = (s0: number, s1: number, perfect: boolean) => {
      // One arrow every 1.8 m along; four across the band.
      const m = new Mesh(lap((q) => [0, 1].map((k) => dayOn(q, lerp(SS3D.chevE1, SS3D.chevE0, k), 0.02)), [0, 1], 1.8, { s0, s1, step: 0.5 }), this.inks[perfect ? 0 : 1]!);
      m.renderOrder = 2;
      scene.add(m);
      this.bands.push({ mesh: m, s0, s1, perfect });
    };
    for (const exit of SS3D_EXITS) {
      const b = ss3dChevronBands(exit, lv);
      add(...b.perfect, true);
      for (const [a, z] of b.good) add(a, z, false);
    }
  }
  /** `up` 0…1: how far he has climbed towards them. */
  set(up: number, shown = true): void {
    for (const b of this.bands) b.mesh.visible = shown;
    this.inks[0]!.opacity = lerp(0.24, 1, up);
    this.inks[1]!.opacity = lerp(0.1, 0.55, up);
  }
}
