/** Apex: three circuits, each with its own alternate road; the start, the win and the loss on Sunset Park's front straight.
 *  Metres; the car points down −z from the origin. */
import {
  T,
  glb,
  put,
  tex,
  paint,
  mat,
  mesh,
  rod,
  glow,
  contact,
  envFrom,
  sun,
  dome,
  noise2,
  fbm,
  rng,
  dressMat,
  soldier,
  clamp,
  smooth,
  lerp,
  mixc,
  deg,
  type Ctx,
  type Shot,
  type V3,
} from "./kit";
import { atlas, crowd, flag, trail, beam, type Fan } from "./crowd";

const N = noise2(11),
  RED = "#c8102e",
  GOLD = "#e2b04a",
  NAVY = "#14265e";

/* ---------- the car */
const livery = (pod: boolean) =>
  paint(1024, 512, (x, y) => {
    // u runs tail to nose, v runs round from the top; both flanks mirror
    const u = x / 1024,
      v = y / 512,
      a = Math.abs(((v + 0.5) % 1) - 0.5) * 2; // 0 on top, 1 underneath
    const r = [168, 6, 26],
      g = [226, 164, 58],
      n = [16, 32, 88];
    if (pod) {
      const e = 0.34 + 0.2 * smooth(0.2, 0.6, u);
      if (a > e + 0.03) return n;
      if (a > e) return g;
      const q = u + a * 0.22;
      return q < 0.33 ? n : q < 0.352 ? g : q < 0.362 ? r : q < 0.37 ? g : r;
    }
    if (a < 0.035 && u > 0.6) return g;
    if (a > 0.055 && a < 0.075 && u > 0.6) return g;
    const q = u + a * 0.2;
    if (q < 0.25) return n;
    if (q < 0.268) return g;
    const e = 0.62 - 0.32 * smooth(0.55, 0.05, u);
    if (a > e + 0.035) return n;
    if (a > e) return g;
    return u > 0.955 ? n : r;
  });
async function car(
  c: Ctx,
  at: V3,
  yaw: number,
  o: {
    roll?: number;
    steer?: number;
    spin?: boolean;
    dark?: boolean;
    brake?: boolean;
    pitch?: number;
    empty?: boolean;
    /** The armoured Captain at the wheel (round 2). */
    soldier?: boolean;
  } = {},
): Promise<T.Group> {
  const g = new T.Group(),
    b = await glb("car"),
    k = {
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      roughness: 0.32,
      metalness: 0.15,
      envMapIntensity: 1.15,
    };
  dressMat(b, "paint", (m) => {
    Object.assign(m, k);
    m.map = livery(false);
    m.color.set("#fff");
  });
  dressMat(b, "pod", (m) => {
    Object.assign(m, k);
    m.map = livery(true);
    m.color.set("#fff");
  });
  dressMat(b, "paintw", (m) => {
    Object.assign(m, k);
    m.color.set(RED);
  });
  dressMat(b, "wing", (m) => {
    Object.assign(m, k);
    m.color.set(NAVY);
  });
  dressMat(b, "carbon", (m) => {
    m.color.set("#0b0d13");
    m.roughness = 0.5;
    m.clearcoat = 0.35;
    m.clearcoatRoughness = 0.25;
    m.envMapIntensity = 0.42;
  });
  dressMat(b, "halo", (m) => {
    m.color.set("#1a2036");
    m.roughness = 0.25;
    m.clearcoat = 1;
  });
  dressMat(b, "jz_shell", (m) => {
    m.clearcoat = 1;
    m.roughness = 0.25;
  });
  dressMat(b, "jz_gold", (m) => {
    m.roughness = 0.28;
    m.metalness = 0.7;
  });
  dressMat(b, "jz_visor", (m) => {
    m.roughness = 0.06;
    m.clearcoat = 1;
    m.emissive = new T.Color("#0fb9e6");
    m.emissiveIntensity = 0.35;
  });
  dressMat(b, "glass", (m) => {
    m.metalness = 1;
    m.roughness = 0.05;
  });
  dressMat(
    b,
    "lamp",
    (m) =>
      new T.MeshBasicMaterial({
        color: new T.Color("#ff2a1e").multiplyScalar(o.dark ? 0.35 : 1.6),
      }),
  );
  const body = new T.Group();
  body.add(b);
  body.rotation.z = deg(o.roll ?? 0);
  body.rotation.x = deg(o.pitch ?? 0);
  g.add(body);
  if (o.soldier) {
    const h = soldier(await glb("cj_head"));
    h.position.set(0, 0.728 - 1.665, -0.03);
    body.add(h);
  }
  if (o.empty || o.soldier)
    for (const n of ["jz_shell", "jz_visor", "jz_gold"])
      dressMat(b, n, (_m, q) => {
        q.visible = false;
      });
  if (!o.dark) body.add(glow("#ff3a2a", 0.7, 0.75, [0, 0.385, -2.52]));
  const blur = tex(256, 256, (x) => {
    for (let r = 128; r > 0; r--) {
      const q = r / 128,
        w = 0.5 + 0.5 * Math.sin(q * 26 + 1);
      const v = Math.round(18 + 34 * w * smooth(0.1, 0.5, q) + (q > 0.93 ? 30 : 0));
      x.fillStyle = q < 0.12 ? "#caa04a" : `rgb(${v},${v + 1},${v + 5})`;
      x.beginPath();
      x.arc(128, 128, r, 0, 7);
      x.fill();
    }
  });
  for (const s of [1, -1])
    for (const z of [1.62, -1.72]) {
      const w = await glb("wheel"),
        h = new T.Group();
      dressMat(w, "rubber", (m) => {
        m.roughness = 0.72;
        m.envMapIntensity = 0.28;
        m.color.set("#15161a");
      });
      dressMat(w, "band", (m) => {
        m.color.set(GOLD);
        m.roughness = 0.5;
      });
      dressMat(w, "rim", (m) => {
        m.metalness = 0.8;
        m.roughness = 0.3;
        m.color.set("#3a3d48");
      });
      if (o.spin) {
        dressMat(w, "rim", (_m, q) => {
          q.visible = false;
        });
        const d = new T.Mesh(
          new T.CircleGeometry(0.232, 48),
          new T.MeshPhysicalMaterial({ map: blur, roughness: 0.35, metalness: 0.6 }),
        );
        d.rotation.y = Math.PI / 2;
        d.position.x = 0.155;
        w.add(d);
      }
      h.position.set(s * 0.82, 0.36, z);
      h.rotation.y = (s < 0 ? Math.PI : 0) + (z > 0 ? deg(o.steer ?? 0) : 0);
      h.add(w);
      g.add(h);
    }
  const cs = contact([0, 0.02, 0], 3.2, 7.2, 0.72);
  g.add(cs);
  put(c.scene, g, at, yaw);
  return g;
}

/* ---------- the road */
type Pt = [number, number, number];
class Path {
  c: T.CatmullRomCurve3;
  L: number;
  constructor(p: Pt[]) {
    this.c = new T.CatmullRomCurve3(
      p.map((q) => new T.Vector3(...q)),
      false,
      "centripetal",
    );
    this.c.arcLengthDivisions = 600;
    this.L = this.c.getLength();
  }
  at(t: number, off = 0, up = 0): V3 {
    const p = this.c.getPointAt(clamp(t)),
      d = this.c.getTangentAt(clamp(t));
    const n = Math.hypot(d.x, d.z);
    return [p.x + (-d.z / n) * off, p.y + up, p.z + (d.x / n) * off];
  } // +off is the driver's right
}
/** A strip along a path: `prof` gives (offset, height, u) across it. */
function strip(
  s: T.Object3D,
  p: Path,
  prof: [number, number, number][],
  m: T.Material,
  o: { t0?: number; t1?: number; vm?: number; cast?: boolean; n?: number; taper?: boolean } = {},
): T.Mesh {
  const t0 = o.t0 ?? 0,
    t1 = o.t1 ?? 1,
    n = o.n ?? Math.ceil((p.L * (t1 - t0)) / 1.2) + 2,
    P: number[] = [],
    U: number[] = [],
    I: number[] = [],
    k = prof.length;
  for (let i = 0; i <= n; i++) {
    const t = lerp(t0, t1, i / n),
      e = o.taper ? smooth(0, 0.06, i / n) * smooth(1, 0.94, i / n) : 1;
    for (const [x, y, u] of prof) {
      P.push(...p.at(t, x, y * e));
      U.push(u, (t * p.L) / (o.vm ?? 8));
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k - 1; j++) {
      const a = i * k + j;
      I.push(a, a + 1, a + k, a + 1, a + k + 1, a + k);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  const x = mesh(g, m, undefined, { cast: o.cast ?? false });
  s.add(x);
  return x;
}
const asphalt = (base: number[], o: { line?: number; streak?: number } = {}) =>
  paint(
    512,
    1024,
    (x, y) => {
      const u = x / 512,
        g = N(x * 0.8, y * 0.055) - 0.5,
        h = N(x * 0.21 + 50, y * 0.012) - 0.5,
        f = N(x * 1.0, y * 0.9) - 0.5,
        k = 1 + (g * 0.3 + h * 0.26) * (o.streak ?? 1) + f * 0.12;
      const rub =
          Math.exp(-(((u - (o.line ?? 0.5) - 0.066) / 0.026) ** 2)) +
          Math.exp(-(((u - (o.line ?? 0.5) + 0.066) / 0.026) ** 2)),
        wide = Math.exp(-(((u - (o.line ?? 0.5)) / 0.17) ** 2)),
        d = 1 - 0.3 * rub - 0.17 * wide;
      return base.map((v) => v * k * d);
    },
    { repeat: [1, 1] },
  );
const blocks = (a: string, b: string, soft = 6) =>
  tex(
    64,
    512,
    (g) => {
      g.fillStyle = a;
      g.fillRect(0, 0, 64, 512);
      const q = g.createLinearGradient(0, 0, 0, 512),
        s = soft / 512;
      q.addColorStop(0, a);
      q.addColorStop(0.25 - s, a);
      q.addColorStop(0.25 + s, b);
      q.addColorStop(0.75 - s, b);
      q.addColorStop(0.75 + s, a);
      q.addColorStop(1, a);
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 512);
      const R = rng(4);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = `rgba(20,20,30,${R() * 0.09})`;
        g.fillRect(R() * 64, 0, 1 + R() * 3, 512);
      }
    },
    { repeat: [1, 1] },
  );
