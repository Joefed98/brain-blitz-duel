/** Top Bins: the floodlit night stadium. Metres: x across, y up, z out from the goal line to the kicker. */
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
  type Ctx,
  type Shot,
  type V3,
} from "./kit";
import { dress, RED, KEEP, NAVY } from "./kits";
import { atlas, crowd, floodbank, type Fan } from "./crowd";

// Round 4: narrower and taller than a full-size goal (7.32 x 2.44), so it fills more of an upright phone.
const GW = 6.0,
  GH = 2.9,
  FOG = "#16244a";

/* ---------- pitch */
function pitch(c: Ctx, near: V3) {
  const n = noise2(3),
    W = 1024,
    H = 1536,
    X = 40,
    Z = 60; // 40 x 60 m
  const t = paint(W, H, (px, py) => {
    const x = (px / W - 0.5) * X,
      z = (py / H) * Z - 8;
    const st = Math.floor((z + 100) / 5.5) % 2,
      e = Math.abs((((z + 100) / 5.5) % 1) - 0.5) * 2;
    const band = lerp(st ? 1 : 0, 0.5, smooth(0.94, 1, e));
    const f = fbm(n, x * 2.2, z * 2.2, 4) - 0.47,
      g = n(px * 0.9, py * 0.9) - 0.5,
      w = fbm(n, x * 0.35 + 40, z * 0.35, 3) - 0.45;
    const k = 1 + f * 0.34 + g * 0.22 + w * 0.3;
    return [lerp(34, 58, band) * k + w * 14, lerp(88, 122, band) * k, lerp(30, 40, band) * k];
  });
  const m = new T.MeshStandardMaterial({
    map: t,
    roughness: 0.92,
    metalness: 0,
    envMapIntensity: 0.35,
  });
  const g = mesh(new T.PlaneGeometry(X, Z), m, [0, 0, Z / 2 - 8], { cast: false });
  g.rotation.x = -Math.PI / 2;
  c.scene.add(g);
  const far = mesh(new T.PlaneGeometry(200, 120), mat("#1c5a2a", 0.95), [0, -0.02, 20], {
    cast: false,
  });
  far.rotation.x = -Math.PI / 2;
  c.scene.add(far);
  // painted lines, a touch soft at the edge
  const lt = tex(64, 8, (q) => {
    const r = q.createLinearGradient(0, 0, 0, 8);
    r.addColorStop(0, "rgba(255,255,255,0)");
    r.addColorStop(0.18, "#fff");
    r.addColorStop(0.82, "#fff");
    r.addColorStop(1, "rgba(255,255,255,0)");
    q.fillStyle = r;
    q.fillRect(0, 0, 64, 8);
  });
  const lm = new T.MeshStandardMaterial({
    color: "#e9f0ee",
    map: lt,
    transparent: true,
    opacity: 0.93,
    roughness: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const line = (x0: number, z0: number, x1: number, z1: number, w = 0.12) => {
    const L = Math.hypot(x1 - x0, z1 - z0),
      q = mesh(new T.PlaneGeometry(L, w), lm, [(x0 + x1) / 2, 0.004, (z0 + z1) / 2], {
        cast: false,
      });
    q.rotation.set(-Math.PI / 2, 0, -Math.atan2(z1 - z0, x1 - x0));
    c.scene.add(q);
  };
  line(-20, 0, 20, 0);
  for (const [hw, d] of [
    [9.16, 5.5],
    [20.16, 16.5],
  ] as const) {
    line(-hw, d, hw, d);
    line(-hw, 0, -hw, d);
    line(hw, 0, hw, d);
  }
  const arc = mesh(
    new T.RingGeometry(9.09, 9.21, 64, 1, -Math.PI + 0.645, Math.PI - 1.29),
    lm.clone(),
    [0, 0.004, 11],
    { cast: false },
  );
  (arc.material as T.MeshStandardMaterial).map = null;
  arc.rotation.x = -Math.PI / 2;
  c.scene.add(arc);
  // real blades round the ball, thinning out
  const R = rng(9),
    N = 30000,
    bg = new T.BufferGeometry();
  bg.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.5, 0, 0, 0.5, 0, 0, 0.15, 1, 0.35, 0.5, 0, 0, -0.5, 0, 0, 0.15, 1, 0.35],
      3,
    ),
  );
  bg.setAttribute(
    "normal",
    new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3),
  );
  const im = new T.InstancedMesh(
      bg,
      new T.MeshStandardMaterial({ color: "#fff", roughness: 0.85, envMapIntensity: 0.4 }),
      N,
    ),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    C = new T.Color();
  for (let i = 0; i < N; i++) {
    const r = Math.sqrt(R()) * 4.6,
      a = R() * 6.283,
      x = near[0] + Math.cos(a) * r * 0.8,
      z = near[2] + 1.2 + Math.sin(a) * r;
    E.set(0, R() * 6.283, 0);
    const st = Math.floor((z + 100) / 5.5) % 2,
      h = (0.012 + R() * 0.014) * (1 - 0.6 * smooth(2.8, 4.6, r));
    im.setMatrixAt(
      i,
      M.compose(new T.Vector3(x, 0, z), Q.setFromEuler(E), new T.Vector3(0.006, h, 0.02)),
    );
    im.setColorAt(
      i,
      C.setRGB(0.045 + R() * 0.05, (st ? 0.19 : 0.12) + R() * 0.1, 0.016 + R() * 0.016),
    );
  }
  im.receiveShadow = true;
  c.scene.add(im);
}

/* ---------- goal */
const netT = () =>
  tex(
    256,
    256,
    (g) => {
      g.clearRect(0, 0, 256, 256);
      g.strokeStyle = "#fff";
      g.lineWidth = 9;
      g.lineCap = "round";
      const s = 64,
        k = s * 0.866;
      g.scale(256 / (((s * 2 * 1.732) / 1.732) * 2), 1);
      for (let i = -1; i < 5; i++)
        for (let j = -1; j < 5; j++) {
          const x = i * s + ((j & 1) * s) / 2,
            y = j * 64;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + s / 2, y + 22);
          g.lineTo(x + s, y);
          g.moveTo(x + s / 2, y + 22);
          g.lineTo(x + s / 2, y + 64);
          g.stroke();
        }
      void k;
    },
    { repeat: [1, 1] },
  );
