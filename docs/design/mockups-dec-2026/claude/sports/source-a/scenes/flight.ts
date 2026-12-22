import * as K from "./kit";
import { T, b, D } from "./kit";
const TY = 9,
  TZ = 1.42,
  LEAN = -9 * D;
/** A point on the target's face: (x across, v up the face, n out towards the archer), in target units. */
const tp = (x: number, v: number, n = 0) =>
  b(
    x,
    TY - n * Math.cos(LEAN) - v * Math.sin(LEAN) - 0.0,
    TZ + v * Math.cos(LEAN) - n * Math.sin(LEAN) * -1 * -1,
  );
export async function draw(c: K.Ctx, frame: string) {
  const small = c.small,
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    k = win || loss ? +frame.at(-1)! : 0;
  await K.env(c, "flight", 0.62);
  const st = await K.stage(c, "flight", {
    lm: null,
    fix: (m) => {
      if (m.map) {
        m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
        m.map.anisotropy = 16;
      }
      if (m.name === "grass") m.color.set("#f2ffd8");
      if (m.name === "grass2") m.color.set("#c8dca0");
      if (m.name.startsWith("grass")) m.envMapIntensity = 0.8;
    },
  });
  st.forEach((m) => {
    m.receiveShadow = true;
    m.castShadow = m.name === "things";
  });
  const sky = new T.Mesh(
    new T.PlaneGeometry(190, 95),
    new T.MeshBasicMaterial({ map: await K.tex("f_sky.png"), toneMapped: false }),
  );
  sky.position.copy(b(0, 80, 33));
  c.scene.add(sky);
  c.scene.fog = new T.Fog("#cfe6f4", 13, 62);
  (sky.material as T.MeshBasicMaterial).fog = false;
  // sun, low over the archer's left shoulder
  const sun = new T.DirectionalLight("#fff0d2", 3.3);
  sun.position.copy(b(-5.5, -1.5, 8.5));
  sun.target.position.copy(b(0, 6, 0.6));
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -7, near: 1, far: 30 });
  sun.shadow.radius = 2.5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  c.scene.add(sun, sun.target);
  c.scene.add(new T.HemisphereLight("#cfe8ff", "#6d9a3c", 0.75));
  // ------- trees: crowns of leaf sprays, lit as one round mass each
  const leaf = await K.tex("f_leaf.png");
  const crown = (
    cx: number,
    cy: number,
    puffs: [number, number, number, number][],
    col: string,
    seed: number,
  ) => {
    const R = K.rng(seed);
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      cl: number[] = [],
      ix: number[] = [];
    for (const [px, py, pz, pr] of puffs) {
      const n = Math.round(95 * pr * pr + 38);
      for (let i = 0; i < n; i++) {
        const u = R() * 2 - 1,
          a = R() * 6.283,
          s = Math.sqrt(1 - u * u);
        const d = new T.Vector3(s * Math.cos(a), u, s * Math.sin(a));
        const o = b(cx + px, cy + py, pz);
        const p = o.clone().addScaledVector(d, pr * (0.7 + 0.3 * R()));
        const z = d
          .clone()
          .lerp(new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5), 0.55)
          .normalize();
        const x = new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).cross(z).normalize(),
          y = new T.Vector3().crossVectors(z, x);
        const w = 0.34 + 0.16 * R();
        const j = pos.length / 3;
        const sh = 0.8 + 0.42 * Math.min(1, Math.max(0, d.y * 0.6 + 0.55)) + (R() - 0.5) * 0.08;
        for (const [q, r] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const) {
          const v = p
            .clone()
            .addScaledVector(x, q * w)
            .addScaledVector(y, r * w);
          pos.push(v.x, v.y, v.z);
          const m = v.clone().sub(o).normalize();
          nor.push(m.x, m.y, m.z);
          uv.push((q + 1) / 2, (r + 1) / 2);
          cl.push(sh, sh, sh);
        }
        ix.push(j, j + 1, j + 2, j, j + 2, j + 3);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(cl, 3));
    g.setIndex(ix);
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        map: leaf,
        alphaTest: 0.45,
        side: T.DoubleSide,
        roughness: 0.95,
        color: col,
        vertexColors: true,
        envMapIntensity: 1,
      }),
    );
    m.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace(
          "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;",
          "float faceDirection = 1.0;",
        )
        .replace(
          "#include <normal_fragment_begin>",
          T.ShaderChunk.normal_fragment_begin.replace(
            "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;",
            "float faceDirection = 1.0;",
          ),
        );
    };
    m.castShadow = true;
    m.receiveShadow = true;
    m.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: leaf,
      alphaTest: 0.45,
    });
    c.scene.add(m);
  };
  const bark = K.std("#6d4e34", 0.9);
  const tree = (x: number, y: number, h: number, r: number, col: string, seed: number) => {
    const t = new T.Mesh(
      new T.CylinderGeometry((0.09 * h) / 3, (0.17 * h) / 3, h * 0.62, 14),
      bark,
    );
    t.position.copy(b(x, y, h * 0.3));
    t.castShadow = true;
    c.scene.add(t);
    const R = K.rng(seed);
    const pf: [number, number, number, number][] = [[0, 0, h * 0.8, r]];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + R();
      pf.push([
        Math.cos(a) * r * 0.72,
        Math.sin(a) * r * 0.5,
        h * (0.6 + 0.26 * R()),
        r * (0.58 + 0.18 * R()),
      ]);
    }
    pf.push([R() * 0.3, 0, h * 1.02, r * 0.62]);
    crown(x, y, pf, col, seed);
  };
  tree(-2.85, 12.2, 3.9, 1.15, "#fbffe0", 1);
  tree(3.0, 12.9, 4.5, 1.3, "#eaffcc", 2);
  tree(-5.6, 16, 5.0, 1.6, "#e0f8c4", 3);
  tree(5.9, 16.6, 4.8, 1.6, "#f6ffd8", 4);
  tree(-1.0, 19.5, 3.7, 1.3, "#d6f4c0", 5);
  tree(1.7, 20.5, 4.1, 1.4, "#e4fac8", 6);
  tree(-3.9, 21, 5.4, 1.7, "#cdeebc", 7);
  tree(4.4, 21.5, 5.4, 1.7, "#d4f2c0", 8);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.98;
    crown(
      x,
      14.4 + ((i * 7) % 3) * 0.25,
      [
        [0, 0, 0.62, 0.74],
        [0.4, -0.12, 0.45, 0.55],
      ],
      i % 2 ? "#d2f0ae" : "#e2f8c0",
      40 + i,
    );
  }
  // meadow edge flowers and longer tufts beside the lane
  {
    const R = K.rng(77);
    const tuft = K.canvas(128, 128, (g) => {
      for (let i = 0; i < 34; i++) {
        const x = 20 + R() * 88;
        g.strokeStyle = ["#5d9a30", "#78b23e", "#8fc24c", "#4a8428"][i % 4]!;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, 128);
        g.quadraticCurveTo(x + (R() - 0.5) * 26, 60, x + (R() - 0.5) * 60, 14 + R() * 46);
        g.stroke();
      }
    });
    const m = new T.MeshStandardMaterial({
      map: tuft,
      alphaTest: 0.4,
      side: T.DoubleSide,
      roughness: 1,
      color: "#e6ffc8",
    });
    for (let i = 0; i < 150; i++) {
      const s = i % 2 ? 1 : -1;
      const y = -0.6 + R() * 12;
      const x = s * (2.15 + R() * R() * 2.4);
      const h = 0.16 + R() * 0.16;
      const q = new T.Mesh(new T.PlaneGeometry(h * 1.2, h), m);
      q.position.copy(b(x, y, h * 0.48));
      q.rotation.y = R() * 3;
      c.scene.add(q);
      if (i % 3 === 0) {
        const f = new T.Mesh(
          new T.CircleGeometry(0.022, 8),
          K.std(["#fff6e0", "#ffd23a", "#fff6e0"][((i % 9) / 3) | 0]!, 0.7, 0, {
            side: T.DoubleSide,
          }),
        );
        f.position.copy(b(x + 0.04, y, h * 0.95));
        f.rotation.x = -0.5;
        c.scene.add(f);
      }
    }
  }
  const P = await K.kitOf("flightprops"),
    B = await K.kitOf("bow");
  const wind = (
    {
      start: [1, "flaglo"],
      mid: [-1, "flaghi"],
      recap: [-1, "flaglo"],
      win1: [1, "flaglo"],
      win2: [1, "flaglo"],
      win3: [1, "flaglo"],
      loss1: [1, "flaghi"],
      loss2: [1, "flaghi"],
      loss3: [1, "flaglo"],
    } as Record<string, [number, string]>
  )[frame]!;
  for (const [x, y, h] of frame === "start" || frame === "mid"
    ? ([
        [small ? -0.66 : -0.68, 9.9, small ? 2.93 : 3.02],
        [small ? 0.74 : 0.7, 9.9, small ? 2.93 : 3.02],
      ] as const)
    : ([
        [-1.72, 9.9, 3.25],
        [1.72, 9.9, 3.25],
        [-1.95, 3.0, 2.35],
        [1.95, 3.0, 2.35],
      ] as const)) {
    const fs = y < 5 || frame === "start" || frame === "mid" ? 0.62 : 0.9;
    const p = P("pole");
    p.scale.y = h / 3;
    p.position.copy(b(x, y, 0));
    c.scene.add(p);
    const f = P(wind[1]);
    f.material = K.std("#ff6416", 0.62, 0, { side: T.DoubleSide });
    f.scale.set(wind[0] * fs, fs, fs * wind[0]);
    f.position.copy(b(x, y, h - 1.0 * fs - 0.04));
    f.castShadow = true;
    c.scene.add(f);
  }
  // an arrow by its point and the way it flies
  const arrow = (pt: T.Vector3, dir: T.Vector3, len = 0.86, roll = 0, glow = 0) => {
    const a = P("arrow");
    const y = dir.clone().normalize();
    const x = new T.Vector3().crossVectors(y, new T.Vector3(0, 1, 0)).normalize();
    const up = new T.Vector3().crossVectors(x, y);
    const m = new T.Matrix4().makeBasis(x, up, y.clone().negate());
    a.matrixAutoUpdate = false;
    const s = len;
    a.matrix
      .copy(m)
      .multiply(new T.Matrix4().makeRotationZ(roll))
      .scale(new T.Vector3(s * 1.25, s * 1.25, s))
      .setPosition(pt);
    a.castShadow = true;
    c.scene.add(a);
    if (glow) c.scene.add(K.glow(pt.clone().addScaledVector(y, -0.03), glow, "#fff0b8", 0.55));
    return a;
  };
  const F = 0.98 * 0.8; // the face's radius
  const stuck = (x: number, v: number, i = 0, glow = 0) => {
    const p = tp(x * F, v * F, 0.115);
    return arrow(
      p,
      b([0.1, -0.06, 0.04, 0.02, -0.09][i % 5]!, 1, [-0.07, -0.1, -0.05, -0.12, -0.03][i % 5]!),
      0.8,
      i * 0.7,
      glow,
    );
  };
  const FN = tp(0, 0, 1)
    .sub(tp(0, 0, 0))
    .normalize();
  const litGold = (s = 1) => {
    c.scene.add(K.pool(tp(0, 0, 0.128), 0.7 * s, "#ffc93a", 0.55, FN));
  };
  // the quiver: twelve seats, those left still standing in it
  const quiver = (left: number, x: number, y: number, s = 1) => {
    const g = new T.Group();
    const q = P("quiver");
    g.add(q);
    for (let i = 0; i < left; i++) {
      const set = Math.floor(i / 3),
        a = (i - 1) * 0.62 - 0.6;
      const r = 0.105,
        ax = ((i % 3) - 1) * 0.072 + (set % 2 ? 0.03 : 0),
        ay = (set - 1.5) * 0.066;
      void a;
      void r;
      const ar = P("arrow");
      ar.scale.set(1.15, 1.15, 0.8);
      ar.rotation.set(-Math.PI / 2 + (i % 2 ? 0.02 : -0.02), 0, ((i % 3) - 1) * 0.05);
      ar.rotation.set((Math.PI / 2) * -1, 0, 0);
      ar.position.set(ax, 0.19, -ay);
      ar.rotation.x = -Math.PI / 2;
      ar.castShadow = true;
      g.add(ar);
    }
    g.scale.setScalar(s);
    g.position.copy(b(x, y, 0));
    c.scene.add(g);
  };
  let eye: K.V3 = [0, -2.3, 1.66],
    at: K.V3 = [0.02, 9, small ? 1.2 : 1.05],
    fov = small ? 29 : 35;
  // the bow, held low and canted across the view: all of it in sight and none of it, nor the arrow, over the target
  const BL = await K.kitOf("bowlow");
  type P2 = [number, number];
  const bez = (p: P2[], n: number) => {
    const o: P2[] = [];
    for (let k = 0; k < p.length - 1; k += 3)
      for (let i = k ? 1 : 0; i <= n; i++) {
        const t = i / n,
          u = 1 - t;
        o.push(
          [0, 1].map(
            (j) =>
              p[k]![j]! * u ** 3 +
              3 * p[k + 1]![j]! * t * u * u +
              3 * p[k + 2]![j]! * t * t * u +
              p[k + 3]![j]! * t ** 3,
          ) as P2,
        );
      }
    return o;
  };
  /** Where a screen point (css px in the play area) lies, `d` ahead of the eye. */
  const place = (x: number, y: number, d: number) => {
    const e = new T.Vector3(eye[0], eye[2], -eye[1]),
      t = new T.Vector3(at[0], at[2], -at[1]);
    const f = t.sub(e).normalize(),
      r = new T.Vector3().crossVectors(f, new T.Vector3(0, 1, 0)).normalize(),
      u = new T.Vector3().crossVectors(r, f);
    const k = (2 * d * Math.tan((fov * D) / 2)) / c.H;
    return {
      p: e
        .addScaledVector(f, d)
        .addScaledVector(r, (x - c.W / 2) * k)
        .addScaledVector(u, (c.H / 2 - y) * k),
      f,
      r,
      u,
      k,
    };
  };
  const bow = (
    draw: number,
    breath: number,
    o: { x: number; y: number; w: number; cant: number; pitch: number },
  ) => {
    const g = new T.Group();
    const bw = BL("bowlow");
    bw.castShadow = false;
    g.add(bw);
    const V = (q: number, f: number, u: number) => new T.Vector3(q, u, -f);
    const cyl = (p: T.Vector3, q: T.Vector3, r: number, m: T.Material) => {
      const d = q.clone().sub(p);
      const z = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), m);
      z.position.copy(p).addScaledVector(d, 0.5);
      z.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      g.add(z);
    };
    // a flat strip of light let into the belly, from s0 to s1 along a curve of (forward, along) points
    const strip = (cu: P2[], s0: number, s1: number, w: number, off: number, m: T.Material) => {
      const n = cu.length - 1;
      const pos: number[] = [],
        ix: number[] = [];
      const N = 60;
      for (let i = 0; i <= N; i++) {
        const t = (s0 + ((s1 - s0) * i) / N) * n,
          j = Math.min(n - 1, Math.floor(t)),
          h = t - j;
        const f = cu[j]![0] + (cu[j + 1]![0] - cu[j]![0]) * h,
          u = cu[j]![1] + (cu[j + 1]![1] - cu[j]![1]) * h;
        let df = cu[j + 1]![0] - cu[j]![0],
          du = cu[j + 1]![1] - cu[j]![1];
        const l = Math.hypot(df, du);
        df /= l;
        du /= l;
        const sg = Math.sign(cu[n]![1] - cu[0]![1]) || 1;
        const nf = -du * sg,
          nu = df * sg;
        for (const q of [-1, 1]) {
          const v = V((q * w) / 2, f + nf * off, u + nu * off);
          pos.push(v.x, v.y, v.z);
        }
        if (i < N) {
          const z = i * 2;
          ix.push(z, z + 1, z + 2, z + 1, z + 3, z + 2);
        }
      }
      const G = new T.BufferGeometry();
      G.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      G.setIndex(ix);
      G.computeVertexNormals();
      const q = new T.Mesh(G, m);
      m.side = T.DoubleSide;
      g.add(q);
      return pos;
    };
    const limb: P2[] = [
      [0.03, 0.33],
      [0.045, 0.46],
      [-0.02, 0.62],
      [-0.105, 0.7],
      [-0.15, 0.742],
      [-0.15, 0.79],
      [-0.105, 0.835],
    ];
    const dark = () => K.std("#0b1020", 0.25, 0, { clearcoat: 1 });
    const rises: P2[] = bez(
      [
        [0.0, 0.0],
        [0.04, 0.06],
        [0.05, 0.13],
        [0.035, 0.2],
        [0.02, 0.25],
        [0.01, 0.28],
        [0.03, 0.335],
      ],
      20,
    );
    const spine: P2[] = [...rises.map((p) => [p[0], -p[1]] as P2).reverse(), ...rises.slice(1)];
    // breath: the bright strip along the grip. It closes in to the middle while you hold
    const flat: P2[] = [
      [-0.03, -0.265],
      [-0.03, 0.265],
    ];
    strip(flat, 0, 1, 0.06, 0.004, dark());
    if (breath > 0)
      strip(flat, 0.5 - 0.485 * breath, 0.5 + 0.485 * breath, 0.046, 0.007, K.lit("#5ff1ff", 1.1));
    void spine;
    // draw: each limb lights from the grip out to its tip as the string comes back
    const tips: number[][] = [];
    for (const s of [1, -1]) {
      const cu = bez(
        limb.map((p) => [p[0], p[1] * s] as P2),
        16,
      );
      strip(cu, 0.03, 0.93, 0.04, 0.0075, dark());
      if (draw > 0)
        tips.push(strip(cu, 0.04, 0.04 + 0.88 * draw, 0.029, 0.0095, K.lit("#ffb52a", 1.1)));
    }
    const nock = V(0, -0.112 - 0.5 * draw, 0);
    const str = K.std("#fff3d4", 0.5);
    for (const s of [1, -1]) cyl(V(0, -0.112, 0.815 * s), nock, 0.0032, str);
    {
      const ar = P("arrow");
      ar.scale.set(1.9, 1.9, 0.92);
      ar.castShadow = false;
      const z = nock.clone();
      ar.rotation.set(0, 0, 0.5);
      ar.position.set(0, 0, z.z - 0.92);
      g.add(ar);
    }
    const q = place(o.x, o.y, 1.2);
    const s = (o.w * q.k) / 1.67;
    const fw = q.f
      .clone()
      .multiplyScalar(Math.cos(o.pitch * D))
      .addScaledVector(q.u, Math.sin(o.pitch * D));
    const up0 = q.u
      .clone()
      .multiplyScalar(Math.cos(o.pitch * D))
      .addScaledVector(q.f, -Math.sin(o.pitch * D));
    // the bow's own "up" lies along the screen, tipped by the cant
    const along = q.r
      .clone()
      .multiplyScalar(-Math.cos(o.cant * D))
      .addScaledVector(up0, Math.sin(o.cant * D))
      .normalize();
    const back = fw.clone().negate();
    const side = new T.Vector3().crossVectors(along, back).normalize();
    g.matrixAutoUpdate = false;
    g.matrix
      .makeBasis(side, along, back)
      .scale(new T.Vector3(s, s, s))
      .setPosition(q.p);
    c.scene.add(g);
    g.updateMatrixWorld(true);
    const W = (v: T.Vector3) => v.applyMatrix4(g.matrixWorld);
    if (breath > 0)
      c.scene.add(
        K.halo(
          c,
          W(V(0, -0.045, -0.257 * breath)),
          W(V(0, -0.045, 0.257 * breath)),
          0.05 * s,
          "#39e6ff",
          0.75,
        ),
      );
    for (const t of tips)
      for (let i = 0; i < t.length / 3 - 6; i += 6) {
        const z = (j: number) =>
          W(
            new T.Vector3(
              (t[j * 3]! + t[j * 3 + 3]!) / 2,
              (t[j * 3 + 1]! + t[j * 3 + 4]!) / 2,
              (t[j * 3 + 2]! + t[j * 3 + 5]!) / 2,
            ),
          );
        c.scene.add(K.halo(c, z(i), z(i + 6), 0.036 * s, "#ff9a1a", 0.42));
      }
    return g;
  };
  // where the arrow will go: the sight's own ring of light on the target, with no arm
  const sight = (x: number, v: number) => {
    const p = tp(x * F, v * F, 0.16);
    const h = new T.Group();
    const r = new T.Mesh(
      new T.TorusGeometry(0.078, 0.0075, 14, 64),
      K.std("#ffc24a", 0.25, 0.8, { emissive: "#ff9d10", emissiveIntensity: 0.55 }),
    );
    const d = new T.Mesh(new T.SphereGeometry(0.013, 16, 12), K.lit("#ff3a2a", 1));
    h.add(r, d);
    h.position.copy(p);
    h.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), FN);
    c.scene.add(h);
  };
  const play = frame === "start" || frame === "mid";
  if (play) {
    eye = [0, 1.0, 1.66];
    at = [0, 9, small ? 1.04 : 0.84];
    fov = small ? 27.6 : 32;
  }
  const lay = small
    ? { x: 196, y: 523, w: 330, cant: -7, pitch: 27 }
    : { x: 200, y: 668, w: 346, cant: -8, pitch: 32 };
  const qv = small ? [-0.77, 7.6, 0.62] : [-0.7, 7.5, 0.72];
  if (frame === "start") {
    quiver(12, qv[0]!, qv[1]!, qv[2]!);
    bow(0, 1, lay);
    sight(0.42, 0.3);
  }
  if (frame === "mid") {
    quiver(5, qv[0]!, qv[1]!, qv[2]!);
    stuck(-0.1, 0.07, 0);
    stuck(0.13, -0.05, 1);
    bow(1, 0.55, lay);
    sight(0.1, 0.16);
  }
  if (frame === "recap") {
    stuck(-0.1, 0.07, 0, 0.16);
    stuck(0.13, -0.05, 1, 0.16);
    stuck(0.02, -0.02, 2, 0.16);
    litGold(1);
    eye = [0.25, 5.3, 1.72];
    at = [0, 9, 1.4];
    fov = small ? 27 : 35;
  }
  const good: [number, number][] = [
    [-0.02, 0.02],
    [0.06, 0.05],
    [-0.07, -0.04],
    [0.03, -0.08],
  ];
  if (win) {
    if (k === 1) {
      // riding with the last arrow
      good.slice(0, 3).forEach((g, i) => stuck(g[0], g[1], i));
      const pt = b(0.015, 6.9, 1.52);
      arrow(pt, b(-0.004, 1, -0.03), 0.95, 0.4);
      eye = [0.3, 4.75, 1.86];
      at = [-0.04, 9, 1.38];
      fov = small ? 26 : 33;
      litGold(0.8);
    }
    if (k === 2) {
      // straight down the shaft of the one already in the X
      const p = tp(-0.0, 0.0, 0.115);
      const dir = b(0.0, 1, -0.05);
      good.slice(1, 3).forEach((g, i) => stuck(g[0] * 1.6, g[1] * 1.8, i));
      const a = arrow(p.clone().addScaledVector(dir.clone().normalize(), -0.18), dir, 0.86, 0.2);
      void a;
      const y = dir.clone().normalize(),
        x = new T.Vector3().crossVectors(y, new T.Vector3(0, 1, 0)).normalize(),
        up = new T.Vector3().crossVectors(x, y);
      for (const [h, r] of [
        ["halfa", 0.25],
        ["halfb", 0.25],
      ] as const) {
        const q = P(h);
        q.matrixAutoUpdate = false;
        q.matrix
          .makeBasis(x, up, y.clone().negate())
          .multiply(new T.Matrix4().makeRotationZ(r))
          .scale(new T.Vector3(1.35, 1.35, 1.0))
          .setPosition(p);
        c.scene.add(q);
      }
      litGold(1.5);
      c.scene.add(K.pool(tp(0, 0, 0.13), 0.5, "#fff2c0", 0.4, FN));
      eye = [1.12, 6.75, 2.02];
      at = [-0.02, 8.66, 1.4];
      fov = small ? 28 : 38;
    }
    if (k === 3) {
      // the grouping, in the sun
      for (const [i, g] of good.entries()) stuck(g[0] * 1.25, g[1] * 1.25, i, 0.12);
      const p = tp(0, 0, 0.115);
      void p;
      litGold(1.1);
      c.scene.add(
        K.pool(
          tp(0, 0, 0.128),
          0.62,
          "#ffe28a",
          0.35,
          tp(0, 0, 1)
            .sub(tp(0, 0, 0))
            .normalize(),
        ),
      );
      for (const q of [-1, 1])
        c.scene.add(
          K.shaft(b(-3.4 + q * 0.4, 6.2, 4.6), tp(q * 0.15, 0.05, 0.1), 0.1, 0.55, "#fff0c0", 0.0),
        );
      eye = [-1.05, 5.0, 1.75];
      at = [0.0, 9, 1.52];
      fov = small ? 34 : 42;
    }
  }
  if (loss) {
    const kept: [number, number][] = [
      [-0.1, 0.07],
      [0.13, -0.05],
    ];
    kept.forEach((g, i) => stuck(g[0], g[1], i, 0.14));
    litGold(1);
    if (k === 1) {
      const pt = b(0.43, 7.0, 1.24);
      arrow(pt, b(0.18, 1, -0.04), 0.95, 0.5);
      eye = [0.24, 4.55, 1.86];
      at = [0.22, 9, 1.38];
      fov = small ? 27 : 34;
    }
    const legP = b(0.905, 8.93, 0.5);
    if (k === 2) {
      arrow(legP, b(0.2, 1, -0.06), 0.8, 0.4);
      c.scene.add(K.glow(legP.clone().add(new T.Vector3(0, 0, 0.04)), 0.22, "#fff2d6", 0.6));
      eye = [0.35, 6.1, 1.35];
      at = [0.6, 9, 0.86];
      fov = small ? 28 : 37;
    }
    if (k === 3) {
      arrow(legP, b(0.2, 1, -0.09), 0.8, 0.4);
      eye = [-0.05, 4.9, 1.62];
      at = [0.34, 9, 1.08];
      fov = small ? 29 : 38;
    }
  }
  const cq = c.q.get("cam");
  if (cq) {
    const v = cq.split(",").map(Number);
    eye = [v[5] ?? 0, v[0]!, v[1]!];
    at = [v[6] ?? 0, v[2]!, v[3]!];
    fov = v[4]!;
  }
  c.setPose(K.pose(eye, at, fov, { near: 0.05, far: 260 }));
}
/** Air pressed aside by the arrow: a soft camera-facing ribbon. */
function trailAir(c: K.Ctx, pts: T.Vector3[], w: number, col: string, op: number) {
  for (let i = 0; i < pts.length - 1; i++)
    c.scene.add(K.halo(c, pts[i]!, pts[i + 1]!, w, col, (op * (i + 1)) / pts.length));
}