interface RoadO {
  w: number;
  tex: T.Texture;
  vm?: number;
  line?: string;
  rough?: number;
  t0?: number;
  t1?: number;
  y?: number;
  env?: number;
  gapL?: [number, number];
  col?: string;
}
function road(s: T.Object3D, p: Path, o: RoadO): void {
  const y = o.y ?? 0,
    w = o.w / 2,
    q = { t0: o.t0, t1: o.t1 };
  strip(
    s,
    p,
    [
      [-w, y, 0],
      [-w / 2, y, 0.25],
      [0, y, 0.5],
      [w / 2, y, 0.75],
      [w, y, 1],
    ],
    new T.MeshStandardMaterial({
      map: o.tex,
      roughness: o.rough ?? 0.82,
      envMapIntensity: o.env ?? 0.6,
    }),
    { ...q, vm: o.vm ?? 14 },
  );
  const lm = new T.MeshStandardMaterial({ color: o.line ?? "#f3f1ea", roughness: 0.6 });
  for (const e of [-1, 1])
    for (const [a, b] of e < 0 && o.gapL
      ? [
          [o.t0 ?? 0, o.gapL[0]],
          [o.gapL[1], o.t1 ?? 1],
        ]
      : [[o.t0 ?? 0, o.t1 ?? 1]])
      strip(
        s,
        p,
        [
          [e * (w - 0.36), y + 0.006, 0],
          [e * (w - 0.12), y + 0.006, 1],
        ],
        lm,
        { t0: a, t1: b },
      );
}
const kerb = (
  s: T.Object3D,
  p: Path,
  off: number,
  side: number,
  t0: number,
  t1: number,
  a = "#d11f35",
  b = "#f6f2ea",
  w = 1.05,
) =>
  strip(
    s,
    p,
    (
      [
        [0, 0.012, 0],
        [0.12, 0.05, 0.15],
        [w * 0.75, 0.085, 0.8],
        [w, 0.03, 1],
      ] as [number, number, number][]
    ).map(([x, y, u]) => [off + side * x, y, u]),
    new T.MeshPhysicalMaterial({ map: blocks(a, b, 4), roughness: 0.75, envMapIntensity: 0.45 }),
    { t0, t1, vm: 2.6, taper: true },
  );
/** Today's red and white barrier, given a rounded top, a seam and a painted finish. */
const wall = (
  s: T.Object3D,
  p: Path,
  off: number,
  o: { t0?: number; t1?: number; a?: string; b?: string; h?: number; vm?: number } = {},
) => {
  const h = o.h ?? 0.92;
  strip(
    s,
    p,
    [
      [off - 0.24, 0, 0],
      [off - 0.24, h * 0.42, 0.2],
      [off - 0.2, h * 0.46, 0.25],
      [off - 0.24, h * 0.5, 0.3],
      [off - 0.22, h * 0.9, 0.4],
      [off - 0.12, h, 0.5],
      [off + 0.12, h, 0.6],
      [off + 0.22, h * 0.9, 0.7],
      [off + 0.24, h * 0.5, 0.8],
      [off + 0.2, h * 0.46, 0.85],
      [off + 0.24, 0, 1],
    ],
    new T.MeshPhysicalMaterial({
      map: blocks(o.a ?? "#cc2034", o.b ?? "#f3eee4", 5),
      roughness: 0.6,
      clearcoat: 0.15,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.6,
    }),
    { t0: o.t0, t1: o.t1, vm: o.vm ?? 6.4, cast: true },
  );
};

/* ---------- trees, hills, air */
function merge(gs: T.BufferGeometry[]): T.BufferGeometry {
  const P: number[] = [],
    Q: number[] = [],
    C: number[] = [];
  for (const g0 of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    P.push(...g.getAttribute("position").array);
    Q.push(...g.getAttribute("normal").array);
    C.push(...g.getAttribute("color").array);
  }
  const r = new T.BufferGeometry();
  r.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  r.setAttribute("normal", new T.Float32BufferAttribute(Q, 3));
  r.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  return r;
}
const paintG = (g: T.BufferGeometry, f: (x: number, y: number, z: number) => number[]) => {
  const P = g.getAttribute("position"),
    C: number[] = [];
  for (let i = 0; i < P.count; i++) C.push(...f(P.getX(i), P.getY(i), P.getZ(i)));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  return g;
};
/** A pine: eight skirts of drooping boughs, each edge cut into branch tips. Unit height. */
function pine(seed: number): T.BufferGeometry {
  const R = rng(seed),
    gs: T.BufferGeometry[] = [
      paintG(new T.CylinderGeometry(0.014, 0.026, 0.3, 7).translate(0, 0.15, 0), () => [
        0.12, 0.07, 0.05,
      ]),
    ],
    K = 9;
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1),
      y0 = 0.13 + 0.72 * t,
      r = 0.235 * Math.pow(1 - t, 0.85) + 0.03,
      h = 0.2 - 0.07 * t,
      n = 15,
      P: number[] = [],
      C: number[] = [],
      turn = R() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283,
        d = 6.283 / n,
        L = r * (0.8 + R() * 0.38),
        dr = (0.03 + R() * 0.05) * (1.2 - t),
        v = (q: number, rr: number, y: number) => [Math.cos(q) * rr, y, Math.sin(q) * rr],
        top = v(a, 0.004, y0 + h),
        tip = v(a, L, y0 - dr),
        l = v(a - d * 0.62, r * 0.56, y0 + 0.012),
        m = v(a + d * 0.62, r * 0.56, y0 + 0.012),
        under = v(a, r * 0.18, y0 + 0.01);
      const lo = [0.018, 0.05, 0.026],
        hi = [0.09, 0.19, 0.07],
        md = [0.04, 0.105, 0.044];
      P.push(
        ...top,
        ...m,
        ...tip,
        ...top,
        ...tip,
        ...l,
        ...under,
        ...tip,
        ...m,
        ...under,
        ...l,
        ...tip,
      );
      C.push(...lo, ...md, ...hi, ...lo, ...hi, ...md, ...lo, ...md, ...lo, ...lo, ...lo, ...md);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    const q = g.getAttribute("normal"),
      pp = g.getAttribute("position");
    for (let i = 0; i < q.count; i++) {
      const v = new T.Vector3(
        q.getX(i) + pp.getX(i) * 6,
        Math.abs(q.getY(i)) + 0.35,
        q.getZ(i) + pp.getZ(i) * 6,
      ).normalize();
      q.setXYZ(i, v.x, v.y, v.z);
    }
    gs.push(g);
  }
  return merge(gs);
}
/** A broad park tree: a crown of leaf clumps over a forked trunk. Unit height. */
function oak(seed: number): T.BufferGeometry {
  const R = rng(seed),
    gs = [
      paintG(new T.CylinderGeometry(0.022, 0.04, 0.42, 8).translate(0, 0.21, 0), () => [
        0.13, 0.08, 0.055,
      ]),
    ];
  for (let i = 0; i < 17; i++) {
    const a = R() * 6.283,
      e = R(),
      rr = 0.24 * Math.sqrt(1 - (e * 1.6 - 0.75) ** 2 * 0.7),
      x = Math.cos(a) * rr,
      z = Math.sin(a) * rr,
      y = 0.45 + e * 0.38,
      s = 0.13 + R() * 0.07,
      g = new T.SphereGeometry(1, 13, 9),
      P = g.getAttribute("position");
    for (let j = 0; j < P.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(P, j),
        n = 0.72 + 0.55 * fbm(N, v.x * 2.6 + i * 9 + 40, v.y * 2.6 + v.z * 2.9 + 40, 3);
      P.setXYZ(j, v.x * n * s + x, v.y * n * s * 0.82 + y, v.z * n * s + z);
    }
    g.computeVertexNormals();
    gs.push(
      paintG(g, (_x, yy) => {
        const k = smooth(0.32, 0.95, yy) * 0.75 + 0.25 + (R() - 0.5) * 0.22;
        return [0.085 * k, 0.17 * k, 0.045 * k];
      }),
    );
  }
  return merge(gs);
}
function forest(
  s: T.Object3D,
  geos: T.BufferGeometry[],
  at: { p: V3; h: number }[],
  o: { tint?: string; seed?: number } = {},
): void {
  const R = rng(o.seed ?? 2),
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    C = new T.Color(),
    up = new T.Vector3(0, 1, 0);
  geos.forEach((g, k) => {
    const L = at.filter((_, i) => i % geos.length === k),
      im = new T.InstancedMesh(
        g,
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.85,
          side: T.DoubleSide,
          envMapIntensity: 0.7,
          color: o.tint ?? "#fff",
        }),
        L.length,
      );
    L.forEach((a, i) => {
      im.setMatrixAt(
        i,
        M.compose(
          new T.Vector3(...a.p),
          q.setFromAxisAngle(up, R() * 6.283),
          new T.Vector3(a.h * (0.9 + R() * 0.25), a.h, a.h * (0.9 + R() * 0.25)),
        ),
      );
      const b = 0.75 + R() * 0.6;
      im.setColorAt(i, C.setRGB(b * (0.95 + R() * 0.25), b, b * (0.8 + R() * 0.2)));
    });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    s.add(im);
  });
}
function ridge(
  s: T.Object3D,
  z: number,
  w: number,
  base: number,
  h: number,
  col: string,
  low: string,
  seed: number,
  x0 = 0,
  jag = 1,
): void {
  const n = 220,
    P: number[] = [],
    C: number[] = [],
    I: number[] = [],
    a = new T.Color(col),
    b = new T.Color(low),
    H = (x: number) => h * (0.35 + 0.9 * fbm(N, x * 0.011 * jag + seed * 17, seed * 3.3, 5));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n - 0.5) * w;
    P.push(x, base + H(x), z, x, base - 4, z);
    C.push(a.r, a.g, a.b, b.r, b.g, b.b);
    if (i) {
      const q = i * 2;
      I.push(q - 2, q - 1, q, q - 1, q + 1, q);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  s.add(
    new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        fog: false,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    ),
  );
}
const grassTex = (a: number[], b: number[], streak = 0.12) =>
  paint(
    512,
    512,
    (x, y) => {
      const g = N(x * 0.75, y * streak) - 0.5,
        h = fbm(N, x / 60, y / 90, 4) - 0.45,
        f = N(x * 0.9 + 9, y * 0.8) - 0.5,
        k = 1 + g * 0.5 + f * 0.3;
      return mixc(a, b, clamp(0.5 + h * 1.6)).map((v) => v * k);
    },
    { repeat: [60, 60] },
  );
