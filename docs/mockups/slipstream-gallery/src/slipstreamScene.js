// Slipstream's velodrome in three.js, for the gallery only. The track's geometry is today's
// (src/lib/arcade/slipstreamView.ts): a 250 m oval, the inside lane's line on bends of 24 m, banked 13° on the
// straights and 42° in the bends, ridden anticlockwise with the infield on the left. Sim coordinates (x, z, y up) map to
// three.js as (x, y, -z), so the banking rises to the right of the camera as it does today.
import { THREE, canvasTex, rng, crowdTex, particles, clamp, lerp } from "./kit.js";

export const R = 24;
export const LAP = 250;
export const LS = (LAP - 2 * Math.PI * R) / 2; // ≈ 49.6 m straights
export const BEND = Math.PI * R;
export const BAND = 0.9;
export const IN_E = 1.5;
export const OUT_E = 3.3;
export const TRACK_E = 7;
const BANK_STRAIGHT = (13 * Math.PI) / 180;
const BANK_BEND = (42 * Math.PI) / 180;
const BANK_EASE = 14;
// bend 1 runs s = LS … LS + BEND, bend 2 from 2 LS + BEND to the lap's end
export const BEND1 = [LS, LS + BEND];
export const BEND2 = [2 * LS + BEND, LAP];

export const laneE = (lat) => IN_E + ((OUT_E - IN_E) * lat) / 256;
export const V = (x, y, z) => new THREE.Vector3(x, y, -z);

export function bankAt(s) {
  const m = ((s % LAP) + LAP) % LAP;
  let best = -Infinity;
  for (const a of [LS, 2 * LS + BEND]) {
    for (const off of [0, LAP, -LAP]) {
      const into = m - (a + off);
      const k = into >= 0 && into <= BEND ? 1 : into < 0 ? 1 + into / BANK_EASE : 1 - (into - BEND) / BANK_EASE;
      best = Math.max(best, k);
    }
  }
  const t = clamp(best, 0, 1);
  return BANK_STRAIGHT + (BANK_BEND - BANK_STRAIGHT) * t * t * (3 - 2 * t);
}

export function lineAt(s) {
  let m = ((s % LAP) + LAP) % LAP;
  if (m < LS) return { x: R, z: -LS / 2 + m, h: Math.PI / 2 };
  m -= LS;
  if (m < BEND) {
    const p = m / R;
    return { x: R * Math.cos(p), z: LS / 2 + R * Math.sin(p), h: Math.PI / 2 + p };
  }
  m -= BEND;
  if (m < LS) return { x: -R, z: LS / 2 - m, h: (3 * Math.PI) / 2 };
  m -= LS;
  const p = m / R;
  return { x: -R * Math.cos(p), z: -LS / 2 - R * Math.sin(p), h: (3 * Math.PI) / 2 + p };
}

// a point on the surface: s round, e up the banking from the inner edge (negative: the flat band and infield), up above it
export function trackPoint(s, e, up = 0) {
  const l = lineAt(s);
  const ox = Math.sin(l.h), oz = -Math.cos(l.h);
  const b = e > 0 ? bankAt(s) : 0;
  const across = e > 0 ? e * Math.cos(b) : e;
  const h = e > 0 ? e * Math.sin(b) : 0;
  const d = across - IN_E;
  return V(l.x + ox * d, h + up, l.z + oz * d);
}

// the frame at a point: forward, the surface's normal and across (up the banking)
export function frameAt(s, e) {
  const l = lineAt(s);
  const fwd = V(Math.cos(l.h), 0, Math.sin(l.h)).normalize();
  const out = V(Math.sin(l.h), 0, -Math.cos(l.h)).normalize();
  const b = e > 0 ? bankAt(s) : 0;
  const up = new THREE.Vector3(0, 1, 0);
  const across = out.clone().multiplyScalar(Math.cos(b)).add(up.clone().multiplyScalar(Math.sin(b)));
  const normal = up.clone().multiplyScalar(Math.cos(b)).sub(out.clone().multiplyScalar(Math.sin(b)));
  return { fwd, across, normal, bank: b, out };
}

