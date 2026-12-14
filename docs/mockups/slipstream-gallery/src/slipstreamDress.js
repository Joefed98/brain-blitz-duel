// Round 3's dressing of the velodrome (gallery only): the hall's reflections, real figures in the near rows with flags
// and phone lights further up, a filled infield (team pods, coaches, riders on rollers, a lit floor, a big screen) and a
// lit finish line under a gantry with the bell and the lap board. Nothing here moves a rider or changes a timing.
import { THREE, canvasTex, rng, particles, flag, lerp } from "./kit.js";
import { trackPoint, hallPoint, lapStrip, lineAt, buildRider, LAP, TRACK_E } from "./slipstreamScene.js";

export const TEAMS = [
  { jersey: "#E8374A", accent: "#F5F5F7", name: "ROSSO", wheel: "spokes" },
  { jersey: "#2F6BFF", accent: "#F2E14C", name: "AZUR", wheel: "tri" },
  { jersey: "#4CC24A", accent: "#0B1020", name: "VERDE", wheel: "spokes" },
  { jersey: "#B06CFF", accent: "#3FD7F2", name: "NOVA", wheel: "tri" },
  { jersey: "#F5F5F7", accent: "#E8374A", name: "BLANC", wheel: "spokes", helmet: "#E8374A" },
  { jersey: "#10131C", accent: "#F2C75C", name: "JOULZ", wheel: "tri" },
];

// the hall's light, mirrored by the varnish and the kit: the roof's light rows, the wall's warm ring and the dim stands
export function hallEnv(renderer, scene) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x04060c);
  const hot = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide });
  for (let z = -98; z <= 98; z += 14) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(92, 0.5, 1.6), hot(0xfff2dc, 7));
    b.position.set(0, 28, z);
    env.add(b);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(55, 0.9, 6, 96), hot(0xffd9a0, 3.5));
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1, 1.7, 1);
  ring.position.y = 15;
  env.add(ring);
  const stands = new THREE.Mesh(new THREE.CylinderGeometry(62, 46, 22, 64, 1, true), hot(0x1c2540, 1));
  stands.scale.set(1, 1, 1.75);
  stands.position.y = 6;
  env.add(stands);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.015, 0.1, 400);
  scene.environment = rt.texture;
  scene.environmentIntensity = 0.6;
  pm.dispose();
}

function radialTex(inner, outer) {
  return canvasTex(128, 128, (g) => {
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, inner);
    rg.addColorStop(1, outer);
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
  });
}

