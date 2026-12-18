// Flightpath (bullseye): 3D archery at golden hour. Gallery scene only.
import * as THREE from "three";
import {
  canvasTex,
  glowSprite,
  glowTex,
  std,
  phys,
  brass,
  gold,
  pill,
  rng,
  woodTex,
} from "../kit.js";

const TARGET_Z = -18;
const TARGET_Y = 1.35;
const FACE_R = 0.9;
const CAM = new THREE.Vector3(0.16, 1.62, 0);

const game = {
  id: "bullseye",
  name: "Flightpath",
  family: "sports",
  familyName: "Sports",
  exposure: 1.0,
  envIntensity: 0.45,
  oneLine:
    "Archery at golden hour. Pull back to draw: more draw is more power and more sway. Keep still to steady your breath for a moment, then let go. Wind shows on the flags, targets move on later ends, and a small hoop in front of the boss pays a bonus through-and-hit. The arrow’s flight path stays as a gold trace.",
  motif:
    '<path fill-rule="evenodd" d="M2.5 13.5A8 8 0 1 0 18.5 13.5A8 8 0 1 0 2.5 13.5ZM5.5 13.5A5 5 0 1 0 15.5 13.5A5 5 0 1 0 5.5 13.5Z"/><path d="M8.2 13.5A2.3 2.3 0 1 0 12.8 13.5A2.3 2.3 0 1 0 8.2 13.5Z"/><path d="M10.2 12.6L19.6 3.2L20.8 4.4L11.4 13.8Z"/><path d="M18.4 2.2L22.2 1.8L21.8 5.6L20.4 4.2L19.8 3.6Z"/>',
  round2:
    "Round 2: the grass foreground becomes a lit timber shooting deck with warm edge lights, lane bollards, pools of light and a festoon of bulbs. The breath hold now dims the range to a spotlight with a thick cyan ring and a countdown, and the arrow in flight is shown big from a chase camera.",
  captions: {
    start:
      "Over the shoulder on the lit shooting deck. The coach shows the one control: pull back to draw, keep still to steady, let go to shoot.",
    play1:
      "The breath hold, end 2: the range dims to a spotlight on the sight, a thick cyan ring fills round the pin and counts down what breath is left. The sway loop calms inside it.",
    play2:
      "A chase camera catches the arrow in flight, big and close, its gold trace running back to the bow and the lit hoop waiting ahead.",
    win: "Last arrow in the inner ten: the face lights gold and sparks fly from the X. In-world win.",
    loss: "Last arrow caught by a gust and buried in the grass past the boss: the lane lights fade and the range dims under a red edge. In-world loss.",
    reveal:
      "Reveal B: score strip on top, the target with all twelve arrows as the stage, pills for inner tens and hoops.",
    easy: "Easy: no wind (flags hang still), the target stands still, breath lasts 2.5 s (the ring shows 1.6 s left) and the sway is small.",
    normal:
      "Normal: steady wind shown on the flags, a hoop on ends 3 and 4, the target slides on end 4.",
    hard: "Hard: the wind changes between arrows (the flags swing), targets slide on ends 3 and 4, breath lasts 1.5 s.",
    expert:
      "Expert: gusts mid-flight (a streamer shows them), the target slides and bobs, end 4 shoots from further back, breath lasts 1 s with a heartbeat in the sway.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 104 : 92),
};

// ---- textures ----
function faceTex() {
  return canvasTex(1024, 1024, (g, w) => {
    const c = w / 2;
    const cols = [
      "#f4f1ea",
      "#f4f1ea",
      "#14161c",
      "#14161c",
      "#2d7fd8",
      "#2d7fd8",
      "#e0303a",
      "#e0303a",
      "#f6c838",
      "#f6c838",
    ];
    for (let i = 0; i < 10; i++) {
      const r = (c - 6) * (1 - i / 10);
      g.fillStyle = cols[i];
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = i === 2 || i === 3 ? "#f4f1ea" : "#14161c";
      g.globalAlpha = 0.55;
      g.stroke();
      g.globalAlpha = 1;
    }
    // X ring
    g.lineWidth = 2;
    g.strokeStyle = "#14161c";
    g.beginPath();
    g.arc(c, c, (c - 6) * 0.05, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(c - 6, c);
    g.lineTo(c + 6, c);
    g.moveTo(c, c - 6);
    g.lineTo(c, c + 6);
    g.stroke();
  });
}

function strawTex() {
  const r = rng(5);
  return canvasTex(512, 512, (g) => {
    g.fillStyle = "#c9a45a";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const a = r() * Math.PI;
      const l = 6 + r() * 22;
      g.strokeStyle = r() < 0.5 ? "#8c6a2c" : "#e8c983";
      g.globalAlpha = 0.35 + r() * 0.4;
      g.lineWidth = 1 + r() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

function grassTex() {
  const r = rng(9);
  const t = canvasTex(
    512,
    512,
    (g) => {
      for (let y = 0; y < 512; y += 64) {
        g.fillStyle = (y / 64) % 2 ? "#4f7a2a" : "#5c8a30";
        g.fillRect(0, y, 512, 64);
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(30,50,10,0.25)" : "rgba(180,200,90,0.18)";
        g.fillRect(r() * 512, r() * 512, 1.5, 3 + r() * 4);
      }
    },
    { repeat: [24, 60] },
  );
  return t;
}

function skyTex() {
  return canvasTex(64, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#2a2d5c");
    gr.addColorStop(0.32, "#7c5a86");
    gr.addColorStop(0.47, "#f19a5a");
    gr.addColorStop(0.52, "#ffd38a");
    gr.addColorStop(0.56, "#f6b56a");
    gr.addColorStop(1, "#3a2a24");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 512);
  });
}

function pennantGeo(len = 0.9, hgt = 0.5, bend = 0.3) {
  const geo = new THREE.PlaneGeometry(len, hgt, 12, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + len / 2; // 0..len
    const y = p.getY(i);
    const k = x / len;
    p.setY(i, y * (1 - k * 0.92));
    p.setZ(i, Math.sin(k * 5.2) * 0.07 * k + bend * k * k * 0.25);
    p.setX(i, x);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeArrow(fletch = "#e0303a") {
  const a = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.78, 8),
    std("#2a2c33", 0.35, 0.6),
  );
  shaft.rotation.x = Math.PI / 2;
  a.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 8), brass());
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.41;
  a.add(tip);
  const fm = new THREE.MeshStandardMaterial({
    color: fletch,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const fw = new THREE.MeshStandardMaterial({
    color: "#f4f1ea",
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const vane = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.04), i === 0 ? fm : fw);
    vane.position.z = 0.32;
    vane.rotation.y = Math.PI / 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 3) * Math.PI * 2;
    vane.position.y = 0.022;
    pivot.add(vane);
    pivot.position.z = 0;
    a.add(pivot);
  }
  const nock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.025, 8),
    std("#f6c838", 0.4),
  );
  nock.rotation.x = Math.PI / 2;
  nock.position.z = 0.395;
  a.add(nock);
  a.traverse((m) => m.isMesh && (m.castShadow = true));
  return a; // points along -Z
}