// beyond the fence: out metres outward from the fence's top, up metres above it
function hallPoint(s, out, up) {
  const f = trackPoint(s, TRACK_E, 1.1);
  const l = lineAt(s);
  return new THREE.Vector3(f.x + Math.sin(l.h) * out, f.y + up, f.z + Math.cos(l.h) * out);
}

// a strip mesh round the lap: cols(s) gives the points across for a station s; uv u along, v across
function lapStrip(s0, s1, step, cols, mat, uScale = 1) {
  const pos = [], uv = [], idx = [];
  let n = 0, rows = 0;
  for (let s = s0; s <= s1 + 1e-6; s += step) {
    const pts = cols(s);
    n = pts.length;
    pts.forEach((p, j) => {
      pos.push(p.x, p.y, p.z);
      uv.push((s - s0) / uScale, j / (n - 1));
    });
    rows++;
  }
  for (let r = 0; r < rows - 1; r++)
    for (let j = 0; j < n - 1; j++) {
      const a = r * n + j, b = a + n;
      idx.push(a, a + 1, b, a + 1, b + 1, b); // wound so the surface faces up
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

const E_COLS = [-BAND, -0.001, 0.12, 0.2, 0.5, 0.82, 0.9, 1.5, 2.4, 3.3, 4.6, 4.68, 5.5, 6.3, TRACK_E];
// the wood: planks along the track, the lines across (black, red sprinters', the mid-lane dashes, blue stayers')
function trackTex() {
  const W = 1024, H = 512; // u across (−0.9 … 7 m), v along 8 m
  const eToU = (e) => ((e + BAND) / (TRACK_E + BAND)) * W;
  return canvasTex(
    W,
    H,
    (g) => {
      const Rn = rng(41);
      g.fillStyle = "#c08a50";
      g.fillRect(0, 0, W, H);
      // planks: 5 cm wide boards running along the track, each its own shade, with butt joints
      for (let e = 0; e < TRACK_E; e += 0.05) {
        const x0 = eToU(e), x1 = eToU(e + 0.05);
        let y = -Rn() * H;
        while (y < H) {
          const len = 120 + Rn() * 260;
          const k = Rn();
          g.fillStyle = k < 0.5 ? `rgb(${201 - k * 30},${146 - k * 24},${88 - k * 16})` : `rgb(${185 + (k - 0.5) * 30},${129 + (k - 0.5) * 24},${73 + (k - 0.5) * 18})`;
          g.fillRect(x0, y, x1 - x0, len);
          g.fillStyle = "rgba(60,30,10,0.35)";
          g.fillRect(x0, y, x1 - x0, 1.5);
          y += len;
        }
        g.fillStyle = "rgba(70,40,15,0.28)";
        g.fillRect(x1 - 0.8, 0, 0.8, H);
      }
      // grain
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = `rgba(90,50,20,${0.05 + Rn() * 0.08})`;
        g.fillRect(eToU(Rn() * TRACK_E), Rn() * H, 0.7, 6 + Rn() * 30);
      }
      // the blue band (the côte d'azur), flat inside the track
      g.fillStyle = "#2e7bc4";
      g.fillRect(0, 0, eToU(0), H);
      g.fillStyle = "rgba(255,255,255,0.08)";
      for (let i = 0; i < 300; i++) g.fillRect(Rn() * eToU(0), Rn() * H, 2, 2);
      const band = (e0, e1, c) => {
        g.fillStyle = c;
        g.fillRect(eToU(e0), 0, eToU(e1) - eToU(e0), H);
      };
      band(0.12, 0.2, "#151515");
      band(0.82, 0.9, "#d8283c");
      band(4.6, 4.68, "#2f6bff");
      // the mid-lane dashes between the two lanes
      const mid = (laneE(0) + laneE(256)) / 2;
      g.fillStyle = "rgba(245,245,247,0.85)";
      for (let y = 0; y < H; y += 128) g.fillRect(eToU(mid - 0.04), y, eToU(mid + 0.04) - eToU(mid - 0.04), 64);
      // the varnish's sheen
      const lg = g.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, "rgba(255,255,255,0)");
      lg.addColorStop(0.6, "rgba(255,240,210,0.06)");
      lg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = lg;
      g.fillRect(0, 0, W, H);
    },
    { aniso: 16 },
  );
}

