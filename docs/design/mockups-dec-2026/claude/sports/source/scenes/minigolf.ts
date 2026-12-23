/** Crazy Golf: the pier course at dusk. Metres: the ball's tee near the origin, −z down the hole to the cup. */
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
  screen,
  dressMat,
  clamp,
  smooth,
  lerp,
  mixc,
  type Ctx,
  type Shot,
  type V3,
} from "./kit";
import { trail } from "./crowd";

const N = noise2(7);
const wood = (
  a: number[],
  b: number[],
  w: number,
  h: number,
  planks: number,
  o: Parameters<typeof tex>[3] = {},
) =>
  paint(
    w,
    h,
    (x, y) => {
      const p = Math.floor((y / h) * planks),
        e = ((y / h) * planks) % 1,
        s = N(p * 7.3, 3),
        g = fbm(N, x * 0.012 + p * 31, y * 0.4, 4),
        k = 0.82 + s * 0.3,
        gap = e < 0.035 || e > 0.965 ? 0.35 : 1;
      const c = mixc(a, b, clamp((g - 0.3) * 1.8));
      return [c[0]! * k * gap, c[1]! * k * gap, c[2]! * k * gap];
    },
    o,
  );

/* ---------- the evening */
function evening(c: Ctx, o: { wheel?: V3; lit?: number; late?: number } = {}) {
  const s = c.scene;
  dome(
    s,
    paint(1536, 768, (x, y) => {
      const h = (1 - y / 768 - 0.5) * 2,
        u = Math.abs(x / 1536 - 0.75) * 4; // the sun sits at u = .75 (−z), slightly right
      const hh = clamp(h),
        base =
          hh < 0.09
            ? mixc([255, 186, 112], [250, 132, 104], hh / 0.09)
            : hh < 0.26
              ? mixc([250, 132, 104], [150, 84, 142], (hh - 0.09) / 0.17)
              : mixc([150, 84, 142], [34, 38, 96], clamp((hh - 0.26) / 0.42));
      const cl = fbm(N, x / 120, y / 15, 5),
        m = smooth(0.48, 0.7, cl) * Math.exp(-((hh - 0.2) ** 2) * 22),
        lit = mixc([255, 164, 118], [104, 62, 124], clamp(hh * 3));
      const sunk = Math.exp(-(u * u) * 9 - hh * hh * 46);
      const q = mixc(base, lit, m * 0.75);
      return h < 0
        ? [70, 56, 92]
        : [
            Math.min(255, q[0]! + sunk * 90),
            Math.min(255, q[1]! + sunk * 70),
            Math.min(255, q[2]! + sunk * 30),
          ];
    }),
    700,
    Math.PI * 1.0,
  );
  envFrom(
    c.host,
    "#4a4f9e",
    "#ff9f74",
    "#5a4a58",
    [
      { dir: [0.35, 0.16, -1], size: 7, color: "#ffc07a", power: 20 },
      { dir: [-0.7, 0.9, 0.6], size: 12, color: "#c7ccff", power: 3.6 },
    ],
    0.72,
  );
  s.add(new T.HemisphereLight("#a9b2ff", "#6a4a58", 0.75));
  sun(s, "#ffd0a0", 3.1, [-7.5, 9, 3.2], [0, 0, -3.4], 9, { radius: 4, bias: -0.0002 });
  const f = new T.DirectionalLight("#ff9a66", 1.5);
  f.position.set(5, 3, -12);
  s.add(f);
  s.fog = new T.Fog("#b77f86", 40, 420);
  // the sea: long low swell, the sunset laid across it
  const bt = paint(
    512,
    512,
    (x, y) => {
      const p = (X: number, Y: number) => fbm(N, X / 26, Y / 12, 4);
      const u = x / 512;
      const v = lerp(p(x, y), p(x - 512, y), u);
      return [v * 255, v * 255, v * 255];
    },
    { linear: true, repeat: [60, 60] },
  );
  const sea = mesh(
    new T.PlaneGeometry(1400, 1400),
    new T.MeshPhysicalMaterial({
      color: "#27406f",
      roughness: 0.2,
      metalness: 0.1,
      bumpMap: bt,
      bumpScale: 7,
      envMapIntensity: 1.15,
      clearcoat: 0.4,
      clearcoatRoughness: 0.12,
    }),
    [0, -3.2, -300],
    { cast: false },
  );
  sea.rotation.x = -Math.PI / 2;
  s.add(sea);
  const gl = new T.Mesh(
    new T.PlaneGeometry(26, 260),
    new T.MeshBasicMaterial({
      map: tex(128, 512, (g) => {
        const q = rng(8);
        for (let i = 0; i < 1500; i++) {
          const y = Math.pow(q(), 0.8) * 512,
            w = 6 + q() * 26 * (0.4 + y / 512),
            x = 64 + (q() + q() - 1) * 46;
          g.fillStyle = `rgba(255,205,150,${0.1 + q() * 0.4})`;
          g.fillRect(x - w / 2, y, w, 1 + q() * 1.6);
        }
      }),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.5,
      fog: false,
    }),
  );
  gl.rotation.x = -Math.PI / 2;
  gl.position.set(26, -3.1, -150);
  s.add(gl);
  // the pier: planks and a rail with lamps and bulbs
  const dt = wood([158, 132, 112], [108, 88, 80], 1024, 1024, 14, { repeat: [3, 4] });
  const deck = mesh(
    new T.BoxGeometry(17, 0.3, 27),
    [0, 1, 2, 3, 4, 5].map(
      () => new T.MeshStandardMaterial({ map: dt, roughness: 0.78, envMapIntensity: 0.55 }),
    ),
    [0, -0.27, -3],
    { cast: false },
  );
  s.add(deck);
  const paintW = mat("#f4ead9", 0.42, 0, { clearcoat: 0.35 }),
    iron = mat("#1d2a4d", 0.35, 0.6);
  const zr = -15.6;
  for (let x = -8.2; x <= 8.21; x += 2.05) {
    s.add(
      rod([x, -0.1, zr], [x, 1.0, zr], 0.06, paintW, 10),
      mesh(new T.SphereGeometry(0.09, 16, 12), paintW, [x, 1.05, zr]),
    );
  }
  for (const y of [0.32, 0.64, 0.95]) s.add(rod([-8.3, y, zr], [8.3, y, zr], 0.03, paintW, 8));
  for (const sx of [-1, 1])
    for (let z = zr; z < 9; z += 2.05) {
      s.add(rod([sx * 8.3, -0.1, z], [sx * 8.3, 1.0, z], 0.06, paintW, 10));
      if (z + 2.05 < 9)
        for (const y of [0.32, 0.64, 0.95])
          s.add(rod([sx * 8.3, y, z], [sx * 8.3, y, z + 2.05], 0.03, paintW, 8));
    }
  const post = (x: number, z: number, h: number) => {
    s.add(
      rod([x, 0, z], [x, h, z], 0.055, iron, 12, 0.04),
      mesh(new T.CylinderGeometry(0.12, 0.16, 0.3, 14), iron, [x, 0.05, z]),
      mesh(
        new T.SphereGeometry(0.2, 24, 18),
        new T.MeshBasicMaterial({ color: new T.Color("#ffe2ae").multiplyScalar(1.5) }),
        [x, h + 0.2, z],
        { cast: false },
      ),
      glow("#ffc47a", 2.1, 0.55, [x, h + 0.2, z]),
    );
    const p = new T.PointLight("#ffbf78", 7, 7, 1.8);
    p.position.set(x * 0.94, h + 0.1, z);
    s.add(p);
  };
  const bulbs = (a: V3, b: V3, n: number, sag: number) => {
    const P: T.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      P.push(
        new T.Vector3(
          lerp(a[0], b[0], t),
          lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * sag,
          lerp(a[2], b[2], t),
        ),
      );
    }
    const cv = new T.CatmullRomCurve3(P);
    s.add(
      mesh(new T.TubeGeometry(cv, 40, 0.012, 5), mat("#131a30", 0.8), undefined, { cast: false }),
    );
    for (let i = 0; i < n; i++) {
      const p = cv.getPointAt((i + 0.5) / n);
      s.add(
        mesh(
          new T.SphereGeometry(0.052, 12, 10),
          new T.MeshBasicMaterial({ color: new T.Color("#ffdf9e").multiplyScalar(1.5) }),
          [p.x, p.y - 0.06, p.z],
          { cast: false },
        ),
        glow("#ffb968", 0.42, 0.5, [p.x, p.y - 0.06, p.z]),
      );
    }
  };
  const Lp: V3[] = [
    [-3.7, 3.1, -9.9],
    [3.7, 3.1, -9.9],
    [-3.4, 3.1, -4.6],
    [3.4, 3.1, -4.6],
  ];
  for (const p of Lp) post(p[0], p[2], p[1]);
  bulbs([-3.7, 3.1, -9.9], [3.7, 3.1, -9.9], 15, 0.7);
  bulbs([-3.7, 3.1, -9.9], [-3.4, 3.1, -4.6], 10, 0.55);
  bulbs([3.7, 3.1, -9.9], [3.4, 3.1, -4.6], 10, 0.55);
  // the big wheel at the pier's end
  const w = o.wheel ?? [-9, 9.5, -46],
    lit = o.lit ?? 1,
    G = new T.Group();
  G.position.set(...w);
  G.rotation.y = 0.42;
  const wm = mat("#e9e4f2", 0.35, 0.4),
    RW = 11;
  for (const z of [-0.7, 0.7]) {
    for (const r of [RW, RW * 0.86])
      G.add(mesh(new T.TorusGeometry(r, 0.09, 8, 72), wm, [0, 0, z], { cast: false }));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      G.add(rod([0, 0, z * 0.5], [Math.cos(a) * RW, Math.sin(a) * RW, z], 0.045, wm, 5));
    }
  }
  const CAB = ["#c8324a", "#2c56b8", "#e2aa3e", "#2a9d8f"];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + 0.1,
      x = Math.cos(a) * RW,
      y = Math.sin(a) * RW;
    const cb = mesh(
      new T.CapsuleGeometry(0.62, 0.55, 6, 16),
      mat(CAB[i % 4]!, 0.35, 0.1, { clearcoat: 0.5 }),
      [x, y - 1.0, 0],
      { cast: false },
    );
    cb.rotation.z = Math.PI / 2;
    G.add(cb, rod([x, y, -0.7], [x, y, 0.7], 0.06, wm, 6));
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 6.283,
      on = i / 64 < lit;
    if (!on) continue;
    const col = i % 2 ? "#ffd486" : "#fff2d6";
    G.add(
      mesh(
        new T.SphereGeometry(0.15, 8, 6),
        new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(1.6), fog: false }),
        [Math.cos(a) * RW, Math.sin(a) * RW, 0.85],
        { cast: false },
      ),
      glow(col, 1.5, 0.5, [Math.cos(a) * RW, Math.sin(a) * RW, 0.9]),
    );
  }
  for (const sx of [-1, 1])
    for (const z of [-1.3, 1.3]) G.add(rod([0, 0, z], [sx * 5.4, -RW - 2.6, z * 1.6], 0.2, wm, 10));
  G.add(
    mesh(new T.CylinderGeometry(0.9, 0.9, 1.8, 28), mat("#e2b04a", 0.3, 0.6), undefined, {
      cast: false,
    }),
  );
  G.children[G.children.length - 1]!.rotation.x = Math.PI / 2;
  s.add(G);
  // its own deck, and a striped hall beside it
  s.add(
    mesh(new T.BoxGeometry(60, 0.6, 16), mat("#7a5344", 0.85), [w[0] + 8, -1.6, w[2]], {
      cast: false,
    }),
  );
  for (const [x, z, h, R0, a, b] of [
    [12, -44, 3.4, 4.4, "#c23a4d", "#f3e8d8"],
    [23, -48, 4.2, 5.2, "#2b4f9e", "#f3e8d8"],
  ] as const) {
    const t = tex(512, 64, (g) => {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? a : b;
        g.fillRect(i * 32, 0, 32, 64);
      }
    });
    s.add(
      mesh(
        new T.CylinderGeometry(R0, R0, h, 32, 1, true),
        mat("#f0e2cf", 0.6),
        [x, h / 2 - 1.3, z],
        { cast: false },
      ),
      mesh(
        new T.ConeGeometry(R0 * 1.18, 3.4, 32, 1),
        new T.MeshStandardMaterial({ map: t, roughness: 0.6 }),
        [x, h + 0.4, z],
        { cast: false },
      ),
      mesh(new T.SphereGeometry(0.3, 12, 10), mat("#e2b04a", 0.3, 0.7), [x, h + 2.2, z], {
        cast: false,
      }),
    );
    for (let i = 0; i < 26; i++) {
      const q = (i / 26) * 6.283;
      s.add(
        glow("#ffcb82", 1.0, 0.7, [
          x + Math.cos(q) * R0 * 1.18,
          h - 1.35,
          z + Math.sin(q) * R0 * 1.18,
        ]),
      );
    }
  }
}