async function setup(ctx) {
  const { scene } = ctx;
  const r = rng(12);
  scene.fog = new THREE.Fog("#e8a46a", 40, 260);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.MeshBasicMaterial({
      map: skyTex(),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  scene.add(sky);
  const sunGlow = glowSprite("#ffd28a", 120, 0.65);
  sunGlow.material.fog = false;
  sunGlow.position.set(-34, 10, -240);
  scene.add(sunGlow);

  const hemi = new THREE.HemisphereLight("#ffd7a8", "#3a4a20", 0.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffc88a", 3.2);
  sun.position.set(9, 7, 8);
  sun.target.position.set(0, 0, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 50;
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight("#ff9a5a", 1.4);
  rim.position.set(-20, 4, -60);
  scene.add(rim);

  // ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 300),
    std("#ffffff", 0.95, 0, { map: grassTex() }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -100;
  ground.receiveShadow = true;
  scene.add(ground);

  // shooting line and distance lines
  const lineM = std("#f4f1ea", 0.8);
  for (const z of [-1.2, -6, -12]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(7, z === -1.2 ? 0.06 : 0.04), lineM);
    l.rotation.x = -Math.PI / 2;
    l.position.set(0, 0.006, z);
    l.receiveShadow = true;
    scene.add(l);
  }

  // round 2: the lit lane. A timber shooting deck runs from the line towards the boss, with
  // warm strip lights along its edges, lane bollards and pools of light on the grass beyond,
  // and a festoon of bulbs strung across the range.
  const deckTex = canvasTex(512, 1024, (g) => {
    const rr = rng(31);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const x0 = (i * 512) / n;
      const tone = 0.86 + rr() * 0.22;
      g.fillStyle = `rgb(${Math.round(150 * tone)},${Math.round(98 * tone)},${Math.round(56 * tone)})`;
      g.fillRect(x0, 0, 512 / n, 1024);
      for (let k = 0; k < 18; k++) {
        g.strokeStyle = "#4a2a12";
        g.globalAlpha = 0.08 + rr() * 0.14;
        g.lineWidth = 0.8 + rr() * 1.6;
        const xx = x0 + 4 + rr() * (512 / n - 8);
        g.beginPath();
        g.moveTo(xx, 0);
        for (let y = 0; y <= 1024; y += 32) g.lineTo(xx + Math.sin(y * 0.012 + k) * 2.4, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = "#24140a";
      g.fillRect(x0, 0, 3, 1024);
      // butt joints
      const j = rr() * 1024;
      g.fillRect(x0, j, 512 / n, 3);
      g.fillStyle = "#1a1008";
      g.beginPath();
      g.arc(x0 + 12, j + 14, 3, 0, Math.PI * 2);
      g.arc(x0 + 512 / n - 12, j + 14, 3, 0, Math.PI * 2);
      g.fill();
    }
  });
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;
  deckTex.repeat.set(1, 3);
  const DECK_X = 0.16;
  const DECK_W = 1.7;
  const DECK_Z0 = 0.6;
  const DECK_Z1 = -8.2;
  const deckLen = DECK_Z0 - DECK_Z1;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(DECK_W, 0.08, deckLen),
    phys("#ffffff", { map: deckTex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 }),
  );
  deck.position.set(DECK_X, 0.04, (DECK_Z0 + DECK_Z1) / 2);
  deck.receiveShadow = true;
  scene.add(deck);
  const stripM = new THREE.MeshBasicMaterial({ color: "#ffcf7a", toneMapped: false });
  const brassEdge = brass();
  for (const sx of [-1, 1]) {
    const x = DECK_X + (sx * DECK_W) / 2;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, deckLen), brassEdge);
    edge.position.set(x, 0.05, (DECK_Z0 + DECK_Z1) / 2);
    scene.add(edge);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, deckLen), stripM);
    strip.position.set(x - sx * 0.04, 0.095, (DECK_Z0 + DECK_Z1) / 2);
    scene.add(strip);
  }
  // the line itself: a gold inlay across the deck
  const lineInlay = new THREE.Mesh(
    new THREE.BoxGeometry(DECK_W, 0.012, 0.06),
    new THREE.MeshBasicMaterial({ color: "#ffd86a", toneMapped: false }),
  );
  lineInlay.position.set(DECK_X, 0.085, -1.2);
  scene.add(lineInlay);
  const deckEnd = new THREE.Mesh(new THREE.BoxGeometry(DECK_W + 0.1, 0.12, 0.08), brassEdge);
  deckEnd.position.set(DECK_X, 0.06, DECK_Z1);
  scene.add(deckEnd);
  // warm pools: flat additive glows on the deck and the grass
  const poolTex = glowTex("rgba(255,200,120,1)", "rgba(255,200,120,0)");
  const pools = [];
  const poolAt = (x, z, size, op) => {
    const m = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
    pl.rotation.x = -Math.PI / 2;
    pl.position.set(x, z > DECK_Z1 ? 0.09 : 0.012, z);
    scene.add(pl);
    pools.push(pl);
  };
  // bollards down both sides of the lane, from the deck to the boss
  const bollM = std("#20232c", 0.35, 0.8);
  const capM = new THREE.MeshBasicMaterial({ color: "#ffe2a8", toneMapped: false });
  const lamps = [];
  for (let i = 0; i < 7; i++) {
    const z = -3 - i * 2.2;
    for (const sx of [-1, 1]) {
      const x = DECK_X + sx * (z > DECK_Z1 ? DECK_W / 2 + 0.2 : 1.05 + i * 0.06);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 12), bollM);
      b.position.set(x, 0.16, z);
      b.castShadow = true;
      scene.add(b);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12), capM);
      cap.position.set(x, 0.33, z);
      scene.add(cap);
      const gl = glowSprite("#ffc56a", 0.55, 0.85);
      gl.position.set(x, 0.34, z);
      scene.add(gl);
      lamps.push(gl);
      poolAt(x - sx * 0.25, z, 1.5, 0.32);
    }
  }
  poolAt(DECK_X, -2.4, 2.6, 0.22);
  poolAt(DECK_X, -5.6, 2.6, 0.18);
  poolAt(0, TARGET_Z + 1.4, 3.2, 0.3);
  const lampLight = new THREE.PointLight("#ffb866", 6, 9, 1.6);
  lampLight.position.set(DECK_X, 1.4, -4);
  scene.add(lampLight);
  // festoon of bulbs across the range, sagging between two poles
  const festoon = new THREE.Group();
  scene.add(festoon);
  const fz = -9.5;
  const fx0 = -2.1;
  const fx1 = 2.5;
  const fPts = [];
  for (let k = 0; k <= 30; k++) {
    const u = k / 30;
    fPts.push(new THREE.Vector3(fx0 + (fx1 - fx0) * u, 2.95 - Math.sin(u * Math.PI) * 0.42, fz));
  }
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fPts), 60, 0.008, 5),
    std("#14161c", 0.6),
  );
  festoon.add(cable);
  const bulbM = new THREE.MeshBasicMaterial({ color: "#fff0c8", toneMapped: false });
  for (let k = 1; k < 30; k += 2) {
    const p = fPts[k];
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), bulbM);
    bulb.position.set(p.x, p.y - 0.06, p.z);
    festoon.add(bulb);
    const g = glowSprite("#ffbf5a", 0.42, 0.75);
    g.position.copy(bulb.position);
    festoon.add(g);
  }
  for (const x of [fx0, fx1]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 3.0, 8),
      std("#2a2c33", 0.4, 0.6),
    );
    pole.position.set(x, 1.5, fz);
    pole.castShadow = true;
    festoon.add(pole);
  }

  // tree line and hills
  const treeM = std("#24381c", 0.9);
  const treeM2 = std("#2f4622", 0.9);
  for (let i = 0; i < 70; i++) {
    const x = -80 + i * 2.4 + (r() - 0.5) * 1.2;
    const z = -95 - r() * 14;
    const tall = r() < 0.35;
    const h = tall ? 16 + r() * 8 : 9 + r() * 6;
    const t = new THREE.Mesh(
      tall
        ? new THREE.ConeGeometry(2.2 + r(), h, 7)
        : new THREE.IcosahedronGeometry(4.5 + r() * 2.5, 1),
      r() < 0.5 ? treeM : treeM2,
    );
    t.position.set(x, tall ? h / 2 : 4 + r() * 3, z);
    t.scale.y = tall ? 1 : 1.2;
    scene.add(t);
  }
  const hill = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 12), std("#5a5a3a", 1));
  hill.scale.set(2.6, 0.22, 1);
  hill.position.set(30, -4, -140);
  scene.add(hill);

  // a ground quiver at the line, bottom left, with a spare arrow or three
  const gq = new THREE.Group();
  gq.position.set(-0.62, 0, -2.2);
  gq.rotation.y = 0.4;
  scene.add(gq);
  const gqTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.5, 20),
    phys("#6a3a1c", { roughness: 0.55, clearcoat: 0.6 }),
  );
  gqTube.position.y = 0.45;
  gqTube.rotation.z = 0.25;
  gqTube.castShadow = true;
  gq.add(gqTube);
  const gqStake = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.7, 6),
    std("#20232c", 0.3, 0.8),
  );
  gqStake.position.set(0.05, 0.3, 0);
  gq.add(gqStake);
  for (let i = 0; i < 3; i++) {
    const a = makeArrow(["#e0303a", "#2d7fd8", "#f6c838"][i]);
    a.rotation.set(Math.PI / 2, 0, 0);
    a.rotateZ(0.0);
    a.position.set(-0.07 + i * 0.03, 0.9, (i - 1) * 0.02);
    a.rotation.set(-Math.PI / 2 + 0.05 * (i - 1), 0, 0.25);
    gq.add(a);
  }
  // bunting along the left of the range (a nod to the old darts stall)
  const bunt = new THREE.Group();
  const cols = ["#e0303a", "#f6c838", "#2d7fd8", "#f4f1ea"];
  for (let i = 0; i < 26; i++) {
    const z = -2 - i * 0.75;
    const y = 2.4 - Math.sin(((i % 6) / 6) * Math.PI) * 0.25;
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 3), std(cols[i % 4], 0.7));
    tri.rotation.x = Math.PI;
    tri.position.set(-3.2, y - 0.13, z);
    bunt.add(tri);
  }
  scene.add(bunt);
  for (const z of [-2, -11, -20.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.5, 8), std("#e7dcc6", 0.6));
    p.position.set(-3.2, 1.25, z);
    p.castShadow = true;
    scene.add(p);
  }

  // wind flags on poles
  const flags = [];
  const flagM = new THREE.MeshStandardMaterial({
    color: "#ff7a2a",
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  for (const [x, z] of [
    [2.6, -5],
    [2.9, -11],
    [-2.7, -14.5],
    [3.1, -21],
  ]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.035, 2.4, 8),
      std("#f4f1ea", 0.5, 0.3),
    );
    pole.position.set(x, 1.2, z);
    pole.castShadow = true;
    scene.add(pole);
    const holder = new THREE.Group();
    holder.position.set(x, 2.25, z);
    scene.add(holder);
    const f = new THREE.Mesh(pennantGeo(), flagM);
    f.castShadow = true;
    holder.add(f);
    flags.push({ holder, f, x, z });
  }
  // windsock on the right
  const sockG = new THREE.Group();
  sockG.position.set(4.6, 3.4, -9);
  scene.add(sockG);
  const sockPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 3.4, 8),
    std("#f4f1ea", 0.5),
  );
  sockPole.position.set(4.6, 1.7, -9);
  scene.add(sockPole);
  const sockTex = canvasTex(64, 256, (g) => {
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "#f4f1ea" : "#ff5a2a";
      g.fillRect(0, i * 51.2, 64, 51.2);
    }
  });
  const sock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.22, 1.1, 16, 1, true),
    new THREE.MeshStandardMaterial({ map: sockTex, side: THREE.DoubleSide, roughness: 0.8 }),
  );
  sock.position.y = 0.55;
  const sockPivot = new THREE.Group();
  sockPivot.add(sock);
  sockG.add(sockPivot);
  // expert streamer near the target
  const streamer = new THREE.Mesh(
    pennantGeo(1.6, 0.12, 1.2),
    new THREE.MeshStandardMaterial({
      color: "#f6c838",
      side: THREE.DoubleSide,
      emissive: "#3a2a00",
    }),
  );
  const streamerHolder = new THREE.Group();
  streamerHolder.position.set(-1.6, 3.2, -16);
  streamerHolder.add(streamer);
  const streamerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.03, 3.2, 8),
    std("#f4f1ea", 0.5),
  );
  streamerPole.position.set(-1.6, 1.6, -16);
  scene.add(streamerHolder, streamerPole);

  // target: an A-frame stand, the straw boss, the face
  const target = new THREE.Group();
  scene.add(target);
  const boss = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 0.42, 48),
    std("#ffffff", 0.95, 0, { map: strawTex() }),
  );
  boss.rotation.x = Math.PI / 2;
  boss.castShadow = true;
  boss.receiveShadow = true;
  target.add(boss);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(FACE_R, 96),
    std("#ffffff", 0.75, 0, { map: faceTex() }),
  );
  face.position.z = 0.212;
  face.receiveShadow = true;
  target.add(face);
  const faceGlow = new THREE.Mesh(
    new THREE.RingGeometry(FACE_R * 0.18, FACE_R * 0.22, 64),
    new THREE.MeshBasicMaterial({
      color: "#ffd86a",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  faceGlow.position.z = 0.216;
  target.add(faceGlow);
  const woodM = std("#ffffff", 0.7, 0, { map: woodTex("#8a5a2e", "#4a2e14", 4) });
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 0.1), woodM);
    leg.position.set(sx * 0.75, -0.2, -0.35);
    leg.rotation.z = sx * 0.18;
    leg.rotation.x = 0.25;
    leg.castShadow = true;
    target.add(leg);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), woodM);
  back.position.set(0, -0.15, -1.0);
  back.rotation.x = -0.45;
  back.castShadow = true;
  target.add(back);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.3), woodM);
  shelf.position.set(0, -1.08, 0.05);
  shelf.castShadow = true;
  target.add(shelf);
  const numberPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.22),
    new THREE.MeshStandardMaterial({
      map: canvasTex(128, 72, (g) => {
        g.fillStyle = "#f4f1ea";
        g.fillRect(0, 0, 128, 72);
        g.fillStyle = "#14161c";
        g.font = "900 56px Archivo";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("3", 64, 40);
      }),
    }),
  );
  numberPlate.position.set(0, 1.2, 0.1);
  target.add(numberPlate);

  // rail for moving targets (later ends)
  const rail = new THREE.Group();
  scene.add(rail);
  const railBeam = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 0.25), std("#3a3f4a", 0.4, 0.8));
  railBeam.position.set(0, 0.06, TARGET_Z);
  railBeam.receiveShadow = true;
  rail.add(railBeam);
  for (const sx of [-3.5, 3.5]) {
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.4), std("#f6c838", 0.5));
    stop.position.set(sx, 0.2, TARGET_Z);
    rail.add(stop);
  }

  // the hoop
  const hoop = new THREE.Group();
  scene.add(hoop);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 16, 64), gold());
  ring.castShadow = true;
  hoop.add(ring);
  const hoopPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 1.7, 8),
    std("#e7dcc6", 0.5),
  );
  hoopPole.position.y = -0.24 - 0.85;
  hoopPole.castShadow = true;
  hoop.add(hoopPole);
  const hoopGlow = glowSprite("#ffd36a", 0.9, 0.0);
  hoop.add(hoopGlow);

  // the bow (in front of the camera, left hand at full stretch)
  const bow = new THREE.Group();
  scene.add(bow);
  const riserM = phys("#1d2030", {
    roughness: 0.25,
    metalness: 0.7,
    clearcoat: 1,
    clearcoatRoughness: 0.15,
  });
  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.05), riserM);
  bow.add(riser);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.08, 6, 12), std("#5a3216", 0.6));
  grip.position.set(0.005, -0.06, 0.01);
  bow.add(grip);
  const limbM = phys("#14161c", { roughness: 0.3, clearcoat: 1 });
  const limbs = [];
  for (const sy of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, sy * 0.2, 0),
      new THREE.Vector3(0, sy * 0.5, 0.04),
      new THREE.Vector3(0, sy * 0.78, 0.0),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.018, 8), limbM);
    bow.add(limb);
    limbs.push(limb);
  }
  const sightBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.01, 0.01), brass());
  sightBar.position.set(-0.055, 0.12, 0);
  bow.add(sightBar);
  const stab = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8),
    std("#20232c", 0.3, 0.8),
  );
  stab.rotation.x = Math.PI / 2;
  stab.position.set(0, -0.12, -0.27);
  bow.add(stab);
  const stabEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 12), brass());
  stabEnd.rotation.x = Math.PI / 2;
  stabEnd.position.set(0, -0.12, -0.52);
  bow.add(stabEnd);
  const pin = new THREE.Group();
  scene.add(pin);
  const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0012, 8, 24), brass());
  pin.add(pinRing);
  const pinDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0016, 8, 6),
    new THREE.MeshBasicMaterial({ color: "#7dff6a", toneMapped: false }),
  );
  pin.add(pinDot);
  const nocked = makeArrow();
  scene.add(nocked);

  // arrows: one in flight and up to twelve in the face / ground
  const flying = makeArrow();
  scene.add(flying);
  const flyGlow = glowSprite("#ffd36a", 0.16, 0.8);
  flyGlow.position.z = -0.42;
  flyGlow.visible = false;
  flying.add(flyGlow);
  const stuck = [];
  for (let i = 0; i < 12; i++) {
    const a = makeArrow(["#e0303a", "#2d7fd8", "#f6c838"][i % 3]);
    a.visible = false;
    target.add(a);
    stuck.push(a);
  }
  const grounded = makeArrow();
  grounded.visible = false;
  scene.add(grounded);
  const traceM = new THREE.MeshBasicMaterial({
    color: "#ffcf5a",
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
  });
  const trace = new THREE.Mesh(new THREE.BufferGeometry(), traceM);
  scene.add(trace);
  const sparks = new THREE.Group();
  const sr = rng(77);
  for (let i = 0; i < 40; i++) {
    const s = glowSprite(i % 3 ? "#ffd36a" : "#ffffff", 0.08 + sr() * 0.14, 0.9);
    const a = sr() * Math.PI * 2;
    const d = 0.1 + sr() * 0.7;
    s.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.3 + sr() * 0.3);
    sparks.add(s);
  }
  sparks.visible = false;
  target.add(sparks);

  return {
    target,
    face,
    faceGlow,
    hoop,
    hoopGlow,
    rail,
    flags,
    sockPivot,
    streamerHolder,
    streamer,
    bow,
    limbs,
    pin,
    nocked,
    flying,
    flyGlow,
    stuck,
    grounded,
    trace,
    sparks,
    sun,
    hemi,
    lamps,
    pools,
    lampLight,
  };
}

