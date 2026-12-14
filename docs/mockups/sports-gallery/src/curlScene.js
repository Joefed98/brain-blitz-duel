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

// ------------------------------------------------------------------ Captain Joulz in the delivery
// After the approved Captain (docs/art/blender/captain-rig): black lacquer suit with gold piping, the gold cape, gold
// gloves and boots, a black helmet with a cyan visor. Round 3: a jointed rig posed through the delivery (crouched in
// the hack, the push-off, the low slide, the follow-through after the release, his hand still reaching for the target),
// and a cloth cape: a small cloth simulation pinned across his shoulders, draping over his back under gravity and
// streaming and rippling in the air as he slides, settling as he stops.
// Local units are metres; +z is down the sheet; the stone's centre sits at local (0, 0, CAPTAIN_REACH).
export const CAPTAIN_REACH = 0.66;

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// the poses: every joint, in local metres
const POSES = {
  // crouched in the hack, ready: hips up, the stone in front under the throwing hand, the broom out on the left
  aim: {
    hip: V3(0, 0.5, -0.2), chest: V3(0, 0.64, -0.02), neck: V3(0, 0.73, 0.08), head: V3(0, 0.86, 0.2),
    sHip: V3(-0.08, 0.49, -0.18), sKnee: V3(-0.09, 0.42, 0.14), sAnkle: V3(-0.09, 0.08, 0.04), sToe: V3(-0.09, 0.03, 0.18),
    tHip: V3(0.08, 0.49, -0.22), tKnee: V3(0.15, 0.24, -0.36), tAnkle: V3(0.17, 0.08, -0.6), tToe: V3(0.17, 0.02, -0.5),
    rSh: V3(0.16, 0.69, 0.04), rEl: V3(0.13, 0.46, 0.3), rHand: V3(0.0, 0.27, 0.6),
    lSh: V3(-0.16, 0.69, 0.04), lEl: V3(-0.36, 0.52, 0.1), lHand: V3(-0.5, 0.38, 0.22), pad: V3(-0.66, 0.04, 0.62),
  },
  // the slide: low lunge, the sliding foot under the chest, the trailing leg long behind with the toe on the ice
  slide: {
    hip: V3(0, 0.4, -0.06), chest: V3(0, 0.56, 0.14), neck: V3(0, 0.65, 0.25), head: V3(0, 0.78, 0.38),
    sHip: V3(-0.08, 0.4, -0.04), sKnee: V3(-0.09, 0.36, 0.3), sAnkle: V3(-0.09, 0.08, 0.14), sToe: V3(-0.09, 0.03, 0.3),
    tHip: V3(0.08, 0.4, -0.08), tKnee: V3(0.14, 0.16, -0.48), tAnkle: V3(0.18, 0.07, -0.9), tToe: V3(0.19, 0.02, -1.02),
    rSh: V3(0.16, 0.6, 0.2), rEl: V3(0.12, 0.42, 0.44), rHand: V3(0.0, 0.27, 0.6),
    lSh: V3(-0.16, 0.6, 0.2), lEl: V3(-0.4, 0.5, 0.24), lHand: V3(-0.58, 0.34, 0.32), pad: V3(-0.76, 0.04, 0.76),
  },
  // after the release: the throwing arm held out towards the target, palm open, chest lifting, eyes down the sheet
  follow: {
    hip: V3(0, 0.43, -0.06), chest: V3(0, 0.6, 0.14), neck: V3(0, 0.7, 0.24), head: V3(0, 0.83, 0.36),
    sHip: V3(-0.08, 0.43, -0.04), sKnee: V3(-0.09, 0.38, 0.3), sAnkle: V3(-0.09, 0.08, 0.14), sToe: V3(-0.09, 0.03, 0.3),
    tHip: V3(0.08, 0.43, -0.08), tKnee: V3(0.14, 0.17, -0.48), tAnkle: V3(0.18, 0.07, -0.9), tToe: V3(0.19, 0.02, -1.02),
    rSh: V3(0.16, 0.65, 0.2), rEl: V3(0.12, 0.55, 0.5), rHand: V3(0.04, 0.48, 0.8),
    lSh: V3(-0.16, 0.65, 0.2), lEl: V3(-0.4, 0.52, 0.22), lHand: V3(-0.6, 0.36, 0.28), pad: V3(-0.78, 0.04, 0.72),
  },
};