function ground(s: T.Object3D, t: T.Texture, y = -0.04): void {
  const m = mesh(
    new T.PlaneGeometry(900, 900),
    new T.MeshStandardMaterial({ map: t, roughness: 0.95, envMapIntensity: 0.5 }),
    [0, y, -260],
    { cast: false },
  );
  m.rotation.x = -Math.PI / 2;
  s.add(m);
}
/** Air torn off the wing tips: long thin ribbons, the fastest thing in the picture. */
const vortex = (c: Ctx, yaw = 0, at: V3 = [0, 0, 0], op = 0.4, col = "#fff2e0", L = 4.5) => {
  for (const s of [-1, 1]) {
    const f = (z: number, x: number, y: number): V3 => {
      const a = deg(yaw),
        X = x,
        Z = z;
      return [
        at[0] + X * Math.cos(a) + Z * Math.sin(a),
        y,
        at[2] - X * Math.sin(a) + Z * Math.cos(a),
      ];
    };
    trail(
      c,
      [
        f(2.35, s * 0.49, 0.95),
        f(2.35 + L * 0.3, s * 0.52, 1.0),
        f(2.35 + L * 0.65, s * 0.6, 1.07),
        f(2.35 + L, s * 0.72, 1.16),
      ],
      0.016,
      col,
      op,
    );
  }
};
/** The one push-to-pass: lit while it is there to use, pulsing on its straight, an empty socket once it is spent. */
type Push = "ready" | "pulse" | "used";
const CHEVRONS = (w: number, col: string) =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5 12 6.5l6 6M6 18.5l6-6 6 6"/></svg>`;
const pushBtn = (push: Push) => {
  const ring = (d: number, w: number, a: number) =>
    `<div style="position:absolute;left:${22 - d / 2}px;top:${22 - d / 2}px;width:${d}px;height:${d}px;border-radius:50%;border:${w}px solid rgb(95 227 255/${a})"></div>`;
  const look = {
    ready: "",
    pulse:
      "background:linear-gradient(180deg,#7ceaff,#19a9dc);box-shadow:inset 0 -2px 0 rgb(0 60 90/.4),0 0 20px 3px rgb(53 214 255/.7)",
    used: "background:rgb(9 14 32/.5);box-shadow:inset 0 0 0 2px rgb(238 242 255/.2),inset 0 3px 7px rgb(0 0 0/.55)",
  }[push];
  return `<div style="position:absolute;right:16px;bottom:21px;width:44px;height:44px">${
    push === "pulse" ? ring(56, 2.5, 0.85) + ring(68, 2, 0.4) : ""
  }<div class="b ico ${push === "ready" ? "on" : ""}" style="position:absolute;inset:0;${look}">${
    push === "used" ? CHEVRONS(2.2, "rgb(238 242 255/.3)") : CHEVRONS(3, "#04121c")
  }</div></div>`;
};
/** The lap, in a ring of four sector marks that fill as they are driven: `done` counts sectors of this lap, 0 to 4. */
const lapDial = (lap: 1 | 2, done: number) => {
  const r = 24,
    C = 2 * Math.PI * r,
    gap = 6.5,
    seg = C / 4 - gap;
  const arc = (i: number, k: number, col: string) =>
    `<circle cx="29" cy="29" r="${r}" stroke="${col}" stroke-dasharray="${seg * k} ${C}" stroke-dashoffset="${-(i * (seg + gap) + gap / 2)}"/>`;
  let a = "";
  for (let i = 0; i < 4; i++) {
    const k = clamp(done - i);
    a += arc(i, 1, "rgb(238 242 255/.26)");
    if (k > 0) a += arc(i, k, k < 1 ? GOLD : "#fff");
  }
  return `<div style="position:absolute;right:9px;top:10px;width:58px;height:58px"><svg width="58" height="58" viewBox="0 0 58 58"><circle cx="29" cy="29" r="28" fill="rgb(9 14 32/.62)"/><g transform="rotate(-90 29 29)" fill="none" stroke-width="4.5">${a}</g></svg><div style="position:absolute;inset:0;display:flex;align-items:baseline;justify-content:center;line-height:58px;font-weight:800;font-size:20px;font-variant-numeric:tabular-nums">${lap}<span style="font-size:13px;color:#c3cde6">/2</span></div></div>`;
};
const speed = (c: Ctx, v: number, push: Push, lap?: [1 | 2, number]) => {
  const R0 = 25,
    C0 = 2 * Math.PI * R0,
    f = clamp(v / 330) * 0.75;
  c.hud.innerHTML =
    `<div style="position:absolute;left:12px;bottom:14px;width:58px;height:58px"><svg width="58" height="58" viewBox="0 0 58 58"><circle cx="29" cy="29" r="28" fill="rgb(9 14 32/.62)"/><g transform="rotate(135 29 29)" fill="none" stroke-width="4" stroke-linecap="round"><circle cx="29" cy="29" r="${R0}" stroke="rgb(238 242 255/.2)" stroke-dasharray="${C0 * 0.75} ${C0}"/>${v ? `<circle cx="29" cy="29" r="${R0}" stroke="#fff" stroke-dasharray="${C0 * f} ${C0}"/>` : ""}</g></svg><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:19px;font-variant-numeric:tabular-nums">${v}</div></div>` +
    pushBtn(push) +
    (lap ? lapDial(...lap) : "");
};
const chase = (
  c: Ctx,
  o: {
    yaw?: number;
    dx?: number;
    at?: V3;
    fov?: number;
    roll?: number;
    h?: number;
    d?: number;
  } = {},
) => {
  const tall = c.size.h / c.size.w > 1.8,
    d = (o.d ?? 5.7) * (tall ? 1 : 1.12);
  // tipped down: the horizon in the top quarter, the bend ahead across the middle, the car still low in the picture
  return c.cam(
    [o.dx ?? 0, o.h ?? 3.9, d],
    [o.at?.[0] ?? 0, (o.at?.[1] ?? -1.9) + (tall ? 0 : 0.7), o.at?.[2] ?? -9],
    (o.fov ?? 66) * (tall ? 1 : 0.86),
    o.roll ?? 0,
  );
};

/* ---------- Sunset Park */
function sunsetAir(c: Ctx, sunU = 0.73): void {
  const s = c.scene;
  dome(
    s,
    paint(2048, 1024, (x, y) => {
      const h = (1 - y / 1024 - 0.5) * 2,
        hh = clamp(h),
        du = (x / 2048 - sunU) * 6.283,
        base =
          hh < 0.07
            ? mixc([255, 196, 120], [255, 146, 92], hh / 0.07)
            : hh < 0.22
              ? mixc([255, 146, 92], [206, 96, 128], (hh - 0.07) / 0.15)
              : hh < 0.46
                ? mixc([206, 96, 128], [92, 74, 150], (hh - 0.22) / 0.24)
                : mixc([92, 74, 150], [36, 44, 108], clamp((hh - 0.46) / 0.4));
      const w = fbm(N, x / 70, y / 9, 6),
        m = smooth(0.47, 0.6, w) * Math.exp(-((hh - 0.26) ** 2) * 14),
        lit = mixc([255, 190, 128], [150, 70, 118], clamp(hh * 2.4)),
        e = du * du + (hh - 0.15) ** 2 * 3.2,
        sg = Math.exp(-e * 26),
        dsk = smooth(0.0016, 0.001, du * du + (hh - 0.15) ** 2 * 2.47),
        q = mixc(base, lit, m * 0.8);
      return h < 0
        ? [150, 96, 92]
        : [
            Math.min(255, q[0]! + sg * 90 + dsk * 255),
            Math.min(255, q[1]! + sg * 80 + dsk * 255),
            Math.min(255, q[2]! + sg * 36 + dsk * 120),
          ];
    }),
    800,
  );
  const a = (sunU - 0.75) * 6.283,
    d: V3 = [Math.sin(a), 0.24, -Math.cos(a)];
  s.add(glow("#ffb36a", 380, 0.5, [d[0] * 700, 168, d[2] * 700]));
  envFrom(
    c.host,
    "#6a63b0",
    "#ff9d6c",
    "#5c4a44",
    [
      { dir: d, size: 7, color: "#ffc684", power: 26 },
      { dir: [0.5, 1, 0.9], size: 14, color: "#c9c4ff", power: 3.4 },
      { dir: [-1, 0.3, 0.4], size: 8, color: "#ffb0a0", power: 3 },
    ],
    0.85,
  );
  s.fog = new T.Fog("#e58f6e", 60, 520);
  s.add(new T.HemisphereLight("#b7a6ff", "#7a5a3a", 0.7));
  sun(s, "#ffc48a", 3.9, [d[0] * 26 - 9, 17, d[2] * 12 + 6], [0, 0, -14], 30, {
    radius: 3,
    bias: -0.0004,
    nb: 0.05,
  });
  const r = new T.DirectionalLight("#ff9a58", 2.2);
  r.position.set(d[0] * 30, 7, d[2] * 30);
  s.add(r);
  ridge(s, -480, 1500, 0, 74, "#8d5480", "#e08a72", 2, 40, 0.7);
  ridge(s, -400, 1300, 0, 40, "#6d4470", "#c87868", 5, 0, 1.2);
  ridge(s, -330, 1100, 0, 20, "#4d3a55", "#96605e", 8, 0, 2);
}
const trees = (() => {
  let t: T.BufferGeometry[] | null = null;
  return () => (t ??= [pine(3), oak(5), pine(9), oak(8), pine(14)]);
})();
const mainTex = () => asphalt([78, 80, 94]);
const brick = () =>
  paint(
    512,
    1024,
    (x, y) => {
      const W = 64,
        H = 24,
        r = Math.floor(y / H),
        X = x + ((r & 1) * W) / 2,
        bx = X % W,
        by = y % H,
        j = bx < 3 || by < 3,
        t = N(Math.floor(X / W) * 7.7 + 3, r * 3.1),
        g = N(x * 0.8, y * 0.3) - 0.5,
        u = x / 512,
        rub = Math.exp(-(((u - 0.32) / 0.06) ** 2)) + Math.exp(-(((u - 0.68) / 0.06) ** 2)),
        k = (j ? 0.62 : 0.86 + t * 0.3) * (1 + g * 0.22) * (1 - rub * 0.25);
      return [232 * k, 178 * k, 128 * k];
    },
    { repeat: [1, 1] },
  );