function boardsTex() {
  const cols = ["#F2C75C", "#3FD7F2", "#F5F5F7", "#E8374A", "#2F6BFF"];
  const words = ["JOULZ", "SLIPSTREAM", "RIDE THE DRAFT", "JOULZ", "JUMP AT 200"];
  return canvasTex(
    2048,
    64,
    (g, w, h) => {
      const seg = w / 5;
      for (let i = 0; i < 5; i++) {
        g.fillStyle = cols[i];
        g.fillRect(i * seg, 0, seg, h);
        g.fillStyle = cols[i] === "#F5F5F7" || cols[i] === "#F2C75C" || cols[i] === "#3FD7F2" ? "#0b1020" : "#ffffff";
        g.font = "900 40px Archivo, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(words[i], i * seg + seg / 2, h / 2 + 2);
      }
    },
    { repeat: [1, 1] },
  );
}

// The hall: track, infield, fence boards, stands with the crowd, the wall's lamps, the roof's light rows and a hanging
// scoreboard. Returns the pieces the pages animate.
export function buildVelodrome(scene) {
  scene.background = new THREE.Color(0x04060c);
  scene.fog = new THREE.Fog(0x070b18, 60, 170);

  // the track
  const ttex = trackTex();
  ttex.wrapS = THREE.ClampToEdgeWrapping;
  ttex.wrapT = THREE.RepeatWrapping;
  const trackMat = new THREE.MeshStandardMaterial({ map: ttex, roughness: 0.42, metalness: 0.05 });
  const track = lapStrip(0, LAP, 0.5, (s) => E_COLS.map((e) => trackPoint(s, e)), trackMat, 8);
  // u along (s/8 m), v across: the canvas is u across, so swap
  {
    const uv = track.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const sAlong = uv.getX(i), j = uv.getY(i);
      const e = E_COLS[Math.round(j * (E_COLS.length - 1))];
      uv.setXY(i, (e + BAND) / (TRACK_E + BAND), sAlong);
    }
  }
  scene.add(track);

  // the infield: dark, with the riders' pen lit in pools
  const inner = [];
  for (let s = 0; s < LAP; s += 1) inner.push(trackPoint(s, -BAND));
  const shape = new THREE.Shape(inner.map((p) => new THREE.Vector2(p.x, -p.z)));
  const infieldTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = "#15203a";
    g.fillRect(0, 0, w, h);
    const Rn = rng(7);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(255,255,255,${Rn() * 0.03})`;
      g.fillRect(Rn() * w, Rn() * h, 2, 2);
    }
    g.strokeStyle = "rgba(120,150,220,0.25)";
    g.lineWidth = 4;
    g.strokeRect(w * 0.3, h * 0.2, w * 0.4, h * 0.6);
    g.strokeRect(w * 0.36, h * 0.3, w * 0.28, h * 0.4);
  });
  const infield = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ map: infieldTex, roughness: 0.9 }));
  infield.rotation.x = -Math.PI / 2;
  infield.position.y = -0.01;
  infield.receiveShadow = true;
  {
    const uv = infield.geometry.attributes.uv;
    const p = infield.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 30) / 60, (p.getY(i) + 70) / 140);
  }
  scene.add(infield);
  // team cabins and kit in the infield: low boxes with lit fronts
  const cabMat = new THREE.MeshStandardMaterial({ color: 0x1c2a52, roughness: 0.7 });
  const cabLit = new THREE.MeshBasicMaterial({ color: 0x9fb8ff });
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(5, 2.2, 3), cabMat);
    c.position.set(-10 + (i % 2) * 20 - 5 * (i % 2), 1.1, -30 + Math.floor(i / 2) * 22);
    scene.add(c);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.4), cabLit);
    f.position.copy(c.position).add(new THREE.Vector3(0, 0.6, 1.51));
    scene.add(f);
  }

  // the fence: the ad boards along the top of the banking, and a rail
  const btex = boardsTex();
  btex.wrapS = THREE.RepeatWrapping;
  btex.repeat.set(-1, 1); // read from the track, not from the stands
  const fence = lapStrip(0, LAP, 0.5, (s) => [trackPoint(s, TRACK_E, 0), trackPoint(s, TRACK_E, 1.1)], new THREE.MeshStandardMaterial({ map: btex, roughness: 0.5, emissive: 0xffffff, emissiveMap: btex, emissiveIntensity: 0.5, side: THREE.DoubleSide }), 30);
  scene.add(fence);
  const rail = lapStrip(0, LAP, 0.5, (s) => [trackPoint(s, TRACK_E, 1.1), hallPoint(s, 0.4, 0.05)], new THREE.MeshStandardMaterial({ color: 0xc9d3ea, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }));
  scene.add(rail);

  // the stands: six sections round the hall, each its own crowd
  const STAND_OUT = 16, STAND_UP = 9, WALL_UP = 19;
  const secs = 6;
  for (let i = 0; i < secs; i++) {
    const s0 = (i * LAP) / secs, s1 = ((i + 1) * LAP) / secs;
    const ctex = crowdTex(100 + i, 62, Math.hypot(STAND_OUT, STAND_UP), { team: ["#f2c75c", "#2f6bff", "#e8374a"], cold: false });
    const mat = new THREE.MeshStandardMaterial({ map: ctex, roughness: 0.9, emissive: 0xffffff, emissiveMap: ctex, emissiveIntensity: 0.28, side: THREE.DoubleSide });
    const st = lapStrip(s0, s1, 1, (s) => [hallPoint(s, 0.6, 0), hallPoint(s, STAND_OUT, STAND_UP)], mat, s1 - s0);
    const uv = st.geometry.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), 1 - uv.getY(k));
    scene.add(st);
  }
  // the wall above the stands and its lamps
  const wall = lapStrip(0, LAP, 2, (s) => [hallPoint(s, STAND_OUT, STAND_UP), hallPoint(s, STAND_OUT + 3, WALL_UP)], new THREE.MeshStandardMaterial({ color: 0x0e1424, roughness: 0.8, side: THREE.DoubleSide }));
  scene.add(wall);
  const glowTex = canvasTex(64, 64, (g) => {
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.25, "rgba(255,244,220,0.6)");
    rg.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
  });
  const lamps = [];
  for (let s = 0; s < LAP; s += 8) {
    const p = hallPoint(s, STAND_OUT + 1.6, WALL_UP - 3);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff2d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.position.copy(p);
    sp.scale.setScalar(5.5);
    scene.add(sp);
    lamps.push(sp);
  }
  // the roof: a dark ceiling with trusses and rows of lights over the track
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(200, 260), new THREE.MeshBasicMaterial({ color: 0x0a0f1e, fog: false }));
  roof.rotation.x = Math.PI / 2;
  roof.position.y = 30;
  scene.add(roof);
  const truss = new THREE.MeshBasicMaterial({ color: 0x1a2440, fog: false });
  for (let z = -110; z <= 110; z += 14) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(170, 0.6, 0.6), truss);
    b.position.set(0, 28.5, z);
    scene.add(b);
  }
  // team banners hanging from the trusses over the infield
  const banCols = [0xe8374a, 0x2f6bff, 0x4cc24a, 0xb06cff, 0xf2c75c, 0x3fd7f2];
  for (let i = 0; i < 18; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6), new THREE.MeshBasicMaterial({ color: banCols[i % 6], side: THREE.DoubleSide, fog: false }));
    b.position.set(-15 + (i % 6) * 6, 24.5, -56 + Math.floor(i / 6) * 56 + (i % 2) * 6);
    b.material.color.multiplyScalar(0.75);
    scene.add(b);
  }
  const roofLamps = [];
  for (let z = -98; z <= 98; z += 14)
    for (let x = -42; x <= 42; x += 12) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff6e6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.position.set(x, 28, z);
      sp.scale.setScalar(3.2);
      scene.add(sp);
      roofLamps.push(sp);
    }

  // the hanging scoreboard over the infield: four screens, redrawn by the pages
  const screenC = document.createElement("canvas");
  screenC.width = 512;
  screenC.height = 288;
  const screenTex = new THREE.CanvasTexture(screenC);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Group();
  const boardBody = new THREE.Mesh(new THREE.BoxGeometry(12, 6.8, 12), new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.6 }));
  board.add(boardBody);
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.2), new THREE.MeshBasicMaterial({ map: screenTex, fog: false }));
    sc.position.set(Math.sin((i * Math.PI) / 2) * 6.02, 0, Math.cos((i * Math.PI) / 2) * 6.02);
    sc.rotation.y = (i * Math.PI) / 2;
    board.add(sc);
  }
  board.position.set(0, 19, 0);
  scene.add(board);
  const setBoard = (lines, accent = "#f2c75c", bg = "#060a18") => {
    const g = screenC.getContext("2d");
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 288);
    g.strokeStyle = accent;
    g.lineWidth = 8;
    g.strokeRect(6, 6, 500, 276);
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach(([t, size, col], i) => {
      g.font = `900 ${size}px Archivo, sans-serif`;
      g.fillStyle = col || "#eef2ff";
      g.fillText(t, 256, 288 / (lines.length + 1) * (i + 1));
    });
    screenTex.needsUpdate = true;
  };
  setBoard([["LAP 2 / 3", 64], ["1 RED · 2 BLUE · 3 YOU", 30, "#b5c6dd"]]);

  // light: a cool fill, a warm key from the roof (casting the riders' shadows near the camera)
  scene.add(new THREE.HemisphereLight(0xc8d4ff, 0x3a2614, 1.6));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = -34;
  sc.right = 34;
  sc.top = 34;
  sc.bottom = -34;
  sc.near = 1;
  sc.far = 80;
  key.shadow.bias = -0.0006;
  scene.add(key, key.target);
  const follow = (p) => {
    key.position.set(p.x + 6, p.y + 30, p.z + 8);
    key.target.position.copy(p);
  };
  return { track, lamps, roofLamps, setBoard, follow, key, glowTex };
}

// ------------------------------------------------------------------ riders
function numberTex(label, jersey, ink) {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = jersey;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f5f5f7";
    g.fillRect(w * 0.18, h * 0.16, w * 0.64, h * 0.68);
    g.fillStyle = ink;
    g.font = `900 ${label.length > 1 ? 72 : 96}px Archivo, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, w / 2, h / 2 + 4);
  });
}
function boltTex() {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = "#f2c75c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#0b1020";
    g.beginPath();
    g.moveTo(w * 0.56, h * 0.08);
    g.lineTo(w * 0.36, h * 0.56);
    g.lineTo(w * 0.5, h * 0.56);
    g.lineTo(w * 0.42, h * 0.92);
    g.lineTo(w * 0.66, h * 0.4);
    g.lineTo(w * 0.52, h * 0.4);
    g.closePath();
    g.fill();
  });
}

