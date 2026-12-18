// Top Bins (freekick): 3D free kicks in a night stadium. Gallery scene only.
import * as THREE from "three";
import { canvasTex, glowSprite, std, phys, gesture, pill, rng } from "../kit.js";

const D2R = Math.PI / 180;
const GOAL_Z = -22;
const WALL_Z = -9.15;
const POST = 3.66;
const BAR = 2.44;
const BALL0 = new THREE.Vector3(0.8, 0.11, 0);
const HOOP = new THREE.Vector3(-3.0, 1.98, GOAL_Z + 0.05);
const PASS_SPOT = new THREE.Vector3(-0.35, 0.11, -3.2);

const game = {
  id: "freekick",
  name: "Top Bins",
  family: "sports",
  familyName: "Sports",
  exposure: 1.0,
  envIntensity: 0.5,
  oneLine:
    "Ten free kicks under the floodlights, in 3D behind the ball. Draw the shot: the line is the path, its bend the curl, its length the power. The keeper reads your last kick, the wall jumps, and before each kick you choose: strike it direct, or square it to a runner and hit it first time.",
  motif:
    '<path fill-rule="evenodd" d="M2 4h20v13h-2.2V6.2H4.2V17H2Z"/><path d="M15.2 7.8A2.3 2.3 0 1 0 19.8 7.8A2.3 2.3 0 1 0 15.2 7.8ZM16.4 7.8A1.1 1.1 0 1 1 18.6 7.8A1.1 1.1 0 1 1 16.4 7.8Z" fill-rule="evenodd"/><path d="M5 19.3A2.2 2.2 0 1 0 9.4 19.3A2.2 2.2 0 1 0 5 19.3Z"/><path d="M8.6 17.6Q12 11 15.6 9.4L16.4 10.6Q13 12.4 10 18.2Z"/>',
  round2:
    "Round 2: the camera drops low and close behind the ball, so the goal, keeper and wall fill the top of the screen and the drawn line runs up from the bottom. The keeper’s read is now a cyan ghost of the dive he has guessed, the wall’s jump lights rings on the turf, and the hoop is a solid gold rim with its own light.",
  captions: {
    start:
      "Low behind the ball: the wall, the keeper and the gold hoop in the top corner fill the top of the screen. The coach shows the stroke; the bar below picks Direct or Short pass before each kick.",
    play1:
      "A drawn shot bends round the end of the wall into the hoop. The keeper’s read is in the world: a cyan ghost of the dive he expects, to the side your last goal went.",
    play2:
      "Short pass: the ball is squared and the runner meets it in the gold ring. The wall is in the air, cyan rings under their boots, so low is on.",
    win: "Tenth kick through the hoop into the top bin: the rim flares, the net bulges and the keeper is beaten at full stretch. In-world win.",
    loss: "He read it: the keeper lands exactly on his cyan ghost and holds the ball, and the stadium dims under a red edge. In-world loss.",
    reveal:
      "Reveal B: the goal mouth from the penalty spot, every kick marked where it crossed the line; gold rings are top bins.",
    easy: "Easy: a wall of three, a big hoop, a slow keeper who doesn’t read, still air.",
    normal:
      "Normal: a wall of four that jumps on some kicks; the keeper’s ghost shows the way your last goal went.",
    hard: "Hard: rain (less curl, a skidding bounce), a wall of five with one late jumper, the keeper reads your last two kicks.",
    expert:
      "Expert: wind on the flags, a smaller hoop, a defender closing the runner, and a keeper who feints: his body leans one way, his ghost shows the other.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 120 : 110),
};

/* ---------------- textures ---------------- */

function pitchTex() {
  const r = rng(3);
  return canvasTex(
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#2b7a31" : "#348c39";
        g.fillRect(i * 64, 0, 64, 512);
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(10,50,15,0.18)" : "rgba(140,210,120,0.1)";
        g.fillRect(r() * 512, r() * 512, 1.4, 3);
      }
    },
    { repeat: [10, 10] },
  );
}
function netTex() {
  return canvasTex(
    256,
    256,
    (g) => {
      g.clearRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(255,255,255,0.75)";
      g.lineWidth = 2.2;
      for (let i = -256; i < 512; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + 256, 256);
        g.stroke();
        g.beginPath();
        g.moveTo(i + 256, 0);
        g.lineTo(i, 256);
        g.stroke();
      }
    },
    { repeat: [8, 3] },
  );
}
function crowdTex(seed) {
  const r = rng(seed);
  return canvasTex(
    1024,
    256,
    (g) => {
      g.fillStyle = "#0c1122";
      g.fillRect(0, 0, 1024, 256);
      for (let row = 0; row < 26; row++) {
        g.fillStyle = "rgba(255,255,255,0.04)";
        g.fillRect(0, row * 10, 1024, 2);
        for (let i = 0; i < 160; i++) {
          const cols = [
            "#b3243c",
            "#e9ecf3",
            "#c43040",
            "#2a3a6a",
            "#e2c07a",
            "#7a1a2a",
            "#1c2442",
          ];
          g.fillStyle = cols[Math.floor(r() * cols.length)];
          g.globalAlpha = 0.25 + r() * 0.4;
          g.fillRect(i * 6.4 + r() * 2, row * 10 + 3 + r() * 2, 3.5, 4.5);
        }
      }
      g.globalAlpha = 1;
    },
    { repeat: [4, 2] },
  );
}
function boardTex(colA, colB) {
  return canvasTex(
    1024,
    64,
    (g) => {
      g.fillStyle = "#05070e";
      g.fillRect(0, 0, 1024, 64);
      g.font = "italic 900 44px Archivo";
      g.textBaseline = "middle";
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? colA : colB;
        g.fillText(i % 2 ? "JOULZ" : "TOP BINS", 20 + i * 172, 34);
      }
    },
    { repeat: [3, 1] },
  );
}

/* ---------------- figures ---------------- */

const BONES = [
  ["pelvis", "chest", 0.17, "shirt"],
  ["hipL", "kneeL", 0.085, "shorts"],
  ["kneeL", "footL", 0.07, "sock"],
  ["hipR", "kneeR", 0.085, "shorts"],
  ["kneeR", "footR", 0.07, "sock"],
  ["shL", "elL", 0.065, "shirt"],
  ["elL", "haL", 0.055, "skin"],
  ["shR", "elR", 0.065, "shirt"],
  ["elR", "haR", 0.055, "skin"],
  ["hipL", "hipR", 0.12, "shorts"],
  ["shL", "shR", 0.085, "shirt"],
];
const UP = new THREE.Vector3(0, 1, 0);