/** The gore between two roads: a painted nose and a soft barrier drum stack, so the split is read at speed. */
function gore(s: T.Object3D, at: V3, yaw: number, a = GOLD, b = NAVY): void {
  const g = new T.Group();
  g.position.set(...at);
  g.rotation.y = deg(yaw);
  const t = blocks(a, b, 2);
  t.rotation = Math.PI / 4;
  t.center.set(0.5, 0.5);
  t.repeat.set(2.2, 1.1);
  const geo = new T.CylinderGeometry(0.62, 0.62, 1.15, 40, 1, false);
  g.add(
    mesh(geo, new T.MeshPhysicalMaterial({ map: t, roughness: 0.4, clearcoat: 0.6 }), [0, 0.57, 0]),
    mesh(
      new T.TorusGeometry(0.6, 0.07, 10, 40).rotateX(Math.PI / 2),
      mat("#f5efe2", 0.4, 0, { clearcoat: 0.5 }),
      [0, 1.15, 0],
    ),
  );
  s.add(g);
}
/** The racing line: solid paint on the tarmac, wide into the bend, tight to the inside kerb, wide out of it. */
function racingLine(s: T.Object3D, p: Path, x0: number, t0 = 0.02): void {
  const off = (t: number) => {
      const a = lerp(x0, -0.7, smooth(0.13, 0.24, t));
      return lerp(lerp(a, 4.0, smooth(0.22, 0.44, t)), -2.6, smooth(0.5, 0.74, t));
    },
    n = 220,
    P: number[] = [],
    U: number[] = [],
    I: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(t0, 0.8, i / n),
      w = 0.13 + 0.19 * smooth(0.15, 0.45, t); // a touch wider far off, so it holds up at a distance
    P.push(...p.at(t, off(t) - w, 0.05), ...p.at(t, off(t) + w, 0.05));
    U.push(0, (t * p.L) / 3, 1, (t * p.L) / 3);
    if (i) {
      const a = i * 2;
      I.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const worn = paint(64, 256, (x, y) => {
    const k = 0.86 + (N(x * 0.7, y * 0.12) - 0.5) * 0.34;
    return [255 * k, 168 * k, 22 * k];
  });
  s.add(
    mesh(
      g,
      new T.MeshStandardMaterial({
        map: worn,
        roughness: 0.55,
        side: T.DoubleSide,
        emissive: "#ffab1c",
        emissiveIntensity: 0.32,
      }),
      undefined,
      { cast: false },
    ),
  );
}
/** The way into the other road: its own surface laid out across the main one, its own kerbs, a lamp every few metres. */
function entry(
  s: T.Object3D,
  A: Path,
  o: {
    w: number;
    tex: T.Texture;
    vm: number;
    lamp: string;
    to: number;
    env?: number;
    core?: string;
  },
): void {
  const h = o.w / 2,
    t0 = 0.085,
    n = 90,
    P: number[] = [],
    U: number[] = [],
    I: number[] = [],
    L: V3[] = [],
    Rr: V3[] = [],
    rt = (t: number) => lerp(-h + 0.15, h, smooth(t0, 0.215, t));
  for (let i = 0; i <= n; i++) {
    const t = lerp(t0, 0.36, i / n),
      r = rt(t);
    for (let j = 0; j <= 4; j++) {
      const x = lerp(-h, r, j / 4);
      const q = A.at(t, x, 0.036);
      P.push(q[0], Math.max(q[1], 0.042), q[2]);
      U.push((x + h) / o.w, (t * A.L) / o.vm);
    }
    L.push(A.at(t, -h, 0.045));
    Rr.push(A.at(t, r, 0.045));
    if (i)
      for (let j = 0; j < 4; j++) {
        const a = (i - 1) * 5 + j;
        I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  s.add(
    mesh(
      g,
      new T.MeshStandardMaterial({
        map: o.tex,
        roughness: 0.8,
        side: T.DoubleSide,
        envMapIntensity: o.env ?? 0.5,
      }),
      undefined,
      { cast: false },
    ),
  );
  // a gold and navy kerb the whole way in, flat enough to drive over on the main road's side
  const edge = (side: number, a: number, b: number, w: number, f: (t: number) => number) => {
    const p: number[] = [],
      u: number[] = [],
      ix: number[] = [],
      m = 100;
    for (let i = 0; i <= m; i++) {
      const t = lerp(a, b, i / m),
        e = smooth(0, 0.05, i / m);
      for (const [x, y, k] of [
        [0, 0.044, 0],
        [w * 0.5, 0.044 + 0.05 * e, 0.5],
        [w, 0.04, 1],
      ] as const) {
        p.push(...A.at(t, f(t) + side * x, y));
        u.push(k, (t * A.L) / 2.6);
      }
      if (i)
        for (let j = 0; j < 2; j++) {
          const q = (i - 1) * 3 + j;
          ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
        }
    }
    const kg = new T.BufferGeometry();
    kg.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    kg.setAttribute("uv", new T.Float32BufferAttribute(u, 2));
    kg.setIndex(ix);
    kg.computeVertexNormals();
    s.add(
      mesh(
        kg,
        new T.MeshPhysicalMaterial({
          map: blocks(GOLD, NAVY, 4),
          roughness: 0.6,
          clearcoat: 0.3,
          side: T.DoubleSide,
          envMapIntensity: 0.6,
        }),
        undefined,
        { cast: false },
      ),
    );
  };
  edge(-1, t0, o.to, 0.95, () => -h);
  edge(1, 0.12, 0.29, 0.42, rt);
  edge(1, 0.29, o.to, 0.95, () => h);
  // lamps let into the kerb tops: the way in is lit from the first metre
  const lampAt = (t: number, x: number, k: number) => {
    const p = A.at(t, x, 0.1),
      dome0 = mesh(
        new T.SphereGeometry(0.15 * k, 18, 12, 0, 6.283, 0, 1.571),
        new T.MeshBasicMaterial({
          color: new T.Color(o.core ?? o.lamp).multiplyScalar(1.6),
          fog: false,
        }),
        p,
        { cast: false },
      );
    s.add(
      mesh(new T.CylinderGeometry(0.2 * k, 0.23 * k, 0.07, 20), mat(NAVY, 0.4, 0.3), [
        p[0],
        p[1] - 0.02,
        p[2],
      ]),
      dome0,
      glow(o.lamp, 1.5 * k, 0.75, [p[0], p[1] + 0.1, p[2]]),
    );
  };
  for (let i = 0; i < 16; i++) {
    const t = lerp(t0 + 0.01, o.to - 0.01, i / 15);
    lampAt(t, -h - 0.55, 1);
    if (t > 0.3) lampAt(t, h + 0.55, 1);
  }
  for (let i = 0; i < 8; i++) {
    const t = lerp(0.135, 0.29, i / 7); // small studs along the edge you cross
    lampAt(t, rt(t) + 0.21, 0.62);
  }
}
async function park(c: Ctx): Promise<void> {
  const s = c.scene;
  sunsetAir(c, 0.79);
  ground(s, grassTex([116, 122, 58], [78, 98, 46]));
  const M = new Path([
      [0, 0, 30],
      [0, 0, 0],
      [0.6, 0, -16],
      [5, 0, -34],
      [15, 0, -51],
      [31, 0, -64],
      [54, 0, -72],
      [90, 0, -76],
      [130, 0, -78],
    ]),
    A = new Path([
      [-0.5, 0, 12],
      [-1.4, 0, -6],
      [-3.6, 0, -22],
      [-6.6, 0.1, -40],
      [-8.4, 0.5, -60],
      [-5.5, 1.0, -84],
      [6, 1.4, -112],
      [22, 1.4, -138],
    ]);
  road(s, A, { w: 6.4, tex: brick(), vm: 6, line: GOLD, y: 0.012, env: 0.35 });
  road(s, M, { w: 11, tex: mainTex(), y: 0.03, gapL: [0.17, 0.375] });
  kerb(s, M, 5.5, 1, 0.2, 0.62);
  kerb(s, M, -5.5, -1, 0.42, 0.8);
  entry(s, A, {
    w: 6.4,
    tex: brick(),
    vm: 6,
    lamp: "#ffb347",
    core: "#ffe2a6",
    to: 0.62,
    env: 0.4,
  });
  racingLine(s, M, 0.6);
  wall(s, M, 12.5, { t0: 0, t1: 0.95 });
  wall(s, M, -11, { t0: 0, t1: 0.12 });
  gore(s, [-1.35, 0, -37], 0);
  brake(s, A, 6.4);
  // the park's gateway over the cut: stone piers with lamps
  const st = paint(256, 256, (x, y) => {
      const r = Math.floor(y / 32),
        X = x + (r & 1) * 32,
        j = X % 64 < 3 || y % 32 < 3,
        k =
          (j ? 0.6 : 0.85 + N(Math.floor(X / 64) * 5, r * 3) * 0.3) *
          (0.9 + N(x * 0.5, y * 0.5) * 0.2);
      return [222 * k, 196 * k, 168 * k];
    }),
    sm = new T.MeshStandardMaterial({ map: st, roughness: 0.85 });
  for (const q of [-1, 1]) {
    const p = A.at(0.45, q * 4.6);
    s.add(
      mesh(new T.BoxGeometry(1.0, 3.4, 1.0), sm, [p[0], 1.9, p[2]]),
      mesh(new T.BoxGeometry(1.3, 0.22, 1.3), mat("#eaddc8", 0.7), [p[0], 3.7, p[2]]),
      mesh(
        new T.SphereGeometry(0.32, 20, 14),
        new T.MeshBasicMaterial({ color: new T.Color("#ffdf9e").multiplyScalar(1.5) }),
        [p[0], 4.15, p[2]],
        { cast: false },
      ),
      glow("#ffb968", 3.4, 0.6, [p[0], 4.15, p[2]]),
    );
  }
  const hedge = new T.MeshStandardMaterial({
    map: grassTex([52, 84, 38], [30, 58, 28], 0.8),
    roughness: 0.95,
  });
  hedge.map!.repeat.set(1, 1);
  for (const q of [-1, 1])
    strip(
      s,
      A,
      [
        [q * 4.7 - 0.45, 0, 0],
        [q * 4.7 - 0.42, 0.95, 0.4],
        [q * 4.7, 1.06, 0.6],
        [q * 4.7 + 0.42, 0.95, 0.8],
        [q * 4.7 + 0.45, 0, 1],
      ],
      hedge.clone(),
      { t0: 0.47, t1: 0.9, vm: 2, cast: true },
    );
  const R = rng(21),
    L: { p: V3; h: number }[] = [];
  const far = (x: number, z: number, P: Path, k: number) => {
    for (let i = 0; i <= 40; i++) {
      const q = P.at(i / 40);
      if (Math.hypot(q[0] - x, q[2] - z) < k) return false;
    }
    return true;
  };
  for (let i = 0; i < 2600 && L.length < 430; i++) {
    const z = 6 - R() * 250,
      x = (R() - 0.5) * (120 - z * 1.1);
    if (far(x, z, M, 17) && far(x, z, A, z > -110 ? 7.4 : 9))
      L.push({ p: [x, -0.1, z], h: 9 + R() * 9 });
  }
  forest(s, trees(), L);
  // braking boards: one, two, three bars
  for (let i = 0; i < 3; i++) {
    const p = M.at(0.215 + i * 0.045, 8.6);
    board(s, p, 3 - i);
  }
}
/** The last braking board before the fork, on the left verge where the narrowest screen still sees all of it. */
function brake(s: T.Object3D, A: Path, w: number): void {
  let t = 0;
  while (t < 1 && A.at(t)[2] > -27) t += 0.002;
  board(s, A.at(t, -w / 2 - 1.75), 2, 1.3);
}
function board(s: T.Object3D, p: V3, n: number, k = 1): void {
  const t = tex(128, 192, (g) => {
    g.fillStyle = "#f7f3ea";
    g.fillRect(0, 0, 128, 192);
    g.fillStyle = "#c8102e";
    for (let i = 0; i < n; i++) {
      g.save();
      g.translate(64, 96 + (i - (n - 1) / 2) * 52);
      g.rotate(-0.5);
      g.fillRect(-80, -13, 160, 26);
      g.restore();
    }
  });
  const b = new T.Group();
  b.add(
    mesh(
      new T.BoxGeometry(0.95, 1.4, 0.06),
      [0, 1, 2, 3, 4, 5].map((i) =>
        i === 4
          ? new T.MeshStandardMaterial({
              map: t,
              roughness: 0.5,
              emissive: "#ffffff", // reflective sheeting: it reads at dusk and at night
              emissiveMap: t,
              emissiveIntensity: k > 1 ? 0.35 : 0,
            })
          : mat("#262b3d"),
      ),
      [0, 1.55, 0],
    ),
    rod([-0.3, 0, 0], [-0.3, 0.9, 0], 0.035, mat("#262b3d")),
    rod([0.3, 0, 0], [0.3, 0.9, 0], 0.035, mat("#262b3d")),
  );
  b.scale.setScalar(k);
  b.position.set(p[0], 0, p[2]);
  s.add(b);
}

/* ---------- Harbour Run */
async function harbour(c: Ctx): Promise<void> {
  const s = c.scene,
    sd: V3 = [-0.42, 0.62, -0.75];
  dome(
    s,
    paint(2048, 1024, (x, y) => {
      const h = (1 - y / 1024 - 0.5) * 2,
        hh = clamp(h),
        base =
          hh < 0.16
            ? mixc([206, 232, 246], [128, 190, 236], hh / 0.16)
            : mixc([128, 190, 236], [38, 98, 190], clamp((hh - 0.16) / 0.5));
      const w = fbm(N, x / 110, y / 52, 6),
        m = smooth(0.5, 0.62, w) * smooth(0.02, 0.1, hh) * smooth(0.62, 0.3, hh),
        sh = clamp((fbm(N, x / 110 + 0.12, y / 52 + 0.32, 5) - 0.42) * 3);
      const cl = mixc([255, 255, 255], [178, 196, 220], sh);
      return h < 0 ? [150, 180, 200] : mixc(base, cl, m * 0.95);
    }),
    800,
  );
  envFrom(
    c.host,
    "#5f9be0",
    "#cfe6f5",
    "#7d8590",
    [
      { dir: sd, size: 5, color: "#fff4de", power: 30 },
      { dir: [0.4, 1, 0.8], size: 16, color: "#eaf4ff", power: 2.6 },
    ],
    0.85,
  );
  s.fog = new T.Fog("#b9dbee", 90, 620);
  s.add(new T.HemisphereLight("#cfe6ff", "#8a8f98", 0.9));
  sun(s, "#fff1d6", 4.1, [-13, 24, -7], [-1, 0, -16], 32, { radius: 2.4, bias: -0.0004, nb: 0.05 });
  const cg = paint(
    1024,
    1024,
    (x, y) => {
      const j = x % 256 < 4 || y % 256 < 4,
        g = N(x * 0.8, y * 0.2) - 0.5,
        f = fbm(N, x / 80, y / 80, 4) - 0.45,
        t = N(Math.floor(x / 256) * 9 + 2, Math.floor(y / 256) * 7),
        k = (j ? 0.66 : 0.92 + t * 0.14) * (1 + g * 0.18 + f * 0.36);
      return [118 * k, 124 * k, 132 * k];
    },
    { repeat: [13, 13] },
  );
  const q = mesh(
    new T.PlaneGeometry(214, 520),
    new T.MeshStandardMaterial({ map: cg, roughness: 0.9, envMapIntensity: 0.5 }),
    [89, -0.04, -200],
    { cast: false },
  );
  q.rotation.x = -Math.PI / 2;
  s.add(q);
  const bt = paint(
    512,
    512,
    (x, y) => {
      const p = (X: number, Y: number) => fbm(N, X / 26, Y / 12, 4),
        v = lerp(p(x, y), p(x - 512, y), x / 512);
      return [v * 255, v * 255, v * 255];
    },
    { linear: true, repeat: [70, 70] },
  );
  const sea = mesh(
    new T.PlaneGeometry(1500, 1500),
    new T.MeshPhysicalMaterial({
      color: "#0f5f92",
      roughness: 0.16,
      metalness: 0.05,
      bumpMap: bt,
      bumpScale: 6,
      envMapIntensity: 1.1,
    }),
    [0, -3, -500],
    { cast: false },
  );
  sea.rotation.x = -Math.PI / 2;
  s.add(sea);
  s.add(
    mesh(new T.BoxGeometry(1.2, 3.4, 520), mat("#dfe2e0", 0.8), [-18, -1.66, -200], {
      cast: false,
    }),
  );
  const M = new Path([
      [0, 0, 30],
      [0, 0, 0],
      [0.6, 0, -16],
      [5, 0, -34],
      [15, 0, -51],
      [31, 0, -64],
      [54, 0, -72],
      [90, 0, -76],
      [130, 0, -78],
    ]),
    A = new Path([
      [-0.5, 0, 12],
      [-1.4, 0, -6],
      [-3.9, 0, -22],
      [-7.6, 0, -40],
      [-9.6, 0, -60],
      [-9.8, 0, -90],
      [-9.8, 0, -130],
      [-9.8, 0, -200],
    ]);
  const slab = paint(
    512,
    1024,
    (x, y) => {
      const j = y % 256 < 6 || Math.abs(x - 256) < 3,
        g = N(x * 0.8, y * 0.06) - 0.5,
        u = x / 512,
        rub = Math.exp(-(((u - 0.32) / 0.05) ** 2)) + Math.exp(-(((u - 0.68) / 0.05) ** 2)),
        k =
          (j ? 0.6 : 0.95 + N(9, Math.floor(y / 256) * 3.3) * 0.12) *
          (1 + g * 0.24) *
          (1 - rub * 0.28);
      return [168 * k, 158 * k, 138 * k];
    },
    { repeat: [1, 1] },
  );
  road(s, A, { w: 6.2, tex: slab, vm: 16, line: "#f0a81e", y: 0.012, env: 0.4 });
  road(s, M, { w: 11, tex: asphalt([72, 78, 90]), y: 0.03, gapL: [0.17, 0.375] });
  kerb(s, M, 5.5, 1, 0.2, 0.62);
  kerb(s, M, -5.5, -1, 0.42, 0.8);
  entry(s, A, { w: 6.2, tex: slab, vm: 16, lamp: "#ffa21c", core: "#ffc14d", to: 0.42 });
  racingLine(s, M, 0.2);
  wall(s, M, 12.5, { t0: 0, t1: 0.95 });
  wall(s, M, -10.5, { t0: 0, t1: 0.1 });
  gore(s, [-1.6, 0, -36.5], 0);
  brake(s, A, 6.2);
  for (let i = 0; i < 3; i++) board(s, M.at(0.215 + i * 0.045, 8.6), 3 - i);
  // containers: ribbed steel, doors, castings
  const ct = tex(512, 256, (g) => {
    g.fillStyle = "#e4e4e4";
    g.fillRect(0, 0, 512, 256);
    for (let x = 14; x < 500; x += 14) {
      const q2 = g.createLinearGradient(x, 0, x + 14, 0);
      q2.addColorStop(0, "#fff");
      q2.addColorStop(0.35, "#ededed");
      q2.addColorStop(0.55, "#9c9c9c");
      q2.addColorStop(0.8, "#b9b9b9");
      q2.addColorStop(1, "#fff");
      g.fillStyle = q2;
      g.fillRect(x, 14, 14, 228);
    }
    g.fillStyle = "#c9c9c9";
    g.fillRect(0, 0, 512, 12);
    g.fillRect(0, 244, 512, 12);
    g.fillRect(0, 0, 12, 256);
    g.fillRect(500, 0, 12, 256);
    const R = rng(8);
    for (let i = 0; i < 50; i++) {
      g.fillStyle = `rgba(80,50,30,${R() * 0.12})`;
      g.fillRect(R() * 512, R() * 60, 2 + R() * 5, 40 + R() * 190);
    }
  });
  const de = tex(256, 256, (g) => {
    g.fillStyle = "#dcdcdc";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#8e8e8e";
    g.lineWidth = 5;
    g.strokeRect(10, 10, 236, 236);
    g.fillStyle = "#8e8e8e";
    g.fillRect(126, 10, 4, 236);
    for (const x of [52, 96, 160, 204]) {
      g.fillStyle = "#f6f6f6";
      g.fillRect(x, 14, 6, 228);
      g.fillStyle = "#777";
      g.fillRect(x - 6, 138, 18, 8);
    }
  });
  const COL = [
      "#b5402e",
      "#1f5f8f",
      "#d8d4c8",
      "#c98a2b",
      "#2d7d74",
      "#26375f",
      "#8c3140",
      "#6d7f8d",
    ],
    mk = (m: T.Texture) =>
      new T.MeshStandardMaterial({
        map: m,
        roughness: 0.55,
        metalness: 0.15,
        envMapIntensity: 0.7,
      }),
    box: { p: V3; long: boolean; k: number }[] = [],
    R = rng(12);
  const stack = (x: number, z: number, n: number, long = true) => {
    for (let i = 0; i < n; i++)
      box.push({ p: [x, 1.31 + i * 2.62, z], long, k: Math.floor(R() * COL.length) });
  };
  for (let i = 0; i < 9; i++) {
    stack(
      -3.9 - (i ? 0 : 0.0) + (i > 0 ? 0 : 0),
      -56 - i * 12.6,
      i < 1 ? 2 : 3 + Math.floor(R() * 2),
    );
    if (i > 1) stack(-1.2, -56 - i * 12.6, 3 + Math.floor(R() * 2));
    if (i > 2) stack(1.6, -56 - i * 12.6, 3 + Math.floor(R() * 3));
  }
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++)
      stack(12 + j * 13 + (j ? 3 : 0), -98 - i * 2.65, 2 + Math.floor(R() * 4), false);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 2; j++) stack(17.4 + j * 2.7, -4 - i * 12.8 + 6, 2 + Math.floor(R() * 2));
  const im = new T.InstancedMesh(
      new T.BoxGeometry(2.44, 2.58, 12.2),
      [mk(ct), mk(ct), mat("#c9c9c9", 0.6), mat("#c9c9c9", 0.6), mk(de), mk(de)],
      box.length,
    ),
    Mx = new T.Matrix4(),
    Q = new T.Quaternion(),
    C = new T.Color();
  box.forEach((b, i) => {
    Q.setFromAxisAngle(new T.Vector3(0, 1, 0), b.long ? 0 : Math.PI / 2);
    im.setMatrixAt(i, Mx.compose(new T.Vector3(...b.p), Q, new T.Vector3(1, 1, 1)));
    im.setColorAt(i, C.set(COL[b.k]!));
  });
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  s.add(im);
  // quay cranes, striding over the lane
  const crane = (x: number, z: number, k: number) => {
    const G = new T.Group();
    G.position.set(x, 0, z);
    G.scale.setScalar(k);
    const m = mat("#d23a2e", 0.45, 0.1, { clearcoat: 0.3 }),
      w = mat("#f2efe8", 0.45);
    const B = (a: V3, b: V3, t: number, mm: T.Material = m) => {
      const A0 = new T.Vector3(...a),
        B0 = new T.Vector3(...b),
        d = B0.clone().sub(A0),
        g = mesh(new T.BoxGeometry(t, t, d.length()), mm);
      g.position.copy(A0).add(B0).multiplyScalar(0.5);
      g.lookAt(B0.add(G.position.clone().multiplyScalar(0)));
      G.add(g);
    };
    for (const u of [-4.6, 5.6])
      for (const v of [-5, 5]) {
        B([u, 0, v], [u, 25, v], 0.85, w);
      }
    for (const v of [-5, 5]) {
      B([-4.6, 9, v], [5.6, 9, v], 0.8, w);
      B([-4.6, 9.4, v], [5.6, 24, v], 0.4, w);
      B([-26, 25.4, v * 0.4], [22, 25.4, v * 0.4], 0.95);
      B([0, 25, v * 0.6], [0, 39, 0], 0.55);
      B([0, 39, 0], [-24, 26, v * 0.4], 0.16);
      B([0, 39, 0], [18, 26, v * 0.4], 0.16);
    }
    for (const u of [-4.6, 5.6]) B([u, 24.6, -5], [u, 24.6, 5], 0.9);
    for (let u = -25; u <= 21; u += 3.2) B([u, 25.4, -2], [u, 25.4, 2], 0.3);
    G.add(
      mesh(new T.BoxGeometry(3, 2.2, 3), w, [-9, 23.4, 0]),
      mesh(new T.BoxGeometry(6, 3, 3.6), m, [11, 27.6, 0]),
    );
    s.add(G);
  };
  crane(-9.8, -86, 1);
  crane(-9.8, -150, 1);
  crane(-9.8, -218, 1);
  // a ship lying at the quay
  const hull = new T.Shape();
  hull.moveTo(-8, 0);
  hull.lineTo(8, 0);
  hull.lineTo(9.5, 14);
  hull.lineTo(-9.5, 14);
  hull.closePath();
  const sh = mesh(
    new T.ExtrudeGeometry(hull, { depth: 150, bevelEnabled: false }),
    mat("#17355f", 0.5, 0.1),
    [-33, -4, -290],
    { cast: false },
  );
  s.add(
    sh,
    mesh(new T.BoxGeometry(19.2, 1, 150), mat("#e9e6de", 0.5), [-33, 10, -215], { cast: false }),
  );
  const im2 = new T.InstancedMesh(
    new T.BoxGeometry(2.44, 2.58, 12.2),
    [mk(ct), mk(ct), mat("#c9c9c9", 0.6), mat("#c9c9c9", 0.6), mk(de), mk(de)],
    6 * 9 * 4,
  );
  let k = 0;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++)
      for (let l = 0; l < 4; l++) {
        im2.setMatrixAt(
          k,
          Mx.makeTranslation(
            -33 + (i - 2.5) * 2.6,
            12 + l * 2.62 - (l > 2 && R() < 0.5 ? 40 : 0),
            -148 - j * 13,
          ),
        );
        im2.setColorAt(k++, C.set(COL[Math.floor(R() * 8)]!));
      }
  im2.frustumCulled = false;
  s.add(im2);
  for (let z = -8; z > -120; z -= 9) {
    const b = mesh(
      new T.LatheGeometry(
        [
          [0.0001, 0.62],
          [0.3, 0.58],
          [0.34, 0.46],
          [0.2, 0.34],
          [0.2, 0],
          [0.34, 0],
        ].map(([a, d]) => new T.Vector2(a, d)),
        20,
      ),
      mat("#f0b32b", 0.5),
      [-16.6, 0, z],
    );
    s.add(b);
  }
  ridge(s, -640, 2200, -3, 46, "#86a9c6", "#b9d8ea", 4, -100, 0.6);
}

