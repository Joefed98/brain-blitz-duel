import * as K from "./kit";
import { T, b, D } from "./kit";
let TY = 9;
const HOME = 9,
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
  // the game's distances, near to far, seen at 104, 82 and 64 per cent: the stand is walked up or down the lane
  const DIST: Record<string, number> = { near: 104, middle: 82, far: 64 };
  const mid = frame in DIST,
    play = frame === "start" || mid;
  const EYE = -2.3;
  TY = EYE + ((HOME - EYE) * 82) / (DIST[frame] ?? 82);
  await K.env(c, "flight", 0.5);
  const st = await K.stage(c, "flight", {
    lm: null,
    fix: (m) => {
      if (m.map) {
        m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
        m.map.anisotropy = 16;
      }
      if (m.name === "grass") m.color.set("#e6eac4");
      if (m.name === "grass2") m.color.set("#c0c892");
      if (m.name.startsWith("grass")) m.envMapIntensity = 0.8;
    },
  });
  st.forEach((m) => {
    m.receiveShadow = true;
    m.castShadow = m.name === "things" || m.name === "target";
  });
  st.get("target")!.position.z -= TY - HOME;
  st.get("target")!.userData["part"] = "target"; // clear.ts measures the gaps between the parts
  const sky = new T.Mesh(
    new T.PlaneGeometry(190, 95),
    new T.MeshBasicMaterial({ map: await K.tex("f_sky.png"), toneMapped: false }),
  );
  sky.position.copy(b(0, 80, 33));
  c.scene.add(sky);
  c.scene.fog = new T.Fog("#e6e2cc", 12, 74);
  (sky.material as T.MeshBasicMaterial).fog = false;
  // sun, low over the archer's left shoulder
  const sun = new T.DirectionalLight("#ffdba6", 4.1);
  sun.position.copy(b(-5.5, -1.5, 8.5));
  sun.target.position.copy(b(0, 6, 0.6));
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -7, near: 1, far: 30 });
  sun.shadow.radius = 2.5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  c.scene.add(sun, sun.target);
  c.scene.add(new T.HemisphereLight("#cfe0f2", "#6f7f3e", 0.55));
  // ------- trees: crowns of leaf sprays, lit as one round mass each
  const leaf = await K.tex("f_leaf.png");
  const far: T.Object3D[] = [sky]; // what the lens leaves soft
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
    // the whole crown's height, for the light that falls away under it
    const lo = Math.min(...puffs.map((p) => p[2] - p[3])),
      hi = Math.max(...puffs.map((p) => p[2] + p[3]));
    for (const [px, py, pz, pr] of puffs) {
      const n = Math.round(330 * pr * pr + 60);
      const hue = 0.93 + 0.14 * R();
      for (let i = 0; i < n; i++) {
        const u = R() * 2 - 1,
          a = R() * 6.283,
          s = Math.sqrt(1 - u * u);
        const d = new T.Vector3(s * Math.cos(a), u, s * Math.sin(a));
        const o = b(cx + px, cy + py, pz);
        const deep = 0.5 + 0.55 * Math.sqrt(R());
        const p = o.clone().addScaledVector(d, pr * deep);
        const z = d
          .clone()
          .lerp(new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5), 0.7)
          .normalize();
        const x = new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).cross(z).normalize(),
          y = new T.Vector3().crossVectors(z, x);
        const w = 0.13 + 0.12 * R();
        const j = pos.length / 3;
        const up = (p.y - lo) / (hi - lo);
        const sh = hue * (0.34 + 0.5 * up + 0.42 * Math.max(0, deep - 0.6)) * (0.82 + 0.36 * R());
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
          const m = v.clone().sub(o).normalize().lerp(z, 0.35).normalize();
          nor.push(m.x, m.y, m.z);
          uv.push((q + 1) / 2, (r + 1) / 2);
          cl.push(sh * (0.96 + 0.1 * up), sh, sh * (0.98 - 0.12 * up));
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
    far.push(m);
  };
  const bark = K.std("#5a4636", 0.95);
  const tree = (x: number, y: number, h: number, r: number, col: string, seed: number) => {
    const R = K.rng(seed);
    const limb = (p: K.V3, q: K.V3, r0: number, r1: number) => {
      const a = b(...p),
        d = b(...q).sub(a);
      const t = new T.Mesh(new T.CylinderGeometry(r1, r0, d.length(), 12), bark);
      t.position.copy(a).addScaledVector(d, 0.5);
      t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      t.castShadow = true;
      c.scene.add(t);
      far.push(t);
    };
    const lean = (R() - 0.5) * 0.5;
    limb([x, y, 0], [x + lean * 0.5, y, h * 0.5], 0.05 * h, 0.034 * h);
    // boughs, each carrying its own masses of leaf, with sky between them
    const pf: [number, number, number, number][] = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + R() * 0.7,
        up = 0.52 + (0.46 * ((i * 3) % n)) / (n - 1),
        out = r * (1.05 - 0.62 * (up - 0.5) * 1.6) * (0.75 + 0.35 * R());
      const e: K.V3 = [
        x + lean + Math.cos(a) * out,
        y + Math.sin(a) * out * 0.7,
        h * up + 0.12 * h * R(),
      ];
      limb([x + lean * 0.5, y, h * 0.42], e, 0.022 * h, 0.006 * h);
      for (let k = 0; k < 4; k++) {
        const t = 0.62 + 0.42 * R();
        pf.push([
          (e[0] - x) * t + (R() - 0.5) * r * 0.55,
          (e[1] - y) * t + (R() - 0.5) * r * 0.4,
          h * 0.42 + (e[2] - h * 0.42) * t + (R() - 0.4) * r * 0.4,
          r * (0.24 + 0.2 * R()),
        ]);
      }
    }
    pf.push([lean, 0, h * 0.98, r * 0.42]);
    crown(x, y, pf, col, seed);
  };
  tree(-3.0, 13.2, 4.6, 1.5, "#a7b46a", 1);
  tree(3.3, 13.9, 5.2, 1.7, "#9aae62", 2);
  tree(-5.6, 16, 5.6, 1.9, "#8fa65e", 3);
  tree(6.0, 16.6, 5.4, 1.9, "#b2b66a", 4);
  tree(-1.2, 19.5, 4.4, 1.6, "#94a964", 5);
  tree(1.6, 21, 4.0, 1.5, "#a9b36c", 6);
  tree(-3.9, 21, 6.2, 2.0, "#869f5e", 7);
  tree(4.4, 21.5, 6.2, 2.0, "#90a762", 8);
  // a loose hedgerow along the back of the range
  const HR = K.rng(400);
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.95 + (HR() - 0.5) * 0.4,
      z = 0.42 + 0.3 * HR();
    const pf: [number, number, number, number][] = [];
    for (let k = 0; k < 6; k++)
      pf.push([(HR() - 0.5) * 1.0, (HR() - 0.5) * 0.5, z * (0.5 + 0.75 * HR()), 0.24 + 0.2 * HR()]);
    crown(x, 14.9 + HR() * 0.5, pf, ["#8da05a", "#7e9654", "#9ba761"][i % 3]!, 40 + i);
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
      near: [-1, "flaghi"],
      middle: [-1, "flaghi"],
      far: [-1, "flaghi"],
      recap: [-1, "flaglo"],
      win1: [1, "flaglo"],
      win2: [1, "flaglo"],
      win3: [1, "flaglo"],
      loss1: [1, "flaghi"],
      loss2: [1, "flaghi"],
      loss3: [1, "flaglo"],
    } as Record<string, [number, string]>
  )[frame]!;
  // in play they fly above the stand from behind it, clear of the bow whichever way the wind blows
  for (const [x, y, h] of play
    ? ([
        [-1.12, 11.2, small ? 3.25 : 3.42],
        [1.24, 11.2, small ? 3.25 : 3.42],
      ] as const)
    : ([
        [-1.72, 9.9, 3.25],
        [1.72, 9.9, 3.25],
        [-1.95, 3.0, 2.35],
        [1.95, 3.0, 2.35],
      ] as const)) {
    const fs = y < 5 ? 0.62 : play ? 0.95 : 0.9;
    const p = P("pole");
    if (play) p.castShadow = false;
    p.scale.y = h / 3;
    p.position.copy(b(x, y, 0));
    c.scene.add(p);
    const f = P(wind[1]);
    f.material = K.std("#ff6416", 0.62, 0, { side: T.DoubleSide });
    f.scale.set(wind[0] * fs, fs, fs * wind[0]);
    f.position.copy(b(x, y, h - 1.0 * fs - 0.04));
    f.castShadow = !play; // in play its shadow would cross the far target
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
    g.userData["part"] = "quiver";
    c.scene.add(g);
  };
  let eye: K.V3 = [0, EYE, 1.66],
    at: K.V3 = [0.02, 9, small ? 1.2 : 1.05],
    fov = small ? 29 : 35;
  // the bow, upright at the right hand as you stand behind it: all of it, and the arrow, clear of the target
  const BL = await K.kitOf("bowplay");
  type P2 = [number, number];
  const RISER: P2[] = (() => {
    const p: P2[] = [
      [0.0, 0.0],
      [0.055, 0.05],
      [0.075, 0.13],
      [0.045, 0.2],
      [0.02, 0.25],
      [0.01, 0.28],
      [0.03, 0.335],
    ];
    const o: P2[] = [];
    for (let k = 0; k < p.length - 1; k += 3)
      for (let i = k ? 1 : 0; i <= 24; i++) {
        const t = i / 24,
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
  })();
  const bow = (draw: number, breath: number) => {
    const g = new T.Group();
    const bw = BL("bowplay");
    bw.castShadow = false;
    g.add(bw);
    const V = (q: number, f: number, u: number) => new T.Vector3(q, u, -f);
    // a flat light let into the belly, from s0 to s1 of one half of the riser
    const strip = (half: 1 | -1, s0: number, s1: number, w: number, up: number, m: T.Material) => {
      const n = RISER.length - 1,
        N = 60;
      const pos: number[] = [],
        ix: number[] = [],
        mid: T.Vector3[] = [];
      for (let i = 0; i <= N; i++) {
        const q = s0 + ((s1 - s0) * i) / N,
          t = q * n,
          j = Math.min(n - 1, Math.floor(t)),
          h = t - j;
        const A = RISER[j]!,
          B = RISER[j + 1]!;
        const f = A[0] + (B[0] - A[0]) * h,
          u = A[1] + (B[1] - A[1]) * h;
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const off = 0.025 - 0.009 * Math.sin(Math.PI * q) + 0.003 * q + up;
        const nf = (-(B[1] - A[1]) / l) * off,
          nu = ((B[0] - A[0]) / l) * off;
        for (const e of [-1, 1]) {
          const v = V((e * w) / 2, f + nf, (u + nu) * half);
          pos.push(v.x, v.y, v.z);
        }
        mid.push(V(0, f + nf - 0.004, (u + nu) * half));
        if (i < N) {
          const z = i * 2;
          ix.push(z, z + 1, z + 2, z + 1, z + 3, z + 2);
        }
      }
      const G = new T.BufferGeometry();
      G.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      G.setIndex(ix);
      G.computeVertexNormals();
      m.side = T.DoubleSide;
      g.add(new T.Mesh(G, m));
      return mid;
    };
    const dark = () => K.std("#0b1020", 0.25, 0, { clearcoat: 1 });
    const S0 = 0.27,
      S1 = 0.93,
      lit: [T.Vector3[], string][] = [];
    // above the hand, breath: full when you settle, and it runs down while you hold
    strip(1, S0, S1, 0.03, 0.0012, dark());
    if (breath > 0)
      lit.push([
        strip(
          1,
          S0 + 0.01,
          S0 + 0.01 + (S1 - S0 - 0.02) * breath,
          0.022,
          0.0026,
          K.lit("#5ff1ff", 1.1),
        ),
        "#39e6ff",
      ]);
    // below the hand, draw: it runs out to the bolt as the string comes back
    strip(-1, S0, S1, 0.03, 0.0012, dark());
    if (draw > 0)
      lit.push([
        strip(
          -1,
          S0 + 0.01,
          S0 + 0.01 + (S1 - S0 - 0.02) * draw,
          0.022,
          0.0026,
          K.lit("#ff8a14", 1),
        ),
        "#ff5a00",
      ]);
    // the arrow lies on the rest, its point just past the bow; the string comes back with it
    const nock = b(BOW.x - 0.012 + 0.008 * draw, -1.42 - 0.3 - 0.2 * draw, 1.548),
      point = b(BOW.x - 0.026 + 0.004 * draw, -1.42 + 0.02, 1.622);
    g.rotation.set(0, 0.42, 0.05, "YXZ");
    g.userData["part"] = "bow";
    g.scale.setScalar(BOW.s);
    g.position.copy(b(BOW.x, -1.42, BOW.z));
    c.scene.add(g);
    g.updateMatrixWorld(true);
    const str = K.std("#fff3d4", 0.5);
    for (const e of [1, -1]) {
      const p = V(0, -0.105, 0.835 * e).applyMatrix4(g.matrixWorld),
        d = nock.clone().sub(p);
      const z = new T.Mesh(new T.CylinderGeometry(0.0011, 0.0011, d.length(), 10), str);
      z.position.copy(p).addScaledVector(d, 0.5);
      z.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      z.userData["part"] = "bow";
      c.scene.add(z);
    }
    const d = point.clone().sub(nock);
    arrow(point, d, d.length(), 0.5).userData["part"] = "bow";
    for (const [pts, col] of lit) {
      const W = pts.map((p) => p.applyMatrix4(g.matrixWorld));
      for (let i = 0; i + 6 < W.length; i += 6)
        c.scene.add(K.halo(c, W[i]!, W[i + 6]!, 0.03 * BOW.s, col, 0.42));
    }
  };
  // where the arrow will go: a fine open sight, four white arcs with a dark edge and nothing in the middle.
  // It is wide enough to stand clear of the gold, and its lines are 2 px whatever the distance.
  const sight = (x: number, v: number) => {
    const p = tp(x * F, v * F, 0.2);
    const h = new T.Group();
    const px = (Math.hypot(TY - EYE, 0.3) * 2 * Math.tan((fov * D) / 2)) / c.H; // metres to a css px there
    const R = 0.325 * F;
    const arc = (w: number, col: string, op: number, z: number) => {
      for (let i = 0; i < 4; i++) {
        const gap = 0.16 - (w - 2) * 0.009;
        const m = new T.Mesh(
          new T.RingGeometry(
            R - (w / 2) * px,
            R + (w / 2) * px,
            40,
            1,
            (i * Math.PI) / 2 + gap,
            Math.PI / 2 - 2 * gap,
          ),
          new T.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: op,
            toneMapped: false,
            fog: false,
            depthWrite: false,
          }),
        );
        m.position.z = z;
        m.renderOrder = 30 + z * 100;
        h.add(m);
      }
    };
    arc(4, "#0a0f1c", 0.85, 0);
    arc(2, "#ffffff", 1, 0.004);
    h.position.copy(p);
    h.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), FN);
    c.scene.add(h);
  };
  // the view and the bow stay put; only the target moves
  const BOW = { x: small ? 0.121 : 0.124, z: 1.6, s: 0.51 };
  if (play) {
    const dx = 0.22;
    eye = [dx, EYE, 1.66];
    at = [0.02 + dx, 9, small ? 1.2 : 1.05];
    BOW.x += dx;
  }
  const qx = small ? -0.215 : -0.155,
    qy = small ? 1.85 : 1.3,
    qs = small ? 0.78 : 0.95;
  if (frame === "start") {
    quiver(12, qx, qy, qs);
    bow(0, 1);
    sight(0.42, 0.3);
  }
  if (mid) {
    // the same moment each time: two away in the third set, the last of the set on the string
    quiver(3, qx, qy, qs);
    stuck(-0.1, 0.07, 0);
    stuck(0.13, -0.05, 1);
    bow(1, 0.55);
    sight(0.03, 0.05);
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
  // the lens is on the target: hills, trees and hedge are soft, and the lawn melts into them behind the stand
  const lawn = st.get("ground")!,
    hills = st.get("hills")!;
  const near = lawn.clone(),
    melt0 = Math.max(10.8, TY + 0.8);
  const melt = (m: T.Material) => {
    const n = m.clone();
    n.transparent = true;
    n.onBeforeCompile = (q) => {
      q.vertexShader = q.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vAway;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvAway=-(modelMatrix*vec4(position,1.)).z;",
        );
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vAway;")
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>\ngl_FragColor.a*=1.-smoothstep(${melt0.toFixed(2)},${(melt0 + 1.6).toFixed(2)},vAway);`,
        );
    };
    return n;
  };
  near.material = Array.isArray(lawn.material) ? lawn.material.map(melt) : melt(lawn.material);
  near.receiveShadow = true;
  near.renderOrder = -5;
  c.scene.add(near);
  K.softBack(c, () => [...far, lawn, hills], small ? 3.4 : 3.8);
}
/** Air pressed aside by the arrow: a soft camera-facing ribbon. */
function trailAir(c: K.Ctx, pts: T.Vector3[], w: number, col: string, op: number) {
  for (let i = 0; i < pts.length - 1; i++)
    c.scene.add(K.halo(c, pts[i]!, pts[i + 1]!, w, col, (op * (i + 1)) / pts.length));
}
