// Ringer (alleyroll): 3D funfair skee-ball. Gallery scene only.
import * as THREE from "three";
import {
  woodTex,
  canvasTex,
  glowSprite,
  labelMesh,
  std,
  phys,
  brass,
  gesture,
  pill,
  rng,
} from "../kit.js";

const CREAM = "#f1e3c4";
const MAROON = "#4a0a16";
const BALL = "#2f6bff";

const game = {
  id: "alleyroll",
  name: "Ringer",
  family: "sports",
  familyName: "Sports",
  exposure: 0.92,
  envIntensity: 0.55,
  round2:
    "Round 2 polish: the camera sits a little higher and tighter, so the tower and the turning ring fill more of the frame; a white arrow on every play frame shows which way the ring is turning; the called cup's ×2 badge sits beside the cup, not floating over the board; the start swipe begins on the ball itself.",
  oneLine:
    "Funfair skee-ball in 3D. Swipe up the lane: the curve of your swipe spins the ball, its speed is the power. Speed lanes boost a roll, a ring of cups spins at the top, the called cup pays double and a bank off the backboard reaches the high cups.",
  motif:
    '<path d="M3 17.5A9 3.2 0 1 0 21 17.5A9 3.2 0 1 0 3 17.5ZM6.5 14.2A5.5 2 0 1 0 17.5 14.2A5.5 2 0 1 0 6.5 14.2Z" fill-rule="evenodd"/><path d="M8.5 10.5h7v3.4h-7z"/><path d="M10 6.2h4v3.6h-4z"/><path d="M15.6 4.6A2.2 2.2 0 1 0 20 4.6A2.2 2.2 0 1 0 15.6 4.6Z"/>',
  captions: {
    start:
      "The first ball sits at the foot of the lane. The coach shows the one control: swipe up, curve it for spin.",
    play1:
      "A curved roll hooks left across the lit speed lane, which boosts it towards the spinning ring, where the called cup glows gold (×2).",
    play2:
      "A bank shot: the ball comes off the backboard cushion and drops into a 100 pocket. Bank +5 shows in the world.",
    win: "Ninth ball into the called cup: every rim lights gold, the bulbs chase and tickets fly. In-world win.",
    loss: "Last ball in the gutter as the clock runs out: the cabinet dims under a red edge. In-world loss.",
    reveal:
      "Reveal B: score strip on top, the final board as the stage, two pills: called cups and banks.",
    easy: "Easy: the ring turns slowly, cups are wide, both speed lanes stay lit and a short aim guide shows the curve.",
    normal: "Normal: one called cup each ball, the ring turns at a steady pace, speed lanes lit.",
    hard: "Hard: the ring reverses at seeded moments (arrows show), speed lanes pulse on and off, cups narrower.",
    expert:
      "Expert: two rings turn against each other, a brass pin in the lane deflects a spinning ball, one backboard panel is dead.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 104 : 92),
};

// ---- geometry helpers ----
function laneY(z) {
  // lane rises 0 -> 1.1 over z 0 -> -6.4
  return (-z / 6.4) * 1.1;
}

function steppedTower() {
  // terraces: [radius, height]
  const steps = [
    [0.86, 0.04],
    [0.62, 0.1],
    [0.46, 0.18],
    [0.31, 0.27],
    [0.17, 0.37],
  ];
  const pts = [new THREE.Vector2(0.001, steps[4][1] - 0.06)];
  // inner bowl of the 50 cup
  pts.push(new THREE.Vector2(0.12, steps[4][1] - 0.06));
  for (let i = steps.length - 1; i >= 0; i--) {
    const [r, h] = steps[i];
    const hn = i > 0 ? steps[i - 1][1] : 0;
    pts.push(new THREE.Vector2(r - 0.02, h));
    pts.push(new THREE.Vector2(r, h + 0.012));
    pts.push(new THREE.Vector2(r + 0.012, h));
    pts.push(new THREE.Vector2(r + 0.012, hn));
  }
  pts.push(new THREE.Vector2(0.9, 0));
  return { geo: new THREE.LatheGeometry(pts, 96), steps };
}

function cupGeo(r = 0.085, h = 0.11) {
  const pts = [
    new THREE.Vector2(0.001, 0.01),
    new THREE.Vector2(r * 0.8, 0.01),
    new THREE.Vector2(r * 0.86, h * 0.9),
    new THREE.Vector2(r, h),
    new THREE.Vector2(r * 1.08, h),
    new THREE.Vector2(r * 1.06, 0),
  ];
  return new THREE.LatheGeometry(pts, 40);
}

const speedTex = () =>
  canvasTex(
    128,
    512,
    (g, w, h) => {
      g.fillStyle = "rgba(0,0,0,0)";
      g.clearRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        g.fillStyle = "rgba(255,255,255,0.95)";
        g.beginPath();
        g.moveTo(10, y + 56);
        g.lineTo(64, y + 14);
        g.lineTo(118, y + 56);
        g.lineTo(118, y + 36);
        g.lineTo(64, y - 4);
        g.lineTo(10, y + 36);
        g.closePath();
        g.fill();
      }
    },
    { repeat: [1, 3] },
  );

