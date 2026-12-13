// Curl Champ in 3D: a lit arena with the sheet, neighbouring sheets, crowd stands, light rigs over the ice, granite
// stones with gold (yours) and red handles, and the stone's throw path with and without sweeping.
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { THREE, canvasTex, rng, loadTex, grandstand, clamp, lerp, smooth, crowdTex } from "./kit.js";

// sheet units: metres; x across (0 = centre line), z down the sheet (0 = the near hog line, tee at TEE)
export const W = 4.75;
export const TEE = 28.35;
export const R12 = 1.83;
export const STONE_SCALE = 1.35;
export const STONE_R = 0.145 * STONE_SCALE;

function iceTexture(houseZ) {
  // painted under the ice: rings, lines; pebble and scratches on top. One texture spans x [-W/2, W/2], z [-8, TEE+6].
  const Z0 = -8;
  const Z1 = TEE + 6;
  const PX = 96; // pixels per metre
  const w = Math.round(W * PX);
  const h = Math.round((Z1 - Z0) * PX);
  return canvasTex(
    w,
    h,
    (g) => {
      const X = (x) => (x + W / 2) * PX;
      const Y = (z) => (z - Z0) * PX; // near end at the top (the plane's +y turns to -z)
      const R = rng(4);
      g.fillStyle = "#eef3f8";
      g.fillRect(0, 0, w, h);
      // faint blue cast towards the sides
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, "rgba(120,150,190,0.18)");
      gr.addColorStop(0.2, "rgba(120,150,190,0)");
      gr.addColorStop(0.8, "rgba(120,150,190,0)");
      gr.addColorStop(1, "rgba(120,150,190,0.18)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // the house
      const rings = [
        [R12, "#1f63c9"],
        [1.22, "#f4f7fb"],
        [0.61, "#d42a3c"],
        [0.15, "#f4f7fb"],
      ];
      for (const [r, c] of rings) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(X(0), Y(houseZ), r * PX, 0, Math.PI * 2);
        g.fill();
      }
      // a near house at the throwing end (partly in view behind the hog line)
      for (const [r, c] of rings) {
        g.fillStyle = c;
        g.globalAlpha = 0.9;
        g.beginPath();
        g.arc(X(0), Y(-6.4), r * PX, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      // lines
      g.fillStyle = "#d42a3c";
      g.fillRect(0, Y(0) - 5, w, 10); // near hog
      g.fillRect(0, Y(TEE - 6.4) - 5, w, 10); // far hog
      g.fillStyle = "#26324a";
      g.fillRect(0, Y(houseZ) - 1.5, w, 3); // tee line
      g.fillRect(0, Y(houseZ + R12) - 1.5, w, 3); // back line
      g.fillRect(X(0) - 1.2, 0, 2.4, h); // centre line
      // pebble and scratches
      for (let i = 0; i < w * h * 0.04; i++) {
        const a = R() * 0.07;
        g.fillStyle = R() > 0.5 ? `rgba(255,255,255,${a * 2})` : `rgba(60,80,110,${a})`;
        const s = 1 + R() * 1.6;
        g.fillRect(R() * w, R() * h, s, s);
      }
      g.strokeStyle = "rgba(90,110,140,0.08)";
      for (let i = 0; i < 140; i++) {
        g.lineWidth = 0.6 + R();
        const x = R() * w;
        const y = R() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + (R() - 0.5) * 40, y + 80, x + (R() - 0.5) * 60, y + 200 + R() * 300);
        g.stroke();
      }
    },
    {},
  );
}