/* ---------- the hole */
type P2 = [number, number];
const turfTex = () =>
  paint(
    1024,
    1024,
    (x, y) => {
      const X = (x / 1024) * 6,
        Z = (y / 1024) * 6,
        st = Math.floor(Z / 0.75) % 2,
        g = N(x * 0.9, y * 0.9) - 0.5,
        h = N(x * 0.45 + 99, y * 0.45) - 0.5,
        f = fbm(N, X * 2.4, Z * 2.4, 3) - 0.45,
        k = 1 + g * 0.3 + h * 0.2 + f * 0.16;
      return [(st ? 66 : 50) * k, (st ? 150 : 128) * k, (st ? 62 : 54) * k];
    },
    { repeat: [1 / 6, 1 / 6] },
  );
const shapeOf = (p: P2[], round = 0.35) => {
  const s = new T.Shape(),
    n = p.length;
  p.forEach((q, i) => {
    const a = p[(i + n - 1) % n]!,
      b = p[(i + 1) % n]!,
      L = (u: P2) => {
        const d = Math.hypot(u[0] - q[0], u[1] - q[1]),
          k = Math.min(round, d / 2) / d;
        return [q[0] + (u[0] - q[0]) * k, -(q[1] + (u[1] - q[1]) * k)] as const;
      };
    const A = L(a),
      B = L(b);
    if (i) s.lineTo(...A);
    else s.moveTo(...A);
    s.quadraticCurveTo(q[0], -q[1], ...B);
  });
  s.closePath();
  return s;
};
const ell = (x: number, z: number, a: number, b: number, rot = 0) => {
  const e = new T.Path();
  e.absellipse(x, -z, a, b, 0, Math.PI * 2, true, -rot);
  return e;
};