// ---- helpers ----
const T_CENTRE = () => new THREE.Vector3(0, TARGET_Y, TARGET_Z);

function setWind(w, dir, strength) {
  // dir: -1 left, 1 right (as seen from the line); strength 0..1
  for (const f of w.flags) {
    f.holder.rotation.set(0, dir > 0 ? 0 : Math.PI, 0);
    f.holder.rotation.z = (dir > 0 ? -1 : 1) * 0;
    const droop = (1 - strength) * 1.35;
    f.f.rotation.set(0, 0, -droop);
    f.f.position.set(0, 0, 0);
  }
  w.sockPivot.rotation.set(0, 0, (dir > 0 ? -1 : 1) * (0.25 + strength * 1.25));
  if (dir < 0) w.sockPivot.rotation.z = 0.25 + strength * 1.25;
}

function aimCamera(ctx, w, opts = {}) {
  const { camera } = ctx;
  camera.fov = ctx.tall ? 30 : 28;
  camera.position.copy(CAM);
  const look = new THREE.Vector3(0, TARGET_Y - (ctx.tall ? 1.0 : 0.75), TARGET_Z);
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // place the bow and pin along the line from the eye to the aim point
  const aim = opts.aim || T_CENTRE();
  const dir = aim.clone().sub(CAM).normalize();
  const draw = opts.draw ?? 1;
  const sway = opts.sway || [0, 0];
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, dir).normalize();
  const pinPos = CAM.clone()
    .add(dir.clone().multiplyScalar(0.72))
    .add(right.clone().multiplyScalar(sway[0]))
    .add(up.clone().multiplyScalar(sway[1]));
  w.pin.position.copy(pinPos);
  w.pin.lookAt(CAM);
  const S = 0.3;
  const riserPos = pinPos
    .clone()
    .add(right.clone().multiplyScalar(0.055 * S + 0.05))
    .add(up.clone().multiplyScalar(-0.12 * S))
    .add(dir.clone().multiplyScalar(0.01));
  w.bow.scale.setScalar(S);
  w.nocked.scale.setScalar(S);
  w.bow.position.copy(riserPos);
  w.bow.lookAt(riserPos.clone().add(dir));
  w.bow.rotateY(Math.PI);
  w.bow.rotateZ(-0.12);
  w.bow.visible = opts.bow !== false;
  w.pin.visible = opts.bow !== false;
  // the nocked arrow: from near the cheek to just past the riser
  const tipBack = (0.04 + (1 - draw) * 0.25) * S;
  const nockPos = riserPos.clone().add(dir.clone().multiplyScalar((-0.39 + 0.04) * S + tipBack));
  w.nocked.position.copy(
    nockPos
      .clone()
      .add(right.clone().multiplyScalar(-0.006 * S))
      .add(up.clone().multiplyScalar(0.03 * S)),
  );
  w.nocked.lookAt(w.nocked.position.clone().sub(dir));
  w.nocked.rotateY(Math.PI);
  w.nocked.visible = opts.nocked !== false && opts.bow !== false;
  return { pinPos };
}

