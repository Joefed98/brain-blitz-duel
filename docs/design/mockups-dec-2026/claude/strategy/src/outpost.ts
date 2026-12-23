/** Outpost's proposed play screen: a bright toy valley held by an army, drawn by the repo's 3D engine. 10 css px = 1 unit. */
import {
  AmbientLight,
  MeshBasicMaterial,
  BufferAttribute,
  Color,
  DirectionalLight,
  DoubleSide,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  TorusGeometry,
  BoxGeometry,
  type MeshPhysicalMaterial as Phys,
} from "three";
import { applyLighting } from "@/lib/three/lighting";
import { project } from "@/lib/three/projection";
import type { MockModule } from "./games";
import {
  arts,
  beam,
  clamp,
  glint,
  glow,
  img,
  lerp,
  rgba,
  rng,
  rr,
  smooth,
  text,
  vgrad,
  type Ctx,
} from "./kit";
import { at, fitCamera, Group, host, loadProps, painted, prop, tint } from "./stage3d";
import modelsUrl from "./art/outpost.glb?url";

type P = [number, number];
type Kind = "bolt" | "frost" | "mortar";
type Foe = "infantry" | "carrier" | "car" | "bike" | "heli";
const HUE: Record<Kind, string> = { bolt: "#FFB800", frost: "#22C4FF", mortar: "#FF6A00" },
  ACC: Record<Kind, string> = { bolt: "#DB9400", frost: "#0E9BDD", mortar: "#D94A00" },
  COST: Record<Kind, number> = { bolt: 60, frost: 75, mortar: 90 };
const TOP = 34,
  FOOT = 62;

