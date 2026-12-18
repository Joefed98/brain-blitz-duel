// Home Run (homerun): 3D batting at a night ballpark. Gallery scene only.
import * as THREE from "three";
import { canvasTex, glowSprite, labelMesh, std, phys, gesture, pill, rng } from "../kit.js";

const NAVY = "#14254d";
const D2R = Math.PI / 180;
// Round 2: the ball at its sim size. The sim's pitch is pitchR(1) = 6.5 px at the plate against a 92 px zone
// (HOMERUN_ZONE_X0..X1); this scene's zone is 0.46 m wide, so the ball's radius here is 0.46 × 6.5 / 92 m.
const SIM_BALL_R = (0.46 * 6.5) / 92;

const game = {
  id: "homerun",
  name: "Home Run",
  family: "sports",
  familyName: "Sports",
  exposure: 1.0,
  envIntensity: 0.45,
  oneLine:
    "One innings at a night ballpark, in 3D from behind the plate. Read each pitch by its seams and spin, swing or take, manage the count. Where you swipe and when you meet it places the ball: the fielders shift for every batter and the gaps between them light up.",
  motif:
    '<path d="M3.3 15.8L7.6 12.2L14.3 5.8L17.1 9.4L9.2 14.3L4.7 17.6Z"/><path d="M1.9 17A1.7 1.7 0 1 0 5.3 17A1.7 1.7 0 1 0 1.9 17Z"/><path d="M14 6A4 4 0 1 0 22 6A4 4 0 1 0 14 6Z"/>',
  round2:
    "Round 2: the ball is drawn at its sim size (6.5 px against a 92 px zone), no longer 1.8× bigger. It is a small dot in flight, so each pitch now leaves a short wake in its own colour, the batter has a cool rim light and the lit gaps are brighter.",
  captions: {
    start:
      "Behind the plate, count 0 and 0. The coach shows both controls: swipe the pad to swing (its direction places the ball), Contact or Power chosen before the pitch.",
    play1:
      "A curveball in flight, at the sim’s ball size, trailing a red wake. The lens shows its seams up close and names it on Easy and Normal. Count 2 and 1.",
    play2:
      "Contact: a swipe towards right centre sends a line drive into the lit gap between the shifted fielders. Gap hit, double.",
    win: "Last swing of the innings clears the wall: fireworks over the stands, the scoreboard flashes. In-world win.",
    loss: "Strike three looking with the bases loaded: the zone burns red, the lights dim. Three out. In-world loss.",
    reveal:
      "Reveal B: the score strip on top, the spray chart of every ball in play over the field as the stage.",
    easy: "Easy: fastballs and changeups only, the lens names every pitch, a timing ring closes on the ball, wide perfect window.",
    normal:
      "Normal: curveballs join, the fielders shift for each batter (pull, straight or oppo), the lens still names the pitch.",
    hard: "Hard: sliders join and pitches tunnel (same release, then they split); no lens, so you read the wake and the break yourself.",
    expert:
      "Expert: a late-dropping splitter, the pitcher changes his arm slot, a deeper shift and a centre fielder who climbs the wall.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 148 : 136),
};

/* ---------------- textures ---------------- */

function seamTex() {
  // baseball cover: an equirectangular map with the seam curve and its stitches
  const W = 1024;
  const H = 512;
  return canvasTex(W, H, (g) => {
    g.fillStyle = "#f4efe4";
    g.fillRect(0, 0, W, H);
    const a = 0.75;
    const b = 0.25;
    const c = Math.sqrt(4 * a * b);
    const pts = [];
    for (let i = 0; i <= 720; i++) {
      const t = (i / 720) * Math.PI * 2;
      let x = a * Math.cos(t) + b * Math.cos(3 * t);
      let y = a * Math.sin(t) - b * Math.sin(3 * t);
      let z = c * Math.sin(2 * t);
      const n = Math.hypot(x, y, z);
      x /= n;
      y /= n;
      z /= n;
      const u = 0.5 + Math.atan2(x, z) / (2 * Math.PI);
      const v = 0.5 - Math.asin(y) / Math.PI;
      pts.push([u * W, v * H]);
    }
    const seg = (draw) => {
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i];
        const [px] = pts[i - 1] || pts[i];
        if (i === 0 || Math.abs(x - px) > W / 2) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      draw();
    };
    g.lineCap = "round";
    seg(() => {
      g.strokeStyle = "#d9cfbd";
      g.lineWidth = 14;
      g.stroke();
    });
    seg(() => {
      g.strokeStyle = "#c81f2d";
      g.lineWidth = 3;
      g.stroke();
    });
    // stitches: short red ticks across the seam
    for (let i = 0; i < pts.length - 1; i += 6) {
      const [x, y] = pts[i];
      const [x2, y2] = pts[i + 1];
      if (Math.abs(x2 - x) > W / 2) continue;
      const ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
      const sc = 1 / Math.max(0.35, Math.cos((y / H - 0.5) * Math.PI));
      g.strokeStyle = "#e0283a";
      g.lineWidth = 3.4;
      g.beginPath();
      g.moveTo(x - Math.cos(ang - 0.5) * 11 * sc, y - Math.sin(ang - 0.5) * 11);
      g.lineTo(x + Math.cos(ang + 0.5) * 11 * sc, y + Math.sin(ang + 0.5) * 11);
      g.stroke();
    }
  });
}

function grassTex() {
  const t = canvasTex(
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#2f7a2c" : "#3a8d33";
        g.fillRect(0, i * 64, 512, 64);
      }
      const r = rng(5);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(20,60,20,0.18)" : "rgba(120,190,90,0.12)";
        g.fillRect(r() * 512, r() * 512, 1.5, 3);
      }
    },
    { repeat: [24, 24] },
  );
  return t;
}

function dirtTex() {
  return canvasTex(
    256,
    256,
    (g) => {
      g.fillStyle = "#9a5f36";
      g.fillRect(0, 0, 256, 256);
      const r = rng(9);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(70,40,20,0.25)" : "rgba(200,140,90,0.2)";
        g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
      }
    },
    { repeat: [8, 8] },
  );
}

function crowdTex(seed) {
  const r = rng(seed);
  return canvasTex(
    1024,
    256,
    (g) => {
      g.fillStyle = "#0d1224";
      g.fillRect(0, 0, 1024, 256);
      for (let row = 0; row < 26; row++) {
        g.fillStyle = "rgba(255,255,255,0.04)";
        g.fillRect(0, row * 10, 1024, 2);
        for (let i = 0; i < 160; i++) {
          const cols = [
            "#3d4f8a",
            "#8a3d4f",
            "#c9d3ea",
            "#2a3a6a",
            "#e2c07a",
            "#5a6a9a",
            "#1c2442",
          ];
          g.fillStyle = cols[Math.floor(r() * cols.length)];
          g.globalAlpha = 0.5 + r() * 0.5;
          g.fillRect(i * 6.4 + r() * 2, row * 10 + 3 + r() * 2, 3.5, 4.5);
        }
      }
      g.globalAlpha = 1;
    },
    { repeat: [6, 1] },
  );
}

function skyTex() {
  const r = rng(77);
  return canvasTex(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#03050c");
    gr.addColorStop(0.6, "#0a1430");
    gr.addColorStop(1, "#1b2a55");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
      g.fillRect(r() * 512, r() * 300, 1.2, 1.2);
    }
  });
}

/* ---------------- figures (capsule skeleton) ---------------- */