interface GoalOpts {
  bulge?: { at: V3; r: number; d: number };
  corners?: [number, number];
  /** Round 2: the two targets while the kick is being drawn. */
  aiming?: boolean;
}
function goal(c: Ctx, o: GoalOpts = {}) {
  const post = mat("#f4f7fc", 0.28, 0, {
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1,
  });
  const g = new T.Group(),
    hw = GW / 2 + 0.06,
    r = 0.07,
    back = -2.2;
  g.add(
    rod([-hw, 0, 0], [-hw, GH + 0.06, 0], r, post, 24),
    rod([hw, 0, 0], [hw, GH + 0.06, 0], r, post, 24),
    rod([-hw - r, GH + 0.06, 0], [hw + r, GH + 0.06, 0], r, post, 24),
  );
  const st = mat("#aeb8ca", 0.4, 0.7);
  for (const s of [-1, 1]) {
    g.add(
      rod([s * hw, GH, 0], [s * hw * 1.02, GH, back + 0.9], 0.025, st),
      rod([s * hw * 1.05, 0, -3.2], [s * hw * 1.05, GH + 0.7, -3.2], 0.05, st),
    );
    g.add(rod([s * hw * 1.05, GH + 0.65, -3.2], [s * hw * 1.02, GH, back + 0.9], 0.012, st));
  }
  const t = netT();
  const cell = 0.3;
  const sheet = (nx: number, ny: number, f: (u: number, v: number) => V3, w: number, h: number) => {
    const p: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        let q = f(i / nx, j / ny);
        if (o.bulge) {
          const b = o.bulge,
            d = Math.hypot(q[0] - b.at[0], q[1] - b.at[1], (q[2] - b.at[2]) * 0.8),
            k = Math.exp(-(d * d) / (b.r * b.r));
          q = [q[0] + k * b.d * 0.12 * Math.sign(b.at[0]), q[1] + k * b.d * 0.1, q[2] - k * b.d];
        }
        p.push(...q);
        uv.push(((i / nx) * w) / cell / 2, ((j / ny) * h) / cell / 2);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
    const b = new T.BufferGeometry();
    b.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    b.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    b.setIndex(ix);
    b.computeVertexNormals();
    const m = new T.Mesh(
      b,
      new T.MeshStandardMaterial({
        map: t,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        roughness: 0.8,
        color: "#ffffff",
        opacity: 0.8,
        envMapIntensity: 1.2,
      }),
    );
    m.renderOrder = 4;
    g.add(m);
  };
  const sag = (u: number, v: number) => 0.1 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
  const zt = back + 0.9; // the roof of the net runs back, then the net falls to the turf
  sheet(
    90,
    40,
    (u, v) => [lerp(-hw, hw, u), GH * v, lerp(back, zt, Math.pow(v, 1.4)) - sag(u, v) * 2],
    GW,
    2.7,
  );
  sheet(90, 16, (u, v) => [lerp(-hw, hw, u), GH + 0.05 - sag(u, v) * 1.6, lerp(zt, 0, v)], GW, 1.3);
  for (const s of [-1, 1])
    sheet(
      20,
      30,
      (u, v) => [
        s * hw + s * 0.03 * Math.sin(u * 3.1),
        GH * v,
        lerp(0, lerp(back, zt, Math.pow(v, 1.4)), u),
      ],
      2,
      GH,
    );
  // the two top corners: the mouth of the net there catches a little gold light
  const ct = tex(256, 256, (q) => {
    q.translate(0, 0);
    const r2 = q.createRadialGradient(0, 0, 40, 0, 0, 250);
    r2.addColorStop(0, "rgba(255,255,255,.55)");
    r2.addColorStop(0.7, "rgba(255,255,255,.34)");
    r2.addColorStop(0.93, "rgba(255,255,255,.26)");
    r2.addColorStop(0.95, "rgba(255,255,255,.95)");
    r2.addColorStop(0.985, "rgba(255,255,255,.95)");
    r2.addColorStop(1, "rgba(255,255,255,0)");
    q.fillStyle = r2;
    q.fillRect(0, 0, 256, 256);
  });
  // round 2: while aiming, the same quarter circle is painted solid enough to hold against a bright crowd
  const cc = tex(256, 256, (q) => {
    const r2 = q.createRadialGradient(0, 0, 0, 0, 0, 252);
    r2.addColorStop(0, "rgba(255,205,96,.5)");
    r2.addColorStop(0.9, "rgba(255,200,84,.3)");
    r2.addColorStop(0.925, "rgba(255,214,112,.95)");
    r2.addColorStop(0.985, "rgba(255,214,112,.95)");
    r2.addColorStop(1, "rgba(255,214,112,0)");
    q.fillStyle = r2;
    q.fillRect(0, 0, 256, 256);
  });
  (o.corners ?? [0.5, 0.5]).forEach((op, i) => {
    const s = i ? 1 : -1,
      R0 = o.aiming ? 0.72 : 0.62;
    const m = new T.Mesh(
      new T.PlaneGeometry(R0, R0),
      new T.MeshBasicMaterial({
        map: o.aiming ? cc : ct,
        color: o.aiming
          ? new T.Color("#ffffff")
          : new T.Color("#ffcf6b").multiplyScalar(op > 0.8 ? 2 : 1),
        transparent: true,
        opacity: o.aiming ? 0.8 : op,
        depthWrite: false,
        side: T.DoubleSide,
        blending: o.aiming ? T.NormalBlending : T.AdditiveBlending,
        fog: false,
      }),
    );
    m.position.set(s * (GW / 2 - R0 / 2), GH - R0 / 2, -0.02);
    m.scale.x = -s;
    m.renderOrder = 5;
    g.add(m);
  });
  c.scene.add(g);
  return g;
}

