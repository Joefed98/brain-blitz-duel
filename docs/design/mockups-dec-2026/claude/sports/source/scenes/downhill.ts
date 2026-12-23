/** Downhill: a daylight run into the village. Metres; the piste falls away down −z. */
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
import { atlas, crowd, flag, trail, type Fan } from "./crowd";
import { bolt } from "./kits";

const N = noise2(31),
  RED = "#d3202f",
  BLUE = "#1c55c4",
  GOLD = "#e8b04a",
  NAVY = "#14265e";
const FIN = -168,
  HALF = 11;
/* ---------- the hill */
const mid = (z: number) =>
  3.4 * Math.sin(z / 30) * smooth(FIN + 6, FIN + 50, z) * smooth(20, -14, z);
const fall = (z: number) => {
  const e = FIN + 18;
  if (z > e)
    return 0.27 * (z - e) + 0.55 * Math.sin(z / 11) * smooth(8, -10, z) * smooth(e, e + 24, z);
  return -9 * 0.27 * (1 - Math.exp((z - e) / 9));
};
const hill = (x: number, z: number) => {
  const d = Math.abs(x - mid(z)) - HALF - 1.5,
    up = z > FIN + 14 ? smooth(FIN + 14, FIN + 60, z) : 0;
  return (
    fall(z) +
    (d > 0
      ? (Math.min(d, 60) * 0.16 +
          (fbm(N, x / 9 + 40, z / 9 + 40, 4) - 0.45) * Math.min(3, d * 0.6)) *
          up +
        (fbm(N, x / 5 + 70, z / 5 + 70, 3) - 0.45) * Math.min(0.5, d * 0.2)
      : 0)
  );
};
const pitch = (z: number) => Math.atan2(fall(z + 0.6) - fall(z - 0.6), 1.2);
/** Gate i of 24: which side it asks for, and where it stands. */
let slim = false; // round 2 sets the gates a little closer in, so a whole gate fits a phone's width
const gate = (i: number) => {
  const z = -9 - i * 6.35,
    x =
      mid(z) +
      (i % 2 ? 1 : -1) * (slim ? 1.8 + 0.2 * Math.sin(i * 2.1) : 3.7 + 0.6 * Math.sin(i * 2.1));
  return { x, z, col: i % 2 ? BLUE : RED };
};

/** Bare rock showing through snow in hard-edged ledges. */
let cliffT: T.Texture | null = null;
const cliff = () =>
  (cliffT ??= paint(
    2048,
    2048,
    (x, y) => {
      const lean = y + x * 0.35,
        a = fbm(N, x / 62, lean / 24, 6),
        b = fbm(N, x / 15 + 50, lean / 6 + 50, 4),
        t = a * 0.66 + b * 0.34 + (fbm(N, x / 260 + 7, y / 200, 3) - 0.47) * 0.35,
        r = smooth(0.545, 0.565, t), // the snow line on each ledge
        v = 0.86 + (b - 0.45) * 0.9;
      return [
        lerp(255, 142 * v, r * 0.42),
        lerp(255, 158 * v, r * 0.42),
        lerp(255, 196 * v, r * 0.42),
      ];
    },
    { repeat: [1, 1], mirror: true },
  ));
function peaks(
  s: T.Object3D,
  at: V3,
  w: number,
  d: number,
  h: number,
  seed: number,
  fine = false,
): void {
  const U = fine ? 760 : 300,
    V = fine ? 210 : 96,
    P: number[] = [],
    C: number[] = [],
    I: number[] = [],
    UV: number[] = [],
    H = (u: number, v: number) => {
      let a = 0,
        k = 0.55,
        x = u * 7 + seed * 11 + 9,
        y = v * 4.2 * (d / 400) + seed * 5 + 9;
      x += 0.35 * N(u * 9, v * 6 + 3);
      for (let i = 0; i < (fine ? 5 : 7); i++) {
        a += k * (1 - Math.abs(2 * N(x, y) - 1)) ** 1.7;
        x *= 2.07;
        y *= 2.07;
        k *= 0.47;
      }
      return a * Math.sin(Math.PI * Math.min(1, v * 0.62)) ** 0.8;
    };
  for (let j = 0; j <= V; j++)
    for (let i = 0; i <= U; i++) {
      const u = i / U,
        v = j / V,
        y = H(u, v) * h * (0.62 + 0.5 * N(u * 5 + seed * 3, 2));
      P.push((u - 0.5) * w, y, -v * d);
      UV.push(((u - 0.5) * w) / 600 + 0.5, y / 600); // seen face on, so the rock is laid on face on: no stretching
      const e = 0.0025,
        sl =
          Math.abs(H(u + e, v) - H(u - e, v)) + Math.abs(H(u, v + e * 3) - H(u, v - e * 3)) * 0.5,
        rock =
          smooth(0.05, 0.1, sl + (fbm(N, u * 190, v * 70, 3) - 0.45) * 0.08) *
          0.92 *
          (fine ? 0.3 : 1),
        low = smooth(0.24, 0.1, y / h) * 0.55;
      const q = mixc(mixc([0.86, 0.91, 1.0], [0.25, 0.28, 0.38], rock), [0.13, 0.22, 0.25], low);
      C.push(...q);
    }
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i;
      I.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: fine ? cliff() : null,
      roughness: 0.9,
      side: T.DoubleSide,
      envMapIntensity: 0.55,
    }),
    at,
    { cast: false, recv: false },
  );
  s.add(m);
  if (at[2] > 0) m.rotation.y = Math.PI;
}
/** A snow-laden spruce, unit height. */
function spruce(seed: number): T.BufferGeometry {
  const R = rng(seed),
    P: number[] = [],
    C: number[] = [],
    Q: number[] = [],
    K = 9,
    tri = (a: number[], b: number[], c: number[], ca: number[], cb: number[], cc: number[]) => {
      P.push(...a, ...b, ...c);
      C.push(...ca, ...cb, ...cc);
    };
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1),
      y0 = 0.08 + 0.76 * t,
      r = 0.22 * Math.pow(1 - t, 0.85) + 0.028,
      h = 0.2 - 0.07 * t,
      n = 13,
      turn = R() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283,
        d = 6.283 / n,
        L = r * (0.82 + R() * 0.36),
        dr = (0.03 + R() * 0.045) * (1.2 - t),
        v = (q: number, rr: number, y: number) => [Math.cos(q) * rr, y, Math.sin(q) * rr],
        top = v(a, 0.004, y0 + h),
        tip = v(a, L, y0 - dr),
        l = v(a - d * 0.6, r * 0.56, y0 + 0.012),
        m = v(a + d * 0.6, r * 0.56, y0 + 0.012),
        un = v(a, r * 0.18, y0 + 0.008),
        dk = [0.022, 0.07, 0.065],
        md = [0.05, 0.14, 0.11],
        sn = R() < 0.72 ? [0.86, 0.92, 1] : [0.2, 0.33, 0.32],
        s2 = v(a, L * 0.72, y0 - dr * 0.4 + 0.012);
      tri(top, m, s2, dk, md, sn);
      tri(top, s2, l, dk, sn, md);
      tri(s2, m, tip, sn, md, sn);
      tri(s2, tip, l, sn, sn, md);
      tri(un, tip, m, dk, md, dk);
      tri(un, l, tip, dk, dk, md);
    }
  }
  for (let i = 0; i < P.length; i += 3) {
    const v = new T.Vector3(P[i]! * 5, 0.42, P[i + 2]! * 5).normalize();
    Q.push(v.x, v.y, v.z);
  }
  const tr = new T.CylinderGeometry(0.013, 0.024, 0.2, 7).translate(0, 0.08, 0).toNonIndexed();
  P.push(...tr.getAttribute("position").array);
  Q.push(...tr.getAttribute("normal").array);
  for (let i = 0; i < tr.getAttribute("position").count; i++) C.push(0.13, 0.08, 0.06);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(Q, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  return g;
}
const snowMat = () =>
  new T.MeshPhysicalMaterial({
    color: "#f4f8ff",
    roughness: 0.62,
    sheen: 0.35,
    sheenColor: new T.Color("#cfe2ff"),
    envMapIntensity: 0.8,
  });