const BONES = [
  // [from, to, radius, material key]
  ["pelvis", "chest", 0.17, "shirt"],
  ["hipL", "kneeL", 0.085, "pants"],
  ["kneeL", "footL", 0.07, "sock"],
  ["hipR", "kneeR", 0.085, "pants"],
  ["kneeR", "footR", 0.07, "sock"],
  ["shL", "elL", 0.065, "shirt"],
  ["elL", "haL", 0.055, "skin"],
  ["shR", "elR", 0.065, "shirt"],
  ["elR", "haR", 0.055, "skin"],
  ["hipL", "hipR", 0.12, "pants"],
  ["shL", "shR", 0.085, "shirt"],
];

function makeFigure(mats) {
  const g = new THREE.Group();
  const parts = {};
  for (const [a, b, r, m] of BONES) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1, 6, 12), mats[m]);
    mesh.castShadow = true;
    g.add(mesh);
    parts[`${a}-${b}`] = { mesh, r };
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), mats.skin);
  head.castShadow = true;
  g.add(head);
  const hat = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.hat,
  );
  g.add(hat);
  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.015, 20, 1, false, 0, Math.PI),
    mats.hat,
  );
  g.add(brim);
  const shoes = [0, 1].map(() => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.26), mats.shoe);
    s.castShadow = true;
    g.add(s);
    return s;
  });
  return { g, parts, head, hat, brim, shoes };
}

const UP = new THREE.Vector3(0, 1, 0);
function setFigure(f, j, face = 0) {
  for (const [a, b] of BONES) {
    const p = f.parts[`${a}-${b}`];
    const A = new THREE.Vector3(...j[a]);
    const B = new THREE.Vector3(...j[b]);
    const d = B.clone().sub(A);
    const len = d.length();
    p.mesh.position.copy(A).add(B).multiplyScalar(0.5);
    p.mesh.quaternion.setFromUnitVectors(UP, d.normalize());
    const L = Math.max(0.01, len);
    if (Math.abs((p.len || 0) - L) > 1e-4) {
      p.mesh.geometry.dispose();
      p.mesh.geometry = new THREE.CapsuleGeometry(p.r, L, 6, 12);
      p.len = L;
    }
  }
  const h = new THREE.Vector3(...j.head);
  f.head.position.copy(h);
  f.hat.position.copy(h).add(new THREE.Vector3(0, 0.01, 0));
  f.brim.position
    .copy(h)
    .add(new THREE.Vector3(Math.sin(face) * 0.09, 0.02, Math.cos(face) * 0.09));
  f.brim.rotation.y = face + Math.PI / 2;
  f.shoes[0].position.set(j.footL[0], 0.04, j.footL[2] + 0.06);
  f.shoes[1].position.set(j.footR[0], 0.04, j.footR[2] + 0.06);
  f.shoes[0].rotation.y = face;
  f.shoes[1].rotation.y = face;
}

function rotY(p, th, about = [0, 0, 0]) {
  const x = p[0] - about[0];
  const z = p[2] - about[2];
  return [
    x * Math.cos(th) + z * Math.sin(th) + about[0],
    p[1],
    -x * Math.sin(th) + z * Math.cos(th) + about[2],
  ];
}

function standing(spread = 0.18, crouch = 0) {
  const y = (v) => v - crouch;
  return {
    pelvis: [0, y(0.95), 0],
    chest: [0, y(1.32), 0.02],
    hipL: [0.11, y(0.92), 0],
    hipR: [-0.11, y(0.92), 0],
    kneeL: [spread * 0.9, y(0.5) + crouch * 0.4, 0.06 + crouch * 0.3],
    kneeR: [-spread * 0.9, y(0.5) + crouch * 0.4, 0.06 + crouch * 0.3],
    footL: [spread, 0.07, 0],
    footR: [-spread, 0.07, 0],
    shL: [0.2, y(1.44), 0],
    shR: [-0.2, y(1.44), 0],
    elL: [0.27, y(1.18), 0.06],
    elR: [-0.27, y(1.18), 0.06],
    haL: [0.24, y(0.95), 0.16],
    haR: [-0.24, y(0.95), 0.16],
    head: [0, y(1.66), 0.02],
  };
}

/** The batter's poses, in his own frame (faces +z = the plate; +x = towards the pitcher). */
function batterPose(kind) {
  const base = {
    pelvis: [0, 0.92, 0],
    chest: [0.02, 1.3, 0.08],
    hipL: [0.12, 0.9, 0],
    hipR: [-0.12, 0.9, 0],
    kneeL: [0.32, 0.5, 0.16],
    kneeR: [-0.3, 0.5, 0.14],
    footL: [0.42, 0.07, 0.04],
    footR: [-0.4, 0.07, 0],
    shL: [0.18, 1.42, 0.1],
    shR: [-0.17, 1.42, 0.02],
    head: [0.07, 1.64, 0.1],
  };
  let rot = 0;
  let hands;
  let batDir;
  let elL;
  let elR;
  if (kind === "stance" || kind === "take") {
    hands = [-0.14, 1.5, 0.2];
    elL = [0.04, 1.28, 0.3];
    elR = [-0.34, 1.32, 0.12];
    batDir = [-0.45, 0.85, -0.25];
    if (kind === "take") batDir = [-0.3, 0.92, -0.2];
  } else if (kind === "load") {
    rot = -0.25;
    hands = [-0.24, 1.52, 0.12];
    elL = [-0.02, 1.3, 0.28];
    elR = [-0.4, 1.32, 0.05];
    batDir = [-0.6, 0.62, -0.5];
  } else if (kind === "contact") {
    rot = 1.05;
    base.footL = [0.5, 0.07, 0.06];
    base.kneeL = [0.44, 0.5, 0.12];
    base.kneeR = [-0.18, 0.42, 0.2];
    hands = [0.18, 1.05, 0.42];
    elL = [0.18, 1.2, 0.18];
    elR = [0.02, 1.1, 0.3];
    batDir = [0.18, -0.06, 1];
  } else {
    // follow-through / trot start
    rot = 1.55;
    base.footL = [0.5, 0.07, 0.06];
    base.kneeL = [0.44, 0.5, 0.12];
    base.kneeR = [-0.14, 0.42, 0.24];
    hands = [0.2, 1.5, -0.05];
    elL = [0.32, 1.38, 0.12];
    elR = [0.12, 1.3, 0.2];
    batDir = [0.45, 0.25, -0.86];
  }
  const up = ["chest", "shL", "shR", "head"];
  const j = { ...base };
  for (const k of up) j[k] = rotY(base[k], rot);
  j.haL = hands;
  j.haR = [hands[0] - 0.02, hands[1] - 0.05, hands[2] - 0.02];
  j.elL = elL;
  j.elR = elR;
  return { j, hands, batDir, face: rot };
}

/* ---------------- scene ---------------- */

const FIELDERS = [
  // [angle deg (0 = centre field, + = right field), distance m]
  [33, 29], // 1B
  [12, 36], // 2B
  [-12, 36], // SS
  [-33, 29], // 3B
  [-28, 80], // LF
  [0, 88], // CF
  [28, 80], // RF
];
const dirOf = (deg, dist, y = 0) =>
  new THREE.Vector3(Math.sin(deg * D2R) * dist, y, -Math.cos(deg * D2R) * dist);

