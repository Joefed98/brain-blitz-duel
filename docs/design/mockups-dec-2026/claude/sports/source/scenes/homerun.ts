/** Home Run: the night ballpark. Metres: the plate at the origin, x to first base's side, −z to centre field. */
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
  clamp,
  smooth,
  lerp,
  type Ctx,
  type Shot,
  type V3,
} from "./kit";
import { atlas, crowd, floodbank, ring, hoop, beam, trail, flag, type Fan } from "./crowd";
import { dress, type Kit } from "./kits";

const C0: V3 = [0, 0, -17],
  RF = 37,
  FOG = "#15224a",
  MOUND = -14.2;
const HOME: Kit = {
  shirt: "#16296b",
  trim: "#e3b04b",
  piping: "#e3b04b",
  bolt: "#ecb947",
  word: "1",
  cap: "#101f55",
  socks: "#16296b",
  shoe: "#10131d",
  glove: "#f3f5fa",
  sleeve: 0.36,
  belt: "#10131d",
};
const AWAY: Kit = {
  shirt: "#eef1f6",
  trim: "#b3192f",
  piping: "#b3192f",
  cap: "#a3142a",
  socks: "#a3142a",
  shoe: "#10131d",
  sleeve: 0.36,
  buttons: true,
  belt: "#10131d",
};

interface Board {
  b: number;
  s: number;
  o: number;
  on: [boolean, boolean, boolean];
  runs: number;
  all?: boolean;
  y?: number;
}
interface ParkOpts {
  board: Board;
  gaps?: [number, number][];
  cheer?: boolean;
  hush?: boolean;
  a0?: number;
  a1?: number;
  near?: V3;
}