const Y = new THREE.Vector3(0, 1, 0);
function limb(r, mat) {
  const g = new THREE.CylinderGeometry(r, r * 0.86, 1, 10);
  g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}
function setLimb(m, a, b) {
  const d = b.clone().sub(a);
  const len = d.length();
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(Y, d.normalize());
  m.scale.set(1, len, 1);
}
function joint(r, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mat);
  m.castShadow = true;
  return m;
}
// two-bone reach from a to b, bending towards `bend` (a direction)
function ik(a, b, l1, l2, bend) {
  const d = b.clone().sub(a);
  const dist = Math.min(d.length(), l1 + l2 - 1e-3);
  const u = d.normalize();
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const hgt = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = bend.clone().sub(u.clone().multiplyScalar(bend.dot(u))).normalize();
  return a.clone().add(u.multiplyScalar(x)).add(p.multiplyScalar(hgt));
}

// A track rider on a track bike. Local frame: +x forward, +y up (the surface's normal), +z right.
export function buildRider({ jersey = "#E8374A", helmet = "#141A2E", label = "1", me = false } = {}) {
  const g = new THREE.Group();
  const bike = new THREE.Group();
  g.add(bike);
  const carbon = new THREE.MeshStandardMaterial({ color: me ? 0x14182a : 0x1b1f2c, roughness: 0.35, metalness: 0.4 });
  const trim = new THREE.MeshStandardMaterial({ color: me ? 0xf2c75c : 0xd8dde8, roughness: 0.3, metalness: 0.6 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.8 });
  // wheels: a disc behind, a three-spoke in front
  const rear = new THREE.Group();
  rear.position.set(-0.5, 0.34, 0);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.035, 36), new THREE.MeshStandardMaterial({ color: me ? 0x202436 : 0x2a2f3e, roughness: 0.25, metalness: 0.5 }));
  disc.rotation.x = Math.PI / 2;
  rear.add(disc, new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 40), tyre));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 36), trim);
  ring.position.z = 0.02;
  rear.add(ring);
  const front = new THREE.Group();
  front.position.set(0.52, 0.34, 0);
  front.add(new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 40), tyre));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.02, 6, 40), carbon);
  front.add(rim);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.022), carbon);
    sp.geometry.translate(0, 0.15, 0);
    sp.rotation.z = (i * Math.PI * 2) / 3;
    front.add(sp);
  }
  bike.add(rear, front);
  const tube = (a, b, r = 0.022, m = carbon) => {
    const l = limb(r, m);
    setLimb(l, a, b);
    bike.add(l);
  };
  const BB = new THREE.Vector3(0, 0.3, 0);
  const seat = new THREE.Vector3(-0.17, 0.86, 0);
  const head = new THREE.Vector3(0.42, 0.8, 0);
  tube(BB, seat, 0.028);
  tube(BB, head, 0.03);
  tube(seat, head, 0.022);
  tube(BB, new THREE.Vector3(-0.5, 0.34, 0), 0.018);
  tube(seat, new THREE.Vector3(-0.5, 0.34, 0), 0.016);
  tube(head, new THREE.Vector3(0.52, 0.34, 0), 0.024);
  tube(head, new THREE.Vector3(0.5, 0.76, 0), 0.02);
  const bars = limb(0.016, trim);
  setLimb(bars, new THREE.Vector3(0.52, 0.76, -0.2), new THREE.Vector3(0.52, 0.76, 0.2));
  bike.add(bars);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.1), carbon);
  saddle.position.set(-0.17, 0.9, 0);
  bike.add(saddle);

  // the rider
  const skin = new THREE.MeshStandardMaterial({ color: 0xc58b62, roughness: 0.7 });
  const kit = new THREE.MeshStandardMaterial({ color: new THREE.Color(jersey), roughness: 0.55 });
  const shorts = new THREE.MeshStandardMaterial({ color: 0x10131d, roughness: 0.6 });
  const shoe = new THREE.MeshStandardMaterial({ color: me ? 0xf2c75c : 0xf2f2f2, roughness: 0.4 });
  const parts = {
    thighL: limb(0.075, shorts), thighR: limb(0.075, shorts), shinL: limb(0.055, skin), shinR: limb(0.055, skin),
    upL: limb(0.05, kit), upR: limb(0.05, kit), foreL: limb(0.04, skin), foreR: limb(0.04, skin),
  };
  Object.values(parts).forEach((p) => g.add(p));
  const joints = { kneeL: joint(0.065, shorts), kneeR: joint(0.065, shorts), elbL: joint(0.045, kit), elbR: joint(0.045, kit), footL: joint(0.06, shoe), footR: joint(0.06, shoe), handL: joint(0.045, tyre), handR: joint(0.045, tyre) };
  Object.values(joints).forEach((p) => g.add(p));
  joints.footL.scale.set(1.8, 0.7, 0.9);
  joints.footR.scale.set(1.8, 0.7, 0.9);
  // the torso: a group from the hips along +x, so the number sits on the back
  const torso = new THREE.Group();
  g.add(torso);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 12), kit);
  body.rotation.z = -Math.PI / 2;
  body.position.x = 0.3;
  body.scale.set(1, 1, 1.15);
  body.castShadow = true;
  torso.add(body);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), shorts);
  hips.scale.set(1.1, 0.9, 1.15);
  hips.castShadow = true;
  torso.add(hips);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshStandardMaterial({ map: me ? boltTex() : numberTex(label, jersey, jersey === "#F5F5F7" || jersey === "#4CC24A" ? "#0b1020" : "#0b1020"), roughness: 0.6 }));
  plate.rotation.x = -Math.PI / 2;
  plate.rotation.z = -Math.PI / 2;
  plate.position.set(0.26, 0.176, 0);
  torso.add(plate);
  const headG = new THREE.Group();
  headG.position.set(0.68, 0.1, 0);
  torso.add(headG);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), skin);
  face.position.set(0.04, -0.02, 0);
  headG.add(face);
  // an aero helmet: a teardrop drawn back over the shoulders, a visor
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), new THREE.MeshStandardMaterial({ color: new THREE.Color(helmet), roughness: 0.25, metalness: 0.3 }));
  lid.scale.set(1.75, 0.95, 1);
  lid.position.set(-0.05, 0.03, 0);
  lid.castShadow = true;
  headG.add(lid);
  if (me) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.03), trim);
    stripe.position.set(-0.06, 0.16, 0);
    headG.add(stripe);
  }
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: me ? 0xf2c75c : 0x223058, roughness: 0.1, metalness: 0.8 }));
  visor.rotation.z = -Math.PI / 2;
  visor.position.set(0.08, 0, 0);
  headG.add(visor);

  // pose: crank angle; mode 'race' (on the drops), 'sprint' (out of the saddle), 'up' (sat up), 'win' (arms raised)
  g.userData.pose = (crank = 0, mode = "race", k = 1) => {
    rear.rotation.z = -crank * 2.6;
    front.rotation.z = -crank * 2.6;
    const sprint = mode === "sprint" ? k : 0;
    const up = mode === "up" || mode === "win" ? k : 0;
    const hip = new THREE.Vector3(lerp(-0.14, -0.02, sprint) - 0.06 * up, lerp(0.98, 1.08, sprint), 0);
    const tAng = lerp(0.12, 0.42, sprint) + 1.05 * up; // torso pitch above flat
    torso.position.copy(hip);
    torso.rotation.z = tAng;
    const shoulder = hip.clone().add(new THREE.Vector3(Math.cos(tAng) * 0.6, Math.sin(tAng) * 0.6, 0));
    headG.rotation.z = -tAng * 0.85 + 0.15 * up;
    // legs
    for (const [side, sgn, ph] of [["L", -1, 0], ["R", 1, Math.PI]]) {
      const a = crank + ph;
      const pedal = new THREE.Vector3(Math.cos(a) * 0.17, 0.3 + Math.sin(a) * 0.17, sgn * 0.11);
      const h = hip.clone().add(new THREE.Vector3(0, 0, sgn * 0.1));
      const knee = ik(h, pedal, 0.47, 0.47, new THREE.Vector3(1, 0.3, 0));
      setLimb(parts["thigh" + side], h, knee);
      setLimb(parts["shin" + side], knee, pedal);
      joints["knee" + side].position.copy(knee);
      joints["foot" + side].position.copy(pedal).add(new THREE.Vector3(0.03, -0.01, 0));
      // arms
      const sh = shoulder.clone().add(new THREE.Vector3(-0.02, -0.02, sgn * 0.17));
      let hand = new THREE.Vector3(0.56, 0.74, sgn * 0.19);
      if (mode === "win") hand = sh.clone().add(new THREE.Vector3(0.05 - 0.08 * k, 0.55 * k + 0.05, sgn * (0.12 + 0.18 * k)));
      else if (mode === "up") hand = hand.lerp(new THREE.Vector3(0.48, 0.86, sgn * 0.21), k);
      const elb = ik(sh, hand, 0.31, 0.31, mode === "win" ? new THREE.Vector3(0, 0, sgn) : new THREE.Vector3(-0.2, -1, sgn * 0.6));
      setLimb(parts["up" + side], sh, elb);
      setLimb(parts["fore" + side], elb, hand);
      joints["elb" + side].position.copy(elb);
      joints["hand" + side].position.copy(hand);
    }
  };
  g.userData.pose(0);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