/* ---------- stadium */
interface Kick {
  lit: ("goal" | "gold" | "miss" | "next" | "off")[];
}
async function stadium(
  c: Ctx,
  eye: V3,
  k: Kick,
  o: {
    cheer?: boolean;
    hush?: boolean;
    seed?: number;
    pitchL?: number;
    lampX?: number;
    mast?: number;
    /** Height of the roof lip that carries the kick lamps. */
    fy?: number;
    mastY?: number;
  } = {},
) {
  const s = c.scene;
  const n = noise2(12);
  dome(
    s,
    paint(1024, 512, (x, y) => {
      const v = 1 - y / 512,
        h = clamp((v - 0.5) * 2),
        cl = fbm(n, x / 90, y / 34, 5),
        q = Math.exp(-h * 5);
      const m = smooth(0.4, 0.72, cl) * 0.85 * Math.exp(-h * 1.6);
      return [4 + 26 * q + 26 * m, 8 + 42 * q + 36 * m, 22 + 84 * q + 58 * m];
    }),
  );
  s.fog = new T.Fog(FOG, 40, 150);
  const conc = mat("#1a2440", 0.9, 0, { envMapIntensity: 0.4 }),
    dark = mat("#0c1226", 0.8, 0, { envMapIntensity: 0.4 }),
    steel = mat("#33415f", 0.45, 0.8),
    stair = mat("#6b7ca6", 0.8, 0);
  // a bowl: the end stand, bending round into the sides
  const plan = (u: number, d: number): [number, number, number] => {
    // u along the front (m), d back from it
    const L = 17,
      R = 11; // straight half, corner radius
    const a = clamp((Math.abs(u) - L) / R, 0, 1.45),
      sg = Math.sign(u) || 1,
      ex = Math.max(0, Math.abs(u) - L - R * 1.45);
    if (Math.abs(u) <= L) return [u, -7.4 - d, 0];
    const cx = L + Math.sin(a) * (R + d),
      cz = -7.4 + R - Math.cos(a) * (R + d);
    return [sg * (cx + Math.cos(a) * ex), cz + Math.sin(a) * ex, a * sg];
  };
  const ribbon = (
    d0: number,
    y0: number,
    d1: number,
    y1: number,
    m: T.Material,
    um = 60,
    uvw = 1,
  ) => {
    const N = 96,
      p: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = lerp(-um, um, i / N);
      const a = plan(u, d0),
        b = plan(u, d1);
      p.push(a[0], y0, a[1], b[0], y1, b[1]);
      uv.push((i / N) * uvw, 0, (i / N) * uvw, 1);
    }
    for (let i = 0; i < N; i++) {
      const a = i * 2;
      ix.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const x = mesh(g, m, undefined, { cast: false });
    (x.material as T.Material).side = T.DoubleSide;
    s.add(x);
    return x;
  };
  const fans: Fan[] = [],
    R = rng(o.seed ?? 4);
  const tier = (
    d0: number,
    y0: number,
    rows: number,
    rise: number,
    tread: number,
    fill: number,
  ) => {
    for (let r = 0; r < rows; r++) {
      const d = d0 + r * tread,
        y = y0 + r * rise;
      ribbon(d, y, d + tread, y, conc);
      ribbon(d + tread, y, d + tread, y + rise, dark);
      for (let u = -34; u < 34; u += 0.56) {
        const ais = Math.abs(((u + 200.25) % 8.5) - 4.25) < 0.4; // stairways
        if (ais || R() > fill) continue;
        const q = plan(u + (R() - 0.5) * 0.12, d + tread * 0.45);
        fans.push({
          at: [q[0], y + (o.cheer && R() < 0.3 ? R() * 0.22 : 0), q[1]],
          lit: 0.62 + 0.36 * Math.exp(-r / 16) + R() * 0.12,
        });
      }
      if (r % 1 === 0)
        for (let u = -30; u < 34; u += 8.5) {
          const q = plan(u, d + tread * 0.5);
          const st = mesh(
            new T.BoxGeometry(0.72, rise * 0.5, tread * 0.5),
            stair,
            [q[0], y + rise * 0.25, q[1]],
            { cast: false },
          );
          st.rotation.y = -q[2];
          s.add(st);
        }
    }
  };
  const rows = Math.min(10, Math.floor(((o.fy ?? 6.55) - 3) / 0.44)); // a lower roof covers fewer of them
  tier(1.2, 1.15, rows, 0.44, 0.72, 0.97);
  // front wall with an LED board, fascia between the tiers with the ten kick lamps
  const led = (txt: boolean) => {
    const t = tex(4096, 128, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, "#0c1a48");
      q.addColorStop(1, "#142a6e");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      if (txt) {
        g.font = "italic 800 92px Archivo";
        g.textBaseline = "middle";
        g.textAlign = "center";
        for (let i = 0; i < 8; i++) {
          g.fillStyle = "#EEF2FF";
          g.fillText("JOULZ", 256 + i * 512, h / 2 + 6);
          g.fillStyle = "#22E4FF";
          g.beginPath();
          const x = 512 * i + 12,
            y = 20;
          g.moveTo(x + 26, y);
          g.lineTo(x - 10, y + 50);
          g.lineTo(x + 12, y + 50);
          g.lineTo(x - 2, y + 90);
          g.lineTo(x + 36, y + 36);
          g.lineTo(x + 14, y + 36);
          g.fill();
        }
      }
      g.fillStyle = "rgba(0,0,0,.28)";
      for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4);
    });
    return new T.MeshBasicMaterial({ map: t, color: new T.Color(1.25, 1.25, 1.25), fog: false });
  };
  ribbon(0, 0.1, 0, 1.05, led(true), 60, 3); // the advertising board, clear of the net's foot
  ribbon(0.02, 1.05, 0.3, 1.1, steel);
  ribbon(1.2, 0, 1.2, 1.35, dark);
  // the roof: a deep canopy whose lip carries the ten kick lamps, open sky over it
  const f0 = 6.2,
    fy = o.fy ?? 6.55,
    edge = new T.MeshBasicMaterial({
      color: new T.Color("#35cfff").multiplyScalar(1.25),
      fog: false,
    });
  ribbon(f0, fy, f0, fy + 1.22, mat("#0f1a3a", 0.42, 0.35));
  ribbon(f0, fy, 11.5, fy - 0.5, mat("#18244a", 0.8));
  ribbon(f0, fy + 1.22, 14, fy + 1.0, mat("#121d40", 0.5, 0.4));
  ribbon(8.7, fy - 2.15, 8.9, fy, mat("#0a1024", 0.9));
  ribbon(f0 - 0.02, fy + 0.0, f0 - 0.02, fy + 0.07, edge);
  ribbon(f0 - 0.02, fy + 1.15, f0 - 0.02, fy + 1.22, edge);
  // strip lights under the canopy light the people below
  ribbon(
    f0 + 0.9,
    fy - 0.12,
    f0 + 1.15,
    fy - 0.14,
    new T.MeshBasicMaterial({ color: new T.Color("#fff3da").multiplyScalar(1.6), fog: false }),
  );
  for (let u = -33; u <= 33; u += 4.7) {
    const a = plan(u, f0 + 0.2),
      b = plan(u, 11.6);
    s.add(
      rod([a[0], fy + 1.2, a[1]], [b[0], fy + 2.3, b[1]], 0.07, steel, 6),
      rod([b[0], fy, b[1]], [b[0], fy + 2.4, b[1]], 0.09, steel, 6),
    );
  }
  const pitchL = o.pitchL ?? 0.86,
    zf = -7.4 - f0 + 0.05,
    ly = fy + 0.61;
  k.lit.forEach((st, i) => {
    const x = (i - 4.5) * pitchL + (o.lampX ?? 0),
      on = st === "goal" || st === "gold",
      col = st === "gold" ? "#ffb52e" : "#ffffff";
    const cup = mesh(
      new T.CylinderGeometry(0.35, 0.35, 0.1, 32),
      mat("#070c1b", 0.4, 0.6),
      [x, ly, zf],
      { cast: false },
    );
    cup.rotation.x = Math.PI / 2;
    s.add(cup);
    const lens = new T.Mesh(
      new T.CircleGeometry(on ? 0.31 : 0.27, 32),
      new T.MeshBasicMaterial({
        color: on
          ? new T.Color(col).multiplyScalar(st === "gold" ? 1.25 : 1.5)
          : new T.Color(st === "miss" ? "#26314f" : "#16203f"),
        fog: false,
      }),
    );
    lens.position.set(x, ly, zf + 0.07);
    s.add(lens);
    if (!on) {
      const ring = new T.Mesh(
        new T.RingGeometry(0.27, 0.335, 32),
        new T.MeshBasicMaterial({
          color:
            st === "next"
              ? new T.Color("#ffffff")
              : new T.Color(st === "miss" ? "#1d2746" : "#5a6c9c"),
          fog: false,
        }),
      );
      ring.position.copy(lens.position);
      s.add(ring);
    } else s.add(glow(col, 1.7, 0.5, [x, ly, zf + 0.2]));
  });
  // two floodlight masts over the roof
  for (const sd of [-1, 1]) {
    const x = sd * (o.mast ?? 5.9),
      y = o.mastY ?? 11.6,
      z = -24;
    for (const dx of [-0.5, 0.5])
      s.add(rod([x + dx, 0, z - 0.6], [x + dx * 0.8, y, z - 0.5], 0.11, steel, 8));
    for (let i = 6; i < 11; i += 0.9)
      s.add(rod([x - 0.5, i, z - 0.55], [x + 0.5, i + 0.9, z - 0.55], 0.05, steel, 6));
    floodbank(s, [x, y, z], [x * 0.2, 0, 10], 6, 4, {
      pitch: 0.62,
      bloom: 1.05,
      shaft: 1,
      len: 46,
      op: 0.2,
    });
  }
  // a second pair low on the roof lip further round the bowl
  for (const sd of [-1, 1]) {
    const q = plan(sd * 21, f0 + 0.4);
    floodbank(s, [q[0], fy + 1.9, q[1]], [0, 0, 10], 7, 1, { pitch: 0.5, bloom: 0.8 });
  }
  if (o.cheer)
    for (const [x, tx, tz] of [
      [-9, 5, -40],
      [-4.2, -12, -34],
      [4.2, 12, -34],
      [9, -5, -40],
    ] as const)
      beam(s, [x, fy + 1.3, -7.4 - f0 - 1], [tx, 30, tz], 0.22, 1.9, "#9fc4ff", 0.34);
  const at = await atlas(
    c,
    [
      { shirt: "#1b3f9c" },
      { shirt: "#22418f" },
      { shirt: "#e9edf6" },
      { shirt: "#152a66" },
      { shirt: "#d8a63c" },
      { shirt: "#2f6bd8" },
      { shirt: "#c23342" },
      { shirt: "#39415a" },
    ],
    { power: 2.6, amb: 1.3, from: [1, 5, 5] },
  );
  crowd(c, at, fans, {
    eye,
    seed: 8,
    fog: { color: FOG, near: 30, far: 95, max: 0.55 },
    mix: o.cheer
      ? [0.52, 0.12, 0.34, 0.02]
      : o.hush
        ? [0.02, 0.2, 0.02, 0.76]
        : [0.16, 0.42, 0.18, 0.24],
  });
  // flags and scarves held up in the crowd
  const flagT = (a: string, b: string) =>
    tex(128, 80, (g) => {
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 80);
      g.fillStyle = b;
      g.fillRect(0, 27, 128, 26);
      const q = g.createLinearGradient(0, 0, 128, 0);
      [0, 0.2, 0.45, 0.7, 1].forEach((x, i) =>
        q.addColorStop(x, i % 2 ? "rgba(0,0,0,.3)" : "rgba(255,255,255,.12)"),
      );
      g.fillStyle = q;
      g.fillRect(0, 0, 128, 80);
    });
  const FL = [
    flagT("#1b3f9c", "#e9edf6"),
    flagT("#e9edf6", "#1b3f9c"),
    flagT("#152a66", "#e3b04b"),
  ];
  if (!o.hush)
    for (let i = 0; i < 20; i++) {
      const u = -20 + (i / 20) * 40 + R() * 1.4,
        r = Math.min(2 + R() * 6, rows - 1.5),
        q = plan(u, 1.2 + r * 0.72),
        y = 1.15 + r * 0.44 + (rows < 10 ? 1.5 : 2.3),
        g = new T.PlaneGeometry(1.35, 0.85, 14, 4),
        P = g.getAttribute("position");
      for (let j = 0; j < P.count; j++)
        P.setZ(j, Math.sin(P.getX(j) * 4 + i) * 0.14 * (P.getX(j) + 0.85));
      g.computeVertexNormals();
      const f = mesh(
        g,
        new T.MeshStandardMaterial({ map: FL[i % 3]!, side: T.DoubleSide, roughness: 0.8 }),
        [q[0] + 0.85, y + 0.4, q[1]],
        { cast: false },
      );
      f.rotation.set(0, (R() - 0.5) * 0.8, (R() - 0.5) * 0.4);
      s.add(f, rod([q[0], y - 1.2, q[1]], [q[0], y + 0.95, q[1]], 0.02, steel, 6));
    }
}

