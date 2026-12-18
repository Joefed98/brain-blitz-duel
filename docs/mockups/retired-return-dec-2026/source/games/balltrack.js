// Ball Tracker (balltrack) as a Logic puzzle: set the flip-paddles, press Go. Gallery scene only.
// Round 2: a toy, not a diagram. Twin brass rails on sleepers, flipping enamel paddles with a lit arrow for the
// next marble, glass marbles with a coloured core, deep glass cups, and a board that fills down to the controls.
import * as THREE from "three";
import { canvasTex, glowSprite, std, phys, gesture, pill, rng } from "../kit.js";

const TOP = 106; // goal line + figure slot, in canvas px
const CUP_COLOURS = ["#ff4a5a", "#3d8bff", "#2fd27a", "#ffc93a"];
const CUP_NAMES = ["Red", "Blue", "Green", "Gold"];
const TEAL = "#2ED3B7";

const game = {
  id: "balltrack",
  name: "Ball Tracker",
  family: "logic",
  familyName: "Logic",
  kind: "puzzle",
  foot: "#0b3a34",
  goal: "Set the switches so every marble finds its cup.",
  exposure: 1.0,
  envIntensity: 0.85,
  oneLine:
    "A wood and brass board of flip-switches. Marbles drop in a fixed order; each switch sends a marble its way, then flips. Set the switches’ starting positions, press Go, and every marble changes the board for the next. Par is the fewest switch changes.",
  round2:
    "Now a toy, not a diagram: twin brass rails on sleepers, chunky enamel paddles that flip with a lit arrow showing where the next marble goes, glass marbles and deep glass cups. The board runs from the figure down to the controls with no empty band.",
  motif:
    '<path d="M10.2 2.5h3.6v3.2h-3.6z"/><path d="M12 7.2l-6.4 6.2 1.4 1.4 5-4.8 5 4.8 1.4-1.4z"/><path d="M2.5 17.6h6v4.4h-6zM15.5 17.6h6v4.4h-6z"/><path d="M12 11.2a2 2 0 1 0 0 4a2 2 0 1 0 0-4z"/>',
  extraFrames: { wingold: "04b" },
  extraTitles: { wingold: "Win finish, gold edge" },
  captions: {
    start:
      "The dealt board: five glass marbles queue on the top rail in a fixed order, five paddles, three deep cups. Each paddle’s lit arrow shows where the next marble goes. The coach shows the controls: tap a paddle to change its start, then Go.",
    play1:
      "One paddle changed (teal ring marks a change from the deal); the second tap flips the next paddle mid-swing. The figure counts changes against par.",
    play2:
      "Go: two marbles are home in their glass cups, the third rolls down the rails. The paddle it just passed has flipped and its arrow now points the other way for the next marble.",
    win: "Every marble in its own colour’s cup at par: the cups light, the board edge lights teal (the Logic family colour). In-world win.",
    wingold:
      "The same win with a gold edge, for Joe to compare with the family-colour edge beside it and pick one rule for every game.",
    loss: "The buzzer after a run that sent one marble into the wrong cup: the board dims under a red edge and the stray marble is marked. In-world loss.",
    reveal:
      "Reveal B: score strip on top, the finished board as the stage, three pills: changes, par and a clean first Go.",
    easy: "Easy: three marbles, three paddles, two cups. Par 1.",
    normal: "Normal: five marbles, five paddles, three cups. Par 2.",
    hard: "Hard: seven marbles, seven paddles and a linked pair (brass rod): one tap or one marble flips both. Par 3.",
    expert:
      "Expert: nine marbles, nine paddles, two linked pairs, a crossover bridge and four cups. Par 4.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 96 : 84),
};

// ---- boards: switches {x, y, L, R} where targets are "s<i>" or "c<i>"; cups x; links [a, b] ----
const BOARDS = {
  easy: {
    s: [
      [0.3, 2.6, "s1", "c1"],
      [-0.6, 1.6, "c0", "s2"],
      [0.2, 0.7, "c0", "c1"],
    ],
    cups: [-1.0, 1.0],
    links: [],
    balls: 3,
    par: 1,
    seed: 3,
  },
  normal: {
    s: [
      [0, 3.0, "s1", "s2"],
      [-1.1, 1.9, "c0", "s3"],
      [1.1, 1.9, "s3", "s4"],
      [-0.4, 0.8, "c0", "c1"],
      [1.15, 0.8, "c1", "c2"],
    ],
    cups: [-1.3, 0.35, 1.6],
    links: [],
    balls: 5,
    par: 2,
    seed: 11,
  },
  hard: {
    s: [
      [0, 3.6, "s1", "s2"],
      [-1.1, 2.6, "s3", "s4"],
      [1.1, 2.6, "s4", "s5"],
      [-1.5, 1.5, "c0", "s6"],
      [0, 1.5, "s6", "s5"],
      [1.45, 1.5, "c1", "c2"],
      [-0.6, 0.5, "c0", "c1"],
    ],
    cups: [-1.55, 0.35, 1.7],
    links: [[3, 5]],
    balls: 7,
    par: 3,
    seed: 21,
  },
  expert: {
    s: [
      [0, 4.6, "s1", "s2"],
      [-1.2, 3.6, "s3", "s4"],
      [1.2, 3.6, "s4", "s5"],
      [-1.8, 2.5, "c0", "s6"],
      [0, 2.5, "s6", "s7"],
      [1.8, 2.5, "s7", "c3"],
      [-0.9, 1.4, "s8", "c2"],
      [0.9, 1.4, "c1", "c3"],
      [-1.35, 0.4, "c0", "c1"],
    ],
    cups: [-1.85, -0.6, 0.6, 1.85],
    links: [
      [3, 5],
      [1, 7],
    ],
    balls: 9,
    par: 4,
    seed: 31,
    crossover: true,
  },
};
const CUP_Y = -0.55;

function partner(b, i) {
  for (const [a, c] of b.links) {
    if (a === i) return c;
    if (c === i) return a;
  }
  return -1;
}

/** Run the marbles: each switch sends a marble its way (0 left, 1 right), then flips (with its linked partner). */
function simulate(b, cfg, n) {
  const st = cfg.slice();
  const runs = [];
  for (let k = 0; k < n; k++) {
    const path = [];
    let node = "s0";
    const flips = [];
    while (node[0] === "s") {
      const i = +node.slice(1);
      const d = st[i];
      path.push({ i, d });
      st[i] ^= 1;
      flips.push(i);
      const p = partner(b, i);
      if (p >= 0) {
        st[p] ^= 1;
        flips.push(p);
      }
      node = b.s[i][2 + d];
    }
    runs.push({ path, cup: +node.slice(1), after: st.slice() });
  }
  return runs;
}

function tapApply(b, cfg, i) {
  cfg[i] ^= 1;
  const p = partner(b, i);
  if (p >= 0) cfg[p] ^= 1;
}

/** Deal: a seeded solution, the ball colours it gives, and a start `par` taps away (checked by brute force). */
function deal(b) {
  const n = b.s.length;
  for (let seed = b.seed; seed < b.seed + 4000; seed++) {
    const r = rng(seed);
    const sol = Array.from({ length: n }, () => (r() < 0.5 ? 0 : 1));
    const runs = simulate(b, sol, b.balls);
    const colours = runs.map((x) => x.cup);
    if (new Set(colours).size !== b.cups.length) continue;
    // the start: tap `par` distinct switches away from the solution
    const start = sol.slice();
    const taps = [];
    while (taps.length < b.par) {
      const i = Math.floor(r() * n);
      if (!taps.includes(i) && !taps.includes(partner(b, i))) taps.push(i);
    }
    for (const i of taps) tapApply(b, start, i);
    // par by brute force: fewest taps from the start to any config that sends every marble home
    let best = null;
    for (let m = 0; m < 1 << n; m++) {
      const cfg = start.slice();
      let c = 0;
      for (let i = 0; i < n; i++)
        if (m & (1 << i)) {
          tapApply(b, cfg, i);
          c++;
        }
      if (best && c >= best.c) continue;
      const rr = simulate(b, cfg, b.balls);
      if (rr.every((x, k) => x.cup === colours[k])) best = { c, m, cfg };
    }
    if (!best || best.c !== b.par) continue;
    const tapList = [];
    for (let i = 0; i < n; i++) if (best.m & (1 << i)) tapList.push(i);
    // a wrong-start run for the loss frame: one of the taps left out
    const wrong = start.slice();
    for (const i of tapList.slice(1)) tapApply(b, wrong, i);
    return { colours, start, taps: tapList, solved: best.cfg, wrong };
  }
  throw new Error("no deal");
}

const Z = 0.16; // track plane
const HALF = 0.1; // half the rail gauge
const FR = 0.17; // brass frame width
const MR = 0.19; // marble radius
const CUP_Z = 0.46;

const regionFor = (ctx) =>
  ctx.frame === "reveal"
    ? { top: 6, h: ctx.H - (ctx.tall ? 120 : 104) }
    : { top: TOP, h: ctx.H - TOP - 3 };

function boardTex(w, h) {
  return canvasTex(1024, Math.round((1024 * h) / w), (g, W, H) => {
    // walnut planks with a fine grain, plank seams and a pegboard of holes
    g.fillStyle = "#5c331b";
    g.fillRect(0, 0, W, H);
    const r = rng(9);
    for (let i = 0; i < 420; i++) {
      const x = r() * W;
      g.strokeStyle = r() < 0.5 ? "#2a1206" : "#80492a";
      g.globalAlpha = 0.06 + r() * 0.16;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      for (let y = 0; y <= H; y += 18) {
        const xx = x + Math.sin(y * 0.008 + i) * 4 + Math.sin(y * 0.05 + i * 2) * 1.2;
        y === 0 ? g.moveTo(xx, y) : g.lineTo(xx, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    for (let k = 1; k < 4; k++) {
      g.fillStyle = "rgba(15,5,2,0.55)";
      g.fillRect((W * k) / 4 - 1.5, 0, 3, H);
    }
    const step = W / 16;
    for (let y = step / 2; y < H; y += step)
      for (let x = step / 2; x < W; x += step) {
        g.fillStyle = "rgba(10,4,2,0.6)";
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(255,220,180,0.1)";
        g.beginPath();
        g.arc(x + 0.8, y + 1.4, 4, 0, Math.PI);
        g.fill();
      }
    // a soft vignette so the frame reads deep
    const vg = g.createRadialGradient(
      W / 2,
      H * 0.45,
      W * 0.2,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.45)");
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
  });
}

function paddleShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0.04);
  s.quadraticCurveTo(-0.17, 0.18, 0, 0.18);
  s.quadraticCurveTo(0.17, 0.18, 0.17, 0.04);
  s.lineTo(0.105, -0.47);
  s.quadraticCurveTo(0, -0.6, -0.105, -0.47);
  s.closePath();
  return s;
}
function arrowShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.032, 0.03);
  s.lineTo(0.032, 0.03);
  s.lineTo(0.032, -0.2);
  s.lineTo(0.09, -0.2);
  s.lineTo(0, -0.42);
  s.lineTo(-0.09, -0.2);
  s.lineTo(-0.032, -0.2);
  s.closePath();
  return s;
}