async function park(c: Ctx, o: ParkOpts) {
  const s = c.scene,
    n = noise2(3),
    eye = c.host.camera.position.toArray() as V3;
  s.fog = new T.Fog(FOG, 45, 190);
  dome(
    s,
    paint(1024, 512, (x, y) => {
      const h = clamp((1 - y / 512 - 0.5) * 2),
        cl = fbm(n, x / 80, y / 30, 5),
        q = Math.exp(-h * 4.2),
        m = smooth(0.4, 0.72, cl) * 0.8 * Math.exp(-h * 1.5);
      return [6 + 40 * q + 30 * m, 10 + 46 * q + 38 * m, 30 + 88 * q + 58 * m];
    }),
  );
  // skyline: three depths of lit towers beyond the stands
  const R = rng(21);
  for (const [z, k, col] of [
    [-150, 1.5, "#1d2f63"],
    [-118, 1.1, "#15234e"],
  ] as const)
    for (let x = -84; x < 84; x += 6 + R() * 5) {
      const w = 5 + R() * 6,
        h = (16 + R() * 26) * k * 0.72;
      const t = tex(64, 128, (g) => {
        g.fillStyle = col;
        g.fillRect(0, 0, 64, 128);
        for (let j = 3; j < 126; j += 6)
          for (let i = 4; i < 60; i += 7)
            if (R() < 0.36) {
              g.fillStyle = R() < 0.75 ? "#ffd99a" : "#bfe0ff";
              g.globalAlpha = 0.35 + R() * 0.6;
              g.fillRect(i, j, 4, 3);
            }
      });
      const b = new T.Mesh(
        new T.BoxGeometry(w, h, 5),
        new T.MeshBasicMaterial({ map: t, color: "#cfd6e6", fog: false }),
      );
      b.position.set(x, h / 2 + 6, z);
      b.renderOrder = -5;
      s.add(b);
    }
  // the field: turf cut in a check, the skinned infield, the mound, the lines
  const W = 2048,
    X = 92;
  const ft = paint(W, W, (px, py) => {
    const x = (px / W - 0.5) * X,
      z = (py / W - 0.5) * X + C0[2];
    const a = Math.floor((x + z + 200) / 5) & 1,
      b = Math.floor((x - z + 200) / 5) & 1,
      chk = (a + b) / 2;
    const f = fbm(n, x * 1.7, z * 1.7, 4) - 0.47,
      g = n(px * 0.8, py * 0.8) - 0.5,
      k = 1 + f * 0.3 + g * 0.2;
    const col = [lerp(30, 52, chk) * k, lerp(84, 118, chk) * k, lerp(34, 46, chk) * k];
    // dirt: a quarter disc of infield round the mound, cut out by the inner grass square, a circle at the plate
    const dm = Math.hypot(x, z - (MOUND - 2)),
      on = (Math.abs(x) + 0.0) / 1.0 < -z * 1.06 + 1.6;
    const q = (x - z) / Math.SQRT2,
      r = (-x - z) / Math.SQRT2,
      inner = q > 1.6 && r > 1.6 && q < 16.4 && r < 16.4;
    const home = Math.hypot(x, z - 0.2),
      md = Math.hypot(x, z - MOUND);
    const e = n(px * 0.33, py * 0.33) * 0.16;
    const d1 = on && !inner ? smooth(21.6 + e, 21.4 + e, dm) : 0,
      d2 = smooth(4.35 + e, 4.2 + e, home),
      d3 = smooth(2.85 + e, 2.7 + e, md);
    const track = smooth(RF - 4.2 + e, RF - 4 + e, Math.hypot(x, z - C0[2]));
    const d = Math.max(d1, d2, d3, track),
      kd = 1 + (fbm(n, x * 3, z * 3, 4) - 0.47) * 0.34 + g * 0.16;
    return [lerp(col[0]!, 142 * kd, d), lerp(col[1]!, 78 * kd, d), lerp(col[2]!, 50 * kd, d)];
  });
  const fm = mesh(
    new T.PlaneGeometry(X, X),
    new T.MeshStandardMaterial({ map: ft, roughness: 0.94, envMapIntensity: 0.35 }),
    [0, 0, C0[2]],
    { cast: false },
  );
  fm.rotation.x = -Math.PI / 2;
  s.add(fm);
  // close dirt round the plate, finer than the field's own picture
  const dt = paint(1024, 1024, (px, py) => {
    const x = px / 90,
      y = py / 90,
      r = Math.hypot(px - 512, py - 512) / 512,
      k = 1 + (fbm(n, x * 3, y * 3, 5) - 0.47) * 0.42 + (n(px * 0.7, py * 0.7) - 0.5) * 0.22,
      rake = 1 + Math.sin(px * 0.14 + n(x, y) * 5) * 0.03;
    return [
      146 * k * rake,
      82 * k * rake,
      53 * k * rake,
      255 * smooth(1, 0.94, r + n(x * 4, y * 4) * 0.02),
    ];
  });
  const dp = mesh(
    new T.PlaneGeometry(8.4, 8.4),
    new T.MeshStandardMaterial({
      map: dt,
      transparent: true,
      roughness: 0.95,
      envMapIntensity: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    [0, 0.003, 0.2],
    { cast: false },
  );
  dp.rotation.x = -Math.PI / 2;
  s.add(dp);
  const mound = mesh(
    new T.SphereGeometry(2.7, 48, 12, 0, 6.3, 0, 0.42),
    new T.MeshStandardMaterial({ map: dt, roughness: 0.95, envMapIntensity: 0.35 }),
    [0, -2.47, MOUND],
    { cast: false, recv: false },
  );
  s.add(mound);
  const chalk = new T.MeshStandardMaterial({
    color: "#eef1f3",
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const ln = (x0: number, z0: number, x1: number, z1: number, w = 0.09) => {
    const L = Math.hypot(x1 - x0, z1 - z0),
      q = mesh(new T.PlaneGeometry(L, w), chalk, [(x0 + x1) / 2, 0.007, (z0 + z1) / 2], {
        cast: false,
      });
    q.rotation.set(-Math.PI / 2, 0, -Math.atan2(z1 - z0, x1 - x0));
    s.add(q);
  };
  for (const d of [-1, 1]) {
    ln(d * 1.6, -1.6, d * 29, -29, 0.12);
    const a = d * 0.42,
      b = d * 1.68;
    ln(a, -1.0, b, -1.0);
    ln(a, 1.0, b, 1.0);
    ln(a, -1.0, a, 1.0);
    ln(b, -1.0, b, 1.0);
  }
  const white = mat("#f4f6fa", 0.5, 0, { clearcoat: 0.2 });
  const pl = new T.Shape(
    [
      [-0.24, 0.22],
      [0.24, 0.22],
      [0.24, 0.0],
      [0, -0.24],
      [-0.24, 0],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  const pg = mesh(
    new T.ExtrudeGeometry(pl, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.01,
      bevelSegments: 2,
    }),
    white,
    [0, 0.004, 0],
  );
  pg.rotation.x = -Math.PI / 2;
  s.add(pg);
  s.add(mesh(new T.BoxGeometry(0.61, 0.05, 0.15), white, [0, 0.25, MOUND]));
  for (const [x, z] of [
    [12.4, -12.4],
    [0, -24.8],
    [-12.4, -12.4],
  ] as const) {
    const b = mesh(new T.BoxGeometry(0.5, 0.1, 0.5), white, [x, 0.05, z]);
    b.rotation.y = Math.PI / 4;
    s.add(b);
  }
  // the outfield wall, padded, with a lit rail
  const padT = tex(4096, 128, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, "#1b4d49");
    q.addColorStop(1, "#0f322f");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,.35)";
    for (let x = 0; x < w; x += 48) g.fillRect(x, 0, 2, h);
  });
  hoop(s, C0, RF, 0, RF, 2.7, new T.MeshStandardMaterial({ map: padT, roughness: 0.6 }));
  hoop(
    s,
    C0,
    RF - 0.06,
    2.68,
    RF + 0.2,
    2.74,
    new T.MeshBasicMaterial({ color: new T.Color("#ffd27a").multiplyScalar(1.25), fog: false }),
  );
  hoop(s, C0, RF + 0.2, 0, RF + 1.4, 2.4, mat("#0b1226", 0.9));
  // the lit gaps: turf that glows from the infield's edge to the wall, brightest at the wall
  for (const [a, hw] of o.gaps ?? []) {
    const g = new T.BufferGeometry(),
      p: number[] = [],
      cl: number[] = [],
      ix: number[] = [],
      N = 16,
      M = 12;
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * 2 - 1,
          an = a + t * hw,
          u = j / M,
          dir = new T.Vector2(Math.sin(an), -Math.cos(an)); // from the plate out to the wall
        const B = dir.y * -C0[2] * -1,
          disc = Math.sqrt(Math.max(0, B * B - (C0[2] * C0[2] - RF * RF))),
          far = -(-dir.y * -C0[2] * -1) + disc;
        void B;
        const r = lerp(23, far - 0.15, u);
        p.push(dir.x * r, 0.02, dir.y * r);
        const k = Math.pow(1 - t * t, 0.7) * smooth(0, 0.35, u) * (0.22 + 0.5 * u);
        cl.push(0.12 * k, 0.75 * k, 0.9 * k);
        if (i < N && j < M) {
          const q = j * (N + 1) + i;
          ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1);
        }
      }
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(cl, 3));
    g.setIndex(ix);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    m.renderOrder = 1;
    s.add(m);
  }
  // stands all the way round, in two decks
  const litf = (r: number) => 0.62 + 0.34 * Math.exp(-r / 14);
  const f1 = ring(c, {
    at: C0,
    r0: RF + 1.4,
    y0: 2.4,
    rows: 11,
    rise: 0.5,
    tread: 0.84,
    lit: litf,
    seed: 2,
    aisle: 8,
  });
  hoop(s, C0, RF + 11, 8.2, RF + 11, 9.6, mat("#0f1a3a", 0.45, 0.35));
  const edge = new T.MeshBasicMaterial({
    color: new T.Color("#35cfff").multiplyScalar(1.2),
    fog: false,
  });
  hoop(s, C0, RF + 10.97, 9.52, RF + 10.97, 9.62, edge);
  hoop(s, C0, RF + 10.97, 8.18, RF + 10.97, 8.28, edge);
  hoop(s, C0, RF + 11, 8.2, RF + 14, 7.8, mat("#0b1226", 0.9));
  const f2 = ring(c, {
    at: C0,
    r0: RF + 11.6,
    y0: 9.4,
    rows: 9,
    rise: 0.62,
    tread: 0.8,
    lit: (r) => 0.6 + 0.2 * Math.exp(-r / 8),
    seed: 5,
    aisle: 8,
  });
  hoop(s, C0, RF + 18.9, 14.9, RF + 19, 16.4, mat("#0f1a3a", 0.6));
  const fans: Fan[] = [...f1, ...f2];
  const at = await atlas(
    c,
    [
      { shirt: "#1b3f9c" },
      { shirt: "#e9edf6" },
      { shirt: "#22418f" },
      { shirt: "#152a66" },
      { shirt: "#d8a63c" },
      { shirt: "#2f6bd8" },
      { shirt: "#b52b3c" },
      { shirt: "#4a5574" },
    ],
    { power: 2.5, amb: 1.25, from: [1, 5, 5] },
  );
  crowd(c, at, fans, {
    eye,
    seed: 4,
    fog: { color: FOG, near: 34, far: 130, max: 0.6 },
    mix: o.cheer
      ? [0.54, 0.12, 0.32, 0.02]
      : o.hush
        ? [0.02, 0.24, 0.02, 0.72]
        : [0.12, 0.5, 0.14, 0.24],
  });
  // light towers
  const steel = mat("#33415f", 0.45, 0.8);
  for (const a of [-0.62, 0.62, -1.5, 1.5, 2.6, -2.6]) {
    const r = RF + 22,
      x = Math.sin(a) * r,
      z = C0[2] - Math.cos(a) * r,
      y = 25;
    for (const d of [-0.9, 0.9])
      s.add(
        rod(
          [x + d * Math.cos(a), 6, z + d * Math.sin(a)],
          [x + d * 0.7 * Math.cos(a), y, z + d * 0.7 * Math.sin(a)],
          0.2,
          steel,
          8,
        ),
      );
    for (let q = 12; q < y - 2; q += 2.6)
      s.add(
        rod(
          [x - 0.8 * Math.cos(a), q, z - 0.8 * Math.sin(a)],
          [x + 0.8 * Math.cos(a), q + 2.4, z + 0.8 * Math.sin(a)],
          0.09,
          steel,
          6,
        ),
      );
    floodbank(s, [x, y, z], [0, 0, C0[2]], 7, 4, {
      pitch: 1.05,
      bloom: 1,
      shaft: 1,
      len: 60,
      op: 0.16,
    });
  }
  board(c, o.board);
  if (o.cheer)
    for (const [x, tx] of [
      [-16, 6],
      [-8, -30],
      [8, 30],
      [16, -6],
    ] as const)
      beam(s, [x, 16.6, C0[2] - RF - 18], [tx, 62, -96], 0.4, 3.2, "#9fc4ff", 0.34);
}

