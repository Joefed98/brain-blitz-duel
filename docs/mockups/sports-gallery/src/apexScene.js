// Apex in 3D: a sunset circuit with barriers, grandstands, corner boards with braking strips, a proper open-wheel car
// with tyre smoke on slides, and the chase / drone / roadside cameras the pages use.
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { THREE, canvasTex, noiseTex, rng, skyDome, grandstand, loadTex, flag, chequerTex, particles, clamp, lerp, smooth } from "./kit.js";

export const SUN = new THREE.Vector3(-0.55, 0.075, -1).normalize();

// ------------------------------------------------------------------ the circuit
const CTRL = [
  [0, 0], [150, 0], [215, 14], [238, 62], [214, 104], [168, 112], [140, 140], [150, 186], [118, 222],
  [40, 214], [-30, 186], [-70, 128], [-62, 60], [-36, 14],
];
const curve = new THREE.CatmullRomCurve3(CTRL.map(([x, z]) => new THREE.Vector3(x, 0, -z)), true, "centripetal");
export const N = 1600;
const P = curve.getSpacedPoints(N);
P.pop();
export const LEN = curve.getLength();
const DS = LEN / N;
const T = P.map((_, i) => P[(i + 1) % N].clone().sub(P[(i - 1 + N) % N]).normalize());
const NRM = T.map((t) => new THREE.Vector3(-t.z, 0, t.x)); // left normal
// signed curvature (+ = left turn)
const K = T.map((t, i) => {
  const a = T[(i - 3 + N) % N];
  const b = T[(i + 3) % N];
  const cr = a.x * b.z - a.z * b.x;
  return -cr / (6 * DS);
});
const Ks = K.map((_, i) => {
  let s = 0;
  for (let j = -12; j <= 12; j++) s += K[(i + j + N) % N];
  return s / 25;
});
export const HALF = 6.5; // half the road width (m)

// racing line: out-in-out, a lateral offset led by the coming curvature
const LINE = Ks.map((_, i) => {
  let s = 0;
  let w = 0;
  for (let j = -60; j <= 60; j++) {
    const ww = Math.exp(-(j * j) / (2 * 26 * 26));
    s += Ks[(i + j + N) % N] * ww;
    w += ww;
  }
  return clamp((s / w) * 900, -HALF + 1.6, HALF - 1.6);
});

// speed profile: v ≤ sqrt(alat/|k|), braking and traction limits
const VMAX = 78;
const ALAT = 32;
let V = Ks.map((k) => Math.min(VMAX, Math.sqrt(ALAT / Math.max(1e-4, Math.abs(k)))));
for (let pass = 0; pass < 3; pass++) {
  for (let i = N * 2; i > 0; i--) {
    const a = i % N;
    const b = (i + 1) % N;
    V[a] = Math.min(V[a], Math.sqrt(V[b] * V[b] + 2 * 26 * DS));
  }
  for (let i = 0; i < N * 2; i++) {
    const a = i % N;
    const b = (i + 1) % N;
    V[b] = Math.min(V[b], Math.sqrt(V[a] * V[a] + 2 * 11 * DS));
  }
}
// time along the lap
const TT = [0];
for (let i = 1; i <= N; i++) TT[i] = TT[i - 1] + DS / ((V[i - 1] + V[i % N]) / 2);
export const LAP_T = TT[N];
export function idxAtTime(t) {
  t = ((t % LAP_T) + LAP_T) % LAP_T;
  let lo = 0;
  let hi = N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (TT[m] <= t) lo = m;
    else hi = m;
  }
  return lo + (t - TT[lo]) / (TT[lo + 1] - TT[lo]);
}
const at = (arr, f) => {
  const i = Math.floor(f);
  const k = f - i;
  const a = arr[((i % N) + N) % N];
  const b = arr[(((i + 1) % N) + N) % N];
  if (a.isVector3) return a.clone().lerp(b, k);
  return a + (b - a) * k;
};
export const trackPoint = (f, lat = 0) => at(P, f).add(at(NRM, f).normalize().multiplyScalar(lat));
export const trackTangent = (f) => at(T, f).normalize();
export const speedAt = (f) => at(V, f);
export const curvAt = (f) => at(Ks, f);
export const lineAt = (f) => at(LINE, f);