/** Twin brass rails on sleepers over a dark channel, following `curve` (drawn in the xy plane at z). */
function addTrack(grp, curve, z, M, sleepers = true) {
  const N = Math.max(16, Math.round(curve.getLength() * 22));
  const L = [];
  const R = [];
  const C = [];
  for (let k = 0; k <= N; k++) {
    const u = k / N;
    const p = curve.getPointAt(u);
    const tg = curve.getTangentAt(u);
    let nx = -tg.y;
    let ny = tg.x;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    L.push(new THREE.Vector3(p.x + nx * HALF, p.y + ny * HALF, z));
    R.push(new THREE.Vector3(p.x - nx * HALF, p.y - ny * HALF, z));
    C.push(new THREE.Vector3(p.x, p.y, z - 0.07));
    if (sleepers && k % 5 === 2) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 0.1, 0.045, 0.05), M.brassDark);
      sl.position.set(p.x, p.y, z - 0.045);
      sl.rotation.z = Math.atan2(ny, nx);
      sl.castShadow = true;
      grp.add(sl);
    }
  }
  for (const side of [L, R]) {
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side), N * 2, 0.036, 10, false),
      M.brass,
    );
    rail.castShadow = true;
    grp.add(rail);
  }
  const bed = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C), N * 2, HALF + 0.03, 10, false),
    M.bed,
  );
  bed.scale.z = 1;
  grp.add(bed);
}