let plank: T.Texture[] | null = null;
const planks = () =>
  (plank ??= [
    [150, 92, 54],
    [112, 68, 42],
    [176, 116, 70],
  ].map((c, k) =>
    paint(
      256,
      256,
      (x, y) => {
        const r = Math.floor(y / 21),
          e = y % 21 < 2,
          g = N(x * 0.06 + r * 9 + k * 40, y * 0.6) - 0.5,
          t = N(r * 3.3 + k * 9, 2),
          q = (e ? 0.5 : 0.84 + t * 0.32) * (1 + g * 0.36);
        return c.map((v) => v * q);
      },
      { repeat: [0.35, 0.35] },
    ),
  ));
/** A chalet: stone-white ground floor, timber above, a deep snow roof, balcony and lit windows. The gable faces +z. */
function chalet(
  s: T.Object3D,
  x: number,
  z: number,
  yaw: number,
  o: { w?: number; d?: number; h?: number; k?: number; y?: number } = {},
): void {
  const w = o.w ?? 8,
    d = o.d ?? 9.5,
    h = o.h ?? 5.4,
    k = o.k ?? 0,
    rise = w * 0.3,
    G = new T.Group();
  G.position.set(x, (o.y ?? hill(x, z)) - 0.5, z);
  G.rotation.y = deg(yaw);
  s.add(G);
  const face = tex(512, 512, (g) => {
    const S = 512 / w,
      X = (v: number) => (v + w / 2) * S,
      Y = (v: number) => 512 - v * S * (512 / S / (h + rise)) * (S / S),
      H = (v: number) => (v / (h + rise)) * 512;
    const im = planks()[k % 3]!.image as HTMLCanvasElement;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) g.drawImage(im, i * 180, j * 180, 180, 180);
    g.fillStyle = "#efe8dc";
    g.fillRect(0, Y(2.5), 512, H(2.5));
    g.fillStyle = "rgba(90,70,60,.25)";
    g.fillRect(0, Y(2.5), 512, 6);
    const win = (cx: number, y: number, ww: number, hh: number, on: boolean) => {
      g.fillStyle = "#f6f1e6";
      g.fillRect(X(cx - ww / 2) - 6, Y(y + hh) - 6, ww * S + 12, H(hh) + 12);
      const q = g.createLinearGradient(0, Y(y + hh), 0, Y(y));
      if (on) {
        q.addColorStop(0, "#ffe6ad");
        q.addColorStop(1, "#ffb35c");
      } else {
        q.addColorStop(0, "#86b4da");
        q.addColorStop(1, "#2f4a70");
      }
      g.fillStyle = q;
      g.fillRect(X(cx - ww / 2), Y(y + hh), ww * S, H(hh));
      g.fillStyle = "#f6f1e6";
      g.fillRect(X(cx) - 2.5, Y(y + hh), 5, H(hh));
      g.fillRect(X(cx - ww / 2), Y(y + hh / 2) - 2, ww * S, 4);
      g.fillStyle = ["#a8323a", "#2c6b52", "#24508c"][k % 3]!;
      for (const e of [-1, 1])
        g.fillRect(X(cx + e * (ww / 2 + 0.27)) - 0.2 * S, Y(y + hh) - 3, 0.4 * S, H(hh) + 6);
    };
    for (const e of [-0.31, 0, 0.31]) {
      win(e * w, 3.35, 1.0, 1.25, (k + Math.round(e * 10)) % 2 === 0);
    }
    win(-0.3 * w, 0.95, 1.0, 1.0, true);
    win(0.3 * w, 0.95, 1.0, 1.0, k % 2 === 0);
    win(0, h + 0.05, 0.9, 0.95, true);
    g.fillStyle = "#5a3524";
    g.fillRect(X(-0.6), Y(2.25), 1.2 * S, H(1.8));
    g.fillStyle = "#ffcf87";
    g.fillRect(X(-0.32), Y(2.05), 0.64 * S, H(0.6));
  });
  face.wrapS = face.wrapT = T.ClampToEdgeWrapping;
  face.repeat.set(1 / w, 1 / (h + rise));
  face.offset.set(0.5, 0);
  const side = new T.MeshStandardMaterial({
      map: planks()[k % 3]!,
      roughness: 0.8,
      envMapIntensity: 0.6,
    }),
    wood = new T.MeshStandardMaterial({ map: planks()[1]!, roughness: 0.75 });
  const sh = new T.Shape([
    new T.Vector2(-w / 2, 0),
    new T.Vector2(w / 2, 0),
    new T.Vector2(w / 2, h),
    new T.Vector2(0, h + rise),
    new T.Vector2(-w / 2, h),
  ]);
  G.add(
    mesh(
      new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }),
      [new T.MeshStandardMaterial({ map: face, roughness: 0.75, envMapIntensity: 0.6 }), side],
      [0, 0, -d / 2],
    ),
  );
  G.add(mesh(new T.BoxGeometry(w + 0.14, 2.5, d + 0.1), mat("#ece4d8", 0.85), [0, 1.24, -0.12]));
  const a = Math.atan2(rise, w / 2),
    L = Math.hypot(rise, w / 2) + 1.25;
  for (const e of [-1, 1]) {
    const R = new T.Group();
    R.position.set(0, h + rise + 0.05, 0);
    R.rotation.z = -e * a;
    R.add(mesh(new T.BoxGeometry(L, 0.18, d + 2.6), wood, [(e * L) / 2, 0.02, 0.25]));
    const c = new T.Shape();
    c.moveTo(0, 0);
    c.lineTo(L + 0.1, 0);
    c.quadraticCurveTo(L + 0.42, 0.18, L + 0.05, 0.5);
    c.quadraticCurveTo(L * 0.5, 0.66, 0, 0.52);
    c.closePath();
    const sn = mesh(
      new T.ExtrudeGeometry(c, {
        depth: d + 2.5,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.12,
        bevelSegments: 4,
        curveSegments: 10,
      }),
      snowMat(),
      [0, 0.1, -(d + 2.5) / 2 + 0.25],
    );
    if (e < 0) sn.scale.x = -1;
    (sn.material as T.Material).side = T.DoubleSide;
    R.add(sn);
    G.add(R);
  }
  const bz = d / 2 + 0.65;
  G.add(
    mesh(new T.BoxGeometry(w + 0.5, 0.16, 1.4), wood, [0, 2.75, bz - 0.05]),
    mesh(new T.BoxGeometry(w + 0.5, 0.12, 0.12), wood, [0, 3.75, bz + 0.6]),
    mesh(new T.BoxGeometry(w + 0.6, 0.12, 0.2), snowMat(), [0, 3.86, bz + 0.6]),
  );
  for (let i = 0; i <= 18; i++)
    G.add(
      mesh(new T.BoxGeometry(0.13, 0.95, 0.05), wood, [(i / 18 - 0.5) * (w + 0.3), 3.28, bz + 0.6]),
    );
  for (const e of [-1, 1])
    G.add(rod([(e * w) / 2, 0, bz + 0.55], [(e * w) / 2, 2.75, bz + 0.55], 0.1, wood));
  G.add(
    mesh(new T.BoxGeometry(0.9, 2.2, 0.9), mat("#b8a99a", 0.9), [
      w * 0.24,
      h + rise * 0.9,
      -d * 0.2,
    ]),
    mesh(new T.BoxGeometry(1.1, 0.34, 1.1), snowMat(), [w * 0.24, h + rise * 0.9 + 1.25, -d * 0.2]),
  );
}
function church(s: T.Object3D, x: number, z: number): void {
  const G = new T.Group();
  G.position.set(x, hill(x, z) - 0.5, z);
  s.add(G);
  const w = mat("#f3ede2", 0.8),
    g = mat("#3f7f74", 0.45, 0.35);
  G.add(mesh(new T.BoxGeometry(4.6, 15, 4.6), w, [0, 7.5, 0]));
  const sp = mesh(new T.ConeGeometry(3.7, 12, 4), g, [0, 21, 0]);
  sp.rotation.y = Math.PI / 4;
  G.add(sp, mesh(new T.SphereGeometry(0.4, 20, 14), mat(GOLD, 0.25, 0.9), [0, 27.2, 0]));
  const cl = tex(256, 256, (q) => {
    q.fillStyle = NAVY;
    q.beginPath();
    q.arc(128, 128, 126, 0, 7);
    q.fill();
    q.strokeStyle = GOLD;
    q.lineWidth = 10;
    q.beginPath();
    q.arc(128, 128, 116, 0, 7);
    q.stroke();
    q.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236;
      q.beginPath();
      q.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88);
      q.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
      q.stroke();
    }
    q.strokeStyle = "#fff";
    q.beginPath();
    q.moveTo(128, 128);
    q.lineTo(128, 50);
    q.moveTo(128, 128);
    q.lineTo(178, 150);
    q.stroke();
  });
  for (const [px, pz, ry] of [
    [0, 2.36, 0],
    [-2.36, 0, -Math.PI / 2],
    [2.36, 0, Math.PI / 2],
  ] as const) {
    const m = mesh(
      new T.CircleGeometry(1.35, 40),
      new T.MeshStandardMaterial({ map: cl, roughness: 0.5 }),
      [px, 12, pz],
      { cast: false },
    );
    m.rotation.y = ry;
    G.add(m);
  }
  const nv = new T.Shape([
    new T.Vector2(-4.4, 0),
    new T.Vector2(4.4, 0),
    new T.Vector2(4.4, 6),
    new T.Vector2(0, 10),
    new T.Vector2(-4.4, 6),
  ]);
  G.add(mesh(new T.ExtrudeGeometry(nv, { depth: 13, bevelEnabled: false }), w, [0, 0, -15]));
  for (const e of [-1, 1]) {
    const r = mesh(new T.BoxGeometry(6.8, 0.6, 14), snowMat(), [e * 2.45, 8.25, -8.5]);
    r.rotation.z = -e * 0.738;
    G.add(r);
  }
}

