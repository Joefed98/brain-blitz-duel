import * as K from "./kit";
import { T, b, D } from "./kit";
const GOLD = "#ffc24a";
export async function draw(c: K.Ctx, frame: string) {
  const small = c.small,
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    k = win || loss ? +frame.at(-1)! : 0;
  await K.env(c, "swish", 0.9);
  const gain = { value: win ? [1, 1, 1.03, 1][k]! : 1 };
  const st = await K.stage(c, "swish", {
    gain,
    dyn: 0.85,
    fix: (m) => {
      const e: Record<string, number> = { floor: 0.55, desk: 0.45, rug: 0.1, wall: 0.2, ceil: 0.1 };
      if (e[m.name] !== undefined) m.envMapIntensity = e[m.name]!;
    },
  });
  st.forEach((m) => (m.receiveShadow = true));
  const room = st.get("room")!;
  {
    const v = st.get("view")!;
    const t = await K.tex("w_view.png");
    t.flipY = false;
    t.flipY = true;
    v.visible = false;
    const q = new T.Mesh(
      new T.PlaneGeometry(13, 6.5),
      new T.MeshBasicMaterial({ map: t, toneMapped: false, color: "#eef4fa" }),
    );
    q.position.copy(b(0, 6.8, 1.65));
    c.scene.add(q);
  }
  // the pendant lights ripple on, one after the other, when it is won
  const lampOn = win ? (k === 1 ? [1, 0.6, 0.6] : [1.15, 1.15, 1.15]) : [0.9, 0.9, 0.9];
  [0, 1, 2].forEach((i) => {
    const m = st.get("lamp" + i)!;
    m.material = K.lit("#fff2d6", lampOn[i]!);
    if (win && k > 1) {
      const y = [0.95, 2.15, 3.35][i]!;
      c.scene.add(K.halo(c, b(-1.1, y, 2.68), b(1.1, y, 2.68), 0.16, "#ffe0a0", 0.45));
    }
  });
  // the sun through the big window, onto the rug
  const sun = new T.DirectionalLight("#ffedc8", win && k === 3 ? 3.0 : 2.5);
  sun.position.copy(b(-2.6, 6.4, 5.6));
  sun.target.position.copy(b(0.1, 0.4, 0.3));
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -3.2,
    right: 3.2,
    top: 3.4,
    bottom: -3.0,
    near: 0.5,
    far: 14,
  });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  c.scene.add(sun, sun.target);
  // window bars throw the pattern of light on the floor (the ceiling must not)
  for (const x of [-1.65, 0, 1.65]) {
    const q = new T.Mesh(
      new T.BoxGeometry(0.07, 3.4, 0.12),
      new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    );
    q.position.copy(b(x, 4.6, 1.7));
    q.castShadow = true;
    c.scene.add(q);
  }
  void room;
  const fill = new T.DirectionalLight("#eaf3ff", 0.75);
  fill.position.copy(b(0.6, -3.2, 3.2));
  c.scene.add(fill);
  const P = await K.kitOf("swishprops");
  const mats = (m: T.Mesh, f: (q: T.MeshPhysicalMaterial) => void) => {
    const g = (q: T.Material) => {
      const n = q.clone() as T.MeshPhysicalMaterial;
      f(n);
      return n;
    };
    m.material = Array.isArray(m.material) ? m.material.map(g) : g(m.material);
    return m;
  };
  /** A called object is lit: a warm lamp of its own on it, its near side glowing, a pool at its foot. first = brighter */
  const call = (ms: T.Object3D[], p: [number, number], r: number, h: number, first: boolean) => {
    const e = first ? 0.5 : 0.2;
    for (const o of ms)
      o.traverse((q) => {
        const m = q as T.Mesh;
        if (m.isMesh)
          mats(m, (n) => {
            if (!n.transparent) {
              n.emissive = n.color.clone().lerp(new T.Color("#ffb52e"), 0.18);
              if (n.map) n.emissiveMap = n.map;
              n.emissiveIntensity = (n.metalness > 0.5 ? 0.35 : 1) * e;
            }
          });
      });
    c.scene.add(
      K.pool(b(p[0], p[1], 0.024), r * (first ? 4.0 : 3.3), "#ffbe4a", first ? 0.95 : 0.42),
    );
    c.scene.add(
      K.glow(
        b(p[0], p[1] + r * 0.9, h * 0.55),
        Math.max(r * 3.4, h * 1.7),
        "#ffb63a",
        first ? 0.5 : 0.18,
      ),
    );
  };
  const put = (
    n: string,
    x: number,
    y: number,
    z: number,
    s: number | [number, number, number],
    rz = 0,
  ) => {
    const m = P(n);
    if (Array.isArray(s)) m.scale.set(s[0], s[2], s[1]);
    else m.scale.setScalar(s);
    m.position.copy(b(x, y, z));
    m.rotation.y = rz;
    m.receiveShadow = true;
    c.scene.add(m);
    return m;
  };
  const foot = (x: number, y: number, r: number, op = 0.55) =>
    c.scene.add(K.shade(b(x, y, 0.021), r * 2.9, op));
  const paper = (x: number, y: number, z: number, r: number, seed = 0, n = seed % 3) => {
    const m = P("paper" + n);
    const pm = (
      Array.isArray(m.material) ? m.material[0]! : m.material
    ).clone() as T.MeshPhysicalMaterial;
    pm.vertexColors = true;
    pm.color.set("#ffffff");
    m.material = pm;
    m.scale.setScalar(r);
    m.rotation.set(seed * 1.7, seed * 2.3, seed * 0.9);
    m.position.copy(b(x, y, z));
    m.receiveShadow = true;
    c.scene.add(m);
    return m;
  };
  // ---- the bin
  const BX = 0.02,
    BY = 0.62,
    BR = 0.36,
    BH = 0.36 * 2;
  const binLit = (o: number) => {
    c.scene.add(K.pool(b(BX, BY, BH * 0.9), BR * 2.2, GOLD, o));
    c.scene.add(K.glow(b(BX, BY, BH * 0.98), BR * 2.6, "#ffa826", 0.45 * o));
    const l = new T.PointLight("#ffbe50", 1.6 * o, 1.6, 1.6);
    l.position.copy(b(BX, BY, BH + 0.15));
    c.scene.add(l);
  };
  put("bin", BX, BY, 0.02, BR);
  foot(BX, BY, BR, 0.7);
  const inBin = (n: number, top = 0.4) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = i % 7 === 0 ? 0.05 : 0.16;
      paper(
        BX + r * Math.cos(a),
        BY + r * Math.sin(a),
        top + (i > 4 ? 0.12 : 0) + 0.03 * (i % 3),
        0.125,
        i + 3,
      );
    }
  };
  const boxes = (x: number, y: number, s = 0.62) => {
    const a = put("box", x, y, 0.02, [s, s * 0.9, s * 0.82], 0.12),
      e = put("box", x + 0.02, y + 0.02, 0.02 + s * 0.82, [s * 0.78, s * 0.74, s * 0.62], -0.2);
    foot(x, y, s * 0.62, 0.7);
    return [a, e];
  };
  const books = (x: number, y: number, s = 0.66, rz = 0.18) => {
    const a = put("stool", x, y, 0.02, [0.34, 0.34, 0.36]);
    const e = put("books", x, y, 0.02 + 0.385, s, rz);
    foot(x, y, 0.34, 0.6);
    return [a, e];
  };
  const fan = (x: number, y: number, rz: number, s = 0.34) => {
    const g = new T.Group();
    const cg = P("fancage"),
      bl = P("fanblades"),
      sd = P("fanstand");
    for (let i = 0; i < 5; i++) {
      const q = P("fanblades");
      mats(q, (m) => {
        m.transparent = true;
        m.opacity = 0.2;
        m.depthWrite = false;
      });
      q.rotation.z = i * 0.21;
      q.castShadow = false;
      g.add(q);
    }
    void bl;
    g.add(cg, sd);
    g.scale.setScalar(s);
    g.rotation.y = rz;
    g.position.copy(b(x, y, 0.02 + 1.62 * s + 0.36));
    c.scene.add(g);
    const t = put("stool", x, y - 0.04, 0.02, [0.27, 0.27, 0.335]);
    foot(x, y, 0.28, 0.6);
    g.updateMatrixWorld();
    return [g as T.Object3D, t];
  };
  const pad = (x: number, y: number, s = 0.36) => {
    const a = put("pad", x, y, 0.02, s);
    foot(x, y, s * 1.05, 0.6);
    return [a];
  };
  // ---- the glass partition: whole, cracked, or gone in a few big pieces
  const GX = 0.02,
    GY = 1.42,
    GW = 1.3,
    GH = 1.62;
  const alu = K.std("#dfe5ec", 0.25, 1),
    glassM = () =>
      new T.MeshPhysicalMaterial({
        color: "#bfe6f2",
        roughness: 0.03,
        metalness: 0,
        transparent: true,
        opacity: 0.2,
        envMapIntensity: 1.6,
        side: T.DoubleSide,
        depthWrite: false,
        clearcoat: 1,
      });
  const post = (x: number) => {
    const m = new T.Mesh(new T.BoxGeometry(0.05, GH + 0.1, 0.05), alu);
    m.position.copy(b(GX + x, GY, 0.02 + (GH + 0.1) / 2));
    m.castShadow = true;
    c.scene.add(m);
    const f = new T.Mesh(new T.BoxGeometry(0.08, 0.03, 0.46), alu);
    f.position.copy(b(GX + x, GY, 0.035));
    c.scene.add(f);
  };
  const bar = (z: number) => {
    const m = new T.Mesh(new T.BoxGeometry(GW, 0.05, 0.05), alu);
    m.position.copy(b(GX, GY, z));
    m.castShadow = true;
    c.scene.add(m);
  };
  const rays = (cx: number, cz: number, n = 9, seed = 4) => {
    const R = K.rng(seed);
    const o: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + R() * 0.55) / n) * 6.283;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const t = Math.min(
        dx > 0 ? (GW / 2 - cx) / dx : (-GW / 2 - cx) / dx,
        dz > 0 ? (GH - cz) / dz : -cz / dz,
      );
      o.push([cx + dx * t, cz + dz * t]);
    }
    return o;
  };
  const glass = (state: "whole" | "cracked" | "gone", hit: [number, number] = [0.22, 1.0]) => {
    post(-GW / 2);
    post(GW / 2);
    bar(0.02 + GH + 0.075);
    bar(0.1);
    const V = (x: number, z: number, y = 0) => b(GX + x, GY + y, 0.1 + z);
    if (state !== "gone") {
      const m = new T.Mesh(new T.PlaneGeometry(GW, GH), glassM());
      m.position.copy(b(GX, GY, 0.1 + GH / 2));
      c.scene.add(m);
      // a sheen so clear glass still reads
      const sh = new T.Mesh(
        new T.PlaneGeometry(GW, GH),
        new T.MeshBasicMaterial({
          map: K.canvas(256, 320, (g) => {
            g.clearRect(0, 0, 256, 320);
            const q = g.createLinearGradient(0, 320, 256, 0);
            q.addColorStop(0.3, "rgba(255,255,255,0)");
            q.addColorStop(0.36, "rgba(255,255,255,.34)");
            q.addColorStop(0.5, "rgba(255,255,255,.20)");
            q.addColorStop(0.505, "rgba(255,255,255,0)");
            q.addColorStop(0.56, "rgba(255,255,255,0)");
            q.addColorStop(0.565, "rgba(255,255,255,.24)");
            q.addColorStop(0.6, "rgba(255,255,255,.14)");
            q.addColorStop(0.605, "rgba(255,255,255,0)");
            g.fillStyle = q;
            g.fillRect(0, 0, 256, 320);
          }),
          transparent: true,
          depthWrite: false,
        }),
      );
      sh.position.copy(b(GX, GY - 0.004, 0.1 + GH / 2));
      c.scene.add(sh);
    }
    if (state === "cracked") {
      const pts = rays(hit[0], hit[1], 11);
      const line = (p: [number, number], q: [number, number], w: number) => {
        const R = K.rng(Math.round((p[0] + q[1]) * 999) >>> 0);
        const n = 5;
        const cur: T.Vector3[] = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const j = i && i < n ? (R() - 0.5) * 0.05 : 0;
          cur.push(V(p[0] + (q[0] - p[0]) * t + j, p[1] + (q[1] - p[1]) * t - j, -0.008));
        }
        const m = new T.Mesh(
          new T.TubeGeometry(new T.CatmullRomCurve3(cur, false, "catmullrom", 0), 24, w, 5),
          new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.92 }),
        );
        c.scene.add(m);
      };
      pts.forEach((p) =>
        line(hit, [hit[0] + (p[0] - hit[0]) * 0.94, hit[1] + (p[1] - hit[1]) * 0.94], 0.0042),
      );
      for (const r of [0.16, 0.34])
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length]!;
          const d = Math.hypot(p[0] - hit[0], p[1] - hit[1]),
            e = Math.hypot(q[0] - hit[0], q[1] - hit[1]);
          if ((i + Math.round(r * 10)) % 4 !== 0)
            line(
              [hit[0] + ((p[0] - hit[0]) / d) * r, hit[1] + ((p[1] - hit[1]) / d) * r],
              [hit[0] + ((q[0] - hit[0]) / e) * r, hit[1] + ((q[1] - hit[1]) / e) * r],
              0.0032,
            );
        });
    }
    if (state === "gone") {
      const pts = rays(hit[0], hit[1], 8);
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length]!;
        const tri: [number, number][] = [[hit[0], hit[1]], p, q];
        const cx = (tri[0]![0] + p[0] + q[0]) / 3,
          cz = (tri[0]![1] + p[1] + q[1]) / 3;
        const s = new T.Shape();
        tri.forEach(([x, z], j) =>
          j
            ? s.lineTo((x - cx) * 0.96, (z - cz) * 0.96)
            : s.moveTo((x - cx) * 0.96, (z - cz) * 0.96),
        );
        s.closePath();
        const g = new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
        const gm = glassM();
        gm.opacity = 0.34;
        const m = new T.Mesh(g, [
          gm,
          new T.MeshPhysicalMaterial({
            color: "#e6fbff",
            emissive: "#9fe8ff",
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.9,
          }),
        ]);
        const fly = 1.1;
        const dx = cx - hit[0],
          dz = cz - hit[1];
        m.position.copy(V(cx + dx * 0.28 * fly, cz + dz * 0.22 * fly - 0.1, -0.16 - 0.1 * (i % 3)));
        m.rotation.set(i % 2 ? 0.35 : -0.4, ((i % 3) - 1) * 0.55, i % 2 ? 0.18 : -0.22);
        m.castShadow = true;
        c.scene.add(m);
      });
    }
  };
  // ---- your desk: the ball you are about to throw, and the throws you have left
  const DZ = 1.0;
  const R0 = 0.118;
  const left = (n: number) => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.0625;
      const m = paper(x, small ? -1.72 : -1.845, DZ + 0.031, 0.031, i + 2);
      m.castShadow = false;
      c.scene.add(K.shade(b(x + 0.004, (small ? -1.72 : -1.845) - 0.006, DZ + 0.0022), 0.09, 0.55));
    }
  };
  const mine = (x = 0, y = -1.66, z = DZ + R0 * 0.96) => {
    const m = paper(x, y, z, R0, 1);
    m.castShadow = false;
    c.scene.add(
      K.shade(
        b(x + 0.02, y - 0.02, DZ + 0.002),
        R0 * 2.9 * (z > DZ + R0 ? 1.15 : 1),
        z > DZ + R0 * 1.2 ? 0.35 : 0.62,
      ),
    );
    return m;
  };
  const arc = (p: T.Vector3, q: T.Vector3, h: number, w: number, op: number, n = 14) => {
    for (let i = 0; i < n; i++) {
      const f = (t: number) =>
        p
          .clone()
          .lerp(q, t)
          .add(new T.Vector3(0, h * 4 * t * (1 - t), 0));
      c.scene.add(
        K.halo(
          c,
          f(i / n),
          f((i + 1) / n),
          w * (0.35 + (0.65 * (i + 1)) / n),
          "#ffffff",
          op * 0.7 * ((i + 1) / n) ** 2.2,
        ),
      );
    }
  };
  let eye: K.V3 = [0, -2.62, 1.8],
    at: K.V3 = [0, 0.85, 0.8],
    fov = small ? 55 : 65.5;
  if (small) {
    at = [0, 0.85, 0.86];
    eye = [0, -2.62, 1.8];
  }
  /** One or two called objects, in order: a lit outline round each, and on a double call the order painted on the objects themselves. */
  const LINE = "#ffcf3d";
  const called = (...g: T.Object3D[][]) =>
    K.outline(
      c,
      g.map((obs, i) => ({ obs, col: LINE, w: i ? 4 : 4.5, glow: i ? 0.6 : 0.85 })),
    );
  const mark = (n: number) => {
    const t = K.canvas(256, 256, (q) => {
      q.fillStyle = "#ffc93a";
      q.beginPath();
      q.arc(128, 128, 124, 0, 7);
      q.fill();
      q.lineWidth = 9;
      q.strokeStyle = "#fff3cf";
      q.beginPath();
      q.arc(128, 128, 111, 0, 7);
      q.stroke();
      q.fillStyle = "#17120a";
      q.font = "800 178px Archivo";
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.fillText(String(n), n === 1 ? 122 : 128, 139);
    });
    return new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: t,
        transparent: true,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
  };
  if (frame === "start") {
    glass("whole");
    const bk = books(-0.76, 1.12);
    boxes(0.8, 1.18);
    call(bk, [-0.76, 1.12], 0.34, 0.95, true);
    called(bk);
    left(9);
    if (small) mine(0, -1.5, DZ + R0 * 1.25);
    else mine();
  }
  if (frame === "mid") {
    glass("cracked");
    const f = fan(-0.8, 1.04, 0.55);
    const bx = boxes(0.8, 1.1);
    const pd = pad(-0.44, -0.02, 0.4);
    inBin(4);
    binLit(0.3);
    call(pd, [-0.44, -0.02], 0.4, 0.3, true);
    call(bx, [0.8, 1.1], 0.36, 0.9, false);
    called(pd, bx);
    void f;
    left(4);
    {
      const m = mark(1);
      m.scale.set(0.4, 0.56, 1);
      m.rotation.x = -Math.PI / 2;
      m.position.copy(b(-0.44, -0.02, 0.02 + 0.4 * 0.36));
      c.scene.add(m);
      const q = mark(2);
      q.scale.setScalar(0.32);
      const g = (bx[0] as T.Mesh).geometry;
      g.computeBoundingBox();
      const B = g.boundingBox!;
      const a = 0.12,
        d = 0.62 * 0.9 * B.max.z + 0.012;
      q.position.copy(
        b(
          0.8 + Math.sin(a) * d,
          1.1 - Math.cos(a) * d,
          0.02 + (0.62 * 0.82 * (B.min.y + B.max.y)) / 2,
        ),
      );
      q.rotation.y = a;
      c.scene.add(q);
    }
    const p0 = b(0.1, -1.6, 1.18),
      q = b(-0.16, -0.62, 1.02);
    const m = paper(-0.16, -0.62, 1.02, R0, 1);
    m.castShadow = true;
    arc(p0, q, 0.14, 0.07, 0.28);
  }
  if (win) {
    if (k === 1) {
      glass("gone", [0.12, 1.02]);
      const bk = books(-0.86, 0.9);
      call(bk, [-0.86, 0.9], 0.34, 0.95, false);
      inBin(8, 0.54);
      binLit(0.55);
      paper(BX + 0.02, BY, BH + 0.2, 0.135, 1);
      arc(b(0.12, 1.36, 1.14), b(BX + 0.03, BY + 0.05, BH + 0.3), 0.18, 0.07, 0.32);
      eye = [0.3, -1.55, 1.62];
      at = [0.0, 0.95, 0.8];
      fov = small ? 52 : 62;
    }
    if (k === 2) {
      books(-0.9, 0.95);
      binLit(0.55);
      c.scene.add(
        K.shaft(b(BX, BY, BH * 0.95), b(BX, BY, BH + 1.35), BR * 0.8, BR * 1.5, "#ffb63a", 0.2),
      );
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) / 9) * 6.283,
          r = 0.52 + 0.06 * (i % 2),
          h = 1.42 + 0.16 * Math.sin(i * 2.1);
        paper(BX + r * Math.cos(a), BY + r * 0.72 * Math.sin(a), h, 0.135, i + 2);
        const p = b(BX + r * 0.55 * Math.cos(a), BY + r * 0.4 * Math.sin(a), BH + 0.18),
          q = b(BX + r * 0.95 * Math.cos(a), BY + r * 0.7 * Math.sin(a), h - 0.1);
        c.scene.add(K.halo(c, p, q, 0.05, "#ffb63a", 0.3));
      }
      paper(BX, BY, 1.86, 0.155, 1);
      eye = [0, -1.75, 1.2];
      at = [0, 0.75, 1.08];
      fov = small ? 52 : 62;
    }
    if (k === 3) {
      books(-0.9, 0.95);
      boxes(0.92, 1.0);
      binLit(0.4);
      const o: [number, number, number][] = [
        [0, 0, 0.0],
        [0.17, 0.05, -0.02],
        [-0.16, 0.06, -0.02],
        [0.07, -0.17, -0.02],
        [-0.09, -0.16, -0.01],
        [0.05, 0.18, -0.01],
        [0.02, -0.02, 0.17],
        [0.14, -0.08, 0.14],
        [-0.12, -0.05, 0.15],
        [0.01, 0.0, 0.31],
      ];
      o.forEach(([x, y, z], i) => paper(BX + x, BY + y, BH + 0.05 + z, 0.135, i + 1));
      for (const q of [-1, 0, 1])
        c.scene.add(
          K.shaft(
            b(-1.9 + q * 0.5, 4.0, 3.2),
            b(BX + q * 0.22, BY, 0.1),
            0.18,
            0.4,
            "#ffe2a0",
            0.07,
            1.2,
          ),
        );
      eye = [0.42, -1.1, 1.52];
      at = [0.0, 0.8, 0.7];
      fov = small ? 48 : 58;
    }
  }
  if (loss) {
    inBin(6, 0.56);
    binLit(0.4);
    const f = fan(-0.9, 1.02, 0.62);
    const bx = boxes(0.92, 1.05);
    void f;
    void bx;
    glass("cracked");
    if (k === 1) {
      paper(BX + 0.3, BY - 0.1, BH + 0.2, 0.135, 1);
      arc(b(-0.1, -0.55, 1.4), b(BX + 0.27, BY - 0.14, BH + 0.24), 0.12, 0.07, 0.32);
      c.scene.add(K.glow(b(BX + 0.27, BY - 0.1, BH + 0.05), 0.26, "#fff6d8", 0.8));
      eye = [0.22, -1.55, 1.62];
      at = [0.05, 0.9, 0.72];
      fov = small ? 50 : 60;
    }
    if (k === 2) {
      paper(0.4, -0.12, 0.15, 0.135, 2);
      foot(0.4, -0.12, 0.13, 0.6);
      robot(P, c, 0.98, -0.42, 0.32, -2.3);
      eye = [0.24, -1.62, 1.5];
      at = [0.22, 0.62, small ? 0.4 : 0.52];
      fov = small ? 52 : 62;
    }
    if (k === 3) {
      robot(P, c, 0.4, -0.22, 0.34, -2.75);
      paper(0.29, -0.4, 0.155, 0.135, 2);
      foot(0.4, -0.22, 0.36, 0.6);
      eye = [0.2, -1.62, 1.44];
      at = [0.18, 0.62, small ? 0.42 : 0.54];
      fov = small ? 52 : 62;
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
}
function robot(P: (n: string) => T.Mesh, c: K.Ctx, x: number, y: number, s: number, rz: number) {
  const g = new T.Group();
  g.add(P("vac"), P("vacled"));
  g.scale.setScalar(s);
  g.rotation.y = rz;
  g.position.copy(b(x, y, 0.022));
  c.scene.add(g);
  c.scene.add(K.shade(b(x, y, 0.021), s * 2.7, 0.65));
  c.scene.add(K.glow(b(x, y, 0.022 + 0.34 * s), s * 1.5, "#6fe4ff", 0.28));
}