export function buildCaptain() {
  const g = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0d13, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9b25a, metalness: 1, roughness: 0.28 });
  const visor = new THREE.MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.2 });
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
  const sph = new THREE.SphereGeometry(1, 18, 12);
  const up = V3(0, 1, 0);
  const bones = [];
  // a bone: a cylinder between two joints (with a gold seam down its outside) and a ball at each end
  const bone = (a, b, r, mat = black, piping = true) => {
    const m = new THREE.Mesh(cyl, mat);
    m.castShadow = true;
    g.add(m);
    const p = piping ? new THREE.Mesh(cyl, gold) : null;
    if (p) g.add(p);
    const e = [a, b].map((k) => {
      const s = new THREE.Mesh(sph, mat);
      s.scale.setScalar(r);
      s.castShadow = true;
      g.add(s);
      return [k, s];
    });
    bones.push({ a, b, r, m, p, e });
  };
  bone("hip", "chest", 0.135, black, false);
  bone("chest", "neck", 0.12, black, false);
  bone("sHip", "sKnee", 0.066);
  bone("sKnee", "sAnkle", 0.056);
  bone("tHip", "tKnee", 0.066);
  bone("tKnee", "tAnkle", 0.056);
  bone("sAnkle", "sToe", 0.06, gold, false);
  bone("tAnkle", "tToe", 0.06, gold, false);
  bone("rSh", "rEl", 0.05);
  bone("rEl", "rHand", 0.044);
  bone("lSh", "lEl", 0.05);
  bone("lEl", "lHand", 0.044);
  const knob = (r, mat) => {
    const m = new THREE.Mesh(sph, mat);
    m.scale.setScalar(r);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const gloves = [knob(0.056, gold), knob(0.056, gold)];
  const pads = [knob(0.075, gold), knob(0.075, gold)];
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.019, 8, 28), gold);
  g.add(belt);
  // the broom
  const broomM = new THREE.MeshStandardMaterial({ color: 0x1b1f28, metalness: 0.6, roughness: 0.3 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 10), broomM);
  g.add(shaft);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.05, 0.1, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x142454, roughness: 0.7 }));
  g.add(pad);
  // helmet, visor and crest
  const head = new THREE.Group();
  const helmet = new THREE.Mesh(sph, black);
  helmet.scale.set(0.105, 0.11, 0.114);
  helmet.castShadow = true;
  const vz = new THREE.Mesh(new THREE.SphereGeometry(0.108, 24, 10, -0.9, 1.8, 1.15, 0.55), visor);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.107, 0.012, 6, 24, Math.PI), gold);
  crest.rotation.y = Math.PI / 2;
  head.add(helmet, vz, crest);
  g.add(head);

  // ---- the cape: a cloth of COLS × ROWS particles, the top row pinned across the shoulders
  const COLS = 11;
  const ROWS = 17;
  const WIDTH = 0.5;
  const LEN = 0.9;
  const capeGeo = new THREE.PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
  // gold satin outside (a sheen so the folds catch the light), a deeper gold lining
  const capeOut = new THREE.Mesh(capeGeo, new THREE.MeshPhysicalMaterial({ color: 0xf0bd52, emissive: 0x2a1800, metalness: 0.3, roughness: 0.36, sheen: 1, sheenColor: 0xfff0b0, sheenRoughness: 0.3, side: THREE.FrontSide }));
  const capeIn = new THREE.Mesh(capeGeo, new THREE.MeshPhysicalMaterial({ color: 0xa8741f, metalness: 0.15, roughness: 0.55, sheen: 0.6, sheenColor: 0xffd27a, side: THREE.BackSide }));
  capeOut.castShadow = true;
  capeOut.frustumCulled = capeIn.frustumCulled = false;
  g.add(capeOut, capeIn);
  const n = COLS * ROWS;
  const pos = new Float32Array(n * 3);
  const prev = new Float32Array(n * 3);
  // rest layout: a trapezoid, a little wider at the hem
  const rest = [];
  const at = (c, r) => r * COLS + c;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) rest.push([(c / (COLS - 1) - 0.5) * WIDTH * (0.8 + 0.55 * (r / (ROWS - 1))), (-r / (ROWS - 1)) * LEN]);
  const links = [];
  const link = (i, j, k) => links.push([i, j, Math.hypot(rest[i][0] - rest[j][0], rest[i][1] - rest[j][1]), k]);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (c + 1 < COLS) link(at(c, r), at(c + 1, r), 1);
      if (r + 1 < ROWS) link(at(c, r), at(c, r + 1), 1);
      if (c + 1 < COLS && r + 1 < ROWS) {
        link(at(c, r), at(c + 1, r + 1), 0.6);
        link(at(c + 1, r), at(c, r + 1), 0.6);
      }
      // weak bend links: the satin folds and ripples instead of holding flat
      if (c + 2 < COLS) link(at(c, r), at(c + 2, r), 0.02);
      if (r + 2 < ROWS) link(at(c, r), at(c, r + 2), 0.03);
    }

  let J = null;
  const lerpPose = (A, B, k) => {
    const o = {};
    for (const key in A) o[key] = A[key].clone().lerp(B[key], k);
    return o;
  };
  const poseAt = (t) => {
    // crouched in the hack before 0, the push-off to 0.25 s, the slide to the release at 0.9, the follow-through
    let o;
    if (t <= 0) o = lerpPose(POSES.aim, POSES.aim, 0);
    else if (t < 0.3) o = lerpPose(POSES.aim, POSES.slide, smooth(t / 0.3));
    else if (t < 0.9) o = lerpPose(POSES.slide, POSES.slide, 0);
    else o = lerpPose(POSES.slide, POSES.follow, smooth(clamp((t - 0.9) / 0.5, 0, 1)));
    // life: a breath in the hack, the balance arm and broom working, the head steady on the target
    const breath = t <= 0 ? Math.sin(t * 3.2) * 0.012 : 0;
    for (const k of ["chest", "neck", "head", "rSh", "lSh", "lEl"]) o[k].y += breath;
    const sway = t > 0 ? Math.sin(t * 5.5) * 0.025 * clamp(t / 0.4, 0, 1) : Math.sin(t * 2.1) * 0.01;
    o.lHand.x += sway;
    o.lHand.y += sway * 0.5;
    o.lEl.y += sway * 0.4;
    o.pad.x += sway * 1.6;
    return o;
  };
  // the cloth's pins and the bodies it rests on, from a pose
  const pinsOf = (P) => {
    const axis = P.neck.clone().sub(P.hip).normalize();
    const side = V3(1, 0, 0);
    const back = axis.clone().cross(side).normalize(); // points up and back off the shoulders
    const pins = [];
    for (let c = 0; c < COLS; c++) {
      const u = c / (COLS - 1);
      const p = P.lSh.clone().lerp(P.rSh, u).add(V3(0, 0.03, 0));
      p.addScaledVector(back, 0.05 + 0.05 * Math.sin(Math.PI * u));
      p.x *= 0.85; // gathered at the shoulders, so it falls in folds
      pins.push(p);
    }
    return pins;
  };
  const bodiesOf = (P) => {
    const b = [];
    for (let i = 0; i <= 4; i++) b.push([P.hip.clone().lerp(P.neck, i / 4), 0.165]);
    b.push([P.rSh, 0.09], [P.lSh, 0.09], [P.head, 0.13]);
    for (const [h, k] of [["tHip", "tKnee"], ["sHip", "sKnee"]]) for (let i = 0; i <= 3; i++) b.push([P[h].clone().lerp(P[k], i / 3), 0.085]);
    return b;
  };
  const resetCloth = (P) => {
    const pins = pinsOf(P);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        // hung straight down behind the pins, then let fall
        const i = at(c, r) * 3;
        const p = pins[c];
        pos[i] = p.x * (1 + r * 0.02);
        pos[i + 1] = p.y + 0.05 - (r / (ROWS - 1)) * LEN * 0.4;
        pos[i + 2] = p.z - (r / (ROWS - 1)) * LEN * 0.9;
        // a start in pleats, so the gathered width buckles into folds rather than staying flat
        pos[i + 1] += (c % 2 ? 1 : -1) * 0.03 * (0.3 + r / (ROWS - 1));
        prev[i] = pos[i];
        prev[i + 1] = pos[i + 1];
        prev[i + 2] = pos[i + 2];
      }
  };
  const DT = 1 / 120;
  let simT = null;
  const step = (t, speed) => {
    const P = poseAt(t);
    const pins = pinsOf(P);
    const bodies = bodiesOf(P);
    // the air moves back past him as fast as he slides (capped, the mockup's clock is quick), with gusting flutter
    const wind = Math.min(speed, 8) * 0.45;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = at(c, r) * 3;
        if (r === 0) continue;
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        const vx = (x - prev[i]) / DT, vy = (y - prev[i + 1]) / DT, vz = (z - prev[i + 2]) / DT;
        const v = r / (ROWS - 1);
        // flutter: a ripple running back down the cape (the hem moves most) and a slower side to side gust
        const ripple = Math.sin(t * 17 - r * 1.05 + c * 0.35);
        const gust = wind * (0.55 * ripple + 0.2 * Math.sin(t * 6.3 + c * 0.9));
        const drag = 3.2 + 2.5 * v;
        const ax = drag * (gust * 0.3 - vx);
        const ay = -9.8 + drag * (gust * (0.6 + 1.2 * v) + wind * 0.22 - vy);
        const az = drag * (-wind * (1 + 0.25 * ripple) - vz);
        prev[i] = x;
        prev[i + 1] = y;
        prev[i + 2] = z;
        pos[i] = x + vx * DT * 0.995 + ax * DT * DT;
        pos[i + 1] = y + vy * DT * 0.995 + ay * DT * DT;
        pos[i + 2] = z + vz * DT * 0.995 + az * DT * DT;
      }
    for (let it = 0; it < 10; it++) {
      for (let c = 0; c < COLS; c++) {
        const i = at(c, 0) * 3;
        pos[i] = pins[c].x;
        pos[i + 1] = pins[c].y;
        pos[i + 2] = pins[c].z;
      }
      for (const [a, b, L, k] of links) {
        const ia = a * 3, ib = b * 3;
        const dx = pos[ib] - pos[ia], dy = pos[ib + 1] - pos[ia + 1], dz = pos[ib + 2] - pos[ia + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const f = ((d - L) / d) * 0.5 * k;
        const pa = a < COLS ? 0 : 1, pb = b < COLS ? 0 : 1;
        const wa = pa / (pa + pb || 1) * 2, wb = pb / (pa + pb || 1) * 2;
        pos[ia] += dx * f * wa;
        pos[ia + 1] += dy * f * wa;
        pos[ia + 2] += dz * f * wa;
        pos[ib] -= dx * f * wb;
        pos[ib + 1] -= dy * f * wb;
        pos[ib + 2] -= dz * f * wb;
      }
      for (let i = COLS * 3; i < n * 3; i += 3) {
        for (const [cpt, rad] of bodies) {
          const dx = pos[i] - cpt.x, dy = pos[i + 1] - cpt.y, dz = pos[i + 2] - cpt.z;
          const d = Math.hypot(dx, dy, dz);
          if (d < rad && d > 1e-6) {
            const f = rad / d;
            pos[i] = cpt.x + dx * f;
            pos[i + 1] = cpt.y + dy * f;
            pos[i + 2] = cpt.z + dz * f;
          }
        }
        if (pos[i + 1] < 0.012) pos[i + 1] = 0.012;
      }
    }
  };
  // run the cloth to time t (from a settled start if t went back), with speed(t) his speed down the sheet
  const simTo = (t, speed) => {
    if (simT === null || t < simT - 1e-6) {
      simT = Math.min(-1.6, t - 1.6);
      resetCloth(poseAt(simT));
    }
    while (simT + DT <= t + 1e-9) {
      simT += DT;
      step(simT, speed(simT));
    }
  };

  const tmp = V3(0, 0, 0);
  const place = (P) => {
    for (const bn of bones) {
      const a = P[bn.a], b = P[bn.b];
      const d = tmp.copy(b).sub(a);
      const len = d.length();
      bn.m.position.copy(a).add(b).multiplyScalar(0.5);
      bn.m.quaternion.setFromUnitVectors(up, d.normalize());
      bn.m.scale.set(bn.r, len, bn.r);
      for (const [k, s] of bn.e) s.position.copy(P[k]);
      if (bn.p) {
        bn.p.position.copy(bn.m.position).add(V3(Math.sign(a.x + b.x || 1) * bn.r * 0.92, bn.r * 0.3, 0));
        bn.p.quaternion.copy(bn.m.quaternion);
        bn.p.scale.set(bn.r * 0.22, len * 0.9, bn.r * 0.22);
      }
    }
    gloves[0].position.copy(P.rHand);
    gloves[1].position.copy(P.lHand);
    pads[0].position.copy(P.rSh);
    pads[1].position.copy(P.lSh);
    belt.position.copy(P.hip).lerp(P.chest, 0.15);
    belt.quaternion.setFromUnitVectors(V3(0, 0, 1), P.chest.clone().sub(P.hip).normalize());
    shaft.position.copy(P.lHand).lerp(P.pad, 0.45);
    const sd = P.pad.clone().sub(P.lHand);
    shaft.scale.set(1, sd.length() + 0.25, 1);
    shaft.quaternion.setFromUnitVectors(up, sd.normalize());
    pad.position.copy(P.pad);
    pad.rotation.y = 0.5;
    head.position.copy(P.head);
    head.rotation.x = -0.15;
  };
  const speedNow = (t, speed) => speed(t);
  g.update = (t, speed = () => 0) => {
    J = poseAt(t);
    place(J);
    simTo(t, speed);
    const p = capeGeo.attributes.position.array;
    for (let i = 0; i < n * 3; i++) p[i] = pos[i];
    capeGeo.attributes.position.needsUpdate = true;
    capeGeo.computeVertexNormals();
    // the satin's fine life on top of the cloth: soft folds falling from the gathered shoulders, and in the air a
    // ripple running down to the hem (the sim carries the drape and the big movement)
    const nr = capeGeo.attributes.normal.array;
    const air = Math.min(1, speedNow(t, speed) / 6);
    for (let r = 1; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = at(c, r) * 3;
        const v = r / (ROWS - 1);
        const edge = c === 0 || c === COLS - 1 ? 0.4 : 1;
        const d = edge * (0.022 * Math.sin((c / (COLS - 1)) * Math.PI * 4.5) * (0.35 + v) + air * 0.03 * v * Math.sin(t * 15 - r * 0.85 + c * 0.45));
        p[i] += nr[i] * d;
        p[i + 1] += nr[i + 1] * d;
        p[i + 2] += nr[i + 2] * d;
      }
    capeGeo.computeVertexNormals();
    capeGeo.computeBoundingSphere();
  };
  // round 2's name for the cape's update, kept for the pages that call it
  g.capeWave = (t) => g.update(t);
  g.update(0);
  g.scale.setScalar(1.05);
  return g;
}
