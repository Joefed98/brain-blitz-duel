/** Tilt's proposed play screen: a tall walnut-and-brass table, 9 cells by 13, drawn by the repo's 3D engine. The same mazes on every phone. */
import {
  AmbientLight,
  CircleGeometry,
  RingGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  PointLight,
  Shape,
  Color,
  SpotLight,
} from "three";
import { applyLighting } from "@/lib/three/lighting";
import type { MockModule } from "./games";
import { clamp, glow, lerp, rgba, rng, rr, smooth, text, vgrad } from "./kit";
import {
  at,
  box,
  fitCamera,
  Group,
  host,
  loadProps,
  painted,
  picture,
  prop,
  tint,
} from "./stage3d";
import walnutUrl from "../../../../../../public/strategy/bt-walnut.webp?url";
import modelsUrl from "./art/tilt.glb?url";

const BLUE = "#1F6BFF",
  AMBER = "#FF9A1F",
  PLATE = "#19D98B",
  LOCK = "#C05BFF",
  CAP = "#8C6410",
  RIM = "#E8D9B4";
interface Maze {
  C: number;
  R: number;
  wr: boolean[];
  wd: boolean[];
  way: number[];
  way2: number[];
  start: [number, number];
  cup: [number, number];
  gate: [number, number];
  lock: [number, number];
  plate: number;
  key: number;
  pits: number[];
  ice: number[];
}

/** A full rectangular maze: every cell in use, two marbles, a plate and its gate, a key and its gate, ice and pits; each promise checked. */
function carve(C: number, R: number, seed: number): Maze | null {
  const r = rng(seed),
    N = C * R,
    wr = Array<boolean>(N).fill(true),
    wd = Array<boolean>(N).fill(true),
    seen = Array<boolean>(N).fill(false);
  const step = (i: number, d: number) => {
    const x = i % C,
      y = Math.floor(i / C);
    return d === 0
      ? x < C - 1
        ? i + 1
        : -1
      : d === 1
        ? y < R - 1
          ? i + C
          : -1
        : d === 2
          ? x
            ? i - 1
            : -1
          : y
            ? i - C
            : -1;
  };
  const wall = (i: number, d: number, on?: boolean): boolean => {
    const a = d === 2 ? i - 1 : d === 3 ? i - C : i,
      arr = d % 2 ? wd : wr;
    if (on !== undefined) arr[a] = on;
    return arr[a]!;
  };
  const stack = [Math.floor(N / 2)];
  seen[stack[0]!] = true;
  while (stack.length) {
    const i = stack[stack.length - 1]!,
      open = [0, 1, 2, 3].filter((d) => step(i, d) >= 0 && !seen[step(i, d)]!);
    if (!open.length) {
      stack.pop();
      continue;
    }
    const d = open[Math.floor(r() * open.length)]!;
    wall(i, d, false);
    seen[step(i, d)] = true;
    stack.push(step(i, d));
  }
  const path = (a: number, b: number): number[] => {
    const dad = new Map([[a, -1]]),
      q = [a];
    for (const i of q) {
      if (i === b) break;
      for (let d = 0; d < 4; d++) {
        const n = step(i, d);
        if (n >= 0 && !wall(i, d) && !dad.has(n)) {
          dad.set(n, i);
          q.push(n);
        }
      }
    }
    const out: number[] = [];
    for (let i = b; i >= 0; i = dad.get(i) ?? -1) out.push(i);
    return out.reverse();
  };
  const side = (from: number, a: number, b: number): Set<number> => {
    const s = new Set([from]);
    for (const i of s)
      for (let d = 0; d < 4; d++) {
        const n = step(i, d);
        if (n >= 0 && !wall(i, d) && !(i === a && n === b) && !(i === b && n === a)) s.add(n);
      }
    return s;
  };
  const ends = Array.from({ length: N }, (_, i) => i).filter(
    (i) => [0, 1, 2, 3].filter((d) => step(i, d) >= 0 && !wall(i, d)).length === 1,
  );
  const start: [number, number] = [Math.floor(R / 2) * C + 1, Math.floor(R / 2) * C + C - 2];
  const far = (s: number) =>
    ends
      .filter((e) => !start.includes(e))
      .map((e) => ({ e, p: path(s, e) }))
      .filter((o) => o.p.length > C * 1.4 && o.p.length < C * 3)
      .sort((a, b) => b.p.length - a.p.length);
  const A = far(start[0])[0],
    B = far(start[1]).find((o) => o.e !== A?.e && Math.abs((o.e % C) - ((A?.e ?? 0) % C)) > 3);
  if (!A || !B) return null;
  const gi = Math.floor(B.p.length * 0.45),
    gate: [number, number] = [B.p[gi]!, B.p[gi + 1]!];
  const li = Math.floor(A.p.length * 0.62),
    lock: [number, number] = [A.p[li]!, A.p[li + 1]!];
  const near = side(start[0], ...gate),
    nearLock = side(start[0], ...lock);
  if (near.has(B.e) || A.p.some((c) => gate.includes(c)) || !nearLock.has(start[1])) return null;
  const used = new Set([...A.p, ...B.p]);
  const free = ends.filter((e) => !used.has(e) && near.has(e) && nearLock.has(e));
  const plate = free.find(
      (e) => path(start[0], e).length > 4 && Math.floor(e / C) > R * 0.55 && e % C < C * 0.6,
    ),
    key = free.find((e) => e !== plate && Math.floor(e / C) < R * 0.45);
  if (plate === undefined || key === undefined) return null;
  const route = new Set([
    ...used,
    ...path(start[0], plate),
    ...path(start[0], key),
    ...path(start[1], key),
  ]);
  const pits: number[] = [];
  for (const e of ends)
    if (
      !route.has(e) &&
      pits.length < 4 &&
      pits.every((q) => Math.hypot((q % C) - (e % C), Math.floor(q / C) - Math.floor(e / C)) > 3)
    )
      pits.push(e);
  if (pits.length < 3) return null;
  const ice = [...B.p.slice(gi + 2, gi + 7), ...A.p.slice(3, 7)].filter(
    (c) => c !== plate && c !== key,
  );
  return {
    C,
    R,
    wr,
    wd,
    way: A.p,
    way2: B.p,
    start,
    cup: [A.e, B.e],
    gate,
    lock,
    plate,
    key,
    pits,
    ice,
  };
}
function mazeFor(C: number, R: number, n: number): Maze {
  let left = n;
  for (let s = 1; s < 4000; s++) {
    const m = carve(C, R, s * 97 + R);
    if (m && !left--) return m;
  }
  throw new Error("no maze");
}