async function mountain(
  c: Ctx,
  o: {
    eye: V3;
    passed: number;
    mood?: "up" | "hush";
    back?: boolean;
    split?: [string, string];
    trackTo?: number;
    /** Round 2: the next gate stands out, the later ones fade, and what is behind the course is quieter. */
    clear?: boolean;
  },
): Promise<void> {
  const s = c.scene,
    sd: V3 = o.back ? [0.62, 0.62, -0.5] : [0.72, 0.58, -0.42];
  dome(
    s,
    paint(2048, 1024, (x, y) => {
      const h = (1 - y / 1024 - 0.5) * 2,
        hh = clamp(h),
        base =
          hh < 0.2
            ? mixc([214, 234, 250], [110, 176, 236], hh / 0.2)
            : mixc([110, 176, 236], [28, 84, 184], clamp((hh - 0.2) / 0.5)),
        w = fbm(N, x / 120, y / 44, 6),
        m = smooth(0.53, 0.68, w) * smooth(0.03, 0.14, hh) * 0.85;
      return h < 0 ? [200, 216, 234] : mixc(base, [255, 255, 255], m);
    }),
    900,
  );
  envFrom(
    c.host,
    "#6aa8ea",
    "#dcebfa",
    "#dfe9f7",
    [{ dir: sd, size: 6, color: "#fff0d4", power: 26 }],
    0.62,
  );
  s.fog = new T.Fog("#cfe3f6", o.clear ? 150 : 90, o.clear ? 1500 : 1050);
  s.add(new T.HemisphereLight("#a8cbff", "#dfeaff", 0.62));
  const fz = o.back ? o.eye[2] + 14 : o.eye[2] - 18;
  sun(
    s,
    "#ffe9c4",
    3.5,
    [sd[0] * 46, sd[1] * 46, sd[2] * 46],
    [mid(fz), hill(mid(fz), fz), fz],
    o.clear ? 24 : 30,
    o.clear
      ? { radius: 0.9, map: 8192, bias: -0.0004, nb: 0.03, far: 110 }
      : { radius: 2.4, bias: -0.0005, nb: 0.06, far: 110 },
  );
  peaks(s, [40, -72, -400], 1500, 420, 235, 1, o.clear);
  peaks(s, [-60, -64, -262], 1000, 170, 62, 4, o.clear);
  if (o.back) peaks(s, [0, 0, 190], 1400, 380, 250, 2);
  // the snow: groomed corduroy between the nets, soft drifts outside
  const cord = paint(
      o.clear ? 2048 : 1024,
      o.clear ? 2048 : 1024,
      (x, y) => {
        if (o.clear) {
          // round 2: cut ridges with a lit face and a shaded groove, hard ice grain, and the machine's pass lines
          const u = (x / 2048) * 26 + (N(y * 0.02, Math.floor((x / 2048) * 26) * 3.1) - 0.5) * 0.08,
            t = u - Math.floor(u),
            ridge = t < 0.16 ? -0.135 : t < 0.3 ? 0.055 : t < 0.72 ? 0.02 : -0.02,
            g = N(x * 0.8, y * 0.8) - 0.5,
            chip = N(x * 0.23 + 40, y * 0.23) > 0.86 ? 0.045 : 0,
            nick = N(x * 0.11 + 9, y * 0.3) > 0.88 ? -0.05 : 0,
            pass = x % 1024 < 14 ? -0.13 : x % 1024 < 24 ? 0.06 : 0,
            k = 0.935 + ridge + g * 0.07 + chip + nick + pass;
          return [236 * k, 244 * k, 255 * Math.min(1, k * 1.03)];
        }
        const r = Math.sin((x / 1024) * Math.PI * 2 * 26),
          e = N(x * 0.9, y * 0.5) - 0.5,
          f = fbm(N, x / 170, y / 230, 4) - 0.45,
          pass = x % 512 < 8 ? 0.93 : 1,
          k = (0.93 + r * 0.055 + e * 0.05 + f * 0.1) * pass;
        return [240 * k, 246 * k, 255 * Math.min(1, k * 1.015)];
      },
      { repeat: [1, 1] },
    ),
    soft = paint(
      512,
      512,
      (x, y) => {
        const f = fbm(N, x / 60, y / 60, 5) - 0.45,
          e = N(x * 0.9, y * 0.9) - 0.5,
          k = 0.95 + f * (o.clear ? 0.2 : 0.13) + e * (o.clear ? 0.11 : 0.05);
        return [242 * k, 248 * k, 255 * Math.min(1, k)];
      },
      { repeat: [1, 1] },
    );
  const sheet = (x0: number, x1: number, nx: number, m: T.Material, uv: number, lift = 0) => {
    const Z0 = 34,
      Z1 = FIN - 90,
      nz = 330,
      P: number[] = [],
      U: number[] = [],
      I: number[] = [];
    for (let j = 0; j <= nz; j++) {
      const z = lerp(Z0, Z1, j / nz);
      for (let i = 0; i <= nx; i++) {
        const x = mid(z) + lerp(x0, x1, i / nx);
        P.push(x, hill(x, z) + lift, z);
        U.push((x - mid(z)) / uv, z / uv);
      }
    }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    s.add(mesh(g, m, undefined, { cast: false }));
  };
  sheet(
    -HALF - 1.6,
    HALF + 1.6,
    22,
    new T.MeshPhysicalMaterial({
      map: cord,
      roughness: 0.62,
      sheen: 0.3,
      sheenColor: new T.Color("#cfe2ff"),
      envMapIntensity: 0.75,
    }),
    5.2,
  );
  sheet(
    -150,
    -HALF - 1.6,
    60,
    new T.MeshStandardMaterial({ map: soft, roughness: 0.75, envMapIntensity: 0.75 }),
    9,
  );
  sheet(
    HALF + 1.6,
    150,
    60,
    new T.MeshStandardMaterial({ map: soft, roughness: 0.75, envMapIntensity: 0.75 }),
    9,
  );
  // the nets
  const nt = tex(
    1024,
    512,
    (g) => {
      g.scale(4, 4);
      g.strokeStyle = "#ff4a1c";
      g.lineWidth = 5;
      for (let i = -128; i < 256; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + 128, 128);
        g.moveTo(i + 128, 0);
        g.lineTo(i, 128);
        g.stroke();
      }
      g.fillStyle = "#ff4a1c";
      g.fillRect(0, 0, 256, 11);
      g.fillRect(0, 118, 256, 10);
    },
    { repeat: [1, 1] },
  );
  for (const e of [-1, 1]) {
    const P: number[] = [],
      U: number[] = [],
      I: number[] = [];
    let n = 0;
    for (let z = 10; z > FIN + 5; z -= 1.5) {
      const x = mid(z) + e * HALF,
        y = hill(x, z);
      P.push(x, y + 0.05, z, x, y + 1.55, z);
      U.push(z / 3, 0, z / 3, 1);
      if (n) {
        const a = n * 2;
        I.push(a - 2, a - 1, a, a - 1, a + 1, a);
      }
      n++;
      if (n % 3 === 0)
        s.add(
          rod(
            [x + e * 0.06, y - 0.2, z],
            [x + e * 0.06, y + 1.8, z],
            0.045,
            mat("#f2f5fb", 0.4),
            8,
          ),
        );
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = mesh(
      g,
      new T.MeshStandardMaterial({
        map: nt,
        transparent: true,
        alphaTest: 0.3,
        side: T.DoubleSide,
        roughness: 0.7,
        color: o.clear ? "#f4d9d2" : "#ffffff",
        emissive: "#ff4a1c",
        emissiveIntensity: o.clear ? 0.08 : 0.12,
      }),
    );
    s.add(m);
  }
  // gates: two panels on sprung poles; a gate taken cleanly keeps its lamps burning
  const pan = (col: string) =>
      tex(1024, 768, (g) => {
        g.scale(4, 4);
        g.fillStyle = col;
        g.fillRect(0, 0, 256, 192);
        g.fillStyle = "rgba(255,255,255,.95)";
        g.fillRect(0, 14, 256, 9);
        g.fillRect(0, 169, 256, 9);
        bolt(g, 122, 96, 104, "#fff");
        g.fillStyle = "rgba(0,0,0,.1)";
        g.fillRect(0, 0, 16, 192);
        g.fillRect(240, 0, 16, 192);
      }),
    PT: Record<string, T.Texture> = { [RED]: pan(RED), [BLUE]: pan(BLUE) };
  for (let i = 0; i < 24; i++) {
    if (o.clear) {
      clearGate(s, i, i - o.passed, PT);
      continue;
    }
    const g0 = gate(i),
      lit = i < o.passed,
      next = i === o.passed && o.mood !== "hush";
    for (const e of [-1, 1]) {
      const cx = g0.x + e * 1.95,
        y = hill(cx, g0.z),
        pm = mat(g0.col, 0.35, 0, { clearcoat: 0.5 }),
        sag = new T.PlaneGeometry(0.92, 0.74, 10, 4),
        P = sag.getAttribute("position");
      for (let j = 0; j < P.count; j++)
        P.setZ(j, Math.sin((P.getX(j) / 0.92 + 0.5) * Math.PI) * 0.07);
      sag.computeVertexNormals();
      for (const q of [-0.48, 0.48]) {
        s.add(rod([cx + q, y - 0.2, g0.z], [cx + q, y + 1.85, g0.z], 0.038, pm, 12));
        s.add(
          mesh(
            new T.SphereGeometry(lit || next ? 0.1 : 0.07, 18, 12),
            lit
              ? new T.MeshBasicMaterial({
                  color: new T.Color("#ff9d14").multiplyScalar(1.35),
                  fog: false,
                })
              : next
                ? new T.MeshBasicMaterial({ color: "#ffffff", fog: false })
                : mat("#f4f7fc", 0.3),
            [cx + q, y + 1.9, g0.z],
            { cast: false },
          ),
        );
        if (lit || next)
          s.add(glow(lit ? "#ff8a10" : "#ffffff", 0.7, 0.75, [cx + q, y + 1.9, g0.z]));
      }
      s.add(
        mesh(
          sag,
          new T.MeshStandardMaterial({ map: PT[g0.col]!, side: T.DoubleSide, roughness: 0.65 }),
          [cx, y + 1.28, g0.z],
        ),
      );
      s.add(contact([cx, y + 0.03, g0.z], 1.3, 0.4, 0.35));
    }
  }
  // timing arches after gates eight and sixteen: the split, on the arch itself
  for (const i of [8, 16]) {
    if (o.clear) {
      highArch(s, i, i === 8 ? o.split : undefined);
      continue;
    }
    const z = gate(i - 1).z - 5.2,
      y = fall(z),
      nv = mat(NAVY, 0.35, 0.2, { clearcoat: 0.7 }),
      wh = mat("#f3f6fb", 0.4, 0, { clearcoat: 0.4 });
    for (const e of [-1, 1])
      s.add(rod([mid(z) + e * 7.4, y - 0.3, z], [mid(z) + e * 7.4, y + 5.4, z], 0.17, wh, 16));
    const m = mesh(new T.BoxGeometry(15.4, 1.35, 0.5), nv, [mid(z), y + 5.2, z]);
    s.add(
      m,
      mesh(new T.BoxGeometry(15.6, 0.1, 0.6), wh, [mid(z), y + 5.92, z]),
      mesh(new T.BoxGeometry(15.6, 0.1, 0.6), wh, [mid(z), y + 4.5, z]),
      mesh(new T.BoxGeometry(15.6, 0.22, 0.7), snowMat(), [mid(z), y + 6.06, z]),
    );
    if (o.split && i === 8) {
      const t = tex(1024, 192, (g) => {
        g.textBaseline = "middle";
        g.textAlign = "right";
        g.font = "800 150px Archivo";
        g.fillStyle = "#ffffff";
        g.fillText(o.split![0], 490, 102);
        g.textAlign = "left";
        g.fillStyle = "#4df0a0";
        g.fillText(o.split![1], 545, 102);
      });
      s.add(
        new T.Mesh(
          new T.PlaneGeometry(3.7, 0.694),
          new T.MeshBasicMaterial({ map: t, transparent: true, fog: false }),
        )
          .translateX(mid(z) + 2.75)
          .translateY(y + 5.2)
          .translateZ(z + 0.27),
      );
    } else
      for (const e of [-3, 3]) {
        const t = tex(128, 128, (g) => bolt(g, 60, 64, 116, GOLD));
        s.add(
          new T.Mesh(
            new T.PlaneGeometry(1.1, 1.1),
            new T.MeshBasicMaterial({ map: t, transparent: true }),
          )
            .translateX(mid(z) + e)
            .translateY(y + 5.2)
            .translateZ(z + 0.27),
        );
      }
  }
  // the finish arch and its red line
  {
    const z = FIN,
      y = fall(z),
      nv = mat(RED, 0.4, 0, { clearcoat: 0.6 }),
      wh = mat("#f3f6fb", 0.4, 0, { clearcoat: 0.4 });
    const P = [
      [-8.6, -0.4],
      [-8.6, 4.6],
      [-7.6, 6.3],
      [-5.5, 7.0],
      [5.5, 7.0],
      [7.6, 6.3],
      [8.6, 4.6],
      [8.6, -0.4],
    ].map(([a, b]) => new T.Vector3(a, y + b!, z));
    s.add(
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P, false, "centripetal"), 90, 0.62, 22), nv),
    );
    const ch = tex(1024, 96, (g) => {
      for (let i = 0; i < 32; i++)
        for (let j = 0; j < 3; j++) {
          g.fillStyle = (i + j) % 2 ? "#12182c" : "#fff";
          g.fillRect(i * 32, j * 32, 32, 32);
        }
    });
    for (const f of [0, Math.PI]) {
      const m = mesh(
        new T.PlaneGeometry(12.6, 1.18),
        new T.MeshStandardMaterial({ map: ch, roughness: 0.6 }),
        [0, y + 5.55, z + (f ? -0.1 : 0.1)],
        { cast: false },
      );
      m.rotation.y = f;
      s.add(m);
    }
    const ln = mesh(new T.PlaneGeometry(17, 0.5), mat("#e02234", 0.6), [0, y + 0.03, z], {
      cast: false,
    });
    ln.rotation.x = -Math.PI / 2 + pitch(z);
    s.add(ln);
    s.add(mesh(new T.BoxGeometry(17, 0.3, 1.1), snowMat(), [0, y + 7.72, z]));
    s.children[s.children.length - 1]!.scale.x = 0.62;
    void wh;
  }
  // village: chalets step down both sides and close round the finish
  const H: [number, number, number, number][] = [
    [-19, -26, 38, 0],
    [20, -34, -40, 1],
    [-21, -50, 46, 2],
    [21, -60, -36, 0],
    [-20, -78, 40, 1],
    [22, -86, -44, 2],
    [-22, -104, 42, 0],
    [21, -112, -40, 1],
    [-21, -130, 48, 2],
    [23, -138, -46, 0],
    [-33, -40, 30, 1],
    [34, -48, -30, 2],
    [-35, -92, 34, 2],
    [36, -102, -32, 0],
    [-27, -152, 60, 1],
    [28, -164, -62, 2],
    [-34, -178, 78, 0],
    [33, -192, -80, 1],
    [-16, -214, 14, 2],
    [5, -218, -4, 0],
    [22, -214, -22, 1],
    [-34, -210, 30, 1],
    [40, -216, -36, 2],
  ];
  const built = s.children.length;
  for (const [x, z, yaw, k] of H) {
    if (o.back ? z < o.eye[2] - 8 : z > o.eye[2] + 6) continue;
    chalet(s, mid(z) + x, z, yaw, {
      k,
      w: 7.6 + ((k * 7 + Math.abs(x)) % 3) * 0.7,
      h: 5.2 + ((Math.abs(z) + k) % 3) * 0.5,
    });
  }
  if (!o.back) church(s, -9.5, -238);
  if (o.clear) {
    const done = new Set<T.Material>(),
      air = new T.Color("#c9dcef");
    for (const g of s.children.slice(built))
      g.traverse((q) => {
        const m = (q as T.Mesh).material as T.MeshStandardMaterial | undefined;
        if (!m?.color || done.has(m)) return;
        done.add(m);
        m.color.lerp(air, 0.05);
        m.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace(
            "#include <fog_fragment>",
            "gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.70,.80,.90), .17);\n#include <fog_fragment>",
          );
        };
      });
  }
  const R = rng(17),
    L: { p: V3; h: number }[] = [];
  for (let i = 0; i < 2600 && L.length < 300; i++) {
    const z = 30 - R() * 290,
      e = R() < 0.5 ? -1 : 1,
      x = mid(z) + e * (15.5 + Math.pow(R(), 1.5) * 90);
    if (z < FIN + 10 && Math.abs(x) < 46) continue;
    if (H.some(([a, b]) => Math.hypot(mid(b) + a - x, b - z) < 8.6)) continue;
    if (Math.hypot(x - o.eye[0], z - o.eye[2]) < 7) continue;
    L.push({ p: [x, hill(x, z) - 0.2, z], h: 6 + R() * 7.5 });
  }
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    C = new T.Color();
  for (let k = 0; k < 3; k++) {
    const l = L.filter((_, i) => i % 3 === k),
      im = new T.InstancedMesh(
        spruce(k * 5 + 2),
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.85,
          side: T.DoubleSide,
          envMapIntensity: 0.6,
        }),
        l.length,
      );
    l.forEach((a, i) => {
      im.setMatrixAt(
        i,
        M.compose(
          new T.Vector3(...a.p),
          Q.setFromAxisAngle(new T.Vector3(0, 1, 0), R() * 6.28),
          new T.Vector3(a.h, a.h, a.h),
        ),
      );
      const b = 0.85 + R() * 0.3;
      im.setColorAt(i, C.setRGB(b, b, b));
    });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    s.add(im);
  }
  // people behind the nets, thickest at the finish
  const fans: Fan[] = [],
    fz0 = o.eye;
  for (const e of [-1, 1])
    for (let z = 2; z > FIN - 26; z -= 0.6) {
      const fin = z < FIN + 34,
        rows = fin ? (o.clear ? 4 : 6) : z % 40 > -13 ? (o.clear ? 1 : 2) : 0;
      for (let r = 0; r < rows; r++) {
        if (R() < (fin ? 0.06 : 0.35)) continue;
        const x = mid(z) + e * (HALF + 1.0 + r * 0.85 + R() * 0.2),
          y = hill(x, z) + (fin ? r * 0.42 : 0);
        if (Math.hypot(x - fz0[0], z - fz0[2]) < 2.5) continue;
        fans.push({ at: [x, y, z], lit: 0.95 + R() * 0.25 });
      }
    }
  if (!o.back)
    for (let r = 0; r < 7; r++)
      for (let x = -13; x < 13; x += 0.6)
        if (R() > 0.06)
          fans.push({
            at: [x + R() * 0.2, fall(FIN - 30) + 0.4 + r * 0.45, FIN - 32 - r * 0.85],
            lit: 0.95 + R() * 0.2,
          });
  const at = await atlas(
    c,
    [
      { shirt: "#c8202f", hair: "#1c2f66" },
      { shirt: "#1f57c2", hair: "#e9edf6" },
      { shirt: "#e0a93a", hair: "#7a1f2c" },
      { shirt: "#f3f6fb", hair: "#c8202f" },
      { shirt: "#1f8f86", hair: "#e0a93a" },
      { shirt: "#3a3f63", hair: "#c8202f" },
      { shirt: "#e2662c", hair: "#1c2f66" },
    ],
    { power: 2.8, amb: 1.9, key: "#fff0d8", from: [3, 5, 3] },
  );
  crowd(c, at, fans, {
    eye: o.eye,
    seed: 6,
    fog: o.clear
      ? { color: "#cfe0f2", near: -20, far: 160, max: 0.36 }
      : { color: "#cfe3f6", near: 70, far: 420, max: 0.6 },
    mix:
      o.mood === "hush"
        ? [0.06, 0.4, 0.08, 0.46]
        : o.mood === "up"
          ? [0.54, 0.12, 0.32, 0.02]
          : [0.34, 0.34, 0.24, 0.08],
  });
  const FL = [RED, BLUE, GOLD].map((a) =>
    tex(128, 80, (g) => {
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 80);
      bolt(g, 62, 40, 60, a === GOLD ? NAVY : "#fff");
    }),
  );
  for (let i = 0; i < (o.clear ? 2 : 6); i++)
    for (const e of [-1, 1]) {
      const z = FIN + 4 + i * 7;
      flag(
        s,
        [mid(z) + e * (HALF + 0.3), fall(z) + 5.2, z],
        1.9,
        1.2,
        FL[(i + (e > 0 ? 1 : 0)) % 3]!,
        e > 0 ? 0.35 : 0.2,
        i * 1.7,
        4.6,
      );
    }
}
/** A gate by its place in the queue: `k` 0 is the next one (tall, lamps lit, a band of light across the snow between
 * its panels); each one after it is paler; one already taken keeps its amber lamps. */