// ------------------------------------------------------------------ the crowd
// Five stepped rows of seated (and some standing, cheering) figures right behind the rail, flags waved on poles in the
// rows and above, and the upper stands lit by phone lights.
export function crowdRows(scene) {
  const ROWS = 5, STEP = 1.0, RISE = 0.584, SEAT = 0.6;
  const concrete = new THREE.MeshStandardMaterial({ color: 0x252b3d, roughness: 0.85 });
  const nose = new THREE.MeshStandardMaterial({ color: 0x3a4566, roughness: 0.6 });
  for (let r = 0; r < ROWS; r++) {
    const o = 0.6 + r * STEP, y = (r + 1) * RISE;
    scene.add(lapStrip(0, LAP, 1, (s) => [hallPoint(s, o, y), hallPoint(s, o + STEP, y)], concrete));
    scene.add(lapStrip(0, LAP, 1, (s) => [hallPoint(s, o, y - RISE), hallPoint(s, o, y)], nose));
  }
  const Rn = rng(77);
  const shirts = ["#E8374A", "#2F6BFF", "#4CC24A", "#B06CFF", "#F5F5F7", "#F2C75C", "#1c2238", "#3FD7F2", "#2a2f44", "#e8e0cf", "#7a2230", "#24407a"];
  const skins = ["#f1c7a3", "#d9a37b", "#b87a52", "#8a5634", "#5e3a22", "#c98f6a"];
  const seats = [];
  for (let r = 0; r < ROWS; r++)
    for (let s = (r % 2) * 0.3; s < LAP; s += SEAT) {
      if (s % 14 < 1.3) continue; // an aisle
      if (Rn() < 0.1) continue; // an empty seat
      seats.push({ s: s + (Rn() - 0.5) * 0.12, r, stand: Rn() < 0.16 });
    }
  const bodyG = new THREE.CapsuleGeometry(0.19, 0.34, 4, 8);
  const headG = new THREE.SphereGeometry(0.12, 10, 8);
  const armG = new THREE.CapsuleGeometry(0.055, 0.42, 3, 6);
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.75 }), seats.length);
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ roughness: 0.7 }), seats.length);
  const standing = seats.filter((p) => p.stand);
  const arms = new THREE.InstancedMesh(armG, new THREE.MeshStandardMaterial({ roughness: 0.75 }), standing.length * 2);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
  const c = new THREE.Color();
  let ai = 0;
  seats.forEach((p, i) => {
    const o = 0.6 + p.r * STEP + 0.5, y = (p.r + 1) * RISE + (p.stand ? 0.78 : 0.42);
    const pos = hallPoint(p.s, o, y);
    m.compose(pos, q, sc);
    bodies.setMatrixAt(i, m);
    const shirt = shirts[Math.floor(Rn() * shirts.length)];
    bodies.setColorAt(i, c.set(shirt));
    m.compose(pos.clone().add(new THREE.Vector3(0, 0.4, 0)), q, sc);
    heads.setMatrixAt(i, m);
    heads.setColorAt(i, c.set(skins[Math.floor(Rn() * skins.length)]));
    if (p.stand) {
      const l = lineAt(p.s);
      const along = new THREE.Vector3(Math.cos(l.h), 0, Math.sin(l.h) * -1);
      for (const sg of [-1, 1]) {
        const a = new THREE.Quaternion().setFromAxisAngle(along, sg * 0.35);
        m.compose(pos.clone().add(new THREE.Vector3(0, 0.52, 0)).addScaledVector(along, sg * 0.22), a, sc);
        arms.setMatrixAt(ai, m);
        arms.setColorAt(ai++, c.set(shirt));
      }
    }
  });
  for (const im of [bodies, heads, arms]) {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
  }
  // flags: team colours on poles, held in the near rows and higher up
  const flagTex = (cols) =>
    canvasTex(96, 64, (g, w, h) => {
      cols.forEach((col, i) => {
        g.fillStyle = col;
        g.fillRect((i * w) / cols.length, 0, w / cols.length + 1, h);
      });
    });
  const sets = [["#E8374A", "#F5F5F7"], ["#2F6BFF", "#F2E14C"], ["#4CC24A", "#0B1020", "#4CC24A"], ["#B06CFF", "#3FD7F2"], ["#F2C75C", "#10131C", "#F2C75C"], ["#F5F5F7", "#E8374A", "#F5F5F7"]];
  const texes = sets.map(flagTex);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xcfd6e6, roughness: 0.4, metalness: 0.6 });
  const flags = [];
  for (let i = 0; i < 46; i++) {
    const s = (i / 46) * LAP + Rn() * 3;
    const o = i % 3 === 0 ? 7 + Rn() * 6 : 1.4 + Math.floor(Rn() * 4) * STEP;
    const y = o > 6 ? (o - 0.6) * RISE + 0.9 : Math.ceil((o - 0.6) / STEP) * RISE + 1.0;
    const base = hallPoint(s, o, y);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 6), poleMat);
    pole.position.copy(base).add(new THREE.Vector3(0, 0.85, 0));
    scene.add(pole);
    const f = flag(texes[i % texes.length], 1.1, 0.7, 10);
    f.material.emissive = new THREE.Color(0xffffff);
    f.material.emissiveMap = f.material.map;
    f.material.emissiveIntensity = 0.25;
    f.position.copy(base).add(new THREE.Vector3(0, 1.35, 0));
    const l = lineAt(s);
    f.rotation.y = l.h + Math.PI / 2 + (Rn() - 0.5) * 0.6;
    f.castShadow = false;
    scene.add(f);
    flags.push({ f, ph: Rn() * 6 });
  }
  // phone lights in the upper stands: small cold points, each twinkling on its own beat
  const N = 900;
  const phones = particles(N, { color: 0xeaf4ff, size: 0.3, additive: true, opacity: 1 });
  scene.add(phones);
  const ph = Array.from({ length: N }, () => ({ s: Rn() * LAP, o: 6.2 + Rn() * 9.4, k: Rn(), sp: 1 + Rn() * 3, big: Rn() < 0.05 }));
  return {
    tick(t) {
      flags.forEach(({ f, ph: p }) => f.wave(t + p, 0.18));
      ph.forEach((p, i) => {
        const pos = hallPoint(p.s, p.o, (p.o - 0.6) * RISE + 1.1);
        const tw = 0.35 + 0.65 * Math.sin(t * p.sp + p.k * 20) ** 2;
        phones.set(i, pos.x, pos.y, pos.z, p.big ? 2.2 : 1, p.k < 0.12 ? 0 : tw);
      });
      phones.commit();
    },
  };
}

