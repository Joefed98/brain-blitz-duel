import * as K from "./kit";
import { T, b, D } from "./kit";
const BLUE = "#1257ff",
  GOLD = "#ffb52e",
  WARM = "#ffcf87",
  CY = "#2fe2ff",
  MG = "#ff3fa0";
export async function draw(c: K.Ctx, frame: string) {
  const G = await (await fetch("/ringer.json")).json();
  const th = G.th as number;
  const bd = (x: number, v: number, n: number) =>
    b(
      x,
      G.O[1] + v * Math.cos(th) - n * Math.sin(th),
      G.O[2] + v * Math.sin(th) + n * Math.cos(th),
    );
  const N = bd(0, 0, 1).sub(bd(0, 0, 0)),
    VV = bd(0, 1, 0).sub(bd(0, 0, 0));
  const win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    k = +(frame.at(-1) ?? 0) || 0;
  await K.env(c, "ringer", 1.05);
  const gain = { value: win ? [1, 1.05, 1.12, 1.12][k]! : 1.02 },
    tint = { value: new T.Color(win && k > 1 ? "#fff0d0" : "#ffffff") };
  const fix = (m: T.MeshStandardMaterial, node: string) => {
    const p = m as T.MeshPhysicalMaterial;
    const e: { [k: string]: number } = {
      dais: 0.3,
      face: 0.45,
      navy: 0.35,
      s1: 0.45,
      s2: 0.45,
      s3: 0.45,
      s4: 0.45,
      maple: 0.6,
    };
    if (e[m.name] !== undefined) p.envMapIntensity = e[m.name]!;
    if (m.name === "cupin") m.userData.floor = 1.5;
    if (m.name === "signglow" || node === "sign")
      m.emissiveIntensity = Math.min(m.emissiveIntensity, 1.05);
    if (m.emissiveIntensity > 1) m.emissiveIntensity = Math.min(m.emissiveIntensity, 1.6);
    return p;
  };
  const s = await K.stage(c, "ringer", { gain, tint, fix, dyn: 1 });
  const ring = s.get("ring")!;
  const rl = await K.tex("ringer-ring-lm.png", { flip: false });
  rl.channel = 1;
  for (const m of Array.isArray(ring.material) ? ring.material : [ring.material]) {
    const q = (m as T.MeshStandardMaterial).clone();
    q.onBeforeCompile = () => {};
    K.baked(q, rl, { gain, tint });
    ring.material = Array.isArray(ring.material) ? ring.material.map((z) => (z === m ? q : z)) : q;
  }
  // state
  type RingerState = {
    left: number;
    ang: number;
    chev: number;
    scored: number[];
    pk: number[];
    phase: number;
    dir: number;
    rev: number;
  };
  const st = (
    {
      start: {
        left: 9,
        ang: -14,
        chev: 0,
        scored: [] as number[],
        pk: [] as number[],
        phase: 0,
        dir: 1,
        rev: 0,
      },
      mid: { left: 3, ang: 23, chev: 1, scored: [2, 4], pk: [1], phase: 1, dir: -1, rev: 1 },
      win1: { left: 0, ang: 8, chev: 0, scored: [1, 2, 4], pk: [0, 1], phase: 0, dir: 1, rev: 0 },
      win2: {
        left: 0,
        ang: 0,
        chev: 2,
        scored: [0, 1, 2, 3, 4, 5],
        pk: [0, 1],
        phase: 1,
        dir: 1,
        rev: 0,
      },
      win3: {
        left: 0,
        ang: 0,
        chev: 2,
        scored: [0, 1, 2, 3, 4, 5],
        pk: [0, 1],
        phase: 2,
        dir: 1,
        rev: 0,
      },
      loss1: { left: 0, ang: -31, chev: 1, scored: [2, 3, 5], pk: [1], phase: 0, dir: 1, rev: 0 },
      loss2: { left: 0, ang: -38, chev: -1, scored: [2, 3, 5], pk: [1], phase: 1, dir: 1, rev: 0 },
      loss3: { left: 0, ang: -41, chev: -1, scored: [2, 3, 5], pk: [1], phase: 2, dir: 1, rev: 0 },
    } as Record<string, RingerState>
  )[frame]!;
  const rg = new T.Group();
  rg.matrixAutoUpdate = false;
  const lift = win && k === 2 ? 0.16 : win && k === 3 ? 0.05 : 0;
  rg.matrix
    .makeBasis(new T.Vector3(1, 0, 0), N.clone(), VV.clone().negate())
    .setPosition(bd(0, 1.55, lift));
  c.scene.add(rg);
  const spin = new T.Group();
  spin.rotation.y = st.ang * D;
  rg.add(spin);
  spin.add(ring);
  const cupAt = (i: number, n: number, r = 0.49) => {
    const a = (90 + 60 * i + st.ang) * D;
    return bd(r * Math.cos(a), 1.55 + r * Math.sin(a), n + lift);
  };
  // bulbs: a chase, every third brightest
  const bg = new T.SphereGeometry(0.027, 16, 12);
  (G.bulbs as [number, number, number, string][]).forEach(([x, y, z], i) => {
    const ph = (((i + st.phase) % 3) + 3) % 3;
    let on = ph === 0 ? 1 : ph === 1 ? 0.55 : 0.28;
    if (win) on = k === 1 ? (ph ? 0.8 : 1) : 1;
    if (loss) on = k === 1 ? on * 0.85 : ph === 0 ? 0.8 : 0.34;
    const p = b(x, y, z);
    const m = new T.Mesh(
      bg,
      K.lit(new T.Color(win && k > 1 ? "#ffe2a0" : "#ffd694").multiplyScalar(0.28 + 0.95 * on)),
    );
    m.position.copy(p);
    c.scene.add(m);
    c.scene.add(K.glow(p, 0.09 + 0.16 * on, win && k > 1 ? GOLD : WARM, 0.12 + 0.62 * on * on));
  });
  // the nine ball lamps
  (G.lamps as number[][]).forEach((l, i) => {
    const p = b(l[0]!, l[1]!, l[2]!);
    const on = i < st.left;
    const w = win && k > 1;
    const m = new T.Mesh(
      new T.SphereGeometry(0.071, 32, 24),
      w
        ? K.std("#ff9d12", 0.1, 0, { emissive: "#ff8a00", emissiveIntensity: 1.0, clearcoat: 1 })
        : on
          ? K.std("#1050ff", 0.08, 0, {
              emissive: "#1a62ff",
              emissiveIntensity: 1.25,
              clearcoat: 1,
            })
          : K.std("#0b1230", 0.1, 0, { clearcoat: 1 }),
    );
    m.position.copy(p);
    c.scene.add(m);
    if (on || w)
      c.scene.add(
        K.glow(p.clone().addScaledVector(N, 0.05), 0.42, w ? GOLD : "#3a7bff", w ? 0.4 : 0.75),
      );
  });
  // neon halos
  for (const x of [-1, 1]) {
    c.scene.add(
      K.halo(
        c,
        bd(x * 0.985, 0.05, 0.27),
        bd(x * 0.985, 2.28, 0.27),
        0.11,
        win && k > 1 ? GOLD : CY,
        0.75,
      ),
    );
    c.scene.add(K.halo(c, b(x * 0.862, -3.3, 0.05), b(x * 0.862, 0.9, 0.05), 0.13, MG, 0.7));
  }
  c.scene.add(
    K.glow(
      b(0, G.O[1] + 2.98 * Math.cos(th), G.O[2] + 3.0 * Math.sin(th) + 0.18),
      2.3,
      "#ff4f9a",
      0.32,
      false,
    ),
  );
  // speed lanes: two big inlaid light strips
  const chev = (lit: boolean) =>
    K.canvas(256, 1280, (g) => {
      g.fillStyle = "#04161f";
      g.fillRect(0, 0, 256, 1280);
      g.lineJoin = "miter";
      for (let i = 0; i < 8; i++) {
        const y = 1280 - 90 - i * 158;
        const a = lit ? 0.35 + 0.65 * (i / 7) : 0.22;
        g.strokeStyle = lit
          ? `rgba(${70 + 80 * (i / 7)},${235},255,${a})`
          : `rgba(40,160,190,${a})`;
        g.lineWidth = 46;
        g.beginPath();
        g.moveTo(26, y + 52);
        g.lineTo(128, y - 38);
        g.lineTo(230, y + 52);
        g.stroke();
      }
    });
  for (const [i, x] of [
    [0, -0.44],
    [1, 0.44],
  ] as const) {
    const on = st.chev === i || st.chev === 2;
    const y0 = -1.55,
      y1 = 0.62;
    const mt = new T.MeshPhysicalMaterial({
      color: "#02080c",
      roughness: 0.25,
      emissive: "#ffffff",
      emissiveMap: chev(on),
      emissiveIntensity: on ? 1.35 : 0.85,
    });
    K.dim(c, mt, 0.12);
    const p = new T.Mesh(new T.PlaneGeometry(0.4, y1 - y0), mt);
    p.rotation.x = -Math.PI / 2;
    p.position.copy(b(x, (y0 + y1) / 2, 0.003));
    c.scene.add(p);
    const fr = K.std("#ffb93c", 0.2, 1);
    for (const [w, h, dx, dy] of [
      [0.022, y1 - y0 + 0.04, -0.21, 0],
      [0.022, y1 - y0 + 0.04, 0.21, 0],
      [0.44, 0.022, 0, (y1 - y0) / 2 + 0.01],
      [0.44, 0.022, 0, -(y1 - y0) / 2 - 0.01],
    ] as const) {
      const e = new T.Mesh(new T.BoxGeometry(w, 0.014, h), fr);
      e.position.copy(b(x + dx, (y0 + y1) / 2 + dy, 0.005));
      c.scene.add(e);
    }
    if (on) {
      const g = K.pool(b(x, (y0 + y1) / 2 + 0.25, 0.012), 1.15, CY, 0.42);
      g.scale.y = 2.3;
      c.scene.add(g);
    }
  }
  // chevrons round the dais: which way it turns, and amber just before it reverses
  for (let i = 0; i < 24; i++) {
    const a = i * 15 * D;
    const lead = (((i * st.dir + st.phase * 2) % 6) + 6) % 6;
    const on = lead < 2;
    const col = st.rev ? "#ff9a1a" : "#ffffff";
    const g = new T.Shape();
    const w = 0.03,
      h = 0.032;
    const d = st.dir;
    g.moveTo(-w * d, h);
    g.lineTo(0, h);
    g.lineTo(w * d, 0);
    g.lineTo(0, -h);
    g.lineTo(-w * d, -h);
    g.lineTo(0, 0);
    const m = new T.Mesh(
      new T.ShapeGeometry(g),
      K.lit(new T.Color(col).multiplyScalar(on ? 1.25 : 0.16)),
    );
    const p = bd(0.8 * Math.cos(a), 1.55 + 0.8 * Math.sin(a), 0.02);
    const cen = bd(0, 1.55, 0.02);

    m.position.copy(bd(0.725 * Math.cos(a), 1.55 + 0.725 * Math.sin(a), 0.332 + lift));
    m.matrixAutoUpdate = false;
    const X = VV.clone()
        .multiplyScalar(-Math.cos(a))
        .add(new T.Vector3(Math.sin(a), 0, 0)),
      Y = p.clone().sub(cen).normalize();
    m.matrix.makeBasis(X, Y, N).setPosition(m.position);
    c.scene.add(m);
    if (on) c.scene.add(K.glow(m.position.clone().addScaledVector(N, 0.01), 0.17, col, 0.5));
  }
  // cups that have scored stay lit from inside
  for (const i of st.scored) {
    const g = i === 0;
    const p = cupAt(i, 0.33);
    const q = K.pool(p, 0.36, g ? "#ffb020" : "#ffcf6a", g ? 1 : 0.95, N);
    c.scene.add(q);
    c.scene.add(K.pool(p, 0.3, g ? GOLD : "#ffd98a", 0.6, N));
    c.scene.add(K.glow(cupAt(i, 0.52), 0.62, g ? GOLD : "#ffcf6a", 0.42));
  }
  for (const i of st.pk) {
    const x = (i ? 1 : -1) * 0.785;
    c.scene.add(K.pool(bd(x, 2.12, 0.02), 0.42, "#23ffb0", 1, N));
    c.scene.add(K.glow(bd(x, 2.12, 0.12), 0.62, "#23ffb0", 0.5));
  }
  // the ball
  const prop = await K.kitOf("ringer-props");
  const R = 0.172;
  const ball = (p: T.Vector3, r = R) => {
    const m = prop("ball");
    m.material = K.std(BLUE, 0.07, 0, {
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      emissive: "#0a3cff",
      emissiveIntensity: 0.22,
      envMapIntensity: 1.5,
    });
    m.scale.setScalar(r);
    m.position.copy(p);
    c.scene.add(m);
    return m;
  };
  const trail = (ps: T.Vector3[], r: number, col: string) => {
    ps.forEach((p, i) =>
      c.scene.add(K.glow(p, r * 2 * (1 - (0.5 * i) / ps.length), col, 0.42 * (1 - i / ps.length))),
    );
  };
  const small = c.small;
  const cq = c.q.get("cam");
  let eye: K.V3 = small ? [0, -5.55, 3.75] : [0, -5.1, 4.6],
    at: K.V3 = small ? [0, 1.5, 0.965] : [0, 1.36, 0.94],
    fov = small ? 30.2 : 33.8;
  if (cq) {
    const v = cq.split(",").map(Number);
    eye = [0, v[0]!, v[1]!];
    at = [0, v[2]!, v[3]!];
    fov = v[4]!;
  }
  if (frame === "start") {
    const p = b(0, small ? 0.0 : -0.46, R);
    ball(p);
    c.scene.add(K.shade(b(0.02, small ? -0.02 : -0.48, 0.012), 0.56, 0.75));
  }
  if (frame === "mid") {
    // riding the lit lane, big and fast
    const p = b(0.44, -0.22, R);
    ball(p);
    c.scene.add(K.shade(b(0.44, -0.24, 0.014), 0.5, 0.6));
    K.streak(
      c,
      [
        [0.44, -1.5, 0.012],
        [0.44, -0.22, 0.012],
      ],
      0.24,
      "#9af4ff",
      0.9,
    );
    c.scene.add(K.pool(b(0.44, -0.22, 0.013), 0.9, CY, 0.8));
  }
  if (win) {
    if (k === 1) {
      const p = cupAt(0, 0.5);
      ball(p, 0.165);
      trail(
        [bd(0.03, 1.98, 0.72), bd(0.05, 1.86, 0.86), bd(0.07, 1.7, 0.97), bd(0.09, 1.5, 1.04)],
        0.15,
        "#5a9bff",
      );
      c.scene.add(K.glow(cupAt(0, 0.36), 1.25, GOLD, 0.9));
      eye = [0.1, -2.9, 4.6];
      at = [0.0, 1.7, 1.25];
      fov = small ? 25.5 : 31;
    }
    if (k === 2) {
      // the wheel rises on a column of light, every cup a lamp
      for (let i = 0; i < 6; i++) {
        const p0 = cupAt(i, 0.32),
          p1 = cupAt(i, 1.9, 0.86);
        c.scene.add(
          K.shaft(p0, p1, 0.15, 0.36, i === 0 ? "#ffb52e" : "#ffd890", i === 0 ? 1 : 0.7),
        );
      }
      c.scene.add(K.pool(bd(0, 1.5, 0.03), 3.1, "#ffb040", 0.3, N));
      const p = cupAt(0, 0.4);
      ball(p, 0.15);
      eye = [0.75, -2.7, 4.1];
      at = [0.02, small ? 1.7 : 1.6, small ? 1.32 : 1.14];
      fov = small ? 28 : 32;
    }
    if (k === 3) {
      c.scene.add(K.pool(bd(0, 1.2, 0.03), 3.0, "#ffb040", 0.2, N));
      for (let i = 0; i < 6; i++)
        c.scene.add(
          K.shaft(
            cupAt(i, 0.32),
            cupAt(i, 1.0, 0.62),
            0.15,
            0.24,
            i === 0 ? "#ffb52e" : "#ffd890",
            0.24,
          ),
        );
    }
    if (k > 1) {
      const L = new T.PointLight("#ffb040", k === 2 ? 2.2 : 1.4, 6, 1.6);
      L.position.copy(bd(0, 1.55, 1.3));
      c.scene.add(L);
    }
  }
  if (loss) {
    if (k === 1) {
      const e = cupAt(0, 0.3);
      const a = (90 + st.ang) * D;
      const p = cupAt(0, 0.56, 0.49 + 0.215);
      ball(p, 0.165);
      trail(
        [bd(0.1, 0.95, 0.95), bd(0.2, 1.2, 1.02), bd(0.26, 1.45, 1.0), bd(0.3, 1.7, 0.88)],
        0.15,
        "#5a9bff",
      );
      void e;
      void a;
      c.scene.add(K.glow(cupAt(0, 0.5, 0.49 + 0.12), 0.42, "#fff2c8", 0.9));
      eye = [0.15, -2.9, 4.6];
      at = [0.03, 1.7, 1.25];
      fov = small ? 25.5 : 31;
    }
    if (k === 2) {
      const p = bd(0.16, 0.42, 0.13 + 0.17);
      ball(p);
      c.scene.add(K.shade(bd(0.16, 0.4, 0.112), 0.5, 0.6, N));
      trail([bd(0.21, 0.62, 0.42), bd(0.27, 0.8, 0.5), bd(0.32, 0.99, 0.62)], 0.15, "#5a9bff");
      eye = [0, -3.6, 4.4];
      at = [0, 1.42, 1.02];
      fov = small ? 28 : 34;
    }
    if (k === 3) {
      const yy = small ? 0.02 : -0.42;
      const p = b(0.06, yy, R * 1.02);
      ball(p, R * 1.02);
      c.scene.add(K.shade(b(0.08, yy - 0.03, 0.012), 0.58, 0.8));
    }
  }
  // the payout: one long ribbon of tickets, folded on itself
  if (win && k === 3) {
    await tickets(c);
    const go = K.std("#ffb93c", 0.18, 1);
    for (const [w, h, d, z, m] of [
      [0.42, 0.13, 0.1, 0.0, go],
      [0.32, 0.045, 0.102, 0.012, K.std("#120408", 0.6)],
    ] as const) {
      const q = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      q.position.copy(b(-0.05, 1.36, 0.335 + z * 0));
      c.scene.add(q);
    }
  }
  // the gate: a chrome-barred shutter shuts the lane
  if (loss && k >= 2) {
    const h = k === 2 ? 0.24 : 0.5;
    const g = new T.Group();
    const ch = K.std("#eef2fa", 0.12, 1),
      lac = K.std("#c01034", 0.25, 0, { clearcoat: 1 }),
      go = K.std("#ffb93c", 0.18, 1);
    for (let i = 0; i < 9; i++) {
      const m = new T.Mesh(new T.CylinderGeometry(0.021, 0.021, h, 20), ch);
      m.position.set(-0.76 + i * 0.19, h / 2, 0);
      g.add(m);
    }
    const top = new T.Mesh(new T.CapsuleGeometry(0.055, 1.66, 12, 32), lac);
    top.rotation.z = Math.PI / 2;
    top.position.y = h + 0.02;
    g.add(top);
    for (const x of [-0.76, 0.76]) {
      const e = new T.Mesh(new T.TorusGeometry(0.058, 0.012, 12, 32), go);
      e.rotation.y = Math.PI / 2;
      e.position.set(x, h + 0.02, 0);
      g.add(e);
    }
    g.position.copy(b(0, 0.8, 0));
    c.scene.add(g);
    c.scene.add(K.shade(b(0, 0.74, 0.012), 2.0, 0.55, new T.Vector3(0, 1, 0), 0.34));
  }
  c.setPose(K.pose(eye, at, fov));
  void small;
}
async function tickets(c: K.Ctx) {
  const tx = K.canvas(1024, 256, (g) => {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x = i * 256;
      g.fillStyle = "#ffb21e";
      g.fillRect(x, 0, 256, 256);
      g.strokeStyle = "#c2182e";
      g.lineWidth = 9;
      g.strokeRect(x + 20, 22, 216, 212);
      g.fillStyle = "#c2182e";
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 34 : 78,
          a = -Math.PI / 2 + (k * Math.PI) / 5;
        g.lineTo(x + 128 + r * Math.cos(a), 128 + r * Math.sin(a));
      }
      g.fill();
      g.fillStyle = "#8a5200";
      for (let k = 0; k < 12; k++) g.fillRect(x - 2, 6 + k * 21, 4, 12);
    }
  });
  tx.wrapS = T.RepeatWrapping;
  // falls from the slot under the board, over the hump, and folds down the lane
  const P: T.Vector3[] = [];
  const add = (x: number, y: number, z: number) => P.push(b(x, y, z));
  add(-0.05, 1.36, 0.3);
  add(-0.05, 1.2, 0.36);
  add(-0.05, 1.02, 0.22);
  add(-0.04, 0.86, 0.09);
  add(-0.02, 0.62, 0.03);
  const folds = 9;
  for (let i = 0; i < folds; i++) {
    const d = i % 2 ? -1 : 1;
    const y = 0.42 - i * 0.11;
    const z = 0.035 + i * 0.012;
    const w = 0.4 + 0.06 * Math.sin(i * 2.1);
    const cx = 0.04 * Math.sin(i * 1.7);
    add(cx + d * w * 0.55, y + 0.05, z + 0.05);
    add(cx + d * w, y - 0.01, z + 0.13 + 0.03 * Math.cos(i));
    add(cx + d * w * 0.8, y - 0.08, z + 0.2);
    add(cx + d * w * 0.1, y - 0.09, z + 0.07);
  }
  add(-0.25, -0.72, 0.12);
  add(-0.42, -0.98, 0.05);
  add(-0.38, -1.3, 0.03);
  const cu = new T.CatmullRomCurve3(P, false, "centripetal");
  const n = 900,
    L = cu.getLength(),
    hw = 0.125;
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  const side = new T.Vector3(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = cu.getPointAt(t),
      tan = cu.getTangentAt(t);
    // the ribbon's width stays near level: across the lane while it falls, up the lane where it folds
    const hor = Math.abs(tan.x);
    const want = new T.Vector3(1 - hor, 0, -hor * Math.sign(tan.x || 1)).normalize();
    const w = want.sub(tan.clone().multiplyScalar(want.dot(tan))).normalize();
    if (w.dot(side) < 0) w.negate();
    side.lerp(w, 0.1).normalize();
    const sd = side
      .clone()
      .sub(tan.clone().multiplyScalar(side.dot(tan)))
      .normalize();
    for (const q of [-1, 1]) {
      const v = p.clone().addScaledVector(sd, q * hw);
      v.y = Math.max(v.y, 0.012);
      pos.push(v.x, v.y, v.z);
      uv.push((t * L) / (hw * 2) / 4, q < 0 ? 0 : 1);
    }
    if (i < n) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({ map: tx, side: T.DoubleSide, roughness: 0.45, clearcoat: 0.3 }),
  );
  m.castShadow = m.receiveShadow = true;
  c.scene.add(m);
  const l = new T.DirectionalLight("#fff0d8", 2.0);
  l.position.copy(b(-0.9, -0.6, 3));
  l.target.position.copy(b(0, 0, 0));
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, {
    left: -1.6,
    right: 1.6,
    top: 1.6,
    bottom: -1.6,
    near: 0.1,
    far: 6,
  });
  l.shadow.radius = 5;
  l.shadow.bias = -0.0008;
  l.shadow.normalBias = 0.01;
  c.scene.add(l, l.target);
  const f = new T.Mesh(new T.PlaneGeometry(1.74, 3), new T.ShadowMaterial({ opacity: 0.42 }));
  f.rotation.x = -Math.PI / 2;
  f.position.copy(b(0, -0.5, 0.01));
  f.receiveShadow = true;
  f.renderOrder = 5;
  c.scene.add(f);
}
