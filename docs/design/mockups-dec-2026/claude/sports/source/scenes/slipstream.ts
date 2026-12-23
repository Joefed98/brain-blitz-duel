/** Slipstream: the glass velodrome. Metres; the home straight runs down −z through the origin, the riders turn left. */
import {
  T,
  glb,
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
import { atlas, crowd, trail, type Fan } from "./crowd";
import { bolt, dress } from "./kits";

const N = noise2(23),
  NAVY = "#14265e",
  GOLD = "#e2b04a";
/* ---------- the track: 250 m at the inside line, 12° on the straights, 41° in the bends */
const LAP = 250,
  HS = 20,
  TR = 22,
  KM = Math.PI / (125 - 2 * HS - TR),
  STEP = 0.25,
  W = 7.4;
const kap = (s: number) => {
  const q = ((s % 125) + 125) % 125,
    d = Math.min(q, 125 - q);
  return KM * smooth(HS, HS + TR, d);
};
const TAB = (() => {
  const t: [number, number, number][] = [];
  let x = 0,
    z = 0,
    a = 0;
  for (let i = 0; i <= LAP / STEP; i++) {
    t.push([x, z, a]);
    const k = kap((i + 0.5) * STEP);
    a += k * STEP;
    x += -Math.sin(a) * STEP;
    z += -Math.cos(a) * STEP;
  }
  return t;
})();
// smooth() ramps average one half, so a half lap turns exactly 180° and the oval closes
const bank = (s: number) => deg(12 + 29 * (kap(s) / KM));
interface Fr {
  p: T.Vector3;
  f: T.Vector3;
  r: T.Vector3;
  n: T.Vector3;
  up: T.Vector3;
}
function frame(s: number): Fr {
  const q = (((s % LAP) + LAP) % LAP) / STEP,
    i = Math.floor(q),
    a = TAB[i]!,
    b = TAB[Math.min(i + 1, TAB.length - 1)]!,
    t = q - i,
    h = lerp(a[2], b[2], t),
    be = bank(s);
  const f = new T.Vector3(-Math.sin(h), 0, -Math.cos(h)),
    r = new T.Vector3(Math.cos(h), 0, -Math.sin(h));
  return {
    p: new T.Vector3(lerp(a[0], b[0], t), 0, lerp(a[1], b[1], t)),
    f,
    r,
    up: r
      .clone()
      .multiplyScalar(Math.cos(be))
      .add(new T.Vector3(0, Math.sin(be), 0)),
    n: new T.Vector3(0, Math.cos(be), 0).addScaledVector(r, -Math.sin(be)),
  };
}
/** A point `u` metres up the boards at `s`, `h` metres off them. */
const on = (s: number, u: number, h = 0): V3 => {
  const q = frame(s);
  return q.p
    .clone()
    .addScaledVector(u > 0 ? q.up : q.r, u)
    .addScaledVector(q.n, h)
    .toArray() as V3;
};
/** A point level with the ground: `d` metres outside the inner line, `y` up. */
const flat = (s: number, d: number, y: number): V3 => {
  const q = frame(s);
  return [q.p.x + q.r.x * d, y, q.p.z + q.r.z * d];
};
const CX = (TAB[0]![0] + TAB[500]![0]) / 2;

function loop(
  sc: T.Object3D,
  prof: (s: number) => V3[],
  us: number[],
  m: T.Material,
  vm: number,
  o: { s0?: number; s1?: number; cast?: boolean } = {},
): T.Mesh {
  const s0 = o.s0 ?? 0,
    s1 = o.s1 ?? LAP,
    n = Math.ceil((s1 - s0) / 1),
    P: number[] = [],
    U: number[] = [],
    I: number[] = [],
    k = us.length;
  for (let i = 0; i <= n; i++) {
    const s = lerp(s0, s1, i / n);
    prof(s).forEach((v, j) => {
      P.push(...v);
      U.push(us[j]!, s / vm);
    });
    if (i)
      for (let j = 0; j < k - 1; j++) {
        const a = (i - 1) * k + j;
        I.push(a, a + 1, a + k, a + 1, a + k + 1, a + k);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  const x = mesh(g, m, undefined, { cast: o.cast ?? false });
  sc.add(x);
  return x;
}
const line = (sc: T.Object3D, u: number, w: number, col: string) =>
  loop(
    sc,
    (s) => [on(s, u - w / 2, 0.022), on(s, u + w / 2, 0.022)],
    [0, 1],
    new T.MeshPhysicalMaterial({
      color: col,
      roughness: 0.35,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
    }),
    4,
  );

async function velodrome(
  c: Ctx,
  o: { eye: V3; mood: "race" | "up" | "hush"; bell?: boolean; laps: number },
): Promise<void> {
  const s = c.scene,
    sd: V3 = [0.62, 1.0, -0.5];
  dome(
    s,
    paint(2048, 1024, (x, y) => {
      const h = (1 - y / 1024 - 0.5) * 2,
        hh = clamp(h),
        base =
          hh < 0.2
            ? mixc([214, 236, 248], [120, 184, 236], hh / 0.2)
            : mixc([120, 184, 236], [36, 96, 196], clamp((hh - 0.2) / 0.55)),
        w = fbm(N, x / 105, y / 48, 6),
        m = smooth(0.49, 0.6, w) * smooth(0.02, 0.12, hh),
        sh = clamp((fbm(N, x / 105 + 0.12, y / 48 + 0.3, 5) - 0.42) * 3);
      return h < 0
        ? [150, 176, 190]
        : mixc(base, mixc([255, 255, 255], [176, 198, 224], sh), m * 0.95);
    }),
    700,
  );
  envFrom(
    c.host,
    "#8fc0f0",
    "#e3eef6",
    "#8a6a4a",
    [
      { dir: sd, size: 6, color: "#fff1d8", power: 26 },
      { dir: [-0.6, 0.8, 0.5], size: 14, color: "#f2f8ff", power: 2.6 },
    ],
    0.72,
  );
  s.fog = new T.Fog("#dcebf5", 70, 330);
  s.add(new T.HemisphereLight("#d9ebff", "#c79a6a", 0.85));
  const mid: V3 = [o.eye[0] * 0.6 + CX * 0.12, 0, o.eye[2] - 12];
  sun(s, "#fff0d2", 4.0, [31, 50, -25], mid, 36, {
    radius: 2.2,
    bias: -0.0004,
    nb: 0.04,
    far: 130,
  });
  // boards of pale pine, laid along the lap
  const pine = paint(
    1024,
    2048,
    (x, y) => {
      const pw = 1024 / 104,
        p = Math.floor(x / pw),
        e = (x / pw) % 1,
        L = 640,
        off = N(p * 5.1, 7) * L,
        r = Math.floor((y + off) / L),
        je = (y + off) % L < 3,
        t = N(p * 3.3 + 1, r * 9.7),
        g = fbm(N, x * 0.42 + p * 17, y * 0.011 + r * 5, 4) - 0.46,
        k = (0.86 + t * 0.26 + g * 0.5) * (e < 0.1 ? 0.82 : 1) * (je ? 0.78 : 1),
        dark = Math.exp(-(((x / 1024 - 0.17) / 0.1) ** 2)) * 0.1;
      return mixc([232, 176, 112], [206, 142, 84], clamp(0.5 + g * 2)).map(
        (v) => v * k * (1 - dark),
      );
    },
    { repeat: [1, 1] },
  );
  loop(
    s,
    (q) => [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((t) => on(q, t * W)),
    [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1],
    new T.MeshPhysicalMaterial({
      map: pine,
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.75,
    }),
    15,
  );
  line(s, 0.2, 0.06, "#14161f");
  line(s, 0.9, 0.06, "#d8203a");
  line(s, 2.6, 0.06, "#1f5fd6");
  loop(
    s,
    (q) => [flat(q, -2.6, 0.0), on(q, 0, 0.002)],
    [0, 1],
    new T.MeshPhysicalMaterial({
      color: "#1f5fae",
      roughness: 0.38,
      clearcoat: 0.4,
      envMapIntensity: 0.7,
    }),
    4,
  );
  // infield
  const fl = paint(
      512,
      512,
      (x, y) => {
        const g = N(x * 0.7, y * 0.7) - 0.5,
          f = fbm(N, x / 70, y / 70, 4) - 0.45,
          k = 1 + g * 0.08 + f * 0.25;
        return [116 * k, 128 * k, 150 * k];
      },
      { repeat: [14, 14] },
    ),
    inf = mesh(
      new T.PlaneGeometry(120, 160),
      new T.MeshPhysicalMaterial({
        map: fl,
        roughness: 0.4,
        clearcoat: 0.5,
        clearcoatRoughness: 0.2,
        envMapIntensity: 0.7,
      }),
      [CX, -0.03, 0],
      { cast: false },
    );
  inf.rotation.x = -Math.PI / 2;
  s.add(inf);
  loop(s, (q) => [flat(q, -2.72, 0.004), flat(q, -2.6, 0.004)], [0, 1], mat("#f4f7fb", 0.5), 4);
  const rail = mat("#f3f6fa", 0.3, 0.3, { clearcoat: 0.6 });
  for (const y of [0.55, 1.0])
    loop(
      s,
      (q) =>
        [
          [-5.6, y - 0.03],
          [-5.56, y + 0.03],
          [-5.52, y - 0.03],
        ].map(([d, h]) => flat(q, d!, h!)),
      [0, 0.5, 1],
      rail,
      4,
      { cast: true },
    );
  for (let q = 0; q < LAP; q += 2.5)
    s.add(rod(flat(q, -5.56, 0), flat(q, -5.56, 1), 0.025, rail, 8));
  // the finish: a broad white band with its black line, all the way up the boards
  const band = (a: number, b: number, col: string, h: number) =>
    loop(
      s,
      (q) => [on(q, 0.02, h), on(q, W * 0.5, h), on(q, W - 0.02, h)],
      [0, 0.5, 1],
      new T.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.5 }),
      4,
      { s0: a, s1: b },
    );
  band(-0.36, 0.36, "#f8f8f4", 0.03);
  band(-0.04, 0.04, "#0c0e16", 0.036);
  band(-0.62, -0.5, "#d8203a", 0.03);
  band(0.5, 0.62, "#d8203a", 0.03);
  // boards and handrail at the top of the track: navy with a run of gold bolts
  const bt = tex(
    1024,
    128,
    (g) => {
      const q = g.createLinearGradient(0, 0, 0, 128);
      q.addColorStop(0, "#1f3a86");
      q.addColorStop(1, NAVY);
      g.fillStyle = q;
      g.fillRect(0, 0, 1024, 128);
      g.fillStyle = "#f3f6fb";
      g.fillRect(0, 0, 1024, 7);
      g.fillStyle = "#27b7d6";
      g.fillRect(0, 116, 1024, 12);
      for (let i = 0; i < 4; i++) {
        bolt(g, 128 + i * 256, 62, 74, i % 2 ? "#f3f6fb" : GOLD);
        g.fillStyle = "rgba(255,255,255,.08)";
        g.beginPath();
        g.moveTo(i * 256, 7);
        g.lineTo(i * 256 + 40, 7);
        g.lineTo(i * 256 + 10, 116);
        g.lineTo(i * 256 - 30, 116);
        g.fill();
      }
    },
    { repeat: [1, 1] },
  );
  bt.center.set(0, 0);
  bt.wrapS = bt.wrapT = T.RepeatWrapping;
  const bg = loop(
    s,
    (q) => {
      const b = on(q, W);
      return [b, [b[0], b[1] + 1.05, b[2]] as V3];
    },
    [0, 1],
    new T.MeshPhysicalMaterial({ map: bt, roughness: 0.4, clearcoat: 0.5 }),
    9,
    { cast: true },
  );
  {
    const uv = bg.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  }
  loop(
    s,
    (q) => {
      const b = on(q, W);
      return [
        [0, 1.05],
        [0.05, 1.14],
        [0.12, 1.14],
        [0.17, 1.05],
      ].map(([d, h]) => {
        const r = frame(q).r;
        return [b[0] + r.x * d!, b[1] + h!, b[2] + r.z * d!] as V3;
      });
    },
    [0, 0.3, 0.6, 1],
    rail,
    4,
  );
  // seating: eleven rows that follow the banking
  const st = mat("#3a4a78", 0.85),
    fans: Fan[] = [],
    R = rng(14),
    cam = c.host.camera,
    fru = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    ),
    sp = new T.Sphere(new T.Vector3(), 1.3),
    ROW = 11;
  const base = (q: number) => {
    const b = Math.sin(bank(q)) * W,
      d = Math.cos(bank(q)) * W;
    return { d: d + 0.6, y: b + 0.25 };
  };
  loop(
    s,
    (q) => {
      const b = base(q),
        v: V3[] = [];
      for (let r = 0; r < ROW; r++) {
        v.push(
          flat(q, b.d + r * 0.92, b.y + r * 0.56),
          flat(q, b.d + (r + 1) * 0.92, b.y + r * 0.56),
        );
      }
      return v;
    },
    Array.from({ length: ROW * 2 }, (_, i) => i / (ROW * 2)),
    st,
    4,
  );
  for (let r = 0; r < ROW; r++)
    for (let q = 0; q < LAP; q += 0.54) {
      if (Math.abs(((q / 12.5) % 1) - 0.5) < 0.045 || R() < 0.05) continue;
      const b = base(q),
        p = flat(q + (R() - 0.5) * 0.16, b.d + r * 0.92 + 0.45, b.y + r * 0.56);
      sp.center.set(p[0], p[1] + 1, p[2]);
      if (fru.intersectsSphere(sp)) fans.push({ at: p, lit: 0.92 + R() * 0.25 });
    }
  const at = await atlas(
    c,
    [
      { shirt: "#1b3f9c" },
      { shirt: "#eef1f7" },
      { shirt: "#c23342" },
      { shirt: "#e0a93a" },
      { shirt: "#27a0b6" },
      { shirt: "#39415a" },
      { shirt: "#7fb2ea" },
    ],
    { power: 2.7, amb: 1.7, key: "#fff1da", from: [2, 6, 3] },
  );
  crowd(c, at, fans, {
    eye: o.eye,
    seed: 4,
    fog: { color: "#dcebf5", near: 45, far: 200, max: 0.6 },
    mix:
      o.mood === "up"
        ? [0.56, 0.1, 0.32, 0.02]
        : o.mood === "hush"
          ? [0.03, 0.42, 0.05, 0.5]
          : [0.26, 0.42, 0.22, 0.1],
  });
  // the glass hall: white ribs springing from behind the seats to a long spine, hoops between them, glass over all
  const steel = mat("#f4f7fb", 0.38, 0.15, { clearcoat: 0.4 }),
    OUT = 20.5,
    WY = 11.5,
    HY = 25,
    arch = (q: number, t: number): V3 => {
      const b = flat(q, OUT, WY),
        z = clamp(b[2], -24, 24),
        a = t * 1.5708;
      return [
        lerp(b[0], CX, 1 - Math.cos(a)),
        WY + Math.sin(a) * (HY - WY),
        lerp(b[2], z, 1 - Math.cos(a)),
      ];
    };
  for (let q = 0; q < LAP; q += 6.25) {
    const P: T.Vector3[] = [new T.Vector3(...flat(q, OUT, 0)), new T.Vector3(...flat(q, OUT, 6))];
    for (let i = 0; i <= 14; i++) P.push(new T.Vector3(...arch(q, i / 14)));
    s.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 60, 0.24, 8), steel));
  }
  for (const [d, y] of [
    [OUT, 4.2],
    [OUT, 7.8],
  ] as const)
    loop(
      s,
      (q) =>
        [
          [-0.09, 0],
          [0, 0.09],
          [0.09, 0],
          [0, -0.09],
          [-0.09, 0],
        ].map(([a, b]) => flat(q, d + a!, y + b!)),
      [0, 0.25, 0.5, 0.75, 1],
      steel,
      4,
      { cast: true },
    );
  for (const t of [0, 0.17, 0.34, 0.52, 0.7, 0.86, 1]) {
    const P: T.Vector3[] = [];
    for (let q = 0; q < LAP; q += 2.5) P.push(new T.Vector3(...arch(q, t)));
    s.add(
      mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(P, true), 300, t === 0 ? 0.3 : 0.11, 6, true),
        steel,
      ),
    );
  }
  const glass = new T.MeshPhysicalMaterial({
    color: "#cfe6fa",
    transparent: true,
    opacity: 0.13,
    roughness: 0.03,
    metalness: 0,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  loop(
    s,
    (q) => [
      flat(q, OUT + 0.1, 0),
      ...[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((t) => arch(q, t)),
    ],
    Array.from({ length: 12 }, (_, i) => i / 11),
    glass,
    6,
  ).renderOrder = 3;
  // long banners between the ribs
  const bn = [
    ["#c23342", "#f3f6fb"],
    [NAVY, GOLD],
    ["#f3f6fb", NAVY],
    ["#1f8fa8", "#f3f6fb"],
  ].map(([a, b]) =>
    tex(128, 384, (g) => {
      g.fillStyle = a!;
      g.fillRect(0, 0, 128, 384);
      g.fillStyle = b!;
      g.fillRect(0, 0, 128, 8);
      g.fillRect(0, 356, 128, 6);
      bolt(g, 60, 180, 150, b!);
    }),
  );
  for (let q = 3.1, i = 0; q < LAP; q += 12.5, i++) {
    const p = arch(q, 0.2),
      a = frame(q),
      m = mesh(
        new T.PlaneGeometry(1.9, 5.6),
        new T.MeshStandardMaterial({ map: bn[i % 4]!, side: T.DoubleSide, roughness: 0.8 }),
        [p[0], p[1] - 3.1, p[2]],
      );
    m.rotation.y = Math.atan2(-a.r.x, -a.r.z);
    s.add(m);
  }
  // outside: green hills under the sky
  s.add(
    mesh(new T.CircleGeometry(600, 48).rotateX(-Math.PI / 2), mat("#7f9f6a", 0.95), [0, -0.2, 0], {
      cast: false,
    }),
  );
  for (let k = 0; k < 2; k++) {
    const n = 240,
      P: number[] = [],
      I: number[] = [],
      C: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.2832,
        r = 330 - k * 90,
        h =
          (k ? 12 : 26) +
          (k ? 18 : 34) * fbm(N, 20 + Math.cos(a) * 3 + k * 9, 20 + Math.sin(a) * 3, 4);
      P.push(Math.cos(a) * r, h, Math.sin(a) * r, Math.cos(a) * r, -2, Math.sin(a) * r);
      const t = k ? [0.3, 0.47, 0.36] : [0.48, 0.62, 0.66];
      C.push(...t, ...t);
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
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }),
      ),
    );
  }
  await bellStand(c, !!o.bell, o.laps);
}
/** The bell by the line, on its own frame, with one lamp for each lap ridden. */
async function bellStand(c: Ctx, ringing: boolean, laps: number): Promise<void> {
  const G = new T.Group(),
    q = frame(1.6),
    at = flat(1.6, -3.7, 0);
  G.position.set(...at);
  G.lookAt(new T.Vector3(...flat(-16, 1.4, 0)));
  const nv = mat(NAVY, 0.35, 0.3, { clearcoat: 0.8 }),
    br = new T.MeshPhysicalMaterial({
      color: "#e8ab3c",
      roughness: 0.16,
      metalness: 1,
      clearcoat: 0.6,
      envMapIntensity: 1.5,
    }),
    wh = mat("#f3f6fa", 0.35, 0, { clearcoat: 0.5 });
  G.add(
    mesh(new T.CylinderGeometry(0.92, 1.0, 0.36, 48), nv, [0, 0.18, 0]),
    mesh(new T.CylinderGeometry(0.93, 0.93, 0.05, 48), br, [0, 0.37, 0]),
  );
  for (const x of [-0.78, 0.78])
    G.add(
      rod([x, 0.3, 0], [x * 0.92, 2.42, 0], 0.075, wh, 16),
      mesh(new T.SphereGeometry(0.12, 20, 14), br, [x * 0.92, 2.5, 0]),
    );
  G.add(rod([-0.8, 2.36, 0], [0.8, 2.36, 0], 0.085, wh, 16));
  const prof = [
      [0.0001, 0],
      [0.12, -0.01],
      [0.21, -0.07],
      [0.255, -0.2],
      [0.28, -0.42],
      [0.33, -0.62],
      [0.43, -0.78],
      [0.5, -0.86],
      [0.49, -0.9],
      [0.42, -0.87],
      [0.3, -0.7],
      [0.22, -0.3],
      [0.0001, -0.1],
    ].map(([a, b]) => new T.Vector2(a, b)),
    bell = (tilt: number, op: number) => {
      const B = new T.Group();
      B.position.set(0, 2.28, 0);
      B.rotation.z = deg(tilt);
      const m =
        op < 1
          ? new T.MeshPhysicalMaterial({
              color: "#ffcf70",
              roughness: 0.25,
              metalness: 0.6,
              transparent: true,
              opacity: op,
              depthWrite: false,
            })
          : br;
      const g = mesh(new T.LatheGeometry(prof, 56), m, undefined, { cast: op === 1 });
      B.add(g);
      if (op === 1) {
        B.add(
          mesh(new T.TorusGeometry(0.44, 0.02, 8, 56).rotateX(Math.PI / 2), br, [0, -0.75, 0]),
          mesh(new T.TorusGeometry(0.262, 0.013, 8, 48).rotateX(Math.PI / 2), br, [0, -0.24, 0]),
          mesh(new T.SphereGeometry(0.1, 20, 14), mat("#4a3420", 0.4, 0.6), [
            ringing ? 0.2 : 0,
            -0.9,
            0,
          ]),
        );
      }
      G.add(B);
    };
  bell(ringing ? 27 : 0, 1);
  if (ringing) {
    bell(14, 0.2);
    bell(1, 0.12);
    bell(-12, 0.06);
    G.add(glow("#ffd27a", 3.4, 0.42, [0.3, 1.7, 0.3]));
  }
  for (let i = 0; i < 3; i++) {
    const lit = i < laps,
      x = (i - 1) * 0.4,
      z = Math.sqrt(0.97 ** 2 - x * x) + 0.02;
    const l = mesh(
      new T.SphereGeometry(0.105, 24, 16),
      lit
        ? new T.MeshBasicMaterial({ color: new T.Color("#ffc34d").multiplyScalar(1.4) })
        : mat("#2c3b73", 0.3, 0, { clearcoat: 1 }),
      [x, 0.2, z],
      { cast: false },
    );
    G.add(l);
    if (lit) G.add(glow("#ffb23a", 0.75, 0.65, [x, 0.2, z + 0.08]));
  }
  c.scene.add(G);
  void q;
  // the bell judge, dressed as the riders are: white shirt with a navy yoke, side panels and collar, pressed navy trousers, shoes
  const f = dress(await glb(ringing ? "bell_judge" : "bell_judge_wait"), {
    shirt: "#f3f6fb",
    trim: NAVY,
    piping: "#d9a441",
    sleeve: 0.33,
    buttons: true,
    bolt: "#d9a441",
    word: "judge",
    shoe: "#14161d",
    belt: "#14161d",
  });
  dressMat(f, "pants", (m) => {
    m.color.set(NAVY);
    m.roughness = 0.75;
  });
  dressMat(f, "trim", (m) => {
    m.color.set(NAVY);
    m.roughness = 0.7;
  });
  f.position.set(...flat(5.2, -3.1, 0));
  f.lookAt(new T.Vector3(...flat(-14, 0, 0)));
  c.scene.add(f, contact([f.position.x, 0.02, f.position.z], 0.8, 0.8, 0.5));
}
/** A rider on the boards: `s` round the lap, `u` up the banking. */
async function rider(
  c: Ctx,
  name: string,
  s: number,
  u: number,
  o: { yaw?: number; lean?: number; near?: boolean } = {},
): Promise<T.Object3D> {
  const m = soldier(await glb(name)),
    q = frame(s),
    n = q.n.clone(),
    y = deg(o.yaw ?? 0),
    f = q.f.clone().applyAxisAngle(n, y),
    g = new T.Group();
  n.applyAxisAngle(q.f, deg(o.lean ?? 0));
  const l = n.clone().cross(f).normalize();
  f.copy(l.clone().cross(n)).normalize();
  g.matrixAutoUpdate = false;
  const p = on(s, u, 0.012);
  g.matrix.makeBasis(l, n, f).setPosition(...p);
  g.matrixWorldNeedsUpdate = true;
  g.add(m);
  c.scene.add(g);
  dressMat(m, "suit", (k) => {
    k.roughness = 0.5;
    k.sheen = 0.5;
  });
  dressMat(m, "helmet", (k) => {
    k.clearcoat = 1;
    k.roughness = 0.2;
  });
  dressMat(m, "visor", (k) => {
    k.metalness = 0.9;
    k.roughness = 0.12;
  });
  dressMat(m, "skin", (k) => {
    k.roughness = 0.5;
  });
  dressMat(m, "disc", (k) => {
    k.roughness = 0.3;
    k.clearcoat = 0.7;
  });
  dressMat(m, "jz_visor", (k) => {
    k.emissive = new T.Color("#0fb9e6");
    k.emissiveIntensity = 0.3;
    k.roughness = 0.08;
    k.clearcoat = 1;
  });
  dressMat(m, "jz_shell", (k) => {
    k.clearcoat = 1;
    k.clearcoatRoughness = 0.1;
    k.roughness = 0.28;
  });
  dressMat(m, "jz_cape", (k) => {
    k.side = T.DoubleSide;
    k.roughness = 0.5;
    k.sheen = 0.5;
  });
  for (const w of ["jz_disc", "jz_frame"])
    dressMat(m, w, (k) => {
      k.clearcoat = 1;
      k.roughness = 0.25;
    });
  const cs = contact([0, 0, 0], 0.75, 2.3, 0.6);
  g.add(cs);
  cs.position.set(0, 0.004, 0);
  return g;
}
/** The slipstream itself: threads of light air drawn off the rider in front and closing round the one behind. */
function draft(c: Ctx, s0: number, u0: number, s1: number, u1: number, op = 0.4): void {
  const t = tex(256, 512, (g) => {
    const R = rng(9);
    for (let i = 0; i < 46; i++) {
      const x = 128 + (R() + R() - 1) * 108,
        y = R() * 260,
        L = 160 + R() * 250,
        w = 2 + R() * 7,
        q = g.createLinearGradient(0, y, 0, y + L),
        a = 0.25 + R() * 0.5;
      q.addColorStop(0, "rgba(190,246,255,0)");
      q.addColorStop(0.35, `rgba(190,246,255,${a})`);
      q.addColorStop(1, "rgba(190,246,255,0)");
      g.fillStyle = q;
      g.fillRect(x, y, w, L);
    }
    const v = g.createRadialGradient(128, 230, 10, 128, 230, 250);
    v.addColorStop(0, "rgba(70,215,245,.42)");
    v.addColorStop(0.45, "rgba(70,215,245,.2)");
    v.addColorStop(1, "rgba(70,215,245,0)");
    g.fillStyle = v;
    g.fillRect(0, 0, 256, 512);
    const f = g.createLinearGradient(0, 0, 256, 0); // no hard edge down either side
    f.addColorStop(0, "rgba(0,0,0,0)");
    f.addColorStop(0.28, "#000");
    f.addColorStop(0.72, "#000");
    f.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 512);
  });
  const P: number[] = [],
    U: number[] = [],
    I: number[] = [],
    e = s1 - 1.6;
  for (let i = 0; i <= 90; i++) {
    const k = i / 90,
      q = lerp(s0 - 0.7, e, k),
      u = lerp(u0, u1, smooth(0, 1, k)),
      w = lerp(0.3, 0.85, k);
    P.push(...on(q, Math.max(0.05, u - w), 0.03), ...on(q, u + w, 0.03));
    U.push(0, 1 - k, 1, 1 - k);
    if (i) {
      const a = i * 2;
      I.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      map: t,
      transparent: true,
      opacity: Math.min(1, op * 2.2),
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  m.renderOrder = 1;
  c.scene.add(m);
}
/** One slim bar: what is left, and a notch where a sprint to the line would leave it at nothing. */
const energy = (c: Ctx, e: number, need: number) => {
  const w = c.size.w - 32,
    ok = e >= need;
  c.hud.innerHTML = `<div style="position:absolute;left:16px;bottom:20px;width:${w}px;height:9px;border-radius:5px;background:rgb(8 14 34/.62);box-shadow:0 0 0 1.5px rgb(8 14 34/.4),inset 0 1px 2px rgb(0 0 0/.5)"><div style="position:absolute;left:0;top:0;bottom:0;width:${e * 100}%;border-radius:5px;background:linear-gradient(180deg,${ok ? "#8ff3ff,#19b4e6" : "#ffd98a,#f0a52a"});box-shadow:0 0 10px ${ok ? "rgb(40 200 255/.55)" : "rgb(255 170 50/.5)"}"></div><div style="position:absolute;left:calc(${need * 100}% - 2px);top:-6px;width:4px;height:21px;border-radius:2px;background:#fff;box-shadow:0 0 0 1.5px rgb(8 14 34/.55)"></div></div>`;
};
const tallOf = (c: Ctx) => c.size.h / c.size.w > 1.8;
const look = (c: Ctx, eye: V3, at: V3, fov: number, k = 0.88, roll = 0) => {
  c.cam(eye, at, fov * (tallOf(c) ? 1 : k), roll);
  return eye;
};
const JZ = "jz_ride1",
  CJ = "cj_ride1"; // the armoured Captain

export const shots: Shot[] = [
  {
    name: "start",
    async run(c) {
      const s = -37;
      const e = look(c, on(s - 4.7, 3.0, 2.95), on(s + 7, 2.5, tallOf(c) ? 0.7 : 0.3), 63, 0.9, 6);
      await velodrome(c, { eye: e, mood: "race", laps: 0 });
      await rider(c, "cj_ride0", s, 2.3);
      let i = 0;
      for (const [n, d, u] of [
        ["rider_white", 3.5, 1.05],
        ["rider_green", 5.6, 2.45],
        ["rider_purple", 6.9, 1.15],
        ["rider_blue", 8.8, 2.3],
        ["rider_red", 10.4, 1.1],
      ] as const) {
        await rider(c, n, s + d, u, { yaw: i++ % 2 ? 0.8 : 0 });
      }
      draft(c, s + 3.5, 1.1, s, 2.25, 0.3);
      energy(c, 1, 0.92);
    },
  },
  {
    name: "mid",
    async run(c) {
      const s = -11.5;
      const e = look(
        c,
        on(s - 4.2, 2.8, 3.6),
        on(s + 9, 0.45, tallOf(c) ? -0.9 : -1.2),
        62,
        0.9,
        1.5,
      );
      await velodrome(c, { eye: e, mood: "up", bell: true, laps: 2 });
      await rider(c, CJ, s, 2.75);
      for (const [n, d, u] of [
        ["rider_white", 3.8, 1.4],
        ["rider_green", 6.0, 1.25],
        ["rider_purple", 8.2, 2.45],
        ["rider_blue", 10.8, 1.25],
        ["rider_red", 13.6, 1.15],
      ] as const)
        await rider(c, n, s + d, u);
      draft(c, s + 3.8, 1.45, s, 2.7, 0.42);
      energy(c, 0.64, 0.52);
    },
  },
  {
    name: "win1",
    async run(c) {
      const e = look(c, on(3.6, 0.35, 0.62), on(-1.2, 1.75, 0.98), 58, 0.92, -2);
      await velodrome(c, { eye: e, mood: "up", laps: 3 });
      await rider(c, "jz_sprint", -0.85, 1.5);
      await rider(c, "rider_red_sprint", -1.75, 2.6);
      await rider(c, "rider_blue_sprint", -3.5, 0.95);
      await rider(c, "rider_green", -5.6, 2.3);
      await rider(c, "rider_purple", -7.4, 1.2);
      await rider(c, "rider_white", -9.4, 2.4);
    },
  },
  {
    name: "win2",
    async run(c) {
      const s = 9;
      const e = look(c, on(s + 4.0, 0.7, 0.55), on(s, 1.75, 1.45), 56, 0.95, -4);
      await velodrome(c, { eye: e, mood: "up", laps: 3 });
      await rider(c, "jz_aloft", s, 1.6);
      await rider(c, "rider_red", s - 5.2, 2.9);
      await rider(c, "rider_blue", s - 7, 1.1);
      await rider(c, "rider_green", s - 9.5, 2.6);
    },
  },
  {
    name: "win3",
    async run(c) {
      const s = 40;
      const e = look(c, flat(s + 3.9, 0.9, 1.9), on(s + 0.35, 4.55, 1.75), 56, 0.95);
      await velodrome(c, { eye: e, mood: "up", laps: 3 });
      await rider(c, "jz_aloft", s, 4.6);
    },
  },
  {
    name: "loss1",
    async run(c) {
      const s = -7;
      const e = look(c, on(s + 5.0, 0.4, 0.8), on(s, 1.95, 1.0), 58, 0.92, -2);
      await velodrome(c, { eye: e, mood: "up", laps: 2 });
      await rider(c, "rider_red_sprint", s + 0.75, 2.95);
      await rider(c, "rider_blue_sprint", s + 1.1, 0.9);
      await rider(c, JZ, s - 1.2, 1.8);
      await rider(c, "rider_green", s - 3.8, 2.7);
      await rider(c, "rider_white", s - 5.4, 1.2);
    },
  },
  {
    name: "loss2",
    async run(c) {
      const e = look(c, on(4.8, 0.3, 0.95), on(-1.0, 1.8, 1.15), 56, 0.92, -2);
      await velodrome(c, { eye: e, mood: "up", laps: 3 });
      await rider(c, "rider_blue_aloft", 1.3, 1.25);
      await rider(c, "rider_red_sprint", -0.3, 2.75);
      await rider(c, "jz_sprint", -3.0, 1.9);
      await rider(c, "rider_green", -5.6, 2.8);
    },
  },
  {
    name: "loss3",
    async run(c) {
      const s = 13;
      const e = look(c, on(s + 4.2, 0.5, 0.9), on(s - 0.4, 1.7, 1.25), 54, 0.95, -3);
      await velodrome(c, { eye: e, mood: "hush", laps: 3 });
      await rider(c, "jz_sit", s, 1.55);
    },
  },
];