function makeFigure(mats) {
  const g = new THREE.Group();
  const parts = {};
  for (const [a, b, r, m] of BONES) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1, 6, 12), mats[m]);
    mesh.castShadow = true;
    g.add(mesh);
    parts[`${a}-${b}`] = { mesh, r, len: 1 };
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), mats.skin);
  head.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.117, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.hair,
  );
  const shoes = [0, 1].map(() => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.26), mats.shoe);
    s.castShadow = true;
    g.add(s);
    return s;
  });
  const gloves = mats.glove
    ? [0, 1].map(() => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), mats.glove);
        g.add(s);
        return s;
      })
    : null;
  g.add(head, hair);
  return { g, parts, head, hair, shoes, gloves };
}
function setFigure(f, j) {
  for (const [a, b] of BONES) {
    const p = f.parts[`${a}-${b}`];
    const A = new THREE.Vector3(...j[a]);
    const B = new THREE.Vector3(...j[b]);
    const d = B.clone().sub(A);
    const L = Math.max(0.01, d.length());
    if (Math.abs(p.len - L) > 1e-4) {
      p.mesh.geometry.dispose();
      p.mesh.geometry = new THREE.CapsuleGeometry(p.r, L, 6, 12);
      p.len = L;
    }
    p.mesh.position.copy(A).add(B).multiplyScalar(0.5);
    p.mesh.quaternion.setFromUnitVectors(UP, d.normalize());
  }
  f.head.position.set(...j.head);
  f.hair.position.set(j.head[0], j.head[1] + 0.012, j.head[2] - 0.01);
  f.shoes[0].position.set(j.footL[0], j.footL[1] - 0.03, j.footL[2] + 0.05);
  f.shoes[1].position.set(j.footR[0], j.footR[1] - 0.03, j.footR[2] + 0.05);
  if (f.gloves) {
    f.gloves[0].position.set(...j.haL);
    f.gloves[1].position.set(...j.haR);
  }
}
function base() {
  return {
    pelvis: [0, 0.95, 0],
    chest: [0, 1.33, 0.01],
    hipL: [0.11, 0.92, 0],
    hipR: [-0.11, 0.92, 0],
    kneeL: [0.13, 0.5, 0.03],
    kneeR: [-0.13, 0.5, 0.03],
    footL: [0.14, 0.07, 0],
    footR: [-0.14, 0.07, 0],
    shL: [0.2, 1.44, 0],
    shR: [-0.2, 1.44, 0],
    elL: [0.24, 1.18, 0.04],
    elR: [-0.24, 1.18, 0.04],
    haL: [0.22, 0.94, 0.1],
    haR: [-0.22, 0.94, 0.1],
    head: [0, 1.66, 0.01],
  };
}
function wallPose(jump = 0) {
  const j = base();
  j.elL = [0.16, 1.12, 0.16];
  j.elR = [-0.16, 1.12, 0.16];
  j.haL = [0.04, 0.9, 0.2];
  j.haR = [-0.04, 0.92, 0.2];
  if (jump > 0) {
    j.kneeL = [0.12, 0.58, 0.16];
    j.kneeR = [-0.12, 0.58, 0.16];
    j.footL = [0.13, 0.2, -0.06];
    j.footR = [-0.13, 0.2, -0.06];
  }
  return j;
}
function keeperPose(kind) {
  const j = base();
  if (kind === "ready") {
    j.kneeL = [0.24, 0.52, 0.14];
    j.kneeR = [-0.24, 0.52, 0.14];
    j.footL = [0.3, 0.07, 0];
    j.footR = [-0.3, 0.07, 0];
    j.pelvis = [0, 0.86, 0];
    j.hipL = [0.11, 0.84, 0];
    j.hipR = [-0.11, 0.84, 0];
    j.chest = [0, 1.24, 0.1];
    j.shL = [0.2, 1.36, 0.08];
    j.shR = [-0.2, 1.36, 0.08];
    j.head = [0, 1.57, 0.12];
    j.elL = [0.4, 1.2, 0.2];
    j.elR = [-0.4, 1.2, 0.2];
    j.haL = [0.46, 1.32, 0.34];
    j.haR = [-0.46, 1.32, 0.34];
  } else {
    // dive: arms stretched over the head (the whole figure is then tipped)
    j.elL = [0.26, 1.7, 0.04];
    j.elR = [-0.18, 1.72, 0.04];
    j.haL = [0.3, 1.98, 0.06];
    j.haR = [-0.1, 2.0, 0.06];
    j.kneeR = [-0.2, 0.52, 0.12];
    j.footR = [-0.32, 0.14, 0.02];
  }
  return j;
}
function runPose(phase) {
  const j = base();
  const s = Math.sin(phase);
  j.chest = [0, 1.3, 0.12];
  j.head = [0, 1.62, 0.18];
  j.kneeL = [0.12, 0.55, 0.2 * s + 0.08];
  j.footL = [0.13, 0.12 + Math.max(0, -s) * 0.18, 0.32 * s - 0.08];
  j.kneeR = [-0.12, 0.55, -0.2 * s + 0.08];
  j.footR = [-0.13, 0.12 + Math.max(0, s) * 0.18, -0.32 * s - 0.08];
  j.elL = [0.26, 1.2, -0.2 * s];
  j.haL = [0.24, 1.08, -0.05 * s + 0.12];
  j.elR = [-0.26, 1.2, 0.2 * s];
  j.haR = [-0.24, 1.08, 0.05 * s + 0.12];
  return j;
}
function strikePose() {
  const j = runPose(0);
  j.kneeR = [-0.12, 0.6, 0.3];
  j.footR = [-0.1, 0.3, 0.55];
  j.footL = [0.16, 0.07, 0];
  j.kneeL = [0.15, 0.5, 0.1];
  j.elL = [0.4, 1.28, 0.05];
  j.haL = [0.55, 1.2, 0.1];
  return j;
}

/* ---------------- scene ---------------- */