export const draw: MockModule["draw"] = async ({ ctx: c, w, h, ratio, frame, deep }) => {
  const set = await loadProps(modelsUrl),
    walnut = await picture(walnutUrl, [2, 2]),
    walnut2 = await picture(walnutUrl, [1, 1]);
  const tall = h > 700,
    held = frame === "held",
    dip = frame.startsWith("dip"),
    k = Number(frame.split("-")[1] ?? 0),
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    mid = frame === "mid" || held;
  const C = 9,
    R = 13,
    M = mazeFor(C, R, win ? 1 : loss ? 2 : 0);
  const engine = host(deep),
    scene = engine.scene;
  const edge = 0.36,
    HW = C / 2 + edge + 0.03,
    HR = R / 2 + edge + 0.03;
  // The table takes the width less a small margin, or as much of the height as leaves the pad its room.
  const gap = tall ? 16 : 6,
    padR = tall ? 60 : 50,
    cell = Math.min((w - 16) / (2 * HW), (h - 2 * padR - gap * 3) / (2 * HR + 0.1)),
    boardPx = cell * 2 * HR,
    midY = gap + (tall ? 10 : 6) + boardPx / 2;
  const cam = fitCamera({
    w,
    h,
    lean: 9,
    fov: 28,
    mid: [0, 0, 0],
    at: midY,
    margin: (w - cell * 2 * HW) / 2,
    corners: [
      [-HW, 0.66, HR],
      [HW, 0.66, HR],
      [HW, 0.66, -HR],
    ],
  });
  engine.setCamera(cam);
  applyLighting(engine.renderer, scene, "lamp", 60, {
    centre: [0, 0, 0],
    half: R / 2 + 7,
    mapSize: 4096,
    radius: 3.2,
  });
  const dimAll = loss ? [1, 0.86, 0.62, 0.45][k]! : 1;
  scene.environmentIntensity = 0.42 * dimAll;
  scene.traverse((o) => {
    if (o instanceof DirectionalLight) {
      o.shadow.normalBias = 0.012;
      o.shadow.bias = -0.0006;
      // Nearly overhead, so a wall throws a short shadow and never a second line.
      o.position.x *= 0.34;
      o.position.z *= 0.34;
      o.intensity = 2.7 * (loss ? [1, 0.72, 0.38, 0.16][k]! : 1);
    } else if (o instanceof AmbientLight) o.intensity = 0.35 * dimAll;
  });
  if (loss) {
    const s = new SpotLight(
      "#FFDDA6",
      [0, 700, 900, 900][k]!,
      0,
      [0, 0.36, 0.25, 0.17][k]!,
      0.9,
      2,
    );
    s.position.set(-1, 22, -1);
    scene.add(s, s.target);
  }

  // The bench the table stands on, low enough for the lowest corner of the leaning table.
  const low = -1.95;
  const bench = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshStandardMaterial({
      map: walnut,
      color: "#C09C5E",
      roughness: 0.6,
      envMapIntensity: 0.5,
    }),
  );
  walnut.repeat.set(5, 5);
  bench.rotation.x = -Math.PI / 2;
  bench.position.y = low;
  bench.receiveShadow = true;
  scene.add(bench);

  if (!loss) {
    const lamp = new SpotLight("#FFE0B0", 430, 0, 0.62, 1, 2);
    lamp.position.set(-4, 25, -5);
    lamp.target.position.set(0, 0, 1);
    scene.add(lamp, lamp.target);
  }

  const table = new Group();
  scene.add(table);
  // The strip: level, half over, right over to the side the player pushes.
  const lean: [number, number] = dip
    ? [0, [0, 0, 0.12, 0.23][k]!]
    : mid
      ? [0.05, 0.08]
      : loss && k === 1
        ? [0.03, -0.04]
        : win && k === 1
          ? [-0.05, 0.03]
          : [0, 0];
  table.rotation.set(lean[0], 0, -lean[1]);
  const X = (i: number) => (i % C) - C / 2 + 0.5,
    Z = (i: number) => Math.floor(i / C) - R / 2 + 0.5;

  table.add(
    prop(set, `frame-${C}x${R}`, {
      walnut: (m) => {
        m.color = new Color("#7A3410");
        m.clearcoat = 0.2;
        m.roughness = 0.6;
      },
      brass: (m) => (m.color = new Color("#B5800E")),
    }),
  );
  // The floor, polished red-brown walnut, with true holes for the pits, the cups and the plate.
  const floor = new Shape();
  floor.moveTo(-C / 2, -R / 2);
  floor.lineTo(C / 2, -R / 2);
  floor.lineTo(C / 2, R / 2);
  floor.lineTo(-C / 2, R / 2);
  floor.closePath();
  const hole = (i: number, r: number) => {
    const p = new Path();
    p.absarc(X(i), -Z(i), r, 0, Math.PI * 2, true);
    floor.holes.push(p);
  };
  M.pits.forEach((p) => hole(p, 0.37));
  M.cup.forEach((p) => hole(p, 0.46));
  hole(M.plate, 0.43);
  const g = new ExtrudeGeometry(floor, { depth: 0.12, bevelEnabled: false, curveSegments: 40 });
  g.rotateX(-Math.PI / 2);
  walnut2.repeat.set(0.09, 0.09);
  const ground = new Mesh(
    g,
    new MeshPhysicalMaterial({
      map: walnut2,
      color: new Color("#CE7A1C").multiplyScalar(1.7),
      roughness: 0.85,
      clearcoat: 0.05,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.25,
    }),
  );
  ground.position.y = -0.12;
  ground.receiveShadow = true;
  table.add(ground);
  const under = new Mesh(
    new PlaneGeometry(C, R),
    new MeshStandardMaterial({ color: "#020101", roughness: 1 }),
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = -0.62;
  table.add(under);

  // Ice: a pale polished floor with fine scratches.
  const frost = painted(256, 256, (p) => {
    p.fillStyle = "#CFEFFF";
    p.fillRect(0, 0, 256, 256);
    const q = rng(3);
    for (let n = 0; n < 26; n++) {
      p.strokeStyle = rgba("#FFFFFF", 0.25 + q() * 0.6);
      p.lineWidth = 0.8 + q() * 2.2;
      const x = q() * 256,
        y = q() * 256,
        l = 20 + q() * 80;
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + l, y - l * 0.8);
      p.stroke();
    }
    p.strokeStyle = "rgba(120,190,235,0.75)";
    p.lineWidth = 7;
    p.strokeRect(0, 0, 256, 256);
  });
  const iceM = new MeshPhysicalMaterial({
    map: frost,
    color: "#789FBC",
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    metalness: 0.05,
    envMapIntensity: 1.4,
  });
  for (const i of M.ice) table.add(box(0.99, 0.03, 0.99, iceM, X(i), 0.012, Z(i)));

  // Walls: tall and gold, the top edge brightest; the win runs light through them from the cups outward.
  const front = win ? [0, 0, 5.5, 99][k]! : 0,
    WH = 0.6,
    WT = 0.11;
  const heart = [(X(M.cup[0]) + X(M.cup[1])) / 2, (Z(M.cup[0]) + Z(M.cup[1])) / 2] as const;
  const side = new MeshStandardMaterial({ color: "#4E3409", roughness: 0.7, metalness: 0.2 });
  const lit: [number, number, number][] = [];
  const put = (x: number, z: number, along: boolean) => {
    const L = 1 + WT,
      a = box(along ? L : WT, WH, along ? WT : L, side, x, WH / 2, z),
      cup0 = Math.min(...M.cup.map((u) => Math.hypot(x - X(u), z - Z(u))));
    const on = win && k >= 2 ? smooth((front - cup0) / 2.2) : 0;
    const cap = new MeshStandardMaterial({
      color: CAP,
      roughness: 0.68,
      metalness: 0.25,
      emissive: "#FFA414",
      emissiveIntensity: on * 0.62,
    });
    table.add(a, box(along ? L : WT + 0.035, 0.055, along ? WT + 0.035 : L, cap, x, WH + 0.02, z));
    if (on > 0.3) lit.push([x, WH, z]);
  };
  // One colour and one mark for each pair: a diamond for the plate and its gate, a keyhole for the key and its gate.
  const badge = (hue: string, kind: "plate" | "lock", bright: number) => {
    const map = painted(256, 256, (p) => {
      p.fillStyle = "#0B1512";
      p.fillRect(0, 0, 256, 256);
      p.fillStyle = hue;
      p.beginPath();
      p.arc(128, 128, 118, 0, 7);
      p.fill();
      p.fillStyle = "#FFFFFF";
      p.beginPath();
      if (kind === "plate") {
        p.moveTo(128, 40);
        p.lineTo(216, 128);
        p.lineTo(128, 216);
        p.lineTo(40, 128);
        p.closePath();
      } else {
        p.arc(128, 100, 42, 0, 7);
        p.moveTo(112, 110);
        p.lineTo(144, 110);
        p.lineTo(164, 200);
        p.lineTo(92, 200);
        p.closePath();
      }
      p.fill();
    });
    return new MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: "#FFFFFF",
      emissiveIntensity: bright,
      roughness: 0.4,
    });
  };
  const disc = (
    m: MeshStandardMaterial | MeshBasicMaterial,
    r: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const d = new Mesh(new CircleGeometry(r, 48), m);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, y, z);
    return d;
  };
  const between = (a: number, b: number, e: [number, number]) =>
    (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a);
  const gates: { x: number; z: number; turn: number; hue: string; open: boolean }[] = [];
  // Held: the plate keeps it open. Locked: the other marble is through, and it stays open for good.
  const isOpen = { plate: frame !== "start" && !dip, lock: win || loss };
  for (let i = 0; i < C * R; i++) {
    if (i % C < C - 1) {
      if (M.wr[i]) put(X(i) + 0.5, Z(i), false);
      for (const [e, hue, open] of [
        [M.gate, PLATE, isOpen.plate],
        [M.lock, LOCK, isOpen.lock],
      ] as const)
        if (between(i, i + 1, e))
          gates.push({ x: X(i) + 0.5, z: Z(i), turn: Math.PI / 2, hue, open });
    }
    if (i < C * (R - 1)) {
      if (M.wd[i]) put(X(i), Z(i) + 0.5, true);
      for (const [e, hue, open] of [
        [M.gate, PLATE, isOpen.plate],
        [M.lock, LOCK, isOpen.lock],
      ] as const)
        if (between(i, i + C, e)) gates.push({ x: X(i), z: Z(i) + 0.5, turn: 0, hue, open });
    }
  }
  const gold = new MeshBasicMaterial({ color: loss ? "#D9A018" : "#FFC61E", toneMapped: false });
  for (const q of gates) {
    const g = new Group(),
      kind = q.hue === PLATE ? "plate" : "lock",
      locked = q.open && !(held && kind === "plate");
    g.position.set(q.x, 0, q.z);
    g.rotation.y = q.turn;
    table.add(g);
    // Shut, a stout bar crosses the gap. Open, the bar is gone and the plain floor runs through.
    const bar = new MeshStandardMaterial({
      color: q.hue,
      emissive: q.hue,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    if (!q.open) g.add(box(0.84, 0.16, 0.24, bar, 0, 0.6, 0));
    g.add(
      prop(set, "gate-posts", {
        pair: locked ? tint("#FFC23A", 0.9) : tint(q.hue, q.open ? 1.2 : 0.35),
      }),
    );
    // Two doors: shut across the gap, or swung right back against the walls; locked, a brass bolt pins each one there.
    for (const s of [-1, 1]) {
      const d = prop(set, "gate-leaf", { pair: tint(q.hue, q.open ? 0.7 : 0.4) });
      d.position.x = s * (q.open ? 0.37 : 0.46);
      d.rotation.y = (s > 0 ? Math.PI : 0) + (q.open ? s * (locked ? 1.5 : 1.12) : 0);
      g.add(d);
      if (locked) g.add(box(0.2, 0.14, 0.16, gold, s * 0.4, 0.66, 0.36));
    }
    // The mark: on the shut doors, or on the open threshold; always upright to the player.
    const m = disc(
      badge(q.hue, kind, q.open ? 0.75 : 0.45),
      q.open ? 0.27 : 0.25,
      0,
      q.open ? 0.03 : 0.78,
      0,
    );
    m.rotation.z = -q.turn;
    g.add(m);
    if (locked) {
      // Locked open: a broad gold ring closes round the mark, and stays.
      const ring = new Mesh(new RingGeometry(0.29, 0.385, 56), gold);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.032;
      g.add(ring);
    }
  }

  for (const p of M.pits) {
    // True black, whatever the light does, in a clear pale rim.
    table.add(
      disc(new MeshBasicMaterial({ color: "#000000", toneMapped: false }), 0.38, X(p), -0.1, Z(p)),
    );
    const rim = new Mesh(
      new RingGeometry(0.36, 0.425, 64),
      new MeshBasicMaterial({ color: RIM, toneMapped: false }),
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(X(p), 0.03, Z(p));
    table.add(rim);
  }
  const homes = win ? 2 : loss ? 1 : 0;
  const blue: [string, string, string] = ["#0A4DFF", "#2F9BFF", "#0026C8"],
    amber: [string, string, string] = ["#FF7A00", "#FFC21F", "#FF4A00"];
  /** A flat round of the marble's own swirl, for its cup's ring. */
  const hoop = ([base, light, deep]: [string, string, string]) =>
    painted(256, 256, (p) => {
      p.fillStyle = base;
      p.fillRect(0, 0, 256, 256);
      p.translate(128, 128);
      p.filter = "blur(1.5px)";
      for (let n = 0; n < 12; n++) {
        p.rotate(Math.PI / 6);
        p.fillStyle = n % 2 ? light : deep;
        p.beginPath();
        p.moveTo(78, -6);
        p.quadraticCurveTo(104, 4, 130, 34);
        p.lineTo(130, 62);
        p.quadraticCurveTo(100, 34, 78, 8);
        p.closePath();
        p.fill();
      }
    });
  // Each cup is ringed in its own marble's glass, swirl and all, round a dark empty well.
  M.cup.forEach((u, n) => {
    const hue = n ? AMBER : BLUE,
      lit = n < homes || (win && k > 1);
    const ring = new Mesh(
      new RingGeometry(0.33, 0.49, 72),
      new MeshStandardMaterial({
        map: hoop(n ? amber : blue),
        emissiveMap: hoop(n ? amber : blue),
        emissive: "#FFFFFF",
        emissiveIntensity: lit ? 1 : 0.22,
        roughness: 0.2,
        toneMapped: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(X(u), 0.075, Z(u));
    table.add(ring);
    const cup = prop(set, "cup", {
      pair: tint(hue, lit ? 1.3 : 0.45),
      well: (q) => {
        tint(n ? "#4A2006" : "#0C2060", lit ? 0.5 : 0.04)(q);
        q.clearcoat = q.envMapIntensity = 0;
        q.roughness = 1;
      },
    });
    cup.position.set(X(u), 0, Z(u));
    table.add(cup);
  });
  const seated = held;
  const dish = prop(set, "dish", { pair: tint(PLATE, seated ? 1.4 : 0.4) });
  dish.position.set(X(M.plate), 0.004, Z(M.plate));
  table.add(dish);
  const mark = badge(PLATE, "plate", seated || isOpen.plate ? 0.8 : 0.5);
  table.add(disc(mark, 0.3, X(M.plate), 0.0, Z(M.plate)));
  if (!win && !loss) {
    // The key is the colour of its gate, so the pair reads with nothing under it.
    const key = prop(set, "key", { key: tint("#C868FF", 0.45) });
    key.position.set(X(M.key) + 0.05, 0.1, Z(M.key) - 0.04);
    key.rotation.y = 0.55;
    key.scale.setScalar(1.12);
    table.add(key);
  }

  // The marbles: glass over a swirl, about 32 px across, and the brightest colour on the table.
  const swirl = (a: string, b: string, d: string) =>
    painted(512, 256, (p) => {
      p.fillStyle = a;
      p.fillRect(0, 0, 512, 256);
      p.filter = "blur(5px)";
      const q = rng(8);
      for (let n = 0; n < 7; n++) {
        p.strokeStyle = n % 2 ? b : d;
        p.lineWidth = 9 + q() * 22;
        p.beginPath();
        for (let x = -20; x <= 540; x += 12)
          p.lineTo(x, 30 + n * 32 + Math.sin(x / 62 + n * 1.3) * 26);
        p.stroke();
      }
    });
  const marble = (hue: [string, string, string], x: number, y: number, z: number, turn: number) => {
    const m = prop(set, "marble", {
      glass: (q) => {
        q.map = swirl(...hue);
        q.color = new Color("#FFFFFF");
        q.roughness = 0.05;
        q.clearcoat = 1;
        q.clearcoatRoughness = 0;
        q.envMapIntensity = 1.5;
        q.emissiveMap = q.map;
        q.emissive = new Color("#FFFFFF");
        q.emissiveIntensity = 0.62;
        q.toneMapped = false;
      },
    });
    m.scale.setScalar(0.442);
    m.position.set(x, y, z);
    m.rotation.set(turn, turn * 0.6, 0.5);
    table.add(m);
  };
  const along = (p: number[], f: number): [number, number] => {
    const q = clamp(f) * (p.length - 1),
      i = Math.floor(q),
      n = Math.min(i + 1, p.length - 1);
    return [lerp(X(p[i]!), X(p[n]!), q - i), lerp(Z(p[i]!), Z(p[n]!), q - i)];
  };
  /** The longest open runs across the table, left to right, one in its upper part and one in its lower. */
  const runs = (): number[][] => {
    const busy = new Set([...M.pits, ...M.cup, M.plate, M.key]),
      all: number[][] = [];
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        const run = [y * C + x];
        while (!M.wr[run[run.length - 1]!] && run[run.length - 1]! % C < C - 1)
          run.push(run[run.length - 1]! + 1);
        if (!run.some((i) => busy.has(i))) all.push(run);
      }
    all.sort((a, b) => b.length - a.length);
    const up = all.find((q) => q[0]! < C * Math.floor(R * 0.47))!;
    return [up, all.find((q) => q[0]! > C * Math.ceil(R * 0.53))!];
  };
  const gi = M.way2.indexOf(M.gate[1]);
  const spots: { hue: [string, string, string]; x: number; z: number; y: number }[] = [];
  const add = (hue: [string, string, string], [x, z]: [number, number], y = 0.46) => {
    spots.push({ hue, x, z, y });
    marble(hue, x, y, z, x * 2 + z);
  };
  if (frame === "start") {
    add(blue, [X(M.start[0]), Z(M.start[0])]);
    add(amber, [X(M.start[1]), Z(M.start[1])]);
  } else if (dip) {
    // Each ball in its own open run, let go at the left and rolling to the low side as the table goes over.
    for (const [hue, run] of [
      [blue, runs()[0]!],
      [amber, runs()[1]!],
    ] as const)
      add(hue, along(run, [0, 0, 0.4, 1][k]!));
  } else if (mid) {
    // Held: blue sits in the dish while amber goes through. Then the gate is locked, and blue is free to leave.
    const out = [M.plate];
    for (let d = 0; d < 4 && out.length < 2; d++) {
      const n = M.plate + [1, C, -1, -C][d]!,
        shut = d === 0 ? M.wr[M.plate] : d === 1 ? M.wd[M.plate] : d === 2 ? M.wr[n] : M.wd[n];
      const x = M.plate % C;
      if (!shut && !(d === 0 && x === C - 1) && !(d === 2 && !x)) out.push(n);
    }
    if (held) add(blue, [X(M.plate), Z(M.plate)], 0.37);
    else add(blue, along(out, 0.96));
    add(amber, along(M.way2, (gi + (held ? -0.35 : 2.2)) / (M.way2.length - 1)));
  } else if (win) {
    add(blue, [X(M.cup[0]), Z(M.cup[0])], 0.15);
    const [cx, cz] = [X(M.cup[1]), Z(M.cup[1])],
      prev = M.way2[M.way2.length - 2]!;
    add(
      amber,
      k === 1 ? [lerp(cx, X(prev), 0.24), lerp(cz, Z(prev), 0.24)] : [cx, cz],
      k === 1 ? 0.36 : 0.15,
    );
  } else {
    add(blue, [X(M.cup[0]), Z(M.cup[0])], 0.15);
    add(amber, along(M.way2, [0, 0.7, 0.76, 0.765][k]!));
  }

  // Pips for the four mazes, set in the foot of the frame.
  const done = win ? (k === 1 ? 3 : 4) : loss ? 3 : frame === "start" ? 0 : 2,
    now = win ? -1 : done;
  for (let n = 0; n < 4; n++) {
    const px = (n - 1.5) * 0.5,
      z = R / 2 + edge * 0.52,
      bz = prop(set, "pip-bezel"),
      j = prop(set, "pip", {
        glass: tint(
          n < done ? "#FFC23A" : n === now ? "#7A5A22" : "#1A120C",
          n < done ? 1.5 : n === now ? 0.5 : 0,
        ),
      });
    bz.position.set(px, 0.67, z);
    j.position.set(px, 0.675, z);
    table.add(bz, j);
  }

  // The pad: 120 px, low down, its ball pushed the way the table leans.
  const pose = new Group();
  scene.add(pose);
  const px1 = cell,
    padY = tall ? lerp(midY + boardPx / 2 + padR, h - padR, 0.62) : h - padR - 8;
  let pz = 0;
  {
    let lo = 0,
      hi = 60;
    for (let q = 0; q < 50; q++) {
      pz = (lo + hi) / 2;
      if (at(cam, pose, [0, low + 0.25, pz]).y > padY) hi = pz;
      else lo = pz;
    }
  }
  const pr = (padR / px1) * 1.05;
  for (const nme of ["pad", "pad-marks"]) {
    const m = prop(set, nme, { dark: (q) => (q.color = new Color("#331808")) });
    m.scale.set(pr, pr * 1.2, pr);
    m.position.set(0, low + 0.27, pz);
    scene.add(m);
  }
  const knob = prop(set, "knob");
  knob.scale.setScalar(pr);
  const push = (q: number) => Math.min(0.62, q * 5) * pr;
  knob.position.set(push(lean[1]), low + 0.25, pz + push(lean[0]));
  scene.add(knob);

  if (win)
    for (const u of M.cup) {
      const l = new PointLight("#FFB040", [0, 5, 7, 6][k]!, 9, 1.6);
      l.position.set(X(u), 1.5, Z(u));
      table.add(l);
    }
  if (loss) {
    const l = new PointLight("#5C9BFF", 7, 5, 1.6);
    l.position.set(X(M.cup[0]), 1.1, Z(M.cup[0]));
    table.add(l);
  }
  engine.render(w, h, ratio);
  deep.style.width = `${w}px`;
  deep.style.height = `${h}px`;
  // Keep the picture (the engine's buffer is not preserved once the frame is shown).
  c.drawImage(deep, 0, 0, w, h);

  const P = (x: number, y: number, z: number) => at(cam, table, [x, y, z]);
  // The bench falls away into shadow at the corners of the room; the table and the pad stay in the lamplight.
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).forEach(([a, b], n) => {
    const q = P(a * HW, 0.6, b * HR);
    if (n) c.lineTo(q.x, q.y);
    else c.moveTo(q.x, q.y);
  });
  c.closePath();
  c.clip("evenodd");
  const fall = c.createRadialGradient(w / 2, padY - 30, padR, w / 2, padY - 30, w * 0.78);
  fall.addColorStop(0, "rgba(255,176,92,0.1)");
  fall.addColorStop(0.35, "rgba(30,12,2,0)");
  fall.addColorStop(1, "rgba(20,8,1,0.62)");
  c.fillStyle = fall;
  c.fillRect(0, 0, w, h);
  c.restore();
  for (const q of gates)
    if (q.open)
      for (const s of [-1, 1]) {
        const p = P(q.x + (q.turn ? 0 : s * 0.46), 0.66, q.z + (q.turn ? s * 0.46 : 0));
        glow(c, p.x, p.y, 13, held && q.hue === PLATE ? q.hue : "#FFC23A", loss ? 0.3 : 0.5);
      }
  if (seated) {
    const p = P(X(M.plate), 0, Z(M.plate));
    glow(c, p.x, p.y, 34, PLATE, 0.55);
  }
  for (let n = 0; n < done; n++) {
    const p = P((n - 1.5) * 0.5, 0.7, R / 2 + edge * 0.52);
    glow(c, p.x, p.y, 13, "#FFC23A", 0.8);
  }
  if (win) {
    M.cup.forEach((u, n) => {
      const p = P(X(u), 0.05, Z(u));
      if (k > 1 || !n) {
        glow(c, p.x, p.y, [0, 46, 92, 78][k]!, n ? "#FF9A1E" : "#3E8CFF", 0.62);
      }
    });
    for (const q of lit) {
      const p = P(...q);
      glow(c, p.x, p.y, 15, "#FFB637", k === 3 ? 0.3 : 0.24);
    }
    if (k >= 2) {
      // Light round the brass rim: a run at the peak, the whole rim at the end.
      const a = 0.52 * edge,
        loop: [number, number][] = [],
        ww = C / 2 + a,
        rr2 = R / 2 + a,
        per = 4 * (ww + rr2);
      for (let q = 0; q < 220; q++) {
        let d = (q / 220) * per;
        const p: [number, number] =
          d < 2 * ww
            ? [-ww + d, -rr2]
            : (d -= 2 * ww) < 2 * rr2
              ? [ww, -rr2 + d]
              : (d -= 2 * rr2) < 2 * ww
                ? [ww - d, rr2]
                : [-ww, rr2 - (d - 2 * ww)];
        loop.push(p);
      }
      loop.forEach(([x, z], q) => {
        const f = q / 220,
          s = k === 3 ? 0.55 : Math.max(0, 1 - Math.abs(f - 0.28) * 5, 1 - Math.abs(f - 0.78) * 5);
        if (s > 0.02) {
          const p = P(x, 0.7, z);
          glow(c, p.x, p.y, 13, "#FFCB66", 0.62 * s);
        }
      });
    }
  }
  if (loss) {
    const p = P(X(M.cup[0]), 0.05, Z(M.cup[0]));
    glow(c, p.x, p.y, 62, "#4A90FF", 0.75);
  }

  // Time left to this maze's par, engraved on a small brass plate at the head of the rim.
  const top = P(0, 0.68, -R / 2 - edge / 2),
    par =
      frame === "start"
        ? "0:14"
        : dip
          ? ["", "0:12", "0:12", "0:11"][k]!
          : mid
            ? "0:08"
            : win
              ? "0:03"
              : "0:00",
    pw = 40,
    ph = 17;
  c.save();
  c.shadowColor = "rgba(0,0,0,0.6)";
  c.shadowBlur = 5 * ratio;
  c.shadowOffsetY = 2 * ratio;
  c.fillStyle = vgrad(c, top.y - ph / 2, top.y + ph / 2, "#FFE9AE", "#E2A33C", "#B8731C");
  rr(c, top.x - pw / 2, top.y - ph / 2, pw, ph, 5);
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(255,246,214,0.8)";
  c.lineWidth = 0.9;
  rr(c, top.x - pw / 2 + 1, top.y - ph / 2 + 1, pw - 2, ph - 2, 4);
  c.stroke();
  text(c, par, top.x, top.y + 4.5, 12.5, loss ? "rgba(58,26,4,0.62)" : "#3A1A04");
  const near = P(-C / 2, 0, R / 2),
    far = P(C / 2, 0, -R / 2);
  return {
    play: [Math.round(P(C / 2, 0, R / 2).x - near.x), Math.round(near.y - far.y)],
    extra: `${C} × ${R} cells of ${px1.toFixed(0)} px; marbles ${(px1 * 0.84).toFixed(0)} px; pad ${padR * 2} px`,
  };
};