function clearGate(s: T.Object3D, i: number, k: number, PT: Record<string, T.Texture>): void {
  const g0 = gate(i),
    next = k === 0,
    lit = k < 0,
    pale = k <= 0 ? 0 : ([0.3, 0.52, 0.66, 0.75][k - 1] ?? 0.82),
    H = next ? 2.15 : 1.85,
    W = next ? 1.06 : 0.92,
    snow = new T.Color("#e3ebf8"),
    // later gates are paler paint, never see-through: every edge stays hard
    faded = (m: T.MeshStandardMaterial) => {
      if (pale)
        m.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace(
            "#include <fog_fragment>",
            `gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(${snow.r.toFixed(3)},${snow.g.toFixed(3)},${snow.b.toFixed(3)}), ${pale.toFixed(2)});\n#include <fog_fragment>`,
          );
        };
      m.customProgramCacheKey = () => `gate${pale}`;
      return m;
    };
  for (const e of [-1, 1]) {
    const cx = g0.x + e * 1.62,
      y = hill(cx, g0.z),
      pm = faded(mat(g0.col, 0.35, 0, { clearcoat: 0.5 })) as T.MeshPhysicalMaterial,
      sag = new T.PlaneGeometry(W, W * 0.8, 24, 4),
      P = sag.getAttribute("position");
    for (let j = 0; j < P.count; j++) P.setZ(j, Math.sin((P.getX(j) / W + 0.5) * Math.PI) * 0.07);
    sag.computeVertexNormals();
    for (const q of [-0.52 * W, 0.52 * W]) {
      s.add(
        mesh(
          rod([cx + q, y - 0.2, g0.z], [cx + q, y + H, g0.z], next ? 0.05 : 0.038, pm, 12).geometry,
          pm,
          [0, 0, 0],
          { cast: k < 5 },
        ),
      );
      const r = s.children[s.children.length - 1]!,
        o = rod([cx + q, y - 0.2, g0.z], [cx + q, y + H, g0.z], next ? 0.05 : 0.038, pm, 12);
      r.position.copy(o.position);
      r.quaternion.copy(o.quaternion);
      r.scale.copy(o.scale);
      if (lit || next)
        s.add(
          mesh(
            new T.SphereGeometry(0.11, 18, 12),
            new T.MeshBasicMaterial({
              color: lit ? new T.Color("#ff9d14").multiplyScalar(1.35) : new T.Color("#ffffff"),
              fog: false,
            }),
            [cx + q, y + H + 0.05, g0.z],
            { cast: false },
          ),
          mesh(
            new T.CylinderGeometry(0.085, 0.07, 0.09, 20),
            mat(NAVY, 0.35, 0.3),
            [cx + q, y + H - 0.03, g0.z],
            { cast: false },
          ),
          glow(lit ? "#ff8a10" : "#ffffff", 0.5, 0.45, [cx + q, y + H + 0.05, g0.z]),
        );
    }
    s.add(
      mesh(
        sag,
        faded(
          new T.MeshStandardMaterial({
            map: PT[g0.col]!,
            side: T.DoubleSide,
            roughness: 0.65,
            emissive: g0.col,
            emissiveIntensity: next ? 0.35 : 0,
          }),
        ),
        [cx, y + H - 0.55, g0.z],
        { cast: k < 5 },
      ),
    );
  }
  if (!next) return;
  // the way through: the gate's own colour as a dyed line across the snow, hard-edged like the dye on a real course
  const w = 1.12,
    d = 0.34,
    P: number[] = [],
    K: number[] = [],
    I: number[] = [],
    cl = new T.Color(g0.col);
  const nx = 12,
    nz = 6;
  for (let a = 0; a <= nz; a++)
    for (let b = 0; b <= nx; b++) {
      const x = g0.x + lerp(-w, w, b / nx),
        z = g0.z + lerp(-d, d, a / nz);
      P.push(x, hill(x, z) + 0.025, z);
      K.push(cl.r, cl.g, cl.b, 0.8);
      if (a && b) {
        const q = a * (nx + 1) + b;
        I.push(q, q - 1, q - nx - 1, q - 1, q - nx - 2, q - nx - 1);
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
    }),
  );
  m.renderOrder = 1;
  s.add(m);
}
/** A timing arch that stands taller than the camera rides, so its beam can never cross the course. */
function highArch(s: T.Object3D, i: number, split?: [string, string]): void {
  const z = gate(i).z - 3.2,
    y = fall(z),
    m0 = mid(z),
    h = 7.2,
    wh = mat("#f3f6fb", 0.4, 0, { clearcoat: 0.4 }),
    nv = mat(NAVY, 0.35, 0.2, { clearcoat: 0.7 });
  for (const e of [-1, 1])
    s.add(rod([m0 + e * 9.6, y - 0.3, z], [m0 + e * 9.6, y + h, z], 0.15, wh, 16));
  for (const [a, b] of [
    [0, 0.25],
    [0, -0.25],
    [0.62, 0],
  ] as const)
    s.add(rod([m0 - 9.6, y + h + a, z + b], [m0 + 9.6, y + h + a, z + b], 0.05, wh, 10));
  for (let k = 0; k < 24; k++) {
    const x0 = m0 - 9.6 + k * 0.8;
    for (const b of [-0.25, 0.25])
      s.add(
        rod([x0, y + h, z + b], [x0 + 0.4, y + h + 0.62, z], 0.022, wh, 6),
        rod([x0 + 0.4, y + h + 0.62, z], [x0 + 0.8, y + h, z + b], 0.022, wh, 6),
      );
  }
  const bw = split ? 5.0 : 1.5,
    bx = split ? lerp(m0, gate(i).x, 0.25) : m0;
  s.add(mesh(new T.BoxGeometry(bw, 1.12, 0.3), nv, [bx, y + h + 0.28, z + 0.32]));
  s.add(mesh(new T.BoxGeometry(bw + 0.06, 0.12, 0.42), snowMat(), [bx, y + h + 0.88, z + 0.32]));
  const t = split
    ? tex(1024, 200, (g) => {
        g.textBaseline = "middle";
        g.font = "800 158px Archivo";
        g.textAlign = "right";
        g.fillStyle = "#ffffff";
        g.fillText(split[0], 486, 106);
        g.textAlign = "left";
        g.fillStyle = "#4df0a0";
        g.fillText(split[1], 536, 106);
      })
    : tex(128, 128, (g) => bolt(g, 60, 64, 116, GOLD));
  s.add(
    new T.Mesh(
      new T.PlaneGeometry(split ? 4.8 : 0.95, split ? 0.9375 : 0.95),
      new T.MeshBasicMaterial({ map: t, transparent: true, fog: false }),
    )
      .translateX(bx)
      .translateY(y + h + 0.28)
      .translateZ(z + 0.49),
  );
}
/** Captain Joulz on skis, set to the slope; `yaw` 0 faces down the hill. */
async function skier(
  c: Ctx,
  name: string,
  x: number,
  z: number,
  yaw = 0,
  o: { flip?: boolean; lift?: number } = {},
): Promise<void> {
  const m = soldier(await glb(name)),
    g = new T.Group(),
    q = new T.Group();
  if (o.flip) m.scale.x = -1;
  q.rotation.y = Math.PI + deg(yaw);
  q.add(m);
  g.rotation.x = pitch(z) * -1;
  g.position.set(x, hill(x, z) + 0.015 + (o.lift ?? 0), z);
  g.add(q);
  c.scene.add(g);
  dressMat(m, "ski", (k) => {
    k.color.set(GOLD);
    k.vertexColors = false;
    k.roughness = 0.25;
    k.clearcoat = 1;
  });
  dressMat(m, "pole", (k) => {
    k.color.set("#e6ecf6");
    k.vertexColors = false;
    k.metalness = 0.6;
    k.roughness = 0.3;
  });
  dressMat(m, "carbon", (k) => {
    k.color.set("#e6ecf6");
    k.vertexColors = false;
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
  });
  dressMat(m, "jz_boot", (k) => {
    k.clearcoat = 1;
    k.roughness = 0.3;
  });
  const cs = contact([0, 0.02, 0], slim ? 0.7 : 1.3, slim ? 1.9 : 2.4, slim ? 0.3 : 0.5);
  q.add(cs);
}
/** The two cut lines his edges leave in the corduroy. */
function tracks(c: Ctx, f: (z: number) => number, z0: number, z1: number, gap = 0.36): void {
  for (const e of [-0.5, 0.5]) {
    const P: number[] = [],
      C: number[] = [],
      I: number[] = [];
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const z = lerp(z0, z1, i / n),
        x = f(z) + e * gap,
        d = Math.atan2(f(z + 0.1) - f(z - 0.1), 0.2),
        w = 0.045 + Math.abs(Math.sin(d)) * 0.07;
      const f1 = smooth(1, 0.8, i / n);
      for (const [q, dark] of [
        [-w * 0.6, 1],
        [w * 0.6, 1],
        [w * 0.6, 0],
        [w * 1.05, 0],
      ] as const) {
        P.push(x + q, hill(x + q, z) + 0.012, z);
        if (dark) C.push(0.36, 0.5, 0.76, 0.62 * f1);
        else C.push(1, 1, 1, 0.85 * f1);
      }
      if (i)
        for (const j of [0, 2]) {
          const a = (i - 1) * 4 + j;
          I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(C, 4));
    g.setIndex(I);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    m.renderOrder = 1;
    c.scene.add(m);
  }
}
/** Snow thrown by the edges: lit billows with a hard spray inside them. */
function spray(
  c: Ctx,
  at: { p: V3; s: number; o: number }[],
  grains: { from: V3; dir: V3; n: number; sp: number; size?: number }[] = [],
): void {
  const t = [1, 2, 3].map((k) =>
      paint(192, 192, (x, y) => {
        const X = x / 96 - 1,
          Y = y / 96 - 1,
          r = Math.hypot(X, Y),
          n = fbm(N, x / 22 + k * 31, y / 22 + k * 7, 5),
          a = clamp((1 - r) * 1.8) * smooth(0.26, 0.62, n + (1 - r) * 0.26),
          l = clamp(
            0.62 + (n - fbm(N, x / 22 + k * 31 - 0.5, y / 22 + k * 7 - 0.5, 5)) * 2.6 - Y * 0.25,
          );
        return [lerp(176, 255, l), lerp(204, 255, l), lerp(240, 255, l), a * 255];
      }),
    ),
    R = rng(7);
  for (const q of at) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: t[Math.floor(R() * 3)]!,
        transparent: true,
        opacity: q.o,
        depthWrite: false,
        rotation: (R() - 0.5) * 2,
        fog: false,
      }),
    );
    m.scale.set(q.s * (R() < 0.5 ? -1 : 1), q.s, 1);
    m.position.set(...q.p);
    m.renderOrder = 8;
    c.scene.add(m);
  }
  for (const g of grains) {
    const im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), snowMat(), g.n),
      M = new T.Matrix4(),
      d = new T.Vector3(...g.dir);
    for (let i = 0; i < g.n; i++) {
      const k = Math.pow(R(), 0.8),
        v = d
          .clone()
          .multiplyScalar(k)
          .add(
            new T.Vector3(
              (R() - 0.5) * g.sp * k,
              (R() - 0.35) * g.sp * k * 0.8,
              (R() - 0.5) * g.sp * k,
            ),
          );
      v.y += k * (1 - k) * 0.9;
      const z = (g.size ?? 0.022) * (0.4 + R()) * (1.25 - k);
      im.setMatrixAt(
        i,
        M.makeScale(z, z, z).setPosition(g.from[0] + v.x, g.from[1] + v.y, g.from[2] + v.z),
      );
    }
    c.scene.add(im);
  }
}
const tallOf = (c: Ctx) => c.size.h / c.size.w > 1.8;
const look = (c: Ctx, eye: V3, at: V3, fov: number, k = 0.88, roll = 0) => {
  c.cam(eye, at, fov * (tallOf(c) ? 1 : k), roll);
  return eye;
};
const Y = (x: number, z: number, h = 0): V3 => [x, hill(x, z) + h, z];
/** The racing line, clean through every gate. */
const lineX = (z: number) => {
  const i = (-9 - z) / 6.35,
    a = Math.floor(i),
    t = i - a,
    p = (k: number) =>
      k < 0 ? mid(0) : gate(Math.min(23, k)).x * 0.92 + mid(gate(Math.min(23, k)).z) * 0.08;
  return lerp(p(a), p(a + 1), t * t * (3 - 2 * t));
};