/* ---------- Ridge Loop */
async function ridgeLoop(c: Ctx): Promise<void> {
  const s = c.scene;
  dome(
    s,
    paint(2048, 1024, (x, y) => {
      const h = (1 - y / 1024 - 0.5) * 2,
        hh = clamp(h),
        base =
          hh < 0.12
            ? mixc([96, 84, 140], [48, 58, 122], hh / 0.12)
            : mixc([48, 58, 122], [12, 18, 54], clamp((hh - 0.12) / 0.5)),
        w = fbm(N, x / 90, y / 13, 6),
        m = smooth(0.48, 0.66, w) * Math.exp(-((hh - 0.2) ** 2) * 18),
        du = (x / 2048 - 0.789) * 6.283,
        dv = (hh - 0.265) * 1.571,
        r = Math.hypot(du, dv),
        moon = smooth(0.046, 0.043, r),
        crat = fbm(N, x / 7, y / 7, 3),
        halo = Math.exp(-r * r * 40),
        st =
          hh > 0.16 && N(x * 0.93 + 3, y * 0.93) > 0.965 && N(x * 0.93 + 40, y * 0.93 + 9) > 0.55
            ? 150
            : 0,
        q = mixc(base, [128, 122, 176], m * 0.75);
      if (h < 0) return [40, 38, 70];
      const o = q.map((v, i) => v + halo * [70, 84, 120][i]! + st * (1 - m));
      return mixc(o, [252 - crat * 34, 246 - crat * 34, 228 - crat * 30], moon);
    }),
    800,
  );
  envFrom(
    c.host,
    "#28336e",
    "#54508a",
    "#1b1d33",
    [
      { dir: [0.3, 0.5, -1], size: 6, color: "#dfe6ff", power: 12 },
      { dir: [-0.6, 0.9, 0.7], size: 10, color: "#ffd9a0", power: 6 },
      { dir: [0.9, 0.7, 0.3], size: 7, color: "#ffd9a0", power: 5 },
    ],
    0.9,
  );
  s.fog = new T.Fog("#3c3d72", 60, 460);
  s.add(new T.HemisphereLight("#7f93e6", "#2f2a3c", 1.25));
  sun(s, "#b9c8ff", 2.3, [12, 20, -5], [0, 0, -18], 32, { radius: 3, bias: -0.0004, nb: 0.05 });
  ground(s, grassTex([58, 66, 70], [38, 48, 54]), -0.05);
  const M = new Path([
      [0, 0, 30],
      [0, 0, 0],
      [0.8, 0, -16],
      [5.4, 0, -33],
      [14, 0, -49],
      [27, 0, -61],
      [46, 0, -67],
      [80, 0, -66],
      [120, 0, -58],
    ]),
    A = new Path([
      [-0.5, 0, 12],
      [-1.4, 0, -6],
      [-3.9, 0, -22],
      [-6.8, 0, -40],
      [-8, 0, -60],
      [-6, 0, -90],
      [2, 0, -124],
      [14, 0, -160],
    ]);
  const con = paint(
    512,
    1024,
    (x, y) => {
      const g = N(x * 0.8, y * 0.05) - 0.5,
        u = x / 512,
        rub = Math.exp(-(((u - 0.32) / 0.05) ** 2)) + Math.exp(-(((u - 0.68) / 0.05) ** 2)),
        k = (y % 512 < 6 ? 0.7 : 1) * (1 + g * 0.24) * (1 - rub * 0.25);
      return [176 * k, 168 * k, 164 * k];
    },
    { repeat: [1, 1] },
  );
  road(s, A, { w: 6.4, tex: con, vm: 16, line: "#f0a81e", y: 0.012, env: 0.6, rough: 0.6 });
  road(s, M, { w: 11, tex: asphalt([74, 78, 98]), y: 0.03, gapL: [0.17, 0.375], rough: 0.62 });
  kerb(s, M, 5.5, 1, 0.2, 0.62);
  kerb(s, M, -5.5, -1, 0.42, 0.8);
  entry(s, A, { w: 6.4, tex: con, vm: 16, lamp: "#ff9d3a", core: "#ffd08a", to: 0.31, env: 0.7 });
  racingLine(s, M, 0.6);
  wall(s, M, 10.2, { t0: 0, t1: 0.98 });
  gore(s, [-1.4, 0, -36], 0);
  brake(s, A, 6.4);
  // the mountain: a rock face with the tunnel bored through it
  const T0 = 0.31,
    mouth = A.at(T0),
    rt = paint(
      512,
      512,
      (x, y) => {
        const v = fbm(N, x / 40, y / 30, 6),
          w = 1,
          k = (0.45 + v * 1.05) * w;
        return [150 * k, 142 * k, 158 * k];
      },
      { repeat: [7, 5] },
    );
  const rock = (P: (u: number, v: number) => V3, nu: number, nv: number) => {
    const p: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        p.push(...P(i / nu, j / nv));
        uv.push(i / nu, j / nv);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    s.add(
      mesh(
        g,
        new T.MeshStandardMaterial({
          map: rt,
          bumpMap: rt,
          bumpScale: 2.5,
          roughness: 0.9,
          side: T.DoubleSide,
          envMapIntensity: 0.6,
        }),
      ),
    );
  };
  const RM = 4.3,
    cy = 1.5; // the bore
  const n3 = (x: number, y: number) => fbm(N, x / 5 + 30, y / 4 + 30, 5) - 0.47;
  rock(
    (u, v) => {
      const a = lerp(-0.36, Math.PI + 0.36, u),
        d = Math.pow(v, 1.5) * 26,
        rr = RM + 0.35 + d,
        x = Math.cos(a) * rr * (1 + v * 0.7),
        y = Math.max(-0.4, cy + Math.sin(a) * rr * 0.95),
        f = smooth(0, 0.12, v),
        back = d * 0.75 + (x > 0 ? x * 0.75 : -x * 0.1);
      const fall = x > 6 ? x - 6 : 0;
      return [
        mouth[0] + Math.min(x, 6 + fall * 0.55) + n3(x, y) * 4 * f,
        Math.max(-0.5, y - fall * 0.95 * f) + n3(y + 40, x) * 4.4 * f,
        mouth[2] - back - fall * 1.1 + n3(x + 90, y) * 8 * f,
      ];
    },
    110,
    46,
  );
  // its lining, rings of light and a pale portal
  const rib = (t: number, r: number, w: number, m: T.Material, cast = false) => {
    const P: T.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = lerp(-0.355, Math.PI + 0.355, i / 40),
        q = A.at(t, Math.cos(a) * r, cy + Math.sin(a) * r);
      P.push(new T.Vector3(...q));
    }
    s.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 60, w, 10), m, undefined, { cast }));
  };
  const lin: [number, number, number][] = [];
  for (let i = 0; i <= 28; i++) {
    const a = lerp(-0.355, Math.PI + 0.355, i / 28);
    lin.push([Math.cos(a) * RM, cy + Math.sin(a) * RM, i / 28]);
  }
  const lt = paint(
    512,
    512,
    (x, y) => {
      const j = y % 128 < 4 || x % 64 < 2,
        k = (j ? 0.7 : 1) * (0.9 + N(x * 0.7, y * 0.2) * 0.2);
      return [214 * k, 200 * k, 184 * k];
    },
    { repeat: [1, 1] },
  );
  strip(
    s,
    A,
    lin,
    new T.MeshStandardMaterial({
      map: lt,
      roughness: 0.55,
      envMapIntensity: 0.25,
      emissive: "#ff9d4a",
      emissiveIntensity: 0.11,
    }),
    { t0: T0, t1: 0.95, vm: 8 },
  );
  rib(T0, RM + 0.22, 0.42, mat("#ece4d6", 0.55, 0, { clearcoat: 0.2 }), true);
  const lit = new T.MeshBasicMaterial({
    color: new T.Color("#ffc36b").multiplyScalar(1.7),
    fog: false,
  });
  for (let i = 0; i < 16; i++) {
    const t = T0 + 0.004 + i * 0.03;
    rib(t, RM - 0.1, 0.065, lit);
    if (i < 9) {
      const p = A.at(t + 0.004, 0, 3.4),
        l = new T.PointLight("#ffb35c", i ? 40 : 60, 16, 1.7);
      l.position.set(...p);
      s.add(l);
    }
  }
  s.add(glow("#ffa94d", 15, 0.36, [mouth[0], 2.6, mouth[2] - 1]));
  // the road round the outside: lamps along its edge and the city far below
  const lp = mat("#2a3150", 0.4, 0.7);
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + i * 0.085,
      a = M.at(t, 11.2),
      b = M.at(t, 8.4, 7.2);
    s.add(
      rod(a, [a[0], 7, a[2]], 0.09, lp),
      rod([a[0], 7, a[2]], b, 0.06, lp),
      mesh(
        new T.SphereGeometry(0.2, 14, 10),
        new T.MeshBasicMaterial({ color: new T.Color("#fff0d0").multiplyScalar(1.8), fog: false }),
        b,
        { cast: false },
      ),
      glow("#ffdca0", 4.2, 0.6, b),
    );
    if (i < 6) {
      const l = new T.SpotLight("#ffe0ae", 420, 26, 0.95, 0.8, 1.7);
      l.position.set(...b);
      const q = M.at(t, 2);
      l.target.position.set(...q);
      s.add(l, l.target);
    }
  }
  const l0 = new T.SpotLight("#ffe0ae", 240, 26, 0.9, 0.8, 1.7);
  l0.position.set(3.4, 8, 6);
  l0.target.position.set(0, 0, -1);
  s.add(l0, l0.target);
  ridge(s, -520, 1700, -6, 120, "#30356e", "#4a4a86", 3, 120, 0.8);
  ridge(s, -420, 1500, -10, 58, "#232752", "#3b3a70", 7, 60, 1.2);
  const n = 2600,
    P: number[] = [],
    C: number[] = [],
    R = rng(6),
    K = [
      [1, 0.78, 0.45],
      [1, 0.92, 0.75],
      [0.7, 0.85, 1],
      [1, 0.6, 0.35],
    ];
  for (let i = 0; i < n; i++) {
    const z = -150 - R() * 240,
      x = 24 + (R() + R() - 0.7) * 230;
    if (x < 30) continue;
    P.push(x, 0.4 + Math.pow(R(), 3) * 26 * smooth(-150, -300, z), z);
    const k = K[Math.floor(R() * 4)]!,
      b = 0.5 + R() * 0.9;
    C.push(k[0]! * b, k[1]! * b, k[2]! * b);
  }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  pg.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  s.add(
    new T.Points(
      pg,
      new T.PointsMaterial({
        size: 2.2,
        map: glowTexOf(),
        vertexColors: true,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  const L: { p: V3; h: number }[] = [];
  for (let i = 0; i < 900 && L.length < 130; i++) {
    const z = 4 - R() * 130,
      x = 13 + R() * 60;
    let ok = true;
    for (let j = 0; j <= 40; j++) {
      const q = M.at(j / 40);
      if (Math.hypot(q[0] - x, q[2] - z) < 13.5) ok = false;
    }
    if (ok) L.push({ p: [x, -0.4, z], h: 5 + R() * 6 });
  }
  for (let i = 0; i < 26; i++)
    L.push({ p: [-11.5 - R() * 12, -0.2, 2 - R() * 34], h: 6 + R() * 7 });
  forest(s, [trees()[0]!, trees()[2]!], L);
}
let gt: T.Texture | null = null;
const glowTexOf = () =>
  (gt ??= tex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.3, "rgba(255,255,255,.55)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }));

/* ---------- the front straight */
const LINE = -3.4;
/** `sectors`: how many of the race's eight are done; `red`: how many of the five start lights burn. */
async function straight(
  c: Ctx,
  o: {
    eye: V3;
    sectors: number;
    red: number;
    mood: "wait" | "up" | "hush";
    line?: number;
    sunU?: number;
  },
): Promise<void> {
  const s = c.scene,
    zl = o.line ?? LINE;
  sunsetAir(c, o.sunU ?? 0.742);
  ground(s, grassTex([116, 122, 58], [78, 98, 46]));
  const P = new Path([
    [-40, 0, 190],
    [-6, 0, 130],
    [0, 0, 80],
    [0, 0, 0],
    [0, 0, -120],
    [6, 0, -170],
    [30, 0, -210],
    [80, 0, -240],
  ]);
  road(s, P, { w: 13, tex: mainTex(), y: 0.01 });
  const ap = new T.MeshStandardMaterial({
    map: asphalt([112, 110, 118], { streak: 0.5 }),
    roughness: 0.85,
    envMapIntensity: 0.4,
  });
  strip(
    s,
    P,
    [
      [-9.6, 0.004, 0],
      [-6.4, 0.004, 1],
    ],
    ap,
    { vm: 14, t0: 0.12, t1: 0.7 },
  );
  strip(
    s,
    P,
    [
      [6.4, 0.004, 0],
      [9.6, 0.004, 1],
    ],
    ap,
    { vm: 14, t0: 0.12, t1: 0.7 },
  );
  wall(s, P, -9.8, { t1: 0.72 });
  wall(s, P, 9.8, { t1: 0.95 });
  // chequers, and the grid boxes behind them
  const ch = tex(512, 64, (g) => {
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 2; j++) {
          g.fillStyle = (i + j) % 2 ? "#15171f" : "#f6f3ec";
          g.fillRect(i * 32, j * 32, 32, 32);
        }
    }),
    cl = mesh(
      new T.PlaneGeometry(12.6, 1.6),
      new T.MeshStandardMaterial({ map: ch, roughness: 0.6 }),
      [0, 0.022, zl],
      { cast: false },
    );
  cl.rotation.x = -Math.PI / 2;
  s.add(cl);
  const wl = mat("#f3f1ea", 0.6);
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 3.1 : -3.1,
      z = zl + 1.2 + i * 5.2;
    for (const [w, d, X, Z] of [
      [2.6, 0.14, x, z],
      [0.14, 1.6, x - 1.23, z + 0.8],
      [0.14, 1.6, x + 1.23, z + 0.8],
    ] as const) {
      const m = mesh(new T.PlaneGeometry(w, d), wl, [X, 0.02, Z], { cast: false });
      m.rotation.x = -Math.PI / 2;
      s.add(m);
    }
  }
  // the gantry
  const fr = mat("#1b2547", 0.35, 0.5, { clearcoat: 0.5 }),
    cream = mat("#f4ecdc", 0.45, 0, { clearcoat: 0.3 }),
    zg = zl - 0.2,
    H = 6.1;
  for (const q of [-1, 1]) {
    for (const d of [-0.45, 0.45])
      s.add(rod([q * 8.9, 0, zg + d], [q * 8.9, H + 1.6, zg + d], 0.13, fr, 14));
    for (let y = 0.4; y < H; y += 0.95)
      s.add(rod([q * 8.9, y, zg - 0.45], [q * 8.9, y + 0.9, zg + 0.45], 0.05, fr, 8));
  }
  s.add(
    mesh(new T.BoxGeometry(18.6, 1.5, 1.15), fr, [0, H + 0.95, zg]),
    mesh(new T.BoxGeometry(18.9, 0.12, 1.3), cream, [0, H + 1.76, zg]),
    mesh(new T.BoxGeometry(18.9, 0.12, 1.3), cream, [0, H + 0.16, zg]),
  );
  for (const f of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 1.12 * f,
        on = i < o.sectors,
        y = H + 0.96,
        z = zg + f * 0.6;
      const b = mesh(
        new T.CylinderGeometry(0.36, 0.36, 0.1, 32).rotateX(Math.PI / 2),
        mat("#0a1024", 0.4),
        [x, y, z],
        { cast: false },
      );
      s.add(b);
      const l = mesh(
        new T.CircleGeometry(0.28, 32),
        on
          ? new T.MeshBasicMaterial({
              color: new T.Color("#ffc34d").multiplyScalar(1.5),
              fog: false,
            })
          : mat("#2a335c", 0.4),
        [x, y, z + f * 0.06],
        { cast: false },
      );
      if (f < 0) l.rotation.y = Math.PI;
      s.add(l);
      if (on) s.add(glow("#ffb23a", 1.7, 0.55, [x, y, z + f * 0.45]));
    }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.15,
      on = i < o.red;
    s.add(mesh(new T.BoxGeometry(0.86, 1.5, 0.4), mat("#0a0d18", 0.4), [x, H - 0.72, zg + 0.2]));
    for (const y of [-0.38, -1.05]) {
      s.add(
        mesh(
          new T.CircleGeometry(0.27, 28),
          on
            ? new T.MeshBasicMaterial({
                color: new T.Color("#ff2b20").multiplyScalar(1.7),
                fog: false,
              })
            : mat("#2a1014", 0.3),
          [x, H + y, zg + 0.41],
          { cast: false },
        ),
      );
      if (on) s.add(glow("#ff3a2a", 1.9, 0.6, [x, H + y, zg + 0.46]));
    }
  }
  // the main stand on the right, the pits on the left
  const fans: Fan[] = [],
    R = rng(9),
    cam = c.host.camera,
    fru = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    ),
    sp = new T.Sphere(new T.Vector3(), 1.4),
    step = mat("#5b5f86", 0.9);
  const z0 = 74,
    z1 = -92;
  for (let r = 0; r < 13; r++) {
    const x = 12.6 + r * 0.95,
      y = 1.5 + r * 0.56;
    s.add(
      mesh(new T.BoxGeometry(0.95, y, z0 - z1), step, [x, y / 2, (z0 + z1) / 2], { cast: false }),
    );
    for (let z = z1; z < z0; z += 0.62) {
      if (Math.abs(((z / 9 + 200) % 1) - 0.5) < 0.06 || R() < 0.05) continue;
      sp.center.set(x, y + 1, z);
      if (fru.intersectsSphere(sp))
        fans.push({ at: [x, y, z + (R() - 0.5) * 0.2], lit: 0.9 + R() * 0.3 });
    }
  }
  s.add(mesh(new T.BoxGeometry(0.2, 1.3, z0 - z1), mat("#22376f", 0.5), [12, 0.9, (z0 + z1) / 2]));
  const roof = mesh(new T.BoxGeometry(15, 0.3, z0 - z1 + 3), cream, [20.4, 14.2, (z0 + z1) / 2]);
  roof.rotation.z = 0.1;
  s.add(roof);
  for (let z = z0; z >= z1; z -= 11.8)
    s.add(rod([26, 0, z], [26, 14.4, z], 0.22, fr), rod([26, 10, z], [15, 13.4, z], 0.12, fr));
  const fl = (a: string, b: string) =>
      tex(128, 80, (g) => {
        g.fillStyle = a;
        g.fillRect(0, 0, 128, 80);
        g.fillStyle = b;
        g.beginPath();
        g.moveTo(72, 8);
        g.lineTo(44, 46);
        g.lineTo(62, 46);
        g.lineTo(54, 72);
        g.lineTo(86, 34);
        g.lineTo(66, 34);
        g.closePath();
        g.fill();
      }),
    F = [fl(RED, "#fff"), fl(NAVY, GOLD), fl("#f4ecdc", NAVY)];
  for (let i = 0; i < 9; i++)
    flag(s, [13.4, 16.4, 20 - i * 12], 2.4, 1.5, F[i % 3]!, 0.5, i * 1.3, 2.6);
  const pb = tex(1024, 128, (g) => {
    g.fillStyle = "#f1e8d8";
    g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "#1b2443";
      g.fillRect(i * 64 + 8, 52, 48, 76);
      const q = g.createLinearGradient(0, 52, 0, 128);
      q.addColorStop(0, "#ffd48c");
      q.addColorStop(1, "#7a4a34");
      g.fillStyle = q;
      g.fillRect(i * 64 + 11, 56, 42, 72);
      g.fillStyle = "#c8102e";
      g.fillRect(i * 64, 38, 64, 7);
      g.fillStyle = "#41548a";
      g.fillRect(i * 64 + 4, 6, 56, 24);
      g.fillStyle = "rgba(255,205,150,.75)";
      g.fillRect(i * 64 + 6, 8, 24, 20);
    }
  });
  const pit = mesh(
    new T.BoxGeometry(9, 8, 96),
    [0, 1, 2, 3, 4, 5].map((i) =>
      i === 0 ? new T.MeshStandardMaterial({ map: pb, roughness: 0.6 }) : cream,
    ),
    [-20.5, 4, -36],
  );
  s.add(pit);
  const pit2 = pit.clone();
  pit2.position.z = 62;
  s.add(pit2);
  for (let z = 104; z > -84; z -= 8) s.add(rod([-15.4, 0, z], [-15.4, 8.4, z], 0.1, fr));
  s.add(mesh(new T.BoxGeometry(10.8, 0.3, 195), fr, [-20, 8.3, 13]));
  const at = await atlas(
    c,
    [
      { shirt: "#c8102e" },
      { shirt: "#e9edf6" },
      { shirt: "#1b3f9c" },
      { shirt: "#d8a63c" },
      { shirt: "#39415a" },
      { shirt: "#c8102e" },
      { shirt: "#2d7d74" },
    ],
    { key: "#ffc896", power: 3, amb: 1.2, from: [-4, 4, 3] },
  );
  crowd(c, at, fans, {
    eye: o.eye,
    seed: 4,
    fog: { color: "#e58f6e", near: 60, far: 300, max: 0.7 },
    mix:
      o.mood === "up"
        ? [0.56, 0.1, 0.32, 0.02]
        : o.mood === "hush"
          ? [0.02, 0.24, 0.04, 0.7]
          : [0.18, 0.5, 0.16, 0.16],
  });
  if (o.eye[2] < 0) {
    ridge(s, 460, 1500, 0, 90, "#a0607e", "#ea9f7c", 3, 30, 0.7);
    ridge(s, 360, 1200, 0, 46, "#6d4470", "#c87868", 6, 0, 1.3);
  }
  const L: { p: V3; h: number }[] = [];
  for (let i = 0; i < 130; i++)
    L.push({
      p: [(i % 2 ? 1 : -1) * (4 + R() * 110) + 14, -0.1, 118 + R() * 90],
      h: 11 + R() * 10,
    });
  for (let i = 0; i < 150; i++) {
    const z = -100 - R() * 130,
      x = (R() - 0.5) * 240;
    if (x > -14 && x < 20 - (z + 100) * 0.55) continue;
    L.push({ p: [x, -0.1, z], h: 9 + R() * 9 });
  }
  forest(s, trees(), L);
}
/** Tyre smoke: soft lit billows. */
function smoke(c: Ctx, at: { p: V3; s: number; o: number }[]): void {
  const t = [1, 2, 3].map((k) =>
    paint(192, 192, (x, y) => {
      const X = x / 96 - 1,
        Y = y / 96 - 1,
        r = Math.hypot(X, Y),
        n = fbm(N, x / 26 + k * 31, y / 26 + k * 7, 5),
        a = clamp((1 - r) * 1.7) * smooth(0.22, 0.62, n + (1 - r) * 0.28),
        l = clamp(
          0.56 + (n - fbm(N, x / 26 + k * 31 + 0.5, y / 26 + k * 7 - 0.5, 5)) * 3.4 - Y * 0.3,
        );
      return [lerp(150, 255, l), lerp(112, 226, l), lerp(128, 206, l), a * 255];
    }),
  );
  const R = rng(7);
  for (const q of at) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: t[Math.floor(R() * 3)]!,
        transparent: true,
        opacity: q.o,
        depthWrite: false,
        rotation: (R() - 0.5) * 1.2,
        fog: false,
      }),
    );
    m.scale.set(q.s * (R() < 0.5 ? -1 : 1), q.s, 1);
    m.position.set(...q.p);
    m.renderOrder = 8;
    c.scene.add(m);
  }
}
async function captain(c: Ctx, name: string, at: V3, yaw: number, floor = true): Promise<void> {
  const o = await glb(name);
  dressMat(o, "jz_gold", (_m, q) => {
    const g = (q.geometry = q.geometry.toNonIndexed()),
      P = g.getAttribute("position");
    q.updateWorldMatrix(true, false);
    const v = new T.Vector3();
    for (let i = 0; i < P.count; i += 3) {
      v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld);
      if (v.y < 0.075 || v.y > 2.12) for (let k = 0; k < 3; k++) P.setXYZ(i + k, 0, 1, 0);
    }
  }); // no putter here
  for (const n of ["steel", "grip"])
    dressMat(o, n, (_m, q) => {
      q.visible = false;
    });
  dressMat(o, "jz_visor", (m) => {
    m.emissive = new T.Color("#0fb9e6");
    m.emissiveIntensity = 0.35;
    m.roughness = 0.08;
    m.clearcoat = 1;
  });
  dressMat(o, "jz_shell", (m) => {
    m.clearcoat = 1;
    m.roughness = 0.28;
  });
  dressMat(o, "jz_cape", (m) => {
    m.side = T.DoubleSide;
    m.roughness = 0.55;
  });
  put(c.scene, o, at, yaw);
  if (floor) c.scene.add(contact([at[0], 0.03, at[2]], 1, 0.9, 0.6));
}
const tallOf = (c: Ctx) => c.size.h / c.size.w > 1.8;
const look = (c: Ctx, eye: V3, at: V3, fov: number, k = 0.88, roll = 0) => {
  c.cam(eye, at, fov * (tallOf(c) ? 1 : k), roll);
  return eye;
};

