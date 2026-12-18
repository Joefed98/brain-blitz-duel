// Ball Tracker (balltrack) as a Logic puzzle: set the flip-switches, press Go. Gallery scene only.
import * as THREE from "three";
import { woodTex, canvasTex, glowSprite, std, phys, gesture, pill, rng } from "../kit.js";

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
  envIntensity: 0.8,
  oneLine:
    "A wood and brass board of flip-switches. Marbles drop in a fixed order; each switch sends a marble its way, then flips. Set the switches’ starting positions, press Go, and every marble changes the board for the next. Par is the fewest switch changes.",
  motif:
    '<path d="M10.2 2.5h3.6v3.2h-3.6z"/><path d="M12 7.2l-6.4 6.2 1.4 1.4 5-4.8 5 4.8 1.4-1.4z"/><path d="M2.5 17.6h6v4.4h-6zM15.5 17.6h6v4.4h-6z"/><path d="M12 11.2a2 2 0 1 0 0 4a2 2 0 1 0 0-4z"/>',
  captions: {
    start:
      "The dealt board: five marbles queue at the top in a fixed order, five switches, three cups. The coach shows the controls: tap a switch to change its start, then Go.",
    play1:
      "One switch changed (teal ring marks a change from the deal); the second tap goes in. The figure counts changes against par.",
    play2:
      "Go: two marbles are home, the third rolls on. The switch it just passed has flipped for the next marble: every marble changes the board.",
    win: "Every marble in its own colour’s cup at par: the cups light, the board edge lights teal. In-world win.",
    loss: "The buzzer after a run that sent one marble into the wrong cup: the board dims under a red edge and the stray marble is marked. In-world loss.",
    reveal:
      "Reveal B: score strip on top, the finished board as the stage, three pills: changes, par and a clean first Go.",
    easy: "Easy: three marbles, three switches, two cups. Par 1.",
    normal: "Normal: five marbles, five switches, three cups. Par 2.",
    hard: "Hard: seven marbles, seven switches and a linked pair (brass rod): one tap or one marble flips both. Par 3.",
    expert:
      "Expert: nine marbles, nine switches, two linked pairs, a crossover and four cups. Par 4.",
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

function boardTex(w, h) {
  return canvasTex(1024, Math.round((1024 * h) / w), (g, W, H) => {
    // walnut planks with a fine grain, a pegboard of holes
    g.fillStyle = "#5a321b";
    g.fillRect(0, 0, W, H);
    const r = rng(9);
    for (let i = 0; i < 380; i++) {
      const x = r() * W;
      g.strokeStyle = r() < 0.5 ? "#2a1206" : "#7a4626";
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
    const step = W / 18;
    for (let y = step / 2; y < H; y += step)
      for (let x = step / 2; x < W; x += step) {
        g.fillStyle = "rgba(10,4,2,0.55)";
        g.beginPath();
        g.arc(x, y, 3.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(255,220,180,0.08)";
        g.beginPath();
        g.arc(x + 0.8, y + 1.2, 3.2, 0, Math.PI);
        g.fill();
      }
  });
}

function cupGeo() {
  const pts = [
    new THREE.Vector2(0.001, -0.24),
    new THREE.Vector2(0.22, -0.24),
    new THREE.Vector2(0.27, -0.18),
    new THREE.Vector2(0.31, 0.16),
    new THREE.Vector2(0.34, 0.2),
    new THREE.Vector2(0.36, 0.2),
    new THREE.Vector2(0.33, 0.14),
    new THREE.Vector2(0.3, -0.18),
    new THREE.Vector2(0.001, -0.2),
  ];
  return new THREE.LatheGeometry(pts, 48);
}

async function setup(ctx) {
  const { scene } = ctx;
  scene.background = null;
  scene.add(new THREE.HemisphereLight("#e8f4ff", "#2a1a10", 0.55));
  const key = new THREE.DirectionalLight("#fff1dc", 2.6);
  key.position.set(-3, 5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0005;
  key.shadow.radius = 3;
  scene.add(key);
  const rimL = new THREE.PointLight("#9ff3e4", 6, 12, 1.6);
  rimL.position.set(3, 3, 3);
  scene.add(rimL);

  const brassM = new THREE.MeshStandardMaterial({
    color: "#d9a94e",
    roughness: 0.26,
    metalness: 1,
  });
  const brassDark = new THREE.MeshStandardMaterial({
    color: "#9c7029",
    roughness: 0.35,
    metalness: 1,
  });
  const grooveM = std("#1a0b05", 0.9);
  const enamel = phys("#101626", { roughness: 0.2, clearcoat: 1 });
  const marbleM = CUP_COLOURS.map((c) =>
    phys(c, {
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      transmission: 0.35,
      thickness: 0.3,
      ior: 1.5,
      emissive: c,
      emissiveIntensity: 0.12,
    }),
  );
  const sets = {};
  for (const lv of Object.keys(BOARDS)) {
    const b = BOARDS[lv];
    const D = deal(b);
    const grp = new THREE.Group();
    grp.visible = false;
    scene.add(grp);
    const xs = [...b.s.map((s) => s[0]), ...b.cups];
    const minX = Math.min(...xs) - 0.75;
    const maxX = Math.max(...xs) + 0.75;
    const topY = b.s[0][1] + 1.35;
    const botY = CUP_Y - 0.55;
    const bw = maxX - minX;
    const bh = topY - botY;
    const cx = (minX + maxX) / 2;
    const cy = (topY + botY) / 2;
    // board and frame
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
      [bw + 0.24, 0.14, cx, topY + 0.05],
      [bw + 0.24, 0.14, cx, botY - 0.05],
      [0.14, bh + 0.2, minX - 0.05, cy],
      [0.14, bh + 0.2, maxX + 0.05, cy],
    ]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.24), brassDark);
      f.position.set(fx, fy, 0.02);
      f.castShadow = true;
      grp.add(f);
    }
    // tracks
    const inlet = (t) =>
      t[0] === "s"
        ? new THREE.Vector3(b.s[+t.slice(1)][0], b.s[+t.slice(1)][1] + 0.34, 0.14)
        : new THREE.Vector3(b.cups[+t.slice(1)], CUP_Y + 0.32, 0.14);
    const outlet = (i, d) => new THREE.Vector3(b.s[i][0] + (d ? 0.3 : -0.3), b.s[i][1] - 0.2, 0.14);
    const seg = (i, d) => {
      const a = outlet(i, d);
      const t = b.s[i][2 + d];
      const z = inlet(t);
      const c = new THREE.CubicBezierCurve3(
        a,
        a.clone().add(new THREE.Vector3(d ? 0.12 : -0.12, -0.35, 0)),
        z.clone().add(new THREE.Vector3(0, 0.5, 0)),
        z,
      );
      return c;
    };
    const queueY = b.s[0][1] + 0.95;
    const entry = new THREE.CubicBezierCurve3(
      new THREE.Vector3(b.s[0][0] - 0.1, queueY, 0.14),
      new THREE.Vector3(b.s[0][0] + 0.15, queueY - 0.05, 0.14),
      new THREE.Vector3(b.s[0][0], b.s[0][1] + 0.7, 0.14),
      inlet("s0"),
    );
    const railCurves = [entry];
    const segs = {};
    b.s.forEach((_, i) => {
      for (const d of [0, 1]) {
        segs[`${i}${d}`] = seg(i, d);
        railCurves.push(segs[`${i}${d}`]);
      }
    });
    // crossover: lift one of the crossing rails onto a little bridge (drawn a touch further forward)
    for (const [k, c] of Object.entries(segs)) {
      const front = b.crossover && k === "61";
      const rail = new THREE.Mesh(new THREE.TubeGeometry(c, 48, 0.028, 8, false), brassM);
      rail.position.z = front ? 0.1 : 0;
      rail.castShadow = true;
      grp.add(rail);
      const rail2 = new THREE.Mesh(new THREE.TubeGeometry(c, 48, 0.02, 6, false), brassDark);
      rail2.position.set(0, -0.12, front ? 0.04 : -0.06);
      grp.add(rail2);
      const groove = new THREE.Mesh(new THREE.TubeGeometry(c, 48, 0.085, 8, false), grooveM);
      groove.position.set(0, -0.03, -0.11);
      groove.scale.z = 0.3;
      grp.add(groove);
    }
    const qRail = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(
          new THREE.Vector3(minX + 0.2, queueY + 0.12, 0.14),
          new THREE.Vector3(b.s[0][0], queueY - 0.02, 0.14),
        ),
        8,
        0.028,
        8,
      ),
      brassM,
    );
    qRail.position.y = -0.14;
    qRail.castShadow = true;
    grp.add(qRail);
    const eRail = new THREE.Mesh(new THREE.TubeGeometry(entry, 32, 0.028, 8, false), brassM);
    eRail.castShadow = true;
    grp.add(eRail);
    const funnel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 10, 32), brassM);
    funnel.position.copy(inlet("s0")).add(new THREE.Vector3(0, 0.05, 0));
    funnel.rotation.x = Math.PI / 2;
    grp.add(funnel);
    // switches
    const sws = b.s.map(([x, y], i) => {
      const g = new THREE.Group();
      g.position.set(x, y, 0.1);
      grp.add(g);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.08, 40), brassM);
      plate.rotation.x = Math.PI / 2;
      plate.castShadow = true;
      g.add(plate);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 40), enamel);
      face.rotation.x = Math.PI / 2;
      face.position.z = 0.01;
      g.add(face);
      const lever = new THREE.Group();
      lever.position.z = 0.07;
      g.add(lever);
      const ls = new THREE.Shape();
      ls.moveTo(-0.07, 0);
      ls.lineTo(0.07, 0);
      ls.lineTo(0.03, -0.38);
      ls.lineTo(0, -0.46);
      ls.lineTo(-0.03, -0.38);
      ls.closePath();
      const lm = new THREE.Mesh(
        new THREE.ExtrudeGeometry(ls, {
          depth: 0.05,
          bevelEnabled: true,
          bevelSize: 0.012,
          bevelThickness: 0.012,
          bevelSegments: 2,
        }),
        brassM,
      );
      lm.castShadow = true;
      lever.add(lm);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12), brassM);
      cap.position.z = 0.08;
      g.add(cap);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.035, 10, 48),
        new THREE.MeshBasicMaterial({ color: TEAL, toneMapped: false }),
      );
      ring.visible = false;
      g.add(ring);
      const glow = glowSprite(TEAL, 1.0, 0.45);
      glow.visible = false;
      g.add(glow);
      return { g, lever, ring, glow };
    });
    // links: a brass rod between the pivots
    for (const [a, c] of b.links) {
      const p = new THREE.Vector3(b.s[a][0], b.s[a][1], 0.34);
      const q = new THREE.Vector3(b.s[c][0], b.s[c][1], 0.34);
      const mid = p
        .clone()
        .add(q)
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(0, 0.42, 0.06));
      const rod = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, mid, q), 40, 0.03, 8, false),
        brassM,
      );
      rod.castShadow = true;
      grp.add(rod);
    }
    // cups
    const cups = b.cups.map((x, k) => {
      const c = new THREE.Mesh(
        cupGeo(),
        phys(CUP_COLOURS[k], {
          roughness: 0.3,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
          envMapIntensity: 0.3,
        }),
      );
      c.position.set(x, CUP_Y, 0.3);
      c.castShadow = true;
      grp.add(c);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.025, 8, 40), brassM);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(x, CUP_Y + 0.2, 0.3);
      grp.add(rim);
      const glow = glowSprite(CUP_COLOURS[k], 1.4, 0.7);
      glow.position.set(x, CUP_Y + 0.05, 0.5);
      glow.visible = false;
      grp.add(glow);
      return { c, glow, x };
    });
    // marbles
    const marbles = D.colours.map((k) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 20), marbleM[k]);
      m.castShadow = true;
      grp.add(m);
      return m;
    });
    // ball path builder
    const pathFor = (run) => {
      const cp = new THREE.CurvePath();
      cp.add(entry);
      for (const step of run.path) {
        const i = step.i;
        const a = inlet(`s${i}`);
        const o = outlet(i, step.d);
        cp.add(
          new THREE.QuadraticBezierCurve3(
            a,
            new THREE.Vector3(b.s[i][0], b.s[i][1] + 0.05, 0.14),
            o,
          ),
        );
        cp.add(segs[`${i}${step.d}`]);
      }
      return cp;
    };
    sets[lv] = { b, D, grp, sws, cups, marbles, pathFor, queueY, minX, inlet, bw, bh, cx, cy };
  }
  return { sets };
}

