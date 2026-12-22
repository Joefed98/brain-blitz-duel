import * as K from "./kit";
import { T, b, D } from "./kit";
const MINT = "#5dffa6",
  GOLD = "#ffb93a",
  MG = "#ff3fa0",
  CY = "#2fd8ff",
  HW = 1,
  HL = 1.8,
  RH = 0.13;
type St = {
  lamps: number;
  puck?: [number, number, number?];
  keep: [number, number?, number?];
  strk: [number, number];
  pow: number;
  eye?: string;
};
export async function draw(c: K.Ctx, frame: string) {
  const G = await (await fetch("/puck.json")).json();
  const win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    k = win || loss ? +frame.at(-1)! : 0,
    small = c.small;
  const gain = { value: win ? [1, 1.1, 1.45, 1.25][k]! : 1 },
    tint = { value: new T.Color(win && k > 1 ? "#ffe2b0" : "#ffffff") };
  await K.env(c, "puck", 1);
  const s = await K.stage(c, "puck", {
    gain,
    tint,
    dyn: 0.6,
    fix: (m) => {
      if (m.emissiveIntensity > 1)
        m.emissiveIntensity = Math.min(m.emissiveIntensity, m.emissiveIntensity < 1.5 ? 0.75 : 1.5);
    },
  });
  // ------- the playing surface: polished cobalt, air holes, inlaid light lines
  const PX = 512,
    cw = 2 * HW * PX,
    ch = 2 * HL * PX,
    X = (x: number) => (x + HW) * PX,
    Y = (y: number) => (HL - y) * PX;
  const lines = (g: CanvasRenderingContext2D) => {
    const L = (w: number, col: string, f: () => void) => {
      g.lineWidth = w;
      g.strokeStyle = col;
      g.beginPath();
      f();
      g.stroke();
    };
    L(11, MINT, () => {
      g.moveTo(X(-HW), Y(0));
      g.lineTo(X(HW), Y(0));
    });
    L(9, "#bfeaff", () => g.arc(X(0), Y(0), 0.36 * PX, 0, 7));
    L(9, "#ff7fc0", () => g.arc(X(0), Y(HL), 0.6 * PX, 0, Math.PI));
    L(9, "#bfeaff", () => g.arc(X(0), Y(-HL), 0.62 * PX, Math.PI, 2 * Math.PI));
    g.fillStyle = "#bfeaff";
    g.beginPath();
    g.arc(X(0), Y(0), 0.035 * PX, 0, 7);
    g.fill();
  };
  const map = K.canvas(cw, ch, (g) => {
    const gr = g.createRadialGradient(cw / 2, ch * 0.5, 40, cw / 2, ch * 0.5, ch * 0.62);
    gr.addColorStop(0, "#1f6bff");
    gr.addColorStop(0.6, "#1452e0");
    gr.addColorStop(1, "#0b32a8");
    g.fillStyle = gr;
    g.fillRect(0, 0, cw, ch);
    for (let y = -HL + 0.05; y < HL; y += 0.1)
      for (let x = -HW + 0.05; x < HW; x += 0.1) {
        g.fillStyle = "rgba(150,200,255,.30)";
        g.beginPath();
        g.arc(X(x), Y(y) + 1.6, 5.4, 0, 7);
        g.fill();
        g.fillStyle = "#04123c";
        g.beginPath();
        g.arc(X(x), Y(y), 4.8, 0, 7);
        g.fill();
      }
    lines(g);
  });
  const em = K.canvas(cw, ch, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, cw, ch);
    if (win && k > 1) {
      // light runs out from the goal in rings under the table
      for (let i = 0; i < 9; i++) {
        const r = (0.45 + i * 0.4) * PX;
        g.lineWidth = 0.16 * PX;
        const a = (
          k === 2
            ? [0.95, 0.8, 0.62, 0.42, 0.22, 0.1, 0, 0, 0][i]
            : [0.62, 0.58, 0.54, 0.5, 0.46, 0.42, 0.38, 0.34, 0.3][i]
        )!;
        const gg = g.createRadialGradient(X(0), Y(HL), r - 0.1 * PX, X(0), Y(HL), r + 0.1 * PX);
        gg.addColorStop(0, "rgba(255,140,10,0)");
        gg.addColorStop(0.75, `rgba(255,150,20,${a})`);
        gg.addColorStop(1, "rgba(255,190,70,0)");
        g.strokeStyle = gg;
        g.beginPath();
        g.arc(X(0), Y(HL), r, 0, 7);
        g.stroke();
      }
    }
    if (loss && k > 1) g.globalAlpha = 0.75;
    lines(g);
  });
  const surf = s.get("surf")!;
  const sm = surf.material as T.MeshPhysicalMaterial;
  sm.map = map;
  sm.color.set("#ffffff");
  sm.emissive.set("#ffffff");
  sm.emissiveMap = em;
  sm.emissiveIntensity = win && k > 1 ? 1.9 : 0.55;
  if (win && k > 1) sm.color.set(k === 2 ? "#4f64b8" : "#6f7fc4");
  sm.envMapIntensity = 0.0;
  sm.roughness = 0.35;
  sm.clearcoat = 0;
  map.flipY = em.flipY = false;
  const mir = new K.Mirror(c, 0, { strength: 0.75, blur: 1.6, fres: 0.2 });
  mir.on(sm);
  mir.hide.push(surf);
  // neon: mint in play; gold once it is won
  const railCol = win && k > 1 ? "#ffc24a" : MINT;
  (s.get("neon")!.material as T.MeshStandardMaterial).emissive.set(railCol);
  (s.get("neon")!.material as T.MeshStandardMaterial).emissiveIntensity =
    loss && k > 1 ? 0.85 : 1.4;
  const hz = RH * 0.6,
    ho = loss && k > 1 ? 0.45 : 0.85;
  for (const x of [-1, 1]) {
    c.scene.add(K.halo(c, b(x * HW, -HL, hz), b(x * HW, HL, hz), 0.12, railCol, ho));
    c.scene.add(K.halo(c, b(x * HW, HL, hz), b(x * (G.GH + 0.03), HL, hz), 0.1, railCol, ho * 0.8));
  }
  c.scene.add(K.halo(c, b(-HW, -HL, hz), b(HW, -HL, hz), 0.12, railCol, ho));
  const gy = G.hy - 0.02;
  for (const [p, q] of [
    [b(-G.GH, gy, 0), b(-G.GH, gy, 0.2)],
    [b(G.GH, gy, 0), b(G.GH, gy, 0.2)],
    [b(-G.GH, gy, 0.23), b(G.GH, gy, 0.23)],
  ] as const)
    c.scene.add(K.halo(c, p, q, 0.12, win && k > 1 ? GOLD : MG, 0.7));
  // the hall behind: a deep wall, long ceiling tubes, small lit screens
  {
    const w = new T.Mesh(
      new T.PlaneGeometry(22, 9),
      new T.MeshBasicMaterial({
        map: K.canvas(512, 256, (g) => {
          const q = g.createLinearGradient(0, 0, 0, 256);
          q.addColorStop(0, "#120a30");
          q.addColorStop(0.45, "#3a1a78");
          q.addColorStop(0.75, "#241458");
          q.addColorStop(1, "#0a0820");
          g.fillStyle = q;
          g.fillRect(0, 0, 512, 256);
        }),
        toneMapped: false,
      }),
    );
    w.position.copy(b(0, 8.4, 2.2));
    c.scene.add(w);
    for (const [x, col] of [
      [-3.3, MG],
      [-1.15, CY],
      [1.15, MG],
      [3.3, CY],
    ] as const) {
      c.scene.add(K.halo(c, b(x * 1.3, 8.2, 3.5), b(x * 1.1, 3.2, 3.1), 0.16, col, 1));
      c.scene.add(K.halo(c, b(x * 1.3, 8.2, 3.5), b(x * 1.1, 3.2, 3.1), 0.035, "#ffffff", 1));
    }
    const kinds = [MG, "#ffb04a", "#9a7bff", CY];
    for (let i = 0; i < 6; i++) {
      const col = ["#2fd8ff", MG, "#ffb04a", "#9a7bff", "#2fd8ff", MG][i]!;
      const t = K.canvas(224, 140, (g) => {
        const q = g.createLinearGradient(0, 0, 0, 140);
        q.addColorStop(0, "#140a34");
        q.addColorStop(1, col);
        g.fillStyle = q;
        g.fillRect(0, 0, 224, 140);
        g.fillStyle = "#fff";
        if (i % 3 === 0) {
          for (let r = 0; r < 3; r++)
            for (let k = 0; k < 7; k++) {
              g.globalAlpha = 0.55;
              g.fillRect(24 + k * 26, 18 + r * 16, 20, 9);
            }
          g.globalAlpha = 0.95;
          g.fillRect(84, 118, 52, 8);
          g.beginPath();
          g.arc(128, 92, 6, 0, 7);
          g.fill();
        } else if (i % 3 === 1) {
          g.globalAlpha = 0.9;
          g.beginPath();
          g.arc(112, 72, 34, 0, 7);
          g.fill();
          g.globalAlpha = 0.5;
          for (let k = 0; k < 5; k++) g.fillRect(0, 96 + k * 10, 224, 2.5);
        } else {
          g.globalAlpha = 0.85;
          g.fillRect(20, 44, 9, 46);
          g.fillRect(195, 60, 9, 46);
          g.fillRect(150, 66, 11, 11);
          g.globalAlpha = 0.35;
          for (let k = 0; k < 8; k++) g.fillRect(110, 6 + k * 18, 4, 10);
        }
      });
      const m = new T.Mesh(
        new T.PlaneGeometry(0.7, 0.44),
        new T.MeshBasicMaterial({ map: t, toneMapped: false }),
      );
      m.position.copy(b((i - 2.5) * 1.3, 4.735, 0.6));
      c.scene.add(m);
    }
    void kinds;
  }
  const P = await K.kitOf("puckprops");
  const S: St = (
    {
      start: { lamps: 0, puck: [0, -0.8], keep: [0], strk: [0, -1.22], pow: 0 },
      mid: { lamps: 5, puck: [-0.56, -0.28], keep: [0.3, 0, 0.35], strk: [0.16, -1.34], pow: 0.7 },
      win1: { lamps: 9, puck: [-0.27, 1.5], keep: [0.3, -24, 0.5], strk: [0.1, -1.35], pow: 0 },
      win2: { lamps: 10, puck: [-0.05, 1.99], keep: [0.52, -78, 1.2], strk: [0.0, -1.42], pow: 0 },
      win3: { lamps: 10, puck: [0, 0], keep: [0.62, -90, 1.6], strk: [0, -1.42], pow: 0 },
      loss1: { lamps: 7, puck: [0.13, 1.23], keep: [0.16, 0, 0], strk: [-0.25, -1.4], pow: 0 },
      loss2: { lamps: 7, puck: [0.05, 0.78], keep: [0.2, 0, 0], strk: [-0.25, -1.4], pow: 0 },
      loss3: { lamps: 7, puck: [-0.02, 0.52], keep: [0.0, 0, 0], strk: [-0.25, -1.4], pow: 0 },
    } as Record<string, St>
  )[frame]!;
  // goal lamps on the hood
  (G.lamps as number[][]).forEach((l, i) => {
    const p = b(l[0]!, l[1]!, l[2]!);
    const on = i < S.lamps,
      w = win && k > 0 && on;
    const col = w && k > 1 ? "#ffb01e" : "#ffb52e";
    const m = new T.Mesh(
      new T.SphereGeometry(0.07, 28, 20),
      on
        ? K.std("#4a2600", 0.25, 0, {
            emissive: "#ffa414",
            emissiveIntensity: win && k > 1 ? 1.5 : 1.25,
          })
        : K.std("#191d46", 0.1, 0, { clearcoat: 1 }),
    );
    m.position.copy(p);
    c.scene.add(m);
    if (on)
      c.scene.add(
        K.glow(p.clone().add(new T.Vector3(0, 0, 0.05)), 0.4, "#ff9a1a", win && k > 1 ? 0.75 : 0.5),
      );
  });
  const PR = 0.135,
    SR = 0.3,
    KR = 0.235;
  // the puck
  const puck = P("puck");
  const [px, py] = S.puck!;
  puck.scale.setScalar(PR);
  puck.position.copy(b(px, py, 0.012));
  c.scene.add(puck);
  const live = frame === "mid";
  if (live) {
    // the rebound is playable: the puck itself lights
    const mm = (puck.material as T.Material[]).map
      ? (puck.material as T.MeshPhysicalMaterial[])
      : [puck.material as T.MeshPhysicalMaterial];
    puck.material = mm.map((m) => {
      const q = m.clone();
      if (m.name === "wh" || m.name === "chrome") {
        q.emissive.set("#fff0c4");
        q.emissiveIntensity = 1.3;
      } else {
        q.emissive.set("#ff2a3a");
        q.emissiveIntensity = 0.75;
      }
      return q;
    }) as unknown as T.MeshPhysicalMaterial;
    c.scene.add(K.pool(b(px, py, 0.004), 0.62, "#ffc25a", 0.9));
    c.scene.add(K.pool(b(px, py, 0.004), 0.4, "#ffe2a0", 0.8));
    c.scene.add(K.glow(b(px, py, 0.04), 0.66, "#ffa030", 0.42, false));
    K.streak(
      c,
      [
        [-1.06, 0.08, 0.001],
        [px, py, 0.001],
      ],
      0.1,
      "#ffb04a",
      0.75,
    );
    K.streak(
      c,
      [
        [0.05, 0.62, 0.001],
        [-1.06, -0.17, 0.001],
      ],
      0.085,
      "#7fd0ff",
      0.42,
    );
    c.scene.add(K.glow(b(-0.97, -0.07, 0.09), 0.5, "#eaffef", 0.9, false));
  } else c.scene.add(K.shade(b(px, py, 0.001), PR * 2.9, 0.65));
  // the keeper
  const kg = new T.Group();
  const kp = P("keeper"),
    ey = P("eyes");
  kg.add(kp, ey);
  kg.scale.setScalar(KR);
  const [kx, tilt = 0, turn = 0] = S.keep;
  kp.rotation.y = ey.rotation.y = turn * 0.9;
  let kpos = b(kx, 1.55, 0);
  if (win) {
    if (k === 1) {
      kg.rotation.z = tilt * D;
      kpos = b(kx, 1.55, KR * 0.02);
    }
    if (k === 2) {
      kg.rotation.set(-0.5, 0.4, tilt * D);
      kpos = b(kx, 1.42, KR * 1.35);
    }
    if (k === 3) {
      kg.rotation.set(0, -0.95, 86 * D);
      kpos = b(0.74, 1.28, KR * 1.0);
    }
  }
  if (loss) kpos = b(kx, k === 1 ? 1.47 : 1.55, 0);
  kg.position.copy(kpos);
  c.scene.add(kg);
  c.scene.add(K.shade(b(kx, win && k > 1 ? 1.36 : kpos.z * -1, 0.001), KR * 3.1, 0.6));
  if (win && k > 1) {
    ey.material = K.std("#0a2030", 0.2, 0);
  }
  // the striker, its power light in the rim
  const sg = P("striker");
  sg.scale.setScalar(SR);
  const [sx, sy] = S.strk;
  sg.position.copy(b(sx, sy, 0.006));
  c.scene.add(sg);
  c.scene.add(K.shade(b(sx, sy, 0.001), SR * 2.9, 0.7));
  if (S.pow > 0) {
    const a = S.pow * Math.PI * 2;
    const r = new T.Mesh(
      new T.RingGeometry(0.815 * SR, 0.885 * SR, 128, 1, Math.PI / 2 - a, a),
      K.lit("#ffffff", 1.3),
    );
    r.material.color.set("#eafff2");
    r.rotation.x = -Math.PI / 2;
    r.position.copy(b(sx, sy, 0.006 + 0.277 * SR));
    c.scene.add(r);
    for (let i = 0; i < 40; i++) {
      const t = Math.PI / 2 - (a * i) / 39;
      c.scene.add(
        K.glow(b(sx + 0.85 * SR * Math.cos(t), sy + 0.85 * SR * Math.sin(t), 0.1), 0.13, MINT, 0.3),
      );
    }
  }
  // two lit pillars, as the level deals them
  if (!(win && k === 3))
    for (const x of [-0.5, 0.5]) {
      const pl = P("pillar");
      pl.scale.set(0.085, 0.105, 0.085);
      const py2 = 0.62;
      pl.position.copy(b(x, py2, 0));
      const ms = (pl.material as T.MeshPhysicalMaterial[]).map((m) => {
        if (m.name !== "cap") return m;
        const q = m.clone();
        q.emissive.set(win && k > 1 ? GOLD : CY);
        q.emissiveIntensity = 1.5;
        return q;
      });
      pl.material = ms as unknown as T.MeshPhysicalMaterial;

      c.scene.add(pl);
      c.scene.add(K.shade(b(x, py2, 0.001), 0.3, 0.6));
      c.scene.add(K.pool(b(x, py2, 0.003), 0.55, win && k > 1 ? GOLD : CY, 0.55));
      c.scene.add(K.glow(b(x, py2, 0.06), 0.34, win && k > 1 ? GOLD : CY, 0.45));
    }
  // live light so the movers sit in the scene
  const key = new T.DirectionalLight("#eef4ff", 1.6);
  key.position.set(-0.6, 3.4, 0.9);
  key.castShadow = false;
  c.scene.add(key);
  const pl1 = new T.PointLight(MG, 1.2, 2.2, 1.6);
  pl1.position.copy(b(0, 1.75, 0.3));
  c.scene.add(pl1);
  let eye: K.V3 = [0, -2.36, 1.72],
    at: K.V3 = [0, -0.3, 0],
    fov = small ? 60 : 68;
  if (small) {
    eye = [0, -2.36, 1.86];
    at = [0, -0.26, 0];
  }
  if (win) {
    const L = new T.PointLight("#ffb040", k === 1 ? 2.2 : 5, 4, 1.5);
    L.position.copy(b(0, 1.5, 0.8));
    c.scene.add(L);
    if (k === 1) {
      K.streak(
        c,
        [
          [-0.62, -0.35, 0.001],
          [px, py, 0.001],
        ],
        0.12,
        "#ffd07a",
        0.95,
      );
      c.scene.add(K.glow(b(px, py + 0.1, 0.12), 0.9, "#ffe6b0", 0.55));
      c.scene.add(K.pool(b(px, py, 0.004), 0.8, "#ffd88a", 0.8));
      eye = [-0.14, -0.46, 1.1];
      at = [0.02, 1.18, small ? 0.0 : -0.14];
      fov = small ? 56 : 67;
    }
    if (k === 2) {
      c.scene.add(K.glow(b(0, 1.98, 0.14), 1.7, GOLD, 0.95));
      c.scene.add(K.pool(b(0, 1.8, 0.004), 2.6, GOLD, 0.55));
      for (const x of [-1, 1])
        for (let i = 0; i < 9; i++)
          c.scene.add(
            K.glow(b(x, 1.7 - i * 0.17, 0.09), 0.42 * (1 - i * 0.06), "#ffe9b8", 0.95 - i * 0.09),
          );
      eye = [0.1, -1.0, 1.2];
      at = [0.03, 0.92, small ? -0.02 : -0.1];
      fov = small ? 58 : 67;
    }
    if (k === 3) {
      c.scene.add(K.pool(b(0, 0, 0.004), 1.0, "#ffd27a", 0.9));
      eye = [0, -2.0, 2.05];
      at = [0, 0.12, 0.04];
      fov = small ? 58 : 67;
    }
  }
  if (loss) {
    const drop = k === 2 ? 0.5 : k === 3 ? 1 : 0;
    if (k > 1) {
      // the goal's steel shutter
      const n = 5,
        h = 0.23 / n;
      for (let i = 0; i < n; i++) {
        const z = 0.23 - (i + 1) * h + (1 - drop) * 0.23 * 0.0;
        if (k === 2 && i > 2) continue;
        const sl = P("slat");
        sl.scale.set(G.GH * 0.985, 0.1, h);
        sl.position.copy(b(0, G.hy - 0.012, z));
        sl.scale.set(G.GH * 0.985, h * 1.0, 0.12);
        c.scene.add(sl);
      }
    }
    if (k === 1) {
      eye = [0.02, -0.46, 1.05];
      at = [0.07, 1.14, small ? 0.0 : -0.12];
      fov = small ? 56 : 66;
    }
    if (k === 2) {
      puck.rotation.set(0.3, 0, -0.22);
      puck.position.copy(b(px, py, 0.036));
      c.scene.add(K.pool(b(px, py, 0.004), 0.6, "#8fd8ff", 0.35));
      eye = [0.0, -0.68, 1.05];
      at = [0.05, 1.0, small ? -0.02 : -0.12];
      fov = small ? 56 : 66;
    }
    if (k === 3) {
      eye = [-0.02, -1.46, 1.38];
      at = [0, 0.66, small ? -0.02 : -0.08];
      fov = small ? 57 : 66;
      const l = new T.SpotLight("#fff2dc", 9, 4, 0.3, 0.7, 1.4);
      l.position.copy(b(0, 0.1, 1.8));
      l.target.position.copy(b(px, py, 0));
      c.scene.add(l, l.target);
      c.scene.add(K.pool(b(px, py, 0.004), 0.9, "#cfe6ff", 0.35));
    }
  }
  const cq = c.q.get("cam");
  if (cq) {
    const v = cq.split(",").map(Number);
    eye = [0, v[0]!, v[1]!];
    at = [0, v[2]!, v[3]!];
    fov = v[4]!;
  }
  c.setPose(K.pose(eye, at, fov));
}