/** The scoreboard over centre field: balls, strikes and outs as lamps, the bases as a diamond, a lamp for each run. */
function board(c: Ctx, b: Board) {
  const s = c.scene,
    z = C0[2] - RF - 12.4,
    y = b.y ?? 16.4,
    g = new T.Group();
  g.position.set(0, y, z);
  const steel = mat("#2c3a60", 0.45, 0.7);
  g.add(
    mesh(new T.BoxGeometry(17.2, 6.6, 1), mat("#0c1531", 0.5, 0.4), [0, 0, -0.55], { cast: false }),
  );
  for (const [w, h, x, yy] of [
    [17.5, 0.16, 0, 3.34],
    [17.5, 0.16, 0, -3.34],
    [0.16, 6.8, -8.7, 0],
    [0.16, 6.8, 8.7, 0],
  ] as const)
    g.add(mesh(new T.BoxGeometry(w, h, 1.1), steel, [x, yy, -0.5], { cast: false }));
  for (const x of [-6, 6])
    g.add(mesh(new T.BoxGeometry(0.6, 12, 0.6), steel, [x, -8.6, -0.9], { cast: false }));
  const lamp = (x: number, yy: number, r: number, on: boolean, col: string) => {
    const l = new T.Mesh(
      new T.CircleGeometry(r, 28),
      new T.MeshBasicMaterial({
        color: on ? new T.Color(col).multiplyScalar(1.45) : new T.Color("#1a2649"),
        fog: false,
      }),
    );
    l.position.set(x, yy, 0.02);
    g.add(l);
    const e = new T.Mesh(
      new T.RingGeometry(r, r * 1.16, 28),
      new T.MeshBasicMaterial({
        color: on ? new T.Color(col).multiplyScalar(0.6) : new T.Color("#3a4a7a"),
        fog: false,
      }),
    );
    e.position.set(x, yy, 0.02);
    g.add(e);
    if (on) g.add(glow(col, r * 5.5, 0.5, [x, yy, 0.3]));
  };
  const rows: [string, number, number, string][] = [
    ["B", b.b, 3, "#48e08a"],
    ["S", b.s, 2, "#ffb52e"],
    ["O", b.o, 2, "#ff4a5c"],
  ];
  rows.forEach(([ch, n, m, col], j) => {
    const yy = 2.05 - j * 1.55;
    const t = tex(96, 96, (q) => {
      q.font = "800 84px Archivo";
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.fillStyle = "#EEF2FF";
      q.fillText(ch, 48, 52);
    });
    const l = new T.Mesh(
      new T.PlaneGeometry(1.3, 1.3),
      new T.MeshBasicMaterial({ map: t, transparent: true, fog: false }),
    );
    l.position.set(-7.4, yy, 0.03);
    g.add(l);
    for (let i = 0; i < (ch === "O" && b.o > 2 ? 3 : m); i++)
      lamp(-5.9 + i * 1.5, yy, 0.52, i < n, col);
  });
  // the bases
  const D = (x: number, yy: number, on: boolean) => {
    for (const [k, col, zz] of [
      [1.62, on ? "#e2b04a" : "#40528a", 0.02],
      [1.34, on ? "#ffcf5e" : "#16204a", 0.03],
    ] as const) {
      const m = new T.Mesh(
        new T.PlaneGeometry(k, k),
        new T.MeshBasicMaterial({
          color: new T.Color(col).multiplyScalar(on ? 1.2 : 1),
          fog: false,
        }),
      );
      m.rotation.z = Math.PI / 4;
      m.position.set(x, yy, zz);
      g.add(m);
    }
    if (on) g.add(glow("#ffc24d", 4.4, 0.45, [x, yy, 0.3]));
  };
  D(6.5, 0.15, b.on[0]);
  D(4.35, 1.95, b.on[1]);
  D(2.2, 0.15, b.on[2]);
  if (b.all) D(4.35, -1.55 + 0.0, true);
  for (let i = 0; i < 10; i++) lamp(-6.3 + i * 1.4, -2.72, 0.36, i < b.runs, "#ffd27a");
  s.add(g);
}

