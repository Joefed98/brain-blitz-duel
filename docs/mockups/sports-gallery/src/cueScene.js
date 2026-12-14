// Cue Ball in 3D: a nine-foot table under a three-shade lamp in a dark pool hall, cloth with a nap, mahogany rails
// with pearl sights, leather pockets and lit numbered balls. Units are metres; the player stands at +z.
import { THREE, canvasTex, noiseTex, rng } from "./kit.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const HW = 0.635; // half the playing width
export const HL = 1.27; // half the playing length
export const R = 0.034; // ball radius (a touch over life size, as today's art): the sim's size, unchanged
// Round 3: the balls are drawn 15 % bigger than the sim's ball (draw only). At the play camera 1 cm is about 2.6 px on a
// 390-wide phone, so the extra 5 mm of radius shows about 1.3 px past the sim's ball: inside the 2 px bounds rule.
export const DRAW = 1.15;
export const RD = R * DRAW;
export const POCKETS = [
  [-HW, -HL],
  [HW, -HL],
  [-HW - 0.02, 0],
  [HW + 0.02, 0],
  [-HW, HL],
  [HW, HL],
].map(([x, z]) => new THREE.Vector3(x, 0, z));

export const COLOURS = { 1: "#f2bd00", 2: "#1446b8", 3: "#d8262c", 4: "#5a2a8a", 5: "#f07a14", 6: "#0f7a3a", 7: "#7a1d1d", 8: "#111111" };
export const colourOf = (n) => COLOURS[n > 8 ? n - 8 : n];

// mid-game: you're stripes, two left (11 and 14); the 8 and four solids are still up
export const LAYOUT = [
  { n: 0, x: 0.12, z: 0.62 },
  { n: 11, x: -0.18, z: -0.36 }, // the shot: into the top-left corner
  { n: 14, x: 0.41, z: -0.88 },
  { n: 8, x: 0.05, z: -0.05 },
  { n: 2, x: -0.43, z: 0.28 },
  { n: 5, x: 0.3, z: 0.18 },
  { n: 3, x: -0.5, z: -0.95 },
  { n: 6, x: 0.48, z: 0.9 },
];
export const TARGET = POCKETS[0];