export const draw: MockModule["draw"] = async ({ ctx: c, w, h, ratio, frame, deep }) => {
  const [set, pic] = await Promise.all([
    loadProps(modelsUrl),
    arts([
      "op-infantry",
      "op-carrier",
      "op-car",
      "op-bike",
      "op-heli",
      "op-bolt",
      "op-frost",
      "op-mortar",
    ] as const) as Promise<Record<string, HTMLImageElement>>,
  ]);
  const k = Number(frame.split("-")[1] ?? 0),
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    mid = frame === "mid",
    start = frame === "start";
  const engine = host(deep),
    scene = engine.scene,
    r = rng(11);
  const cam = fitCamera({
    w,
    h,
    lean: 27,
    fov: 20,
    mid: [0, 0, 0],
    at: h / 2,
    margin: 0,
    corners: [
      [-w / 20, 0, 0],
      [w / 20, 0, 0],
    ],
  });
  engine.setCamera(cam);
  applyLighting(engine.renderer, scene, "studio", 80, {
    centre: [0, 0, 0],
    half: 44,
    mapSize: 4096,
    radius: 3,
  });
  scene.environmentIntensity = 0.4;
  scene.traverse((o) => {
    if (o instanceof DirectionalLight) {
      o.intensity = 2.5;
      o.color.set("#FFF1D2");
      o.shadow.normalBias = 0.05;
    } else if (o instanceof AmbientLight) o.intensity = 0.16;
  });

  /** The ground point under a screen point, and back. */
  const G = (sx: number, sy: number): P => {
    let lo = -140,
      hi = 90;
    for (let q = 0; q < 46; q++) {
      const m = (lo + hi) / 2;
      if (project(cam, [0, 0, m]).y > sy) hi = m;
      else lo = m;
    }
    return [(sx - w / 2) / (project(cam, [1, 0, lo]).x - w / 2), lo];
  };
  const V = (v: number) => TOP + v * (h - TOP - FOOT),
    X = (x: number) => w / 2 + (x * w) / 390;
  const bez = (a: P, b: P, d: P, e: P, n = 44): P[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        u = 1 - t;
      return [
        u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * d[0] + t * t * t * e[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * d[1] + t * t * t * e[1],
      ];
    });
  const J = V(0.355),
    K = V(0.545),
    E0 = V(0.845);
  const lane = (s: number): P[] =>
    bez([X(s * 128), -70], [X(s * 132), V(0.17)], [X(s * 62), V(0.25)], [X(0), J]);
  const loop = (s: number): P[] => [
    ...bez([X(0), K], [X(s * 52), V(0.59)], [X(s * 122), V(0.6)], [X(s * 122), V(0.7)]),
    ...bez([X(s * 122), V(0.7)], [X(s * 122), V(0.79)], [X(s * 40), V(0.8)], [X(0), E0]),
  ];
  const spine = bez([X(0), J], [X(0), lerp(J, K, 0.33)], [X(0), lerp(J, K, 0.67)], [X(0), K], 20);
  const routes = {
      tl: [...lane(-1), ...spine],
      tr: [...lane(1), ...spine],
      ll: loop(-1),
      lr: loop(1),
    },
    ground = (p: P[]) => p.map(([x, y]) => G(x, y));
  const roads = [
    ground(lane(-1)),
    ground(lane(1)),
    ground(spine),
    ground(loop(-1)),
    ground(loop(1)),
    ground([
      [X(0), E0],
      [X(0), V(0.93)],
    ]),
  ];
  const riverY = V(0.455),
    river: P[] = Array.from({ length: 41 }, (_, i) => {
      const x = -30 + i * 1.5;
      return [x, G(w / 2, riverY)[1] + Math.sin(x / 7) * 0.9 + Math.sin(x / 3.1) * 0.25];
    });
  const near = (line: P[], x: number, z: number) => {
    let d = 99;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1]!,
        [bx, bz] = line[i]!,
        dx = bx - ax,
        dz = bz - az,
        t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return d;
  };
  const ROAD = 2.75,
    RIVER = 3.3;

  // ---- the land: one lit height field, its colours painted in ground space
  const GX = 60,
    GZ = 130,
    S = 22,
    tw = GX * S,
    th = GZ * S,
    tx = (x: number) => (x + GX / 2) * S,
    tz = (z: number) => (z + GZ / 2) * S;
  const trace = (p: CanvasRenderingContext2D, line: P[]) => {
    p.beginPath();
    line.forEach(([x, z], i) => (i ? p.lineTo(tx(x), tz(z)) : p.moveTo(tx(x), tz(z))));
  };
  const land = painted(tw, th, (p) => {
    p.fillStyle = "#4FA62F";
    p.fillRect(0, 0, tw, th);
    p.filter = "blur(32px)";
    for (let n = 0; n < 210; n++) {
      p.fillStyle = rgba(n % 3 ? (n % 2 ? "#6CBF3C" : "#3E9430") : "#86CC48", 0.42);
      p.beginPath();
      p.ellipse(r() * tw, r() * th, 40 + r() * 100, 34 + r() * 62, r() * 3, 0, 7);
      p.fill();
    }
    p.filter = "none";
    p.lineCap = p.lineJoin = "round";
    for (let n = 0; n < 1500; n++) {
      const x = r() * tw,
        y = r() * th;
      p.strokeStyle = r() < 0.5 ? "rgba(178,236,102,0.5)" : "rgba(44,128,42,0.42)";
      p.lineWidth = 2;
      for (const s of [-3.5, 0, 3.5]) {
        p.beginPath();
        p.moveTo(x + s, y);
        p.lineTo(x + s * 1.9, y - 7.5 - (s ? 0 : 3.5));
        p.stroke();
      }
    }
    for (const [wide, hue] of [
      [RIVER * 2 + 1.5, "#C9B06A"],
      [RIVER * 2 + 0.5, "#A98B4C"],
      [RIVER * 2 - 0.4, "#1D8FB0"],
    ] as const) {
      trace(p, river);
      p.lineWidth = wide * S;
      p.strokeStyle = hue;
      p.stroke();
    }
    p.filter = "blur(5px)";
    p.strokeStyle = "rgba(36,96,30,0.6)";
    p.lineWidth = (ROAD * 2 + 1.0) * S;
    for (const q of roads) {
      trace(p, q);
      p.stroke();
    }
    p.filter = "none";
    for (const [wide, hue] of [
      [ROAD * 2 + 0.36, "#B88A4A"],
      [ROAD * 2 - 0.1, "#DDB575"],
    ] as const)
      for (const q of roads) {
        trace(p, q);
        p.lineWidth = wide * S;
        p.strokeStyle = hue;
        p.stroke();
      }
    // A clean packed surface: two soft wheel tracks and a few pale scuffs.
    p.filter = "blur(6px)";
    for (const q of roads) {
      trace(p, q);
      p.lineWidth = 3.4 * S;
      p.strokeStyle = "rgba(196,150,86,0.6)";
      p.stroke();
      trace(p, q);
      p.lineWidth = 1.5 * S;
      p.strokeStyle = "rgba(236,203,146,0.95)";
      p.stroke();
    }
    p.filter = "none";
  });
  const NX = 120,
    NZ = 260,
    geo = new PlaneGeometry(GX, GZ, NX, NZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    if (Math.abs(x) > 23 || Math.abs(z) > 52) continue;
    const d = Math.min(...roads.map((q) => near(q, x, z))),
      e = near(river, x, z);
    pos.setY(i, -0.34 * smooth((ROAD + 0.35 - d) / 0.8) - 2.0 * smooth((RIVER + 0.9 - e) / 1.7));
  }
  geo.computeVertexNormals();
  const field = new Mesh(geo, new MeshStandardMaterial({ map: land, roughness: 0.92 }));
  field.receiveShadow = true;
  scene.add(field);
  const ripple = painted(1024, 256, (p) => {
    p.fillStyle = "#27C3DC";
    p.fillRect(0, 0, 1024, 256);
    const q = rng(5);
    p.lineCap = "round";
    for (let n = 0; n < 46; n++) {
      const x = q() * 1024,
        y = q() * 256,
        l = 30 + q() * 90;
      p.strokeStyle = n % 3 ? "rgba(205,250,255,0.55)" : "rgba(10,128,176,0.5)";
      p.lineWidth = 3 + q() * 4;
      p.beginPath();
      p.moveTo(x, y);
      p.quadraticCurveTo(x + l / 2, y - 9, x + l, y);
      p.stroke();
    }
  });
  const water = new Mesh(
    new PlaneGeometry(GX, 12),
    new MeshPhysicalMaterial({
      map: ripple,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.95, river[20]![1]);
  water.receiveShadow = true;
  scene.add(water);
  const bridge = prop(set, "bridge");
  const [bx, bz] = G(w / 2, riverY);
  bridge.position.set(bx, -0.3, bz);
  scene.add(bridge);
  for (const [x, v, s] of [
    [-14, 0.055, 1],
    [14, 0.045, 0.85],
    [-181, 0.565, 0.95],
    [183, 0.585, 1.05],
  ] as const) {
    const t = prop(set, "tree");
    const [a, b] = G(X(x), V(v));
    t.position.set(a, 0, b);
    t.scale.setScalar(s);
    if (!(mid && Math.abs(x) < 20)) scene.add(t);
  }

  // ---- pads and defences
  const SITES: P[] = [
    [0, 0.205],
    [-157, 0.3],
    [157, 0.3],
    [-86, 0.385],
    [86, 0.385],
    [0, 0.693],
    [-155, 0.86],
    [155, 0.86],
  ];
  const crew: (Kind | null)[] = start
    ? SITES.map(() => null)
    : ["bolt", "bolt", null, "frost", "mortar", "bolt", "mortar", win ? "frost" : null];
  const dead = loss ? [0, 0.35, 0.9, 1][k]! : 0;
  const aim: P[] = [
    [0, 0],
    [0.7, -0.7],
    [0, 0],
    [0.75, -0.55],
    [-0.35, -0.95],
    [0.9, -0.35],
    [0.5, -0.85],
    [-0.6, -0.8],
  ];
  const guns = SITES.map(([x, v], n) => {
    const [a, b] = G(X(x), V(v)),
      g = new Group();
    g.position.set(a, 0, b);
    scene.add(g);
    g.add(prop(set, "pad"));
    const kind = crew[n];
    if (!kind) return { g, kind: null, a, b };
    const hue = HUE[kind],
      lit = win && k >= 2 ? 0.45 : 0.1,
      off = (m: Phys) => {
        m.color = new Color(ACC[kind]).lerp(new Color("#4A5048"), dead * 0.85);
        m.emissive = new Color(ACC[kind]);
        m.emissiveIntensity = lit * (1 - dead);
        m.envMapIntensity = 0.5;
        m.toneMapped = false;
      };
    const paint = {
      accent: off,
      ice: (m: Phys) => {
        m.emissive = new Color("#69DCFF");
        m.emissiveIntensity = 0.35 * (1 - dead);
        if (dead) m.color = new Color("#7F979C");
      },
      olive: (m: Phys) => {
        if (dead) m.color.lerp(new Color("#5C6340"), dead * 0.6);
      },
    };
    const under = prop(set, `${kind}-base`, paint),
      top = prop(set, `${kind}-gun`, paint),
      [dx, dz] = mid && n === 0 ? [0.6, -0.8] : aim[n]!;
    top.rotation.order = "YXZ";
    top.rotation.y = win
      ? [0, 0.35, -0.3, 0.45, -0.35, -0.15, 0.4, -0.4][n]! * (k ? 1 : 0)
      : Math.atan2(-dx, -dz);
    if (win && kind !== "mortar") top.rotation.x = 0.42;
    if (dead) top.rotation.x = -0.2 * dead;
    for (const m of [under, top]) {
      m.position.y = 0.12;
      m.scale.setScalar(1.12);
      g.add(m);
    }
    // The special's charge: a ring of light on the pad, closed and bright when it is ready.
    const full = win ? (k === 1 ? 1 : 0.15) : [0.7, 0.45, 0, 0.3, 1, 0.8, 0.55, 0][n]!,
      ready = mid && full === 1;
    if (!loss || k === 1) {
      const ring = new Mesh(
        new TorusGeometry(ready ? 3.25 : 3.05, ready ? 0.3 : 0.17, 12, 80, full * Math.PI * 2),
        new MeshBasicMaterial({ color: hue, toneMapped: false }),
      );
      ring.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      ring.scale.x = 1;
      ring.position.y = ready ? 0.45 : 0.16;
      g.add(ring);
    }
    return { g, kind, a, b, top, dx, dz, ready };
  });

  // ---- the command base, its crystal and its hearts
  const [cx, cz] = G(X(0), V(0.925)),
    hq = new Group();
  hq.position.set(cx, 0, cz);
  scene.add(hq);
  hq.add(prop(set, "base", { accent: tint("#FFC22B", loss && k > 1 ? 0 : 0.3) }));
  const broke = loss && k >= 2,
    gemM = (m: Phys) => {
      if (broke) {
        m.color = new Color("#1D2A3C");
        m.emissiveIntensity = 0;
        m.roughness = 0.25;
      } else {
        m.color = new Color(win && k >= 2 ? "#8FE4FF" : "#2FA9FF");
        m.emissive = new Color(win && k >= 2 ? "#5FD4FF" : "#1C8CFF");
        m.emissiveIntensity = win && k >= 2 ? 0.85 : loss ? 0.1 : 0.4;
      }
      m.flatShading = true;
    };
  const gem = prop(set, broke ? "shards" : "crystal", { crystal: gemM });
  gem.position.set(0, 2.35, -0.05);
  gem.scale.setScalar(broke ? 0.95 : 1.05);
  gem.rotation.y = 0.4;
  hq.add(gem);
  const hearts = loss ? (k === 1 ? 1 : 0) : 4;
  for (let n = 0; n < 4; n++) {
    const o = prop(set, "heart", {
      heart: (m) => {
        const on = n < hearts;
        m.color = new Color(on ? "#C2001C" : "#2B3324");
        m.roughness = 0.55;
        m.clearcoat = 0;
        m.emissive = new Color("#FF2C46");
        m.emissiveIntensity = on ? 0.3 : 0;
        m.toneMapped = false;
        m.envMapIntensity = 0.4;
      },
    });
    o.position.set((n - 1.5) * 1.62, 2.0, 2.5);
    o.scale.setScalar(1.25);
    hq.add(o);
  }
  if (!broke) {
    const l = new PointLight(
      win && k >= 2 ? "#8FE2FF" : "#58C6FF",
      win && k >= 2 ? 150 : 40,
      30,
      1.8,
    );
    l.position.set(0, 6.4, 1);
    hq.add(l);
  }

  // ---- the attackers
  const walk = (line: P[], t: number): { a: number; b: number; turn: number } => {
    const i = Math.min(line.length - 2, Math.floor(t * (line.length - 1))),
      f = t * (line.length - 1) - i,
      [x0, y0] = line[i]!,
      [x1, y1] = line[i + 1]!,
      [a, b] = G(lerp(x0, x1, f), lerp(y0, y1, f)),
      [a1, b1] = G(x1, y1),
      [a0, b0] = G(x0, y0);
    return { a, b, turn: Math.atan2(a1 - a0, b1 - b0) };
  };
  const R4 = routes,
    end: P[] = [
      [X(0), V(0.8)],
      [X(0), V(0.95)],
    ];
  const foes: [Foe, P[], number, number?][] = mid
    ? [
        ["infantry", R4.tl, 0.36],
        ["car", R4.tl, 0.485],
        ["bike", R4.tl, 0.6],
        ["carrier", R4.tr, 0.29],
        ["heli", R4.tr, 0.47],
        ["infantry", R4.tr, 0.625],
        ["car", R4.tr, 0.93],
        ["carrier", R4.ll, 0.42],
        ["bike", R4.lr, 0.55],
      ]
    : win && k === 1
      ? [["carrier", R4.tl, 0.76]]
      : loss
        ? k === 1
          ? [
              ["infantry", R4.tl, 0.42],
              ["car", R4.tr, 0.4],
              ["heli", R4.tr, 0.62],
              ["carrier", R4.tl, 0.9],
              ["infantry", R4.ll, 0.3],
              ["bike", R4.lr, 0.42],
              ["carrier", R4.ll, 0.72],
              ["car", end, 0.06],
            ]
          : k === 2
            ? [
                ["bike", R4.tl, 0.5],
                ["infantry", R4.tr, 0.55],
                ["car", R4.tl, 0.86],
                ["heli", R4.lr, 0.2],
                ["infantry", R4.ll, 0.5],
                ["carrier", R4.lr, 0.6],
                ["bike", R4.ll, 0.86],
              ]
            : [
                ["infantry", R4.tl, 0.3],
                ["car", R4.tr, 0.47],
                ["bike", R4.tl, 0.94],
                ["infantry", R4.lr, 0.3],
                ["carrier", R4.ll, 0.4],
                ["car", R4.lr, 0.66],
              ]
        : [];
  const spots: { x: number; y: number; name: Foe }[] = [];
  const stand = (name: Foe, a: number, b: number, turn: number, n: number, fall = 0) => {
    const g = new Group(),
      body = prop(set, name);
    g.position.set(a, name === "heli" ? 4.6 : -0.3, b);
    g.rotation.y = turn;
    g.add(body);
    g.scale.setScalar(
      name === "infantry" ? 1.22 : name === "carrier" ? 1.16 : name === "heli" ? 1.08 : 1.06,
    );
    if (name === "heli") {
      const ro = prop(set, "rotor"),
        ta = prop(set, "tail-rotor");
      ro.position.set(0, 3.15, 0.2);
      ro.rotation.y = 0.5;
      ta.position.set(0.2, 2.2, -3.1);
      g.add(ro, ta);
      g.rotation.x = 0.12;
    }
    if (fall) {
      g.rotation.order = "YXZ";
      g.rotation.x = -fall;
      g.position.y = 0.4;
    }
    scene.add(g);
    const p = at(cam, g, [0, 1.8, 0]);
    spots.push({ ...p, name });
    void n;
  };
  foes.forEach(([name, line, t], n) => {
    const q = walk(line, t);
    stand(name, q.a, q.b, q.turn, n, win ? 0.95 : 0);
  });
  if (loss && k >= 2)
    for (const [name, x, v, turn] of (k === 2
      ? [
          ["carrier", -80, 0.955, -0.5],
          ["infantry", 82, 0.94, 0.5],
          ["infantry", 20, 0.83, 0],
        ]
      : [
          ["carrier", -92, 0.955, -0.35],
          ["infantry", -88, 0.862, -0.5],
          ["infantry", 82, 0.955, 0.3],
          ["bike", 98, 0.875, 0.6],
          ["carrier", 14, 0.835, 0],
        ]) as [Foe, number, number, number][]) {
      const [a, b] = G(X(x), V(v));
      stand(name, a, b, turn, 9);
    }
  // Freeze has the car: a clear block of ice round it.
  const iced = mid ? 1 : -1;
  if (iced >= 0) {
    const q = walk(foes[iced]![1], foes[iced]![2]),
      b = new Mesh(
        new BoxGeometry(4.3, 3.5, 5.1, 1, 1, 1),
        new MeshPhysicalMaterial({
          color: "#BDF1FF",
          transparent: true,
          opacity: 0.42,
          roughness: 0.03,
          clearcoat: 1,
          emissive: "#4FD0FF",
          emissiveIntensity: 0.16,
          side: DoubleSide,
          depthWrite: false,
        }),
      );
    b.position.set(q.a, 1.45, q.b);
    b.rotation.y = q.turn;
    scene.add(b);
  }

  engine.render(w, h, ratio);
  deep.style.width = `${w}px`;
  deep.style.height = `${h}px`;
  c.drawImage(deep, 0, 0, w, h);

  // ---- shots and light, over the scene
  const muzzle = (n: number): { x: number; y: number }[] => {
    const g = guns[n]!;
    return g.top
      ? g.kind === "bolt"
        ? [at(cam, g.top, [-0.42, 1.68, -3]), at(cam, g.top, [0.42, 1.68, -3])]
        : g.kind === "frost"
          ? [at(cam, g.top, [0, 1.7, -2.5])]
          : [at(cam, g.top, [0, 3.0, -1.05])]
      : [];
  };
  const flash = (p: { x: number; y: number }, hue: string, s = 1) => halo(c, p.x, p.y, 17 * s, hue);
  const tracer = (a: { x: number; y: number }, b: { x: number; y: number }, hue: string) => {
    for (const f of [0.2, 0.52, 0.8])
      dash(
        c,
        lerp(a.x, b.x, f),
        lerp(a.y, b.y, f),
        lerp(a.x, b.x, f + 0.13),
        lerp(a.y, b.y, f + 0.13),
        hue,
      );
  };
  if (mid) {
    const hit = (n: number) => spots[n]!;
    muzzle(1).forEach((p) => {
      flash(p, HUE.bolt);
      tracer(p, hit(0), "#FFD75A");
    });
    glow(c, hit(0).x, hit(0).y, 15, "#FFE08A", 0.7);
    muzzle(5).forEach((p) => {
      flash(p, HUE.bolt);
      tracer(p, hit(8), "#FFD75A");
    });
    glow(c, hit(8).x, hit(8).y, 15, "#FFE08A", 0.7);
    const m = muzzle(3)[0]!,
      q = hit(iced),
      a = Math.atan2(q.y - m.y, q.x - m.x),
      L = Math.hypot(q.x - m.x, q.y - m.y);
    c.save();
    c.translate(m.x, m.y);
    c.rotate(a);
    const g = c.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, "rgba(200,245,255,1)");
    g.addColorStop(0.6, "rgba(120,222,255,0.8)");
    g.addColorStop(1, "rgba(120,222,255,0.15)");
    c.fillStyle = g;
    c.filter = "blur(2px)";
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(L, -15);
    c.lineTo(L, 15);
    c.lineTo(0, 5);
    c.fill();
    c.restore();
    flash(m, HUE.frost);
    for (const [x, y, s] of [
      [-16, -13, 6],
      [14, -6, 5],
      [4, 15, 5],
    ] as const)
      glint(c, q.x + x, q.y + y, s, 0.95);
    const s = muzzle(6)[0]!,
      z = hit(7);
    const mx = (s.x + z.x) / 2,
      my = Math.min(s.y, z.y) - 46;
    for (let i = 0; i < 16; i++) {
      const t = (i / 15) * 0.72,
        u = 1 - t;
      glow(
        c,
        u * u * s.x + 2 * u * t * mx + t * t * z.x,
        u * u * s.y + 2 * u * t * my + t * t * z.y,
        5 + i * 0.4,
        "#FFF3E0",
        0.12 + i * 0.05,
        "source-over",
      );
    }
    {
      const t = 0.72,
        u = 1 - t;
      flash(
        {
          x: u * u * s.x + 2 * u * t * mx + t * t * z.x,
          y: u * u * s.y + 2 * u * t * my + t * t * z.y,
        },
        HUE.mortar,
        0.8,
      );
    }
    const full = guns[4]!,
      f = at(cam, full.g, [0, 0.5, 0]);
    ringGlow(c, f.x, f.y, 36, HUE.mortar);
  }
  if (win && k >= 2) {
    // Light from the crystal, running back up the road: soft over the verge, gold on the track, white at its heart.
    const o = document.createElement("canvas");
    o.width = w * ratio;
    o.height = h * ratio;
    const q = o.getContext("2d")!;
    q.scale(ratio, ratio);
    q.lineCap = q.lineJoin = "round";
    const lines = [
      lane(-1),
      lane(1),
      spine,
      loop(-1),
      loop(1),
      [
        [X(0), E0],
        [X(0), V(0.885)],
      ] as P[],
    ];
    for (const [lw, hue, a, b] of [
      [84, "#FFD84A", 0.4, 16],
      [50, "#FFC21A", 0.95, 5],
      [30, "#FFE26B", 1, 6],
      [11, "#FFFDF0", 1, 4],
    ] as const) {
      q.filter = `blur(${b * ratio}px)`;
      q.globalAlpha = a;
      q.strokeStyle = hue;
      q.lineWidth = lw;
      q.beginPath();
      for (const l of lines) l.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
      q.stroke();
    }
    q.filter = "none";
    q.globalAlpha = 1;
    if (k === 2) {
      q.globalCompositeOperation = "destination-in";
      const g = q.createLinearGradient(0, V(0.12), 0, V(0.3));
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "#000");
      q.fillStyle = g;
      q.fillRect(0, 0, w, h);
    }
    c.save();
    c.globalAlpha = k === 2 ? 1 : 0.86;
    c.drawImage(o, 0, 0, w, h);
    c.restore();
  }
  if (win) {
    if (k === 1) {
      const s = spots[0]!;
      burst(c, s.x, s.y, 44);
      [1, 3, 4, 0].forEach((n) => muzzle(n).forEach((p) => flash(p, HUE[guns[n]!.kind!], 0.9)));
    } else
      guns.forEach((g, n) => {
        if (!g.kind) return;
        const lean = [0.1, 0.34, 0, 0.2, -0.2, 0.12, 0.3, -0.3][n]!;
        muzzle(n).forEach((p, i) => {
          const len = k === 2 ? 105 : 0,
            a = -Math.PI / 2 + lean + (i - 0.5) * 0.12 * (g.kind === "bolt" ? 1 : 0);
          if (len) {
            for (const s of g.kind === "bolt" ? [0] : [-0.16, 0, 0.16])
              shot(c, p.x, p.y, a + s, len * (0.8 + 0.2 * ((n * 7 + i) % 3)), HUE[g.kind!]);
            flash(p, HUE[g.kind!], 1.15);
          } else halo(c, p.x, p.y, 11, HUE[g.kind!]);
        });
      });
    if (k >= 2) {
      const q = at(cam, hq, [0, 4.6, 0]);
      glow(c, q.x, q.y, k === 2 ? 112 : 86, "#C9F4FF", 0.85, "source-over");
      glow(c, q.x, q.y, 34, "#E6FBFF", 0.5);
      c.save();
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI + ((i + 0.5) / 9) * Math.PI,
          L = (k === 2 ? 120 : 84) * (i % 2 ? 0.75 : 1);
        const g = c.createRadialGradient(q.x, q.y, 6, q.x, q.y, L);
        g.addColorStop(0, "rgba(225,249,255,0.8)");
        g.addColorStop(1, "rgba(120,220,255,0)");
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(q.x, q.y);
        c.lineTo(q.x + Math.cos(a - 0.05) * L, q.y + Math.sin(a - 0.05) * L);
        c.lineTo(q.x + Math.cos(a + 0.05) * L, q.y + Math.sin(a + 0.05) * L);
        c.fill();
      }
      c.restore();
    }
  }
  if (loss) {
    const q = at(cam, hq, [0, 4.6, 0]);
    if (k === 1) {
      burst(c, spots[7]!.x, spots[7]!.y + 14, 26);
      c.save();
      c.strokeStyle = "#0E2A4A";
      c.lineWidth = 1.7;
      c.lineJoin = "round";
      for (const l of [
        [
          [2, -21],
          [-3, -11],
          [4, -4],
          [-2, 6],
          [3, 15],
        ],
        [
          [4, -4],
          [10, 1],
          [8, 8],
        ],
        [
          [-3, -11],
          [-10, -5],
        ],
      ]) {
        c.beginPath();
        l.forEach(([x, y], i) => (i ? c.lineTo(q.x + x!, q.y + y!) : c.moveTo(q.x + x!, q.y + y!)));
        c.stroke();
      }
      c.restore();
      glint(c, q.x, q.y - 8, 13, 0.9);
    }
    if (k === 2) {
      puff(c, q.x, q.y, 20);
      guns.forEach((g) => {
        if (g.kind) {
          const p = at(cam, g.g, [0, 3.4, 0]);
          puff(c, p.x + 4, p.y - 10, 9);
        }
      });
    }
  } else if (!win) {
    const q = at(cam, hq, [0, 4.8, 0]);
    glow(c, q.x, q.y, 34, "#6BD2FF", 0.5);
  }

  // ---- empty pads take a small plus
  guns.forEach((g) => {
    if (g.kind || win || loss) return;
    const p = at(cam, g.g, [0, 0.4, 0]);
    c.save();
    c.strokeStyle = "rgba(60,34,10,0.55)";
    c.lineCap = "round";
    for (const [lw, hue, dy] of [
      [5, "rgba(50,28,8,0.5)", 1.4],
      [4, "#FFF6DC", 0],
    ] as const) {
      c.lineWidth = lw;
      c.strokeStyle = hue;
      c.beginPath();
      c.moveTo(p.x - 7, p.y + dy);
      c.lineTo(p.x + 7, p.y + dy);
      c.moveTo(p.x, p.y - 7 + dy);
      c.lineTo(p.x, p.y + 7 + dy);
      c.stroke();
    }
    c.restore();
  });

  // ---- hold to upgrade: two choices in the open grass between the roads
  if (mid) {
    const g = at(cam, guns[0]!.g, [0, 2, 0]),
      y = g.y - 84;
    chip(c, w / 2 - 50, y, "Arc", 0);
    chip(c, w / 2 + 2, y, "Lance", 1);
  }

  // ---- the top row: the next wave, and the four early defences
  const row: [Foe, number][] = win
    ? []
    : start
      ? [
          ["infantry", 6],
          ["bike", 3],
        ]
      : [
          ["infantry", 4],
          ["car", 6],
          ["bike", 3],
          ["heli", 5],
        ];
  c.save();
  const tg = c.createLinearGradient(0, 0, 0, TOP + 10);
  tg.addColorStop(0, "rgba(9,34,20,0.82)");
  tg.addColorStop(0.72, "rgba(9,34,20,0.5)");
  tg.addColorStop(1, "rgba(9,34,20,0)");
  c.fillStyle = tg;
  c.fillRect(0, 0, w, TOP + 10);
  c.restore();
  let x = 12;
  for (const [name, n] of row) {
    const p = pic[`op-${name}`]!,
      hh = 27,
      ww = (p.width / p.height) * hh;
    img(c, p, x + ww / 2, 16, ww, hh);
    text(c, String(n), x + ww + 3, 21, 13, "#FFFFFF", "left");
    x += ww + 24;
  }
  const marks = win ? 4 : loss ? 2 : mid ? 2 : 0;
  for (let n = 0; n < 4; n++) {
    const px = w - 18 - (3 - n) * 19,
      on = n < marks;
    if (on) glow(c, px, 16, 14, "#7DF3FF", 0.75);
    c.save();
    c.translate(px, 16);
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(6.4, 0);
    c.lineTo(0, 8);
    c.lineTo(-6.4, 0);
    c.closePath();
    c.fillStyle = on ? vgrad(c, -8, 8, "#E9FFFF", "#3FE0F5", "#12A8CF") : "rgba(3,18,12,0.6)";
    c.fill();
    c.lineWidth = 1.3;
    c.strokeStyle = on ? "#FFFFFF" : "rgba(214,240,225,0.6)";
    c.stroke();
    c.restore();
  }

  // ---- the foot: coins, the three defences, Send early
  const coins = start ? 180 : mid ? 145 : win ? 280 : 58,
    fy = h - 31;
  c.save();
  const fg = c.createLinearGradient(0, h - FOOT - 14, 0, h);
  fg.addColorStop(0, "rgba(9,34,20,0)");
  fg.addColorStop(0.4, "rgba(9,34,20,0.45)");
  fg.addColorStop(1, "rgba(9,34,20,0.85)");
  c.fillStyle = fg;
  c.fillRect(0, h - FOOT - 14, w, FOOT + 14);
  c.restore();
  coin(c, 22, fy, 10);
  text(c, String(coins), 36, fy + 6, 17, "#FFF3CF", "left");
  (["bolt", "frost", "mortar"] as Kind[]).forEach((n, i) => {
    const bw = 58,
      bx0 = w / 2 - 97 + i * 64 - 6,
      can = coins >= COST[n] && !loss && !win;
    c.save();
    c.globalAlpha = can || win ? 1 : 0.72;
    c.shadowColor = "rgba(0,0,0,0.45)";
    c.shadowBlur = 7 * ratio;
    c.shadowOffsetY = 2 * ratio;
    c.fillStyle = vgrad(c, fy - 26, fy + 26, "#3C5430", "#1C2E1A");
    rr(c, bx0, fy - 26, bw, 52, 11);
    c.fill();
    c.restore();
    c.strokeStyle = rgba(HUE[n], can ? 0.95 : 0.4);
    c.lineWidth = 1.5;
    rr(c, bx0 + 0.75, fy - 25.25, bw - 1.5, 50.5, 10.5);
    c.stroke();
    const p = pic[`op-${n}`]!;
    c.save();
    c.globalAlpha = can || win ? 1 : 0.55;
    img(c, p, bx0 + bw / 2, fy - 7, (p.width / p.height) * 35, 35);
    c.restore();
    coin(c, bx0 + 19, fy + 17, 4.6);
    text(
      c,
      String(COST[n]),
      bx0 + 26,
      fy + 21.4,
      12,
      can ? "#FFFFFF" : "rgba(255,255,255,0.7)",
      "left",
    );
  });
  const sx = w - 78,
    ready = mid || start;
  c.save();
  c.globalAlpha = ready ? 1 : 0.55;
  c.shadowColor = "rgba(0,0,0,0.45)";
  c.shadowBlur = 7 * ratio;
  c.shadowOffsetY = 2 * ratio;
  c.fillStyle = vgrad(c, fy - 22, fy + 22, "#FFEFA8", "#FFC93C", "#F2A11C");
  rr(c, sx, fy - 22, 66, 44, 12);
  c.fill();
  c.restore();
  c.save();
  c.globalAlpha = ready ? 1 : 0.7;
  text(c, "Send", sx + 33, fy - 2.5, 13.5, "#3A2203");
  text(c, "early", sx + 33, fy + 12.5, 13.5, "#3A2203");
  c.restore();

  return {
    play: [w, h - TOP - FOOT],
    extra: `the valley itself runs the full ${w} × ${h} px, under the row and the tray`,
  };
};