function lights(c: Ctx, at: V3, half: number) {
  envFrom(
    c.host,
    "#24386e",
    "#34508c",
    "#5a3a24",
    [
      { dir: [-0.8, 0.8, -0.7], size: 7, color: "#f2f6ff", power: 13 },
      { dir: [0.8, 0.8, -0.7], size: 7, color: "#f2f6ff", power: 13 },
      { dir: [0.4, 0.8, 1], size: 9, color: "#fff4e2", power: 9 },
    ],
    0.6,
  );
  sun(c.scene, "#f5f8ff", 2.6, [-14, 22, 10], at, half, { radius: 4 });
  sun(c.scene, "#e8f0ff", 1.3, [16, 22, 6], at, half, { radius: 5, map: 2048 });
  const rim = new T.DirectionalLight("#a9c8ff", 2.2);
  rim.position.set(4, 14, -24);
  c.scene.add(rim);
}

async function who(c: Ctx, name: string, k: Kit, at: V3, yaw: number, dark = 0.55, mirror = false) {
  const o = dress(await glb(name), k);
  dressMat(o, "pants", (m) => {
    m.color.set(k === AWAY || k.shirt === AWAY.shirt ? "#eef1f6" : "#eceff5");
    m.roughness = 0.75;
  });
  put(c.scene, o, at, yaw);
  if (mirror) o.scale.x = -1;
  if (dark) c.scene.add(contact([at[0], 0.008, at[2]], 1.15, 1.0, dark));
  return o;
}
const mitt = (o: T.Object3D): V3 => {
  o.updateMatrixWorld(true);
  const b = new T.Box3();
  dressMat(o, "mitt", (_, m) => {
    b.expandByObject(m, true);
  });
  return b.getCenter(new T.Vector3()).toArray() as V3;
};
/** The ball, white in the web of the glove. */
function caught(c: Ctx, o: T.Object3D) {
  const p = mitt(o),
    e = c.host.camera.position
      .clone()
      .sub(new T.Vector3(...p))
      .normalize()
      .multiplyScalar(0.085);
  c.scene.add(baseball([p[0] + e.x, p[1] + e.y + 0.05, p[2] + e.z], 0.052));
}
export function baseball(at: V3, r = 0.05, spin: V3 = [0.4, 0.6, 0.2]): T.Mesh {
  const seam: T.Vector3[] = [];
  for (let i = 0; i < 240; i++) {
    const t = (i / 240) * Math.PI * 2,
      a = 0.44,
      x = Math.cos(t) * (1 - a * 0),
      p = new T.Vector3(
        (1 - a) * Math.cos(t) + a * Math.cos(3 * t),
        (1 - a) * Math.sin(t) - a * Math.sin(3 * t),
        2 * Math.sqrt(a * (1 - a)) * Math.cos(2 * t),
      );
    void x;
    seam.push(p.normalize());
  }
  const q = new T.Vector3(),
    t = paint(512, 256, (x, y) => {
      const u = (x / 512) * Math.PI * 2,
        v = (y / 256) * Math.PI;
      q.set(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v));
      let d = -1,
        k = 0;
      seam.forEach((p, i) => {
        const e = p.dot(q);
        if (e > d) {
          d = e;
          k = i;
        }
      });
      const a = Math.acos(Math.min(1, d)),
        s = a < 0.035 ? 0.75 : a < 0.13 && k % 5 < 2 ? 0.9 : 0;
      return [lerp(248, 205, s), lerp(246, 32, s), lerp(240, 44, s)];
    });
  const m = mesh(
    new T.SphereGeometry(r, 40, 24),
    mat("#ffffff", 0.5, 0, { map: t, clearcoat: 0.2 }),
    at,
  );
  m.rotation.set(...spin);
  return m;
}
/** The swing is one swipe: what the finger has just drawn, thin where it began and broad at the finger. Longer and hotter when faster. */
const swipe = (c: Ctx, from: [number, number], to: [number, number], bend: number) => {
  const { w, h } = c.size,
    A = [from[0] * w, from[1] * h] as const,
    B = [to[0] * w, to[1] * h] as const,
    dx = B[0] - A[0],
    dy = B[1] - A[1],
    L = Math.hypot(dx, dy),
    n = [-dy / L, dx / L] as const,
    edge = (R: number, s: number) =>
      Array.from({ length: 41 }, (_, i) => {
        const t = i / 40,
          b = bend * 4 * t * (1 - t),
          r = R * Math.pow(t, 0.8) * s;
        return `${(A[0] + dx * t + n[0] * (b + r)).toFixed(1)} ${(A[1] + dy * t + n[1] * (b + r)).toFixed(1)}`;
      }),
    shape = (R: number) =>
      `M${edge(R, 1).join("L")}A${R} ${R} 0 0 0 ${edge(R, -1).reverse()[0]}L${edge(R, -1).reverse().join("L")}Z`;
  c.hud.innerHTML = `<svg width="${w}" height="${h}" style="position:absolute;inset:0"><defs><linearGradient id="sw" gradientUnits="userSpaceOnUse" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"><stop stop-color="#ffb52e" stop-opacity="0"/><stop offset=".45" stop-color="#ffc24d" stop-opacity=".55"/><stop offset="1" stop-color="#fff6dc" stop-opacity=".96"/></linearGradient><filter id="sb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs><path d="${shape(15)}" fill="url(#sw)" opacity=".55" filter="url(#sb)"/><path d="${shape(8)}" fill="url(#sw)"/></svg>`;
};

