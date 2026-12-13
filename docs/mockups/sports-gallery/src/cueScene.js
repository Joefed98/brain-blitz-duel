// Cue Ball in 3D: a nine-foot table under a three-shade lamp in a dark pool hall, cloth with a nap, mahogany rails
// with pearl sights, leather pockets and lit numbered balls. Units are metres; the player stands at +z.
import { THREE, canvasTex, noiseTex, rng } from "./kit.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const HW = 0.635; // half the playing width
export const HL = 1.27; // half the playing length
export const R = 0.034; // ball radius (a touch over life size, as today's art)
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), mat);
  m.castShadow = true;
  m.mat = mat;
  m.n = n;
  m.quaternion.copy(baseTurn(n));
  return m;
}

function wood() {
  const Rr = rng(21);
  return canvasTex(1024, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#5a2615");
    grd.addColorStop(1, "#3a170c");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(${Rr() < 0.5 ? "20,6,2" : "140,70,35"},${0.12 + Rr() * 0.2})`;
      g.lineWidth = 1 + Rr() * 2.5;
      g.beginPath();
      const y = Rr() * h;
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + (Rr() - 0.5) * 4);
      g.stroke();
    }
  });
}

function cloth() {
  return noiseTex(512, 1024, "#0f6a5a", 0.16, { repeat: [3, 6], seed: 8, dots: 1.6, streaks: 0 });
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
  scene.add(new THREE.HemisphereLight(0x6a6f88, 0x120c08, 0.35));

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
    const s = new THREE.SpotLight(0xfff0d6, 9, 3.2, 0.75, 0.65, 1.2);
    s.position.set(0, 1.05, z);
    s.target.position.set(0, 0, z);
    s.castShadow = true;
    s.shadow.mapSize.set(1024, 1024);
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
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 4.2), new THREE.MeshStandardMaterial({ color: 0x3a1018, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = -0.795;
  rug.receiveShadow = true;
  scene.add(rug);

  // the table
  const table = new THREE.Group();
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 0.06, HL * 2 + 0.06), new THREE.MeshStandardMaterial({ name: "cloth", map: cloth(), roughness: 0.95 }));
  bed.rotation.x = -Math.PI / 2;
  bed.receiveShadow = true;
  table.add(bed);
  // the cushions (cloth) and rails (wood)
  const cushMat = new THREE.MeshStandardMaterial({ name: "cloth", map: cloth(), roughness: 0.9, color: 0xc8d8d0 });
  const woodTex = wood();
  const railMat = new THREE.MeshPhysicalMaterial({ name: "wood", map: woodTex, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 });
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
  // pearl sights
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.25, metalness: 0.2, emissive: 0x222018 });
  for (let i = 1; i < 8; i++) {
    if (i === 4) continue;
    const z = -HL + (i * HL * 2) / 8;
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.012, 4), pearl);
      d.rotation.x = -Math.PI / 2;
      d.position.set(s * (HW + 0.05 + RW / 2), 0.056, z);
      table.add(d);
    }
  }
  for (let i = 1; i < 4; i++) {
    const x = -HW + (i * HW * 2) / 4;
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.012, 4), pearl);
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