export function buildRink(scene, renderer, { crowdUrl = "assets/crowd.webp" } = {}) {
  scene.background = new THREE.Color(0x070a14);
  scene.fog = new THREE.Fog(0x0b0f1c, 40, 90);
  // the environment: a dark hall with bright light strips overhead (so the ice and stones mirror the rig)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x10141f);
  const stripM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = -3; i <= 3; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 30), stripM);
    s.position.set(i * 2.2, 8, 0);
    env.add(s);
  }
  const wallM = new THREE.MeshBasicMaterial({ color: 0x2a3a62, side: THREE.BackSide });
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 20, 40), wallM));
  scene.environment = pmrem.fromScene(env, 0.03).texture;

  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x404a60, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 14, TEE - 4);
  key.target.position.set(0, 0, TEE - 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 22, bottom: -22, far: 50 });
  key.shadow.bias = -0.0003;
  scene.add(key, key.target);

  // the sheet and its neighbours
  const iceMat = new THREE.MeshPhysicalMaterial({ name: "ice", map: iceTexture(TEE), roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.55 });
  for (const k of [-1, 0, 1]) {
    const ice = new THREE.Mesh(new THREE.PlaneGeometry(W, TEE + 14), k === 0 ? iceMat : iceMat.clone());
    // the texture's top is the far end: turned so it runs down +z and the house sits at TEE
    ice.rotation.set(-Math.PI / 2, 0, 0);
    ice.position.set(k * (W + 0.35), 0, (TEE + 6 - 8) / 2);
    ice.receiveShadow = true;
    if (k !== 0) ice.material.color = new THREE.Color(0xc8d2e2);
    scene.add(ice);
  }
  // dividers between sheets: low padded bumpers with a lit top edge
  const padM = new THREE.MeshStandardMaterial({ color: 0x142454, roughness: 0.6 });
  const edgeM = new THREE.MeshBasicMaterial({ color: 0x22e4ff, toneMapped: false });
  for (const s of [-1, 1]) {
    for (const k of [0.5, 1.5]) {
      const x = s * (W / 2 + 0.17 + (k - 0.5) * (W + 0.35));
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, TEE + 14), padM);
      pad.position.set(x, 0.07, (TEE + 6 - 8) / 2);
      pad.castShadow = true;
      scene.add(pad);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, TEE + 14), edgeM);
      edge.position.set(x, 0.145, (TEE + 6 - 8) / 2);
      scene.add(edge);
    }
  }
  // outside the three sheets: boards, the crowd and the far wall
  void crowdUrl; // round 1 used the arena photo tile; round 2 draws every stand's crowd from its own seed
  for (const s of [-1, 1]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, TEE + 30), new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.4 }));
    board.position.set(s * (W * 1.5 + 1.2), 0.55, TEE / 2);
    scene.add(board);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(TEE + 30, 0.5), new THREE.MeshBasicMaterial({ color: 0x142454 }));
    band.position.set(s * (W * 1.5 + 1.09), 0.7, TEE / 2);
    band.rotation.y = -s * Math.PI / 2;
    scene.add(band);
    const gs = grandstand((w, sl) => crowdTex(s > 0 ? 41 : 17, w, sl), { w: TEE + 40, h: 9, d: 9, roof: false });
    gs.position.set(s * (W * 1.5 + 3.2), 0, TEE / 2);
    gs.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(gs);
  }
  const far = grandstand((w, sl) => crowdTex(73, w, sl), { w: W * 3 + 10, h: 10, d: 9, roof: false });
  far.position.set(0, 0, TEE + 7.5);
  scene.add(far);
  // the light rig: rows of bright fittings over the ice
  const fitM = new THREE.MeshBasicMaterial({ color: 0xfff8ec, toneMapped: false });
  const fitG = new THREE.BoxGeometry(0.5, 0.12, 1.6);
  for (let z = -4; z < TEE + 8; z += 4.5)
    for (const x of [-W, 0, W]) {
      const f = new THREE.Mesh(fitG, fitM);
      f.position.set(x, 9, z);
      scene.add(f);
    }
  // banner of soft light along the far end above the crowd
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 3 + 10, 1.2), new THREE.MeshBasicMaterial({ color: 0x2f4a94 }));
  glow.position.set(0, 13.6, TEE + 17);
  scene.add(glow);
  return { key };
}