async function setup(ctx) {
  const { scene, W } = ctx;
  scene.background = null;
  scene.add(new THREE.HemisphereLight("#e8f4ff", "#2a1a10", 0.5));
  const key = new THREE.DirectionalLight("#fff1dc", 2.7);
  key.position.set(-3, 5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 9, bottom: -9, far: 40 });
  key.shadow.bias = -0.0005;
  key.shadow.radius = 3;
  scene.add(key);
  const rim = new THREE.PointLight("#9ff3e4", 5, 14, 1.6);
  rim.position.set(3, 3, 3);
  scene.add(rim);
  const warm = new THREE.PointLight("#ffcf8a", 5, 12, 1.6);
  warm.position.set(-2.5, -1, 3);
  scene.add(warm);

  const M = {
    brass: new THREE.MeshStandardMaterial({ color: "#dcab50", roughness: 0.24, metalness: 1 }),
    brassDark: new THREE.MeshStandardMaterial({ color: "#9c7029", roughness: 0.34, metalness: 1 }),
    bed: std("#1a0b05", 0.85),
    navy: phys("#16254a", { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 }),
    plate: phys("#0b1020", { roughness: 0.3, clearcoat: 0.8 }),
    arrow: new THREE.MeshStandardMaterial({
      color: "#fff3d2",
      emissive: "#ffc84a",
      emissiveIntensity: 0.9,
      roughness: 0.4,
    }),
    shelf: phys("#6a3a1e", { roughness: 0.45, clearcoat: 0.6 }),
  };
  const glassM = CUP_COLOURS.map((c) =>
    phys("#ffffff", {
      transmission: 1,
      roughness: 0.03,
      thickness: 0.32,
      ior: 1.52,
      attenuationColor: new THREE.Color(c),
      attenuationDistance: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.3,
    }),
  );
  const coreM = CUP_COLOURS.map((c) => std(c, 0.3, 0, { emissive: c, emissiveIntensity: 0.45 }));
  const cupGlassM = CUP_COLOURS.map((c) =>
    phys(c, {
      transparent: true,
      opacity: 0.3,
      roughness: 0.06,
      clearcoat: 1,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.2,
    }),
  );
  const cupSolidM = CUP_COLOURS.map((c) => phys(c, { roughness: 0.28, clearcoat: 1 }));

  const paddleGeo = new THREE.ExtrudeGeometry(paddleShape(), {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.022,
    bevelThickness: 0.022,
    bevelSegments: 3,
  });
  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape(), {
    depth: 0.015,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 1,
  });

  const region = regionFor(ctx);
  const sets = {};
  for (const lv of Object.keys(BOARDS)) {
    const b = BOARDS[lv];
    const D = deal(b);
    const grp = new THREE.Group();
    grp.visible = false;
    scene.add(grp);
    const xsAll = [...b.s.map((s) => s[0]), ...b.cups];
    const minX = Math.min(...xsAll) - 0.82;
    const maxX = Math.max(...xsAll) + 0.82;
    const cx = (minX + maxX) / 2;
    // stretch the tree vertically so the board fills its region on this phone (logic is unchanged)
    const visW = (maxX - minX + 2 * FR) * (W / (W - 8));
    const visH = (visW * region.h) / W;
    const span = b.s[0][1] - CUP_Y;
    const ys = Math.max(1, Math.min(2.3, (visH * 1.02 - (1.3 + FR) - (0.75 + FR)) / span));
    const P = b.s.map(([x, y]) => [x, CUP_Y + (y - CUP_Y) * ys]);
    const topY = P[0][1] + 1.3;
    const queueY = P[0][1] + 0.95;

    const inlet = (t) =>
      t[0] === "s"
        ? new THREE.Vector3(P[+t.slice(1)][0], P[+t.slice(1)][1] + 0.42, Z)
        : new THREE.Vector3(b.cups[+t.slice(1)], CUP_Y + 0.56, Z);
    const outlet = (i, d) => new THREE.Vector3(P[i][0] + (d ? 0.38 : -0.38), P[i][1] - 0.32, Z);
    const segs = {};
    b.s.forEach((_, i) => {
      for (const d of [0, 1]) {
        const a = outlet(i, d);
        const zz = inlet(b.s[i][2 + d]);
        const dy = a.y - zz.y;
        segs[`${i}${d}`] = new THREE.CubicBezierCurve3(
          a,
          a.clone().add(new THREE.Vector3(d ? 0.14 : -0.14, -Math.max(0.3, dy * 0.3), 0)),
          zz.clone().add(new THREE.Vector3(0, Math.max(0.45, dy * 0.38), 0)),
          zz,
        );
      }
    });
    const entry = new THREE.CubicBezierCurve3(
      new THREE.Vector3(P[0][0] - 0.12, queueY, Z),
      new THREE.Vector3(P[0][0] + 0.2, queueY - 0.04, Z),
      new THREE.Vector3(P[0][0], P[0][1] + 0.72, Z),
      inlet("s0"),
    );
    for (const [k, c] of Object.entries(segs)) {
      const front = b.crossover && k === "61";
      addTrack(grp, c, Z + (front ? 0.2 : 0), M);
      if (front) {
        for (const u of [0.25, 0.75]) {
          const p = c.getPointAt(u);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), M.brass);
          post.rotation.x = Math.PI / 2;
          post.position.set(p.x, p.y, Z + 0.06);
          grp.add(post);
        }
      }
    }
    addTrack(grp, entry, Z, M);
    const qLine = new THREE.LineCurve3(
      new THREE.Vector3(minX + 0.05, queueY + 0.1, Z),
      new THREE.Vector3(P[0][0] - 0.12, queueY, Z),
    );
    addTrack(grp, qLine, Z, M);
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.2), M.brassDark);
    stop.position.set(minX + 0.06, queueY + 0.2, Z);
    grp.add(stop);

    // paddles
    const sws = P.map(([x, y]) => {
      const g = new THREE.Group();
      g.position.set(x, y, Z + 0.02);
      grp.add(g);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.06, 48), M.plate);
      plate.rotation.x = Math.PI / 2;
      plate.position.z = -0.06;
      plate.receiveShadow = true;
      g.add(plate);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 12, 56), M.brass);
      bezel.position.z = -0.03;
      bezel.castShadow = true;
      g.add(bezel);
      const lever = new THREE.Group();
      lever.position.z = 0.04;
      g.add(lever);
      const back = new THREE.Mesh(paddleGeo, M.brass);
      back.scale.set(1.12, 1.08, 0.5);
      back.position.z = -0.03;
      back.castShadow = true;
      lever.add(back);
      const body = new THREE.Mesh(paddleGeo, M.navy);
      body.castShadow = true;
      lever.add(body);
      const arr = new THREE.Mesh(arrowGeo, M.arrow);
      arr.position.z = 0.13;
      lever.add(arr);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.2, 24), M.brass);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.12;
      hub.castShadow = true;
      g.add(hub);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 12), M.brass);
      cap.position.z = 0.22;
      g.add(cap);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.43, 0.04, 10, 56),
        new THREE.MeshBasicMaterial({ color: TEAL, toneMapped: false }),
      );
      ring.position.z = 0.02;
      ring.visible = false;
      g.add(ring);
      const glow = glowSprite(TEAL, 1.2, 0.5);
      glow.visible = false;
      g.add(glow);
      const outGlow = [0, 1].map((d) => {
        const s = glowSprite("#ffcf6a", 0.62, 0.75);
        s.position.set(d ? 0.38 : -0.38, -0.36, 0.12);
        g.add(s);
        return s;
      });
      return { g, lever, ring, glow, outGlow };
    });
    // links: an arched brass rod between the hubs
    const rods = [];
    for (const [a, c] of b.links) {
      const p = new THREE.Vector3(P[a][0], P[a][1], Z + 0.32);
      const q = new THREE.Vector3(P[c][0], P[c][1], Z + 0.32);
      const mid = p
        .clone()
        .add(q)
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(0, 0.5, 0.08));
      const rc = new THREE.QuadraticBezierCurve3(p, mid, q);
      rods.push(rc);
      const rod = new THREE.Mesh(new THREE.TubeGeometry(rc, 48, 0.045, 10, false), M.brass);
      rod.castShadow = true;
      grp.add(rod);
    }
    // the shelf the cups stand on
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.12, 1.0), M.shelf);
    shelf.position.set(cx, CUP_Y - 0.54, 0.44);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    grp.add(shelf);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.05, 0.05), M.brass);
    lip.position.set(cx, CUP_Y - 0.5, 0.95);
    grp.add(lip);
    // deep glass cups: a solid enamel foot and band, tinted glass between
    const cupProfile = [
      new THREE.Vector2(0.34, -0.42),
      new THREE.Vector2(0.37, -0.1),
      new THREE.Vector2(0.41, 0.28),
    ];
    const cups = b.cups.map((x, k) => {
      const g = new THREE.Group();
      g.position.set(x, CUP_Y, CUP_Z);
      grp.add(g);
      const glass = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 48), cupGlassM[k]);
      glass.renderOrder = 2;
      g.add(glass);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.1, 48), cupSolidM[k]);
      foot.position.y = -0.43;
      foot.castShadow = true;
      g.add(foot);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.41, 0.12, 48, 1, true),
        cupSolidM[k],
      );
      band.material.side = THREE.DoubleSide;
      band.position.y = 0.3;
      g.add(band);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 10, 48), M.brass);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.37;
      g.add(rim);
      const glow = glowSprite(CUP_COLOURS[k], 1.7, 0.75);
      glow.position.set(0, 0, 0.2);
      glow.visible = false;
      g.add(glow);
      return { g, glow, x };
    });
    // glass marbles with a coloured cat's-eye core
    const r = rng(lv.length * 7 + 3);
    const marbleGeo = new THREE.SphereGeometry(MR, 40, 24);
    const vaneGeo = new THREE.SphereGeometry(MR * 0.72, 20, 12);
    const marbles = D.colours.map((k) => {
      const m = new THREE.Group();
      const glass = new THREE.Mesh(marbleGeo, glassM[k]);
      glass.castShadow = true;
      m.add(glass);
      for (let v = 0; v < 3; v++) {
        const vane = new THREE.Mesh(vaneGeo, coreM[k]);
        vane.scale.set(1, 0.2, 1);
        vane.rotation.set((v * Math.PI) / 3, 0.4, 0);
        m.add(vane);
      }
      m.rotation.set(r() * 6, r() * 6, r() * 6);
      grp.add(m);
      return m;
    });
    const pathFor = (run) => {
      const cp = new THREE.CurvePath();
      cp.add(entry);
      for (const step of run.path) {
        const i = step.i;
        cp.add(
          new THREE.QuadraticBezierCurve3(
            inlet(`s${i}`),
            new THREE.Vector3(P[i][0], P[i][1] + 0.05, Z),
            outlet(i, step.d),
          ),
        );
        cp.add(segs[`${i}${step.d}`]);
      }
      return cp;
    };
    sets[lv] = { b, D, P, rods, grp, sws, cups, marbles, pathFor, queueY, minX, maxX, cx, topY, M };
  }
  return { sets };
}