async function setup(ctx) {
  const { scene } = ctx;
  scene.background = skyTex();
  scene.fog = new THREE.Fog("#0b1430", 120, 320);

  scene.add(new THREE.HemisphereLight("#8fa8ff", "#0c1a10", 0.55));
  const key = new THREE.DirectionalLight("#fff6e6", 2.6);
  key.position.set(-30, 60, 40);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -24;
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 140;
  key.shadow.bias = -0.0005;
  key.target.position.set(0, 0, -6);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight("#b8ccff", 1.4);
  rim.position.set(40, 50, -80);
  scene.add(rim);
  const plateLight = new THREE.PointLight("#ffe9c8", 18, 14, 1.6);
  plateLight.position.set(2, 6, 3);
  scene.add(plateLight);
  // round 2: a cool rim on the batter from the dugout side, so the navy kit lifts off the dirt
  const batterRim = new THREE.PointLight("#9fc4ff", 14, 7, 1.6);
  batterRim.position.set(-2.6, 2.6, -1.6);
  scene.add(batterRim);

  const W = new THREE.Group();
  scene.add(W);

  // field
  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(100, 96),
    std("#3a8d33", 0.9, 0, { map: grassTex() }),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  W.add(grass);
  const dirtM = std("#a2653a", 0.95, 0, { map: dirtTex() });
  const infDirt = new THREE.Mesh(
    new THREE.CircleGeometry(29, 72, Math.PI / 2 - Math.PI / 4 - 0.15, Math.PI / 2 + 0.3),
    dirtM,
  );
  infDirt.rotation.x = -Math.PI / 2;
  infDirt.rotation.z = 0;
  infDirt.position.set(0, 0.01, 0);
  // sector centred on centre field: rotate so it spans -60..60 deg
  infDirt.rotation.z = -Math.PI / 2 + Math.PI / 2;
  W.add(infDirt);
  const infGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    std("#3a8d33", 0.9, 0, { map: grassTex() }),
  );
  infGrass.rotation.x = -Math.PI / 2;
  infGrass.rotation.z = Math.PI / 4;
  infGrass.position.set(0, 0.02, -19.4 + 0.6);
  infGrass.receiveShadow = true;
  W.add(infGrass);
  const plateDirt = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), dirtM);
  plateDirt.rotation.x = -Math.PI / 2;
  plateDirt.position.y = 0.03;
  plateDirt.receiveShadow = true;
  W.add(plateDirt);
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 32, 12, 0, Math.PI * 2, 0, 0.32),
    dirtM,
  );
  mound.position.set(0, -2.68, -18.4);
  W.add(mound);
  const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.15), std("#f3f3f3", 0.6));
  rubber.position.set(0, 0.26, -18.4);
  W.add(rubber);
  // home plate
  const ps = new THREE.Shape();
  ps.moveTo(-0.216, 0);
  ps.lineTo(0.216, 0);
  ps.lineTo(0.216, 0.216);
  ps.lineTo(0, 0.43);
  ps.lineTo(-0.216, 0.216);
  ps.closePath();
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(ps), std("#f6f6f2", 0.5));
  plate.rotation.x = -Math.PI / 2;
  plate.position.set(0, 0.04, 0.2);
  plate.rotation.z = Math.PI;
  W.add(plate);
  // chalk: foul lines and batter's boxes
  const chalk = std("#f4f4ee", 0.7, 0, { emissive: "#555", emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 99), chalk);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = s * 45 * D2R;
    line.position.set(((s * 99) / 2) * Math.sin(45 * D2R), 0.04, (-99 / 2) * Math.cos(45 * D2R));
    W.add(line);
    const box = new THREE.Group();
    const bw = 1.2;
    const bl = 1.8;
    for (const [w, h, x, z] of [
      [bw, 0.06, 0, -bl / 2],
      [bw, 0.06, 0, bl / 2],
      [0.06, bl, -bw / 2, 0],
      [0.06, bl, bw / 2, 0],
    ]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), chalk);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.045, z);
      box.add(m);
    }
    box.position.set(s * 1.05, 0, 0.1);
    W.add(box);
  }
  // bases
  for (const [x, z] of [
    [19.4 / Math.SQRT2, -19.4 / Math.SQRT2],
    [0, -27.4],
    [-19.4 / Math.SQRT2, -19.4 / Math.SQRT2],
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), std("#ffffff", 0.5));
    b.position.set(x, 0.05, z);
    b.rotation.y = Math.PI / 4;
    W.add(b);
  }

  // outfield wall, distance boards, stands, lights
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(98, 98, 3.2, 96, 1, true, Math.PI - 0.95, 1.9),
    std("#123a2a", 0.85, 0, { side: THREE.BackSide }),
  );
  wall.position.y = 1.6;
  W.add(wall);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(97.9, 97.9, 0.25, 96, 1, true, Math.PI - 0.95, 1.9),
    std("#f2c94c", 0.5, 0, { side: THREE.BackSide, emissive: "#6a5210", emissiveIntensity: 0.6 }),
  );
  cap.position.y = 3.25;
  W.add(cap);
  for (const [deg, txt] of [
    [-34, "375"],
    [0, "400"],
    [34, "375"],
  ]) {
    const l = labelMesh(txt, { bg: null, fg: "#f2f2e8", font: "900 70px Archivo", size: 1.7 });
    const p = dirOf(deg, 97.6, 1.7);
    l.position.copy(p);
    l.lookAt(0, 1.7, 0);
    W.add(l);
  }
  const stands = [];
  for (let k = 0; k < 2; k++) {
    const r0 = 104 + k * 16;
    const st = new THREE.Mesh(
      new THREE.CylinderGeometry(r0 + 14, r0, 14, 96, 1, true, Math.PI - 1.05, 2.1),
      std("#ffffff", 0.95, 0, { side: THREE.BackSide, map: crowdTex(11 + k) }),
    );
    st.position.y = 5 + k * 11;
    W.add(st);
    stands.push(st);
    const fascia = new THREE.Mesh(
      new THREE.CylinderGeometry(r0 + 0.2, r0 + 0.2, 1.2, 96, 1, true, Math.PI - 1.05, 2.1),
      std("#1c2b5c", 0.6, 0.2, {
        side: THREE.BackSide,
        emissive: "#22e4ff",
        emissiveIntensity: k === 0 ? 0.08 : 0,
      }),
    );
    fascia.position.y = -2 + 5 + k * 12;
    W.add(fascia);
  }
  // light towers
  for (const deg of [-58, -20, 20, 58]) {
    const base = dirOf(deg, 140, 0);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 1.2, 62, 8),
      std("#2a3354", 0.6, 0.4),
    );
    pole.position.copy(base).add(new THREE.Vector3(0, 31, 0));
    W.add(pole);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 1.4), std("#1a2038", 0.6, 0.5));
    bank.position.copy(base).add(new THREE.Vector3(0, 64, 0));
    bank.lookAt(0, 60, 0);
    W.add(bank);
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++) {
        const s = glowSprite("#fff4d6", 9, 0.9);
        const off = new THREE.Vector3(-6 + i * 4, 62 + k * 4 - 2, 0).applyQuaternion(
          bank.quaternion,
        );
        s.position.copy(base).add(new THREE.Vector3(off.x, 62 + k * 4 - 2 + 2, off.z));
        W.add(s);
      }
    const halo = glowSprite("#9fb6ff", 60, 0.22);
    halo.position.copy(base).add(new THREE.Vector3(0, 64, 0));
    W.add(halo);
  }
  // scoreboard above centre field
  const board = new THREE.Group();
  board.position.copy(dirOf(0, 150, 46));
  board.lookAt(0, 46, 0);
  W.add(board);
  const boardFace = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 1.5), std("#0b1022", 0.5, 0.3));
  board.add(boardFace);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(37, 13),
    new THREE.MeshBasicMaterial({
      map: canvasTex(740, 260, (g) => {
        g.fillStyle = "#070b18";
        g.fillRect(0, 0, 740, 260);
        g.fillStyle = "#e2c07a";
        g.font = "italic 900 86px Archivo";
        g.textAlign = "center";
        g.fillText("JOULZ PARK", 370, 110);
        g.fillStyle = "#22e4ff";
        g.font = "800 54px Archivo";
        g.fillText("HOME  3   AWAY  2", 370, 200);
      }),
    }),
  );
  screen.position.z = 0.8;
  board.add(screen);

  // gap wedges (lit gaps between fielders)
  const gapM = () =>
    new THREE.MeshBasicMaterial({
      color: "#22e4ff",
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  const gaps = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(42, 96, 24, 1, 0, 0.2), gapM());
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.06;
    W.add(m);
    gaps.push(m);
  }
  const edgeM = new THREE.MeshBasicMaterial({
    color: "#7ff2ff",
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });

  // people
  const mats = (shirt, pants, hat) => ({
    shirt: std(shirt, 0.65),
    pants: std(pants, 0.7),
    sock: std(shirt, 0.6),
    skin: std("#c98e68", 0.6),
    hat: phys(hat, { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }),
    shoe: std("#111318", 0.5),
  });
  const batter = makeFigure({ ...mats(NAVY, "#e9ecf3", NAVY), sock: std(NAVY, 0.6) });
  batter.g.position.set(-0.85, 0, 0.25);
  batter.g.rotation.y = Math.PI / 2;
  W.add(batter.g);
  const number = labelMesh("7", {
    bg: null,
    fg: "#e2c07a",
    font: "900 80px Archivo",
    size: 0.2,
    w: 96,
    h: 96,
  });
  W.add(number);
  const bat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.016, 0.86, 20),
    phys("#c99a5e", { roughness: 0.3, clearcoat: 0.8 }),
  );
  bat.castShadow = true;
  W.add(bat);
  const pitcher = makeFigure(mats("#d8dbe4", "#d8dbe4", "#8a1f2a"));
  pitcher.g.position.set(0, 0.25, -18.4);
  W.add(pitcher.g);
  const fielders = FIELDERS.map(() => {
    const f = makeFigure(mats("#d8dbe4", "#d8dbe4", "#8a1f2a"));
    setFigure(f, standing(0.22, 0.12));
    f.g.scale.setScalar(1.35);
    W.add(f.g);
    const glow = glowSprite("#ffffff", 3, 0.0);
    W.add(glow);
    return { f, glow };
  });
  const umpire = makeFigure(mats("#20232b", "#3a3d46", "#20232b"));
  umpire.g.visible = false;
  W.add(umpire.g);

  // the ball, at the sim's size (SIM_BALL_R): no enlargement, so what is drawn is what is hit
  const sTex = seamTex();
  const ballM = std("#ffffff", 0.55, 0, {
    map: sTex,
    emissive: "#ffffff",
    emissiveIntensity: 0.18,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(SIM_BALL_R, 40, 24), ballM);
  ball.castShadow = true;
  W.add(ball);
  const ballGlow = glowSprite("#ffffff", 0.22, 0.3);
  W.add(ballGlow);
  // the pitch's wake: a fading streak in the pitch's colour behind the ball (an effect, not the ball)
  const tail = [];
  for (let i = 0; i < 14; i++) {
    const sp = glowSprite("#ffffff", 0.07, 0.6);
    sp.material.blending = THREE.NormalBlending;
    sp.visible = false;
    W.add(sp);
    tail.push(sp);
  }
  const trail = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: "#e2c07a",
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  W.add(trail);
  const sprays = new THREE.Group();
  W.add(sprays);

  // strike zone
  const zone = new THREE.Group();
  zone.position.set(0, 0, 0.3);
  W.add(zone);
  const zoneM = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const zw = 0.46;
  const zy0 = 0.5;
  const zy1 = 1.08;
  for (const [w, h, x, y] of [
    [zw, 0.012, 0, zy0],
    [zw, 0.012, 0, zy1],
    [0.012, zy1 - zy0, -zw / 2, (zy0 + zy1) / 2],
    [0.012, zy1 - zy0, zw / 2, (zy0 + zy1) / 2],
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), zoneM);
    m.position.set(x, y, 0);
    zone.add(m);
  }
  const zoneFill = new THREE.Mesh(
    new THREE.PlaneGeometry(zw, zy1 - zy0),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
    }),
  );
  zoneFill.position.set(0, (zy0 + zy1) / 2, 0);
  zone.add(zoneFill);
  const target = new THREE.Mesh(
    new THREE.RingGeometry(0.05, 0.065, 32),
    new THREE.MeshBasicMaterial({
      color: "#22e4ff",
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  zone.add(target);
  const timing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.125, 48),
    new THREE.MeshBasicMaterial({
      color: "#e2c07a",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  W.add(timing);

  // pitch read lens (follows the camera)
  scene.add(ctx.camera);
  const lens = new THREE.Group();
  ctx.camera.add(lens);
  const lensBg = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({
      color: "#06080f",
      transparent: true,
      opacity: 0.82,
      depthTest: false,
    }),
  );
  const lensRing = new THREE.Mesh(
    new THREE.RingGeometry(1, 1.07, 64),
    new THREE.MeshBasicMaterial({ color: "#e2c07a", depthTest: false, transparent: true }),
  );
  const lensBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 48, 32),
    new THREE.MeshBasicMaterial({ map: sTex, depthTest: false, transparent: true }),
  );
  lensBall.position.z = 0.1;
  const spinArrow = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.045, 8, 48, Math.PI * 0.9),
    new THREE.MeshBasicMaterial({ color: "#22e4ff", depthTest: false, transparent: true }),
  );
  const arrowHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.26, 12),
    new THREE.MeshBasicMaterial({ color: "#22e4ff", depthTest: false, transparent: true }),
  );
  lens.add(lensBg, lensRing, lensBall, spinArrow, arrowHead);
  [lensBg, lensRing, lensBall, spinArrow, arrowHead].forEach((m, i) => (m.renderOrder = 50 + i));
  const lensLight = new THREE.PointLight("#ffffff", 3, 6, 1);
  lens.add(lensLight);
  lensLight.position.set(-1, 1.5, 2);

  // fireworks
  const fireworks = new THREE.Group();
  const fr = rng(41);
  for (let b = 0; b < 5; b++) {
    const c = ["#ffd36a", "#ff5a7a", "#7ff2ff", "#ffffff", "#e2c07a"][b];
    const centre = new THREE.Vector3(-60 + b * 30, 55 + fr() * 25, -150 + fr() * 20);
    for (let i = 0; i < 40; i++) {
      const a = fr() * Math.PI * 2;
      const e = (fr() - 0.5) * Math.PI;
      const r = 7 + fr() * 6;
      const s = glowSprite(c, 2.6, 0.9);
      s.position
        .copy(centre)
        .add(
          new THREE.Vector3(
            Math.cos(a) * Math.cos(e) * r,
            Math.sin(e) * r,
            Math.sin(a) * Math.cos(e) * r * 0.3,
          ),
        );
      fireworks.add(s);
    }
    const core = glowSprite(c, 24, 0.5);
    core.position.copy(centre);
    fireworks.add(core);
  }
  fireworks.visible = false;
  W.add(fireworks);

  return {
    batter,
    bat,
    number,
    pitcher,
    fielders,
    gaps,
    edgeM,
    ball,
    ballGlow,
    tail,
    trail,
    sprays,
    zone,
    zoneM,
    zoneFill,
    target,
    timing,
    lens,
    lensBall,
    spinArrow,
    arrowHead,
    screen,
    fireworks,
    key,
    plateLight,
  };
}