interface Hole {
  out: P2[];
  cup: P2;
  holes?: T.Path[];
  flag: string;
}
function course(c: Ctx, h: Hole) {
  const s = c.scene,
    sh = shapeOf(h.out);
  const tt = turfTex(),
    turf = new T.MeshStandardMaterial({ map: tt, roughness: 0.9, envMapIntensity: 0.55 });
  const top = shapeOf(h.out);
  top.holes.push(...(h.holes ?? []), ell(h.cup[0], h.cup[1], 0.105, 0.105));
  const g = mesh(new T.ShapeGeometry(top, 24), turf, [0, 0, 0], { cast: false });
  g.rotation.x = -Math.PI / 2;
  s.add(g);
  const bed = mesh(new T.ShapeGeometry(sh, 24), mat("#2c1c16", 0.95), [0, -0.115, 0], {
    cast: false,
  });
  bed.rotation.x = -Math.PI / 2;
  s.add(bed);
  // the kerb: painted timber with a rounded top and a brass line
  const pts = sh.getSpacedPoints(260).map((p) => new T.Vector3(p.x, 0, -p.y)),
    n = pts.length - 1,
    prof: [number, number][] = [
      [0, -0.12],
      [0, 0.1],
      [0.012, 0.128],
      [0.04, 0.14],
      [0.15, 0.14],
      [0.178, 0.128],
      [0.19, 0.1],
      [0.19, -0.12],
    ];
  const pos: number[] = [],
    ix: number[] = [],
    cen = new T.Vector3();
  const area = pts.reduce((a, p, i) => {
      const q = pts[(i + 1) % n]!;
      return a + p.x * q.z - q.x * p.z;
    }, 0),
    sg = Math.sign(area);
  void cen;
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n]!,
      a = pts[(i + n - 1) % n]!,
      b = pts[(i + 1) % n]!,
      d = b.clone().sub(a).normalize(),
      o = new T.Vector3(d.z, 0, -d.x).multiplyScalar(sg);
    for (const [w, y] of prof) pos.push(p.x + o.x * w, y, p.z + o.z * w);
  }
  const m = prof.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j;
      ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
    }
  const kg = new T.BufferGeometry();
  kg.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  kg.setIndex(ix);
  kg.computeVertexNormals();
  s.add(
    mesh(
      kg,
      mat("#f3e7d2", 0.42, 0, { clearcoat: 0.45, clearcoatRoughness: 0.3, side: T.DoubleSide }),
    ),
  );
  const brass = pts.slice(0, n).map((p, i) => {
    const a = pts[(i + n - 1) % n]!,
      b = pts[(i + 1) % n]!,
      d = b.clone().sub(a).normalize();
    return new T.Vector3(p.x + d.z * sg * 0.095, 0.141, p.z - d.x * sg * 0.095);
  });
  s.add(
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(brass, true), 400, 0.012, 6, true),
      mat("#d9a441", 0.28, 0.85),
    ),
  );
  cup(c, h.cup, h.flag);
}
function cup(c: Ctx, [x, z]: P2, num: string, y = 0) {
  const s = c.scene;
  s.add(
    mesh(
      new T.CylinderGeometry(0.105, 0.1, 0.22, 40, 1, true),
      mat("#e9e2d4", 0.4, 0, { side: T.DoubleSide }),
      [x, y - 0.11, z],
      { cast: false },
    ),
  );
  const bot = mesh(new T.CircleGeometry(0.1, 32), mat("#0a0d14", 0.9), [x, y - 0.2, z], {
    cast: false,
  });
  bot.rotation.x = -Math.PI / 2;
  s.add(bot);
  const rim = mesh(
    new T.TorusGeometry(0.108, 0.009, 10, 48),
    mat("#ffffff", 0.3),
    [x, y + 0.003, z],
    { cast: false },
  );
  rim.rotation.x = Math.PI / 2;
  s.add(rim);
  if (!num) return;
  s.add(
    rod([x, y - 0.18, z], [x, y + 1.32, z], 0.014, mat("#f7f3ea", 0.3), 10),
    mesh(new T.SphereGeometry(0.03, 14, 10), mat("#e2b04a", 0.25, 0.8), [x, y + 1.34, z]),
  );
  const t = tex(256, 176, (g) => {
    g.fillStyle = "#14285f";
    g.fillRect(0, 0, 256, 176);
    g.fillStyle = "#e3b04b";
    g.fillRect(0, 0, 256, 10);
    g.fillRect(0, 166, 256, 10);
    g.font = "800 122px Archivo";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    g.fillText(num, 122, 96);
  });
  const f = new T.PlaneGeometry(0.5, 0.34, 18, 4),
    P = f.getAttribute("position");
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.25;
    P.setXYZ(i, u, P.getY(i) - u * 0.08, Math.sin(u * 9) * 0.045 * (u * 2));
  }
  f.computeVertexNormals();
  s.add(
    mesh(f, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.7 }), [
      x + 0.012,
      y + 1.13,
      z,
    ]),
  );
}
/** Absorbing turf: deep, dark, shaggy. You can see it swallow a ball. */
function plush(s: T.Object3D, x: number, z: number, a: number, b: number, rot = 0) {
  const R = rng(5),
    n = Math.round(24000 * a * b),
    g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.5, 0, 0, 0.5, 0, 0, 0.36, 0.6, 0.12, 0.5, 0, 0, -0.5, 0, 0, 0.36, 0.6, 0.12, -0.5, 0, 0,
        0.36, 0.6, 0.12, 0.1, 1, 0.5,
      ],
      3,
    ),
  );
  g.setAttribute("normal", new T.Float32BufferAttribute(Array(9).fill([0, 0.9, 0.3]).flat(), 3));
  const im = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({
        color: "#fff",
        roughness: 0.75,
        envMapIntensity: 0.5,
        side: T.DoubleSide,
      }),
      n,
    ),
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    C = new T.Color();
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(R()),
      t = R() * 6.283,
      u = Math.cos(t) * r * a,
      v = Math.sin(t) * r * b,
      X = x + u * Math.cos(rot) - v * Math.sin(rot),
      Z = z + u * Math.sin(rot) + v * Math.cos(rot),
      tip = 1 - 0.45 * smooth(0.8, 1, r);
    e.set((R() - 0.5) * 0.5, R() * 6.283, (R() - 0.5) * 0.5);
    im.setMatrixAt(
      i,
      M.compose(
        new T.Vector3(X, 0, Z),
        q.setFromEuler(e),
        new T.Vector3(0.013, (0.055 + R() * 0.05) * tip, 0.05),
      ),
    );
    const k = 0.55 + R() * 0.7;
    im.setColorAt(i, C.setRGB(0.012 * k, 0.17 * k, 0.05 * k));
  }
  im.castShadow = im.receiveShadow = true;
  s.add(im);
  const d = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshStandardMaterial({ color: "#0c4a22", roughness: 1 }),
  );
  d.rotation.set(-Math.PI / 2, 0, -rot);
  d.scale.set(a * 0.98, b * 0.98, 1);
  d.position.set(x, 0.004, z);
  d.receiveShadow = true;
  s.add(d);
}
/** Spring turf: a taut round of turf held off the ground on a ring of steel coils. */
function spring(s: T.Object3D, x: number, z: number, r = 0.46, tilt = 0) {
  const G = new T.Group();
  G.position.set(x, 0, z);
  const dish = mesh(new T.CircleGeometry(r * 1.05, 48), mat("#0a1c14", 0.9), [0, 0.004, 0], {
    cast: false,
  });
  dish.rotation.x = -Math.PI / 2;
  G.add(dish);
  const st = mat("#dfe6f2", 0.2, 0.95),
    H = 0.13;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283,
      P: T.Vector3[] = [];
    for (let j = 0; j <= 60; j++) {
      const t = j / 60,
        b = t * 6.283 * 4.5;
      P.push(
        new T.Vector3(
          Math.cos(a) * r * 0.94 + Math.cos(b) * 0.034,
          t * H,
          Math.sin(a) * r * 0.94 + Math.sin(b) * 0.034,
        ),
      );
    }
    G.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 70, 0.0085, 6), st));
  }
  const pad = new T.Group();
  pad.position.y = H + 0.012;
  pad.rotation.x = tilt;
  const prof = [
    [0.0001, 0.05],
    [r * 0.5, 0.044],
    [r * 0.85, 0.024],
    [r * 0.99, 0.004],
    [r * 0.99, -0.016],
    [0.0001, -0.016],
  ]
    .map(([u, v]) => new T.Vector2(u, v))
    .reverse();
  const tt = paint(512, 512, (px, py) => {
    const g = N(px * 0.9, py * 0.9) - 0.5,
      ring = 0.5 + 0.5 * Math.sin((py / 512) * 26);
    return [
      lerp(120, 156, ring) * (1 + g * 0.2),
      lerp(205, 226, ring) * (1 + g * 0.2),
      lerp(70, 92, ring) * (1 + g * 0.2),
    ];
  });
  pad.add(
    mesh(
      new T.LatheGeometry(prof, 56),
      new T.MeshStandardMaterial({ map: tt, roughness: 0.6, envMapIntensity: 0.6 }),
    ),
  );
  const rim = mesh(
    new T.TorusGeometry(r * 0.99, 0.024, 12, 64),
    mat("#f7f3ea", 0.3, 0, { clearcoat: 0.6 }),
    [0, 0, 0],
  );
  rim.rotation.x = Math.PI / 2;
  pad.add(rim);
  G.add(pad);
  s.add(G);
}
/** A bank: turf swept up into a curved wall with a painted lip. */
function bank(
  s: T.Object3D,
  x: number,
  z: number,
  r: number,
  a0: number,
  a1: number,
  h = 0.42,
  w = 0.62,
) {
  const A = 48,
    B = 12,
    p: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    lip: T.Vector3[] = [],
    tt = turfTex();
  tt.repeat.set(1, 1);
  for (let i = 0; i <= A; i++) {
    const a = lerp(a0, a1, i / A),
      e = smooth(0, 0.16, i / A) * smooth(1, 0.84, i / A);
    for (let j = 0; j <= B; j++) {
      const t = j / B,
        R = r - w + w * t,
        y = h * e * t * t;
      p.push(x + Math.cos(a) * R, y + 0.003, z + Math.sin(a) * R);
      uv.push((a * r) / 2.2, t * 0.42 + 0.05);
      if (j === B)
        lip.push(
          new T.Vector3(x + Math.cos(a) * (R + 0.02), y + 0.01, z + Math.sin(a) * (R + 0.02)),
        );
    }
  }
  for (let i = 0; i < A; i++)
    for (let j = 0; j < B; j++) {
      const a = i * (B + 1) + j;
      ix.push(a, a + B + 1, a + 1, a + 1, a + B + 1, a + B + 2);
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
        map: tt,
        roughness: 0.9,
        side: T.DoubleSide,
        envMapIntensity: 0.6,
      }),
    ),
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(lip), 90, 0.036, 10),
      mat("#f3e7d2", 0.4, 0, { clearcoat: 0.45 }),
    ),
  );
  // the timber skirt behind it
  const q: number[] = [],
    jx: number[] = [];
  lip.forEach((v, i) => {
    q.push(v.x, v.y, v.z, v.x, 0, v.z);
    if (i) {
      const a = i * 2;
      jx.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  });
  const k = new T.BufferGeometry();
  k.setAttribute("position", new T.Float32BufferAttribute(q, 3));
  k.setIndex(jx);
  k.computeVertexNormals();
  s.add(mesh(k, mat("#c99a63", 0.6, 0, { side: T.DoubleSide })));
}
function sand(s: T.Object3D, x: number, z: number, a: number, b: number, rot = 0) {
  const t = paint(512, 512, (px, py) => {
    const X = (px / 512) * 2 - 1,
      Y = (py / 512) * 2 - 1,
      g = N(px * 0.8, py * 0.8) - 0.5,
      d = N(X * 2.2 + 9, Y * 2.2) * 5,
      rk = Math.sin(Y * 34 + d * 2.6 + X * 5) * 0.5 + 0.5,
      k = 0.84 + rk * 0.2 + g * 0.16;
    return [246 * k, 214 * k, 160 * k];
  });
  const A = 64,
    B = 14,
    p: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= B; j++)
    for (let i = 0; i <= A; i++) {
      const r = j / B,
        q = (i / A) * 6.283,
        u = Math.cos(q) * r * a,
        v = Math.sin(q) * r * b;
      p.push(
        x + u * Math.cos(rot) - v * Math.sin(rot),
        -0.1 * (1 - r * r) + 0.0,
        z + u * Math.sin(rot) + v * Math.cos(rot),
      );
      uv.push(0.5 + (Math.cos(q) * r) / 2, 0.5 + (Math.sin(q) * r) / 2);
    }
  for (let j = 0; j < B; j++)
    for (let i = 0; i < A; i++) {
      const q = j * (A + 1) + i;
      ix.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1);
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
        map: t,
        roughness: 0.96,
        side: T.DoubleSide,
        bumpMap: t,
        bumpScale: 2,
        envMapIntensity: 0.6,
      }),
      undefined,
      { cast: false },
    ),
  );
  const e = new T.EllipseCurve(0, 0, a, b, 0, 6.2832)
    .getPoints(80)
    .map(
      (v) =>
        new T.Vector3(
          x + v.x * Math.cos(rot) - v.y * Math.sin(rot),
          0.004,
          z + v.x * Math.sin(rot) + v.y * Math.cos(rot),
        ),
    );
  s.add(
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(e, true), 120, 0.02, 8, true),
      mat("#3f8f3c", 0.9),
    ),
  );
}
function water(s: T.Object3D, x: number, z: number, w: number, d: number) {
  const b = paint(
    512,
    256,
    (px, py) => {
      const v = fbm(N, px / 34, py / 22, 4) * 255;
      return [v, v, v];
    },
    { linear: true },
  );
  const m = mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshPhysicalMaterial({
      color: "#1c6f9e",
      roughness: 0.07,
      metalness: 0.15,
      bumpMap: b,
      bumpScale: 5,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.3,
    }),
    [x, -0.055, z],
    { cast: false },
  );
  m.rotation.x = -Math.PI / 2;
  s.add(m);
  const st = mat("#d8cbb8", 0.7);
  for (const q of [-1, 1]) {
    s.add(mesh(new T.BoxGeometry(w, 0.12, 0.05), st, [x, -0.055, z + q * (d / 2 + 0.02)]));
  }
}
function pool(s: T.Object3D, x: number, z: number, a: number, b: number) {
  const t = paint(
    512,
    512,
    (px, py) => {
      const v = fbm(N, px / 34, py / 24, 4) * 255;
      return [v, v, v];
    },
    { linear: true },
  );
  const m = mesh(
    new T.CircleGeometry(1, 64),
    new T.MeshPhysicalMaterial({
      color: "#1c6f9e",
      roughness: 0.07,
      metalness: 0.15,
      bumpMap: t,
      bumpScale: 5,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.3,
    }),
    [x, -0.05, z],
    { cast: false },
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(a, b, 1);
  s.add(m);
  const R = rng(3),
    st = [mat("#d9cdbd", 0.75), mat("#c3b4a6", 0.8), mat("#e6dccd", 0.7)],
    n = Math.round(9 * (a + b));
  for (let i = 0; i < n; i++) {
    const q = (i / n) * 6.283,
      k = mesh(new T.SphereGeometry(0.1, 14, 10), st[i % 3]!, [
        x + Math.cos(q) * (a + 0.02),
        0.0,
        z + Math.sin(q) * (b + 0.02),
      ]);
    k.scale.set(1.12 + R() * 0.2, 0.62 + R() * 0.2, 0.85);
    k.rotation.y = -q + 1.57;
    s.add(k);
  }
}
function bridge(s: T.Object3D, x: number, z: number, w: number, d: number) {
  const t = wood([214, 160, 104], [160, 110, 72], 512, 512, 9),
    P: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    M = 16,
    y = (u: number) => 0.012 + 0.11 * Math.sin(Math.PI * u);
  for (let i = 0; i <= M; i++) {
    const u = i / M;
    P.push(x - w / 2, y(u), z + d / 2 - d * u, x + w / 2, y(u), z + d / 2 - d * u);
    uv.push(0, u, 1, u);
    if (i) {
      const a = i * 2;
      ix.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  s.add(mesh(g, new T.MeshStandardMaterial({ map: t, roughness: 0.65, side: T.DoubleSide })));
  const wh = mat("#f3e7d2", 0.4, 0, { clearcoat: 0.4 });
  for (const q of [-1, 1]) {
    const X = x + (q * w) / 2,
      L: T.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      L.push(new T.Vector3(X, y(u) + 0.24, z + d / 2 - d * u));
      if (i % 5 === 0)
        s.add(
          rod([X, y(u), z + d / 2 - d * u], [X, y(u) + 0.27, z + d / 2 - d * u], 0.022, wh, 10),
        );
    }
    s.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(L), 24, 0.02, 8), wh));
  }
}
/** The windmill, today's landmark, rebuilt as a pier kiosk: striped hall, copper cap, lattice sails with bulbs. */
function windmill(s: T.Object3D, x: number, z: number, turn = 0.35, k = 1) {
  const G = new T.Group();
  G.position.set(x, 0, z);
  G.scale.setScalar(k);
  const cream = mat("#f6ecd9", 0.5, 0, { clearcoat: 0.25 }),
    red = mat("#c0344a", 0.45, 0, { clearcoat: 0.35 }),
    brass = mat("#dba743", 0.26, 0.85),
    dark = mat("#0d0f18", 0.9);
  const tw = tex(1024, 256, (g) => {
    for (let i = 0; i < 24; i++) {
      g.fillStyle = i % 2 ? "#c0344a" : "#f6ecd9";
      g.fillRect((i * 1024) / 24, 0, 1024 / 24 + 1, 256);
    }
  });
  const body = mesh(
    new T.CylinderGeometry(0.46, 0.74, 1.5, 48, 1),
    new T.MeshPhysicalMaterial({ map: tw, roughness: 0.5, clearcoat: 0.25 }),
    [0, 1.15, 0],
  );
  G.add(body);
  // plinth with the tunnel through it
  const sh = new T.Shape();
  sh.moveTo(-0.98, 0);
  sh.lineTo(-0.27, 0);
  sh.lineTo(-0.27, 0.2);
  sh.absarc(0, 0.2, 0.27, Math.PI, 0, true);
  sh.lineTo(0.27, 0);
  sh.lineTo(0.98, 0);
  sh.lineTo(0.98, 0.52);
  sh.lineTo(-0.98, 0.52);
  sh.closePath();
  const pl = mesh(
    new T.ExtrudeGeometry(sh, {
      depth: 1.5,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 3,
      curveSegments: 24,
    }),
    cream,
    [0, 0, -0.75],
  );
  G.add(pl);
  const arch = mesh(new T.TorusGeometry(0.29, 0.03, 10, 32, Math.PI), brass, [0, 0.2, 0.79]);
  G.add(
    arch,
    rod([-0.29, 0, 0.79], [-0.29, 0.2, 0.79], 0.03, brass),
    rod([0.29, 0, 0.79], [0.29, 0.2, 0.79], 0.03, brass),
  );
  G.add(mesh(new T.BoxGeometry(0.5, 0.4, 0.02), dark, [0, 0.2, -0.3], { cast: false }));
  for (const q of [
    [2.14, 0.06, 1.68, 0.53],
    [2.14, 0.05, 1.68, 0.02],
  ] as const)
    if (q[3] > 0.1) G.add(mesh(new T.BoxGeometry(q[0], q[1], q[2]), red, [0, q[3] + 0.03, 0]));
  G.add(mesh(new T.TorusGeometry(0.75, 0.03, 10, 60), brass, [0, 0.6, 0]));
  G.children[G.children.length - 1]!.rotation.x = Math.PI / 2;
  const cap = mesh(
    new T.LatheGeometry(
      [
        [0.0001, 0.62],
        [0.12, 0.56],
        [0.3, 0.36],
        [0.46, 0.12],
        [0.56, 0],
        [0.5, -0.02],
      ].map(([a, b]) => new T.Vector2(a, b)),
      48,
    ),
    mat("#2f8f86", 0.36, 0.35, { clearcoat: 0.4 }),
    [0, 1.9, 0],
  );
  G.add(cap, mesh(new T.SphereGeometry(0.055, 16, 12), brass, [0, 2.55, 0]));
  const win = new T.MeshBasicMaterial({ color: new T.Color("#ffcf87").multiplyScalar(1.4) });
  for (const a of [-0.55, 0.55]) {
    const w = mesh(
      new T.CircleGeometry(0.09, 24),
      win,
      [Math.sin(a) * 0.62, 1.1, Math.cos(a) * 0.62],
      { cast: false },
    );
    w.lookAt(
      new T.Vector3(...G.position.toArray()).add(
        new T.Vector3(Math.sin(a) * 3, 1.1, Math.cos(a) * 3),
      ),
    );
    w.rotation.set(0, a, 0);
    G.add(w);
    const r = mesh(new T.TorusGeometry(0.095, 0.014, 8, 28), brass, [
      Math.sin(a) * 0.62,
      1.1,
      Math.cos(a) * 0.62,
    ]);
    r.rotation.y = a;
    G.add(r);
  }
  const S = new T.Group();
  S.position.set(0, 1.78, 0.72);
  S.rotation.z = turn;
  const hub = mesh(new T.CylinderGeometry(0.1, 0.1, 0.16, 24), brass);
  hub.rotation.x = Math.PI / 2;
  S.add(hub, rod([0, 0, 0], [0, 0, -0.5], 0.05, brass));
  for (let i = 0; i < 4; i++) {
    const g = new T.Group();
    g.rotation.z = (i * Math.PI) / 2;
    g.add(rod([0, 0, 0], [0, 1.32, 0], 0.026, cream, 8, 0.018));
    for (let j = 0; j < 9; j++)
      g.add(mesh(new T.BoxGeometry(0.28, 0.016, 0.014), cream, [0.15, 0.28 + j * 0.125, 0]));
    for (const u of [0.01, 0.15, 0.29])
      g.add(mesh(new T.BoxGeometry(0.016, 1.03, 0.014), cream, [u, 0.79, 0]));
    const cl = mesh(
      new T.PlaneGeometry(0.13, 1.0),
      new T.MeshStandardMaterial({
        color: i % 2 ? "#c0344a" : "#2b4f9e",
        side: T.DoubleSide,
        roughness: 0.8,
      }),
      [0.225, 0.79, -0.005],
    );
    g.add(cl);
    for (let j = 0; j < 5; j++)
      g.add(
        mesh(
          new T.SphereGeometry(0.022, 10, 8),
          new T.MeshBasicMaterial({ color: new T.Color("#ffe0a6").multiplyScalar(1.5) }),
          [0, 0.35 + j * 0.24, 0.03],
          { cast: false },
        ),
        glow("#ffbf70", 0.2, 0.6, [0, 0.35 + j * 0.24, 0.05]),
      );
    S.add(g);
  }
  G.add(S);
  s.add(G);
}
/** The loop: a ribbon of turf thrown right over, its track shifted sideways so the ball leaves beside where it came in. */
function loop(s: T.Object3D, x: number, z: number, r = 0.82, w = 0.36) {
  const A = 120,
    p: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    e1: T.Vector3[] = [],
    e2: T.Vector3[] = [],
    tt = turfTex();
  tt.repeat.set(1, 1);
  const at = (t: number) => {
    const a = t * Math.PI * 2;
    return new T.Vector3(
      x + lerp(-w * 0.62, w * 0.62, smooth(0.08, 0.92, t)),
      r - Math.cos(a) * r + 0.01,
      z - Math.sin(a) * r,
    );
  };
  for (let i = 0; i <= A; i++) {
    const t = i / A,
      c = at(t);
    p.push(c.x - w / 2, c.y, c.z, c.x + w / 2, c.y, c.z);
    uv.push(0.1, t * 3, 0.4, t * 3);
    e1.push(new T.Vector3(c.x - w / 2, c.y, c.z));
    e2.push(new T.Vector3(c.x + w / 2, c.y, c.z));
    if (i) {
      const a = i * 2;
      ix.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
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
        map: tt,
        roughness: 0.85,
        side: T.DoubleSide,
        envMapIntensity: 0.6,
      }),
    ),
  );
  const cr = mat("#f3e7d2", 0.36, 0, { clearcoat: 0.5 }),
    red = mat("#c0344a", 0.4, 0, { clearcoat: 0.4 });
  for (const e of [e1, e2])
    s.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(e), 200, 0.032, 10), cr));
  for (let i = 6; i < A - 4; i += 6) {
    const t = i / A,
      c = at(t),
      a = t * Math.PI * 2,
      o = new T.Vector3(0, -Math.cos(a), -Math.sin(a)).multiplyScalar(0.03);
    s.add(
      mesh(new T.BoxGeometry(w + 0.12, 0.03, 0.05), i % 12 ? red : cr, [
        c.x + o.x,
        c.y + o.y,
        c.z + o.z,
      ]),
    );
    s.children[s.children.length - 1]!.rotation.x = a;
    if (i % 12 === 0)
      for (const q of [-1, 1])
        s.add(glow("#ffc27a", 0.24, 0.7, [c.x + q * (w / 2 + 0.05), c.y, c.z]));
  }
  for (const q of [-1, 1]) {
    s.add(
      rod([x + q * 0.55, 0, z - 0.55], [x + q * 0.3, r * 2 + 0.02, z], 0.035, cr, 10),
      rod([x + q * 0.55, 0, z + 0.55], [x + q * 0.3, r * 2 + 0.02, z], 0.035, cr, 10),
    );
  }
}
export function ball(at: V3, r = 0.062, clean?: T.Texture): T.Mesh {
  const t = paint(
    512,
    256,
    (x, y) => {
      const row = Math.floor(y / 11),
        k = x + ((row & 1) * 8) / Math.max(0.2, Math.sin((((row + 0.5) * 11) / 256) * Math.PI)),
        st = 16 / Math.max(0.2, Math.sin((((row + 0.5) * 11) / 256) * Math.PI)),
        d = Math.hypot((k % st) - st / 2, 0) * Math.sin((((row + 0.5) * 11) / 256) * Math.PI),
        e = Math.hypot(d, (y % 11) - 5.5);
      return Array(3).fill(e < 4 ? 120 + e * 20 : 220) as number[];
    },
    { linear: true },
  );
  return mesh(
    new T.SphereGeometry(r, 40, 28),
    mat("#fdfdfb", 0.25, 0, {
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      bumpMap: t,
      bumpScale: 1.2,
      // up close the ball is white first and sunset second: its own soft light, and a paint that answers the orange sun
      ...(clean
        ? {
            envMap: clean,
            envMapIntensity: 0.9,
            color: new T.Color(0.86, 0.95, 1.0),
            clearcoat: 0.7,
          }
        : {}),
    }),
    at,
  );
}
async function captain(c: Ctx, name: string, at: V3, yaw: number, s = 1) {
  const o = await glb(name);
  put(c.scene, o, at, yaw, s);
  c.scene.add(contact([at[0], 0.012, at[2]], 0.95 * s, 0.85 * s, 0.6));
  dressMat(o, "jz_visor", (m) => {
    m.emissive = new T.Color("#0fb9e6");
    m.emissiveIntensity = 0.35;
    m.roughness = 0.08;
    m.clearcoat = 1;
  });
  dressMat(o, "jz_shell", (m) => {
    m.clearcoat = 1;
    m.clearcoatRoughness = 0.12;
    m.roughness = 0.28;
  });
  dressMat(o, "jz_cape", (m) => {
    m.side = T.DoubleSide;
    m.roughness = 0.55;
    m.sheen = 0.5;
    m.sheenColor = new T.Color("#ffd98a");
  });
  return o;
}
/** Power, at the ball: a ring on the turf that fills as you pull back, with a notch where the shot will go. */
function power(c: Ctx, at: V3, dir: number, p: number, r = 0.25) {
  const s = c.scene,
    y = at[1] + 0.016,
    W = 0.05,
    arc = (a: number, b: number, col: string, op: number, w = W, R = r) => {
      const m = new T.Mesh(
        new T.RingGeometry(R - w / 2, R + w / 2, 64, 1, Math.min(a, b), Math.abs(b - a)),
        new T.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: op,
          depthWrite: false,
          fog: false,
          side: T.DoubleSide,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(at[0], y, at[2]);
      m.renderOrder = 5;
      s.add(m);
    };
  const top = Math.PI / 2 - dir,
    span = Math.PI * 0.86; // both arms grow from behind the ball toward the notch
  arc(top - Math.PI, top + Math.PI, "#04060C", 0.3, W + 0.022);
  arc(top - span, top + span, "#ffffff", 0.24);
  const hot = p > 0.85 ? "#ff7a4a" : p > 0.55 ? "#ffd166" : "#ffffff";
  arc(top + Math.PI - span * p, top + Math.PI + span * p, hot, 1);
  const tri = new T.Mesh(
    new T.ShapeGeometry(
      new T.Shape([
        new T.Vector2(-0.095, r + 0.05),
        new T.Vector2(0.095, r + 0.05),
        new T.Vector2(0, r + 0.24),
      ]),
    ),
    new T.MeshBasicMaterial({
      color: "#ffffff",
      fog: false,
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
    }),
  );
  tri.rotation.set(-Math.PI / 2, 0, -dir);
  tri.position.set(at[0], y + 0.001, at[2]);
  tri.renderOrder = 6;
  s.add(tri);
}
let lampT: T.CanvasTexture | null = null;
const lampTex = () =>
  (lampT ??= tex(512, 256, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 256);
    q.addColorStop(0, "#d9702a");
    q.addColorStop(0.3, "#ffb347");
    q.addColorStop(0.55, "#ffe2a0");
    q.addColorStop(0.75, "#ffb347");
    q.addColorStop(1, "#c9601f");
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 11; i++) {
      g.fillStyle = "rgba(150,62,20,.4)";
      g.fillRect(0, 18 + i * 22, 512, 3);
    }
  }));