function bulbRow(group, from, to, n, colour = "#ffd98a") {
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const p = from.clone().lerp(to, i / (n - 1));
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 12, 8),
      std(colour, 0.3, 0, { emissive: colour, emissiveIntensity: 1.3 }),
    );
    b.position.copy(p);
    const s = glowSprite(colour, 0.26, 0.4);
    s.position.copy(p);
    group.add(b, s);
    bulbs.push({ b, s, i });
  }
  return bulbs;
}

async function setup(ctx) {
  const { scene } = ctx;
  const r = rng(7);
  scene.background = new THREE.Color("#0a0610");
  scene.fog = new THREE.Fog("#0a0610", 14, 40);

  // lights
  const hemi = new THREE.HemisphereLight("#ffd9b0", "#1a0c14", 0.3);
  scene.add(hemi);
  const key = new THREE.SpotLight("#ffe2b8", 34, 30, 0.6, 0.65, 1.4);
  key.position.set(-1.6, 6.5, 0.5);
  key.target.position.set(0, 1, -5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  const fill = new THREE.PointLight("#ff7a9a", 6, 12, 1.5);
  fill.position.set(2.5, 3, -3);
  scene.add(fill);
  const boardLight = new THREE.PointLight("#fff0cf", 10, 7, 1.6);
  boardLight.position.set(0, 4.2, -6.2);
  scene.add(boardLight);

  const W = new THREE.Group();
  scene.add(W);

  // floor of the fair
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 60),
    std("#1b1016", 0.85, 0, { map: woodTex("#2a1a1e", "#120a0d", 3, 512, 512) }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.62, -10);
  floor.material.map.wrapS = floor.material.map.wrapT = THREE.RepeatWrapping;
  floor.material.map.repeat.set(8, 12);
  floor.receiveShadow = true;
  W.add(floor);

  // lane: a sloped maple deck
  const laneLen = Math.hypot(6.4, 1.1);
  const laneAng = Math.atan2(1.1, 6.4);
  const maple = woodTex("#e6cf9f", "#a98552", 11, 256, 1024, true);
  maple.wrapS = maple.wrapT = THREE.RepeatWrapping;
  const lane = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.08, laneLen + 1.4),
    phys("#c9a774", { map: maple, roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.08 }),
  );
  lane.position.set(0, laneY(-2.7) - 0.045, -2.7);
  lane.rotation.x = laneAng;
  lane.receiveShadow = true;
  W.add(lane);

  // cabinet sides (maroon lacquer) and top rails
  const lacq = phys(MAROON, { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 });
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, laneLen + 3.6), lacq);
    side.position.set(sx * 0.73, 0.55 - 0.2, -3.8);
    side.rotation.x = laneAng;
    side.castShadow = true;
    side.receiveShadow = true;
    W.add(side);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, laneLen + 3.6), brass());
    rail.position.set(sx * 0.73, 0.55 + 0.37, -3.8);
    rail.rotation.x = laneAng;
    W.add(rail);
  }
  const bulbs = [];
  for (const sx of [-1, 1]) {
    bulbs.push(
      ...bulbRow(
        W,
        new THREE.Vector3(sx * 0.73, 0.98, 0.6),
        new THREE.Vector3(sx * 0.73, 2.2, -6.6),
        12,
      ),
    );
  }

  // speed lanes: two chevron strips that flare
  const sT = speedTex();
  const speed = [];
  for (const sx of [-0.34, 0.34]) {
    const m = new THREE.MeshBasicMaterial({
      map: sT,
      color: "#3fe8ff",
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      toneMapped: false,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.2), m);
    const z = -3.4;
    strip.position.set(sx, laneY(z) + 0.012 + 0.0, z);
    strip.rotation.x = -Math.PI / 2 + laneAng;
    W.add(strip);
    const under = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 2.3),
      new THREE.MeshBasicMaterial({
        color: "#0b2c36",
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    under.position.copy(strip.position).add(new THREE.Vector3(0, -0.004, 0));
    under.rotation.copy(strip.rotation);
    under.renderOrder = 1;
    strip.renderOrder = 2;
    W.add(under);
    speed.push({ strip, under, sx });
  }

  // the hump at the end of the lane
  const hump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.3, 24, 1, false, 0, Math.PI),
    lacq,
  );
  hump.rotation.z = Math.PI / 2;
  hump.rotation.y = Math.PI / 2;
  hump.position.set(0, 1.12, -6.45);
  W.add(hump);

  // target board, leaning back
  const board = new THREE.Group();
  board.position.set(0, 1.18, -6.7);
  board.rotation.x = -0.62; // leans back
  board.scale.setScalar(1.12);
  W.add(board);
  const face = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.0, 0.06), std("#26101a", 0.5));
  face.position.set(0, 1.45, -0.03);
  face.receiveShadow = true;
  board.add(face);
  const creamFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 2.9),
    std(CREAM, 0.45, 0, { map: woodTex("#f3e4c4", "#d8c39b", 21) }),
  );
  creamFace.position.set(0, 1.45, 0.002);
  creamFace.receiveShadow = true;
  board.add(creamFace);

  // stepped tower (the ring)
  const { geo, steps } = steppedTower();
  const tower = new THREE.Mesh(
    geo,
    phys("#f7ead0", { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  );
  tower.rotation.x = Math.PI / 2;
  tower.position.set(0, 0.95, 0);
  tower.castShadow = true;
  tower.receiveShadow = true;
  board.add(tower);
  const lips = [];
  steps.forEach(([rr, hh], i) => {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(rr + 0.004, 0.014, 10, 96), brass());
    lip.position.set(0, 0.95, hh + 0.012);
    board.add(lip);
    lips.push(lip);
    const val = [10, 20, 30, 40, 50][i];
    if (i < 4) {
      const lab = labelMesh(String(val), {
        bg: null,
        fg: "#7a1a2a",
        font: "900 64px Archivo",
        size: 0.12,
      });
      const nr = (rr + (steps[i + 1] ? steps[i + 1][0] : 0)) / 2;
      lab.position.set(0, 0.95 - nr - 0.01, hh + 0.006);
      board.add(lab);
    }
  });
  const fifty = labelMesh("50", { bg: null, fg: "#7a1a2a", font: "900 64px Archivo", size: 0.1 });
  fifty.position.set(0, 0.95, steps[4][1] - 0.05);
  board.add(fifty);

  // 100 pockets in the top corners
  const pockets = [];
  for (const sx of [-1, 1]) {
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.13, 40),
      new THREE.MeshBasicMaterial({ color: "#050307" }),
    );
    hole.position.set(sx * 0.66, 2.62, 0.01);
    board.add(hole);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 10, 48), brass());
    rim.position.copy(hole.position);
    board.add(rim);
    const lab = labelMesh("100", { bg: null, fg: "#7a1a2a", font: "900 60px Archivo", size: 0.1 });
    lab.position.set(sx * 0.66, 2.38, 0.012);
    board.add(lab);
    pockets.push({ hole, rim });
  }

  // the spinning ring of cups
  const carousel = new THREE.Group();
  carousel.position.set(0, 1.98, 0.02);
  board.add(carousel);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.46, 0.05, 64),
    phys(MAROON, { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  carousel.add(disc);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.08, 32),
    std(MAROON, 0.3, 0.2),
  );
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.04;
  carousel.add(hub);
  const cups = [];
  const cupM = phys("#f7ead0", { roughness: 0.3, clearcoat: 1 });
  const calledM = new THREE.MeshStandardMaterial({
    color: "#ffcf5a",
    metalness: 1,
    roughness: 0.2,
    emissive: "#9a6a10",
    emissiveIntensity: 1,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = new THREE.Mesh(cupGeo(), cupM);
    c.rotation.x = Math.PI / 2;
    c.position.set(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.025);
    c.castShadow = true;
    carousel.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.012, 8, 32), brass());
    ring.position.set(c.position.x, c.position.y, 0.135);
    carousel.add(ring);
    cups.push({ c, ring, a });
  }
  const calledGlow = glowSprite("#ffc23a", 0.34, 0.55);
  board.add(calledGlow);
  // a second (expert) ring, hidden by default
  const ring2 = new THREE.Group();
  ring2.position.set(0, 1.98, 0.015);
  ring2.visible = false;
  board.add(ring2);
  const disc2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 12, 96), brass());
  ring2.add(disc2);
  const cups2 = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const c = new THREE.Mesh(cupGeo(0.07, 0.09), cupM);
    c.rotation.x = Math.PI / 2;
    c.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.03);
    ring2.add(c);
    cups2.push({ c, a });
  }

  // backboard with cushion
  const back = new THREE.Group();
  back.position.set(0, 3.0, -0.02);
  board.add(back);
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.18, 0.16),
    phys("#b3243c", { roughness: 0.55, sheen: 1, sheenColor: "#ff9bb0" }),
  );
  cushion.position.set(0, 0, 0.08);
  cushion.rotation.x = 0.5;
  back.add(cushion);
  const dead = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.19, 0.17),
    new THREE.MeshStandardMaterial({
      color: "#1b1b22",
      roughness: 0.9,
      map: canvasTex(128, 64, (g) => {
        g.fillStyle = "#16161c";
        g.fillRect(0, 0, 128, 64);
        g.strokeStyle = "#3a3a46";
        g.lineWidth = 8;
        for (let x = -64; x < 160; x += 22) {
          g.beginPath();
          g.moveTo(x, 64);
          g.lineTo(x + 64, 0);
          g.stroke();
        }
      }),
    }),
  );
  dead.position.set(0.55, 0, 0.085);
  dead.rotation.x = 0.5;
  dead.visible = false;
  back.add(dead);

  // marquee above
  const marquee = new THREE.Group();
  marquee.position.set(0, 4.95, -7.9);
  W.add(marquee);
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.25), lacq);
  marquee.add(signBox);
  const sign = labelMesh("RINGER", {
    w: 512,
    h: 140,
    bg: "#2b0810",
    fg: "#ffe3a1",
    font: "italic 900 104px Archivo",
    radius: 30,
    border: "#e2b765",
    size: 0.56,
  });
  sign.position.z = 0.13;
  marquee.add(sign);
  bulbs.push(
    ...bulbRow(
      marquee,
      new THREE.Vector3(-1.05, 0.4, 0.14),
      new THREE.Vector3(1.05, 0.4, 0.14),
      11,
      "#ffe9a8",
    ),
  );
  bulbs.push(
    ...bulbRow(
      marquee,
      new THREE.Vector3(-1.05, -0.4, 0.14),
      new THREE.Vector3(1.05, -0.4, 0.14),
      11,
      "#ffe9a8",
    ),
  );
  // cabinet top frame round the board
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.2), lacq);
    post.position.set(sx * 1.02, 2.9, -7.4);
    post.rotation.x = -0.25;
    post.castShadow = true;
    W.add(post);
    bulbs.push(
      ...bulbRow(
        W,
        new THREE.Vector3(sx * 1.02, 1.3, -7.0),
        new THREE.Vector3(sx * 1.02, 4.5, -7.85),
        9,
      ),
    );
  }

  // the fair beyond: other booths, bokeh
  for (let i = 0; i < 90; i++) {
    const cols = ["#ff5a7a", "#ffd36a", "#5ad1ff", "#b88cff", "#ff9a4a"];
    const s = glowSprite(cols[i % 5], 0.9 + r() * 1.8, 0.35 + r() * 0.4);
    const side = r() < 0.5 ? -1 : 1;
    s.position.set(side * (3 + r() * 9), 0.5 + r() * 6, -6 - r() * 22);
    W.add(s);
  }
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const booth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 2), std("#12080e", 0.9));
      booth.position.set(sx * (3.6 + k * 0.4), 1, -3 - k * 5.5);
      W.add(booth);
      bulbRow(
        W,
        new THREE.Vector3(sx * (3.6 + k * 0.4) - 1.1 * sx, 2.65, -2 - k * 5.5),
        new THREE.Vector3(sx * (3.6 + k * 0.4) - 1.1 * sx, 2.65, -4 - k * 5.5),
        6,
        ["#ff6d8a", "#6de0ff", "#ffd36a"][k],
      );
    }
  }

  // balls
  const ballM = phys(BALL, {
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    metalness: 0.05,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 40, 24), ballM);
  ball.castShadow = true;
  W.add(ball);
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), ballM.clone());
  ghost.castShadow = true;
  W.add(ghost);
  const restBalls = [];
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), ballM);
    b.castShadow = true;
    W.add(b);
    restBalls.push(b);
  }
  const trailM = new THREE.MeshBasicMaterial({
    color: "#6fb6ff",
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trail = new THREE.Mesh(new THREE.BufferGeometry(), trailM);
  W.add(trail);
  const arcM = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const arc = new THREE.Mesh(new THREE.BufferGeometry(), arcM);
  W.add(arc);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 24), brass());
  pin.visible = false;
  W.add(pin);

  // confetti / tickets (win)
  const confetti = new THREE.Group();
  const cr = rng(31);
  for (let i = 0; i < 140; i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.06, 0.03),
      new THREE.MeshBasicMaterial({
        color: ["#ffd36a", "#ff5a7a", "#ffffff", "#5ad1ff", "#e2c07a"][i % 5],
        side: THREE.DoubleSide,
      }),
    );
    m.position.set((cr() - 0.5) * 2.6, 1.2 + cr() * 3.6, -6.8 + (cr() - 0.5) * 1.8);
    m.rotation.set(cr() * 6, cr() * 6, cr() * 6);
    confetti.add(m);
  }
  confetti.visible = false;
  W.add(confetti);
  const tickets = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 1.4),
    new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      map: canvasTex(64, 512, (g) => {
        g.fillStyle = "#f0b23a";
        g.fillRect(0, 0, 64, 512);
        g.strokeStyle = "#a86a10";
        g.lineWidth = 3;
        for (let y = 0; y < 512; y += 40) {
          g.setLineDash([4, 4]);
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(64, y);
          g.stroke();
        }
      }),
    }),
  );
  tickets.visible = false;
  W.add(tickets);

  const boardToWorld = (x, y, z = 0.05) => board.localToWorld(new THREE.Vector3(x, y, z));

  return {
    board,
    carousel,
    cups,
    ring2,
    cups2,
    calledGlow,
    calledM,
    cupM,
    ball,
    ghost,
    restBalls,
    trail,
    arc,
    speed,
    bulbs,
    lips,
    pockets,
    dead,
    pin,
    confetti,
    tickets,
    key,
    boardLight,
    hemi,
    boardToWorld,
    tower,
  };
}