// ------------------------------------------------------------------ stones
const granite = (() => {
  let t = null;
  return () =>
    t ||
    (t = canvasTex(256, 256, (g, w, h) => {
      const R = rng(9);
      g.fillStyle = "#8b9098";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = Math.floor(80 + R() * 150);
        g.fillStyle = `rgba(${v},${v + 2},${v + 6},${0.35 + R() * 0.5})`;
        g.fillRect(R() * w, R() * h, 1 + R() * 2.2, 1 + R() * 2.2);
      }
    }, { repeat: [3, 1] }));
})();

export function buildStone(colour = "gold") {
  const s = new THREE.Group();
  const r = 0.145;
  const h = 0.114;
  // lathe profile: a rounded puck with a running band
  const pts = [];
  pts.push(new THREE.Vector2(0, 0.004));
  pts.push(new THREE.Vector2(r * 0.55, 0.004));
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI;
    pts.push(new THREE.Vector2(r - 0.02 + Math.cos(a) * 0.02 + Math.cos(a) * 0.0 + (Math.abs(a) < 0.3 ? 0.002 : 0), h / 2 + Math.sin(a) * (h / 2 - 0.004)));
  }
  pts.push(new THREE.Vector2(r * 0.6, h));
  pts.push(new THREE.Vector2(0, h + 0.002));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshPhysicalMaterial({ name: "granite", map: granite(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.9 }));
  body.castShadow = true;
  body.receiveShadow = true;
  s.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0015, r + 0.0015, 0.016, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.4 }));
  band.position.y = h / 2;
  s.add(band);
  const col = colour === "gold" ? 0xe2b450 : 0xd8232f;
  const handleM = new THREE.MeshPhysicalMaterial({ name: "handle", color: col, roughness: 0.25, metalness: colour === "gold" ? 0.6 : 0.1, clearcoat: 1, emissive: col, emissiveIntensity: 0 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, h, -0.035),
    new THREE.Vector3(0, h + 0.05, -0.03),
    new THREE.Vector3(0, h + 0.06, 0.02),
    new THREE.Vector3(0, h + 0.05, 0.085),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 10), handleM);
  handle.castShadow = true;
  s.add(handle);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.012, 24), handleM);
  cap.position.y = h + 0.004;
  s.add(cap);
  s.scale.setScalar(STONE_SCALE);
  s.handleMat = handleM;
  s.bodyMat = body.material;
  s.colour = colour;
  return s;
}

// a gold ring that marks a counting stone (laid on the ice round it)
export function countRing() {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(STONE_R * 1.18, STONE_R * 1.42, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.renderOrder = 3;
  return m;
}

// a pool of light on the ice (the house lighting under a stone)
export function lightPool(color = 0xffc85a, radius = 0.6) {
  const tex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.45, "rgba(255,255,255,0.45)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.005;
  m.renderOrder = 2;
  return m;
}

// ------------------------------------------------------------------ the throw
// The same throw on every page: released at the near hog line slightly left of centre with an in-turn, it curls
// to the button when swept. Unswept, it stops 1.6 m short and curls 0.35 m further.
export const THROW = { x0: -0.55, z0: 0.4, dur: 6.2, swept: { len: TEE - 0.4 + 0.05, curl: 0.62 }, dry: { len: TEE - 0.4 - 1.6, curl: 0.97 } };
export function throwAt(t, sweepK = 1) {
  const L = lerp(THROW.dry.len, THROW.swept.len, sweepK);
  const C = lerp(THROW.dry.curl, THROW.swept.curl, sweepK);
  const k = clamp(t / THROW.dur, 0, 1);
  const s = L * (1 - (1 - k) * (1 - k)); // constant deceleration
  const u = s / L;
  const x = THROW.x0 + C * Math.pow(u, 2.6);
  const z = THROW.z0 + s;
  const v = (2 * L * (1 - k)) / THROW.dur;
  return { x, z, v, k, spin: s * 0.9 };
}
export function pathPoints(sweepK, n = 80) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const p = throwAt((i / n) * THROW.dur, sweepK);
    pts.push(new THREE.Vector3(p.x, 0.01, p.z));
  }
  return pts;
}
export function pathLine(sweepK, { color = 0xffffff, opacity = 0.5, dashed = false, width = 0.035 } = {}) {
  const pts = pathPoints(sweepK);
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 120, width, 6);
  geo.scale(1, 0.15, 1);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
  if (dashed) {
    // dashes: alpha stripes along the tube's u
    mat.alphaMap = canvasTex(64, 8, (g) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, 64, 8);
      g.fillStyle = "#fff";
      g.fillRect(0, 0, 32, 8);
    }, { repeat: [40, 1], srgb: false });
  }
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 4;
  return m;
}