/** Five lanterns strung over the far end, one lit for each hole finished. */
function lanterns(c: Ctx, n: number, z = -10.2, y = 3.2, k = 1, x0 = 0, gap = 1.12) {
  const s = c.scene;
  for (let i = 0; i < 5; i++) {
    const x = x0 + (i - 2) * gap,
      yy = y - 0.62 + Math.abs(i - 2) * 0.16,
      on = i < n;
    const L = mesh(
      new T.SphereGeometry(0.25 * k, 28, 18),
      on
        ? new T.MeshBasicMaterial({
            map: lampTex(),
            color: new T.Color(1.25, 1.25, 1.25),
            fog: false,
          })
        : new T.MeshStandardMaterial({
            color: "#d9c3b4",
            emissive: "#5a3f4a",
            emissiveIntensity: 0.35,
            roughness: 0.8,
          }),
      [x, yy, z],
      { cast: false },
    );
    L.scale.y = 1.12;
    s.add(L);
    for (const q of [-1, 1])
      s.add(
        mesh(
          new T.CylinderGeometry(0.09 * k, 0.09 * k, 0.05, 16),
          mat("#d9a441", 0.3, 0.8),
          [x, yy + q * 0.28 * k, z],
          { cast: false },
        ),
      );
    if (on) s.add(glow("#ffa53a", 1.7 * k, 0.6, [x, yy, z + 0.1]));
  }
}
/** Strokes left to meet the target: small inlaid lamps on the tee's own kerb. */
function strokes(c: Ctx, left: number, of: number, z: number, x = 0) {
  for (let i = 0; i < of; i++) {
    const X = x + (i - (of - 1) / 2) * 0.17,
      on = i < left;
    const m = mesh(
      new T.CylinderGeometry(0.043, 0.043, 0.02, 20),
      on
        ? new T.MeshBasicMaterial({ color: new T.Color("#ffe6b0").multiplyScalar(1.4) })
        : mat("#4a3b34", 0.6),
      [X, 0.148, z],
      { cast: false },
    );
    c.scene.add(m);
    if (on) c.scene.add(glow("#ffc880", 0.26, 0.5, [X, 0.17, z]));
  }
}
/** Putt and Chip: a pair of fairground signs, arched, framed in brass and edged with bulbs. The chosen one is switched on. */
const SIGN = { w: 80, h: 54 };
const PLATE =
  "M9 52.5Q1.500 52.500 1.500 45V23Q1.500 15.500 9 14.500Q24 12.500 29 5.500Q33 1.500 40 1.500T51 5.500Q56 12.500 71 14.500Q78.500 15.500 78.500 23V45Q78.500 52.500 71 52.500Z";