function tubeFrom(points, radius = 0.03) {
  const c = new THREE.CatmullRomCurve3(points);
  return { curve: c, geo: new THREE.TubeGeometry(c, 80, radius, 8, false) };
}

function setCarousel(w, angle, called = 0, opts = {}) {
  w.carousel.rotation.z = angle;
  w.cups.forEach((c, i) => {
    c.c.material = i === called ? w.calledM : w.cupM;
  });
  const cc = w.cups[called];
  const local = new THREE.Vector3(
    Math.cos(cc.a) * 0.31,
    Math.sin(cc.a) * 0.31,
    0.16,
  ).applyAxisAngle(new THREE.Vector3(0, 0, 1), angle);
  w.calledGlow.position.copy(local).add(w.carousel.position);
  w.calledGlow.visible = opts.glow !== false;
  return w.board.localToWorld(local.clone().add(w.carousel.position));
}

// The two shots used across frames and the clip.
function shotA(w) {
  // curved roll that hooks left over the speed lane, flies the hump, drops into the called cup
  return (cupWorld) => [
    new THREE.Vector3(0.28, laneY(0.2) + 0.11, 0.2),
    new THREE.Vector3(0.3, laneY(-1.2) + 0.11, -1.2),
    new THREE.Vector3(0.12, laneY(-2.6) + 0.11, -2.6),
    new THREE.Vector3(-0.28, laneY(-3.8) + 0.11, -3.8),
    new THREE.Vector3(-0.3, laneY(-5.2) + 0.11, -5.2),
    new THREE.Vector3(-0.18, 1.3, -6.35),
    new THREE.Vector3(cupWorld.x * 0.6, cupWorld.y + 0.9, cupWorld.z + 0.5),
    cupWorld.clone().add(new THREE.Vector3(0, 0.12, 0.06)),
  ];
}
function shotB(w) {
  const pocket = w.boardToWorld(0.66, 2.62, 0.06);
  const bank = w.boardToWorld(0.25, 3.05, 0.2);
  return [
    new THREE.Vector3(-0.2, laneY(0.2) + 0.11, 0.2),
    new THREE.Vector3(-0.18, laneY(-1.5) + 0.11, -1.5),
    new THREE.Vector3(-0.02, laneY(-3.2) + 0.11, -3.2),
    new THREE.Vector3(0.12, laneY(-5.0) + 0.11, -5.0),
    new THREE.Vector3(0.14, 1.32, -6.35),
    new THREE.Vector3(0.2, 2.6, -7.0),
    bank,
    new THREE.Vector3(
      (bank.x + pocket.x) / 2 + 0.05,
      bank.y - 0.05,
      (bank.z + pocket.z) / 2 + 0.25,
    ),
    pocket.clone().add(new THREE.Vector3(0, 0.02, 0.05)),
  ];
}