// ------------------------------------------------------------------ the infield
// Six team pods along the straights (a canopy in the team's colour, a wall with its name, bikes on stands, two coaches
// and a rider warming up on rollers), pools of light on the floor, and a big screen standing in the middle.
function simpleBike(col) {
  const g = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.7 });
  const fr = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(col), roughness: 0.3, clearcoat: 1 });
  for (const x of [-0.5, 0.52]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.02, 6, 32), black);
    w.position.set(x, 0.34, 0);
    g.add(w);
  }
  const tube = (a, b, r) => {
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), fr);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(m);
  };
  const BB = new THREE.Vector3(0, 0.3, 0), seat = new THREE.Vector3(-0.17, 0.86, 0), head = new THREE.Vector3(0.42, 0.8, 0);
  tube(BB, seat, 0.03);
  tube(BB, head, 0.034);
  tube(seat, head, 0.024);
  tube(BB, new THREE.Vector3(-0.5, 0.34, 0), 0.018);
  tube(seat, new THREE.Vector3(-0.5, 0.34, 0), 0.016);
  tube(head, new THREE.Vector3(0.52, 0.34, 0), 0.026);
  return g;
}
function person(col, skin = 0xd9a37b) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: 0.6 }));
  body.position.y = 1.0;
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.6, 4, 8), new THREE.MeshStandardMaterial({ color: 0x1a1d28, roughness: 0.7 }));
  legs.position.y = 0.45;
  legs.scale.set(1.25, 1, 1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 }));
  head.position.y = 1.62;
  g.add(legs, body, head);
  return g;
}