/* ---------------- posing helpers ---------------- */

function poseBatter(w, kind) {
  const { j, hands, batDir } = batterPose(kind);
  setFigure(w.batter, j, 0);
  const root = w.batter.g;
  root.updateMatrixWorld();
  const H = root.localToWorld(new THREE.Vector3(...hands));
  const D = new THREE.Vector3(...batDir).normalize().transformDirection(root.matrixWorld);
  w.bat.position.copy(H).add(D.clone().multiplyScalar(0.36));
  w.bat.quaternion.setFromUnitVectors(UP, D);
  // the shirt number sits on the back (towards the catcher), on the chest's line
  const back = root.localToWorld(
    new THREE.Vector3(...j.chest).add(new THREE.Vector3(-0.17, 0.02, -0.05)),
  );
  w.number.position.copy(back);
  w.number.lookAt(back.clone().add(new THREE.Vector3(0, 0, 1)));
}

function posePitcher(w, kind) {
  const j = standing(0.2);
  if (kind === "windup") {
    j.kneeL = [0.15, 1.0, 0.25];
    j.footL = [0.12, 0.6, 0.1];
    j.haL = [0.05, 1.3, 0.2];
    j.haR = [0.02, 1.3, 0.22];
    j.elL = [0.22, 1.25, 0.1];
    j.elR = [-0.2, 1.25, 0.1];
  } else if (kind === "release") {
    j.footL = [0.25, 0.07, 0.8];
    j.kneeL = [0.24, 0.5, 0.7];
    j.chest = [0, 1.2, 0.35];
    j.shL = [0.22, 1.32, 0.32];
    j.shR = [-0.2, 1.38, 0.2];
    j.head = [0, 1.5, 0.45];
    j.haR = [-0.2, 1.2, 0.75];
    j.elR = [-0.32, 1.45, 0.45];
    j.haL = [0.4, 0.9, 0.1];
  }
  setFigure(w.pitcher, j, 0);
}