export const shots: Shot[] = [
  {
    name: "start",
    async run(c) {
      const e = look(c, [0.5, 2.5, 7.2], [0, 2.15, -9], 68);
      await straight(c, { eye: e, sectors: 0, red: 5, mood: "wait", line: -12 });
      await car(c, [0, 0, 0], 180);
      speed(c, 0, "ready");
    },
  },
  {
    name: "park",
    async run(c) {
      chase(c, { at: [-0.1, -1.9, -9], dx: 0.35, roll: 1.2 });
      await park(c);
      await car(c, [0.3, 0, 0], 180 + 2.5, { soldier: true, spin: true, steer: 3, roll: -0.8 });
      vortex(c, 2.5, [0.3, 0, 0]);
      speed(c, 268, "ready", [1, (64 / 150) * 8]);
    },
  },
  {
    name: "harbour",
    async run(c) {
      chase(c, { at: [-0.6, -1.9, -9], dx: 0.1, roll: -1.2 });
      await harbour(c);
      await car(c, [-0.2, 0, 0], 180 + 5, { soldier: true, spin: true, steer: 5, roll: -1 });
      vortex(c, 5, [-0.2, 0, 0]);
      speed(c, 241, "used", [2, (91 / 150) * 8 - 4]);
    },
  },
  {
    name: "ridge",
    async run(c) {
      chase(c, { at: [-0.45, -1.9, -9], dx: 0.4 });
      await ridgeLoop(c);
      await car(c, [0.3, 0, 0], 180 + 1, { soldier: true, spin: true });
      vortex(c, 1, [0.3, 0, 0]);
      speed(c, 312, "pulse", [2, (78 / 150) * 8 - 4]);
    },
  },
  {
    name: "win1",
    async run(c) {
      const e = look(c, [-2.2, 0.62, -7.0], [0.45, 1.5, 0], 60, 0.9, 4);
      await straight(c, { eye: e, sectors: 8, red: 0, mood: "up", line: -1.9 });
      await car(c, [0, 0, 0], 180, { spin: true });
      vortex(c, 0, [0, 0, 0], 0.5);
    },
  },
  {
    name: "win2",
    async run(c) {
      const e = look(c, [-1.3, 1.7, 6.4], [0.35, 1.45, -4], 60);
      await straight(c, { eye: e, sectors: 8, red: 0, mood: "up", line: -14 });
      const r = tex(512, 512, (g) => {
          g.translate(256, 256);
          for (const [R0, w, a] of [
            [205, 11, 0.7],
            [172, 11, 0.6],
            [214, 5, 0.4],
            [150, 7, 0.32],
          ] as const) {
            g.strokeStyle = `rgba(10,10,16,${a})`;
            g.lineWidth = w;
            g.beginPath();
            g.ellipse(w / 5, a * 3, R0, R0 * 0.97, 0, 0.5, 6.3);
            g.stroke();
          }
        }),
        m = new T.Mesh(
          new T.PlaneGeometry(9.6, 9.6),
          new T.MeshBasicMaterial({ map: r, transparent: true, depthWrite: false }),
        );
      m.rotation.x = -Math.PI / 2;
      m.position.set(0.1, 0.035, -1.6);
      m.renderOrder = 1;
      c.scene.add(m);
      await car(c, [0.1, 0, -0.6], -38, { spin: true, steer: -24, roll: 1.6 });
      const R = rng(3),
        P: { p: V3; s: number; o: number }[] = [];
      for (let i = 0; i < 74; i++) {
        const a = 0.35 + (i / 74) * 4.3,
          q = i / 74;
        P.push({
          p: [
            1.6 + Math.cos(a) * -(1.0 + q * 2.6) + (R() - 0.5) * 0.9,
            0.35 + q * 1.35 + R() * 0.5,
            -3.1 - Math.sin(a) * (0.8 + q * 1.6),
          ],
          s: 1.3 + q * 2.6 + R(),
          o: 0.72 - q * 0.34,
        });
      }
      for (let i = 0; i < 16; i++)
        P.push({
          p: [1.55 + R() * 0.9, 0.35 + R() * 0.45, -2.4 - R() * 0.7],
          s: 0.8 + R() * 0.7,
          o: 0.75,
        });
      smoke(c, P);
    },
  },
  {
    name: "win3",
    async run(c) {
      const e = look(c, [-2.3, 0.85, 5.6], [0.25, 1.85, 0], 54);
      await straight(c, { eye: e, sectors: 8, red: 0, mood: "up", line: -10 });
      await car(c, [0.2, 0, 0], -24, { steer: -12, empty: true });
      await captain(c, "golf_win", [0.12, 0.6, 0.28], -20, false);
      const R = rng(5),
        P: { p: V3; s: number; o: number }[] = [];
      for (let i = 0; i < 26; i++)
        P.push({ p: [-4 + R() * 11, 0.3 + R() * 0.9, -5 - R() * 3], s: 2.4 + R() * 2.6, o: 0.3 });
      smoke(c, P);
    },
  },
  {
    name: "loss1",
    async run(c) {
      const e = look(c, [0.5, 2.5, 6.9], [0, 1.5, -9], 66, 0.88);
      await straight(c, { eye: e, sectors: 7, red: 5, mood: "wait", line: -24 });
      await car(c, [0.1, 0, 0], 180, { spin: true });
      vortex(c, 0, [0.1, 0, 0], 0.18);
    },
  },
  {
    name: "loss2",
    async run(c) {
      const e = look(c, [1.75, 0.6, -9.2], [-0.1, 1.5, 0], 52, 0.9);
      await straight(c, { eye: e, sectors: 7, red: 0, mood: "hush", line: -5.1 });
      await car(c, [0, 0, 0], 180, { dark: true, pitch: 0.4 });
    },
  },
  {
    name: "loss3",
    async run(c) {
      const e = look(c, [-1.7, 2.5, 7.2], [0.2, 1.75, -6], 58);
      await straight(c, { eye: e, sectors: 7, red: 0, mood: "hush", line: -8.4 });
      await car(c, [1.05, 0, -0.6], 180, { dark: true, steer: 6, empty: true });
      await captain(c, "golf_slump", [-1.05, 0.02, 1.3], 20);
    },
  },
];