async function setup(ctx) {
  const { scene } = ctx;
  scene.background = new THREE.Color("#04060d");
  scene.fog = new THREE.Fog("#070b18", 60, 160);

  scene.add(new THREE.HemisphereLight("#9fb6ff", "#0c1a10", 0.5));
  const key = new THREE.DirectionalLight("#fff6e6", 2.4);
  key.position.set(20, 40, 18);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -14,
    right: 14,
    top: 8,
    bottom: -30,
    near: 5,
    far: 120,
  });
  key.shadow.bias = -0.0005;
  key.target.position.set(0, 0, -11);
  scene.add(key, key.target);
  const key2 = new THREE.DirectionalLight("#cfdcff", 1.2);
  key2.position.set(-25, 35, 10);
  scene.add(key2);
  const goalLight = new THREE.PointLight("#fff2da", 40, 30, 1.6);
  goalLight.position.set(0, 9, -16);
  scene.add(goalLight);

  const W = new THREE.Group();
  scene.add(W);

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    std("#348c39", 0.9, 0, { map: pitchTex() }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.z = -30;
  pitch.receiveShadow = true;
  W.add(pitch);
  const chalk = new THREE.MeshStandardMaterial({
    color: "#f4f6f0",
    roughness: 0.7,
    emissive: "#666",
    emissiveIntensity: 0.5,
  });
  const line = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), chalk);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.012, z);
    W.add(m);
  };
  line(70, 0.12, 0, GOAL_Z); // goal line
  line(40.3, 0.12, 0, GOAL_Z + 16.5); // box
  line(0.12, 16.5, -20.15, GOAL_Z + 8.25);
  line(0.12, 16.5, 20.15, GOAL_Z + 8.25);
  line(18.3, 0.12, 0, GOAL_Z + 5.5);
  line(0.12, 5.5, -9.15, GOAL_Z + 2.75);
  line(0.12, 5.5, 9.15, GOAL_Z + 2.75);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), chalk);
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(0, 0.013, GOAL_Z + 11);
  W.add(spot);
  const arc = new THREE.Mesh(
    new THREE.RingGeometry(9.09, 9.21, 64, 1, (37 + 180) * D2R, 106 * D2R),
    chalk,
  );
  arc.rotation.x = -Math.PI / 2;
  arc.position.set(0, 0.012, GOAL_Z + 11);
  arc.rotation.z = Math.PI;
  W.add(arc);

  // goal
  const postM = phys("#ffffff", { roughness: 0.25, clearcoat: 1 });
  const goal = new THREE.Group();
  goal.position.z = GOAL_Z;
  W.add(goal);
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, BAR, 16), postM);
    p.position.set(sx * POST, BAR / 2, 0);
    p.castShadow = true;
    goal.add(p);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, POST * 2 + 0.12, 16), postM);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = BAR;
  goal.add(bar);
  const netM = new THREE.MeshBasicMaterial({
    map: netTex(),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    opacity: 0.8,
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(POST * 2, BAR, 24, 8), netM);
  back.position.set(0, BAR / 2 - 0.2, -2.0);
  back.rotation.x = -0.12;
  goal.add(back);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(POST * 2, 2.0), netM);
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(0, BAR, -1.0);
  goal.add(roof);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(2.0, BAR), netM);
    side.rotation.y = Math.PI / 2;
    side.position.set(sx * POST, BAR / 2, -1.0);
    goal.add(side);
  }
  const backBase = back.geometry.attributes.position.array.slice();

  // the gold hoop in the top corner
  const hoopM = new THREE.MeshStandardMaterial({
    color: "#f0c96a",
    metalness: 1,
    roughness: 0.2,
    emissive: "#8a6010",
    emissiveIntensity: 0.9,
  });
  const hoop = new THREE.Group();
  hoop.position.copy(HOOP);
  hoop.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.075, 16, 72), hoopM));
  // studs round the rim, so it reads as a made object and not a ring of light
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), hoopM);
    st.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.05);
    hoop.add(st);
  }
  const hoopVeil = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 48),
    new THREE.MeshBasicMaterial({
      color: "#ffd36a",
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  hoop.add(hoopVeil);
  // a bracket arm from the post and the bar: the hoop hangs in the corner
  for (const [ax, ay, len, rz] of [
    [-POST + 0.18, 2.3, 0.55, 0.9],
    [-3.6, 2.42, 0.35, 0],
  ]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 8), hoopM);
    arm.position.set(ax, ay, GOAL_Z + 0.05);
    arm.rotation.z = rz;
    W.add(arm);
  }
  W.add(hoop);
  const hoopGlow = glowSprite("#ffb21a", 1.8, 0.42);
  hoopGlow.position.copy(HOOP);
  W.add(hoopGlow);
  const hoopLight = new THREE.PointLight("#ffc96a", 6, 6, 1.5);
  hoopLight.position.copy(HOOP).add(new THREE.Vector3(0, 0, 0.6));
  W.add(hoopLight);

  // LED boards and stands
  const boards = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 0.9),
    new THREE.MeshBasicMaterial({ map: boardTex("#22e4ff", "#e2c07a") }),
  );
  boards.position.set(0, 1.4, GOAL_Z - 8);
  W.add(boards);
  const crowdM = (s) => std("#ffffff", 0.95, 0, { map: crowdTex(s) });
  for (let k = 0; k < 3; k++) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(90, 12), crowdM(7 + k));
    st.position.set(0, 4.5 + k * 9.5, GOAL_Z - 10 - k * 9);
    st.rotation.x = -0.72;
    W.add(st);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(90, 0.8, 0.4), std("#141a30", 0.5, 0.3));
    fascia.position.set(0, -0.4 + k * 9.5, GOAL_Z - 5.6 - k * 9);
    W.add(fascia);
  }
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(70, 12), crowdM(13 + k));
      st.position.set(sx * (34 + k * 9), 4.5 + k * 9.5, -12);
      st.rotation.y = (-sx * Math.PI) / 2;
      st.rotateX(-0.72);
      W.add(st);
    }
  }
  const roofEdge = new THREE.Mesh(new THREE.BoxGeometry(100, 1.2, 8), std("#0e1324", 0.6, 0.4));
  roofEdge.position.set(0, 31, GOAL_Z - 26);
  W.add(roofEdge);
  for (let i = 0; i < 18; i++) {
    const s = glowSprite("#fff4d6", 3.2, 0.95);
    s.position.set(-42 + i * 5, 30.2, GOAL_Z - 22);
    W.add(s);
  }
  const haze = glowSprite("#9fb6ff", 90, 0.12);
  haze.position.set(0, 26, GOAL_Z - 26);
  W.add(haze);

  // people
  const kit = (shirt, shorts, sock, hair = "#1a120c", glove = null) => ({
    shirt: std(shirt, 0.6),
    shorts: std(shorts, 0.65),
    sock: std(sock, 0.6),
    skin: std("#c48a64", 0.6),
    hair: std(hair, 0.8),
    shoe: std("#0e1016", 0.4),
    ...(glove ? { glove: std(glove, 0.6) } : {}),
  });
  const wall = [];
  for (let i = 0; i < 5; i++) {
    const f = makeFigure(
      kit(
        "#c8202f",
        "#f1f1f1",
        "#c8202f",
        ["#1a120c", "#3b2412", "#0d0d0d", "#6b4a2a", "#1a120c"][i],
      ),
    );
    setFigure(f, wallPose(0));
    f.g.rotation.y = 0;
    W.add(f.g);
    wall.push(f);
  }
  const keeper = makeFigure(kit("#d6ff2e", "#1b1f2a", "#d6ff2e", "#1a120c", "#f2f2f2"));
  W.add(keeper.g);
  // the keeper's read: a cyan ghost of the dive he has guessed, and a lit wedge on the turf
  const ghostM = new THREE.MeshBasicMaterial({
    color: "#22e4ff",
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const ghost = makeFigure({
    shirt: ghostM,
    shorts: ghostM,
    sock: ghostM,
    skin: ghostM,
    hair: ghostM,
    shoe: ghostM,
    glove: ghostM,
  });
  ghost.g.traverse((o) => {
    o.castShadow = false;
    o.renderOrder = 4;
  });
  W.add(ghost.g);
  const readWedge = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 3.2, 40, 1, 0, Math.PI * 0.42),
    new THREE.MeshBasicMaterial({
      color: "#22e4ff",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  readWedge.rotation.x = -Math.PI / 2;
  readWedge.renderOrder = 3;
  W.add(readWedge);
  const readArrow = new THREE.Mesh(
    new THREE.ShapeGeometry(
      (() => {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0.32);
        sh.lineTo(0.5, 0);
        sh.lineTo(0, -0.32);
        sh.lineTo(0.1, 0);
        sh.closePath();
        return sh;
      })(),
    ),
    new THREE.MeshBasicMaterial({
      color: "#22e4ff",
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    }),
  );
  readArrow.renderOrder = 6;
  W.add(readArrow);
  // wall jump: a ring on the turf under each man that grows as he leaves the ground
  const jumpRings = [];
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.3, 32),
      new THREE.MeshBasicMaterial({
        color: "#22e4ff",
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    r.rotation.x = -Math.PI / 2;
    r.renderOrder = 3;
    W.add(r);
    jumpRings.push(r);
  }
  const underGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.5),
    new THREE.MeshBasicMaterial({
      color: "#ffd36a",
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  underGlow.renderOrder = 3;
  W.add(underGlow);
  const runner = makeFigure(kit("#14254d", "#f1f1f1", "#14254d"));
  W.add(runner.g);
  const defender = makeFigure(kit("#c8202f", "#f1f1f1", "#c8202f"));
  W.add(defender.g);

  // ball
  const ballTex = canvasTex(512, 256, (g) => {
    g.fillStyle = "#f6f6f2";
    g.fillRect(0, 0, 512, 256);
    const r = rng(17);
    g.fillStyle = "#14182a";
    for (let i = 0; i < 14; i++) {
      const x = r() * 512;
      const y = 30 + r() * 196;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * 22, y + Math.sin(a) * 22);
      }
      g.fill();
    }
  });
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 40, 24),
    phys("#ffffff", { map: ballTex, roughness: 0.35, clearcoat: 0.6 }),
  );
  ball.castShadow = true;
  W.add(ball);
  const ballGlow = glowSprite("#ffffff", 0.5, 0.3);
  W.add(ballGlow);
  const path = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  path.renderOrder = 5;
  W.add(path);
  const pathTip = glowSprite("#e2c07a", 0.9, 0.9);
  W.add(pathTip);
  const passLine = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: "#22e4ff",
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  W.add(passLine);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1, 48),
    new THREE.MeshBasicMaterial({
      color: "#e2c07a",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  W.add(ring);
  const ringCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 32),
    new THREE.MeshBasicMaterial({
      color: "#e2c07a",
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  ringCore.rotation.x = -Math.PI / 2;
  W.add(ringCore);

  // rain and wind
  const rainGeo = new THREE.BufferGeometry();
  const rr = rng(23);
  const rp = [];
  for (let i = 0; i < 900; i++) {
    const x = (rr() - 0.5) * 16;
    const y = rr() * 10;
    const z = 2 - rr() * 24;
    rp.push(x, y, z, x - 0.05, y - 0.55, z + 0.02);
  }
  rainGeo.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: "#b8ccff", transparent: true, opacity: 0.35 }),
  );
  W.add(rain);
  const flag = new THREE.Group();
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8),
    std("#f2f2f2", 0.4),
  );
  flagPole.position.y = 0.75;
  const flagCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.34, 8, 2),
    new THREE.MeshStandardMaterial({ color: "#e2c07a", side: THREE.DoubleSide, roughness: 0.7 }),
  );
  flagCloth.position.set(-0.25, 1.32, 0);
  const fp = flagCloth.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 9) * 0.06);
  flag.add(flagPole, flagCloth);
  flag.position.set(-6.5, 0, GOAL_Z + 0.4);
  W.add(flag);

  // win sparks
  const sparks = new THREE.Group();
  const sr = rng(5);
  for (let i = 0; i < 60; i++) {
    const s = glowSprite(i % 3 ? "#ffd36a" : "#ffffff", 0.16 + sr() * 0.22, 0.9);
    const a = sr() * Math.PI * 2;
    const r = 0.4 + sr() * 1.6;
    s.position
      .copy(HOOP)
      .add(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.3 + sr() * 0.6));
    sparks.add(s);
  }
  W.add(sparks);
  const marks = new THREE.Group();
  W.add(marks);

  return {
    wall,
    keeper,
    runner,
    defender,
    ball,
    ballGlow,
    path,
    pathTip,
    passLine,
    ring,
    ringCore,
    rain,
    flag,
    sparks,
    marks,
    hoop,
    hoopM,
    hoopGlow,
    hoopLight,
    ghost,
    readWedge,
    readArrow,
    jumpRings,
    underGlow,
    back,
    backBase,
    boards,
    goalLight,
  };
}