/** A stage light's shaft through the night air. */
function beam(s: T.Object3D, a: V3, b: V3, r0: number, r1: number, col: string, op: number) {
  const A = new T.Vector3(...a),
    d = new T.Vector3(...b).sub(A),
    L = d.length(),
    g = new T.CylinderGeometry(r1, r0, L, 28, 1, true);
  g.translate(0, L / 2, 0);
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { c: { value: new T.Color(col) }, a: { value: op } },
    vertexShader:
      "varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
    fragmentShader:
      "uniform vec3 c; uniform float a; varying vec2 u; varying vec3 n,v; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),1.5); gl_FragColor=vec4(c*pow(1.-u.y,1.5)*e*a,1.); }",
  });
  const x = new T.Mesh(g, m);
  x.position.copy(A);
  x.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  x.renderOrder = 1;
  s.add(x, glow(col, 1.6, 0.8, a));
}
function lights(c: Ctx, at: V3, half = 11) {
  envFrom(
    c.host,
    "#24386e",
    "#31508f",
    "#163a1c",
    [
      { dir: [-0.8, 0.9, 0.5], size: 7, color: "#f2f6ff", power: 13 },
      { dir: [0.9, 0.9, 0.4], size: 7, color: "#f2f6ff", power: 13 },
      { dir: [0, 0.75, -1], size: 9, color: "#dbe7ff", power: 9 },
    ],
    0.62,
  );
  sun(c.scene, "#f3f7ff", 2.5, [-13, 24, 15], at, half, { radius: 4 });
  sun(c.scene, "#e8f0ff", 1.5, [15, 22, 9], at, half, { radius: 5, map: 2048 });
  const rim = new T.DirectionalLight("#a9c8ff", 1.9);
  rim.position.set(3, 16, -22);
  c.scene.add(rim);
}