// corners: local peaks of |k|
export const CORNERS = [];
for (let i = 0; i < N; i++) {
  const k = Math.abs(Ks[i]);
  if (k < 0.012) continue;
  let peak = true;
  for (let j = -110; j <= 110; j++) if (Math.abs(Ks[(i + j + N) % N]) > k) peak = false;
  if (peak) CORNERS.push({ apex: i, k: Ks[i], vmin: Math.round((V[i] * 3.6) / 10) * 10 });
}
for (const c of CORNERS) {
  // braking point: walk back from the apex while the speed keeps rising
  let b = c.apex;
  for (let j = 0; j < 400; j++) {
    const i = (c.apex - j + N) % N;
    const prev = (i - 1 + N) % N;
    if (V[prev] > V[i] + 1e-6) b = prev;
    else if (j > 10) break;
  }
  c.brake = b;
}

// ------------------------------------------------------------------ build
export function buildApex(scene, renderer, { racingLine = false, crowdUrl = "assets/crowd.webp" } = {}) {
  const R = rng(7);
  // sky, fog, light
  scene.add(skyDome({ top: "#1f2d6b", mid: "#c9739a", horizon: "#ffb36b", sunDir: SUN, sunColor: "#ffb36a", sunSize: 1.0 }));
  scene.fog = new THREE.Fog(0xd98f86, 260, 900);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(skyDome({ top: "#3a3f7a", mid: "#e07a50", horizon: "#ffc27a", sunDir: SUN, sunColor: "#ffb36a", radius: 50 }));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x3a4a2a }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2;
  envScene.add(ground);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.add(new THREE.HemisphereLight(0xb8c4ff, 0x3a4a2c, 0.75));
  const sun = new THREE.DirectionalLight(0xffc996, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  sun.shadow.camera.far = 400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const sunFollow = (pos) => {
    sun.position.copy(pos).add(SUN.clone().multiplyScalar(160)).setY(pos.y + 60);
    sun.target.position.copy(pos);
  };

  // grass
  const grassTex = noiseTex(512, 512, "#4f7a33", 0.22, { repeat: [90, 90], seed: 11, dots: 1.2 });
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(80, -0.02, -110);
  grass.receiveShadow = true;
  scene.add(grass);

  // road ribbon
  const roadTex = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#3b3d44";
      g.fillRect(0, 0, w, h);
      const r2 = rng(5);
      for (let i = 0; i < 26000; i++) {
        const a = r2() * 0.18;
        g.fillStyle = r2() > 0.5 ? `rgba(255,255,255,${a * 0.5})` : `rgba(0,0,0,${a})`;
        g.fillRect(r2() * w, r2() * h, 1.5, 1.5);
      }
      g.fillStyle = "rgba(0,0,0,0.12)"; // rubbered-in line
      g.fillRect(w * 0.38, 0, w * 0.24, h);
      g.fillStyle = "#f2f2ee";
      g.fillRect(w * 0.012, 0, w * 0.02, h);
      g.fillRect(w * 0.968, 0, w * 0.02, h);
    },
    { repeat: [1, 1] },
  );
  roadTex.wrapT = THREE.RepeatWrapping;
  const ribbon = (latA, latB, y, vScale, mat, from = 0, to = N) => {
    const pos = [];
    const uv = [];
    const idx = [];
    const n = to - from;
    for (let j = 0; j <= n; j++) {
      const i = (from + j) % N;
      for (const [lat, u] of [[latA, 0], [latB, 1]]) {
        const p = P[i].clone().add(NRM[i].clone().multiplyScalar(typeof lat === "function" ? lat(i) : lat));
        pos.push(p.x, y, p.z);
        uv.push(u, (j * DS) / vScale);
      }
      if (j < n) {
        const a = j * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  };
  scene.add(ribbon(HALF, -HALF, 0.01, 14, new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82, metalness: 0.0 })));
  // tarmac run-off band and gravel outside corners
  const runoffTex = noiseTex(256, 256, "#8f8064", 0.3, { repeat: [1, 1], seed: 8, dots: 2 });
  runoffTex.wrapT = THREE.RepeatWrapping;
  const sideMat = new THREE.MeshStandardMaterial({ map: runoffTex, roughness: 1 });
  scene.add(ribbon((i) => HALF + 1.2 + Math.min(9, Math.abs(Ks[i]) * 500) * (Ks[i] < 0 ? 1 : 0.25), HALF + 1.2, 0.005, 6, sideMat));
  scene.add(ribbon(-HALF - 1.2, (i) => -HALF - 1.2 - Math.min(9, Math.abs(Ks[i]) * 500) * (Ks[i] > 0 ? 1 : 0.25), 0.005, 6, sideMat));

  // kerbs where the road bends
  const kerbTex = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = "#d8262f";
    g.fillRect(0, 0, w, h / 2);
    g.fillStyle = "#f4f4f0";
    g.fillRect(0, h / 2, w, h / 2);
  });
  kerbTex.wrapT = THREE.RepeatWrapping;
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6 });
  for (const c of CORNERS) {
    const from = (c.apex - 70 + N) % N;
    const n = 140;
    const s = Math.sign(c.k);
    // inside kerb (the side the corner turns to) and the exit's outside kerb
    scene.add(ribbon(s * HALF, s * (HALF + 1.2), 0.03, 4, kerbMat, from, from + n));
    scene.add(ribbon(-s * HALF, -s * (HALF + 1.2), 0.03, 4, kerbMat, c.apex, c.apex + 70));
  }

  // barriers: tyre walls faced with red and white, armco on the straights
  const barTex = canvasTex(256, 64, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#f1f1ee" : "#cf2a34";
      g.fillRect((i * w) / 8, 0, w / 8 + 1, h);
    }
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, h * 0.45, w, 4);
  });
  barTex.wrapS = THREE.RepeatWrapping;
  const wall = (side) => {
    const pos = [];
    const uv = [];
    const idx = [];
    for (let j = 0; j <= N; j++) {
      const i = j % N;
      const k = Ks[i];
      const out = side * k < 0 ? Math.min(9, Math.abs(k) * 500) : Math.min(2, Math.abs(k) * 120);
      const p = P[i].clone().add(NRM[i].clone().multiplyScalar(side * (HALF + 4 + out)));
      pos.push(p.x, 0, p.z, p.x, 1.1, p.z);
      uv.push((j * DS) / 9, 0, (j * DS) / 9, 1);
      if (j < N) {
        const a = j * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: barTex, roughness: 0.7, side: THREE.DoubleSide }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  scene.add(wall(1), wall(-1));
  // catch-fence posts on the outside of corners
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 4, 6);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.4 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, 600);
  let pc = 0;
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < N && pc < 600; i += 4) {
    for (const side of [1, -1]) {
      const k = Ks[i];
      const out = side * k < 0 ? Math.min(9, Math.abs(k) * 500) : Math.min(2, Math.abs(k) * 120);
      const p = P[i].clone().add(NRM[i].clone().multiplyScalar(side * (HALF + 5.2 + out)));
      mtx.makeTranslation(p.x, 2, p.z);
      if (pc < 600) posts.setMatrixAt(pc++, mtx);
    }
  }
  posts.count = pc;
  scene.add(posts);

  // grandstands along the start straight and at the hairpin
  const crowd = crowdUrl;
  const stands = [
    [40, -1, 70],
    [110, -1, 50],
    [60, 1, 46],
    [CORNERS[1] ? CORNERS[1].apex : 500, -1, 46],
  ];
  for (const [at0, side, w] of stands) {
    const i = typeof at0 === "number" && at0 > 300 ? at0 : Math.round(at0 / DS);
    const p = P[i].clone().add(NRM[i].clone().multiplyScalar(side * (HALF + 16)));
    const gs = grandstand(crowd, { w, h: 12, d: 11 });
    gs.position.copy(p);
    const tt = T[i];
    gs.rotation.y = Math.atan2(-side * tt.z, side * tt.x);
    scene.add(gs);
  }

  // start / finish gantry with the chequered line
  const finish = new THREE.Group();
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x1c2233, metalness: 0.5, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8, 0.6), gantryMat);
    leg.position.set(s * (HALF + 2.5), 4, 0);
    leg.castShadow = true;
    finish.add(leg);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 6, 1.4, 0.8), gantryMat);
  beam.position.set(0, 8, 0);
  beam.castShadow = true;
  finish.add(beam);
  const chq = chequerTex(16, 2);
  const beamFace = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF + 5, 1.0), new THREE.MeshBasicMaterial({ map: chq }));
  beamFace.position.set(0, 8, 0.42);

  finish.add(beamFace);
  const lineTex = chequerTex(24, 2);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 1.6), new THREE.MeshStandardMaterial({ map: lineTex, roughness: 0.7 }));
  fl.rotation.x = -Math.PI / 2;
  fl.position.y = 0.02;
  fl.receiveShadow = true;
  finish.add(fl);
  // the marshal's chequered flag on a pole on the gantry's left
  const cflag = flag(chequerTex(8, 6), 3.2, 2.2);
  cflag.position.set(-2, 10.6, 0);
  cflag.rotation.y = Math.PI / 2;
  finish.add(cflag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2), postMat);
  pole.position.set(-2, 10.4, 0);
  finish.add(pole);
  const FINISH_I = Math.round(40 / DS);
  finish.position.copy(P[FINISH_I]);
  finish.rotation.y = Math.atan2(-T[FINISH_I].x, -T[FINISH_I].z);
  scene.add(finish);

  // corner boards, the advisory speed sign and the coloured braking strip
  const boardTex = (n) =>
    canvasTex(128, 96, (g, w, h) => {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#11131a";
      g.font = "900 62px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(n), w / 2, h / 2 + 4);
      g.strokeStyle = "#11131a";
      g.lineWidth = 6;
      g.strokeRect(3, 3, w - 6, h - 6);
    });
  const speedTex = (n) =>
    canvasTex(128, 128, (g, w) => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(w / 2, w / 2, 60, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 16;
      g.strokeStyle = "#d61f35";
      g.beginPath();
      g.arc(w / 2, w / 2, 52, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#111";
      g.font = "900 44px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(n), w / 2, w / 2 + 3);
    });
  const stripTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(255,190,40,0.0)");
    gr.addColorStop(0.25, "rgba(255,170,40,0.75)");
    gr.addColorStop(1, "rgba(235,40,60,0.85)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.55)";
    g.lineWidth = 10;
    for (let k = 0; k < 4; k++) {
      const y = 50 + k * 55;
      g.beginPath();
      g.moveTo(w * 0.2, y + 26);
      g.lineTo(w * 0.5, y);
      g.lineTo(w * 0.8, y + 26);
      g.stroke();
    }
  });
  const signs = [];
  const postM = new THREE.MeshStandardMaterial({ color: 0x2a2f3a });
  for (const c of CORNERS) {
    const s = -Math.sign(c.k); // boards on the outside of the corner
    const place = (i, tex, w, h, y, lat) => {
      const ii = (i + N) % N;
      const p = P[ii].clone().add(NRM[ii].clone().multiplyScalar(s * lat));
      const g = new THREE.Group();
      const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }));
      board.position.y = y;
      g.add(board);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, y, 0.12), postM);
      leg.position.y = y / 2;
      g.add(leg);
      g.position.copy(p);
      const tt = T[ii];
      g.rotation.y = Math.atan2(-tt.x, -tt.z);
      g.traverse((o) => o.isMesh && (o.castShadow = true));
      scene.add(g);
      return g;
    };
    const per = Math.round(50 / DS);
    place(c.brake - per * 2, boardTex(150), 1.4, 1.05, 1.6, HALF + 2.4);
    place(c.brake - per, boardTex(100), 1.4, 1.05, 1.6, HALF + 2.4);
    place(c.brake, boardTex(50), 1.4, 1.05, 1.6, HALF + 2.4);
    signs.push(place(c.brake - per * 2 - 6, speedTex(c.vmin), 1.8, 1.8, 2.6, HALF + 2.6));
    // the braking strip: 12 m across the road where braking starts (level with the 50 board)
    const sl = Math.round(12 / DS);
    const s0 = (c.brake - sl + N) % N;
    const strip = ribbon(HALF - 0.3, -HALF + 0.3, 0.025, sl * DS, new THREE.MeshBasicMaterial({ map: stripTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.78 }), s0, s0 + sl);
    strip.renderOrder = 2;
    scene.add(strip);
  }

  // the faint racing line (Easy only)
  if (racingLine) {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x9ff3ff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
    const rl = ribbon((i) => LINE[i] + 0.12, (i) => LINE[i] - 0.12, 0.03, 4, lineMat);
    rl.renderOrder = 3;
    scene.add(rl);
  }

  // trees and distant hills
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 6);
  const crownGeo = new THREE.ConeGeometry(2.4, 7, 8);
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 });
  const crownM = new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.95 });
  const nT = 520;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkM, nT);
  const crowns = new THREE.InstancedMesh(crownGeo, crownM, nT);
  crowns.castShadow = true;
  let n = 0;
  const near = (x, z) => {
    for (let i = 0; i < N; i += 8) if ((P[i].x - x) ** 2 + (P[i].z - z) ** 2 < 34 * 34) return true;
    return false;
  };
  const col = new THREE.Color();
  for (let tries = 0; tries < 6000 && n < nT; tries++) {
    const x = -260 + R() * 640;
    const z = 160 - R() * 560;
    if (near(x, z)) continue;
    const s = 0.7 + R() * 0.9;
    mtx.compose(new THREE.Vector3(x, 1.5 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(n, mtx);
    mtx.compose(new THREE.Vector3(x, (3 + 3.5) * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s * (0.8 + R() * 0.5), s));
    crowns.setMatrixAt(n, mtx);
    crowns.setColorAt(n, col.setHSL(0.27 + R() * 0.08, 0.45, 0.2 + R() * 0.1));
    n++;
  }
  trunks.count = crowns.count = n;
  scene.add(trunks, crowns);
  const hills = new THREE.Group();
  const hillM = new THREE.MeshStandardMaterial({ color: 0x5b4a6e, roughness: 1, fog: true });
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const h = new THREE.Mesh(new THREE.ConeGeometry(90 + R() * 80, 40 + R() * 70, 7), hillM);
    h.position.set(80 + Math.cos(a) * 640, 0, -110 + Math.sin(a) * 640);
    hills.add(h);
  }
  scene.add(hills);

  return { sunFollow, cflag, finish, FINISH_I, signs };
}