function rackSvg(used, total = 9, scored = []) {
  let s = "";
  for (let i = 0; i < total; i++) {
    const x = 11 + i * 22;
    const done = i < used;
    s += `<circle cx="${x}" cy="11" r="8.5" fill="${done ? "#1E2640" : BALL}" stroke="${done ? (scored[i] ? "#E2C07A" : "#3a4566") : "#9fc0ff"}" stroke-width="1.5"/>`;
    if (!done) s += `<circle cx="${x - 3}" cy="8" r="2.4" fill="#ffffff" opacity="0.7"/>`;
  }
  return `<svg width="${total * 22}" height="22" viewBox="0 0 ${total * 22} 22">${s}</svg>`;
}

function controls(used, hint, scored) {
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:100%">
    <div style="display:flex;align-items:center;gap:10px">${rackSvg(used, 9, scored)}<span class="hint" style="white-space:nowrap"><b>${9 - used}</b> balls left</span></div>
    <div class="hint">${hint}</div></div>`;
}

async function pose(ctx, w, frame, t) {
  const { camera } = ctx;
  const tall = ctx.tall;
  // camera behind the ball, looking up the lane
  // round 2: a touch higher and tighter so the tower and the turning ring fill more of the frame
  camera.fov = tall ? 42 : 40;
  camera.position.set(0, 1.62, 1.35);
  camera.lookAt(0, 1.86, -6.4);
  camera.updateProjectionMatrix();

  const lv = ["easy", "normal", "hard", "expert"].includes(frame) ? frame : "normal";
  let carouselAngle = 0.6;
  let called = 2;
  // defaults
  w.ball.visible = true;
  w.ghost.visible = false;
  w.trail.visible = false;
  w.arc.visible = false;
  w.confetti.visible = false;
  w.tickets.visible = false;
  w.ring2.visible = lv === "expert";
  w.dead.visible = lv === "expert";
  w.pin.visible = lv === "expert";
  w.pin.position.set(-0.12, laneY(-4.4) + 0.11, -4.4);
  w.arc.material.opacity = 0.55;
  w.speed.forEach((s) => {
    s.strip.material.opacity = 0.85;
    s.strip.material.color.set("#3fe8ff");
  });
  w.lips.forEach((l) => (l.material.emissive = new THREE.Color("#000")));
  w.bulbs.forEach(({ b, s, i }) => {
    b.material.emissiveIntensity = 1.3;
    s.material.opacity = 0.4;
  });
  ctx.renderer.toneMappingExposure = game.exposure;
  w.restBalls.forEach((b) => (b.visible = false));

  const restAt = (n) => {
    // spare balls in the return gully at the bottom right
    for (let i = 0; i < 8; i++) {
      const b = w.restBalls[i];
      b.visible = i < n;
      b.position.set(0.5, laneY(0.5 + i * 0.23) + 0.11, 0.5 + i * 0.23);
    }
  };

  const out = { header: { score: 0, frac: 0.95 } };
  const cupWorld = () => setCarousel(w, carouselAngle, called);
  const place = (u, pts) => {
    const c = new THREE.CatmullRomCurve3(pts);
    w.ball.position.copy(c.getPoint(u));
    return c;
  };
  const showTrail = (pts, u0, u1, r = 0.05) => {
    const c = new THREE.CatmullRomCurve3(pts);
    const sub = [];
    for (let k = 0; k <= 30; k++) sub.push(c.getPoint(u0 + ((u1 - u0) * k) / 30));
    w.trail.geometry.dispose();
    w.trail.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sub), 60, r, 8, false);
    w.trail.visible = true;
  };
  const showArc = (pts, u0, u1) => {
    const c = new THREE.CatmullRomCurve3(pts);
    const sub = [];
    for (let k = 0; k <= 40; k++) sub.push(c.getPoint(u0 + ((u1 - u0) * k) / 40));
    w.arc.geometry.dispose();
    w.arc.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sub), 80, 0.012, 6, false);
    w.arc.visible = true;
  };
  const tag = (v, html, cls = "", dx = 0, dy = 0) => {
    const p = ctx.project(v);
    return `<div class="tag3d" style="left:${p.x + dx}px;top:${p.y + dy}px">${pill(html, cls)}</div>`;
  };
  const hud = (l, r) =>
    `<div class="hud" style="left:10px;top:10px">${l}</div><div class="hud" style="right:10px;top:10px">${r}</div>`;
  const tagCalled = (cw) => tag(cw.clone(), `<b>×2</b>`, "gold", -44, 30);
  // round 2: the ring's turn is drawn on every play frame, so the moving target reads at a glance
  const spinArrow = (col = "#ffffff") => {
    const c = ctx.project(w.board.localToWorld(w.carousel.position.clone()));
    const r = Math.max(56, W * 0.19);
    const ry = r * 0.42;
    const y0 = c.y - 2;
    const arc = `M${c.x - r} ${y0} A ${r} ${ry} 0 0 1 ${c.x + r} ${y0}`;
    const head = `M${c.x + r} ${y0 + 1} l-11 -7 M${c.x + r} ${y0 + 1} l5 -12`;
    return `<svg class="gesture" style="left:0;top:0;overflow:visible" width="1" height="1"><path d="${arc}" fill="none" stroke="#2a0710" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="${head}" stroke="#2a0710" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="${arc}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><path d="${head}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
  };

  const H = ctx.H;
  const W = ctx.W;

  if (frame === "start") {
    carouselAngle = 0.2;
    const cw = cupWorld();
    w.ball.position.set(0.05, laneY(-3.0) + 0.11, -3.0);
    restAt(8);
    // round 2: the swipe starts on the ball itself
    const bp = ctx.project(w.ball.position.clone());
    const g = gesture(
      [
        [bp.x, bp.y],
        [W * 0.5, H * 0.7],
        [W * 0.4, H * 0.56],
      ],
      { curve: `M${bp.x} ${bp.y} Q ${W * 0.6} ${H * 0.68} ${W * 0.4} ${H * 0.56}` },
    );
    out.world =
      hud(pill(`Ball <b>1</b> of 9`), pill(`Called <b class="gd">40 ×2</b>`)) +
      tagCalled(cw) +
      spinArrow() +
      g +
      `<div class="coach" style="left:50%;transform:translateX(-50%);top:${H * 0.47}px;width:${Math.min(300, W - 40)}px">Swipe up the lane<small>Curve your swipe to spin the ball. Faster is further.</small></div>`;
    out.controls = controls(0, "Swipe in the lane: curve for spin, speed for power");
    out.header = { score: 0, frac: 1 };
  } else if (frame === "play1" || ["easy", "normal", "hard", "expert"].includes(frame)) {
    carouselAngle = lv === "easy" ? 0.4 : 1.1;
    const cw = cupWorld();
    const pts = shotA(w)(cw);
    const u = 0.47;
    place(u, pts);
    showTrail(pts, 0.04, u - 0.01, 0.03);
    restAt(5);
    // the speed lane under the ball flares
    w.speed[0].strip.material.opacity = 1;
    w.speed[0].strip.material.color.set("#9ff6ff");
    const flare = w.speed[0];
    if (lv === "hard") {
      w.speed[1].strip.material.opacity = 0.12;
    }
    if (lv === "easy") {
      showArc(pts, u, 0.66);
      w.arc.material.opacity = 0.9;
    }
    if (lv === "expert") {
      w.ring2.rotation.z = -0.7;
    }
    const ballP = w.ball.position.clone();
    let extra = "";
    if (lv === "hard") {
      const c = w.boardToWorld(0, 1.98, 0.1);
      const p = ctx.project(c);
      extra += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${p.x - 46} ${p.y - 18} A 50 40 0 0 1 ${p.x + 46} ${p.y - 18}" fill="none" stroke="#ff8a5a" stroke-width="4" stroke-linecap="round"/><path d="M${p.x + 46} ${p.y - 18} l-12 -3 M${p.x + 46} ${p.y - 18} l-3 -12" stroke="#ff8a5a" stroke-width="4" stroke-linecap="round"/></svg>`;
      extra += tag(
        c.clone().add(new THREE.Vector3(0.45, -0.5, 0)),
        `<span style="color:#ff9a6a">Reverses</span>`,
        "",
        34,
        14,
      );
    }
    if (lv === "expert") {
      extra += tag(w.pin.position.clone().add(new THREE.Vector3(0, 0.25, 0)), `Pin`, "", 0, 0);
      extra += tag(w.boardToWorld(0.55, 3.0, 0.3), `<span style="color:#ff9a6a">Dead panel</span>`);
    }
    out.world =
      hud(pill(`Ball <b>4</b> of 9`), pill(`Called <b class="gd">40 ×2</b>`)) +
      tag(ballP.clone().add(new THREE.Vector3(-0.15, 0.25, 0)), `<span class="cy">Boost</span>`) +
      tagCalled(cw) +
      (lv === "hard" ? "" : spinArrow()) +
      extra;
    out.controls = controls(
      3,
      lv === "easy"
        ? "Aim guide on: the dotted line shows your curve"
        : "Curve left, hits the speed lane, ring turning",
      [1, 1, 0],
    );
    out.header = { score: 58, frac: 0.7 };
  } else if (frame === "play2") {
    carouselAngle = 2.0;
    cupWorld();
    const pts = shotB(w);
    const u = 0.9;
    place(u, pts);
    showArc(pts, 0.42, 0.985);
    restAt(3);
    const bank = w.boardToWorld(0.25, 3.05, 0.25);
    const pocket = w.boardToWorld(0.66, 2.62, 0.1);
    const fx = glowSprite("#ffffff", 0.5, 0.8);
    out.world =
      hud(pill(`Ball <b>7</b> of 9`), pill(`Streak <b class="cy">3</b>`)) +
      tag(bank.clone().add(new THREE.Vector3(-0.1, 0.2, 0)), `<span class="cy">Bank +5</span>`) +
      tag(pocket.clone().add(new THREE.Vector3(-0.05, 0.35, 0)), `<b>+100</b>`, "gold");
    out.controls = controls(6, "Bank off the cushion to reach the 100s", [1, 1, 0, 1, 1, 1]);
    out.header = { score: 121, frac: 0.42 };
  } else if (frame === "win") {
    carouselAngle = 2.6;
    const cw = cupWorld();
    w.ball.position.copy(cw).add(new THREE.Vector3(0, 0.08, 0.04));
    restAt(0);
    w.confetti.visible = true;
    w.tickets.visible = true;
    w.tickets.position.set(-0.85, 0.7, -0.4);
    w.tickets.rotation.set(-0.9, 0.3, 0.6);
    w.lips.forEach((l) => (l.material.emissive = new THREE.Color("#a87a18")));
    w.bulbs.forEach(({ b, s }) => {
      b.material.emissiveIntensity = 4;
      s.material.opacity = 0.95;
    });
    w.calledGlow.scale.set(1.2, 1.2, 1);
    ctx.renderer.toneMappingExposure = 1.2;
    out.edge = "win";
    out.world =
      `<div class="finish win" style="top:${H * 0.6}px"><div class="big">All nine in!</div><div class="small">Called cup to finish: 3 called, 2 banks</div></div>` +
      tag(cw.clone().add(new THREE.Vector3(0, 0.3, 0)), `<b>+80</b>`, "gold");
    out.controls = controls(9, "Round over", [1, 1, 1, 1, 1, 1, 1, 1, 1]);
    out.header = { score: 196, frac: 0.12, seconds: 7 };
  } else if (frame === "loss") {
    carouselAngle = 1.4;
    cupWorld();
    w.calledGlow.visible = false;
    w.ball.position.set(0.5, laneY(-0.4) + 0.06, -0.4);
    restAt(0);
    w.bulbs.forEach(({ b, s }) => {
      b.material.emissiveIntensity = 0.25;
      s.material.opacity = 0.08;
    });
    w.speed.forEach((s) => (s.strip.material.opacity = 0.08));
    ctx.renderer.toneMappingExposure = 0.62;
    out.edge = "loss";
    out.world = `<div class="finish loss" style="top:${H * 0.6}px"><div class="big">Gutter ball</div><div class="small">Time’s up: 5 of 9 scored</div></div>`;
    out.controls = controls(9, "Round over", [1, 0, 1, 0, 1, 0, 0, 1, 1]);
    out.header = { score: 64, frac: 0, seconds: 0 };
  } else if (frame === "reveal") {
    carouselAngle = 2.6;
    const cw = cupWorld();
    w.calledGlow.visible = false;
    w.ball.position.copy(cw).add(new THREE.Vector3(0, 0.08, 0.04));
    restAt(0);
    camera.position.set(0, 2.3, 0.6);
    camera.lookAt(0, 2.0, -6.6);
    out.world = `<div class="hud" style="left:12px;bottom:${tall ? 84 : 70}px">${pill(`<b>3</b> called cups`)}${pill(`<b>2</b> banks`)}${pill(`<b>7</b> in a row`)}</div>`;
    out.reveal = {
      score: 184,
      line: "8 of 9 scored",
      outcome: "Supercharged",
      sub: "Practice, Normal",
    };
  } else if (frame === "clip") {
    // 0–3.2 s: curved roll into the called cup. 3.4–7 s: bank shot into a 100. Ring turns throughout.
    carouselAngle = 0.5 + t * 0.55;
    const cw = cupWorld();
    const ease = (x) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };
    let html = "";
    let score = 58;
    if (t < 3.3) {
      restAt(5);
      if (t < 0.55) {
        w.ball.position.set(0.28, laneY(0.2) + 0.11, 0.2);
        const k = t / 0.55;
        const sx = W * 0.6;
        const sy = H * 0.95;
        const ex = W * (0.6 - 0.1 * k);
        const ey = H * (0.95 - 0.3 * k);
        html += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${sx} ${sy} Q ${W * 0.65} ${H * 0.8} ${ex} ${ey}" fill="none" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="${ex}" cy="${ey}" r="20" fill="rgba(238,242,255,0.18)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${ex}" cy="${ey}" r="8" fill="#EEF2FF"/></svg>`;
      } else {
        const u = Math.min(1, ease((t - 0.55) / 2.4));
        const pts = shotA(w)(cw);
        place(u, pts);
        if (u > 0.05) showTrail(pts, Math.max(0, u - 0.25), u - 0.005, 0.03);
        const onSpeed = u > 0.25 && u < 0.5;
        w.speed[0].strip.material.color.set(onSpeed ? "#c8fbff" : "#3fe8ff");
        if (onSpeed)
          html += tag(
            w.ball.position.clone().add(new THREE.Vector3(-0.1, 0.25, 0)),
            `<span class="cy">Boost</span>`,
          );
        if (t > 2.95) {
          html += tag(cw.clone().add(new THREE.Vector3(0, 0.35, 0)), `<b>+80</b>`, "gold");
          score = 76;
          w.lips.forEach((l) => (l.material.emissive = new THREE.Color("#5a4010")));
        }
      }
    } else {
      restAt(4);
      score = 76;
      const pts = shotB(w);
      if (t < 3.9) {
        w.ball.position.copy(pts[0]);
        const k = (t - 3.3) / 0.6;
        const sx = W * 0.42;
        const sy = H * 0.95;
        const ex = W * (0.42 + 0.06 * k);
        const ey = H * (0.95 - 0.36 * k);
        html += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${sx} ${sy} L ${ex} ${ey}" fill="none" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="${ex}" cy="${ey}" r="20" fill="rgba(238,242,255,0.18)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${ex}" cy="${ey}" r="8" fill="#EEF2FF"/></svg>`;
      } else {
        const u = Math.min(1, ease((t - 3.9) / 2.6));
        place(u, pts);
        if (u > 0.03) showTrail(pts, Math.max(0, u - 0.2), u - 0.005, 0.03);
        if (u > 0.72)
          html += tag(
            w.boardToWorld(0.25, 3.05, 0.25).add(new THREE.Vector3(-0.1, 0.2, 0)),
            `<span class="cy">Bank +5</span>`,
          );
        if (u >= 0.999) {
          html += tag(
            w.boardToWorld(0.66, 2.62, 0.1).add(new THREE.Vector3(-0.05, 0.35, 0)),
            `<b>+100</b>`,
            "gold",
          );
          score = 104;
        }
      }
    }
    out.world =
      hud(pill(`Ball <b>${t < 3.3 ? 4 : 5}</b> of 9`), pill(`Called <b class="gd">40 ×2</b>`)) +
      html;
    out.controls = controls(
      t < 3.3 ? 3 : 4,
      "Swipe in the lane: curve for spin, speed for power",
      [1, 1, 0, 1],
    );
    out.header = { score, frac: 0.7 - t * 0.012 };
  }
  if (["easy", "normal", "hard", "expert"].includes(frame)) {
    out.header.sub = `Practice, ${ctx.level}`;
  }
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;