/**
 * Round 4's match ball: a true sphere of six interlocking panels with S-curved, sunken seams, a dimpled skin, and one big
 * three-bladed print to a panel. The design is ours: cobalt, coral and gold blades on white, a fine keyline inside each.
 */
let ballMat: T.MeshPhysicalMaterial | null = null;
function matchBall(): T.MeshPhysicalMaterial {
  if (ballMat) return ballMat;
  const W = 2048,
    H = 1024,
    warp = 0.2;
  const INK = [
    [18, 62, 214],
    [240, 62, 44],
    [250, 178, 22],
  ];
  const at = (x: number, y: number) => {
    const u = (x / W) * Math.PI * 2,
      v = (y / H) * Math.PI;
    const q = [-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)];
    const p = q.map((a, i) => a + warp * Math.sin(3.4 * q[(i + 1) % 3]! + 0.5 * i));
    const m = p.map(Math.abs),
      k = m[0]! > m[1]! ? (m[0]! > m[2]! ? 0 : 2) : m[1]! > m[2]! ? 1 : 2;
    const e = Math.min(m[k]! - m[(k + 1) % 3]!, m[k]! - m[(k + 2) % 3]!); // 0 on a seam
    return { q, p, k, e, sg: Math.sign(p[k]!) };
  };
  const colour = paint(W, H, (x, y) => {
    const { p, k, e, sg } = at(x, y);
    const a = (p[(k + 1) % 3]! / Math.abs(p[k]!)) * sg,
      b = p[(k + 2) % 3]! / Math.abs(p[k]!),
      r = Math.hypot(a, b),
      th = Math.atan2(b, a) + r * 1.5 + k * 0.7 + (sg > 0 ? 0 : 1.05);
    const t = ((((th / (Math.PI * 2)) * 3) % 1) + 1) % 1; // three blades, sweeping out from the middle of the panel
    const w = 0.62 * smooth(0.02, 0.3, r) * (1 - smooth(0.66, 1.12, r) * 0.72);
    const c = Math.abs(t - 0.5),
      px = 0.012 / Math.max(r, 0.12);
    const on = smooth(w / 2 + px, w / 2 - px, c),
      line =
        smooth(px, 0, Math.abs(c - w * 0.32) - 0.014 / Math.max(r, 0.2)) * smooth(0.2, 0.34, r),
      echo =
        smooth(px, 0, Math.abs(c - w / 2 - 0.055) - 0.011 / Math.max(r, 0.2)) *
        smooth(0.3, 0.42, r);
    const ink = INK[k]!,
      ink2 = INK[(k + 1) % 3]!,
      dk = 1 - 0.3 * smooth(0.25, 1.0, r); // each blade deepens to its tip
    let o = [247, 249, 252];
    o = o.map((v, i) => lerp(v, i < 3 ? [16, 22, 48][i]! : v, echo));
    o = o.map((v, i) => lerp(v, ink[i]! * dk, on));
    o = o.map((v, i) => lerp(v, lerp(ink2[i]!, 255, 0.72), on * line));
    const s = smooth(0.006, 0.02, e); // the seam itself, a soft grey groove
    return o.map((v, i) => lerp([112, 118, 134][i]!, v, s));
  });
  const bump = paint(
    W,
    H,
    (x, y) => {
      const { q, e } = at(x, y),
        f = 58,
        d =
          0.5 +
          0.5 * Math.sin(q[0]! * f) * Math.sin(q[1]! * f + 1) +
          0.5 * Math.sin(q[2]! * f + 2) * Math.sin(q[0]! * f + 4);
      const g = 235 * smooth(0, 0.045, e) + 14 * clamp(d);
      return [g, g, g];
    },
    { linear: true },
  );
  return (ballMat = new T.MeshPhysicalMaterial({
    map: colour,
    bumpMap: bump,
    bumpScale: 1.6,
    roughness: 0.34,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.1,
  }));
}
export function football(at: V3, spin: V3 = [0.5, 0.4, 0], r = 0.16): T.Mesh {
  const m = mesh(new T.SphereGeometry(r, 96, 64), matchBall(), at);
  m.rotation.set(...spin);
  return m;
}