/** The round 2 chase camera: higher, so the gates climb the screen one above another instead of bunching. */
const ride = (c: Ctx, x: number, z: number, next: number, up = 0): V3 => {
  const g = gate(next),
    tx = lerp(x, g.x, 0.78),
    e = Y(lerp(x, g.x, 0.2), z + 6.9, 0);
  e[1] = hill(x, z + 6.9) + 5.7;
  return look(
    c,
    e,
    [tx - (up && !tallOf(c) ? 0.3 : 0), hill(0, z - 9) - 0.9 + up, z - 9],
    60,
    up ? 0.89 : 0.86,
  );
};
/** Snow off the outside edge; `side` +1 throws it to the right of the screen. */
function billow(c: Ctx, x: number, z: number, side: number): void {
  const P: { p: V3; s: number; o: number }[] = [],
    R = rng(2);
  for (let i = 0; i < 22; i++) {
    const k = i / 22;
    P.push({
      p: Y(x + side * (0.5 + k * 1.3 + R() * 0.3), z + 0.5 + k * 1.3, 0.14 + k * 0.3 + R() * 0.12),
      s: 0.3 + k * 0.5,
      o: 0.34 - k * 0.24,
    });
  }
  spray(c, P, [
    {
      from: Y(x + side * 0.4, z + 0.3, 0.05),
      dir: [side * 1.7, 0.6, 1.3],
      n: 1100,
      sp: 1.15,
      size: 0.026,
    },
  ]);
}
/** At gate i, carving hard for the one after it. */
async function turn(c: Ctx, i: number): Promise<void> {
  slim = true;
  const g = gate(i),
    side = i % 2 ? 1 : -1,
    z = g.z - 0.5,
    x = g.x - side * 0.05;
  const e = ride(c, x, z, i + 1);
  await mountain(c, { eye: e, passed: i + 1, clear: true });
  await skier(c, side > 0 ? "cj_ski_carve" : "cj_ski_carve_r", x, z, side * 22);
  tracks(c, (q) => lineX(q) + (x - lineX(z)) * smooth(z + 9, z, q), z + 0.7, z + 9, 0.5);
  billow(c, x, z, side);
}