const FIELD: [string, V3, string][] = [
  ["fielder_ready", [-13.5, 0, -37], "7"],
  ["fielder_ready", [1.5, 0, -42], "8"],
  ["fielder_ready", [14.5, 0, -36], "9"],
  ["fielder_ready", [-5.0, 0, -25.4], "6"],
  ["fielder_ready", [4.3, 0, -26.6], "4"],
];
async function fielders(c: Ctx, skip: string[] = []) {
  for (const [m, p, n] of FIELD)
    if (!skip.includes(n))
      await who(c, m, { ...AWAY, num: n }, p, (Math.atan2(-p[0], -p[2]) * 180) / Math.PI);
}

async function atBat(
  c: Ctx,
  o: {
    pose: string;
    pitcher: string;
    board: Board;
    ball?: V3;
    tr?: V3[];
    zone?: boolean;
    second?: boolean;
    gaps?: [number, number][];
  },
) {
  const tall = c.size.h / c.size.w > 1.8,
    eye: V3 = [-0.2, 2.1, tall ? 5.0 : 5.0];
  // with nothing along the bottom, the batter and the plate take that room: closer, and down to a small margin under the shoes
  c.cam(eye, [-0.3, tall ? 1.5 : 1.27, -3], tall ? 45 : 40);
  lights(c, [-0.2, 0, -5], 12);
  await park(c, {
    board: { ...o.board, y: tall ? 16.4 : 15.3 },
    gaps: o.gaps ?? [
      [-0.105, 0.052],
      [0.092, 0.036],
    ],
  });
  await who(c, o.pose, { ...HOME, num: "12", belt: HOME.shirt }, [-0.98, 0, 0.12], 90, 0.6);
  await who(c, o.pitcher, { ...AWAY, num: "21" }, [0.02, 0.23, MOUND + 0.1], 0, 0);
  await fielders(c);
  if (o.second) await who(c, "runner0", { ...HOME, num: "5" }, [-1.9, 0, -24.4], -70);
  if (o.zone !== false) {
    const zm = new T.MeshBasicMaterial({
        color: "#dfe9ff",
        transparent: true,
        opacity: 0.75,
        fog: false,
      }),
      k = 0.11,
      t = 0.008;
    for (const sx of [-1, 1])
      for (const y of [0.5, 1.12]) {
        const d = y < 0.8 ? 1 : -1;
        c.scene.add(
          mesh(new T.BoxGeometry(k, t, t), zm, [sx * 0.27 - (sx * k) / 2, y, 0], {
            cast: false,
            recv: false,
          }),
          mesh(new T.BoxGeometry(t, k, t), zm, [sx * 0.27, y + (d * k) / 2, 0], {
            cast: false,
            recv: false,
          }),
        );
      }
  }
  if (o.ball) {
    c.scene.add(baseball(o.ball, 0.052));
    if (o.tr) trail(c, [o.ball, ...o.tr], 0.04, "#eef3ff", 0.5);
  }
}