function placeFielders(w, shift, opts = {}) {
  const angles = FIELDERS.map(([a, d], i) => {
    let aa = a + shift * (i < 4 ? 1 : 0.8);
    let dd = d + (opts.deep && i >= 4 ? 6 : 0);
    return [aa, dd];
  });
  angles.forEach(([a, d], i) => {
    const p = dirOf(a, d);
    w.fielders[i].f.g.position.copy(p);
    w.fielders[i].f.g.lookAt(0, 0, 0);
    w.fielders[i].f.g.scale.setScalar(i >= 4 ? 1.8 : 1.3);
    w.fielders[i].glow.position.copy(p).add(new THREE.Vector3(0, 0.3, 0));
  });
  // outfield gaps: between LF, CF, RF and the lines
  const of = angles.slice(4).map((x) => x[0]);
  const edges = [-45, ...of, 45];
  for (let i = 0; i < 6; i++) w.gaps[i].visible = false;
  for (let i = 0; i < edges.length - 1; i++) {
    const a0 = edges[i] + 6;
    const a1 = edges[i + 1] - 6;
    if (a1 <= a0) continue;
    const g = w.gaps[i];
    g.geometry.dispose();
    g.geometry = new THREE.RingGeometry(46, 96, 24, 1, (90 - a1) * D2R, (a1 - a0) * D2R);
    g.visible = opts.gaps !== false;
    g.material.opacity = opts.hot === i ? 0.7 : 0.4;
  }
  return angles;
}

function pitchPath(kind, endX = 0.05, endY = 0.82) {
  const start = new THREE.Vector3(-0.45, 1.85, -17.3);
  const end = new THREE.Vector3(endX, endY, 0.3);
  const mid = start.clone().lerp(end, 0.5);
  if (kind === "curve") mid.add(new THREE.Vector3(-0.25, 0.55, 0));
  else if (kind === "slider") mid.add(new THREE.Vector3(-0.35, 0.1, 0));
  else if (kind === "change") mid.add(new THREE.Vector3(0, 0.3, 0));
  else mid.add(new THREE.Vector3(0, 0.15, 0));
  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

function setTube(mesh, pts, r) {
  mesh.geometry.dispose();
  mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r, 8, false);
  mesh.visible = true;
}

function hitPath(deg, dist, apex) {
  const start = new THREE.Vector3(0.1, 0.95, 0.35);
  const end = dirOf(deg, dist, 0.2);
  const mid = start.clone().lerp(end, 0.5);
  mid.y = apex;
  const c = new THREE.QuadraticBezierCurve3(start, mid, end);
  return c;
}

/* ---------------- HUD ---------------- */

function dots(n, of, colour) {
  let s = "";
  for (let i = 0; i < of; i++)
    s += `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-left:4px;background:${i < n ? colour : "#1E2640"};box-shadow:inset 0 0 0 1px rgba(255,255,255,0.15)"></span>`;
  return s;
}
function countBoard(b, s, o, runs, bases = [0, 0, 0]) {
  const row = (lab, n, of, c) =>
    `<div style="display:flex;align-items:center;height:16px"><span style="width:14px;font-weight:800;font-size:12px;color:#B5C6DD">${lab}</span>${dots(n, of, c)}</div>`;
  const base = (x, y, on) =>
    `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" transform="rotate(45 ${x} ${y})" fill="${on ? "#E2C07A" : "#1E2640"}" stroke="rgba(238,242,255,0.5)" stroke-width="1"/>`;
  return `<div style="display:flex;gap:10px;align-items:center;padding:6px 10px;border-radius:12px;background:rgba(6,8,15,0.84);border:1px solid rgba(181,198,221,0.2)">
    <div>${row("B", b, 3, "#16C35B")}${row("S", s, 2, "#F2D04B")}${row("O", o, 2, "#E5243F")}</div>
    <svg width="44" height="40" viewBox="0 0 44 40">${base(22, 9, bases[1])}${base(34, 21, bases[0])}${base(10, 21, bases[2])}<path d="M22 35 l-4 -4 h8 z" fill="#EEF2FF"/></svg>
    <div style="text-align:center"><div style="font-weight:800;font-size:22px;line-height:24px;font-stretch:120%">${runs}</div><div style="font-weight:600;font-size:11px;color:#8F9BBF">runs</div></div>
  </div>`;
}

function radar(angles, hot, label) {
  // a small field fan: gaps in cyan, fielders as dots
  const cx = 50;
  const cy = 66;
  const R = 58;
  const pt = (deg, r) => [cx + Math.sin(deg * D2R) * r, cy - Math.cos(deg * D2R) * r];
  const arc = (a0, a1, r0, r1) => {
    const [x0, y0] = pt(a0, r1);
    const [x1, y1] = pt(a1, r1);
    const [x2, y2] = pt(a1, r0);
    const [x3, y3] = pt(a0, r0);
    return `M${x0} ${y0} A${r1} ${r1} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 0 0 ${x3} ${y3} Z`;
  };
  const of = angles.slice(4).map((x) => x[0]);
  const edges = [-45, ...of, 45];
  let g = `<path d="${arc(-45, 45, 0, R)}" fill="#14381c" stroke="rgba(238,242,255,0.25)"/>`;
  g += `<path d="M${cx} ${cy} L${pt(45, 24)[0]} ${pt(45, 24)[1]} L${pt(0, 34)[0]} ${pt(0, 34)[1]} L${pt(-45, 24)[0]} ${pt(-45, 24)[1]} Z" fill="#6b4426"/>`;
  for (let i = 0; i < edges.length - 1; i++) {
    const a0 = edges[i] + 6;
    const a1 = edges[i + 1] - 6;
    if (a1 > a0)
      g += `<path d="${arc(a0, a1, 28, R - 3)}" fill="#22E4FF" opacity="${hot === i ? 0.75 : 0.32}"/>`;
  }
  for (const [a, d] of angles) {
    const [x, y] = pt(a, (d / 98) * R);
    g += `<circle cx="${x}" cy="${y}" r="3.4" fill="#EEF2FF" stroke="#06080F" stroke-width="1"/>`;
  }
  return `<div style="padding:6px 6px 4px;border-radius:12px;background:rgba(6,8,15,0.84);border:1px solid rgba(181,198,221,0.2);text-align:center">
    <svg width="100" height="70" viewBox="0 0 100 70">${g}</svg>
    <div style="font-weight:700;font-size:11px;line-height:14px;color:#22E4FF">${label}</div></div>`;
}