export const shots: Shot[] = [
  {
    name: "start",
    async run(c) {
      slim = true;
      const e = look(c, [-0.35, hill(0, 6) + 4.3, 6.2], [-0.85, hill(0, -10) - 1.3, -12], 58);
      await mountain(c, { eye: e, passed: 0, clear: true });
      const s = c.scene,
        w = mat("#a9713f", 0.7),
        wh = mat("#f3f6fb", 0.4, 0, { clearcoat: 0.4 }),
        nv = mat(NAVY, 0.35, 0.2, { clearcoat: 0.7 });
      for (const q of [-1, 1]) {
        s.add(
          rod(
            [q * 1.15, hill(0, -0.6) - 0.3, -0.6],
            [q * 1.15, hill(0, -0.6) + 1.15, -0.6],
            0.11,
            nv,
            18,
          ),
          mesh(new T.CylinderGeometry(0.125, 0.125, 0.08, 20), mat(GOLD, 0.25, 0.8), [
            q * 1.15,
            hill(0, -0.6) + 1.17,
            -0.6,
          ]),
        );
        for (let i = 0; i < 3; i++) {
          const on = i < 2,
            p: V3 = [q * 1.15, hill(0, -0.6) + 0.95 - i * 0.24, -0.47];
          s.add(
            mesh(
              new T.SphereGeometry(0.07, 18, 12),
              on
                ? new T.MeshBasicMaterial({ color: new T.Color("#ff5a2a").multiplyScalar(1.5) })
                : mat("#33406f", 0.4),
              p,
              { cast: false },
            ),
          );
          if (on) s.add(glow("#ff6a30", 0.42, 0.8, [p[0], p[1], p[2] + 0.06]));
        }
      }
      s.add(
        rod(
          [-1.05, hill(0, -0.6) + 0.52, -0.6],
          [0.4, hill(0, -0.6) + 0.52, -0.6],
          0.022,
          mat("#ff4a1c", 0.4),
          10,
        ),
      );
      void w;
      void wh;
      await skier(c, "cj_ski_start", 0, 0.35);
    },
  },
  {
    name: "turn1",
    async run(c) {
      await turn(c, 4);
    },
  },
  {
    name: "turn2",
    async run(c) {
      await turn(c, 5);
    },
  },
  {
    // through gate eight: the time stands on the arch, above the course
    name: "split",
    async run(c) {
      slim = true;
      const z = gate(7).z - 0.9,
        x = gate(7).x - 0.05;
      const e = ride(c, x, z, 8, 0.5);
      await mountain(c, { eye: e, passed: 8, split: ["19.08", "−0.34"], clear: true });
      await skier(c, "cj_ski_carve", x, z, 20);
      tracks(c, (q) => lineX(q) + (x - lineX(z)) * smooth(z + 9, z, q), z + 0.7, z + 9, 0.5);
      billow(c, x, z, 1);
    },
  },
  {
    name: "tuck",
    async run(c) {
      slim = true;
      const z = gate(15).z + 2.2,
        x = lerp(lineX(z), gate(15).x, 0.55);
      const e = ride(c, x, z, 15, 0.5);
      await mountain(c, { eye: e, passed: 15, clear: true });
      await skier(c, "cj_ski_tuck", x, z, -4);
      tracks(c, (q) => lineX(q) + (x - lineX(z)) * smooth(z + 9, z, q), z + 0.7, z + 9);
      spray(
        c,
        [...Array(12)].map((_, i) => ({
          p: Y(x + (i % 2 ? 0.2 : -0.2), z + 0.9 + i * 0.12, 0.08),
          s: 0.2 + i * 0.02,
          o: 0.24 - i * 0.018,
        })),
        [-1, 1].map((q) => ({
          from: Y(x + q * 0.2, z + 0.7, 0.03),
          dir: [q * 0.35, 0.3, 1.9] as V3,
          n: 320,
          sp: 0.5,
          size: 0.022,
        })),
      );
    },
  },
  {
    name: "win1",
    async run(c) {
      const z = FIN + 0.9,
        x = 0.2;
      const e = look(c, Y(-1.7, z - 5.4, 0.7), [1.05, fall(z) + 2.05, z + 3], 62, 0.92, 3);
      await mountain(c, { eye: e, passed: 24, mood: "up", back: true });
      await skier(c, "ski_tuck", x, z, -4);
      spray(
        c,
        [...Array(16)].map((_, i) => ({
          p: Y(x + (i % 2 ? 0.35 : -0.35) * (1 + i * 0.1), z + 0.8 + i * 0.16, 0.12 + i * 0.02),
          s: 0.4 + i * 0.09,
          o: 0.6 - i * 0.025,
        })),
        [{ from: Y(x, z + 0.6, 0.03), dir: [0, 0.5, 1.4], n: 200, sp: 1.1, size: 0.018 }],
      );
    },
  },
  {
    name: "win2",
    async run(c) {
      const z = FIN - 12,
        x = 0.35;
      const e = look(c, Y(-0.6, z - 4.9, 0.75), [0.6, fall(z) + 1.75, z + 1], 56, 0.92);
      await mountain(c, { eye: e, passed: 24, mood: "up", back: true });
      await skier(c, "ski_stop", x, z, 0);
      const R = rng(4),
        P: { p: V3; s: number; o: number }[] = [];
      for (let i = 0; i < 70; i++) {
        const a = (R() - 0.5) * 2.5,
          k = R();
        P.push({
          p: [
            x + a * (0.9 + k * 0.9),
            fall(z) + 0.1 + (0.12 + Math.abs(a) * 0.42) * (0.3 + k),
            z - 0.5 - k * 0.8,
          ],
          s: 0.4 + Math.abs(a) * 0.5 + k * 0.3,
          o: 0.7 - k * 0.3,
        });
      }
      spray(c, P, [
        { from: Y(x - 0.5, z - 0.4, 0.05), dir: [-1.6, 1.0, -2.0], n: 620, sp: 1.6, size: 0.026 },
        { from: Y(x + 0.5, z - 0.4, 0.05), dir: [1.6, 1.0, -2.0], n: 620, sp: 1.6, size: 0.026 },
        { from: Y(x, z - 0.5, 0.05), dir: [0, 0.2, -2.0], n: 300, sp: 0.8, size: 0.024 },
      ]);
    },
  },
  {
    name: "win3",
    async run(c) {
      const z = FIN - 12,
        x = 0.2;
      const e = look(c, Y(-1.9, z - 5.6, 1.0), [0.35, fall(z) + 2.35, z + 2], 56, 0.95);
      await mountain(c, { eye: e, passed: 24, mood: "up", back: true });
      await skier(c, "ski_win", x, z, 4);
      const R = rng(4);
      spray(
        c,
        [...Array(18)].map(() => ({
          p: [x + (R() - 0.5) * 5, fall(z) + 0.1 + R() * 0.2, z - 0.4 - R() * 1.4] as V3,
          s: 0.6 + R() * 0.8,
          o: 0.28,
        })),
      );
    },
  },
  {
    name: "loss1",
    async run(c) {
      const g = gate(18),
        z = g.z + 0.6,
        x = g.x + 0.2;
      const e = look(
        c,
        Y(x * 0.92, z + 6.0, 2.7),
        [mid(z - 14) * 0.2 + x * 0.75, hill(0, z - 12) + 1.2, z - 12],
        62,
      );
      await mountain(c, { eye: e, passed: 18 });
      await skier(c, "ski_carve", x, z, -14, { flip: true });
      tracks(c, (q) => lineX(q) + (x - lineX(z)) * smooth(z + 9, z, q), z + 0.7, z + 11, 0.5);
      spray(
        c,
        [...Array(18)].map((_, i) => ({
          p: Y(x - 0.5 - i * 0.07, z + 0.5 + i * 0.07, 0.14 + i * 0.015),
          s: 0.4 + i * 0.045,
          o: 0.6 - i * 0.022,
        })),
        [{ from: Y(x - 0.4, z + 0.3, 0.05), dir: [-1.4, 0.5, 1.1], n: 260, sp: 0.9 }],
      );
    },
  },
  {
    name: "loss2",
    async run(c) {
      const z = gate(18).z - 5.0,
        x = gate(18).x + 0.5;
      const e = look(c, Y(x + 0.9, z + 4.6, 2.1), [x - 0.1, hill(x, z - 10) + 1.6, z - 10], 60);
      await mountain(c, { eye: e, passed: 19, mood: "hush" });
      await skier(c, "ski_stop", x, z, 24);
      const R = rng(4);
      spray(
        c,
        [...Array(22)].map(() => {
          const a = (R() - 0.5) * 2.4,
            k = R();
          return {
            p: Y(x + a, z - 0.5 - k * 0.8, 0.08 + k * 0.14) as V3,
            s: 0.4 + k * 0.5,
            o: 0.4,
          };
        }),
        [{ from: Y(x, z - 0.4, 0.03), dir: [-0.6, 0.3, -1.1], n: 160, sp: 1.2, size: 0.016 }],
      );
    },
  },
  {
    name: "loss3",
    async run(c) {
      const z = gate(18).z - 3.2,
        x = gate(18).x + 0.3;
      const e = look(c, Y(x - 1.5, z - 5.4, 1.9), [x + 0.5, hill(x, z) + 1.75, z + 3], 56, 0.94);
      await mountain(c, { eye: e, passed: 19, mood: "hush", back: true });
      await skier(c, "ski_spent", x, z, 14);
    },
  },
];