function flightCurve(from, to, lift = 0.5, sideways = 0) {
  const mid = from.clone().lerp(to, 0.5);
  mid.y += lift;
  mid.x += sideways;
  return new THREE.QuadraticBezierCurve3(from, mid, to);
}

function showTrace(w, curve, u0, u1, r = 0.012) {
  const pts = [];
  for (let k = 0; k <= 40; k++) pts.push(curve.getPoint(u0 + ((u1 - u0) * k) / 40));
  w.trace.geometry.dispose();
  w.trace.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, r, 6, false);
  w.trace.visible = true;
}

function placeFlying(w, curve, u) {
  const p = curve.getPoint(u);
  const tng = curve.getTangent(u);
  w.flying.position.copy(p);
  w.flying.lookAt(p.clone().sub(tng));
  w.flying.visible = true;
}

// arrows stuck in the face: [x, y] in face metres (0 = centre)
function stick(w, list) {
  w.stuck.forEach((a, i) => {
    const s = list[i];
    a.visible = !!s;
    if (!s) return;
    a.position.set(s[0], s[1], 0.212 + 0.36);
    a.rotation.set(0.04 * Math.sin(i * 2.1), 0.05 * Math.cos(i * 1.7), 0);
  });
}

function sayHit(ctx, v, html, cls = "") {
  const p = ctx.project(v);
  return `<div class="tag3d" style="left:${p.x}px;top:${p.y}px">${pill(html, cls)}</div>`;
}