function controls(mode, H, active = false) {
  const pad = `<div class="btn" data-control style="flex:1;min-height:${H >= 800 ? 76 : 68}px;border-radius:16px;flex-direction:column;gap:2px;${active ? "box-shadow:inset 0 0 0 2px #E2C07A,0 4px 0 #121829;background:#2a3352" : ""}">
      <svg width="64" height="26" viewBox="0 0 64 26"><path d="M6 20 Q32 -6 58 18" fill="none" stroke="${active ? "#E2C07A" : "#EEF2FF"}" stroke-width="3.5" stroke-linecap="round"/><path d="M58 18 l-10 -1 M58 18 l-3 -9" stroke="${active ? "#E2C07A" : "#EEF2FF"}" stroke-width="3.5" stroke-linecap="round"/></svg>
      <span>Swipe to swing</span></div>`;
  const seg = `<div class="seg" style="flex-direction:column"><span class="${mode === "contact" ? "on" : ""}">Contact</span><span class="${mode === "power" ? "on" : ""}">Power</span></div>`;
  return `<div style="display:flex;flex-direction:column;gap:8px;width:100%">
    <div style="display:flex;gap:10px;align-items:stretch">${seg}${pad}</div>
    <div class="hint">Swipe towards a gap to aim. Leave it alone to take.</div></div>`;
}

const PITCH_SPIN = {
  // lens: [label, spin axis tilt (rad), arrow direction]
  fast: ["Fastball, backspin", 0],
  curve: ["Curveball, topspin", Math.PI],
  slider: ["Slider, side spin", Math.PI / 2],
  change: ["Changeup, slow tumble", 0.4],
  split: ["Splitter, dead spin", 0.2],
};

/* ---------------- pose ---------------- */