function setLever(sw, d, f = 1) {
  // d: 0 points down-left, 1 down-right; f animates the flip in progress (0..1 from the other side)
  const a0 = d ? 0.62 : -0.62;
  const a1 = d ? -0.62 : 0.62;
  sw.lever.rotation.z = a1 + (a0 - a1) * f;
  sw.outGlow[d].visible = f >= 1;
  sw.outGlow[d ^ 1].visible = false;
}

/** Fit the camera to the board's width, top edge under the figure, then grow the board down to the controls. */
function fit(ctx, set, region) {
  const { camera, W } = ctx;
  camera.fov = 26;
  camera.aspect = W / ctx.H;
  camera.clearViewOffset();
  const tilt = (11 * Math.PI) / 180;
  const yt = set.topY + FR;
  const look = new THREE.Vector3(set.cx, set.topY - 3, 0);
  const place = (d) => {
    camera.position.set(look.x, look.y + Math.sin(tilt) * d, Math.cos(tilt) * d);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const contentBot = CUP_Y - 0.62 - FR;
  let lo = 2;
  let hi = 160;
  for (let it = 0; it < 44; it++) {
    const d = (lo + hi) / 2;
    place(d);
    const a = ctx.project(new THREE.Vector3(set.minX - FR, yt, 0.25));
    const c = ctx.project(new THREE.Vector3(set.maxX + FR, yt, 0.25));
    const pt = ctx.project(new THREE.Vector3(set.cx, yt, 0.25));
    const pb = ctx.project(new THREE.Vector3(set.cx, contentBot, 0.95));
    if (a.x < 3 || c.x > W - 3 || pb.y - pt.y > region.h - 2) lo = d;
    else hi = d;
  }
  place(hi);
  const p = ctx.project(new THREE.Vector3(set.cx, yt, 0.25));
  camera.setViewOffset(W, ctx.H, 0, p.y - (region.top + 1), W, ctx.H);
  camera.updateProjectionMatrix();
  let ylo = set.topY - 60;
  let yhi = set.topY;
  const target = region.top + region.h;
  for (let it = 0; it < 50; it++) {
    const ym = (ylo + yhi) / 2;
    if (ctx.project(new THREE.Vector3(set.cx, ym, 0.25)).y > target) ylo = ym;
    else yhi = ym;
  }
  return yhi; // the frame's outer bottom edge
}

function buildPanel(set, botOuter) {
  const { grp, M, minX, maxX, cx, topY } = set;
  const inBot = botOuter + FR;
  const bw = maxX - minX;
  const bh = topY - inBot;
  const cy = (topY + inBot) / 2;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(bw, bh, 0.12),
    phys("#ffffff", {
      map: boardTex(bw, bh),
      roughness: 0.5,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.4,
    }),
  );
  board.position.set(cx, cy, -0.06);
  board.receiveShadow = true;
  grp.add(board);
  for (const [fw, fh, fx, fy] of [
    [bw + 2 * FR, FR, cx, topY + FR / 2],
    [bw + 2 * FR, FR, cx, inBot - FR / 2],
    [FR, bh, minX - FR / 2, cy],
    [FR, bh, maxX + FR / 2, cy],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.3), M.brassDark);
    f.position.set(fx, fy, 0.03);
    f.castShadow = true;
    grp.add(f);
    const bead = new THREE.Mesh(new THREE.BoxGeometry(fw - 0.06, fh - 0.06, 0.04), M.brass);
    bead.position.set(fx, fy, 0.19);
    grp.add(bead);
  }
  for (const sx of [minX - FR / 2, maxX + FR / 2])
    for (const sy of [topY + FR / 2, inBot - FR / 2]) {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), M.brassDark);
      sc.rotation.x = Math.PI / 2;
      sc.position.set(sx, sy, 0.23);
      grp.add(sc);
    }
  set.panel = true;
}