function sign(word: string, on: boolean): string {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", PLATE);
  const L = path.getTotalLength(),
    n = 22,
    id = word + (on ? "1" : "0");
  let bulbs = "";
  for (let i = 0; i < n; i++) {
    const p = path.getPointAtLength((i / n) * L),
      x = 40 + (p.x - 40) * 0.915,
      y = 28 + (p.y - 28) * 0.875;
    bulbs += on
      ? `<circle cx="${x}" cy="${y}" r="4.200" fill="url(#h${id})"/><circle cx="${x}" cy="${y}" r="1.900" fill="#fffbe9"/>`
      : `<circle cx="${x}" cy="${y}" r="1.900" fill="#6d5a4c"/><circle cx="${x - 0.5}" cy="${y - 0.6}" r=".600" fill="#c9b59a"/>`;
  }
  return `<svg width="${SIGN.w}" height="${SIGN.h}" viewBox="0 0 80 54" style="display:block;overflow:visible;filter:drop-shadow(0 3px 4px rgb(6 8 20/.5))${on ? " drop-shadow(0 0 9px rgb(255 190 90/.6))" : ""}"><defs>
<linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1">${on ? '<stop stop-color="#fff3cf"/><stop offset=".55" stop-color="#ffd777"/><stop offset="1" stop-color="#f3ab3c"/>' : '<stop stop-color="#2b3a78"/><stop offset=".55" stop-color="#18234f"/><stop offset="1" stop-color="#0e1637"/>'}</linearGradient>
<linearGradient id="g${id}" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#fbe3a4"/><stop offset=".3" stop-color="#cf9336"/><stop offset=".55" stop-color="#8d5a1c"/><stop offset=".8" stop-color="#d9a24a"/><stop offset="1" stop-color="#7a4c17"/></linearGradient>
<radialGradient id="h${id}"><stop stop-color="#fff1c0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc759" stop-opacity=".5"/><stop offset="1" stop-color="#ffb23a" stop-opacity="0"/></radialGradient></defs>
<path d="${PLATE}" fill="#8e1f34" stroke="url(#g${id})" stroke-width="2.200"/>
<path d="${PLATE}" transform="translate(40 28) scale(.8 .72) translate(-40 -28)" fill="url(#f${id})" stroke="url(#g${id})" stroke-width="1.400"/>
${bulbs}
<text x="40" y="37.500" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="17" fill="${on ? "#14204c" : "#d9d3cc"}">${word}</text></svg>`;
}
const btn = (chip: boolean) =>
  `<div class="btns" style="left:10px;bottom:12px">${sign("Putt", !chip)}</div><div class="btns" style="right:10px;bottom:12px">${sign("Chip", chip)}</div>`;