function ballTex(n) {
  return canvasTex(512, 256, (g, w, h) => {
    const col = n === 0 ? "#f7f3e8" : colourOf(n);
    const stripe = n > 8;
    g.fillStyle = stripe || n === 0 ? "#f7f3e8" : col;
    g.fillRect(0, 0, w, h);
    if (stripe) {
      g.fillStyle = col;
      g.fillRect(0, h * 0.27, w, h * 0.46);
    }
    if (n === 0) {
      // a red dot so the cue ball's spin reads
      g.fillStyle = "#d8262c";
      for (const u of [0.25, 0.75]) {
        g.beginPath();
        g.ellipse(u * w, h / 2, 9, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    for (const u of [0.25, 0.75]) {
      g.fillStyle = "#f7f3e8";
      g.beginPath();
      g.ellipse(u * w, h / 2, 34, 46, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#16140f";
      g.font = "800 50px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(n), u * w, h / 2 + 3);
    }
  });
}

// each ball rests with its number up and a little towards the player, turned a touch differently
export function baseTurn(n) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.15 + ((n * 37) % 10) / 30, ((n * 53) % 10) / 6, 0, "YXZ"));
}

export function buildBall(n) {
  const mat = new THREE.MeshPhysicalMaterial({ name: "ball", map: ballTex(n), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0 });
  const m = new THREE.Mesh(new THREE.SphereGeometry(RD, 48, 32), mat);
  m.castShadow = true;
  m.mat = mat;
  m.n = n;
  m.quaternion.copy(baseTurn(n));
  return m;
}

function wood() {
  // figured mahogany: a deep red-brown base, long wavy grain in light and dark, a little flame figure and pores
  const Rr = rng(21);
  return canvasTex(2048, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#64240f");
    grd.addColorStop(0.5, "#4a1a0b");
    grd.addColorStop(1, "#2e0f06");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const light = Rr() < 0.45;
      g.strokeStyle = light ? `rgba(196,98,48,${0.06 + Rr() * 0.16})` : `rgba(18,4,1,${0.1 + Rr() * 0.25})`;
      g.lineWidth = 0.6 + Rr() * (light ? 2.2 : 3.4);
      g.beginPath();
      const y = Rr() * h;
      const amp = 2 + Rr() * 7;
      const f = 0.002 + Rr() * 0.006;
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * f + i) * amp + Math.sin(x * f * 3.1 + i * 2) * amp * 0.3);
      g.stroke();
    }
    // flame figure: soft lighter bands across the grain
    for (let i = 0; i < 26; i++) {
      const x = Rr() * w;
      const fl = g.createLinearGradient(x - 40, 0, x + 40, 0);
      fl.addColorStop(0, "rgba(255,160,90,0)");
      fl.addColorStop(0.5, `rgba(255,150,80,${0.04 + Rr() * 0.06})`);
      fl.addColorStop(1, "rgba(255,160,90,0)");
      g.fillStyle = fl;
      g.fillRect(x - 40, 0, 80, h);
    }
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(10,2,0,${0.15 + Rr() * 0.25})`;
      g.fillRect(Rr() * w, Rr() * h, 1 + Rr() * 2, 1);
    }
  });
}

// worsted cloth: a fine woven weave, soft mottling and a few lighter fibres, also used as a faint bump so the weave
// catches the lamp light
let _cloth;
function clothCanvas() {
  if (_cloth) return _cloth;
  const Rr = rng(8);
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#0b5848";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = Rr() * 512, y = Rr() * 512, r = 30 + Rr() * 90;
    const m = g.createRadialGradient(x, y, 0, x, y, r);
    const a = (Rr() - 0.5) * 0.08;
    m.addColorStop(0, a > 0 ? `rgba(160,230,200,${a})` : `rgba(0,20,12,${-a})`);
    m.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = m;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let y = 0; y < 512; y += 2) {
    g.fillStyle = `rgba(0,0,0,${0.07 + ((y / 2) % 2) * 0.05})`;
    g.fillRect(0, y, 512, 1);
  }
  for (let x = 0; x < 512; x += 2) {
    g.fillStyle = `rgba(255,255,255,${0.025 + ((x / 2) % 3 === 0 ? 0.03 : 0)})`;
    g.fillRect(x, 0, 1, 512);
  }
  for (let i = 0; i < 9000; i++) {
    const a = (Rr() - 0.5) * 0.22;
    g.fillStyle = a > 0 ? `rgba(200,255,230,${a})` : `rgba(0,0,0,${-a})`;
    g.fillRect(Rr() * 512, Rr() * 512, 1, 1 + Rr() * 2);
  }
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(190,240,215,${0.05 + Rr() * 0.08})`;
    g.lineWidth = 0.6;
    g.beginPath();
    const x = Rr() * 512, y = Rr() * 512;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (Rr() - 0.5) * 12, y + (Rr() - 0.5) * 12, x + (Rr() - 0.5) * 20, y + (Rr() - 0.5) * 20);
    g.stroke();
  }
  return (_cloth = c);
}
function cloth(rep = [5, 10]) {
  const t = new THREE.CanvasTexture(clothCanvas());
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  return t;
}
function clothBump(rep = [5, 10]) {
  const t = new THREE.CanvasTexture(clothCanvas());
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  return t;
}