function quiverSvg(used, total = 12) {
  let s = "";
  for (let i = 0; i < total; i++) {
    const x = 6 + i * 15 + Math.floor(i / 3) * 8;
    const done = i < used;
    const c = done ? "#3a4566" : "#EEF2FF";
    s += `<path d="M${x} 21 L${x} 5" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M${x - 3} 7 L${x} 2 L${x + 3} 7Z" fill="${c}"/><path d="M${x - 3} 22 L${x} 18 L${x + 3} 22" stroke="${done ? "#3a4566" : "#e0303a"}" stroke-width="2" fill="none"/>`;
  }
  const w = 6 + total * 15 + 24;
  return `<svg width="${w}" height="24" viewBox="0 0 ${w} 24">${s}</svg>`;
}

function meter(label, frac, colour) {
  return `<div style="display:flex;align-items:center;gap:8px"><span class="hint" style="width:48px;text-align:right">${label}</span><span style="display:block;width:104px;height:8px;border-radius:4px;background:#1E2640;overflow:hidden"><span style="display:block;height:8px;width:${Math.round(frac * 100)}%;background:${colour};border-radius:4px"></span></span></div>`;
}

function controls(used, draw, breath, hint) {
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:7px;width:100%">
    <div style="display:flex;align-items:center;gap:10px">${quiverSvg(used)}<span class="hint" style="white-space:nowrap"><b>${12 - used}</b> left</span></div>
    <div style="display:flex;gap:14px">${meter("Draw", draw, "#EEF2FF")}${meter("Breath", breath, "#22E4FF")}</div>
    ${hint ? `<div class="hint">${hint}</div>` : ""}</div>`;
}

function swayLoop(cx, cy, rad, breath = 0, heart = false) {
  // the pin's recent wander, a soft lissajous trail
  let d = "";
  for (let k = 0; k <= 80; k++) {
    const a = (k / 80) * Math.PI * 4;
    const rr =
      rad * (0.6 + 0.4 * Math.sin(a * 0.7)) * (heart ? 1 + 0.25 * Math.max(0, Math.sin(a * 3)) : 1);
    const x = cx + Math.cos(a * 1.0) * rr;
    const y = cy + Math.sin(a * 1.6) * rr * 0.8;
    d += `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="${d}" fill="none" stroke="rgba(125,255,106,0.7)" stroke-width="2"/></svg>`;
}

// round 2: the breath hold is the clearest thing on screen. The range dims to a spotlight on the
// sight, a thick cyan ring fills round the pin as the breath lasts, and a label counts it down.
function breathFocus(cx, cy, breath, secsLeft, opts = {}) {
  if (breath <= 0) return "";
  const R = opts.R || 50;
  const C = 2 * Math.PI * R;
  const dim = (0.3 + 0.4 * Math.min(1, breath * 1.4)).toFixed(2);
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r0 = R + 9;
    const r1 = R + 15;
    return `<path d="M${(cx + Math.cos(a) * r0).toFixed(1)} ${(cy + Math.sin(a) * r0).toFixed(1)}L${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}" stroke="rgba(34,228,255,0.55)" stroke-width="2" stroke-linecap="round"/>`;
  }).join("");
  const label =
    opts.label ?? `<span class="cy">Holding breath</span> <b>${secsLeft.toFixed(1)} s</b>`;
  return (
    `<div style="position:absolute;inset:0;z-index:4;pointer-events:none;background:radial-gradient(circle at ${cx}px ${cy}px, rgba(6,8,15,0) ${R + 18}px, rgba(6,8,15,${dim}) ${R + 150}px)"></div>` +
    `<svg class="gesture" style="left:0;top:0;filter:drop-shadow(0 0 6px rgba(34,228,255,0.75))" width="1" height="1">
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(6,8,15,0.7)" stroke-width="9"/>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#22E4FF" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * Math.min(1, breath)).toFixed(1)} 9999" transform="rotate(-90 ${cx} ${cy})"/>
      ${ticks}
    </svg>` +
    `<div class="tag3d" style="left:${cx}px;top:${cy + R + 30}px;z-index:8">${pill(label)}</div>`
  );
}

function hud(l, r) {
  return `<div class="hud" style="left:10px;top:10px">${l}</div><div class="hud" style="right:10px;top:10px">${r}</div>`;
}

const windPill = (dir, n, extra = "") => pill(`Wind <b>${dir < 0 ? "←" : "→"} ${n}</b>${extra}`);

async function pose(ctx, w, frame, t) {
  const lv = ["easy", "normal", "hard", "expert"].includes(frame) ? frame : "normal";
  const H = ctx.H;
  const W = ctx.W;
  // defaults
  w.target.position.set(0, TARGET_Y, TARGET_Z);
  w.rail.visible = false;
  w.hoop.visible = true;
  w.hoop.position.set(-0.45, TARGET_Y + 0.25, TARGET_Z + 4.5);
  w.hoopGlow.material.opacity = 0;
  w.trace.visible = false;
  w.flying.visible = false;
  w.flying.scale.set(1.4, 1.4, 1.1);
  w.flyGlow.visible = true;
  w.grounded.visible = false;
  w.sparks.visible = false;
  w.faceGlow.material.opacity = 0;
  w.streamerHolder.visible = false;
  ctx.renderer.toneMappingExposure = game.exposure;
  for (const l of w.lamps) l.material.opacity = 0.85;
  w.lampLight.intensity = 6;
  w.sun.intensity = 3.2;
  w.hemi.intensity = 0.75;
  setWind(w, -1, 0.6);
  stick(w, []);

  const out = { header: { score: 0, frac: 0.95 } };
  const centre = T_CENTRE();

  if (frame === "start") {
    aimCamera(ctx, w, { draw: 0.1, sway: [0.0, 0.0] });
    stick(w, []);
    const sx = W * 0.62;
    const sy = H * 0.6;
    out.world =
      hud(pill(`End <b>1</b> of 4`), windPill(-1, 2)) +
      `<svg class="gesture" style="left:0;top:0" width="1" height="1">
        <path d="M${sx} ${sy} L${sx} ${sy + H * 0.25}" stroke="rgba(6,8,15,0.6)" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 10"/>
        <path d="M${sx} ${sy} L${sx} ${sy + H * 0.25}" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>
        <path d="M${sx - 12} ${sy + H * 0.25 - 12} L${sx} ${sy + H * 0.25} L${sx + 12} ${sy + H * 0.25 - 12}" fill="none" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${sx}" cy="${sy}" r="22" fill="rgba(238,242,255,0.16)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${sx}" cy="${sy}" r="9" fill="#EEF2FF"/>
      </svg>` +
      `<div class="coach" style="left:50%;transform:translateX(-50%);top:${H * 0.33}px;width:${Math.min(310, W - 40)}px">Pull back to draw<small>More draw, more power and more sway. Keep still to steady your breath, then let go.</small></div>`;
    out.controls = controls(0, 0, 0, "Pull down anywhere, hold still, let go");
    out.header = { score: 0, frac: 1 };
    return out;
  }

  if (frame === "play1" || lv !== "normal" || frame === "normal") {
    if (
      frame !== "play2" &&
      frame !== "win" &&
      frame !== "loss" &&
      frame !== "reveal" &&
      frame !== "clip"
    ) {
      // full draw, aiming; arrows already in the face from earlier
      const swayR = { easy: 8, normal: 13, hard: 16, expert: 20 }[lv];
      const breath = { easy: 0.35, normal: 0.55, hard: 0.7, expert: 0.82 }[lv];
      const aim = centre.clone().add(new THREE.Vector3(0.12, 0.05, 0));
      if (lv === "easy") setWind(w, -1, 0);
      if (lv === "hard") setWind(w, 1, 0.8);
      if (lv === "expert") {
        setWind(w, 1, 1);
        w.streamerHolder.visible = true;
        w.streamerHolder.rotation.set(0, 0, 0);
      }
      if (lv === "hard" || lv === "expert") {
        w.rail.visible = true;
        w.target.position.x = lv === "hard" ? 1.1 : -0.9;
        w.target.position.y = TARGET_Y + (lv === "expert" ? 0.25 : 0);
        aim.x = w.target.position.x + 0.55;
        aim.y = w.target.position.y + 0.05;
      }
      if (lv === "expert") {
        w.target.position.z = TARGET_Z - 4;
        w.rail.position.z = -4;
        aim.z = TARGET_Z - 4;
      } else w.rail.position.z = 0;
      if (lv === "easy") w.hoop.visible = false;
      aimCamera(ctx, w, { draw: 1, aim, sway: [0.004, 0.002] });
      stick(w, [
        [0.06, -0.08],
        [-0.15, 0.11],
        [0.22, 0.2],
        [-0.04, 0.27],
      ]);
      const pp = ctx.project(w.pin.position);
      let extra = "";
      if (lv === "hard") {
        const tp = ctx.project(w.target.position.clone().add(new THREE.Vector3(0, 1.3, 0)));
        extra += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${tp.x - 44} ${tp.y} L${tp.x + 44} ${tp.y}" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/><path d="M${tp.x + 44} ${tp.y} l-10 -8 M${tp.x + 44} ${tp.y} l-10 8 M${tp.x - 44} ${tp.y} l10 -8 M${tp.x - 44} ${tp.y} l10 8" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/></svg>`;
        extra += sayHit(
          ctx,
          w.target.position.clone().add(new THREE.Vector3(0, 1.68, 0)),
          `<span style="color:#ff9a6a">Sliding</span>`,
        );
      }
      if (lv === "expert") {
        const tp = ctx.project(w.target.position.clone().add(new THREE.Vector3(1.5, 0, 0)));
        extra += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${tp.x} ${tp.y - 26} L${tp.x} ${tp.y + 26}" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/><path d="M${tp.x} ${tp.y - 26} l-8 10 M${tp.x} ${tp.y - 26} l8 10 M${tp.x} ${tp.y + 26} l-8 -10 M${tp.x} ${tp.y + 26} l8 -10" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/></svg>`;
        extra += sayHit(
          ctx,
          w.streamerHolder.position.clone().add(new THREE.Vector3(0.8, 0.35, 0)),
          `<span style="color:#ff9a6a">Gust</span>`,
        );
      }
      const endN = { easy: 2, normal: 2, hard: 3, expert: 4 }[lv];
      const windP =
        lv === "easy"
          ? pill(`Wind <b>calm</b>`)
          : windPill(
              lv === "normal" ? -1 : 1,
              { normal: 2, hard: 4, expert: 6 }[lv],
              lv === "hard" ? ` <span class="rd">changing</span>` : "",
            );
      out.world =
        hud(pill(`End <b>${endN}</b> of 4`) + pill(`Arrow <b>2</b> of 3`), windP) +
        swayLoop(pp.x, pp.y, swayR, breath, lv === "expert") +
        breathFocus(
          pp.x,
          pp.y,
          breath,
          { easy: 2.5, normal: 2, hard: 1.5, expert: 1 }[lv] * (1 - breath),
        ) +
        extra;
      const used = (endN - 1) * 3 + 1;
      out.controls = controls(
        used,
        1,
        breath,
        lv === "easy"
          ? "Breath lasts 2.5 s: plenty of time"
          : lv === "expert"
            ? "Breath lasts 1 s: let go on the still beat"
            : "Hold still: the sway calms while breath lasts",
      );
      out.header = {
        score: { easy: 64, normal: 58, hard: 72, expert: 101 }[lv],
        frac: { easy: 0.74, normal: 0.7, hard: 0.48, expert: 0.24 }[lv],
      };
      if (lv !== "normal" || frame === "normal") out.header.sub = `Practice, ${ctx.level}`;
      return out;
    }
  }

  if (frame === "play2") {
    // round 2: the arrow is caught in flight, big and close, its gold trace running back to the
    // bow and the lit hoop waiting ahead of it.
    aimCamera(ctx, w, { draw: 0, nocked: false });
    const from = new THREE.Vector3(0.1, 1.52, -0.9);
    const hit = centre.clone().add(new THREE.Vector3(-0.07, 0.06, 0.24));
    const curve = flightCurve(from, hit, 0.55, -0.35);
    const hp = curve.getPoint(0.74);
    w.hoop.position.copy(hp);
    w.hoop.lookAt(hp.clone().add(curve.getTangent(0.74)));
    w.hoopGlow.material.opacity = 0.9;
    const u = 0.2;
    showTrace(w, curve, 0.0, u - 0.028, 0.011);
    placeFlying(w, curve, u);
    w.flying.scale.set(1.4, 1.4, 1.1);
    w.flyGlow.visible = true;
    stick(w, [
      [0.06, -0.08],
      [-0.15, 0.11],
      [0.22, 0.2],
      [-0.04, 0.27],
      [0.3, -0.12],
    ]);
    const ap = curve.getPoint(u);
    // a chase camera just behind and beside the arrow, so its length reads instead of its nock
    const { camera } = ctx;
    w.bow.visible = false;
    w.pin.visible = false;
    camera.fov = ctx.tall ? 40 : 37;
    camera.position.copy(ap).add(new THREE.Vector3(0.12, 0.62, 1.55));
    camera.lookAt(ap.clone().add(new THREE.Vector3(0, -0.3, -2.2)));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    out.world =
      hud(pill(`End <b>3</b> of 4`) + pill(`Arrow <b>1</b> of 3`), windPill(-1, 3)) +
      sayHit(
        ctx,
        hp.clone().add(new THREE.Vector3(-0.55, 0.5, 0)),
        `<span class="cy">On line for the hoop</span>`,
      ) +
      sayHit(ctx, ap.clone().add(new THREE.Vector3(0.16, -0.12, 0.05)), `<b>58 m/s</b>`, "gold");
    out.controls = controls(7, 0, 0, "Thread the hoop and still hit the gold");
    out.header = { score: 98, frac: 0.42 };
    return out;
  }

  if (frame === "win") {
    aimCamera(ctx, w, { draw: 0, nocked: false });
    w.hoop.visible = false;
    stick(w, [
      [0.06, -0.08],
      [-0.15, 0.11],
      [0.22, 0.2],
      [-0.04, 0.27],
      [0.3, -0.12],
      [-0.07, 0.06],
      [0.1, 0.14],
      [-0.2, -0.05],
      [0.13, -0.18],
      [0.03, 0.07],
      [-0.06, -0.04],
      [0.0, 0.012],
    ]);
    w.faceGlow.material.opacity = 0.95;
    w.sparks.visible = true;
    w.sun.intensity = 3.8;
    ctx.renderer.toneMappingExposure = 1.1;
    out.edge = "win";
    out.world =
      `<div class="finish win" style="top:${H * 0.58}px"><div class="big">Dead centre!</div><div class="small">Last end 10, 10, X. Four hoops through.</div></div>` +
      sayHit(ctx, centre.clone().add(new THREE.Vector3(0, 1.35, 0)), `<b>X</b>`, "gold");
    out.controls = controls(12, 0, 0, "Round over");
    out.header = { score: 194, frac: 0.12, seconds: 6 };
    return out;
  }

  if (frame === "loss") {
    aimCamera(ctx, w, { draw: 0, nocked: false });
    setWind(w, 1, 1);
    w.target.position.x = 0.4;
    w.rail.visible = true;
    stick(w, [
      [0.36, -0.3],
      [-0.5, 0.21],
      [0.62, 0.4],
      [-0.24, 0.57],
      [0.3, -0.62],
      [-0.7, -0.06],
    ]);
    const from = new THREE.Vector3(0.02, 1.5, -1.6);
    const end = new THREE.Vector3(2.2, 0.1, TARGET_Z - 2.5);
    const curve = flightCurve(from, end, 0.9, 1.6);
    showTrace(w, curve, 0.05, 0.99, 0.012);
    w.trace.material.opacity = 0.45;
    w.grounded.visible = true;
    w.grounded.position.copy(end).add(new THREE.Vector3(0, 0.3, 0.2));
    w.grounded.lookAt(end.clone().add(new THREE.Vector3(0.2, -0.6, -0.6)));
    w.grounded.rotateY(Math.PI);
    w.sun.intensity = 1.2;
    w.hemi.intensity = 0.35;
    for (const l of w.lamps) l.material.opacity = 0.3;
    w.lampLight.intensity = 1.5;
    ctx.renderer.toneMappingExposure = 0.62;
    out.edge = "loss";
    out.world = `<div class="finish loss" style="top:${H * 0.6}px"><div class="big">Wide in the gust</div><div class="small">Time’s up on end 4: two arrows off the boss</div></div>`;
    out.controls = controls(12, 0, 0, "Round over");
    out.header = { score: 71, frac: 0, seconds: 0 };
    return out;
  }

  if (frame === "reveal") {
    const { camera } = ctx;
    w.hoop.visible = false;
    w.bow.visible = false;
    w.pin.visible = false;
    w.nocked.visible = false;
    stick(w, [
      [0.06, -0.08],
      [-0.15, 0.11],
      [0.22, 0.2],
      [-0.04, 0.27],
      [0.3, -0.12],
      [-0.07, 0.06],
      [0.1, 0.14],
      [-0.2, -0.05],
      [0.13, -0.18],
      [0.03, 0.07],
      [-0.42, 0.3],
      [0.0, 0.012],
    ]);
    camera.fov = 30;
    camera.position.set(1.2, 1.7, TARGET_Z + 6.2);
    camera.lookAt(0, TARGET_Y - 0.35, TARGET_Z);
    camera.updateProjectionMatrix();
    out.world = `<div class="hud" style="left:12px;bottom:${ctx.tall ? 84 : 70}px">${pill(`<b>6</b> inner tens`)}${pill(`<b>3</b> hoops`)}${pill(`<b>2</b> calm ends`)}</div>`;
    out.reveal = {
      score: 172,
      line: "12 arrows, 109 points",
      outcome: "Charged",
      sub: "Practice, Normal",
    };
    return out;
  }

  if (frame === "clip") {
    // 0–1.6 draw, 1.6–2.8 hold (breath fills, sway calms), 2.8 release, 2.8–3.7 flight through the hoop,
    // 3.7 hit. 4.4–5.8 second draw, 5.8–6.6 hold, 6.6 release, 6.6–7.4 flight, hit 9 at 7.4.
    const ease = (x) => x * x * (3 - 2 * x);
    const from = new THREE.Vector3(0.02, 1.5, -1.6);
    const hitA = centre.clone().add(new THREE.Vector3(-0.07, 0.06, 0.24));
    const curveA = flightCurve(from, hitA, 0.55, -0.35);
    const hp = curveA.getPoint(0.74);
    w.hoop.position.copy(hp);
    w.hoop.lookAt(hp.clone().add(curveA.getTangent(0.74)));
    const hitB = centre.clone().add(new THREE.Vector3(0.24, -0.16, 0.24));
    const curveB = flightCurve(from, hitB, 0.5, 0.25);
    const base = [
      [0.06, -0.08],
      [-0.15, 0.11],
      [0.22, 0.2],
    ];
    let draw = 0;
    let breath = 0;
    let swayR = 6;
    let html = "";
    let score = 58;
    const relT = t < 4.2 ? 2.8 : 6.6;
    const tStart = t < 4.2 ? 0 : 3.8;
    const lt = t - tStart; // 0..
    const holdStart = relT - tStart - 1.2;
    if (t < relT) {
      draw = ease(Math.min(1, lt / 1.5));
      breath = lt > holdStart ? Math.min(1, (lt - holdStart) / 1.2) : 0;
      swayR = 4 + draw * 14 * (1 - breath * 0.7);
      const swx = Math.sin(t * 3.1) * 0.004 * draw * (1 - breath * 0.7);
      const swy = Math.cos(t * 4.3) * 0.003 * draw * (1 - breath * 0.7);
      aimCamera(ctx, w, { draw, sway: [swx, swy] });
      const pp = ctx.project(w.pin.position);
      html += swayLoop(pp.x, pp.y, swayR, breath);
      html += breathFocus(pp.x, pp.y, breath, 2 * (1 - breath));
      // the finger pulling down
      const fx = W * 0.62;
      const fy = H * (0.6 + 0.2 * draw);
      html += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><circle cx="${fx}" cy="${fy}" r="20" fill="rgba(238,242,255,0.18)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${fx}" cy="${fy}" r="8" fill="#EEF2FF"/></svg>`;
    } else {
      aimCamera(ctx, w, { draw: 0, nocked: false });
    }
    const arrows = base.slice();
    if (t >= 2.8) {
      const u = Math.min(1, (t - 2.8) / 0.9);
      if (u < 1) {
        placeFlying(w, curveA, ease(u) * 0.985);
        showTrace(w, curveA, Math.max(0.02, ease(u) - 0.5), Math.max(0.03, ease(u) * 0.985), 0.014);
        if (u > 0.7) w.hoopGlow.material.opacity = 0.9;
      } else {
        arrows.push([-0.07, 0.06]);
        score = 74;
        if (t < 4.4) {
          showTrace(w, curveA, 0.02, 0.985, 0.014);
          w.hoopGlow.material.opacity = 0.9;
          html += sayHit(
            ctx,
            hitA.clone().add(new THREE.Vector3(0.75, 0.35, 0)),
            `<b>10 + hoop</b>`,
            "gold",
          );
        }
      }
    }
    if (t >= 6.6) {
      const u = Math.min(1, (t - 6.6) / 0.8);
      if (u < 1) {
        placeFlying(w, curveB, ease(u) * 0.985);
        showTrace(w, curveB, Math.max(0.02, ease(u) - 0.5), Math.max(0.03, ease(u) * 0.985), 0.014);
      } else {
        arrows.push([0.24, -0.16]);
        score = 82;
        showTrace(w, curveB, 0.02, 0.985, 0.014);
        html += sayHit(ctx, hitB.clone().add(new THREE.Vector3(0.7, -0.25, 0)), `<b>9</b>`, "gold");
      }
    }
    stick(w, arrows);
    out.world =
      hud(
        pill(`End <b>2</b> of 4`) + pill(`Arrow <b>${t < 4.2 ? 1 : 2}</b> of 3`),
        windPill(-1, 2),
      ) + html;
    out.controls = controls(
      t < 4.2 ? 3 : 4,
      t < relT ? draw : 0,
      t < relT ? breath : 0,
      "Pull down anywhere, hold still, let go",
    );
    out.header = { score, frac: 0.72 - t * 0.012 };
    return out;
  }
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;