async function pose(ctx, w, frame, t) {
  const { camera } = ctx;
  const tall = ctx.tall;
  const Wd = ctx.W;
  const Hh = ctx.H;
  camera.fov = tall ? 40 : 37;
  camera.position.set(0.7, 4.3, 8.2);
  camera.lookAt(0, -3.2, -30);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const lv = ["easy", "normal", "hard", "expert"].includes(frame) ? frame : "normal";
  ctx.renderer.toneMappingExposure = game.exposure;
  w.ball.scale.setScalar(1);
  w.ballGlow.scale.set(0.22, 0.22, 1);
  w.tail.forEach((sp) => (sp.visible = false));
  w.fireworks.visible = false;
  w.trail.visible = false;
  w.sprays.clear();
  w.timing.visible = false;
  w.target.visible = false;
  w.zoneM.color.set("#ffffff");
  w.zoneM.opacity = 0.55;
  w.zoneFill.material.color.set("#ffffff");
  w.zoneFill.material.opacity = 0.05;
  w.ballGlow.visible = true;
  w.ball.visible = true;
  w.lens.visible = false;
  w.fielders.forEach((f) => (f.glow.material.opacity = 0));

  // lens placement (camera space): lower right of the world, above the controls
  const lensAt = (kind, spinT) => {
    w.lens.visible = true;
    const dist = 3;
    const vh = 2 * dist * Math.tan((camera.fov * D2R) / 2);
    const px = vh / Hh; // world units per px
    const rpx = 44;
    w.lens.scale.setScalar(rpx * px);
    w.lens.position.set((Wd / 2 - 16 - rpx) * px, (-Hh / 2 + rpx + 64) * px, -dist);
    const [, axisTilt] = PITCH_SPIN[kind];
    w.lensBall.rotation.set(0, 0, 0);
    w.lensBall.rotateZ(axisTilt);
    w.lensBall.rotateX(spinT);
    w.spinArrow.rotation.set(0, 0, axisTilt + 0.3);
    const a = axisTilt + 0.3 + Math.PI * 0.9;
    w.arrowHead.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.05);
    w.arrowHead.rotation.set(0, 0, a);
  };
  const lensLabel = (kind) =>
    `<div class="hud" style="right:10px;bottom:${12}px;flex-direction:column;align-items:flex-end;gap:4px">${pill(`<span class="gd">Read</span> ${PITCH_SPIN[kind][0]}`)}</div>`;

  const tag = (v, html, cls = "", dx = 0, dy = 0) => {
    const p = ctx.project(v);
    const x = Math.max(80, Math.min(Wd - 80, p.x + dx));
    return `<div class="tag3d" style="left:${x}px;top:${p.y + dy}px">${pill(html, cls)}</div>`;
  };
  const topHud = (board, radarHtml) =>
    `<div class="hud" style="left:10px;top:10px">${board}</div><div class="hud" style="right:10px;top:10px">${radarHtml}</div>`;

  const out = { header: { score: 0, frac: 0.95 } };
  posePitcher(w, "set");
  poseBatter(w, "stance");

  // the pitch's colour on its wake: what the seams say, carried behind the ball
  const WAKE = {
    fast: "#eef2ff",
    curve: "#ff5a6e",
    slider: "#22e4ff",
    change: "#9fe870",
    split: "#e2c07a",
  };
  const setBall = (curve, u, spin = 0, kind = "fast") => {
    const p = curve.getPoint(u);
    w.ball.position.copy(p);
    w.ball.rotation.set(spin, 0.4, 0.2);
    w.ballGlow.position.copy(p);
    w.tail.forEach((sp, i) => {
      const uu = u - (i + 1) * 0.011;
      sp.visible = uu > 0.02;
      if (!sp.visible) return;
      sp.position.copy(curve.getPoint(uu));
      sp.material.color.set(WAKE[kind]);
      sp.material.opacity = 0.85 * (1 - i / w.tail.length);
      const k = 0.09 * (1 - (i / w.tail.length) * 0.5);
      sp.scale.set(k, k, 1);
    });
  };
  // a batted ball's size in flight: the sim's own px (6.5 at contact down to 1.2 at the landing, a touch
  // larger on the outfield), turned into this camera's world units at the ball's distance
  const flightScale = (p, u) => {
    camera.updateMatrixWorld();
    const pxR = Math.max(1.1, 6.5 * (1 - u) + 1.2 * u) * (u > 0.3 ? 1.3 : 1);
    const d = camera.position.distanceTo(p);
    const perPx = (2 * d * Math.tan((camera.fov * D2R) / 2)) / Hh;
    // a soft halo about 9 px round it so the eye finds it (an effect: the ball's own edge stays at sim size)
    w.ballGlow.scale.set(perPx * 18, perPx * 18, 1);
    return (pxR * perPx) / SIM_BALL_R;
  };

  if (frame === "start") {
    posePitcher(w, "set");
    const ang = placeFielders(w, 0);
    w.ball.visible = false;
    w.ballGlow.visible = false;
    const g = gesture(
      [
        [Wd * 0.3, Hh + 70],
        [Wd * 0.6, Hh + 50],
      ],
      { curve: `M${Wd * 0.42} ${Hh + 108} Q ${Wd * 0.62} ${Hh + 60} ${Wd * 0.84} ${Hh + 92}` },
    );
    out.world =
      topHud(countBoard(0, 0, 0, 0), radar(ang, -1, "Straight up")) +
      `<div class="coach" style="left:50%;transform:translateX(-50%);top:${Hh * 0.4}px;width:${Math.min(310, Wd - 40)}px">Swing or take<small>Swipe the pad as the ball arrives. Swipe towards a lit gap to place it. Leave a ball outside the zone.</small></div>` +
      g;
    out.controls = controls("power", ctx.screenH);
    out.header = { score: 0, frac: 1 };
  } else if (frame === "play1" || ["easy", "normal", "hard", "expert"].includes(frame)) {
    const kind = {
      easy: "change",
      normal: "curve",
      hard: "slider",
      expert: "split",
      play1: "curve",
    }[frame];
    posePitcher(w, "release");
    poseBatter(w, "load");
    const shift = { easy: 0, normal: 12, hard: 14, expert: 18, play1: 12 }[frame];
    const ang = placeFielders(w, shift, { deep: lv === "expert" });
    const endX = kind === "slider" ? 0.16 : kind === "split" ? -0.02 : 0.06;
    const endY = kind === "split" ? 0.56 : kind === "curve" ? 0.72 : 0.86;
    const c = pitchPath(kind, endX, endY);
    const u = lv === "easy" ? 0.68 : 0.6;
    setBall(c, u, 1.2, kind);
    // where it will cross (Easy and Normal show it)
    w.target.position.set(endX, endY, 0.01);
    w.target.visible = lv === "easy";
    if (lv === "easy") {
      w.timing.visible = true;
      w.timing.position.copy(w.ball.position);
      w.timing.lookAt(camera.position);
      w.timing.scale.setScalar(1.5);
    }
    let extra = "";
    if (lv === "easy" || lv === "normal") {
      lensAt(kind, 0.8);
      extra += lensLabel(kind);
    }
    if (lv === "hard") {
      // tunnelling: the ghost of the fastball on the same early line
      const ghost = pitchPath("fast", 0.0, 0.95);
      const pts = [];
      for (let k = 0; k <= 30; k++) pts.push(ghost.getPoint(0.25 + (k / 30) * 0.75));
      setTube(w.trail, pts, 0.012);
      w.trail.material.color.set("#9fb6ff");
      w.trail.material.opacity = 0.35;
      extra += tag(
        ghost.getPoint(0.85).add(new THREE.Vector3(0.2, 0.05, 0)),
        `<span style="color:#9fb6ff">Same tunnel</span>`,
      );
    }
    if (lv === "expert") {
      w.fielders[5].glow.material.opacity = 0.8;
      extra += tag(
        dirOf(ang[5][0], ang[5][1], 0),
        `<span class="gd">Climbs the wall</span>`,
        "",
        0,
        26,
      );
      extra += tag(w.pitcher.g.position.clone().add(new THREE.Vector3(0, 3, 0)), `Low arm slot`);
    }
    const counts = { easy: [1, 0], normal: [2, 1], hard: [1, 2], expert: [3, 2], play1: [2, 1] }[
      frame
    ];
    const shiftName = shift === 0 ? "Straight up" : shift > 15 ? "Deep pull shift" : "Pull shift";
    out.world =
      topHud(countBoard(counts[0], counts[1], 1, 2, [1, 0, 0]), radar(ang, -1, shiftName)) + extra;
    out.controls = controls("power", ctx.screenH);
    out.header = { score: 64, frac: 0.62 };
  } else if (frame === "play2") {
    posePitcher(w, "release");
    poseBatter(w, "follow");
    const ang = placeFielders(w, 12, { hot: 3 });
    camera.fov = tall ? 50 : 46;
    camera.position.set(2, 20, 24);
    camera.lookAt(3, 0, -52);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const hit = hitPath(18, 84, 9);
    const pts = [];
    for (let k = 0; k <= 40; k++) pts.push(hit.getPoint((k / 40) * 0.72));
    setTube(w.trail, pts, 0.05);
    w.trail.material.color.set("#e2c07a");
    w.trail.material.opacity = 0.9;
    const p = hit.getPoint(0.72);
    w.ball.position.copy(p);
    const fs2 = flightScale(p, 0.72);
    w.ball.scale.setScalar(fs2);
    w.ballGlow.position.copy(p);
    const land = dirOf(18, 84, 0);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 3.2, 40),
      new THREE.MeshBasicMaterial({
        color: "#e2c07a",
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(land).add(new THREE.Vector3(0, 0.1, 0));
    w.sprays.add(ring);
    out.world =
      topHud(countBoard(2, 1, 1, 3, [0, 1, 0]), radar(ang, 3, "Pull shift")) +
      tag(land.clone().add(new THREE.Vector3(0, 9, 0)), `<b>Gap hit, double</b>`, "gold") +
      tag(new THREE.Vector3(0.9, 1.0, -1.2), `<span class="cy">Perfect contact</span>`, "", 30, 0);
    out.controls = controls("power", ctx.screenH, true);
    out.header = { score: 98, frac: 0.5 };
  } else if (frame === "win") {
    posePitcher(w, "set");
    poseBatter(w, "follow");
    const ang = placeFielders(w, 12, { gaps: false });
    camera.fov = tall ? 50 : 46;
    camera.position.set(2, 8, 16);
    camera.lookAt(-14, 16, -100);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const hit = hitPath(-16, 132, 42);
    const pts = [];
    for (let k = 0; k <= 50; k++) pts.push(hit.getPoint((k / 50) * 0.86));
    setTube(w.trail, pts, 0.09);
    w.trail.material.color.set("#ffd36a");
    w.trail.material.opacity = 0.95;
    const p = hit.getPoint(0.86);
    w.ball.position.copy(p);
    const fsw = flightScale(p, 0.86);
    w.ball.scale.setScalar(fsw);
    w.ballGlow.position.copy(p);
    w.fireworks.visible = true;
    ctx.renderer.toneMappingExposure = 1.15;
    out.edge = "win";
    out.world =
      topHud(countBoard(0, 0, 2, 7, [0, 0, 0]), radar(ang, -1, "Pull shift")) +
      `<div class="finish win" style="top:${Hh * 0.42}px"><div class="big">Home run!</div><div class="small">412 ft to left, three runs in</div></div>`;
    out.controls = controls("power", ctx.screenH, true);
    out.header = { score: 186, frac: 0.08, seconds: 6 };
  } else if (frame === "loss") {
    posePitcher(w, "release");
    poseBatter(w, "take");
    const ang = placeFielders(w, 12, { gaps: false });
    const c = pitchPath("fast", 0.17, 0.98);
    setBall(c, 1, 0.3, "fast");
    w.zoneM.color.set("#ff3b5c");
    w.zoneM.opacity = 0.95;
    w.zoneFill.material.color.set("#e5243f");
    w.zoneFill.material.opacity = 0.22;
    ctx.renderer.toneMappingExposure = 0.6;
    out.edge = "loss";
    out.world =
      topHud(countBoard(2, 2, 3, 2, [1, 1, 1]), radar(ang, -1, "Pull shift")) +
      `<div class="finish loss" style="top:${Hh * 0.38}px"><div class="big">Strike three</div><div class="small">Bases loaded, caught looking. Three out.</div></div>`;
    out.controls = controls("contact", ctx.screenH);
    out.header = { score: 71, frac: 0.2 };
  } else if (frame === "reveal") {
    posePitcher(w, "set");
    poseBatter(w, "follow");
    w.ball.visible = false;
    w.ballGlow.visible = false;
    placeFielders(w, 12, { gaps: false });
    camera.fov = tall ? 50 : 46;
    camera.position.set(0, 52, 26);
    camera.lookAt(0, 0, -52);
    camera.updateProjectionMatrix();
    const hits = [
      [-16, 132, 40, "#ffd36a"],
      [22, 128, 38, "#ffd36a"],
      [18, 84, 9, "#22e4ff"],
      [-22, 70, 7, "#22e4ff"],
      [5, 60, 6, "#22e4ff"],
      [-8, 46, 4, "#22e4ff"],
      [30, 34, 3, "#eef2ff"],
      [-2, 40, 18, "#8f9bbf"],
    ];
    for (const [deg, dist, apex, col] of hits) {
      const h = hitPath(deg, dist, apex);
      const pts = [];
      for (let k = 0; k <= 40; k++) pts.push(h.getPoint(k / 40));
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.35, 8, false),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 }),
      );
      w.sprays.add(tube);
      const dot = new THREE.Mesh(
        new THREE.CircleGeometry(1.6, 24),
        new THREE.MeshBasicMaterial({ color: col }),
      );
      dot.rotation.x = -Math.PI / 2;
      dot.position.copy(dirOf(deg, Math.min(dist, 120), 0.2));
      w.sprays.add(dot);
    }
    out.world = `<div class="hud" style="left:12px;bottom:${tall ? 84 : 70}px">${pill(`<b class="gd">2</b> home runs`)}${pill(`<b class="cy">4</b> gap hits`)}${pill(`<b>3</b> good takes`)}</div>`;
    out.reveal = {
      score: 172,
      line: "7 runs, 2 home runs",
      outcome: "Charged",
      sub: "Practice, Normal",
    };
  } else if (frame === "clip") {
    // 0–0.7 wind-up, 0.7–1.35 curveball in, 1.3 swing, 1.35–3.6 double into the gap (camera rises),
    // 3.8–4.9 a ball off the plate, taken; 5.1–5.7 fastball, 5.7–8 home run.
    const ease = (x) => x * x * (3 - 2 * x);
    let html = "";
    let counts = [1, 1, 1];
    let runs = 2;
    let score = 64;
    let hot = -1;
    let ang;
    if (t < 3.7) {
      ang = placeFielders(w, 12, { hot: t > 1.4 ? 3 : -1 });
      hot = t > 1.4 ? 3 : -1;
      if (t < 0.7) {
        posePitcher(w, "windup");
        w.ball.visible = false;
        w.ballGlow.visible = false;
      } else if (t < 1.33) {
        posePitcher(w, "release");
        poseBatter(w, t > 1.15 ? "load" : "stance");
        const u = (t - 0.7) / 0.63;
        setBall(pitchPath("curve", 0.06, 0.72), u, u * 20, "curve");
        lensAt("curve", u * 20);
        html += lensLabel("curve");
      } else {
        posePitcher(w, "release");
        poseBatter(w, t < 1.45 ? "contact" : "follow");
        const u = Math.min(1, (t - 1.33) / 1.6);
        const hit = hitPath(18, 84, 9);
        const pts = [];
        for (let k = 0; k <= 30; k++) pts.push(hit.getPoint((k / 30) * Math.max(0.02, u)));
        setTube(w.trail, pts, 0.05);
        w.trail.material.color.set("#e2c07a");
        const p = hit.getPoint(u);
        w.ball.position.copy(p);
        w.ballGlow.position.copy(p);
        // camera rises to follow
        const k = ease(Math.min(1, (t - 1.4) / 1.4));
        camera.position.set(0.7 + k * 1.3, 4.3 + k * 15.7, 8.2 + k * 15.8);
        camera.lookAt(k * 3, -3.2 + k * 3.2, -30 - k * 22);
        camera.fov = (tall ? 40 : 37) + k * 10;
        camera.updateProjectionMatrix();
        const s = flightScale(p, u);
        w.ball.scale.setScalar(s);
        if (u > 0.98) {
          html += tag(dirOf(18, 84, 9), `<b>Gap hit, double</b>`, "gold");
          runs = 3;
          score = 98;
          counts = [0, 0, 1];
        }
        if (t < 1.75)
          html += tag(
            new THREE.Vector3(0.9, 1.0, -1.2),
            `<span class="cy">Perfect contact</span>`,
            "",
            30,
            0,
          );
      }
    } else if (t < 5.0) {
      ang = placeFielders(w, -10, {});
      runs = 3;
      score = 98;
      counts = [0, 0, 1];
      if (t < 3.95) {
        posePitcher(w, "set");
        w.ball.visible = false;
        w.ballGlow.visible = false;
        html += `<div class="hud" style="left:50%;transform:translateX(-50%);top:${Hh * 0.3}px">${pill(`<span class="cy">New batter: shift moves</span>`)}</div>`;
      } else {
        posePitcher(w, "release");
        poseBatter(w, "take");
        const u = Math.min(1, (t - 3.95) / 0.6);
        setBall(pitchPath("slider", 0.42, 0.7), u, u * 18, "slider");
        lensAt("slider", u * 18);
        html += lensLabel("slider");
        if (u >= 1) {
          html += tag(
            new THREE.Vector3(0.42, 1.0, 0.3),
            `<span class="gd">Good eye</span>`,
            "",
            0,
            -20,
          );
          counts = [1, 0, 1];
          score = 102;
        }
      }
    } else {
      ang = placeFielders(w, -10, { gaps: t < 5.7 });
      runs = 3;
      counts = [1, 0, 1];
      score = 102;
      if (t < 5.65) {
        posePitcher(w, t < 5.2 ? "windup" : "release");
        poseBatter(w, t > 5.5 ? "load" : "stance");
        if (t < 5.2) {
          w.ball.visible = false;
          w.ballGlow.visible = false;
        } else {
          const u = (t - 5.2) / 0.45;
          setBall(pitchPath("fast", 0.0, 0.9), u, u * 30, "fast");
          lensAt("fast", u * 30);
          html += lensLabel("fast");
        }
      } else {
        posePitcher(w, "release");
        poseBatter(w, t < 5.75 ? "contact" : "follow");
        const u = Math.min(1, (t - 5.65) / 1.9);
        const hit = hitPath(-16, 132, 42);
        const pts = [];
        for (let k = 0; k <= 40; k++) pts.push(hit.getPoint((k / 40) * Math.max(0.02, u * 0.9)));
        setTube(w.trail, pts, 0.09);
        w.trail.material.color.set("#ffd36a");
        const p = hit.getPoint(u * 0.9);
        w.ball.position.copy(p);
        w.ballGlow.position.copy(p);
        const k = ease(Math.min(1, (t - 5.7) / 1.6));
        camera.position.set(0.7 - k * 2, 4.3 + k * 10, 8.2 + k * 6);
        camera.lookAt(0, -3.2 + k * 12, -30 - k * 30);
        const s = flightScale(p, u);
        w.ball.scale.setScalar(s);
        if (u > 0.85) {
          w.fireworks.visible = true;
          html += `<div class="finish win" style="top:${Hh * 0.42}px"><div class="big">Home run!</div><div class="small">Two runs in</div></div>`;
          runs = 5;
          score = 131;
          out.edge = "win";
        }
      }
    }
    camera.updateMatrixWorld();
    out.world =
      topHud(
        countBoard(counts[0], counts[1], counts[2], runs, [1, 0, 0]),
        radar(ang, hot, t < 3.7 ? "Pull shift" : "Oppo shift"),
      ) + html;
    out.controls = controls("power", ctx.screenH, (t > 1.25 && t < 1.6) || (t > 5.6 && t < 5.95));
    out.header = { score, frac: 0.62 - t * 0.01 };
  }
  if (["easy", "normal", "hard", "expert"].includes(frame))
    out.header.sub = `Practice, ${ctx.level}`;
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;