// a soft round shadow for under each ball (the contact shadow the lamps alone leave too faint)
let _shadow;
export function contactShadowTex() {
  if (_shadow) return _shadow;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(0,0,0,.85)");
  r.addColorStop(0.35, "rgba(0,0,0,.55)");
  r.addColorStop(0.7, "rgba(0,0,0,.15)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return (_shadow = new THREE.CanvasTexture(c));
}

export function buildHall(scene, renderer) {
  scene.background = new THREE.Color(0x07080b);
  scene.fog = new THREE.Fog(0x07080b, 5, 14);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x0b0c10);
  for (const x of [-0.6, 0, 0.6]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff1d0 }));
    l.position.set(x, 2, 0);
    l.lookAt(0, 0, 0);
    env.add(l);
  }
  scene.environment = pmrem.fromScene(env, 0.02).texture;
  scene.add(new THREE.HemisphereLight(0x6a6f88, 0x120c08, 0.24));

  // three shades over the table, each a soft spot
  const lamp = new THREE.Group();
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0d3b2c, metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.0), new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: 0.9, roughness: 0.3 }));
  bar.position.y = 1.25;
  lamp.add(bar);
  for (const z of [-0.75, 0, 0.75]) {
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 32, 1, true), shadeMat);
    shade.position.set(0, 1.15, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xfff1d0, emissiveIntensity: 6 }));
    bulb.position.set(0, 1.07, z);
    lamp.add(shade, bulb);
    const s = new THREE.SpotLight(0xffe9c8, 15, 3.4, 0.66, 0.9, 1.3);
    s.position.set(0, 1.05, z);
    s.target.position.set(0, 0, z);
    s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048);
    s.shadow.bias = -0.0005;
    s.shadow.radius = 4;
    scene.add(s, s.target);
  }
  // the fittings hang above the camera: only their light is seen
  lamp.visible = false;
  scene.add(lamp);

  // floor and walls
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ map: noiseTex(512, 512, "#2a1a10", 0.22, { repeat: [10, 10], seed: 3, streaks: 30 }), roughness: 0.55 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.8;
  floor.receiveShadow = true;
  scene.add(floor);
  // a patterned rug under the table, lit by a low warm spill, so the floor round the table isn't a black void
  const rugTex = canvasTex(512, 768, (g, w, h) => {
    g.fillStyle = "#4a1420";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9a14a";
    g.lineWidth = 10;
    g.strokeRect(22, 22, w - 44, h - 44);
    g.lineWidth = 3;
    g.strokeRect(46, 46, w - 92, h - 92);
    const Rr = rng(5);
    for (let y = 70; y < h - 70; y += 44)
      for (let x = 70; x < w - 70; x += 44) {
        g.fillStyle = (x + y) % 88 ? "rgba(201,161,74,.22)" : "rgba(20,40,60,.5)";
        g.beginPath();
        g.moveTo(x + 22, y);
        g.lineTo(x + 44, y + 22);
        g.lineTo(x + 22, y + 44);
        g.lineTo(x, y + 22);
        g.fill();
      }
    for (let i = 0; i < 20000; i++) {
      g.fillStyle = `rgba(0,0,0,${Rr() * 0.25})`;
      g.fillRect(Rr() * w, Rr() * h, 1, 1);
    }
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.0), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }));
  for (const z of [-2.0, 2.0]) {
    const spill = new THREE.PointLight(0xffd2a0, 2.2, 3.5, 1.6);
    spill.position.set(0, -0.25, z);
    scene.add(spill);
  }
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = -0.795;
  rug.receiveShadow = true;
  scene.add(rug);

  // the table
  const table = new THREE.Group();
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 0.06, HL * 2 + 0.06),
    new THREE.MeshStandardMaterial({ name: "cloth", map: cloth(), bumpMap: clothBump(), bumpScale: 0.6, roughness: 0.92 }),
  );
  bed.rotation.x = -Math.PI / 2;
  bed.receiveShadow = true;
  table.add(bed);
  // the cushions (cloth) and rails (wood)
  const cushMat = new THREE.MeshStandardMaterial({ name: "cloth", map: cloth([8, 1]), bumpMap: clothBump([8, 1]), bumpScale: 0.5, roughness: 0.9, color: 0xc0d0c8 });
  const woodTex = wood();
  const railMat = new THREE.MeshPhysicalMaterial({ name: "wood", map: woodTex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const gap = 0.07;
  const cush = (len, x, z, rot) => {
    const c = new THREE.Mesh(new RoundedBoxGeometry(len, 0.04, 0.05, 2, 0.015), cushMat);
    c.position.set(x, 0.02, z);
    c.rotation.y = rot;
    c.castShadow = c.receiveShadow = true;
    table.add(c);
  };
  for (const s of [-1, 1]) {
    cush(HL - gap * 1.4, s * (HW + 0.025), -HL / 2, Math.PI / 2);
    cush(HL - gap * 1.4, s * (HW + 0.025), HL / 2, Math.PI / 2);
    cush(HW * 2 - gap * 2, 0, s * (HL + 0.025), 0);
  }
  const RW = 0.13;
  const rail = (w, d, x, z) => {
    const r = new THREE.Mesh(new RoundedBoxGeometry(w, 0.07, d, 3, 0.025), railMat);
    r.position.set(x, 0.02, z);
    r.castShadow = r.receiveShadow = true;
    table.add(r);
  };
  for (const s of [-1, 1]) {
    rail(RW, HL * 2 + 0.1 + RW * 2, s * (HW + 0.05 + RW / 2), 0);
    rail(HW * 2 + 0.1, RW, 0, s * (HL + 0.05 + RW / 2));
  }
  // the apron below the rails
  const apron = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.36, 0.55, HL * 2 + 0.36), new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: 0.45, clearcoat: 0.5 }));
  apron.position.y = -0.3;
  apron.castShadow = true;
  table.add(apron);
  // a thin brass inlay along each rail's inner edge
  const inlay = new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 0.95, roughness: 0.22 });
  for (const s of [-1, 1]) {
    for (const zc of [-HL / 2, HL / 2]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.002, HL - 0.2), inlay);
      l.position.set(s * (HW + 0.072), 0.0565, zc);
      table.add(l);
    }
    const e = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.2, 0.002, 0.006), inlay);
    e.position.set(0, 0.0565, s * (HL + 0.072));
    table.add(e);
  }
  // pearl sights (diamonds)
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf6f1e4, roughness: 0.2, metalness: 0.25, emissive: 0x3a362c });
  for (let i = 1; i < 8; i++) {
    if (i === 4) continue;
    const z = -HL + (i * HL * 2) / 8;
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.016, 4), pearl);
      d.rotation.x = -Math.PI / 2;
      d.position.set(s * (HW + 0.05 + RW / 2), 0.056, z);
      table.add(d);
    }
  }
  for (let i = 1; i < 4; i++) {
    const x = -HW + (i * HW * 2) / 4;
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.016, 4), pearl);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, 0.056, s * (HL + 0.05 + RW / 2));
      table.add(d);
    }
  }
  // pockets: black wells with leather lips and brass caps on the corners
  const leather = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.95, roughness: 0.25 });
  for (const p of POCKETS) {
    const well = new THREE.Mesh(new THREE.CircleGeometry(0.062, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    well.rotation.x = -Math.PI / 2;
    well.position.set(p.x, 0.058, p.z);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.014, 10, 32), leather);
    lip.rotation.x = Math.PI / 2;
    lip.position.set(p.x, 0.056, p.z);
    table.add(well, lip);
    if (p.z !== 0) {
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 24, Math.PI / 2), brass);
      cap.rotation.x = Math.PI / 2;
      cap.rotation.z = Math.atan2(-Math.sign(p.z), -Math.sign(p.x)) - Math.PI / 4;
      cap.position.set(p.x, 0.058, p.z);
      table.add(cap);
    }
  }
  // the head string and foot spot, faint
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.008, 16), new THREE.MeshBasicMaterial({ color: 0xbfd8cc, transparent: true, opacity: 0.6 }));
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(0, 0.001, -HL / 2);
  table.add(spot);
  scene.add(table);

  // the hall beyond: a second table in the dark, a wall with panels and a neon sign
  const far = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 2.8), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.5 }));
  far.position.set(2.4, -0.4, -1.2);
  scene.add(far);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshStandardMaterial({ map: noiseTex(512, 256, "#1c2a22", 0.2, { repeat: [4, 2], seed: 12 }), roughness: 0.9 }));
  wall.position.set(0, 0.8, -3.2);
  scene.add(wall);
  const neon = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.font = "italic 900 88px Archivo, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#ff5c93";
    g.shadowBlur = 24;
    g.fillStyle = "#ffd0e2";
    g.fillText("8 BALL", w / 2, h / 2 + 4);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: neon, blending: THREE.AdditiveBlending, transparent: true }));
  sign.position.set(-0.8, 1.2, -3.15);
  scene.add(sign);
  const glowL = new THREE.PointLight(0xff5c93, 1.5, 4, 2);
  glowL.position.set(-0.8, 1.2, -2.8);
  scene.add(glowL);
  return { table };
}

// the cue: maple shaft, ebony butt with a gold ring
export function buildCue() {
  const g = new THREE.Group();
  const len = 1.45;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.009, len * 0.55, 20), new THREE.MeshPhysicalMaterial({ color: 0xe8cf9c, roughness: 0.3, clearcoat: 0.7 }));
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = (len * 0.55) / 2;
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, len * 0.45, 20), new THREE.MeshPhysicalMaterial({ color: 0x14100c, roughness: 0.25, clearcoat: 1 }));
  butt.rotation.x = Math.PI / 2;
  butt.position.z = len * 0.55 + (len * 0.45) / 2;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0xd2ac5e, metalness: 0.9, roughness: 0.25 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.z = len * 0.55;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 20), new THREE.MeshStandardMaterial({ color: 0x2a64b8, roughness: 0.8 }));
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.006;
  for (const m of [shaft, butt, ring, tip]) m.castShadow = true;
  g.add(shaft, butt, ring, tip);
  return g;
}