function setLever(sw, d, f = 1) {
  // d: 0 points down-left, 1 down-right; f animates the flip in progress (0..1 from the other side)
  const a0 = d ? 0.62 : -0.62;
  const a1 = d ? -0.62 : 0.62;
  sw.lever.rotation.z = a1 + (a0 - a1) * f;
}

function fit(ctx, set, region) {
  const { camera, W, H } = ctx;
  camera.fov = 28;
  const cy = region.top + region.h / 2;
  camera.setViewOffset(W, H, 0, H / 2 - cy, W, H);
  const corners = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      corners.push(
        new THREE.Vector3(
          set.cx + (sx * (set.bw + 0.3)) / 2,
          set.cy + (sy * (set.bh + 0.3)) / 2,
          0.2,
        ),
      );
  const tilt = (8 * Math.PI) / 180;
  let d = 40;
  for (let it = 0; it < 200; it++) {
    camera.position.set(set.cx, set.cy + Math.sin(tilt) * d, Math.cos(tilt) * d);
    camera.lookAt(set.cx, set.cy, 0);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let ok = true;
    for (const c of corners) {
      const p = ctx.project(c);
      if (p.x < 8 || p.x > W - 8 || p.y < region.top + 2 || p.y > region.top + region.h - 2)
        ok = false;
    }
    if (!ok) {
      d += 0.2;
      break;
    }
    d -= 0.2;
  }
  camera.position.set(set.cx, set.cy + Math.sin(tilt) * d, Math.cos(tilt) * d);
  camera.lookAt(set.cx, set.cy, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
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
    <div class="hint">${opts.hint || "Tap a switch to change where it starts"}</div></div>`;
}

function figure(changes, par, line) {
  return `<div class="v">${changes}<small> / par ${par}</small></div><div class="l"><b>Switch changes</b>${line}</div>`;
}

async function pose(ctx, w, frame, t) {
  const lvFrame = ["easy", "normal", "hard", "expert"].includes(frame);
  const lv = lvFrame ? frame : "normal";
  for (const k of Object.keys(w.sets)) w.sets[k].grp.visible = k === lv;
  const set = w.sets[lv];
  const { b, D } = set;
  const n = b.balls;
  const reveal = frame === "reveal";
  const region = reveal
    ? { top: 6, h: ctx.H - (ctx.tall ? 120 : 104) }
    : { top: TOP, h: ctx.H - TOP - 6 };
  fit(ctx, set, region);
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
  const swPos = (i, dy = 0) => new THREE.Vector3(b.s[i][0], b.s[i][1] + dy, 0.3);
  set.cups.forEach((c) => (c.glow.visible = false));
  set.sws.forEach((s) => {
    s.ring.visible = false;
    s.glow.visible = false;
  });

  // config display: which taps are in, flipping state from a run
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
    for (let k = from; k < n; k++) {
      const q = k - from;
      const x = b.s[0][0] - 0.24 - q * 0.33;
      const yy = set.queueY + 0.02 + (q * 0.33 * 0.14) / Math.max(0.5, b.s[0][0] - set.minX - 0.2);
      set.marbles[k].position.set(x, yy, 0.14);
      set.marbles[k].visible = x > set.minX + 0.05;
    }
  };
  const cupCount = new Array(b.cups.length).fill(0);
  const placeHome = (k, cup) => {
    const c = cupCount[cup]++;
    set.marbles[k].position.set(
      b.cups[cup] + ((c % 2) - 0.5) * 0.15,
      CUP_Y + 0.2 + Math.floor(c / 2) * 0.13 + (c % 2) * 0.03,
      0.42,
    );
    set.marbles[k].visible = true;
  };
  const runsFrom = (cfg) => simulate(b, cfg, n);

  // a run in time: marble k leaves at k*dur and takes dur; returns html tags
  const runAt = (cfg, tt, dur) => {
    const runs = runsFrom(cfg);
    let html = "";
    const doneK = Math.min(n, Math.floor(tt / dur));
    const live = doneK > 0 ? runs[doneK - 1].after.slice() : cfg.slice();
    for (let k = 0; k < doneK; k++) placeHome(k, runs[k].cup);
    queue(Math.min(n, doneK + 1));
    if (doneK < n) {
      const k = doneK;
      const f = tt / dur - k;
      const path = set.pathFor(runs[k]);
      const u = Math.min(1, f);
      set.marbles[k].position.copy(path.getPointAt(u)).add(new THREE.Vector3(0, 0.12, 0));
      set.marbles[k].visible = true;
      // switches already passed by this marble have flipped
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
      return { html, runs, live, k, flips };
    }
    set.sws.forEach((s, i) => setLever(s, live[i]));
    return { html, runs, live, k: n, flips: [] };
  };

  if (frame === "start" || lvFrame) {
    const cfg = changedCfg(0);
    showCfg(cfg, 0);
    queue(0);
    let html = "";
    if (frame === "start") {
      const p = ctx.project(swPos(D.taps[0]));
      html +=
        gesture(
          [
            [p.x, p.y],
            [p.x, p.y],
          ],
          { hold: true },
        ) +
        `<div class="coach" style="left:50%;transform:translateX(-50%);bottom:10px;width:${Math.min(300, ctx.W - 40)}px">Tap a switch to set its start<small>Then press Go. Each switch flips after every marble.</small></div>`;
    }
    html += tagAt(new THREE.Vector3(b.s[0][0] - 0.22, set.queueY + 0.36, 0.3), "First");
    if (b.links.length) {
      for (const [a, c] of b.links)
        html += tagAt(
          new THREE.Vector3((b.s[a][0] + b.s[c][0]) / 2, (b.s[a][1] + b.s[c][1]) / 2 + 0.3, 0.4),
          "Linked",
        );
    }
    if (b.crossover) html += tagAt(new THREE.Vector3(0, 0.42, 0.4), "Crossover", 0, 0);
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
      ) + tagAt(swPos(D.taps[0], 0.55), `<span style="color:${TEAL}">Changed</span>`);
    out.figure = figure(1, b.par, "One more change to par");
    out.controls = ctrls({ hint: "Tap again to put a switch back" });
    out.header.frac = 0.86;
  } else if (frame === "play2") {
    const cfg = changedCfg(b.par);
    showCfg(cfg, b.par);
    set.sws.forEach((s) => (s.ring.visible = false));
    const r = runAt(cfg, 2.62, 1);
    let html = "";
    const last = r.flips[r.flips.length - 1];
    if (last) html += tagAt(swPos(last.i, 0.55), `<span style="color:${TEAL}">Flipped</span>`);
    for (let k = 0; k < r.k; k++) html += "";
    html += tagAt(
      new THREE.Vector3(b.cups[r.runs[0].cup], CUP_Y + 0.75, 0.4),
      `<span style="color:${TEAL}">✓</span> home`,
    );
    out.world = html;
    out.figure = figure(b.par, b.par, `Running: marble ${r.k + 1} of ${n}`);
    out.controls = ctrls({ running: true, hint: "Watch every marble change the board" });
    out.header.frac = 0.7;
  } else if (frame === "win" || frame === "reveal") {
    const cfg = changedCfg(b.par);
    runAt(cfg, n + 0.5, 1);
    set.cups.forEach((c) => (c.glow.visible = frame === "win"));
    if (frame === "win") {
      ctx.renderer.toneMappingExposure = 1.1;
      out.edge = "win";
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
        new THREE.Vector3(b.cups[r.runs[bad].cup], CUP_Y + 0.75, 0.4),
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
    let hint;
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
          else if (idx === tapsIn) {
            /* not yet */
          }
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
        if (last) html += tagAt(swPos(last.i, 0.55), `<span style="color:${TEAL}">Flipped</span>`);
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