const OUT1: P2[] = [
  [-1.42, 1.3],
  [1.42, 1.3],
  [2.05, -3.6],
  [2.6, -6.6],
  [2.3, -9.1],
  [-2.3, -9.1],
  [-2.6, -6.6],
  [-2.05, -3.6],
];
function teeCam(c: Ctx) {
  const tall = c.size.h / c.size.w > 1.8;
  if (tall) c.cam([0, 5.25, 5.35], [0, 0, -4.15], 52);
  else c.cam([0, 5.4, 5.6], [0, 0, -3.9], 45);
  return tall;
}
function hole1(c: Ctx, done: number) {
  evening(c);
  course(c, {
    out: OUT1,
    cup: [1.0, -7.35],
    flag: "1",
    holes: [
      new T.Path(
        [
          [-1.85, 2.35],
          [1.85, 2.35],
          [1.98, 3.25],
          [-1.98, 3.25],
        ]
          .map(([x, y]) => new T.Vector2(x, y))
          .reverse(),
      ),
      ell(-1.75, -6.7, 0.36, 0.62, -0.1),
    ],
  });
  water(c.scene, 0, -2.8, 4.2, 0.9);
  bridge(c.scene, -0.62, -2.8, 0.86, 1.2);
  spring(c.scene, 0.98, -1.55, 0.42);
  windmill(c.scene, -0.42, -4.95, 0.42, 0.95);
  bank(c.scene, 0.9, -7.3, 1.52, -1.5, 0.75, 0.46, 0.55);
  plush(c.scene, 1.55, -5.35, 0.72, 0.5, 0.25);
  sand(c.scene, -1.75, -6.7, 0.36, 0.62, -0.1);
  lanterns(c, done);
}
/** Hole 3: the loop, the pool and, over the water, the spring turf. */
function hole3(c: Ctx, done: number) {
  evening(c);
  course(c, {
    out: [
      [-0.95, 1.3],
      [1.42, 1.3],
      [2.05, -3.6],
      [2.6, -6.6],
      [2.3, -9.1],
      [-2.3, -9.1],
      [-2.6, -6.6],
      [-2.15, -3.4],
      [-1.55, -0.7],
    ],
    cup: [1.05, -8.0],
    flag: "3",
    holes: [ell(1.0, -3.15, 0.72, 0.52), ell(-1.3, -7.2, 0.42, 0.3, 0.2)],
  });
  const s = c.scene;
  pool(s, 1.0, -3.15, 0.72, 0.52);
  loop(s, 0.16, -5.7, 0.62, 0.34);
  spring(s, 1.35, -5.35, 0.46);
  sand(s, -1.3, -7.2, 0.42, 0.3, 0.2);
  bank(s, -1.0, -7.45, 1.4, 1.9, 4.5, 0.46, 0.55);
  plush(s, 1.75, -6.6, 0.4, 0.5, -0.2);
  lanterns(c, done, -10.2, 3.2, 0.95, 1.75, 0.86);
}
const ahead = (d: number, r: number, side = 0): [number, number] => [
  Math.sin(d) * r + Math.cos(d) * side,
  -Math.cos(d) * r + Math.sin(d) * side,
];
/** The signed strike camera: close behind the ball and low, pitched so the ball stands clear above the buttons. */
const strikeView = (c: Ctx, b: V3, d: number): [V3, V3, number] => {
  const tall = c.size.h / c.size.w > 1.8,
    [bx, bz] = ahead(d, tall ? -1.62 : -1.66),
    [tx, tz] = ahead(d, 4.2);
  return [
    [b[0] + bx, tall ? 0.94 : 0.92, b[2] + bz],
    [b[0] + tx, tall ? -0.3 : -0.42, b[2] + tz],
    tall ? 58 : 50,
  ];
};
const strike = (c: Ctx, b: V3, d: number) => void c.cam(...strikeView(c, b, d));
/** The holes the sweep is drawn on: the tee, the aim, the first club and the cup. */
const SWEEPS = {
  1: {
    hole: hole1,
    done: 0,
    b: [-0.5, 0.074, 0] as V3,
    d: -0.012,
    chip: false,
    power: 0.62,
    par: 4,
    cup: [1.0, -7.35],
  },
  3: {
    hole: hole3,
    done: 2,
    b: [0.42, 0.074, 0.1] as V3,
    d: Math.atan2(1.35 - 0.42, 5.45),
    chip: true,
    power: 0.74,
    par: 3,
    cup: [1.05, -8.0],
  },
} as const;
/** The opening of a hole: a second from above and to one side with everything in it, then down behind the ball.
 *  `t` in seconds: 0 to 1 the slow drift over the hole, 1 to 1.6 the drop, 1.6 settled and ready to play. */