// ------------------------------------------------------------------ the car
// a soft round glow for the rain light's bloom
let _glow;
function glowTex() {
  if (_glow) return _glow;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.18, "rgba(255,255,255,.75)");
  r.addColorStop(0.5, "rgba(255,255,255,.18)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(c);
  _glow.colorSpace = THREE.SRGBColorSpace;
  return _glow;
}

export function buildCar({ paint = 0xc8102e, accent = 0xe2c07a } = {}) {
  const car = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = new THREE.MeshPhysicalMaterial({ color: accent, metalness: 0.9, roughness: 0.25, clearcoat: 0.6 });
  const carbon = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.4, roughness: 0.45 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 });
  const rimM = new THREE.MeshStandardMaterial({ color: 0x23262e, metalness: 0.8, roughness: 0.3 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    car.add(m);
    return m;
  };
  // forward is +z
  add(new RoundedBoxGeometry(0.95, 0.5, 3.0, 4, 0.2), body, 0, 0.42, -0.1);
  add(new THREE.CylinderGeometry(0.16, 0.42, 1.9, 16), body, 0, 0.36, 2.15, Math.PI / 2, 0, 0, 1, 1, 0.55);
  add(new RoundedBoxGeometry(0.55, 0.42, 1.9, 4, 0.18), body, 0.72, 0.36, -0.35);
  add(new RoundedBoxGeometry(0.55, 0.42, 1.9, 4, 0.18), body, -0.72, 0.36, -0.35);
  add(new RoundedBoxGeometry(0.5, 0.55, 1.5, 4, 0.2), body, 0, 0.8, -0.8, 0.08);
  add(new RoundedBoxGeometry(0.98, 0.05, 2.6, 2, 0.02), gold, 0, 0.68, 0.1); // gold stripe band
  add(new RoundedBoxGeometry(0.6, 0.06, 1.1, 2, 0.03), carbon, 0, 0.7, 0.45); // cockpit rim
  // driver: navy helmet with a gold visor band
  add(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x142454, metalness: 0.3, roughness: 0.25, clearcoat: 1 }), 0, 0.9, 0.35);
  add(new THREE.TorusGeometry(0.2, 0.04, 8, 24, Math.PI * 0.9), gold, 0, 0.92, 0.42, 0, 0, Math.PI * 0.05);
  // halo
  add(new THREE.TorusGeometry(0.34, 0.035, 8, 24, Math.PI), carbon, 0, 0.98, 0.42, -Math.PI / 2, 0, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.4), carbon, 0, 0.83, 0.82, 0.3);
  // wings
  add(new RoundedBoxGeometry(2.0, 0.06, 0.55, 2, 0.02), carbon, 0, 0.16, 3.0);
  add(new RoundedBoxGeometry(1.9, 0.05, 0.35, 2, 0.02), body, 0, 0.26, 2.85, -0.25);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.3, 0.6), body, s * 1.0, 0.26, 2.95);
  add(new RoundedBoxGeometry(1.55, 0.07, 0.5, 2, 0.02), carbon, 0, 1.05, -1.95, 0.12);
  add(new RoundedBoxGeometry(1.5, 0.05, 0.3, 2, 0.02), gold, 0, 1.2, -1.85, 0.25);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.65, 0.75), body, s * 0.78, 0.92, -1.95);
  add(new THREE.BoxGeometry(0.08, 0.5, 0.2), carbon, 0, 0.78, -1.9);
  // rain light
  // the crash structure behind the gearbox carries the rain light, facing back, below the rear wing
  add(new RoundedBoxGeometry(0.34, 0.24, 0.5, 2, 0.05), carbon, 0, 0.46, -1.82);
  const brake = add(new THREE.BoxGeometry(0.3, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0xff2030, toneMapped: false }), 0, 0.47, -2.08);
  brake.castShadow = false;
  // its glow: a soft red bloom round the lamp, and a little red light on the ground behind the car
  const bloom = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff2a3c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  bloom.scale.set(1.3, 1.0, 1);
  bloom.position.set(0, 0.47, -2.16);
  car.add(bloom);
  const rainL = new THREE.PointLight(0xff2a3c, 0, 5, 2);
  rainL.position.set(0, 0.5, -2.4);
  car.add(rainL);
  // wheels
  const wheels = [];
  for (const [x, z, r, w] of [[0.98, 1.55, 0.34, 0.36], [-0.98, 1.55, 0.34, 0.36], [0.98, -1.35, 0.38, 0.46], [-0.98, -1.35, 0.38, 0.46]]) {
    const wg = new THREE.Group();
    const tyreM = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28), tyre);
    tyreM.rotation.z = Math.PI / 2;
    tyreM.castShadow = true;
    wg.add(tyreM);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 20), rimM);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 0.018, 6, 28), gold);
    band.rotation.y = Math.PI / 2;
    band.position.x = Math.sign(x) * (w / 2 + 0.005);
    wg.add(band);
    wg.position.set(x, r, z);
    car.add(wg);
    wheels.push(wg);
  }
  // suspension arms
  for (const z of [1.55, -1.35]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.75, 0.04, 0.06), carbon, s * 0.55, 0.38, z);
  car.wheels = wheels;
  car.brake = brake;
  car.rain = { lamp: brake, bloom, light: rainL };
  bloom.visible = false;
  car.paint = body;
  return car;
}