export const shots: Shot[] = [
  {
    name: "start",
    async run(c) {
      await atBat(c, {
        pose: "batter_stance",
        pitcher: "pitcher_set",
        board: { b: 0, s: 0, o: 0, on: [false, false, false], runs: 0 },
      });
    },
  },
  {
    name: "mid",
    async run(c) {
      await atBat(c, {
        pose: "batter_stance",
        pitcher: "pitcher_throw",
        second: true,
        board: { b: 2, s: 1, o: 1, on: [true, true, false], runs: 3 },
        ball: [0.12, 1.12, 0.1],
        tr: [
          [0.11, 1.24, -2.5],
          [0.08, 1.45, -6.5],
          [0.02, 1.7, -11.5],
        ],
      });
    },
  },
  {
    name: "hit",
    async run(c) {
      await atBat(c, {
        pose: "batter_swing",
        pitcher: "pitcher_throw",
        second: true,
        zone: false,
        board: { b: 2, s: 1, o: 1, on: [true, true, false], runs: 3 },
        ball: [0.36, 1.5, -1.6],
        tr: [
          [0.2, 1.22, -0.7],
          [0.02, 1.0, 0.02],
        ],
      });
      swipe(c, [0.5, 0.96], [0.86, 0.66], -14);
    },
  },
  {
    name: "win1",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8;
      c.cam([2.75, 0.8, -3.7], [-0.3, tall ? 1.75 : 1.6, 0], tall ? 47 : 40);
      lights(c, [0, 0, 0], 9);
      await park(c, { cheer: true, board: { b: 3, s: 2, o: 2, on: [true, true, true], runs: 6 } });
      await who(c, "batter_follow", { ...HOME, num: "12" }, [-0.98, 0, 0.12], 90, 0.6);
      const b: V3 = [1.42, 1.78, -2.05];
      c.scene.add(baseball(b, 0.05));
      trail(
        c,
        [b, [0.95, 1.5, -1.4], [0.45, 1.2, -0.65], [0.1, 1.0, -0.05]],
        0.045,
        "#ffffff",
        0.6,
      );
    },
  },
  {
    name: "win2",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8;
      c.cam([2.1, 1.25, -44.6], [0.95, tall ? 4.3 : 3.9, -54], tall ? 58 : 50);
      lights(c, [0, 0, -50], 10);
      await park(c, {
        cheer: true,
        board: { b: 0, s: 0, o: 2, on: [true, true, true], runs: 10, all: true },
      });
      await who(c, "fielder_leap", { ...AWAY, num: "8" }, [0.75, 0.1, -51.9], 172, 0.35);
      const b: V3 = [1.45, 4.95, -53.0];
      c.scene.add(baseball(b, 0.15, [0.2, 0.9, 0.1]));
      trail(c, [b, [2.3, 5.05, -51.4], [3.2, 5.0, -49.6], [4.3, 4.7, -47.6]], 0.13, "#ffffff", 0.7);
    },
  },
  {
    name: "win3",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8;
      c.cam([0.7, 1.75, tall ? 6.0 : 5.9], [-0.05, tall ? 1.72 : 1.55, -3], tall ? 49 : 41);
      lights(c, [0, 0, -2], 10);
      await park(c, {
        cheer: true,
        board: { b: 0, s: 0, o: 2, on: [true, true, true], runs: 10, all: true },
      });
      await who(c, "runner_arm", { ...HOME, num: "12" }, [-0.1, 0, 0.15], 22);
      await who(c, "mob_leap", { ...HOME, num: "5" }, [1.05, 0, -0.75], -40, 0.35);
      await who(c, "mob_arms", { ...HOME, num: "8" }, [-1.25, 0, -0.55], 62);
      await who(c, "mob_arms", { ...HOME, num: "27" }, [0.55, 0, -1.85], -8);
      await who(c, "mob_leap", { ...HOME, num: "3" }, [-0.75, 0, -2.2], 24, 0.35);
      await who(c, "mob_arms", { ...HOME, num: "17" }, [1.75, 0, -2.3], -46);
      await who(c, "runner1", { ...HOME, num: "9" }, [-3.1, 0, -4.4], 40);
    },
  },
  {
    name: "loss1",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8;
      c.cam([-1.5, 1.35, -46.4], [0.15, tall ? 2.55 : 2.45, -53.5], tall ? 41 : 35);
      lights(c, [0, 0, -51], 10);
      await park(c, { board: { b: 1, s: 1, o: 2, on: [false, true, false], runs: 4 } });
      const f = await who(c, "fielder_leap", { ...AWAY, num: "8" }, [0.35, 0.12, -52.5], -14, 0.35);
      caught(c, f);
      const g = mitt(f);
      trail(
        c,
        [
          g,
          [g[0] - 0.5, g[1] + 0.35, g[2] + 1.4],
          [g[0] - 1.3, g[1] + 0.75, g[2] + 3.4],
          [g[0] - 2.0, g[1] + 0.9, g[2] + 5],
        ],
        0.05,
        "#ffffff",
        0.6,
      );
    },
  },
  {
    name: "loss2",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8;
      c.cam([-0.55, 1.35, -44.9], [0.1, tall ? 1.62 : 1.5, -50], tall ? 41 : 34);
      lights(c, [0, 0, -50], 9);
      await park(c, { hush: true, board: { b: 0, s: 0, o: 3, on: [false, true, false], runs: 4 } });
      caught(c, await who(c, "fielder_hold", { ...AWAY, num: "8" }, [0.05, 0, -50.2], -6));
      await who(c, "mob_arms", { ...AWAY, num: "7" }, [-2.1, 0, -51.6], 40);
    },
  },
  {
    name: "loss3",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8;
      c.cam([-0.1, 1.85, tall ? 5.6 : 5.4], [-0.1, tall ? 1.5 : 1.36, -3], tall ? 47 : 39);
      lights(c, [0, 0, -4], 11);
      await park(c, { hush: true, board: { b: 0, s: 0, o: 3, on: [false, true, false], runs: 4 } });
      await who(c, "batter_down", { ...HOME, num: "12" }, [-0.55, 0, 0.3], 24, 0.6);
      await who(c, "runner1", { ...AWAY, num: "21" }, [1.9, 0, -10], 30);
      await who(c, "runner0", { ...AWAY, num: "4" }, [-2.9, 0, -17], 24);
      await who(c, "runner0", { ...AWAY, num: "8" }, [0.9, 0, -30], 5);
    },
  },
];