const K = (s: string): Kick => ({
  lit: [...s].map(
    (x) => ({ g: "goal", G: "gold", x: "miss", n: "next", ".": "off" })[x] as Kick["lit"][number],
  ),
});

const btn = (on: 0 | 1) =>
  `<div class="btns" style="left:12px;bottom:14px"><div class="b ${on ? "" : "on"}">Direct</div></div><div class="btns" style="right:12px;bottom:14px"><div class="b ${on ? "on" : ""}">Short pass</div></div>`;

const BALL: V3 = [0.1, 0.16, 13.2];
const HERO: V3 = [-0.6, 0, 13.75];
const isTall = (c: Ctx) => c.size.h / c.size.w > 1.8;
/** The play camera: over the kicker's shoulder, the goal edge to edge. */
function playCam(c: Ctx): V3 {
  const tall = isTall(c),
    D = 22.6,
    h = tall ? 3.5 : 2.6,
    eye: V3 = [0.12, h, D],
    f = (c.size.w / 2 / 3.2) * D, // px per metre at one metre
    drop = tall ? 224 : 156; // the horizon's height above the middle of the play area, px
  c.cam(eye, [0.02, h - (drop / f) * D, 0], (2 * Math.atan(c.size.h / 2 / f) * 180) / Math.PI);
  return eye;
}
/** The stand as the play camera frames it: the kick lamps just inside the top of the screen. */
const bowl = (tall: boolean) => ({
  pitchL: 0.88,
  fy: tall ? 6.45 : 4.9,
  mast: 4.4,
  mastY: tall ? 9.2 : 7.0,
});
interface Play {
  kicks: string;
  /** How far the wall is into its jump: 0 on the grass, 1 at the top. */
  jump?: number;
  keeper?: { pose?: string; at: V3; yaw?: number; mirror?: boolean };
  hero?: { pose?: string; at?: V3; yaw?: number };
  ball?: V3;
  spin?: V3;
  wake?: V3[];
  aiming?: boolean;
  corners?: [number, number];
  bulge?: GoalOpts["bulge"];
  cheer?: boolean;
}
async function play(c: Ctx, o: Play) {
  const tall = isTall(c),
    eye = playCam(c);
  lights(c, [0, 0, 8], 11);
  pitch(c, BALL);
  goal(c, { corners: o.corners, aiming: o.aiming, bulge: o.bulge });
  await stadium(c, eye, K(o.kicks), {
    cheer: o.cheer,
    ...bowl(tall),
  });
  const j = o.jump ?? 0;
  for (let i = 0; i < 4; i++) {
    const x = -0.3 + (i - 1.5) * 0.6,
      z = 6.7 + (i % 2) * 0.06;
    put(
      c.scene,
      dress(await glb(`${j ? "jump" : "wall"}${i}`), { ...RED, num: String([4, 5, 8, 9][i]) }),
      [x, j ? (j - 0.6) * 0.34 + [0.02, 0.06, 0, 0.05][i]! : 0, z],
      (Math.atan2(BALL[0] - x, BALL[2] - z) * 180) / Math.PI + (i - 1.5) * 2,
    );
    c.scene.add(contact([x, 0.006, z], j ? 1.1 : 0.95, 0.75, j ? 0.32 : 0.62));
  }
  const k = o.keeper ?? { at: [1.75, 0, 0.35] as V3 };
  await man(c, k.pose ?? "keeper_ready", KEEP, k.at, k.yaw ?? 3, k.at[1] ? 0.35 : 0.55, k.mirror);
  const h = o.hero ?? {};
  await man(c, h.pose ?? "hero_ready", { ...NAVY, num: "10" }, h.at ?? HERO, h.yaw ?? 172, 0.7);
  const b = o.ball ?? BALL;
  c.scene.add(football(b, o.spin ?? [0.45, 0.9, 0.2]));
  if (b[1] < 0.2) c.scene.add(contact([b[0], 0.03, b[2]], 0.5, 0.42, 0.8));
  else if (b[2] > 0) c.scene.add(contact([b[0], 0.006, b[2]], 0.55, 0.42, 0.42));
  if (o.wake) trail(c, [b, ...o.wake], 0.13);
}
/** The player's own drawn line, as their finger left it: one solid stroke, thick at the ball. */
function stroke(c: Ctx, pts: [number, number][], op = 1) {
  const crv = new T.CatmullRomCurve3(
      pts.map((p) => new T.Vector3(p[0], p[1], 0)),
      false,
      "centripetal",
    ),
    N = 90,
    L: string[] = [],
    R: string[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      p = crv.getPointAt(t),
      d = crv.getTangentAt(t),
      w = lerp(4.2, 1.7, t);
    L.push(`${(p.x - d.y * w).toFixed(2)},${(p.y + d.x * w).toFixed(2)}`);
    R.unshift(`${(p.x + d.y * w).toFixed(2)},${(p.y - d.x * w).toFixed(2)}`);
  }
  const e = pts[pts.length - 1]!,
    P = [...L, ...R].join(" ");
  c.hud.insertAdjacentHTML(
    "beforeend",
    `<svg width="${c.size.w}" height="${c.size.h}" style="position:absolute;inset:0;opacity:${op}"><defs><linearGradient id="sg" gradientUnits="userSpaceOnUse" x1="0" y1="${pts[0]![1]}" x2="0" y2="${e[1]}"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><polygon points="${P}" fill="none" stroke="#04060C" stroke-opacity=".28" stroke-width="3" stroke-linejoin="round"/><polygon points="${P}" fill="url(#sg)"/></svg>`,
  );
}