/* ---------------- posing helpers ---------------- */

function placeWall(w, n, jump = 0, late = -1) {
  const centre = -1.05;
  const gap = 0.56;
  w.wall.forEach((f, i) => {
    f.g.visible = i < n;
    const x = centre + (i - (n - 1) / 2) * gap;
    const jj = i === late ? jump * 0.25 : jump;
    setFigure(f, wallPose(jj));
    f.g.position.set(x, jj * 0.6, WALL_Z);
    const r = w.jumpRings[i];
    r.visible = i < n && jj > 0.05;
    r.position.set(x, 0.015, WALL_Z + 0.05);
    r.scale.setScalar(1 + jj * 1.1);
    r.material.opacity = 0.35 + jj * 0.55;
    r.material.color.set(i === late ? "#ff9a6a" : "#22e4ff");
  });
  w.underGlow.visible = false;
  w.underGlow.position.set(centre, 0.04 + jump * 0.24, WALL_Z + 0.2);
  w.underGlow.scale.set(n * gap + 0.2, jump * 0.9, 1);
  w.underGlow.material.opacity = 0.42 * jump;
}
// the keeper's read: ghost dive and turf wedge on the side he has guessed (dir -1 left, 1 right)
function showRead(w, dir, k = 1, kx = 0.6) {
  const on = k > 0;
  w.ghost.g.visible = on;
  w.readWedge.visible = on;
  w.readArrow.visible = on;
  if (!on) return;
  setFigure(w.ghost, keeperPose("dive"));
  w.ghost.g.rotation.set(0, 0, -dir * 1.2);
  w.ghost.g.position.set(kx + dir * 1.25, 0.9, GOAL_Z + 0.35);
  w.ghost.g.children.forEach((c) => (c.material.opacity = 0.5 * k));
  w.readWedge.position.set(kx, 0.02, GOAL_Z + 0.5);
  w.readWedge.rotation.set(-Math.PI / 2, 0, dir > 0 ? -0.21 * Math.PI : 0.79 * Math.PI);
  w.readWedge.material.opacity = 0.3 * k;
  w.readArrow.position.set(kx + dir * 0.55, 1.75, GOAL_Z + 0.9);
  w.readArrow.scale.set(dir * 1.2, 1.2, 1);
  w.readArrow.material.opacity = 0.95 * k;
}
function placeKeeper(w, kind, x = 0.6, opts = {}) {
  setFigure(w.keeper, keeperPose(kind === "ready" || kind === "lean" ? "ready" : "dive"));
  w.keeper.g.rotation.set(0, 0, 0);
  w.keeper.g.position.set(x, 0, GOAL_Z + 0.5);
  if (kind === "lean") w.keeper.g.rotation.z = opts.side === "left" ? 0.12 : -0.12;
  if (kind === "dive") {
    // tipped sideways towards opts.dir (-1 left, 1 right), at height opts.h
    w.keeper.g.rotation.z = -opts.dir * 1.25;
    w.keeper.g.position.set(x, opts.h ?? 0.4, GOAL_Z + 0.5);
  }
}
function tube(mesh, pts, r) {
  mesh.geometry.dispose();
  mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, r, 8, false);
  mesh.visible = true;
}
const curlPath = (target = HOOP) =>
  new THREE.CatmullRomCurve3([
    BALL0.clone(),
    new THREE.Vector3(1.0, 1.3, -4.5),
    new THREE.Vector3(0.7, 2.35, -9.15),
    new THREE.Vector3(-1.1, 2.55, -15.5),
    target.clone().add(new THREE.Vector3(0, 0, -0.2)),
  ]);