function sweep(c: Ctx, n: 1 | 3, t: number) {
  const q = SWEEPS[n],
    b: V3 = [...q.b],
    tall = c.size.h / c.size.w > 1.8,
    low = strikeView(c, b, q.d),
    k = smooth(1, 1.6, t),
    f = clamp(t),
    // the drift: from high on the player's right, round towards the tee
    eye0: V3 = tall
      ? [lerp(1.7, 0.95, f), lerp(7.6, 6.7, f), lerp(5.3, 5.6, f)]
      : [lerp(1.8, 1.0, f), lerp(7.2, 6.4, f), lerp(5.2, 5.5, f)],
    at0: V3 = [lerp(-0.22, -0.12, f), 0, tall ? -3.6 : -3.55],
    mix = (a: V3, e: V3, w: number): V3 => [
      lerp(a[0], e[0], w),
      lerp(a[1], e[1], w),
      lerp(a[2], e[2], w),
    ];
  c.cam(mix(eye0, low[0], k), mix(at0, low[1], k), lerp(tall ? 60 : 50.5, low[2], k));
  q.hole(c, q.done);
  ballAt(c, b);
  if (t >= 1.6) {
    pile(c, b, q.d);
    power(c, [b[0], 0.01, b[2]], q.d, q.power, 0.23);
    aimLine(c, b, q.d, q.chip);
    club(c, b, q.d, q.chip ? 0.48 : 0.46, q.par, q.par, q.chip);
    c.hud.innerHTML = btn(q.chip) + mapBtn();
    return;
  }
  // ball and cup each hold a soft light while the camera is up, and let it go as it comes down
  const g = 1 - k;
  c.scene.add(
    glow("#ffffff", 0.75, 0.4 * g, [b[0], 0.12, b[2]]),
    glow("#fff3c4", 1.0, 0.75 * g, [q.cup[0], 0.1, q.cup[1]]),
  );
}
/** The cut pile, blade by blade, where the camera is close enough to see it. */
function pile(c: Ctx, b: V3, d: number) {
  const R = rng(21),
    n = 34000,
    g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.5, 0, 0, 0.5, 0, 0, 0.1, 1, 0.4, 0.5, 0, 0, -0.5, 0, 0, 0.1, 1, 0.4],
      3,
    ),
  ); // both faces, both lit from above
  g.setAttribute("normal", new T.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const im = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({ color: "#fff", roughness: 0.9, envMapIntensity: 0.55 }),
      n,
    ),
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    C = new T.Color();
  for (let i = 0; i < n; i++) {
    const r = -0.95 + 3.6 * Math.pow(R(), 1.5),
      w = 0.34 + (r + 0.95) * 0.32,
      [x, z] = ahead(d, r, (R() * 2 - 1) * w),
      X = b[0] + x,
      Z = b[2] + z,
      st = Math.floor(Z / 0.75) & 1,
      k = lerp(1, 0.86 + R() * 0.4, smooth(2.7, 1.2, r));
    e.set((R() - 0.5) * 0.7, R() * 6.283, (R() - 0.5) * 0.7);
    im.setMatrixAt(
      i,
      M.compose(
        new T.Vector3(X, 0, Z),
        q.setFromEuler(e),
        new T.Vector3(0.0042, (0.007 + R() * 0.009) * smooth(2.65, 1.4, r) + 0.001, 0.012),
      ),
    );
    im.setColorAt(
      i,
      C.setRGB((st ? 0.05 : 0.072) * k, (st ? 0.29 : 0.385) * k, (st ? 0.05 : 0.062) * k),
    );
  }
  im.receiveShadow = true;
  c.scene.add(im);
}
/** A small neutral light room with one warm wall, for the two things held right up to the camera: the ball and the club. */
let room: T.Texture | undefined;
function daylight(c: Ctx): T.Texture {
  if (room) return room;
  const was = c.scene.environment,
    k = c.scene.environmentIntensity;
  envFrom(c.host, "#eef1f7", "#b4b7c1", "#5f6672", [
    { dir: [-0.5, 0.8, 0.5], size: 15, color: "#ffffff", power: 2.4 },
    { dir: [0.5, 0.35, -1], size: 9, color: "#ffc79a", power: 3 },
    { dir: [0.9, 0.25, 0.5], size: 5, color: "#1c2030", power: 1 },
  ]);
  room = c.scene.environment!;
  c.scene.environment = was;
  c.scene.environmentIntensity = k;
  return room;
}
/** A machined block: a drawn outline with flat faces, a wall and polished round edges, every normal exact. */
function milled(o: T.Shape, depth: number, r: number): T.BufferGeometry {
  const raw = o.getSpacedPoints(220).slice(0, -1),
    n = raw.length,
    way = T.ShapeUtils.area(raw) > 0 ? 1 : -1,
    P: number[] = [],
    Q: number[] = [],
    U: number[] = [],
    I: number[] = [],
    rows: [number, number, number, number][] = []; // how far out, how high, the normal's two parts
  for (let k = 0; k <= 6; k++) {
    const a = ((1 - k / 6) * Math.PI) / 2;
    rows.push([Math.cos(a) * r, -Math.sin(a) * r, Math.cos(a), -Math.sin(a)]);
  }
  for (let k = 0; k <= 6; k++) {
    const a = ((k / 6) * Math.PI) / 2;
    rows.push([Math.cos(a) * r, depth + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
  }
  for (const [out, z, c, d] of rows)
    for (let i = 0; i <= n; i++) {
      const p = raw[i % n]!,
        e = raw[(i + 1) % n]!.clone()
          .sub(raw[(i + n - 1) % n]!)
          .normalize(),
        x = e.y * way,
        y = -e.x * way;
      P.push(p.x + x * out, p.y + y * out, z);
      Q.push(x * c, y * c, d);
      U.push(p.x, z);
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      if (way > 0) I.push(a, a + 1, b, a + 1, b + 1, b);
      else I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  for (const [z, up] of [
    [-r, -1],
    [depth + r, 1],
  ] as const) {
    const at = P.length / 3;
    for (const p of raw) {
      P.push(p.x, p.y, z);
      Q.push(0, 0, up);
      U.push(p.x, p.y);
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(raw, []) as [number, number, number][])
      if (up * way > 0) I.push(at + a, at + b, at + c);
      else I.push(at + a, at + c, at + b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(Q, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
/** Steel brushed along its length. */
function brushed(c: Ctx, tint: string, rough = 0.34): T.MeshPhysicalMaterial {
  const R = rng(5),
    row = Array.from({ length: 512 }, () => R()),
    t = paint(
      512,
      512,
      (x, y) => {
        const g = N(x / 90, y * 0.9) * 0.55 + row[y]! * 0.45;
        return Array(3).fill(120 + g * 135) as number[];
      },
      { linear: true, repeat: [3, 7] },
    );
  return mat(tint, rough, 1, {
    side: T.DoubleSide,
    roughnessMap: t,
    envMap: daylight(c),
    envMapIntensity: 0.95,
  });
}
/** The club, drawn back from the ball. Its top edge carries the strokes left to par as small lamps. */
function club(c: Ctx, b: V3, d: number, back: number, left: number, of: number, chip = false) {
  const G = new T.Group(),
    head = chip ? brushed(c, "#8f96a3", 0.5) : brushed(c, "#cfd5e0", 0.46),
    dark = mat("#14224e", 0.3, 0.3, { clearcoat: 0.8 }),
    steel = mat("#d5dbe6", 0.13, 1, { envMap: daylight(c), envMapIntensity: 1 }),
    brass = mat("#d9a441", 0.25, 1, { envMap: daylight(c) });
  const [x, z] = ahead(d, c.size.h / c.size.w > 1.8 ? -back : 0.045 - back);
  G.position.set(b[0] + x, 0.03 + (chip ? 0.05 : 0.012), b[2] + z);
  G.rotation.y = -d;
  const W = 0.31;
  let top = 0.056;
  if (chip) {
    // a wedge: a broad face laid back to lift the ball
    const f = new T.Shape();
    f.moveTo(-0.15, 0);
    f.lineTo(0.11, -0.005);
    f.quadraticCurveTo(0.165, 0.0, 0.165, 0.06);
    f.quadraticCurveTo(0.16, 0.145, 0.08, 0.142);
    f.quadraticCurveTo(-0.035, 0.128, -0.13, 0.075);
    f.quadraticCurveTo(-0.16, 0.05, -0.15, 0);
    const face = mesh(milled(f, 0.022, 0.007), head);
    face.receiveShadow = false;
    const g2 = new T.Group();
    g2.add(face);
    for (let i = 0; i < 6; i++)
      g2.add(
        mesh(new T.BoxGeometry(0.17, 0.0035, 0.003), dark, [0.03, 0.022 + i * 0.016, -0.0078], {
          cast: false,
        }),
      );
    g2.rotation.x = 0.82;
    G.add(g2);
    top = 0.075;
  } else {
    const sh = new T.Shape();
    sh.moveTo(-W / 2, -0.035);
    sh.lineTo(W / 2, -0.035);
    sh.lineTo(W / 2, 0.012);
    sh.quadraticCurveTo(W / 2 - 0.01, 0.075, 0, 0.082);
    sh.quadraticCurveTo(-W / 2 + 0.01, 0.075, -W / 2, 0.012);
    sh.closePath();
    const h = mesh(milled(sh, 0.05, 0.008), head, [0, 0.058, 0]);
    h.rotation.x = Math.PI / 2;
    h.receiveShadow = false; // its own shadow would only speckle the chamfer
    G.add(h);
    const ins = mesh(new T.BoxGeometry(W * 0.8, 0.004, 0.03), dark, [0, 0.0665, -0.012], {
      cast: false,
    });
    G.add(ins);
    top = 0.069;
  }
  // the shaft leans away to the player's right hand, clear of the line
  const a: V3 = chip ? [-0.13, 0.05, 0.02] : [0.115, 0.06, 0.03],
    e: V3 = [0.62, 1.02, 0.62];
  if (chip) a[0] = 0.13;
  const at = (t: number): V3 => [lerp(a[0], e[0], t), lerp(a[1], e[1], t), lerp(a[2], e[2], t)];
  G.add(
    rod(a, at(0.075), 0.0115, steel, 24, 0.0095),
    rod(at(0.07), at(0.082), 0.0112, brass, 24),
    rod(at(0.08), at(0.4), 0.0068, steel, 24, 0.0076),
    rod(at(0.262), at(0.274), 0.0125, brass, 24),
  );
  // the grip: black rubber, fattening towards the hands, bound with one long spiral seam
  const g0 = 0.272,
    grip = mat("#15181f", 0.78, 0, { envMap: daylight(c), envMapIntensity: 0.55 }),
    axis = new T.Vector3(...at(1)).sub(new T.Vector3(...at(0))).normalize(),
    u = new T.Vector3(0, 1, 0).cross(axis).normalize(),
    v = axis.clone().cross(u),
    seam: T.Vector3[] = [];
  G.add(rod(at(g0), at(1.02), 0.0125, grip, 28, 0.024));
  for (let i = 0; i <= 900; i++) {
    const t = i / 900,
      q = lerp(g0 + 0.004, 1.0, t),
      r = lerp(0.0126, 0.0238, t),
      w = t * Math.PI * 2 * 26;
    seam.push(
      new T.Vector3(...at(q))
        .addScaledVector(u, Math.cos(w) * r)
        .addScaledVector(v, Math.sin(w) * r),
    );
  }
  G.add(
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(seam), 1800, 0.0011, 5),
      mat("#4a515f", 0.7, 0, { envMap: daylight(c), envMapIntensity: 0.6 }),
    ),
  );
  c.scene.add(G);
  // the pips
  for (let i = 0; i < of; i++) {
    const X = (i - (of - 1) / 2) * 0.052,
      on = i < left;
    G.add(
      mesh(
        new T.CylinderGeometry(0.0125, 0.0125, 0.006, 20),
        on
          ? new T.MeshBasicMaterial({ color: new T.Color("#fff0c4").multiplyScalar(1.5) })
          : mat("#050a1c", 0.4),
        chip ? [X * 0.8 + 0.0, 0.123, 0.128] : [X, top, -0.012],
        { cast: false },
      ),
    );
    if (on && !chip) G.add(glow("#ffd27a", 0.075, 0.55, [X, top + 0.012, -0.012]));
  }
  c.scene.add(contact([b[0] + x, 0.012, b[2] + z], 0.42, 0.2, 0.55, d));
}
/** The short aim line: solid, on the felt for a putt, rising off it for a chip, gone within a metre or so. */
function aimLine(c: Ctx, b: V3, d: number, chip: boolean) {
  const P: number[] = [],
    K: number[] = [],
    I: number[] = [],
    n = 40,
    L = chip ? 1.5 : 1.25;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      r = 0.44 + t * L,
      y = chip ? 0.03 + (r - 0.3) * 0.62 - (r - 0.3) ** 2 * 0.12 : 0.02,
      w = lerp(0.021, 0.012, t);
    for (const q of [-1, 1]) {
      const [x, z] = ahead(d, r, q * w);
      P.push(b[0] + x, y, b[2] + z);
      K.push(1, 1, 1, 0.95 * (1 - smooth(0.35, 1, t)));
    }
    if (i) {
      const a = i * 2;
      I.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(K, 4));
  g.setIndex(I);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  m.renderOrder = 7;
  c.scene.add(m);
}
/** One round button: the hole seen from above, or a cross to put it away. */
const mapBtn = (open = false) =>
  `<div class="btns" style="right:12px;top:12px"><div class="b ico ${open ? "on" : ""}">${
    open
      ? '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#06080f" stroke-width="2.6" stroke-linecap="round"><path d="M3 3l12 12M15 3L3 15"/></svg>'
      : '<svg width="32" height="32" viewBox="1 1 24 24" fill="none"><path d="M8.2 23.2C5 21.6 5.6 17 8 14.6s2.2-4.2 2-7C9.800 4.400 12.500 2.300 16 2.800s5.400 4 4.600 7.200-3.600 4-4.200 7-1.600 5.400-4.200 6.300c-1.400.500-2.800.400-4-.100Z" fill="#4fae52"/><path d="M15.200 11.500V4.200l5.600 2.100-5.600 2.200" stroke="#fff" stroke-width="1.700" stroke-linejoin="round" fill="#ffc531"/><circle cx="10" cy="19.400" r="1.900" fill="#fff"/></svg>'
  }</div></div>`;
const ballAt = (c: Ctx, b: V3) =>
  c.scene.add(ball(b, 0.074, daylight(c)), contact([b[0], 0.009, b[2]], 0.19, 0.19, 0.75));
/** A stroke already played: one thin line on the felt. */
const played = (c: Ctx, p: V3[]) => trail(c, p, 0.035, "#ffffff", 0.75);

export const shots: Shot[] = [
  {
    // the whole hole from above, alone, for the first two seconds
    name: "start",
    async run(c) {
      teeCam(c);
      hole1(c, 0);
      ballAt(c, [-0.5, 0.074, 0]);
      c.scene.add(glow("#ffffff", 0.7, 0.35, [-0.5, 0.1, 0]));
    },
  },
  {
    name: "putt",
    async run(c) {
      const b: V3 = [-0.5, 0.074, 0],
        d = -0.012;
      strike(c, b, d);
      hole1(c, 0);
      pile(c, b, d);
      ballAt(c, b);
      power(c, [b[0], 0.01, b[2]], d, 0.62, 0.23);
      aimLine(c, b, d, false);
      club(c, b, d, 0.46, 4, 4);
      c.hud.innerHTML = btn(false) + mapBtn();
    },
  },
  ...([1, 3] as const).flatMap((n) =>
    [0, 1, 1.3, 1.6].map((t, i) => ({
      name: `sweep${n}-${i + 1}`,
      run: async (c: Ctx) => sweep(c, n, t),
    })),
  ),
  {
    name: "chip",
    async run(c) {
      const b: V3 = [0.42, 0.074, 0.1],
        d = Math.atan2(1.35 - 0.42, 5.45);
      strike(c, b, d);
      hole3(c, 2);
      pile(c, b, d);
      ballAt(c, b);
      power(c, [b[0], 0.01, b[2]], d, 0.74, 0.23);
      aimLine(c, b, d, true);
      club(c, b, d, 0.48, 3, 3, true);
      c.hud.innerHTML = btn(true) + mapBtn();
    },
  },
  {
    name: "roll",
    async run(c) {
      const b: V3 = [-0.545, 0.17, -3.02],
        tall = c.size.h / c.size.w > 1.8;
      c.cam([-0.42, 1.5, -0.35], [-0.5, tall ? 0.42 : 0.36, -4.2], tall ? 60 : 52);
      hole1(c, 0);
      played(c, [
        [-0.5, 0.02, -0.6],
        [-0.51, 0.02, -1.4],
        [-0.52, 0.02, -2.1],
        [-0.53, 0.05, -2.35],
        [-0.54, 0.12, -2.7],
        [-0.545, 0.125, -2.95],
      ]);
      c.scene.add(ball(b, 0.074));
      c.hud.innerHTML = mapBtn();
    },
  },
  {
    name: "map",
    async run(c) {
      teeCam(c);
      hole1(c, 0);
      const b: V3 = [1.35, 0.074, -4.35];
      played(c, [
        [0.42, 0.02, 0],
        [0.55, 0.02, -0.5],
        [0.75, 0.02, -1.0],
        [0.98, 0.2, -1.55],
      ]);
      const hop: V3[] = []; // off the spring turf, over the water
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        hop.push([lerp(0.98, b[0], t), 0.2 + 3.6 * t * (1 - t) - 0.15 * t, lerp(-1.55, b[2], t)]);
      }
      played(c, hop);
      ballAt(c, b);
      c.scene.add(glow("#ffffff", 0.7, 0.35, [b[0], 0.1, b[2]]));
      c.hud.innerHTML = mapBtn(true);
    },
  },
  {
    name: "win1",
    async run(c) {
      await green(c, {
        eye: [0.55, 0.4, -6.2],
        at: [-0.16, 0.66, -8.2],
        fov: 49,
        lit: 4,
        num: "5",
        who: ["golf_putt", [-0.78, 0, -8.62], 52],
        ball: [0.02, 0.045, -7.665],
      });
    },
  },
  {
    name: "win2",
    async run(c) {
      await green(c, {
        wide: true,
        eye: [0.35, 0.6, -4.5],
        at: [-0.05, 1.32, -8.3],
        fov: 46,
        lit: 5,
        num: "5",
        who: ["golf_win", [-0.08, 0, -8.05], 8],
        ball: null,
      });
    },
  },
  {
    name: "win3",
    async run(c) {
      await green(c, {
        eye: [1.6, 2.3, -1.9],
        at: [-0.55, 2.0, -9],
        fov: 53,
        lit: 5,
        num: "5",
        flag: true,
        who: ["golf_win", [-0.85, 0, -7.5], 18],
        ball: null,
      });
    },
  },
  {
    name: "loss1",
    async run(c) {
      await green(c, {
        eye: [-0.5, 0.4, -6.1],
        at: [0.12, 0.66, -8.2],
        fov: 49,
        lit: 3,
        num: "4",
        who: ["golf_putt", [0.36, 0, -8.7], -44],
        ball: [0.0, 0.066, -7.4],
      });
    },
  },
  {
    name: "loss2",
    async run(c) {
      await green(c, {
        eye: [-0.5, 0.62, -4.6],
        at: [0.02, 1.02, -8.3],
        fov: 43,
        lit: 3,
        num: "4",
        who: ["golf_slump", [0.28, 0, -8.1], -14],
        ball: [-0.22, 0.066, -7.4],
        cup: [-0.2, -7.62],
      });
    },
  },
  {
    name: "loss3",
    async run(c) {
      await green(c, {
        eye: [-1.5, 2.2, -2.2],
        at: [0.2, 1.8, -9],
        fov: 52,
        lit: 3,
        num: "4",
        flag: true,
        who: ["golf_slump", [-0.72, 0, -7.75], -4],
        ball: [0.05, 0.066, -7.36],
      });
    },
  },
];
/** Beside the last cup, looking out to sea: the finishes. */
async function green(
  c: Ctx,
  o: {
    eye: V3;
    at: V3;
    fov: number;
    wide?: boolean;
    lit: number;
    num: string;
    who: [string, V3, number];
    ball: V3 | null;
    flag?: boolean;
    cup?: P2;
  },
) {
  const tall = c.size.h / c.size.w > 1.8,
    s = c.scene;
  c.cam(
    o.eye,
    [o.at[0], o.at[1] - (tall ? 0 : 0.06), o.at[2]],
    tall ? o.fov : o.fov * (o.eye[1] < 0.5 || o.wide ? 1 : 0.84),
  );
  evening(c, { wheel: o.num === "5" ? [-8.5, 9.8, -46] : [-3.5, 9.8, -48] });
  const cupAt: P2 = o.cup ?? [0.05, -7.6];
  course(c, {
    out: OUT1,
    cup: cupAt,
    flag: o.flag ? o.num : "",
    holes: [ell(1.75, -6.3, 0.36, 0.62, 0.1)],
  });
  sand(s, 1.75, -6.3, 0.36, 0.62, 0.1);
  plush(s, -1.7, -6.4, 0.55, 0.8, 0.2);
  bank(
    s,
    o.num === "5" ? 0.9 : -0.9,
    -7.5,
    1.5,
    o.num === "5" ? -1.3 : 2.5,
    o.num === "5" ? 0.7 : 4.45,
    0.46,
    0.55,
  );
  spring(s, -0.9, -3.4, 0.44);
  lanterns(c, o.lit, -11.5, 4.35, 1.15, o.at[0] - 0.3, 1.05);
  if (o.ball) {
    s.add(ball(o.ball));
    if (o.ball[1] > 0.05) s.add(contact([o.ball[0], 0.008, o.ball[2]], 0.19, 0.19, 0.75));
  }
  // short blades close to the lens, so the green keeps its nap up close
  const R = rng(6),
    n = 34000,
    g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.1, 1, 0.3], 3));
  g.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const im = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.5, side: T.DoubleSide }),
      n,
    ),
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    C = new T.Color();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const t = R(),
      z = lerp(-8.9, o.eye[2] - 0.5, t),
      x = o.at[0] + (R() - 0.5) * 3.4 + (o.eye[0] - o.at[0]) * t;
    if (Math.hypot(x - cupAt[0], z - cupAt[1]) < 0.125 || Math.abs(x) > 1.35) continue;
    e.set(0, (R() - 0.5) * 1.4, 0);
    im.setMatrixAt(
      k,
      M.compose(
        new T.Vector3(x, 0, z),
        q.setFromEuler(e),
        new T.Vector3(0.0055, 0.011 + R() * 0.009, 0.012),
      ),
    );
    const st = Math.floor(z / 0.75 + 200) % 2,
      b = 0.75 + R() * 0.55;
    im.setColorAt(
      k++,
      C.setRGB((st ? 0.055 : 0.032) * b, (st ? 0.3 : 0.21) * b, (st ? 0.048 : 0.036) * b),
    );
  }
  im.count = k;
  im.receiveShadow = true;
  s.add(im);
  await captain(c, ...o.who);
}