export function infieldDress(scene) {
  const pool = radialTex("rgba(255,240,215,0.55)", "rgba(255,240,215,0)");
  const rollers = [];
  const screens = [];
  TEAMS.forEach((tm, i) => {
    const side = i < 3 ? 1 : -1, zc = -20 + (i % 3) * 20; // sim along (z); three.js z = -zc
    const pod = new THREE.Group();
    pod.position.set(side * 13.5, 0, -zc);
    pod.rotation.y = side > 0 ? 0 : Math.PI; // +x towards the straight
    scene.add(pod);
    const col = new THREE.Color(tm.jersey);
    // the floor mat and the pool of light over it
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(7, 8.2), new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.35), roughness: 0.8 }));
    mat.rotation.x = -Math.PI / 2;
    mat.position.y = 0.01;
    pod.add(mat);
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    lp.rotation.x = -Math.PI / 2;
    lp.position.y = 0.03;
    pod.add(lp);
    // the back wall with the team's name, facing the track
    const wallTex = canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = tm.jersey;
      g.fillRect(0, 0, w, h);
      g.fillStyle = tm.accent;
      g.fillRect(0, h - 26, w, 26);
      g.fillStyle = tm.jersey === "#F5F5F7" ? "#0b1020" : "#ffffff";
      if (tm.name === "JOULZ") g.fillStyle = "#F2C75C";
      g.font = "900 92px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(tm.name, w / 2, h / 2 - 8);
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.5, 7.6), [
      new THREE.MeshStandardMaterial({ map: wallTex, emissive: 0xffffff, emissiveMap: wallTex, emissiveIntensity: 0.45, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0x141a2a }),
      new THREE.MeshStandardMaterial({ color: 0x141a2a }),
      new THREE.MeshStandardMaterial({ color: 0x141a2a }),
      new THREE.MeshStandardMaterial({ color: 0x141a2a }),
      new THREE.MeshStandardMaterial({ color: 0x141a2a }),
    ]);
    wallTex.center.set(0.5, 0.5);
    wallTex.rotation = 0;
    wall.position.set(-3.2, 1.25, 0);
    pod.add(wall);
    // the canopy in the team's colour, lit underneath
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 7.6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, emissive: col, emissiveIntensity: 0.15 }));
    canopy.position.set(0, 2.9, 0);
    canopy.rotation.z = -0.08;
    pod.add(canopy);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2dc).multiplyScalar(2) }));
    strip.position.set(1.6, 2.72, 0);
    pod.add(strip);
    for (const zz of [-3.6, 3.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8), new THREE.MeshStandardMaterial({ color: 0x9aa3b4, metalness: 0.8, roughness: 0.3 }));
      post.position.set(2.9, 1.45, zz);
      pod.add(post);
    }
    // two bikes on stands against the wall
    for (const zz of [-2.4, -0.9]) {
      const b = simpleBike(tm.jersey === "#10131C" ? "#F2C75C" : tm.jersey);
      b.position.set(-2.4, 0.12, zz);
      b.rotation.y = Math.PI / 2;
      pod.add(b);
    }
    // two coaches, one at the track's edge with a board
    const c1 = person(tm.jersey === "#F5F5F7" ? "#c9ced8" : tm.jersey);
    c1.position.set(2.6, 0, 2.2);
    pod.add(c1);
    const c2 = person("#1c2238");
    c2.position.set(0.4, 0, -2.6);
    pod.add(c2);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.7), new THREE.MeshStandardMaterial({ color: 0xf5f5f7, emissive: 0xffffff, emissiveIntensity: 0.3 }));
    board.position.set(2.95, 1.35, 2.2);
    pod.add(board);
    // a rider warming up on rollers
    const r = buildRider({ ...tm, label: String(i + 1), shadows: false });
    r.position.set(0.6, 0.22, 1.1);
    pod.add(r);
    const drum = new THREE.MeshStandardMaterial({ color: 0x9aa3b4, metalness: 0.9, roughness: 0.25 });
    for (const x of [-0.58, -0.42, 0.52]) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 12), drum);
      d.rotation.x = Math.PI / 2;
      d.position.set(0.6 + x, 0.07, 1.1);
      pod.add(d);
    }
    rollers.push({ r, ph: i * 1.3 });
  });

  // the big screen: two faces back to back on a dark frame, standing in the middle of the infield
  const sc = document.createElement("canvas");
  sc.width = 1024;
  sc.height = 576;
  const stex = new THREE.CanvasTexture(sc);
  stex.colorSpace = THREE.SRGBColorSpace;
  stex.anisotropy = 8;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.6, 16.6), new THREE.MeshStandardMaterial({ color: 0x0b0f1c, roughness: 0.5, metalness: 0.4 }));
  frame.position.set(0, 6.4, 0);
  scene.add(frame);
  for (const sgn of [1, -1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: stex, color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: true }));
    face.position.set(sgn * 0.36, 6.4, 0);
    face.rotation.y = (sgn * Math.PI) / 2;
    scene.add(face);
    screens.push(face);
  }
  for (const zz of [-6, 6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 0.5), new THREE.MeshStandardMaterial({ color: 0x1a2030, metalness: 0.6, roughness: 0.4 }));
    leg.position.set(0, 0.9, zz);
    scene.add(leg);
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshBasicMaterial({ map: radialTex("rgba(120,170,255,0.35)", "rgba(120,170,255,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.04;
  scene.add(glow);

  // the screen's picture: LIVE, the lap and the race order with each team's colour (YOU in gold)
  const setScreen = ({ lap = "LAP 2 / 3", order = ["ROSSO", "AZUR", "VERDE", "YOU", "NOVA", "BLANC"], title = "LIVE" } = {}) => {
    const g = sc.getContext("2d");
    const W = 1024, H = 576;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0a1230");
    bg.addColorStop(1, "#05070f");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#E8374A";
    g.fillRect(40, 40, 120, 52);
    g.fillStyle = "#fff";
    g.font = "900 36px Archivo, sans-serif";
    g.textBaseline = "middle";
    g.fillText(title, 58, 67);
    g.fillStyle = "#F2C75C";
    g.font = "900 44px Archivo, sans-serif";
    g.fillText("SLIPSTREAM · " + lap, 186, 67);
    const col = { ROSSO: "#E8374A", AZUR: "#2F6BFF", VERDE: "#4CC24A", NOVA: "#B06CFF", BLANC: "#F5F5F7", YOU: "#F2C75C" };
    order.forEach((n, i) => {
      const y = 132 + i * 70;
      g.fillStyle = n === "YOU" ? "rgba(242,199,92,0.22)" : "rgba(255,255,255,0.06)";
      g.fillRect(40, y, W - 80, 58);
      g.fillStyle = col[n] || "#fff";
      g.fillRect(40, y, 14, 58);
      g.fillStyle = n === "YOU" ? "#F2C75C" : "#eef2ff";
      g.font = "900 40px Archivo, sans-serif";
      g.fillText(`${i + 1}`, 80, y + 30);
      g.fillText(n === "YOU" ? "CAPTAIN JOULZ" : n, 150, y + 30);
    });
    stex.needsUpdate = true;
  };
  setScreen();
  return {
    setScreen,
    tick(t) {
      rollers.forEach(({ r, ph }) => r.userData.pose(t * 9 + ph, "race", 1, t, 0.2));
    },
  };
}

// ------------------------------------------------------------------ the finish
// The line lit (a glowing white band, the black line across it), a gantry over the track with a lit FINISH sign and a
// row of lamps, the photo-finish post, the bell and the lap board on the infield post.
export function finishLine(scene) {
  const band = (w, col, up) => {
    const pos = [], idx = [];
    const es = [-0.9, 0, 1, 2, 3, 4, 5, 6, TRACK_E];
    for (const sx of [-w, w])
      for (const e of es) {
        const p = trackPoint(sx, e, up);
        pos.push(p.x, p.y, p.z);
      }
    const n = es.length;
    for (let j = 0; j < n - 1; j++) idx.push(j, n + j, j + 1, j + 1, n + j, n + j + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    // unlit paint: the strip's normals face down, so a lit material drew the white band black
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    scene.add(m);
    return m;
  };
  const white = band(0.36, new THREE.Color(0xfff6e6).multiplyScalar(1.5), 0.012);
  band(0.04, 0x0c0c10, 0.02);
  // a pool of light on the boards over the line, laid on the banking itself
  const pool = lapStrip(-3.5, 3.5, 0.5, (x) => [trackPoint(x, -0.6, 0.03), trackPoint(x, 3.2, 0.03), trackPoint(x, TRACK_E, 0.03)], new THREE.MeshBasicMaterial({ map: radialTex("rgba(255,244,220,0.42)", "rgba(255,244,220,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 7);
  pool.receiveShadow = false;
  scene.add(pool);
  // the gantry: posts on the infield and beyond the fence, a crossbar over the track
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a2032, roughness: 0.35, metalness: 0.7 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe0b55a, metalness: 1, roughness: 0.25, emissive: 0x3a2400, emissiveIntensity: 0.6 });
  const pIn = trackPoint(0, -1.7), pOut = trackPoint(0, TRACK_E + 0.9, 0);
  pOut.y = pIn.y;
  const TOP = 7.4;
  const post = (p) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, TOP, 0.4), metal);
    m.position.set(p.x, TOP / 2, p.z);
    scene.add(m);
  };
  post(pIn);
  post(pOut);
  const span = pIn.distanceTo(pOut);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(span + 0.4, 0.9, 0.5), metal);
  bar.position.set((pIn.x + pOut.x) / 2, TOP - 0.45, (pIn.z + pOut.z) / 2);
  bar.lookAt(pOut.x, TOP - 0.45, pOut.z);
  bar.rotateY(Math.PI / 2);
  scene.add(bar);
  const trimB = new THREE.Mesh(new THREE.BoxGeometry(span + 0.42, 0.06, 0.52), goldM);
  trimB.position.copy(bar.position).add(new THREE.Vector3(0, -0.46, 0));
  trimB.quaternion.copy(bar.quaternion);
  scene.add(trimB);
  // the FINISH sign, facing the riders as they come
  const signTex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = "#06080f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = "900 84px Archivo, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("FINISH", w * 0.5, h / 2 + 4);
    g.fillStyle = "#F2C75C";
    g.font = "900 56px Archivo, sans-serif";
    g.fillText("JOULZ", w * 0.14, h / 2 + 4);
    g.fillText("JOULZ", w * 0.86, h / 2 + 4);
  });
  for (const sgn of [1, -1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(span, span / 8), new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(1.3, 1.3, 1.3) }));
    sign.position.copy(bar.position);
    sign.quaternion.copy(bar.quaternion);
    sign.rotateY(sgn > 0 ? 0 : Math.PI);
    sign.translateZ(0.26);
    scene.add(sign);
  }
  // the lamps under the bar
  const lampTex = radialTex("rgba(255,255,255,1)", "rgba(255,244,220,0)");
  const lamps = [];
  for (let k = 0; k <= 8; k++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, color: 0xfff2dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.position.copy(pIn.clone().lerp(pOut, 0.06 + 0.88 * (k / 8))).setY(TOP - 1.05);
    sp.scale.setScalar(1.1);
    scene.add(sp);
    lamps.push(sp);
  }
  // the photo-finish post on the infield, with its red light
  const pf = trackPoint(0, -1.3);
  const pfPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), metal);
  pfPole.position.set(pf.x, 1.2, pf.z + 0.9);
  scene.add(pfPole);
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.5), metal);
  cam.position.set(pf.x, 2.5, pf.z + 0.9);
  scene.add(cam);
  const red = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, color: 0xff3048, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  red.position.set(pf.x + 0.22, 2.6, pf.z + 0.9);
  red.scale.setScalar(0.6);
  scene.add(red);
  // the bell, hung from a bracket on the infield post, and its glow when struck
  const bellG = new THREE.Group();
  bellG.position.set(pIn.x + 0.3, 4.6, pIn.z + 0.5);
  scene.add(bellG);
  const prof = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    prof.push(new THREE.Vector2(0.06 + 0.36 * Math.pow(k, 1.6) + (k > 0.85 ? (k - 0.85) * 0.6 : 0), -k * 0.62));
  }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), new THREE.MeshStandardMaterial({ color: 0xe8bc5a, metalness: 1, roughness: 0.2, emissive: 0x4a3000, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  bellG.add(bell);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.7), metal);
  arm.position.set(-0.3, 4.62, pIn.z + 0.15);
  arm.position.x = pIn.x + 0.15;
  scene.add(arm);
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, color: 0xffd36a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  ring.position.copy(bellG.position).add(new THREE.Vector3(0, -0.35, 0));
  scene.add(ring);
  // the lap board: the laps to go, white on black, lit
  const lc = document.createElement("canvas");
  lc.width = 256;
  lc.height = 320;
  const ltex = new THREE.CanvasTexture(lc);
  ltex.colorSpace = THREE.SRGBColorSpace;
  const lb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 0.14), [metal, metal, metal, metal, new THREE.MeshBasicMaterial({ map: ltex }), metal]);
  const lbp = trackPoint(-4.5, -1.9); // just before the line, facing the riders as they come, turned a little to the track
  lb.position.set(lbp.x, 2.3, lbp.z);
  lb.rotation.y = 0.5;
  scene.add(lb);
  const lbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8), metal);
  lbPost.position.set(lbp.x, 0.65, lbp.z);
  scene.add(lbPost);
  const setLap = (n, gold = false) => {
    const g = lc.getContext("2d");
    g.fillStyle = "#05070d";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = gold ? "#F2C75C" : "#3a4566";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 310);
    g.fillStyle = gold ? "#F2C75C" : "#ffffff";
    g.font = "900 220px Archivo, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 128, 172);
    ltex.needsUpdate = true;
  };
  setLap(2);
  return {
    setLap,
    // swing: the bell's angle (rad); strike: 0..1, the glow of the last strike
    setBell(swing, strike = 0) {
      bellG.rotation.z = swing;
      ring.material.opacity = strike;
      ring.scale.setScalar(lerp(0.6, 2.6, strike));
    },
    tick(t) {
      white.material.color.setScalar(1.35 + 0.15 * Math.sin(t * 3));
      lamps.forEach((l, i) => l.material.color.setRGB(1, 0.95, 0.86).multiplyScalar(0.85 + 0.15 * Math.sin(t * 4 + i)));
      red.material.opacity = 0.6 + 0.4 * (Math.sin(t * 9) > 0 ? 1 : 0);
    },
  };
}