// The house's opponents (red) and your earlier stones (gold), relative to the button.
export const HOUSE_STONES_WIN = [
  { c: "red", x: 0.95, z: -1.25 },
  { c: "red", x: -1.45, z: 0.55 },
  { c: "red", x: 1.35, z: 1.05 },
  { c: "gold", x: -0.42, z: -0.38 },
  { c: "gold", x: 0.5, z: 0.32 },
];
export const HOUSE_STONES = [
  { c: "red", x: 0.42, z: -0.52 },
  { c: "red", x: -0.78, z: 0.62 },
  { c: "red", x: 0.95, z: 0.95 },
  { c: "gold", x: -0.18, z: -0.88 },
  { c: "gold", x: 1.25, z: -0.35 },
];

// ------------------------------------------------------------------ Captain Joulz in the delivery slide
// After the approved Captain (docs/art/blender/captain-rig): black lacquer suit with gold piping, the gold cape, gold
// gloves and boots, a black helmet with a cyan visor. Posed low in the slide: the sliding foot under the chest, the
// trailing leg straight back, the throwing hand on the stone's handle, the other hand on a broom for balance.
// Local units are metres; +z is down the sheet; the stone's centre sits at local (0, 0, CAPTAIN_REACH).
export const CAPTAIN_REACH = 0.66;
export function buildCaptain() {
  const g = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0d13, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9b25a, metalness: 1, roughness: 0.28 });
  const capeM = new THREE.MeshStandardMaterial({ color: 0xd6a744, metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide });
  const visor = new THREE.MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.2 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (a, b, r, mat, piping = true) => {
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 6, 14), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    m.castShadow = true;
    g.add(m);
    if (piping) {
      // a gold seam along the outside of the limb
      const p = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.22, d.length() * 0.92, 4, 8), gold);
      p.position.copy(m.position).add(V(a.x > 0 || b.x > 0 ? r * 0.9 : -r * 0.9, r * 0.35, 0));
      p.quaternion.copy(m.quaternion);
      g.add(p);
    }
    return m;
  };
  const ball = (c, r, mat) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.position.copy(c);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const J = {
    hip: V(0, 0.42, -0.06),
    neck: V(0, 0.64, 0.24),
    head: V(0, 0.74, 0.38),
    sKnee: V(-0.07, 0.36, 0.28),
    sFoot: V(-0.07, 0.06, 0.12),
    tKnee: V(0.15, 0.13, -0.46),
    tFoot: V(0.19, 0.06, -0.88),
    rSh: V(0.14, 0.61, 0.2),
    rEl: V(0.1, 0.42, 0.44),
    rHand: V(0.0, 0.27, CAPTAIN_REACH - 0.06),
    lSh: V(-0.14, 0.61, 0.2),
    lEl: V(-0.36, 0.46, 0.22),
    lHand: V(-0.52, 0.31, 0.26),
  };
  // torso: chest to hips, a broad capsule with a gold belt
  limb(J.hip, J.neck, 0.13, black, false);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 24), gold);
  belt.position.copy(J.hip).lerp(J.neck, 0.18);
  belt.quaternion.setFromUnitVectors(V(0, 0, 1), J.neck.clone().sub(J.hip).normalize());
  g.add(belt);
  // legs, boots
  limb(J.hip.clone().add(V(-0.07, 0, 0)), J.sKnee, 0.065, black);
  limb(J.sKnee, J.sFoot, 0.055, black);
  limb(J.hip.clone().add(V(0.07, 0, 0)), J.tKnee, 0.065, black);
  limb(J.tKnee, J.tFoot, 0.055, black);
  for (const [f, dir] of [
    [J.sFoot, V(0, 0, 0.12)],
    [J.tFoot, V(0.02, -0.02, -0.1)],
  ]) {
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 4, 10), gold);
    boot.position.copy(f).add(dir.clone().multiplyScalar(0.5));
    boot.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    boot.castShadow = true;
    g.add(boot);
  }
  // arms, gold gloves
  limb(J.rSh, J.rEl, 0.05, black);
  limb(J.rEl, J.rHand, 0.045, black);
  limb(J.lSh, J.lEl, 0.05, black);
  limb(J.lEl, J.lHand, 0.045, black);
  ball(J.rHand, 0.055, gold);
  ball(J.lHand, 0.055, gold);
  ball(J.rSh, 0.07, gold);
  ball(J.lSh, 0.07, gold);
  // the broom: shaft from the hand to a pad on the ice ahead and to the left
  const padAt = V(-0.72, 0.04, 0.72);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, J.lHand.distanceTo(padAt) + 0.25), new THREE.MeshStandardMaterial({ color: 0x1b1f28, metalness: 0.6, roughness: 0.3 }));
  sh.position.copy(J.lHand).lerp(padAt, 0.45);
  sh.quaternion.setFromUnitVectors(V(0, 1, 0), padAt.clone().sub(J.lHand).normalize());
  g.add(sh);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.05, 0.1, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x142454, roughness: 0.7 }));
  pad.position.copy(padAt);
  pad.rotation.y = 0.5;
  g.add(pad);
  // helmet and visor
  const helmet = ball(J.head, 0.105, black);
  helmet.scale.set(1, 1.05, 1.08);
  const vz = new THREE.Mesh(new THREE.SphereGeometry(0.107, 24, 10, -0.9, 1.8, 1.15, 0.55), visor);
  vz.position.copy(J.head);
  g.add(vz);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.012, 6, 24, Math.PI), gold);
  crest.position.copy(J.head);
  crest.rotation.y = Math.PI / 2;
  g.add(crest);
  // the cape: shoulders to behind the hips, a cloth that waves with the slide
  const capeGeo = new THREE.PlaneGeometry(0.42, 0.82, 10, 16);
  const base = capeGeo.attributes.position.array.slice();
  const cape = new THREE.Mesh(capeGeo, capeM);
  cape.castShadow = true;
  g.add(cape);
  g.capeWave = (t) => {
    const p = capeGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const u = base[i] / 0.42; // −0.5..0.5 across
      const v = 0.5 - base[i + 1] / 0.82; // 0 at the shoulders, 1 at the hem
      const z = 0.16 - v * 0.72; // runs back over the back
      const y = 0.7 - v * 0.36 - v * v * 0.08 + Math.sin(v * 5 - t * 9 + u * 2) * 0.025 * v;
      const x = u * (0.3 + v * 0.12) + Math.sin(v * 4 - t * 7) * 0.015 * v;
      p[i] = x;
      p[i + 1] = y - u * u * 0.22;
      p[i + 2] = z;
    }
    capeGeo.attributes.position.needsUpdate = true;
    capeGeo.computeVertexNormals();
  };
  g.capeWave(0);
  g.scale.setScalar(1.05);
  return g;
}