function ctrls(opts = {}) {
  const dim = opts.running || opts.done ? ' style="opacity:0.45"' : "";
  const go = opts.running ? "Running" : "Go";
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;width:100%">
    <div style="display:flex;gap:8px;justify-content:center;width:100%">
      <div class="btn big" data-control${dim}>Undo</div>
      <div class="btn big" data-control${dim}>Reset</div>
      <div class="btn gold big" data-control style="min-width:150px${opts.done ? ";opacity:0.5" : ""}${opts.pressed ? ";transform:translateY(4px);box-shadow:none" : ""}">${go} <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg></div>
    </div>
    <div class="hint">${opts.hint || "Tap a paddle to change where it starts"}</div></div>`;
}

function figure(changes, par, line) {
  return `<div class="v">${changes}<small> / par ${par}</small></div><div class="l"><b>Switch changes</b>${line}</div>`;
}

async function pose(ctx, w, frame, t) {
  const lvFrame = ["easy", "normal", "hard", "expert"].includes(frame);
  const lv = lvFrame ? frame : "normal";
  for (const k of Object.keys(w.sets)) w.sets[k].grp.visible = k === lv;
  const set = w.sets[lv];
  const { b, D, P } = set;
  const n = b.balls;
  const region = regionFor(ctx);
  const bot = fit(ctx, set, region);
  if (!set.panel) buildPanel(set, bot);
  ctx.renderer.toneMappingExposure = game.exposure;
  const out = {
    header: {
      score: `<span style="font-size:13px;font-weight:600;font-stretch:100%;color:var(--jz-text-2)">Best</span> 168`,
      frac: 0.8,
    },
  };
  const tagAt = (v, html, dx = 0, dy = 0, cls = "") => {
    const p = ctx.project(v);
    return `<div class="tag3d" style="left:${p.x + dx}px;top:${p.y + dy}px">${pill(html, cls)}</div>`;
  };
  const swPos = (i, dy = 0) => new THREE.Vector3(P[i][0], P[i][1] + dy, 0.4);
  const cupTag = (k) => new THREE.Vector3(b.cups[k], CUP_Y + 0.95, CUP_Z);
  set.cups.forEach((c) => (c.glow.visible = false));
  set.sws.forEach((s) => {
    s.ring.visible = false;
    s.glow.visible = false;
  });

  const changedCfg = (tapsIn) => {
    const cfg = D.start.slice();
    for (const i of D.taps.slice(0, tapsIn)) tapApply(b, cfg, i);
    return cfg;
  };
  const showCfg = (cfg, tapsIn) => {
    set.sws.forEach((s, i) => setLever(s, cfg[i]));
    for (const i of D.taps.slice(0, tapsIn)) {
      set.sws[i].ring.visible = true;
      const p = partner(b, i);
      if (p >= 0) set.sws[p].ring.visible = true;
    }
  };
  // queue: marbles from index `from` sit on the top rail, first nearest the entry
  const queue = (from) => {
    const x0 = P[0][0] - 0.3;
    const x1 = set.minX + 0.05;
    for (let k = from; k < n; k++) {
      const q = k - from;
      const x = x0 - q * (MR * 2 + 0.02);
      const f = (x0 - x) / Math.max(0.5, x0 - x1);
      set.marbles[k].position.set(x, set.queueY + 0.02 + f * 0.1, Z + 0.07);
      set.marbles[k].visible = x - MR > set.minX + 0.08;
    }
  };
  const cupCount = new Array(b.cups.length).fill(0);
  const placeHome = (k, cup) => {
    const c = cupCount[cup]++;
    set.marbles[k].position.set(
      b.cups[cup] + ((c % 2) - 0.5) * 0.3 + (Math.floor(c / 2) % 2) * 0.03,
      CUP_Y - 0.37 + MR + Math.floor(c / 2) * 0.33,
      CUP_Z,
    );
    set.marbles[k].visible = true;
  };

  // a run in time: marble k leaves at k*dur and takes dur
  const runAt = (cfg, tt, dur) => {
    const runs = simulate(b, cfg, n);
    const doneK = Math.min(n, Math.floor(tt / dur));
    const live = doneK > 0 ? runs[doneK - 1].after.slice() : cfg.slice();
    for (let k = 0; k < doneK; k++) placeHome(k, runs[k].cup);
    queue(Math.min(n, doneK + 1));
    if (doneK < n) {
      const k = doneK;
      const f = tt / dur - k;
      const path = set.pathFor(runs[k]);
      const u = Math.min(1, f);
      set.marbles[k].position.copy(path.getPointAt(u)).add(new THREE.Vector3(0, 0, 0.07));
      set.marbles[k].rotation.z = -u * 18;
      set.marbles[k].visible = true;
      const cum = path.getCurveLengths();
      const L = path.getLength();
      const flips = [];
      runs[k].path.forEach((step, j) => {
        const passAt = cum[1 + 2 * j] / L;
        if (u > passAt) {
          live[step.i] ^= 1;
          const p = partner(b, step.i);
          if (p >= 0) live[p] ^= 1;
          flips.push({ i: step.i, since: (u - passAt) * dur });
        }
      });
      set.sws.forEach((s, i) => setLever(s, live[i]));
      for (const fl of flips) {
        const ff = Math.min(1, fl.since / 0.12);
        if (ff < 1) {
          setLever(set.sws[fl.i], live[fl.i], ff);
          const p = partner(b, fl.i);
          if (p >= 0) setLever(set.sws[p], live[p], ff);
        }
      }
      return { runs, live, k, flips };
    }
    set.sws.forEach((s, i) => setLever(s, live[i]));
    return { runs, live, k: n, flips: [] };
  };
  const winLike = frame === "win" || frame === "wingold";

  if (frame === "start" || lvFrame) {
    const cfg = changedCfg(0);
    showCfg(cfg, 0);
    queue(0);
    let html = "";
    if (frame === "start") {
      const i0 = D.taps[0];
      const p = ctx.project(swPos(i0));
      html +=
        gesture(
          [
            [p.x, p.y],
            [p.x, p.y],
          ],
          { hold: true },
        ) +
        tagAt(
          new THREE.Vector3(set.cx, (P[0][1] + P[1][1]) / 2 - 0.1, 0.4),
          "Arrow: where the next marble goes",
        ) +
        `<div class="coach" style="left:50%;transform:translateX(-50%);bottom:10px;width:${Math.min(300, ctx.W - 40)}px">Tap a paddle to set its start<small>Then press Go. Each paddle flips after every marble.</small></div>`;
    }
    html += tagAt(new THREE.Vector3(P[0][0] - 0.3, set.queueY + 0.42, 0.3), "First");
    set.rods.forEach((rc, j) => {
      html += tagAt(rc.getPoint(j ? 0.72 : 0.28).add(new THREE.Vector3(0, 0.16, 0)), "Linked");
    });
    if (b.crossover) html += tagAt(new THREE.Vector3(0, (P[6][1] + CUP_Y) / 2, 0.5), "Bridge");
    out.world = html;
    out.figure = figure(0, b.par, `${n} marbles, ${b.cups.length} cups`);
    out.controls = ctrls();
    out.header.frac = lvFrame ? 0.9 : 1;
  } else if (frame === "play1") {
    const cfg = changedCfg(1);
    showCfg(cfg, 1);
    queue(0);
    const i2 = D.taps[1];
    setLever(set.sws[i2], cfg[i2] ^ 1, 0.5);
    const p = ctx.project(swPos(i2));
    out.world =
      gesture(
        [
          [p.x, p.y],
          [p.x, p.y],
        ],
        { hold: true },
      ) + tagAt(swPos(D.taps[0], 0.62), `<span style="color:${TEAL}">Changed</span>`);
    out.figure = figure(1, b.par, "One more change to par");
    out.controls = ctrls({ hint: "Tap again to put a paddle back" });
    out.header.frac = 0.86;
  } else if (frame === "play2") {
    const cfg = changedCfg(b.par);
    showCfg(cfg, b.par);
    set.sws.forEach((s) => (s.ring.visible = false));
    const r = runAt(cfg, 2.62, 1);
    let html = "";
    const last = r.flips[r.flips.length - 1];
    if (last) {
      set.sws[last.i].glow.visible = true;
      html += tagAt(swPos(last.i, 0.62), `<span style="color:${TEAL}">Flipped</span>`);
    }
    html += tagAt(cupTag(r.runs[0].cup), `<span style="color:${TEAL}">✓</span> home`);
    out.world = html;
    out.figure = figure(b.par, b.par, `Running: marble ${r.k + 1} of ${n}`);
    out.controls = ctrls({ running: true, hint: "Watch every marble change the board" });
    out.header.frac = 0.7;
  } else if (winLike || frame === "reveal") {
    const cfg = changedCfg(b.par);
    runAt(cfg, n + 0.5, 1);
    set.cups.forEach((c) => (c.glow.visible = winLike));
    if (winLike) {
      ctx.renderer.toneMappingExposure = 1.1;
      out.edge = frame === "win" ? "win" : "wingold";
      out.world = `<div class="finish win" style="top:${TOP + 4}px"><div class="big">All home!</div><div class="small">${n} marbles, at par, first Go</div></div>`;
      out.figure = figure(b.par, b.par, `${n} of ${n} marbles home`);
      out.controls = ctrls({ done: true, hint: "Solved" });
      out.header.frac = 0.48;
    } else {
      out.world = `<div class="hud" style="left:12px;bottom:${ctx.tall ? 84 : 70}px">${pill(`<b>${b.par}</b> changes`)}${pill(`Par <b>${b.par}</b>`)}${pill("First Go")}</div>`;
      out.reveal = {
        score: 194,
        line: "At par, first Go",
        outcome: "Overload",
        sub: "Practice, Normal",
      };
    }
  } else if (frame === "loss") {
    const r = runAt(D.wrong, n + 0.5, 1);
    ctx.renderer.toneMappingExposure = 0.58;
    out.edge = "loss";
    let html = "";
    const bad = r.runs.findIndex((x, k) => x.cup !== D.colours[k]);
    if (bad >= 0)
      html += tagAt(
        cupTag(r.runs[bad].cup),
        `<span class="rd">✕</span> ${CUP_NAMES[D.colours[bad]].toLowerCase()} marble`,
      );
    html += `<div class="finish loss" style="top:${TOP + 4}px"><div class="big">Out of time</div><div class="small">${r.runs.filter((x, k) => x.cup === D.colours[k]).length} of ${n} marbles home</div></div>`;
    out.world = html;
    out.figure = figure(b.par - 1, b.par, "Last run: one marble astray");
    out.controls = ctrls({ done: true, hint: "Time’s up" });
    out.header = { ...out.header, frac: 0, seconds: 0 };
  } else if (frame === "clip") {
    // 0–1.6 s two taps, 2.0 s Go, 2.4–6.65 s five marbles, then the finish
    let html = "";
    const tapsIn = t < 0.5 ? 0 : t < 1.4 ? 1 : 2;
    const cfg = changedCfg(tapsIn);
    if (t < 2.3) {
      showCfg(cfg, tapsIn);
      queue(0);
      for (const [ts, idx] of [
        [0.1, 0],
        [1.0, 1],
      ]) {
        if (t >= ts && t < ts + 0.55) {
          const p = ctx.project(swPos(D.taps[idx]));
          html += gesture(
            [
              [p.x, p.y],
              [p.x, p.y],
            ],
            { hold: true },
          );
          if (t >= ts + 0.4)
            setLever(set.sws[D.taps[idx]], cfg[D.taps[idx]], Math.min(1, (t - ts - 0.4) / 0.12));
        }
      }
      out.controls = ctrls({ pressed: t >= 1.9 && t < 2.3, hint: t >= 1.9 ? "Go" : undefined });
      out.figure = figure(tapsIn, b.par, `${n} marbles, ${b.cups.length} cups`);
    } else {
      const tt = (t - 2.4) / 0.85;
      const r = runAt(cfg, Math.max(0, tt), 1);
      if (r.k >= n) {
        set.cups.forEach((c) => (c.glow.visible = true));
        out.edge = "win";
        ctx.renderer.toneMappingExposure = 1.1;
        if (t > 6.9)
          html += `<div class="finish win" style="top:${TOP + 4}px"><div class="big">All home!</div><div class="small">${n} marbles, at par</div></div>`;
      } else {
        const last = r.flips[r.flips.length - 1];
        if (last) {
          set.sws[last.i].glow.visible = true;
          html += tagAt(swPos(last.i, 0.62), `<span style="color:${TEAL}">Flipped</span>`);
        }
      }
      out.controls = ctrls({
        running: r.k < n,
        done: r.k >= n,
        hint: r.k < n ? "Watch every marble change the board" : "Solved",
      });
      out.figure = figure(
        b.par,
        b.par,
        r.k < n ? `Running: marble ${r.k + 1} of ${n}` : `${n} of ${n} marbles home`,
      );
    }
    out.world = html;
    out.header.frac = 0.9 - t * 0.02;
  }
  if (lvFrame) out.header.sub = `Practice, ${ctx.level}`;
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;