/** A hot light in its own colour (painted, so it keeps its hue over the grass). */
function halo(c: Ctx, x: number, y: number, r: number, hue: string): void {
  glow(c, x, y, r, hue, 0.95, "source-over");
  glow(c, x, y, r * 0.62, "#FFF9E6", 1, "source-over");
  glow(c, x, y, r * 0.4, "#FFFFFF", 1);
}
function ringGlow(c: Ctx, x: number, y: number, r: number, hue: string): void {
  c.save();
  c.strokeStyle = rgba(hue, 0.55);
  c.lineWidth = 7;
  c.filter = "blur(4px)";
  c.beginPath();
  c.ellipse(x, y, r, r * 0.9, 0, 0, 7);
  c.stroke();
  c.restore();
}
function dash(c: Ctx, x0: number, y0: number, x1: number, y1: number, hue: string): void {
  c.save();
  c.lineCap = "round";
  for (const [lw, h, b] of [
    [5.5, hue, 1.5],
    [2.4, "#FFFBE2", 0],
  ] as const) {
    c.strokeStyle = h;
    c.lineWidth = lw;
    c.filter = b ? `blur(${b}px)` : "none";
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
  c.restore();
}
function shot(c: Ctx, x: number, y: number, a: number, len: number, hue: string): void {
  const ex = x + Math.cos(a) * len,
    ey = y + Math.sin(a) * len;
  c.save();
  c.lineCap = "round";
  for (const [lw, k, h] of [
    [9, 0.55, hue],
    [5, 1, hue],
    [2, 1, "#FFFFFF"],
  ] as const) {
    const g = c.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, rgba(h, 0));
    g.addColorStop(1, rgba(h, k));
    c.strokeStyle = g;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(ex, ey);
    c.stroke();
  }
  c.restore();
  halo(c, ex, ey, 14, hue);
}
function burst(c: Ctx, x: number, y: number, s: number): void {
  puff(c, x, y - s * 0.3, s * 0.55);
  glow(c, x, y, s * 1.4, "#FF8A1E", 0.7);
  glow(c, x, y + s * 0.2, s * 0.62, "#FFD65A", 0.9);
  glow(c, x, y + s * 0.2, s * 0.3, "#FFFFFF", 0.9);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.3,
      d = s * (0.85 + (i % 3) * 0.28);
    beam(
      c,
      x + Math.cos(a) * d * 0.55,
      y + Math.sin(a) * d * 0.55,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d,
      2.2,
      "#FFC04A",
      0.9,
    );
  }
}
function puff(c: Ctx, x: number, y: number, s: number): void {
  c.save();
  c.filter = "blur(4px)";
  for (let i = 0; i < 6; i++) {
    const a = i * 1.9;
    c.fillStyle = `rgba(${74 + i * 9},${78 + i * 9},${80 + i * 9},0.36)`;
    c.beginPath();
    c.arc(
      x + Math.cos(a) * s * 0.5,
      y - i * s * 0.32 + Math.sin(a) * s * 0.2,
      s * (0.45 + i * 0.07),
      0,
      7,
    );
    c.fill();
  }
  c.restore();
}
function coin(c: Ctx, x: number, y: number, r: number): void {
  c.save();
  c.fillStyle = vgrad(c, y - r, y + r, "#FFF0A6", "#FFC531", "#D8860F");
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.strokeStyle = "#A85F08";
  c.lineWidth = Math.max(0.8, r * 0.13);
  c.stroke();
  c.beginPath();
  c.arc(x, y, r * 0.62, 0, 7);
  c.strokeStyle = "rgba(255,248,205,0.95)";
  c.stroke();
  c.restore();
}
/** One permanent upgrade: what it does, its name and its price. */
function chip(c: Ctx, x: number, y: number, name: string, n: number): void {
  c.save();
  c.shadowColor = "rgba(0,0,0,0.5)";
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.fillStyle = vgrad(c, y, y + 56, "#46603A", "#1C2E1A");
  rr(c, x, y, 48, 56, 11);
  c.fill();
  c.restore();
  c.strokeStyle = "#FFC22B";
  c.lineWidth = 1.6;
  rr(c, x + 0.8, y + 0.8, 46.4, 54.4, 10.4);
  c.stroke();
  c.save();
  c.translate(x + 24, y + 14);
  c.lineCap = c.lineJoin = "round";
  if (n === 0) {
    const p: P[] = [
      [-15, 4],
      [-6, -5],
      [2, 5],
      [14, -4],
    ];
    c.strokeStyle = "#FFD75A";
    c.lineWidth = 2.6;
    c.shadowColor = "#FFC22B";
    c.shadowBlur = 10;
    c.beginPath();
    p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.stroke();
    c.shadowBlur = 0;
    for (const [a, b] of p) {
      c.fillStyle = "#FFF6D0";
      c.beginPath();
      c.arc(a, b, 3, 0, 7);
      c.fill();
    }
  } else {
    c.fillStyle = "#AEB9BE";
    rr(c, -4.5, -9, 9, 19, 2.5);
    c.fill();
    c.fillStyle = "#EEF4F6";
    rr(c, -4.5, -9, 3.4, 19, 1.7);
    c.fill();
    c.shadowColor = "#FFC22B";
    c.shadowBlur = 10;
    c.strokeStyle = "#FFD75A";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-16, 0);
    c.lineTo(12, 0);
    c.moveTo(6.5, -5);
    c.lineTo(13, 0);
    c.lineTo(6.5, 5);
    c.stroke();
  }
  c.restore();
  text(c, name, x + 24, y + 37, 12.5, "#FFFFFF");
  coin(c, x + 15, y + 46, 4.3);
  text(c, "80", x + 22, y + 50, 11.5, "#FFE9A8", "left");
}
