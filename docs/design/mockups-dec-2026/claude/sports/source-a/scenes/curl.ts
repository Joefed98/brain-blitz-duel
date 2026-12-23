import * as K from "./kit";
import { T, b, D } from "./kit";
const HY = 13,
  HR = 1.83,
  SR = 0.225,
  GOLD = "#ffbe32",
  RED = "#ff2338";
type Stone = [number, number, "g" | "r", number?];
export async function draw(c: K.Ctx, frame: string) {
  const small = c.small,
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    k = win || loss ? +frame.at(-1)! : 0;
  // setting up and sliding are seen down the game's own sheet: 28.35 m from the release line to the far tee
  const motion = /^m\d$/.test(frame) ? +frame[1]! : 0; // one throw as it plays, four beats
  const far = frame === "start" || frame === "mid" || motion > 0,
    hall = far ? "arenalong" : "arena",
    REL = HY - 28.35;
  const G = await (await fetch(`/${hall}.json`)).json();
  const SW = G.SW as number;
  await K.env(c, "arena", 0.55);
  const st = await K.stage(c, hall, {
    lm: null,
    fix: (m) => {
      if (m.name === "brd") m.color.set("#a9bde4");
      const e: Record<string, number> = { edge: 1.4, goldl: 1.2 };
      if (e[m.name]) m.emissiveIntensity = e[m.name]!;
    },
  });
  st.get("bulbs")!.material = K.lit("#ffffff", 1.2);
  c.scene.fog = far ? new T.Fog("#152a5e", 34, 84) : new T.Fog("#152a5e", 16, 44);
  const wall = new T.Mesh(
    new T.PlaneGeometry(90, 40),
    new T.MeshBasicMaterial({
      map: K.canvas(64, 256, (g) => {
        const q = g.createLinearGradient(0, 0, 0, 256);
        q.addColorStop(0, "#0a1440");
        q.addColorStop(0.5, "#1f3f92");
        q.addColorStop(1, "#122558");
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 256);
      }),
      fog: false,
      toneMapped: false,
    }),
  );
  wall.position.copy(b(0, 34, 9));
  c.scene.add(wall);
  // ---- the sheet: painted under the ice, its shine a real reflection of the lights and the crowd
  const PX = far ? 190 : 200,
    Y0 = G.Y0 as number,
    Y1 = G.Y1 as number,
    w = 2 * SW * PX,
    h = (Y1 - Y0) * PX,
    X = (x: number) => (x + SW) * PX,
    Y = (y: number) => (Y1 - y) * PX;
  const map = K.canvas(w, h, (g) => {
    const q = g.createLinearGradient(0, 0, w, 0);
    q.addColorStop(0, "#c3dcf1");
    q.addColorStop(0.5, "#eaf5fd");
    q.addColorStop(1, "#c3dcf1");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const R = K.rng(5);
    g.globalAlpha = 0.05;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#7fb0d8";
      const y = R() * h;
      g.fillRect(R() * w, y, 2 + R() * 3, 60 + R() * 420);
    }
    g.globalAlpha = 1;
    const ln = (y: number, wd: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(0, Y(y) - (wd * PX) / 2, w, wd * PX);
    };
    for (const cy of [HY, far ? HY - 34.75 : -0.9]) {
      for (const [r, col] of [
        [HR, "#1d5fd6"],
        [HR * 0.667, "#f4fafe"],
        [HR * 0.333, "#e0243a"],
        [HR * 0.085, "#f4fafe"],
      ] as const) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(X(0), Y(cy), r * PX, 0, 7);
        g.fill();
      }
      ln(cy, 0.028, "rgba(20,40,80,.75)");
    }
    const full = far || frame === "aim"; // the lines where the game has them
    ln(full ? REL : 4.6, 0.11, "#e0243a");
    ln(full ? HY - 6.4 : 9.0, far ? 0.26 : 0.11, "#e0243a");
    g.fillStyle = "rgba(20,40,80,.65)";
    g.fillRect(X(0) - 2.5, 0, 5, h);
  });
  const im = K.std("#d4deea", 0.3, 0, { map });
  K.dim(c, im, 0.1);
  const ice = new T.Mesh(new T.PlaneGeometry(2 * SW, Y1 - Y0), im);
  ice.rotation.x = -Math.PI / 2;
  ice.position.copy(b(0, (Y0 + Y1) / 2, 0));
  ice.receiveShadow = true;
  c.scene.add(ice);
  const mir = new K.Mirror(c, 0, { strength: far ? 0.42 : 0.62, blur: 2.4, fres: 0.16 });
  mir.on(im);
  mir.hide.push(ice);
  {
    const f = new T.Mesh(new T.PlaneGeometry(40, far ? 80 : 50), K.std("#16244e", 0.7));
    f.rotation.x = -Math.PI / 2;
    f.position.copy(b(0, far ? -7 : 8, -0.012));
    c.scene.add(f);
  }
  // ---- light: floods along the trusses, and the haze they cut through
  c.scene.add(new T.HemisphereLight("#cfe0ff", "#3a5ba8", 0.95));
  const key = new T.DirectionalLight("#fff6e6", 2.1);
  const fy =
    win || loss
      ? 12.5
      : frame === "aim"
        ? HY - 0.4
        : motion === 3
          ? HY - 13
          : motion === 4
            ? HY - 1.5
            : far
              ? REL + 1
              : 2;
  key.position.copy(b(-2.2, fy - 1.6, 7));
  key.target.position.copy(b(0, fy + 0.6, 0));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5, near: 0.5, far: 14 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.012;
  c.scene.add(key, key.target);
  const rim = new T.DirectionalLight("#8fc0ff", 1.5);
  rim.position.copy(b(2.5, fy + 7, 4.5));
  rim.target.position.copy(b(0, fy, 0));
  c.scene.add(rim, rim.target);
  (G.floods as number[][]).forEach((p, i) => {
    if (frame === "aim" && p[1]! < 15) return; // the aiming camera is up among these
    const q = b(p[0]!, p[1]!, p[2]!);
    c.scene.add(K.glow(q, 0.95, "#dfeaff", 0.85));
    const conv = win && k > 1;
    const tx = conv ? p[0]! * 0.12 : p[0]! * 1.25,
      ty = conv ? (k === 2 ? 12.3 : HY) : p[1]! - 2.0;
    if (!conv ? i % 2 === 0 : true)
      c.scene.add(
        K.shaft(
          q,
          b(tx, ty, conv ? 0.6 : 0.4),
          0.17,
          conv ? 0.55 : 0.95,
          conv ? "#ffe2a0" : "#9cc4ff",
          conv ? 0.055 : far ? 0.05 : 0.13,
          1.3,
        ),
      );
  });
  // ---- the crowd: real figures, in their seats, on their feet when it counts
  const close = frame === "sweep" || motion === 3 || motion === 4;
  const stands: T.Object3D[] = [];
  {
    const P = await K.props("crowd");
    const R = K.rng(11);
    const seats: { x: number; y: number; z: number; r: number }[] = [];
    for (let i = 0; i < 9; i++)
      for (let x = -11; x <= 11; x += 0.56)
        seats.push({
          x: x + (i % 2) * 0.28 + (R() - 0.5) * 0.1,
          y: Y1 + 3.12 + i * 0.92,
          z: 0.95 + i * 0.52,
          r: Math.PI + (R() - 0.5) * 0.5,
        });
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++)
        for (let y = far ? -22 : -3; y <= 19; y += 0.58)
          seats.push({
            x: s * (SW + 3.32 + i * 0.92),
            y: y + (i % 2) * 0.29 + (R() - 0.5) * 0.1,
            z: 0.95 + i * 0.52,
            r: (s * Math.PI) / 2 + (R() - 0.5) * 0.5,
          });
    const coats = [
        "#2c55c4",
        "#1d3b8f",
        "#e8b23a",
        "#d43a45",
        "#e9edf4",
        "#5b77b8",
        "#28406e",
        "#c9d4ea",
        "#f0c869",
        "#3f6fd6",
        "#8c2f45",
        "#6f86b4",
      ],
      skins = ["#f0c5a4", "#d9a07c", "#a86f4c", "#7a4a30", "#e6b592"],
      hairs = ["#2a1c14", "#4a3222", "#16120f", "#8a6236", "#b9b2a8", "#2c3a66"];
    // with the camera down by the stone, the stands are out of its focus and out of the lights
    const lift = close ? 0.17 : win && k > 1 ? 1 : 0.86;
    const pick = seats.map(() => {
      const r = R();
      return win
        ? k === 1
          ? r < 0.3
            ? "clap"
            : r < 0.75
              ? "up"
              : "sit"
          : r < 0.78
            ? "up"
            : "clap"
        : loss
          ? r < 0.86
            ? "sit"
            : "clap"
          : r < 0.62
            ? "sit"
            : r < 0.88
              ? "clap"
              : "up";
    });
    for (const pose of ["sit", "clap", "up"])
      for (const part of ["coat", "ctr", "cskin", "chand", "cshoe", "chair"]) {
        const p = P.get(`${pose}_${part}`);
        if (!p) continue;
        const idx = seats.map((_, i) => i).filter((i) => pick[i] === pose);
        const mt = new T.MeshStandardMaterial({
          color: "#ffffff",
          roughness: 0.85,
          envMapIntensity: 0.4,
        });
        const m = new T.InstancedMesh(p.geometry, mt, idx.length);
        const O = new T.Object3D(),
          C = new T.Color();
        idx.forEach((i, j) => {
          const s = seats[i]!;
          O.position.copy(b(s.x, s.y, s.z - (pose === "sit" ? 0.02 : 0)));
          O.rotation.y = s.r;
          const z = 0.96 + ((i * 37) % 11) * 0.008;
          O.scale.setScalar(z);
          O.updateMatrix();
          m.setMatrixAt(j, O.matrix);
          const pal =
            part === "coat" ? coats : part === "cskin" || part === "chand" ? skins : hairs;
          C.set(
            part === "cshoe"
              ? ["#e8ecf4", "#2a3352", "#8a93ad"][i % 3]!
              : part === "ctr"
                ? ["#3b4d7d", "#2b3658", "#56617f", "#6d6a74"][i % 4]!
                : pal[(i * 7 + (i % 5) * 3) % pal.length]!,
          ).multiplyScalar(lift);
          m.setColorAt(j, C);
        });
        c.scene.add(m);
        m.frustumCulled = false;
        stands.push(m);
      }
  }
  if (close) {
    // everything behind the rail is soft; the hall this side of it stays sharp
    const h = st.get("hall")!,
      sharp = h.clone();
    const cut = (m: T.Material) => {
      const n = m.clone();
      n.onBeforeCompile = (q) => {
        q.vertexShader = q.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vHall;")
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvHall=(modelMatrix*vec4(position,1.)).xyz;",
          );
        q.fragmentShader = q.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vHall;")
          .replace(
            "#include <clipping_planes_fragment>",
            `#include <clipping_planes_fragment>\nif(-vHall.z>${(Y1 + 2.75).toFixed(2)}||abs(vHall.x)>${(SW + 2.95).toFixed(2)})discard;`,
          );
      };
      return n;
    };
    sharp.material = Array.isArray(h.material) ? h.material.map(cut) : cut(h.material);
    c.scene.add(sharp);
    K.softBack(c, () => [...stands, h, st.get("bulbs")!, wall], small ? 5 : 5.5);
  }
  // ---- stones
  const S = await K.kitOf("stone");
  const stone = (x: number, y: number, who: "g" | "r", rz = 0.5, ghost = 0, litUp = 0) => {
    const m = S("stone");
    const f = (q: T.Material) => {
      const n = q.clone() as T.MeshPhysicalMaterial;
      if (n.name === "cap") {
        n.color.set(who === "g" ? "#ffb21c" : "#e8182c");
        if (litUp) {
          n.emissive.set(who === "g" ? "#ff9d10" : RED);
          n.emissiveIntensity = 0.55 * litUp;
        }
      }
      if (ghost) {
        n.transparent = true;
        n.opacity = ghost;
        n.color.set(RED);
        n.emissive = new T.Color(RED);
        n.emissiveIntensity = 0.6;
        n.map = null;
        n.depthWrite = true;
      }
      return n;
    };
    m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material);
    m.scale.setScalar(SR);
    m.position.copy(b(x, y, 0));
    m.rotation.y = rz;
    m.castShadow = !ghost;
    m.receiveShadow = true;
    c.scene.add(m);
    if (!ghost) c.scene.add(K.shade(b(x, y, 0.001), SR * 3.0, 0.62));
    if (litUp) {
      c.scene.add(ring(x, y, SR * 1.12, SR * 1.42, who === "g" ? GOLD : RED, 0.95));
      c.scene.add(K.glow(b(x, y, SR * 1.1), SR * 3.4, who === "g" ? "#ffb020" : RED, 0.3 * litUp));
    }
    return m;
  };
  const ring = (
    x: number,
    y: number,
    r0: number,
    r1: number,
    col: string,
    op: number,
    a0 = 0,
    a = Math.PI * 2,
  ) => {
    const m = new T.Mesh(
      new T.RingGeometry(r0, r1, 96, 1, a0, a),
      new T.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: op,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.copy(b(x, y, 0.004));
    m.renderOrder = 7;
    return m;
  };
  /** light in the ice: a solid ribbon that fades in along its way */
  const ribbon = (pts: [number, number][], wd: number, col: string, op: number, fade = 0.25) => {
    const cu = new T.CatmullRomCurve3(pts.map((p) => b(p[0], p[1], 0.005)));
    const n = 80;
    const pos: number[] = [],
      cl: number[] = [],
      ix: number[] = [];
    const C = new T.Color(col);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        p = cu.getPoint(t),
        d = cu.getTangent(t);
      const s = new T.Vector3(-d.z, 0, d.x).multiplyScalar(wd / 2);
      const a = op * Math.min(1, t / fade + 0.12);
      for (const [q, e] of [
        [-1.9, 0],
        [-1, 1],
        [1, 1],
        [1.9, 0],
      ] as const) {
        pos.push(p.x + s.x * q, p.y, p.z + s.z * q);
        cl.push(C.r, C.g, C.b, a * e);
      }
      if (i < n)
        for (let j = 0; j < 3; j++) {
          const o = i * 4 + j;
          ix.push(o, o + 1, o + 4, o + 1, o + 5, o + 4);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(cl, 4));
    g.setIndex(ix);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
    );
    m.renderOrder = 6;
    c.scene.add(m);
  };
  type House = { h: Stone[]; red?: { p: [number, number][]; to: [number, number] } };
  const D1: House = (
    {
      start: {
        h: [
          [-0.5, 13.42, "r"],
          [0.62, 12.45, "r"],
        ],
        red: {
          p: [
            [-0.3, -11],
            [-0.8, -3],
            [-0.98, 4],
            [-0.75, 8.6],
            [-0.25, 11.3],
            [0.18, 12.72],
          ],
          to: [0.18, 12.8],
        },
      },
      sweep: {
        h: [
          [-0.62, 13.5, "r"],
          [0.95, 13.55, "r"],
          [-0.28, 12.55, "g"],
          [0.52, 13.12, "g"],
          [-1.05, 12.75, "g"],
          [0.12, 14.2, "r"],
        ],
      },
      mid: {
        h: [
          [-0.62, 13.5, "r"],
          [0.95, 13.55, "r"],
          [-0.28, 12.55, "g"],
          [0.52, 13.12, "g"],
          [-1.05, 12.75, "g"],
          [0.12, 14.2, "r"],
        ],
        red: {
          p: [
            [0.25, -10],
            [0.75, -2],
            [0.95, 4],
            [0.7, 9],
            [0.1, 11.6],
            [-0.08, 12.36],
          ],
          to: [-0.08, 12.45],
        },
      },
      win1: {
        h: [
          [-0.62, 13.55, "g"],
          [0.72, 12.62, "g"],
          [-0.8, 12.5, "g"],
        ],
      },
      win2: {
        h: [
          [0.0, 13, "g"],
          [-0.62, 13.55, "g"],
          [0.72, 12.75, "g"],
          [-1.0, 12.6, "g"],
        ],
      },
      win3: {
        h: [
          [0.0, 13, "g"],
          [-0.62, 13.55, "g"],
          [0.72, 12.62, "g"],
          [-0.8, 12.5, "g"],
          [2.0, 14.1, "r"],
          [-1.75, 14.6, "r"],
        ],
      },
      loss1: {
        h: [
          [-0.62, 13.55, "g"],
          [-0.8, 12.5, "g"],
          [0.05, 13.03, "g"],
        ],
      },
      loss2: {
        h: [
          [-0.62, 13.55, "g"],
          [-0.8, 12.5, "g"],
        ],
      },
      loss3: {
        h: [
          [-0.62, 13.55, "g"],
          [-0.8, 12.5, "g"],
          [1.15, 14.05, "g"],
          [0.02, 12.98, "r"],
        ],
      },
    } as Record<string, House>
  )[motion ? "sweep" : frame === "aim" ? "mid" : frame]!;
  const fin = win || loss;
  // while aiming, the red throw's preview comes to rest clear of the stones already there
  if (frame === "aim")
    D1.red = {
      p: [
        [0.75, -2],
        [1.02, 4],
        [0.92, 9],
        [0.42, 11.6],
        [0.24, 12.28],
      ],
      to: [0.2, 12.4],
    };
  D1.h.forEach((q, i) =>
    stone(
      q[0],
      q[1],
      q[2],
      i * 1.3 + 0.4,
      0,
      win && k > 1 && q[2] === "g" ? 1 : loss && q[2] === "g" && k > 1 ? 1 : 0,
    ),
  );
  if (D1.red) {
    ribbon(D1.red.p, far ? 0.15 : 0.1, RED, far ? 1 : 0.8, far ? 0.5 : 0.25);
    stone(D1.red.to[0], D1.red.to[1], "r", 0.3, 0.55);
  }
  // ---- the house from above, on the arena's own hanging screen
  if (!fin) {
    const t = K.canvas(384, 384, (g) => {
      g.fillStyle = "#e6f2fb";
      g.fillRect(0, 0, 384, 384);
      const s = 384 / (2 * HR * 1.12),
        x = (q: number) => 192 + q * s,
        y = (q: number) => 192 - (q - HY) * s;
      for (const [r, col] of [
        [HR, "#1d5fd6"],
        [HR * 0.667, "#f4fafe"],
        [HR * 0.333, "#e0243a"],
        [HR * 0.085, "#f4fafe"],
      ] as const) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(192, 192, r * s, 0, 7);
        g.fill();
      }
      g.strokeStyle = "rgba(20,40,80,.55)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 192);
      g.lineTo(384, 192);
      g.moveTo(192, 0);
      g.lineTo(192, 384);
      g.stroke();
      if (D1.red) {
        g.strokeStyle = RED;
        g.lineWidth = 11;
        g.lineCap = "round";
        g.beginPath();
        const cu = new T.CatmullRomCurve3(
          D1.red.p.map((p) => new T.Vector3(p[0], p[1], 0)),
        ).getPoints(60);
        cu.forEach((p, i) => (i ? g.lineTo(x(p.x), y(p.y)) : g.moveTo(x(p.x), y(p.y))));
        g.stroke();
        g.lineWidth = 7;
        g.fillStyle = "rgba(255,255,255,.55)";
        g.beginPath();
        g.arc(x(D1.red.to[0]), y(D1.red.to[1]), 23, 0, 7);
        g.fill();
        g.stroke();
      }
      for (const q of D1.h) {
        g.fillStyle = "#3a4150";
        g.beginPath();
        g.arc(x(q[0]), y(q[1]), 25, 0, 7);
        g.fill();
        g.fillStyle = q[2] === "g" ? "#ffb21c" : "#f0203a";
        g.beginPath();
        g.arc(x(q[0]), y(q[1]), 18, 0, 7);
        g.fill();
      }
    });
    c.faders.push(() => {});
    const grp = new T.Group();
    const fr = new T.Mesh(
      new T.BoxGeometry(1.12, 1.12, 0.12),
      K.std("#18244c", 0.3, 0.7, { clearcoat: 1 }),
    );
    const gl = new T.Mesh(new T.BoxGeometry(1.16, 1.16, 0.05), K.lit("#ffc24a", 0.95));
    gl.position.z = -0.01;
    fr.position.z = 0;
    const sc = new T.Mesh(
      new T.PlaneGeometry(1.02, 1.02),
      new T.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }),
    );
    sc.position.z = 0.062;
    grp.add(fr, gl, sc);
    grp.userData["tag"] = "screen";
    for (const x of [-0.42, 0.42]) {
      const q = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 4, 8), K.std("#8fa2c8", 0.4, 0.8));
      q.position.set(x, 2.55, -0.02);
      grp.add(q);
    }
    grp.traverse((o) => {
      const m = (o as T.Mesh).material as T.MeshBasicMaterial | undefined;
      if (m) {
        m.fog = false;
        m.transparent = true;
        o.renderOrder = 60;
      }
    });
    c.scene.add(grp);
    mir.hide.push(grp);
    screenAt = grp;
  }
  // ---- the athlete, the stone in hand, and what is being set: start on the ice, power round the stone
  let eye: K.V3 = [0, -3.0, 2.45],
    at: K.V3 = [0, 5.4, 0.3],
    fov = small ? 49 : 57;
  /** The hero over the broom, working the ice a hand ahead of the stone. `off` is where the stroke has got to. */
  const brush = async (sx: number, sy: number, off = 0.03, r = 0.3) => {
    const A = await K.kitOf("athlete3");
    const a = A("sweep");
    a.receiveShadow = true;
    const C = await (await fetch("/curl.json")).json();
    const [hx, hy] = C.sweep as [number, number];
    const co = Math.cos(r),
      si = Math.sin(r);
    const px = sx + off,
      py = sy + 0.86;
    a.rotation.y = r;
    a.position.copy(b(px - (hx * co - hy * si), py - (hx * si + hy * co), 0));
    c.scene.add(a);
    const ax = px - (hx * co - hy * si),
      ay = py - (hx * si + hy * co);
    c.scene.add(K.shade(b(ax - 0.02, ay + 0.05, 0.001), 1.1, 0.3));
    c.scene.add(K.pool(b(px, py, 0.004), 1.15, "#d6efff", 0.4, undefined, 0.8));
  };
  /** The faint polish a running stone leaves behind it. */
  const run = (from: [number, number], to: [number, number], op = 0.07) =>
    K.streak(c, [[...from, 0.002] as K.V3, [...to, 0.002] as K.V3], 0.2, "#ffffff", op);
  const spot = (await (await fetch("/curl.json")).json()) as {
    handle: K.V3;
    sweep: [number, number];
  };
  if (motion) {
    const push = async (kit: string, name: string, hx: number, hy: number) => {
      const a = (await K.kitOf(kit))(name);
      a.receiveShadow = true;
      a.position.copy(b(hx - spot.handle[0], hy - spot.handle[1] - 0.02, 0));
      c.scene.add(a);
      c.scene.add(K.shade(b(hx - 0.35, hy - 0.9, 0.001), 1.5, 0.42));
    };
    if (motion === 1) {
      // out of the hack, the stone in hand, the glide just begun
      const x = 0.2,
        y = REL - 1.7;
      await push("athlete", "slide", x, y);
      stone(x, y, "g", 0.25);
      run([0.16, y - 3.2], [x, y - 0.2], 0.12);
      eye = [0.3, REL - 7.0, 2.35];
      at = [0.06, REL + (small ? 0.1 : 1.2), 0];
    }
    if (motion === 2) {
      // let go at the line: the hand still open after it, the stone away and turning
      const x = 0.3,
        y = REL - 0.05;
      await push("athlete4", "release", x, y);
      stone(x + 0.12, y + 1.75, "g", 1.0);
      run([x + 0.02, y + 0.35], [x + 0.11, y + 1.55], 0.34);
      eye = [0.42, REL - 5.2, 2.3];
      at = [0.14, REL + (small ? 2.1 : 3.3), 0];
    }
    if (motion === 3) {
      // the camera has gone with the stone; each swipe is a stroke of the broom
      const y = HY - 13.4;
      await brush(0.18, y, -0.09);
      stone(0.18, y, "g", 2.3);
      run([0.3, y - 3.6], [0.18, y - 0.2], 0.08);
      eye = [0.4, y - 4.4, 1.85];
      at = [0.46, y + 2.5, 0.2];
    }
    if (motion === 4) {
      // over the edge of the house, the broom still working, the camera still behind the stone
      const y = HY - 2.05;
      await brush(0.1, y, 0.14);
      stone(0.1, y, "g", 3.4);
      run([0.2, y - 3.6], [0.1, y - 0.2], 0.07);
      eye = [0.34, y - 4.5, 2.1];
      at = [0.46, y + 2.4, 0.2];
    }
    fov = small ? 40 : 49;
  } else if (frame === "sweep") {
    await brush(-0.1, 8.6);
    stone(-0.1, 8.6, "g", 0.7);
    run([-0.42, 4.7], [-0.1, 8.6]);
    eye = [0.1, small ? 4.5 : 4.35, small ? 2.0 : 2.05];
    at = [small ? 0.22 : 0.24, 10.6, small ? 0.3 : 0.36];
    fov = small ? 42 : 51;
  } else if (frame === "aim") {
    // setting the throw: up under the lights and well down the sheet, so the whole house and every stone in it is laid
    // out to be read. The start is set on a rail of light at the near edge, square with the release line far behind.
    const y = small ? 6.2 : 5.42,
      x = 0.3;
    ribbon(
      [
        [-0.92, y],
        [-0.4, y],
        [0.4, y],
        [0.92, y],
      ],
      0.045,
      "#1fa8ff",
      1,
      0.01,
    );
    for (const e of [-0.92, 0.92]) c.scene.add(ring(e, y, 0, 0.06, "#1fa8ff", 1));
    c.scene.add(K.pool(b(x, y, 0.004), 0.62, "#7fd0ff", 0.75));
    c.scene.add(ring(x, y, 0, 0.1, "#ffffff", 1));
    c.scene.add(ring(x, y, 0.155, 0.2, "#ffffff", 1));
    c.scene.add(ring(0.05, 13, 0.27, 0.33, GOLD, 1));
    eye = [0, 1.7, 5.85];
    at = [0, small ? 9.95 : 9.35, 0];
    fov = small ? 47.4 : 53.5;
    hud(c, "In", 0.68);
  } else if (!fin) {
    const mid = frame === "mid";
    const sx = mid ? 0.3 : 0.12,
      sy = REL + (mid ? 0.9 : 0);
    const A = await K.kitOf(mid ? "athlete" : "athlete2");
    const a = A(mid ? "slide" : "down");
    a.receiveShadow = true;
    if (mid) a.position.copy(b(sx - spot.handle[0], sy - spot.handle[1] - 0.02, 0));
    else {
      a.position.copy(b(sx - 0.74, sy - 0.02, 0));
      a.rotation.y = -0.42;
    }
    c.scene.add(a);
    c.scene.add(
      K.shade(b(sx - (mid ? 0.35 : 0.74), sy - (mid ? 0.9 : 0), 0.001), mid ? 1.5 : 0.9, 0.42),
    );
    stone(sx, sy, "g", mid ? 0.25 : 0.1);
    // where it starts: a rail of light across the sheet, the stone's place burning on it
    ribbon(
      [
        [-0.92, REL],
        [-0.4, REL],
        [0.4, REL],
        [0.92, REL],
      ],
      0.05,
      "#1fa8ff",
      1,
      0.01,
    );
    for (const e of [-0.92, 0.92]) c.scene.add(ring(e, REL, 0, 0.075, "#1fa8ff", 1));

    // where you are aiming: the skip's light in the house
    c.scene.add(ring(mid ? 0.05 : 0, 13, 0.14, 0.21, GOLD, 1));
    // low and close behind the stone, so the boards and the lines run away to a small house high on the screen
    eye = mid ? [0.6, REL - 5.0, 2.35] : [0, REL - 5.0, 2.3];
    at = [mid ? 0.24 : 0, REL + (small ? 3.3 : 3.6), 0];
    fov = small ? 39 : 48;
    hud(c, "In", mid ? 0.68 : 0);
  }
  const A2 = fin ? await K.kitOf("athlete2") : null;
  if (win) {
    if (k === 1) {
      stone(0.04, 12.86, "g", 1.9, 0, 1);
      const r = stone(0.58, 13.52, "r", 0.8);
      void r;
      ribbon(
        [
          [-0.55, 9.4],
          [-0.35, 10.6],
          [-0.12, 11.9],
          [0.02, 12.62],
        ],
        0.16,
        "#ffffff",
        0.5,
      );
      ribbon(
        [
          [0.18, 13.05],
          [0.44, 13.36],
        ],
        0.1,
        "#ffffff",
        0.55,
      );
      c.scene.add(K.glow(b(0.24, 13.14, 0.16), 0.42, "#ffffff", 0.75));
      eye = [-0.95, 9.9, 1.45];
      at = [0.05, 13.15, 0.3];
      fov = small ? 44 : 54;
    }
    if (k === 2) {
      const a = A2!("cheer");
      a.position.copy(b(-0.1, 11.55, 0));
      a.rotation.y = Math.PI + 0.35;
      c.scene.add(a);
      c.scene.add(K.shade(b(-0.1, 11.55, 0.001), 1.1, 0.55));
      c.scene.add(K.pool(b(-0.1, 11.7, 0.003), 3.0, "#ffc860", 0.16));
      eye = [0.3, 7.75, 0.85];
      at = [-0.02, 12.1, 1.55];
      fov = small ? 41 : 50;
    }
    if (k === 3) {
      const a = A2!("cheer");
      a.position.copy(b(0.05, 15.35, 0));
      a.rotation.y = Math.PI - 0.1;
      c.scene.add(a);
      c.scene.add(K.shade(b(0.05, 15.35, 0.001), 1.1, 0.5));
      eye = [0, 8.75, 2.55];
      at = [0, 13.6, 0.8];
      fov = small ? 42 : 52;
    }
  }
  if (loss) {
    if (k === 1) {
      stone(-0.22, 12.66, "r", 0.6, 0, 0.6);
      ribbon(
        [
          [1.0, 9.2],
          [0.75, 10.4],
          [0.15, 11.9],
          [-0.16, 12.44],
        ],
        0.16,
        RED,
        0.65,
      );
      c.scene.add(K.glow(b(-0.09, 12.85, 0.16), 0.4, "#ffffff", 0.75));
      eye = [-0.95, 9.9, 1.45];
      at = [0.05, 13.1, 0.3];
      fov = small ? 44 : 54;
    }
    if (k === 2) {
      stone(0, 12.95, "r", 1.7);
      stone(0.98, 13.86, "g", 2.2, 0, 1);
      ribbon(
        [
          [0.1, 13.12],
          [0.5, 13.45],
          [0.86, 13.74],
        ],
        0.18,
        "#ffffff",
        0.8,
      );
      eye = [-0.75, 10.2, 1.75];
      at = [0.12, 13.15, 0.42];
      fov = small ? 44 : 54;
    }
    if (k === 3) {
      const a = A2!("down");
      a.position.copy(b(-0.55, 15.3, 0));
      a.rotation.y = Math.PI + 0.12;
      c.scene.add(a);
      c.scene.add(K.shade(b(-0.55, 15.3, 0.001), 1.0, 0.5));
      eye = [0.25, 8.75, 2.55];
      at = [0, 13.5, 0.72];
      fov = small ? 42 : 52;
    }
  }
  const cq = c.q.get("cam");
  if (cq) {
    const v = cq.split(",").map(Number);
    eye = [v[5] ?? 0, v[0]!, v[1]!];
    at = [v[6] ?? 0, v[2]!, v[3]!];
    fov = v[4]!;
  }
  c.setPose(K.pose(eye, at, fov));
  if (screenAt) {
    // hung where it covers only the crowd, 88 px across
    const px = 88,
      e = new T.Vector3(...(c.pose.eye as K.V3)),
      t = new T.Vector3(...(c.pose.target as K.V3));
    const f = t.clone().sub(e).normalize(),
      r = new T.Vector3().crossVectors(f, new T.Vector3(0, 1, 0)).normalize(),
      u = new T.Vector3().crossVectors(r, f);
    const d = 12,
      H = 2 * d * Math.tan((fov * D) / 2),
      m = H / c.H;
    const cx = 58 - c.W / 2,
      cy = c.H / 2 - 60;
    screenAt.position
      .copy(e)
      .addScaledVector(f, d)
      .addScaledVector(r, cx * m)
      .addScaledVector(u, cy * m);
    screenAt.scale.setScalar((px * m) / 1.16);
    screenAt.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r, u, f.clone().negate()));
    screenAt = null;
  }
}
let screenAt: T.Group | null = null;
/** Three small thumb-size controls, in the app's own type. */
function hud(c: K.Ctx, on: string, pow: number) {
  const s = document.createElement("style");
  s.textContent = `.cb{position:absolute;bottom:14px;height:44px;border-radius:14px;font:800 16px Archivo;display:flex;align-items:center;justify-content:center;color:#f3f6ff;background:linear-gradient(#23346e,#141f4a);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 4px 12px rgba(6,14,40,.45)}.cb.on{box-shadow:inset 0 0 0 2px #ffc24a,0 4px 12px rgba(6,14,40,.45)}.cb.go{color:#241600;background:linear-gradient(#ffd578,#f3a81e);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 4px 14px rgba(6,14,40,.45)}`;
  document.head.appendChild(s);
  // power: one slim bar between the turn buttons and Throw
  {
    const t = document.createElement("div");
    t.style.cssText =
      "position:absolute;left:140px;right:98px;bottom:28px;height:16px;border-radius:8px;background:linear-gradient(#0c1433,#1a2857);box-shadow:inset 0 0 0 1.5px rgba(214,228,255,.62),0 3px 10px rgba(6,14,40,.45);overflow:hidden";
    const f = document.createElement("div");
    f.style.cssText = `position:absolute;left:3px;top:3px;bottom:3px;width:calc(${pow * 100}% - 3px);border-radius:5px;background:linear-gradient(90deg,#f39a12,#ffd45e);box-shadow:0 0 10px #ffb020;display:${pow ? "block" : "none"}`;
    t.append(f);
    c.hud.appendChild(t);
  }
  for (const [t, x, w, cl] of [
    ["In", "left:12px", 54, on === "In" ? "on" : ""],
    ["Out", "left:72px", 54, on === "Out" ? "on" : ""],
    ["Throw", "right:12px", 72, "go"],
  ] as const) {
    const d = document.createElement("div");
    d.className = "cb " + cl;
    d.style.cssText = x + ";width:" + w + "px";
    d.textContent = t;
    c.hud.appendChild(d);
  }
}
