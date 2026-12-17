// Slipstream's velodrome in three.js, for the gallery only. The track's geometry is today's
// (src/lib/arcade/slipstreamView.ts): a 250 m oval, the inside lane's line on bends of 24 m, banked 13° on the
// straights and 42° in the bends, ridden anticlockwise with the infield on the left. Sim coordinates (x, z, y up) map to
// three.js as (x, y, -z), so the banking rises to the right of the camera as it does today.
import { THREE, canvasTex, rng, crowdTex, particles, clamp, lerp } from "./kit.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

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
export function hallPoint(s, out, up) {
  const f = trackPoint(s, TRACK_E, 1.1);
  const l = lineAt(s);
  return new THREE.Vector3(f.x + Math.sin(l.h) * out, f.y + up, f.z + Math.cos(l.h) * out);
}

// a strip mesh round the lap: cols(s) gives the points across for a station s; uv u along, v across
export function lapStrip(s0, s1, step, cols, mat, uScale = 1) {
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
  const W = 2048, H = 1024; // u across (−0.9 … 7 m), v along 8 m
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
        g.fillRect(eToU(Rn() * TRACK_E), Rn() * H, 1.2, 12 + Rn() * 60);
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
      // depth across the banking (round 3): the boards a shade darker low on the banking, honey-light higher up where the
      // wall's lamps fall, so the slope reads as a slope even where the reflections don't reach
      const lg = g.createLinearGradient(eToU(0), 0, W, 0);
      lg.addColorStop(0, "rgba(40,18,4,0.22)");
      lg.addColorStop(0.35, "rgba(40,18,4,0.06)");
      lg.addColorStop(0.75, "rgba(255,226,170,0.07)");
      lg.addColorStop(1, "rgba(30,14,4,0.18)");
      g.fillStyle = lg;
      g.fillRect(eToU(0), 0, W - eToU(0), H);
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
  // varnished boards (round 3): a clear coat over the wood that mirrors the roof's light rows (the hall's environment map,
  // set by the page) and the riders' lights; the wood under it stays matt
  const trackMat = new THREE.MeshPhysicalMaterial({ map: ttex, roughness: 0.55, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.25 });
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
  // the black, red and blue lines as their own strips just over the boards (round 3): the painted ones blurred to brown
  // a few metres ahead; these stay sharp edged all the way round
  for (const [e0, e1, col] of [[0.12, 0.2, 0x0b0b0d], [0.82, 0.9, 0xe0283e], [4.6, 4.68, 0x2f6bff]]) {
    const m = lapStrip(0, LAP, 0.5, (s) => [trackPoint(s, e0, 0.004), trackPoint(s, e1, 0.004)], new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.07, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // the infield: dark, with the riders' pen lit in pools
  const inner = [];
  for (let s = 0; s < LAP; s += 1) inner.push(trackPoint(s, -BAND));
  const shape = new THREE.Shape(inner.map((p) => new THREE.Vector2(p.x, -p.z)));
  // the infield floor (round 3): polished slate-blue resin under the lights, the warm-up lane, the team zones and a
  // gold JOULZ in the middle; u = (x + 30) / 60, v = (along + 70) / 140
  const infieldTex = canvasTex(1024, 2048, (g, w, h) => {
    const X = (x) => ((x + 30) / 60) * w, Z = (z) => (1 - (z + 70) / 140) * h;
    g.fillStyle = "#26304a";
    g.fillRect(0, 0, w, h);
    const Rn = rng(7);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${Rn() < 0.5 ? "255,255,255" : "8,10,20"},${Rn() * 0.05})`;
      g.fillRect(Rn() * w, Rn() * h, 3, 3);
    }
    // the warm-up lane: a pale oval inside the blue band
    g.strokeStyle = "rgba(150,200,255,0.55)";
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(X(-19.5), Z(42), X(19.5) - X(-19.5), Z(-42) - Z(42), X(-19.5 + 17) - X(-19.5));
    g.stroke();
    g.setLineDash([26, 22]);
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(X(-17), Z(39), X(17) - X(-17), Z(-39) - Z(39), X(-17 + 14) - X(-17));
    g.stroke();
    g.setLineDash([]);
    // the team zones along both straights, each outlined in its colour
    const cols = ["#E8374A", "#2F6BFF", "#4CC24A", "#B06CFF", "#F5F5F7", "#F2C75C"];
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 1 : -1, zc = -20 + (i % 3) * 20;
      g.strokeStyle = cols[i];
      g.globalAlpha = 0.7;
      g.lineWidth = 5;
      g.strokeRect(X(side * 13.5 - 3.6), Z(zc + 4.2), X(7.2) - X(0), Z(-4.2) - Z(4.2));
      g.globalAlpha = 1;
    }
    // the centre logo
    g.save();
    g.translate(X(0), Z(0));
    g.rotate(-Math.PI / 2);
    g.font = "900 230px Archivo, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(242,199,92,0.42)";
    g.fillText("JOULZ", 0, 0);
    g.restore();
  });
  const infield = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshPhysicalMaterial({ map: infieldTex, roughness: 0.6, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }));
  infield.rotation.x = -Math.PI / 2;
  infield.position.y = -0.01;
  infield.receiveShadow = true;
  {
    const uv = infield.geometry.attributes.uv;
    const p = infield.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 30) / 60, (p.getY(i) + 70) / 140);
  }
  scene.add(infield);
  // (round 3: the team pods, coaches, rollers and the big screen are in slipstreamDress.js)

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
    // the upper stands sit back in the dark (round 3); the near rows are real figures (slipstreamDress.js)
    const mat = new THREE.MeshStandardMaterial({ map: ctex, color: 0x8a93aa, roughness: 0.9, emissive: 0xffffff, emissiveMap: ctex, emissiveIntensity: 0.15, side: THREE.DoubleSide });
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
    sp.scale.setScalar(4);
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
      sp.scale.setScalar(1.6);
      sp.material.opacity = 0.8;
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
  return { track, infield, lamps, roofLamps, setBoard, follow, key, glowTex };
}

// ------------------------------------------------------------------ riders
// Round 3: team kits (a two-tone jersey with a shoulder yoke, flank panels and pinstripes, the team's name on the back),
// helmets in the team's colours with a stripe, real bikes (a disc wheel behind with the team's mark, a 24-spoke or
// three-spoke wheel in front, chainring, cranks and pedals), and Captain Joulz: a black suit with a gold rim light,
// gold gloves, shoes and helmet, a glowing visor and a gold cape streaming back over the bike.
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
function boltPath(g, w, h, cx = 0.5, cy = 0.5, s = 1) {
  const P = (x, y) => [w * (cx + (x - 0.5) * s), h * (cy + (y - 0.5) * s)];
  g.beginPath();
  g.moveTo(...P(0.56, 0.08));
  g.lineTo(...P(0.36, 0.56));
  g.lineTo(...P(0.5, 0.56));
  g.lineTo(...P(0.42, 0.92));
  g.lineTo(...P(0.66, 0.4));
  g.lineTo(...P(0.52, 0.4));
  g.closePath();
}
// the jersey: the capsule's u runs round the body (0.75 the back, 0.25 the chest, 0 and 0.5 the flanks), v from the
// hips (0) to the shoulders (1)
function kitTex(base, accent, name) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, h * 0.26); // the yoke (canvas top = v 1, the shoulders)
    for (const u of [0, 0.5, 1]) g.fillRect(w * (u - 0.05), 0, w * 0.1, h); // flank panels
    g.fillStyle = "rgba(255,255,255,0.75)";
    g.fillRect(0, h * 0.26, w, h * 0.022);
    g.fillRect(0, h * 0.3, w, h * 0.012);
    if (name) {
      g.save();
      g.translate(w * 0.75, h * 0.62);
      g.rotate(Math.PI / 2);
      g.font = "900 40px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = accent;
      g.fillText(name, 0, 0);
      g.restore();
    }
  });
}
// the disc wheel's faces: dark carbon, a ring in the team's colour and its mark
function discTex(accent, mark) {
  return canvasTex(256, 256, (g, w, h) => {
    const rg = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    rg.addColorStop(0, "#3a3f50");
    rg.addColorStop(1, "#14171f");
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = accent;
    if (mark === "bolt") {
      boltPath(g, w, h, 0.5, 0.5, 0.5);
      g.fill();
    } else {
      g.font = "900 34px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(mark, w / 2, h / 2);
    }
  });
}
function capeTex() {
  return canvasTex(256, 384, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, "#c9962e");
    lg.addColorStop(1, "#7a5214");
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#10131c";
    boltPath(g, w, h, 0.5, 0.42, 0.46);
    g.fill();
    g.strokeStyle = "rgba(255,214,120,0.9)";
    g.lineWidth = 8;
    g.strokeRect(3, 3, w - 6, h - 6);
  });
}

// The gold rim light (as Downhill's Captain): a fresnel edge glow, strongest where the surface turns away from the
// camera, so he reads cleanly against the boards and the pack in any light.
export function rimLight(mat, hex, strength) {
  const c = new THREE.Color(hex);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(strength) };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <opaque_fragment>",
        "{ float fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0); outgoingLight += uRim * fr; }\n#include <opaque_fragment>",
      );
  };
  return mat;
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
// team: { jersey, accent, helmet, name, wheel: "spokes" | "tri" }
export function buildRider({ jersey = "#E8374A", accent = "#F5F5F7", helmet = null, label = "1", name = "", wheel = "spokes", me = false, shadows = true } = {}) {
  const g = new THREE.Group();
  const bike = new THREE.Group();
  g.add(bike);
  const frameCol = me ? 0x14182a : new THREE.Color(jersey).multiplyScalar(0.55);
  const carbon = new THREE.MeshPhysicalMaterial({ color: frameCol, roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const trim = new THREE.MeshStandardMaterial({ color: me ? 0xf2c75c : 0xd8dde8, roughness: 0.25, metalness: 0.9 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.8 });
  // the disc behind: its faces carry the team's mark
  const rear = new THREE.Group();
  rear.position.set(-0.5, 0.34, 0);
  const dTex = discTex(me ? "#f2c75c" : accent === "#0B1020" ? jersey : accent, me ? "bolt" : name.slice(0, 5));
  const dSide = new THREE.MeshStandardMaterial({ color: 0x1a1d27, roughness: 0.3, metalness: 0.5 });
  const dFace = new THREE.MeshPhysicalMaterial({ map: dTex, roughness: 0.3, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.035, 40), [dSide, dFace, dFace]);
  disc.rotation.x = Math.PI / 2;
  rear.add(disc, new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 48), tyre));
  const front = new THREE.Group();
  front.position.set(0.52, 0.34, 0);
  front.add(new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 48), tyre));
  const rimMat = new THREE.MeshStandardMaterial({ color: me ? 0xe0b55a : 0x9aa3b4, roughness: 0.25, metalness: 0.9 });
  front.add(new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.014, 6, 48), rimMat));
  if (me || wheel === "tri") {
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.3, 0.024), me ? new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.3, metalness: 0.4 }) : carbon);
      sp.geometry.translate(0, 0.15, 0);
      sp.rotation.z = (i * Math.PI * 2) / 3;
      front.add(sp);
    }
  } else {
    // 24 spokes, laced to a hub a little wider than the rim, so the wheel reads as wire, not a disc
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, a2 = a + (i % 2 ? 0.22 : -0.22);
      const side = i % 2 ? 0.028 : -0.028;
      pts.push(Math.cos(a2) * 0.03, Math.sin(a2) * 0.03, side, Math.cos(a) * 0.305, Math.sin(a) * 0.305, 0);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    front.add(new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0xdfe4ee, transparent: true, opacity: 0.85 })));
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 12), trim);
  hub.rotation.x = Math.PI / 2;
  front.add(hub);
  bike.add(rear, front);
  const tube = (a, b, r = 0.022, m = carbon) => {
    const l = limb(r, m);
    setLimb(l, a, b);
    bike.add(l);
  };
  const BB = new THREE.Vector3(0, 0.3, 0);
  const seat = new THREE.Vector3(-0.17, 0.86, 0);
  const head = new THREE.Vector3(0.42, 0.8, 0);
  tube(BB, seat, 0.03);
  tube(BB, head, 0.034);
  tube(seat, head, 0.024);
  tube(BB, new THREE.Vector3(-0.5, 0.34, 0), 0.018);
  tube(seat, new THREE.Vector3(-0.5, 0.34, 0), 0.016);
  tube(head, new THREE.Vector3(0.52, 0.34, 0), 0.026);
  tube(head, new THREE.Vector3(0.5, 0.76, 0), 0.02);
  const bars = limb(0.016, trim);
  setLimb(bars, new THREE.Vector3(0.52, 0.76, -0.2), new THREE.Vector3(0.52, 0.76, 0.2));
  bike.add(bars);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.5 }));
  saddle.position.set(-0.17, 0.9, 0);
  bike.add(saddle);
  // the drivetrain: chainring on the right, the chain to the rear sprocket, cranks and pedals (moved by the pose)
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.01, 6, 36), trim);
  ringM.position.set(0, 0.3, 0.065);
  bike.add(ringM);
  const chain = new THREE.MeshStandardMaterial({ color: 0x5a6070, roughness: 0.5, metalness: 0.8 });
  for (const dy of [0.1, -0.1]) {
    const c = limb(0.006, chain);
    setLimb(c, new THREE.Vector3(0, 0.3 + dy, 0.065), new THREE.Vector3(-0.5, 0.34 + dy * 0.4, 0.065));
    bike.add(c);
  }
  const crankL = limb(0.013, trim), crankR = limb(0.013, trim);
  const pedalL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.06), tyre), pedalR = pedalL.clone();
  g.add(crankL, crankR, pedalL, pedalR);

  // the rider
  const skin = new THREE.MeshStandardMaterial({ color: 0xc58b62, roughness: 0.7 });
  let suit, kit, legs, shoeM, glove, lidMat, visorMat;
  if (me) {
    suit = rimLight(new THREE.MeshPhysicalMaterial({ color: 0x10131c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.6, sheenColor: 0x6a7aa8 }), 0xffc45a, 1.15);
    kit = rimLight(new THREE.MeshPhysicalMaterial({ map: kitTex("#10131c", "#e8b850", ""), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.6, sheenColor: 0x6a7aa8 }), 0xffc45a, 1.15);
    legs = suit;
    shoeM = new THREE.MeshStandardMaterial({ color: 0xd9ac4e, metalness: 1, roughness: 0.3, emissive: 0x2a1a00, emissiveIntensity: 0.3 });
    glove = shoeM;
    lidMat = new THREE.MeshStandardMaterial({ color: 0xd9ac4e, metalness: 1, roughness: 0.3, emissive: 0x2a1a00, emissiveIntensity: 0.3 });
    visorMat = new THREE.MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.15 });
  } else {
    kit = new THREE.MeshStandardMaterial({ map: kitTex(jersey, accent, name), roughness: 0.5 });
    suit = new THREE.MeshStandardMaterial({ color: new THREE.Color(jersey), roughness: 0.5 });
    legs = new THREE.MeshStandardMaterial({ color: new THREE.Color(jersey).multiplyScalar(0.18), roughness: 0.55 });
    shoeM = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 });
    glove = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.6 });
    lidMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(helmet || jersey), roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
    visorMat = new THREE.MeshStandardMaterial({ color: 0x223058, roughness: 0.08, metalness: 0.9 });
  }
  const parts = {
    thighL: limb(0.075, legs), thighR: limb(0.075, legs), shinL: limb(0.055, me ? suit : skin), shinR: limb(0.055, me ? suit : skin),
    upL: limb(0.05, suit), upR: limb(0.05, suit), foreL: limb(0.04, me ? suit : skin), foreR: limb(0.04, me ? suit : skin),
  };
  Object.values(parts).forEach((p) => g.add(p));
  const cuff = me ? shoeM : new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), roughness: 0.5 });
  const joints = { kneeL: joint(0.065, legs), kneeR: joint(0.065, legs), elbL: joint(0.047, cuff), elbR: joint(0.047, cuff), footL: joint(0.06, shoeM), footR: joint(0.06, shoeM), handL: joint(0.048, glove), handR: joint(0.048, glove) };
  Object.values(joints).forEach((p) => g.add(p));
  joints.footL.scale.set(1.8, 0.7, 0.9);
  joints.footR.scale.set(1.8, 0.7, 0.9);
  // the torso: a group from the hips along +x, so the number sits on the back
  const torso = new THREE.Group();
  g.add(torso);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 16), kit);
  body.rotation.z = -Math.PI / 2;
  body.position.x = 0.3;
  body.scale.set(1, 1, 1.15);
  body.castShadow = true;
  torso.add(body);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), legs);
  hips.scale.set(1.1, 0.9, 1.15);
  hips.castShadow = true;
  torso.add(hips);
  if (!me) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.17), new THREE.MeshStandardMaterial({ map: numberTex(label, jersey, "#0b1020"), roughness: 0.6 }));
    plate.rotation.x = -Math.PI / 2;
    plate.rotation.z = -Math.PI / 2;
    plate.position.set(0.12, 0.178, 0);
    torso.add(plate);
  }
  const headG = new THREE.Group();
  headG.position.set(0.68, 0.1, 0);
  torso.add(headG);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), me ? suit : skin);
  face.position.set(0.04, -0.02, 0);
  headG.add(face);
  // an aero helmet: a teardrop drawn back over the shoulders, a stripe in the accent (gold and a black bolt for him)
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 14), lidMat);
  lid.scale.set(1.75, 0.95, 1);
  lid.position.set(-0.05, 0.03, 0);
  lid.castShadow = true;
  headG.add(lid);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.022, 0.04), me ? new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.4 }) : new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), roughness: 0.35 }));
  stripe.position.set(-0.06, 0.158, 0);
  headG.add(stripe);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 8, 0, Math.PI, 0, Math.PI / 2), visorMat);
  visor.rotation.z = -Math.PI / 2;
  visor.position.set(0.08, 0, 0);
  headG.add(visor);
  // his cape: a strip of gold cloth from the shoulders, streaming back and a little up over the bike at speed
  let capeGeo = null;
  if (me) {
    capeGeo = new THREE.PlaneGeometry(1, 1, 6, 14);
    const cape = new THREE.Mesh(capeGeo, new THREE.MeshPhysicalMaterial({ map: capeTex(), color: 0x7a6038, emissive: 0x000000, emissiveIntensity: 0, metalness: 0, roughness: 0.85, envMapIntensity: 0.25, sheen: 0.3, sheenColor: 0xfff0b0, side: THREE.DoubleSide }));
    cape.castShadow = true;
    cape.frustumCulled = false;
    g.add(cape);
  }
  const tmp = new THREE.Vector3();

  // pose: crank angle; mode 'race' (on the drops), 'sprint' (out of the saddle), 'up' (sat up), 'win' (arms raised);
  // t the clock (his cape's ripple), speed 0..1 (how far the cape streams back)
  g.userData.pose = (crank = 0, mode = "race", k = 1, t = 0, speed = 1) => {
    rear.rotation.z = -crank * 2.6;
    front.rotation.z = -crank * 2.6;
    ringM.rotation.z = -crank;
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
      setLimb(side === "L" ? crankL : crankR, new THREE.Vector3(0, 0.3, sgn * 0.085), pedal);
      (side === "L" ? pedalL : pedalR).position.copy(pedal);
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
    if (capeGeo) {
      const p = capeGeo.attributes.position;
      const uvA = capeGeo.attributes.uv;
      // pinned across the shoulders, lying along his back and streaming off it behind the saddle
      const top = shoulder.clone().add(new THREE.Vector3(-0.06, 0.06, 0));
      const lift = clamp(speed, 0, 1);
      const back = new THREE.Vector3(-Math.cos(tAng), -Math.sin(tAng), 0); // down his back towards the hips
      const CL = 0.85;
      for (let i = 0; i < p.count; i++) {
        const u = uvA.getX(i);
        const v = 1 - uvA.getY(i); // 0 at the shoulders, 1 at the hem
        const w = 0.24 + 0.18 * v;
        const ripple = Math.sin(v * 7 - t * 16 + u * 2) * 0.05 * v * (0.4 + lift) + Math.sin(u * 9 + t * 11) * 0.015 * v;
        // along the back for the first 0.6 m (just clear of it), then off the back in the wind: level at speed, falling
        // when slow
        const onBack = Math.min(v * CL, 0.6), off = Math.max(0, v * CL - 0.6);
        tmp.copy(top).addScaledVector(back, onBack).add(new THREE.Vector3(0, 0.12, 0));
        tmp.add(new THREE.Vector3(-off, off * lerp(-1.2, 0.1, lift), 0));
        tmp.add(new THREE.Vector3(0, ripple + 0.05 * Math.sin(u * Math.PI) * (0.3 + v), (u - 0.5) * w + Math.sin(t * 5 + v * 3) * 0.025 * v));
        p.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      p.needsUpdate = true;
      capeGeo.computeVertexNormals();
    }
  };
  g.userData.pose(0);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = shadows;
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
  // wind streaks (round 3): thin bright lines of air pulled back through the draft, faster and brighter while you ride
  // in it; fixed-pixel width so they stay crisp at any distance
  const NS = 16;
  const sPos = new Float32Array(NS * 6), sCol = new Float32Array(NS * 6);
  const sGeo = new LineSegmentsGeometry();
  sGeo.setPositions(sPos);
  sGeo.setColors(sCol);
  const sMat = new LineMaterial({ color: 0xffffff, linewidth: 1.6, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, worldUnits: false });
  const streaks = new LineSegments2(sGeo, sMat);
  streaks.frustumCulled = false;
  streaks.renderOrder = 3;
  scene.add(streaks);
  const LEN = 5.2;
  return {
    res(w, h) {
      sMat.resolution.set(w, h);
    },
    set(s, e, on, t, k = 1) {
      mesh.visible = air.visible = streaks.visible = k > 0.01;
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
      for (let i = 0; i < NS; i++) {
        const ph = (i * 0.173 + t * (on ? 2.6 : 1.5)) % 1;
        const a = 0.3 + ph * LEN;
        const across = (((i * 0.618) % 1) - 0.5) * lerp(0.7, 1.3, ph);
        const up = 0.25 + ((i * 0.37) % 1) * 1.05;
        const p1 = trackPoint(s - a, e + across, up), p2 = trackPoint(s - a - (on ? 1.3 : 0.8), e + across, up);
        sPos.set([p1.x, p1.y, p1.z, p2.x, p2.y, p2.z], i * 6);
        const b = (on ? 1 : 0.35) * k * Math.sin(ph * Math.PI);
        sCol.set([0.45 * b, 0.75 * b, 0.82 * b, 0.08 * b, 0.3 * b, 0.4 * b], i * 6);
      }
      sGeo.setPositions(sPos);
      sGeo.setColors(sCol);
      R0();
    },
  };
}