const lowPath = () =>
  new THREE.CatmullRomCurve3([
    PASS_SPOT.clone(),
    new THREE.Vector3(-0.85, 0.16, -5.5),
    new THREE.Vector3(-1.0, 0.13, WALL_Z),
    new THREE.Vector3(-2.0, 0.2, -16),
    new THREE.Vector3(-3.05, 0.25, GOAL_Z - 0.3),
  ]);

function setNet(w, bulge, at) {
  const pos = w.back.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = w.backBase[i * 3];
    const y = w.backBase[i * 3 + 1];
    const d = Math.hypot(x - at.x, y + 1.02 - at.y);
    pos.setZ(i, -bulge * Math.exp(-(d * d) / 0.5));
  }
  pos.needsUpdate = true;
}

/* ---------------- HUD ---------------- */

function controls(mode, H, hint) {
  return `<div style="display:flex;flex-direction:column;gap:8px;align-items:center;width:100%">
    <div class="seg" style="width:100%;display:flex"><span class="${mode === "direct" ? "on" : ""}" style="flex:1">Direct shot</span><span class="${mode === "pass" ? "on" : ""}" style="flex:1">Short pass</span></div>
    <div class="hint">${hint}</div></div>`;
}
function kicksRow(done) {
  let s = "";
  done.forEach((d, i) => {
    const c = d === 2 ? "#E2C07A" : d === 1 ? "#EEF2FF" : d === 0 ? "#E5243F" : "#1E2640";
    s += `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${c};margin-left:3px"></span>`;
  });
  return s;
}

/* ---------------- pose ---------------- */

const CAM = {
  fov: [19, 24],
  pos: [
    [0.5, 2.4, 10],
    [0.5, 2.7, 10],
  ],
  at: [
    [-0.1, -1.0, -22],
    [-0.1, -1.1, -22],
  ],
};