// Place a rider at s, e on the banking (perpendicular to the surface, as at speed), with an extra lean `rock` (rad).
export function placeRider(r, s, e, rock = 0) {
  const f = frameAt(s, e);
  const p = trackPoint(s, e);
  const n = f.normal.clone().applyAxisAngle(f.fwd, rock);
  const z = new THREE.Vector3().crossVectors(f.fwd, n).normalize();
  const m = new THREE.Matrix4().makeBasis(f.fwd, n, z);
  r.quaternion.setFromRotationMatrix(m);
  r.position.copy(p);
}

// ------------------------------------------------------------------ the draft behind a rider
// A cyan wedge on the track behind the rider's wheel, with air streaks flowing back through it.
export function draftFx(scene) {
  const tex = canvasTex(64, 256, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, "rgba(63,215,242,0.95)");
    lg.addColorStop(1, "rgba(63,215,242,0)");
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    const rg = g.createLinearGradient(0, 0, w, 0);
    rg.addColorStop(0, "rgba(0,0,0,1)");
    rg.addColorStop(0.5, "rgba(0,0,0,0)");
    rg.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x6fe6ff, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.renderOrder = 2;
  scene.add(mesh);
  const air = particles(28, { color: 0x7fe9ff, size: 0.3, additive: false, opacity: 0.9 });
  scene.add(air);
  const LEN = 5.2;
  return {
    set(s, e, on, t, k = 1) {
      mesh.visible = air.visible = k > 0.01;
      if (!mesh.visible) return;
      mat.opacity = (on ? 0.62 : 0.26) * k;
      const pos = [], uv = [], idx = [];
      const n = 12;
      for (let i = 0; i <= n; i++) {
        const a = i / n;
        const sp = s - 0.6 - a * LEN;
        const w = lerp(0.42, 0.85, a);
        const p1 = trackPoint(sp, e - w, 0.03), p2 = trackPoint(sp, e + w, 0.03);
        pos.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        uv.push(0, a, 1, a);
        if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      mesh.geometry.dispose();
      mesh.geometry = new THREE.BufferGeometry();
      mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      mesh.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      mesh.geometry.setIndex(idx);
      const R0 = rng(Math.round(s * 7) % 997);
      for (let i = 0; i < 28; i++) {
        const ph = (i * 0.137 + t * 1.6) % 1;
        const across = (((i * 0.618) % 1) - 0.5) * lerp(0.6, 1.4, ph);
        const p = trackPoint(s - 0.5 - ph * LEN, e + across, 0.25 + ((i * 0.37) % 1) * 0.9);
        air.set(i, p.x, p.y, p.z, lerp(1, 0.4, ph), (on ? 1 : 0.45) * k * (1 - ph));
      }
      air.commit();
      R0();
    },
  };
}