// place the car at track fraction f, lateral offset lat, extra yaw slip
export function placeCar(car, f, lat, slip = 0, steer = 0, roll = 0) {
  const p = trackPoint(f, lat);
  const t = trackTangent(f);
  car.position.copy(p);
  car.rotation.set(0, Math.atan2(t.x, t.z) + slip, 0);
  car.rotateZ(roll);
  car.wheels[0].rotation.y = car.wheels[1].rotation.y = steer;
}

// tyre smoke: a deterministic trail of puffs left by the rear wheels over the last second
export function smokeSystem(scene) {
  const NP = 140;
  const pts = particles(NP, { color: 0xf1ede8, size: 11, opacity: 0.7 });
  scene.add(pts);
  pts.update = (t, sample) => {
    // sample(tt) → { pos: Vector3 (rear axle), side: Vector3, slip: 0..1 }
    for (let i = 0; i < NP; i++) {
      const age = (i / NP) * 1.3;
      const s = sample(t - age);
      if (!s || s.slip < 0.04) {
        pts.set(i, 0, -999, 0, 0);
        continue;
      }
      const R = Math.sin(i * 12.9898) * 43758.5453;
      const r = R - Math.floor(R);
      const side = i % 2 ? 1 : -1;
      const p = s.pos.clone().add(s.side.clone().multiplyScalar(side * 0.95));
      p.y = 0.3 + age * 1.6 + r * 0.4;
      p.x += (r - 0.5) * age * 2.4;
      p.z += (((r * 7) % 1) - 0.5) * age * 2.4;
      const k = s.slip * (1 - age / 1.3);
      pts.set(i, p.x, p.y, p.z, 0.5 + age * 1.8, Math.min(1, k * 1.6));
    }
    pts.material.uniforms.opacity.value = 0.55;
    pts.commit();
  };
  return pts;
}