async function pose(ctx, w, frame, t) {
  const { camera } = ctx;
  const tall = ctx.tall;
  const Wd = ctx.W;
  const Hh = ctx.H;
  // round 2: low and close behind the ball, so the goal, keeper and wall fill the top
  // two-thirds and the drawn line has the bottom third to itself
  camera.fov = CAM.fov[tall ? 1 : 0];
  camera.position.set(...CAM.pos[tall ? 1 : 0]);
  camera.lookAt(...CAM.at[tall ? 1 : 0]);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const lv = ["easy", "normal", "hard", "expert"].includes(frame) ? frame : "normal";
  ctx.renderer.toneMappingExposure = game.exposure;
  w.path.visible = false;
  w.pathTip.visible = false;
  w.passLine.visible = false;
  w.ring.visible = false;
  w.ringCore.visible = false;
  w.rain.visible = lv === "hard";
  w.flag.visible = lv === "expert";
  w.sparks.visible = false;
  w.marks.clear();
  showRead(w, 0, 0);
  w.hoopLight.intensity = 6;
  w.runner.g.visible = false;
  w.defender.g.visible = false;
  w.ball.position.copy(BALL0);
  w.ballGlow.position.copy(BALL0);
  w.ballGlow.visible = true;
  w.hoop.scale.setScalar(lv === "easy" ? 1.3 : lv === "expert" ? 0.75 : 1);
  w.hoopGlow.scale.set(1.8, 1.8, 1);
  w.hoopM.emissiveIntensity = 0.9;
  setNet(w, 0, HOOP);
  placeWall(w, lv === "easy" ? 3 : lv === "hard" || lv === "expert" ? 5 : 4, 0);
  placeKeeper(w, "ready", 0.5);

  const tag = (v, html, cls = "", dx = 0, dy = 0) => {
    const p = ctx.project(v);
    const x = Math.max(70, Math.min(Wd - 70, p.x + dx));
    const y = Math.max(56, p.y + dy);
    return `<div class="tag3d" style="left:${x}px;top:${y}px">${pill(html, cls)}</div>`;
  };
  const hud = (kick, goals, done) =>
    `<div class="hud" style="left:10px;top:10px">${pill(`Kick <b>${kick}</b> of 10`)}${pill(kicksRow(done))}</div><div class="hud" style="right:10px;top:10px">${pill(`Goals <b class="gd">${goals}</b>`)}</div>`;
  const drawPath = (curve, u, r = 0.045) => {
    const pts = [];
    for (let k = 0; k <= 40; k++) pts.push(curve.getPoint((k / 40) * u));
    tube(w.path, pts, r);
    w.path.material.color.set("#ffffff");
    w.pathTip.position.copy(curve.getPoint(u));
    w.pathTip.visible = true;
  };
  const finger = (v) => {
    const p = ctx.project(v);
    return `<svg class="gesture" style="left:0;top:0" width="1" height="1"><circle cx="${p.x}" cy="${p.y + 26}" r="20" fill="rgba(238,242,255,0.18)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${p.x}" cy="${p.y + 26}" r="8" fill="#EEF2FF"/></svg>`;
  };

  const out = { header: { score: 0, frac: 0.95 } };
  const directHint = "Draw from the ball: bend it to curl, longer is harder";
  const passHint = "Square it, then draw the strike as he meets the ring";

  if (frame === "start") {
    const b = ctx.project(BALL0);
    const g = gesture(
      [
        [b.x, b.y],
        [b.x + 40, b.y - 150],
        [b.x - 20, b.y - 290],
      ],
      {
        curve: `M${b.x} ${b.y} C ${b.x + 70} ${b.y - 120}, ${b.x + 40} ${b.y - 250}, ${b.x - 40} ${b.y - 300}`,
      },
    );
    out.world =
      hud(1, 0, Array(10).fill(-1)) +
      g +
      `<div class="coach" style="left:50%;transform:translateX(-50%);top:${Hh * 0.6}px;width:${Math.min(310, Wd - 40)}px">Draw your shot<small>Start on the ball. The line is the path: bend it to curl, make it longer to hit it harder.</small></div>` +
      tag(HOOP.clone().add(new THREE.Vector3(0, 0.75, 0)), `<span class="gd">Top bin</span>`);
    out.controls = controls("direct", ctx.screenH, directHint);
    out.header = { score: 0, frac: 1 };
  } else if (
    frame === "play1" ||
    (["easy", "normal", "hard", "expert"].includes(frame) && frame !== "expert")
  ) {
    const c = curlPath();
    drawPath(c, 1);
    let extra = "";
    if (lv !== "easy") {
      placeKeeper(w, "lean", 0.7, { side: "right" });
      showRead(w, 1, lv === "hard" ? 1 : 0.85, 0.7);
      extra += tag(
        w.keeper.g.position.clone().add(new THREE.Vector3(1.0, 2.45, 0)),
        `Keeper reads <b class="cy">right</b>`,
      );
    } else {
      extra += tag(
        w.keeper.g.position.clone().add(new THREE.Vector3(1.1, 2.1, 0)),
        `Keeper <b class="cy">slow</b>`,
      );
    }
    if (lv === "hard") {
      placeWall(w, 5, 0, 4);
      extra += tag(
        w.wall[4].g.position.clone().add(new THREE.Vector3(0.3, 2.2, 0)),
        `<span style="color:#ff9a6a">Late jumper</span>`,
      );
      extra += `<div class="hud" style="left:10px;top:44px">${pill(`Rain: less curl`)}</div>`;
    }
    extra += tag(c.getPoint(0.22), `Power <b>84%</b>`, "", -70, 0);
    extra += tag(
      c.getPoint(0.62).add(new THREE.Vector3(-0.5, 0.2, 0)),
      `<span class="gd">Curl</span>`,
    );
    extra += finger(c.getPoint(1));
    out.world = hud(4, 3, [2, 1, 0, -1, -1, -1, -1, -1, -1, -1]) + extra;
    out.controls = controls("direct", ctx.screenH, directHint);
    out.header = { score: 52, frac: 0.66 };
  } else if (frame === "play2" || frame === "expert") {
    // short pass: ball squared to the runner, ring closing
    w.ball.position.copy(PASS_SPOT).add(new THREE.Vector3(0.25, 0, -0.1));
    w.ballGlow.position.copy(w.ball.position);
    tube(w.passLine, [BALL0.clone(), new THREE.Vector3(0.3, 0.06, -1.6), PASS_SPOT.clone()], 0.025);
    w.ring.visible = true;
    w.ringCore.visible = true;
    w.ring.position.copy(PASS_SPOT).setY(0.02);
    w.ringCore.position.copy(PASS_SPOT).setY(0.021);
    w.ring.scale.setScalar(0.62);
    w.runner.g.visible = true;
    setFigure(w.runner, runPose(1.2));
    w.runner.g.position.set(-0.8, 0, -2.4);
    w.runner.g.lookAt(PASS_SPOT.x, 0, PASS_SPOT.z);
    placeWall(w, frame === "expert" ? 5 : 4, 1);
    placeKeeper(w, "lean", 0.4, { side: "left" });
    showRead(w, frame === "expert" ? 1 : -1, 0.9, 0.4);
    let extra =
      tag(
        w.runner.g.position.clone().add(new THREE.Vector3(0, 2.1, 0)),
        `<span class="gd">Strike as he meets it</span>`,
      ) +
      tag(
        w.wall[2].g.position.clone().add(new THREE.Vector3(0, 2.35, 0)),
        `<span class="cy">Wall jumps</span>`,
      );
    if (frame === "expert") {
      w.defender.g.visible = true;
      setFigure(w.defender, runPose(2.6));
      w.defender.g.position.set(1.1, 0, -5.2);
      w.defender.g.lookAt(PASS_SPOT.x, 0, PASS_SPOT.z);
      extra += tag(
        w.defender.g.position.clone().add(new THREE.Vector3(0, 2.1, 0)),
        `<span style="color:#ff9a6a">Closing down</span>`,
      );
      extra += `<div class="hud" style="left:10px;top:44px">${pill(`Wind <b class="cy">← 4</b>`)}</div>`;
      extra += tag(
        w.keeper.g.position.clone().add(new THREE.Vector3(0.2, 2.3, 0)),
        `Keeper <b class="cy">feints</b>`,
      );
    }
    out.world = hud(6, 5, [2, 1, 0, 1, 2, -1, -1, -1, -1, -1]) + extra;
    out.controls = controls("pass", ctx.screenH, passHint);
    out.header = { score: 88, frac: 0.48 };
  } else if (frame === "win") {
    w.ball.position.copy(HOOP).add(new THREE.Vector3(0.1, -0.05, -1.6));
    w.ballGlow.position.copy(w.ball.position);
    setNet(w, 0.9, HOOP);
    w.sparks.visible = true;
    w.hoopM.emissiveIntensity = 3;
    w.hoopGlow.scale.set(3.4, 3.4, 1);
    const c = curlPath();
    const pts = [];
    for (let k = 0; k <= 40; k++) pts.push(c.getPoint(0.35 + (k / 40) * 0.65));
    tube(w.path, pts, 0.03);
    w.path.material.color.set("#ffd36a");
    placeKeeper(w, "dive", -1.4, { dir: -1, h: 1.0 });
    ctx.renderer.toneMappingExposure = 1.15;
    out.edge = "win";
    out.world =
      hud(10, 9, [2, 1, 0, 1, 2, 2, 1, 1, 2, 2]) +
      `<div class="finish win" style="top:${Hh * 0.5}px"><div class="big">Top bins!</div><div class="small">Through the hoop, nine from ten</div></div>`;
    out.controls = controls("direct", ctx.screenH, "Round over");
    out.header = { score: 194, frac: 0.06, seconds: 5 };
  } else if (frame === "loss") {
    showRead(w, -1, 0.7, 0.35);
    placeKeeper(w, "dive", -1.2, { dir: -1, h: 1.25 });
    w.keeper.g.updateMatrixWorld();
    w.ball.position.copy(w.keeper.g.localToWorld(new THREE.Vector3(0.1, 2.05, 0.15)));
    w.ballGlow.visible = false;
    ctx.renderer.toneMappingExposure = 0.6;
    w.hoopM.emissiveIntensity = 0.1;
    out.edge = "loss";
    out.world =
      hud(10, 4, [1, 0, 0, 1, 2, 0, 1, 0, 0, 0]) +
      `<div class="finish loss" style="top:${Hh * 0.52}px"><div class="big">Saved</div><div class="small">He read it. Four from ten.</div></div>`;
    out.controls = controls("direct", ctx.screenH, "Round over");
    out.header = { score: 61, frac: 0, seconds: 0 };
  } else if (frame === "reveal") {
    w.ballGlow.visible = false;
    w.ball.visible = false;
    camera.position.set(-0.1, 1.5, -11.8);
    camera.lookAt(-0.1, tall ? 0.5 : 0.6, -22);
    camera.fov = tall ? 66 : 54;
    camera.updateProjectionMatrix();
    placeWall(w, 0);
    const shots = [
      [-3.0, 1.98, 2],
      [-2.7, 2.1, 2],
      [3.1, 2.05, 2],
      [-2.2, 0.4, 1],
      [2.6, 0.5, 1],
      [-1.4, 1.6, 1],
      [0.9, 0.9, 1],
      [-2.9, 0.3, 1],
      [4.3, 2.6, 0],
      [0.3, 1.3, 0],
    ];
    for (const [x, y, k] of shots) {
      const m =
        k === 0
          ? new THREE.Mesh(
              new THREE.RingGeometry(0.1, 0.17, 4),
              new THREE.MeshBasicMaterial({ color: "#e5243f", side: THREE.DoubleSide }),
            )
          : new THREE.Mesh(
              new THREE.RingGeometry(0.15, 0.24, 40),
              new THREE.MeshBasicMaterial({
                color: k === 2 ? "#e2c07a" : "#eef2ff",
                side: THREE.DoubleSide,
              }),
            );
      m.position.set(x, y, GOAL_Z + 0.08);
      if (k === 0) m.rotation.z = Math.PI / 4;
      w.marks.add(m);
      const dot = glowSprite(k === 2 ? "#ffd36a" : k === 1 ? "#ffffff" : "#ff3b5c", 0.7, 0.6);
      dot.position.set(x, y, GOAL_Z + 0.1);
      w.marks.add(dot);
    }
    placeKeeper(w, "ready", 0.2);
    out.world = `<div class="hud" style="left:12px;bottom:${tall ? 84 : 70}px">${pill(`<b class="gd">3</b> top bins`)}${pill(`<b>8</b> goals`)}${pill(`<b class="cy">2</b> under the wall`)}</div>`;
    out.reveal = {
      score: 176,
      line: "8 goals, 3 top bins",
      outcome: "Supercharged",
      sub: "Practice, Normal",
    };
  } else if (frame === "clip") {
    const ease = (x) => x * x * (3 - 2 * x);
    let html = "";
    let goals = 3;
    let score = 52;
    let done = [2, 1, 0, -1, -1, -1, -1, -1, -1, -1];
    let mode = "direct";
    if (t < 3.4) {
      const c = curlPath();
      if (t < 1.0) {
        const u = ease(t / 1.0);
        drawPath(c, Math.max(0.02, u));
        html += finger(c.getPoint(Math.max(0.02, u)));
        placeKeeper(w, "lean", 0.7, { side: "right" });
        showRead(w, 1, 1, 0.7);
        html += tag(
          w.keeper.g.position.clone().add(new THREE.Vector3(1.0, 2.45, 0)),
          `Keeper reads <b class="cy">right</b>`,
        );
        if (u > 0.4)
          html += tag(c.getPoint(0.22), `Power <b>${Math.round(40 + u * 44)}%</b>`, "", -70, 0);
      } else {
        const u = Math.min(1, (t - 1.0) / 1.25);
        const pts = [];
        for (let k = 0; k <= 30; k++)
          pts.push(c.getPoint(Math.max(0, u - 0.3) + (k / 30) * Math.min(0.3, u)));
        if (u > 0.01) tube(w.path, pts, 0.03);
        w.path.material.color.set("#ffd36a");
        const p = c.getPoint(u);
        w.ball.position.copy(p);
        w.ballGlow.position.copy(p);
        const jumpK = t > 1.2 && t < 1.9 ? Math.sin(((t - 1.2) / 0.7) * Math.PI) : 0;
        placeWall(w, 4, jumpK);
        const dk = ease(Math.min(1, Math.max(0, (t - 1.55) / 0.7)));
        if (dk > 0) placeKeeper(w, "dive", 0.7 - dk * 2.2, { dir: -1, h: 0.2 + dk * 0.9 });
        else placeKeeper(w, "lean", 0.7, { side: "right" });
        showRead(w, 1, Math.max(0, 1 - dk * 1.6), 0.7);
        if (u >= 1) {
          const bk = Math.min(1, (t - 2.25) / 0.35);
          w.ball.position.copy(HOOP).add(new THREE.Vector3(0.1, -0.05, -0.3 - bk * 1.3));
          setNet(w, bk * 0.9, HOOP);
          w.sparks.visible = true;
          w.hoopM.emissiveIntensity = 3;
          w.hoopGlow.scale.set(3.4, 3.4, 1);
          html += tag(HOOP.clone().add(new THREE.Vector3(0.6, 0.9, 0)), `<b>Top bin +</b>`, "gold");
          goals = 4;
          score = 68;
          done = [2, 1, 0, 2, -1, -1, -1, -1, -1, -1];
        }
      }
    } else {
      mode = "pass";
      goals = 4;
      score = 68;
      done = [2, 1, 0, 2, -1, -1, -1, -1, -1, -1];
      w.runner.g.visible = true;
      // pass 3.6–4.3, runner arrives 4.5, strike 4.5, low shot 4.5–5.5
      const runK = Math.min(1, Math.max(0, (t - 3.4) / 1.1));
      const from = new THREE.Vector3(-1.9, 0, 0.2);
      const to = PASS_SPOT.clone().add(new THREE.Vector3(-0.15, -0.11, 0.35));
      const rp = from.clone().lerp(to, runK);
      w.runner.g.position.copy(rp);
      w.runner.g.lookAt(PASS_SPOT.x, 0, PASS_SPOT.z - 2);
      setFigure(w.runner, t < 4.5 ? runPose(t * 14) : strikePose());
      placeKeeper(w, "lean", 0.4, { side: "left" });
      w.ring.visible = t < 4.6;
      w.ringCore.visible = t < 4.6;
      w.ring.position.copy(PASS_SPOT).setY(0.02);
      w.ringCore.position.copy(PASS_SPOT).setY(0.021);
      w.ring.scale.setScalar(Math.max(0.36, 1.6 - runK * 1.24));
      if (t < 3.7) {
        w.ball.position.copy(BALL0);
      } else if (t < 4.5) {
        const pk = ease(Math.min(1, (t - 3.7) / 0.6));
        w.ball.position.copy(BALL0).lerp(PASS_SPOT, pk);
        tube(
          w.passLine,
          [BALL0.clone(), new THREE.Vector3(0.3, 0.06, -1.6), PASS_SPOT.clone()],
          0.02,
        );
        html += tag(
          rp.clone().add(new THREE.Vector3(0, 2.1, 0)),
          `<span class="gd">Strike as he meets it</span>`,
        );
      } else {
        const u = Math.min(1, (t - 4.5) / 0.95);
        const c = lowPath();
        const p = c.getPoint(u);
        w.ball.position.copy(p);
        const pts = [];
        for (let k = 0; k <= 30; k++)
          pts.push(c.getPoint(Math.max(0, u - 0.35) + (k / 30) * Math.min(0.35, u)));
        if (u > 0.01) tube(w.path, pts, 0.03);
        w.path.material.color.set("#ffd36a");
        if (t < 4.7)
          html += tag(
            rp.clone().add(new THREE.Vector3(0, 2.1, 0)),
            `<span class="gd">Perfect timing</span>`,
          );
        const dk = ease(Math.min(1, Math.max(0, (t - 4.8) / 0.6)));
        if (dk > 0) placeKeeper(w, "dive", 0.4 + dk * 1.6, { dir: 1, h: 0.2 + dk * 0.7 });
        if (u >= 1) {
          html += tag(new THREE.Vector3(-2.6, 0.9, GOAL_Z), `<b>Under the wall</b>`, "gold");
          html += `<div class="hud" style="left:50%;transform:translateX(-50%);top:${Hh * 0.3}px">${pill(`<span class="cy">Pass and strike +5</span>`)}</div>`;
          goals = 5;
          score = 88;
          done = [2, 1, 0, 2, 1, -1, -1, -1, -1, -1];
          setNet(w, 0.5, new THREE.Vector3(-3.0, 0.3, 0));
        }
      }
      const jumpK = t > 4.55 && t < 5.25 ? Math.sin(((t - 4.55) / 0.7) * Math.PI) : 0;
      placeWall(w, 4, jumpK);
    }
    w.ballGlow.position.copy(w.ball.position);
    out.world = hud(t < 3.4 ? 4 : 5, goals, done) + html;
    out.controls = controls(mode, ctx.screenH, mode === "direct" ? directHint : passHint);
    out.header = { score, frac: 0.66 - t * 0.01 };
  }
  if (["easy", "normal", "hard", "expert"].includes(frame))
    out.header.sub = `Practice, ${ctx.level}`;
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;