async function man(
  c: Ctx,
  name: string,
  k: Parameters<typeof dress>[1],
  at: V3,
  yaw: number,
  dark = 0.6,
  mirror = false,
) {
  const o = dress(await glb(name), k);
  put(c.scene, o, at, yaw);
  if (mirror) o.scale.x = -1;
  c.scene.add(
    contact(
      [at[0], 0.006, at[2]],
      name.includes("slide") || name.includes("knees") ? 1.3 : 1.05,
      0.95,
      dark,
    ),
  );
  return o;
}
/** The ball's wake: a soft white ribbon that thins behind it. */
function trail(c: Ctx, pts: V3[], w: number) {
  const crv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
    N = 40,
    p: number[] = [],
    col: number[] = [],
    ix: number[] = [],
    e = c.host.camera.position;
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = crv.getPoint(t),
      d = crv.getTangent(t),
      s = d
        .clone()
        .cross(a.clone().sub(e))
        .normalize()
        .multiplyScalar(w * (1 - t * 0.75));
    p.push(a.x + s.x, a.y + s.y, a.z + s.z, a.x, a.y, a.z, a.x - s.x, a.y - s.y, a.z - s.z);
    const k = Math.pow(1 - t, 1.5) * 0.42;
    col.push(0, 0, 0, k, k, k * 1.08, 0, 0, 0);
    if (i)
      for (const j of [0, 1]) {
        const q = (i - 1) * 3 + j;
        ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  m.renderOrder = 7;
  c.scene.add(m);
}
/** The tenth kick at the top corner: past the keeper's glove, or on to it. */
async function corner(c: Ctx, scored: boolean) {
  const tall = isTall(c),
    sd = scored ? 1 : -1,
    eye: V3 = [sd * 0.2, 1.0, tall ? 8.8 : 8.4];
  c.cam(eye, [sd * 1.35, tall ? 2.05 : 1.95, 0], tall ? 37 : 31);
  lights(c, [sd * 1.5, 0, 1], 7);
  pitch(c, [sd * 0.8, 0, 6.2]);
  const hit: V3 = scored ? [2.68, 2.5, -1.2] : [-2.33, 2.36, 0.62];
  goal(
    c,
    scored
      ? { corners: [0, 1], bulge: { at: [2.66, 2.42, -1.35], r: 0.75, d: 0.65 } }
      : { corners: [0, 0] },
  );
  await stadium(c, eye, K(scored ? "gGggGgGggG" : "gGxgxggxgn"), {
    cheer: scored,
    pitchL: tall ? 0.72 : 0.78,
    lampX: sd * 2.95,
    mast: 8.4,
  });
  const kx = scored ? -0.3 : -0.5;
  await man(c, "keeper_dive", KEEP, [kx, scored ? 0.18 : 0.6, 0.5], 0, 0.35, !scored);
  c.scene.add(football(hit, [0.9, 0.3, 0.8]));
  if (scored) trail(c, [hit, [2.62, 2.52, 0.2], [2.45, 2.35, 2.2], [2.0, 2.0, 4.4]], 0.12);
  else trail(c, [hit, [-2.2, 2.28, 2.0], [-1.8, 2.0, 3.8], [-1.3, 1.65, 5.6]], 0.12);
}
const MID = "gGxgGn....";

export const shots: Shot[] = [
  {
    name: "start",
    async run(c) {
      await play(c, { kicks: "n........." });
      c.hud.innerHTML = btn(0);
    },
  },
  {
    name: "mid",
    async run(c) {
      await play(c, { kicks: MID, aiming: true });
      const a = screen(c, BALL),
        e = screen(c, [2.68, 2.6, 0]),
        w = c.size.w,
        q = (u: number, x: number): [number, number] => [x * w, lerp(a[1], e[1], u)];
      c.hud.innerHTML = btn(0);
      stroke(c, [[a[0] + 14, a[1] - 24], q(0.28, 0.745), q(0.52, 0.9), q(0.78, 0.95), e]);
    },
  },
  // the kick as it plays, four beats
  {
    name: "m1",
    async run(c) {
      await play(c, { kicks: MID, hero: { pose: "hero_back", at: [-0.27, 0, 13.42], yaw: 180 } });
    },
  },
  {
    name: "m2",
    async run(c) {
      await play(c, {
        kicks: MID,
        jump: 0.55,
        hero: { pose: "hero_follow", at: [-0.2, 0, 13.2], yaw: 184 },
        keeper: { at: [1.5, 0, 0.35], yaw: 0 },
        ball: [1.0, 1.55, 9.3],
        spin: [1.2, 0.7, 0.3],
        wake: [
          [1.02, 1.22, 10.4],
          [0.72, 0.72, 11.7],
          [0.3, 0.28, 12.8],
        ],
      });
    },
  },
  {
    name: "m3",
    async run(c) {
      await play(c, {
        kicks: MID,
        jump: 1,
        corners: [0.3, 0.9],
        hero: { pose: "hero_watch", at: [-0.5, 0, 12.7], yaw: 176 },
        keeper: { pose: "keeper_dive", at: [0.72, 0.16, 0.45], yaw: 0 },
        ball: [2.42, 2.62, 2.2],
        spin: [2.1, 0.2, 0.9],
        wake: [
          [2.3, 2.62, 4.2],
          [2.0, 2.52, 6.0],
          [1.5, 2.15, 8.0],
        ],
      });
    },
  },
  {
    name: "m4",
    async run(c) {
      await play(c, {
        kicks: "gGxgGG....",
        corners: [0, 1],
        cheer: true,
        bulge: { at: [2.66, 2.42, -1.35], r: 0.75, d: 0.65 },
        hero: { pose: "hero_arms", at: [-0.42, 0, 12.6], yaw: 178 },
        keeper: { pose: "keeper_land", at: [1.35, 0, 0.7], yaw: 0 },
        ball: [2.62, 2.44, -1.3],
        spin: [0.9, 0.3, 0.8],
      });
    },
  },
  {
    name: "win1",
    async run(c) {
      await corner(c, true);
    },
  },
  {
    name: "win2",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8,
        eye: V3 = [0.4, 0.7, 16.2];
      c.cam(eye, [-0.42, tall ? 1.6 : 1.5, 8], tall ? 47 : 41);
      lights(c, [0, 0, 11], 9);
      pitch(c, [0, 0, 14.4]);
      goal(c, { corners: [0, 0] });
      await stadium(c, eye, K("gGggGgGggG"), { cheer: true, pitchL: tall ? 1.0 : 1.12, mast: 6.6 });
      await man(c, "scorer_slide", { ...NAVY, num: "10" }, [0.02, 0, 12.6], 4);
      await man(c, "mate_wings", { ...NAVY, num: "7" }, [-1.35, 0, 9.6], 14);
      await man(c, "mate_leap", { ...NAVY, num: "9" }, [1.25, 0, 9.7], -10, 0.4);
      await man(c, "mate_run0", { ...NAVY, num: "11" }, [0.35, 0, 7.4], 0);
      await man(c, "mate_run1", { ...NAVY, num: "3" }, [-2.6, 0, 6.6], 22);
      await man(c, "mate_run0", { ...NAVY, num: "6" }, [2.7, 0, 6.4], -20);
      await man(c, "keeper_knees", KEEP, [0.4, 0, 0.6], 10);
      c.scene.add(football([2.85, 0.13, -1.55]));
    },
  },
  {
    name: "win3",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8,
        eye = playCam(c);
      lights(c, [0, 0, 9], 11);
      pitch(c, [0, 0, 16]);
      goal(c, { corners: [0, 0] });
      await stadium(c, eye, K("gGggGgGggG"), {
        cheer: true,
        seed: 9,
        ...bowl(tall),
      });
      await man(c, "scorer_slide", { ...NAVY, num: "10" }, [0, 0, 13.6], 0);
      await man(c, "mate_leap", { ...NAVY, num: "9" }, [0.98, 0, 12.5], -34, 0.25);
      await man(c, "mate_wings", { ...NAVY, num: "7" }, [-0.8, 0, 12.0], 34);
      await man(c, "mate_leap", { ...NAVY, num: "3" }, [-0.42, 0, 11.5], 16, 0.4);
      await man(c, "mate_run1", { ...NAVY, num: "11" }, [0.5, 0, 11.2], -8);
      await man(c, "mate_run0", { ...NAVY, num: "6" }, [1.32, 0, 10.0], -30);
      await man(c, "mate_run1", { ...NAVY, num: "4" }, [-1.4, 0, 9.8], 30);
      await man(c, "keeper_knees", KEEP, [0.2, 0, 0.7], 10);
      c.scene.add(football([2.45, 0.16, -1.3]));
    },
  },
  {
    name: "loss1",
    async run(c) {
      await corner(c, false);
    },
  },
  {
    name: "loss2",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8,
        eye: V3 = [0.9, 1.15, 7.2];
      c.cam(eye, [-0.15, tall ? 1.6 : 1.42, 0.4], tall ? 43 : 37);
      lights(c, [0, 0, 2], 8);
      pitch(c, [0.4, 0, 5]);
      goal(c, { corners: [0, 0] });
      await stadium(c, eye, K("gGxgxggxgx"), {
        hush: true,
        pitchL: tall ? 0.94 : 1.05,
        mast: 6.4,
        lampX: -1.6,
      });
      await man(c, "keeper_claim", KEEP, [-0.25, 0, 1.9], 14);
      const q = new T.Vector3(0.03, 1.02, 0.42).applyAxisAngle(new T.Vector3(0, 1, 0), 0.244);
      c.scene.add(football([-0.25 + q.x, q.y, 1.9 + q.z], [0.3, 0.2, 0]));
      await man(c, "mate_wings", { ...RED, num: "5" }, [1.55, 0, 0.2], -30);
      await man(c, "mate_run1", { ...RED, num: "4" }, [-2.2, 0, 0.0], 40);
    },
  },
  {
    name: "loss3",
    async run(c) {
      const tall = c.size.h / c.size.w > 1.8,
        eye = playCam(c);
      lights(c, [0, 0, 10], 13);
      pitch(c, [0.4, 0, 18]);
      goal(c, { corners: [0, 0] });
      await stadium(c, eye, K("gGxgxggxgx"), {
        hush: true,
        seed: 9,
        ...bowl(tall),
      });
      await man(c, "hero_heads", { ...NAVY, num: "10" }, [-0.6, 0, 13.4], 174);
      await man(c, "mate_heads", { ...NAVY, num: "7" }, [1.35, 0, 9.4], 196);
      await man(c, "keeper_claim", KEEP, [0.05, 0, 2.6], 4);
      const q = new T.Vector3(0.03, 1.02, 0.42).applyAxisAngle(new T.Vector3(0, 1, 0), 0.1);
      c.scene.add(football([0.05 + q.x, q.y, 2.6 + q.z]));
      await man(c, "mate_wings", { ...RED, num: "5" }, [-1.7, 0, 5.4], 160);
      await man(c, "mate_leap", { ...RED, num: "8" }, [1.12, 0, 4.0], 205, 0.35);
    },
  },
];
