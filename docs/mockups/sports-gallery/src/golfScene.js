// Crazy Golf in 3D: one lit evening hole (a windmill doorway, a castle gate, a bunker), neighbouring holes with
// tunnels and props out to the screen's edges, and the putt's path. Units are metres; the tee is near z 0, the cup at
// z 18. Display only: the path below stands in for the sim's integer ball physics.
import { THREE, canvasTex, noiseTex, rng, skyDome, flag, clamp, lerp } from "./kit.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const HALF = 1.6; // half the fairway's width
export const BALL_R = 0.085;
export const CUP = new THREE.Vector3(0.6, 0, 18);
export const TEE = new THREE.Vector3(-0.7, 0, 0.6);
export const BOUNCE = new THREE.Vector3(HALF - 0.2 - BALL_R, 0, 4.6);

// The putt: straight to the right wall, then a smooth roll through the windmill door and castle gate to the cup.
const tail = new THREE.CatmullRomCurve3([BOUNCE, new THREE.Vector3(0.05, 0, 9.0), new THREE.Vector3(0.15, 0, 14.5), new THREE.Vector3(0.45, 0, 16.6), CUP], false, "centripetal", 0.4);
const L1 = TEE.distanceTo(BOUNCE);
const L2 = tail.getLength();
export const PATH_LEN = L1 + L2;
export function pathAt(s) {
  s = clamp(s, 0, PATH_LEN);
  if (s <= L1) return TEE.clone().lerp(BOUNCE, s / L1);
  return tail.getPointAt((s - L1) / L2);
}
// speed falls evenly: v0 at the strike, vEnd at the end of the putt
export function rollAt(t, { len = PATH_LEN, vEnd = 0.55 } = {}) {
  const v0 = 6.2;
  const a = (v0 * v0 - vEnd * vEnd) / (2 * len);
  const tEnd = (v0 - vEnd) / a;
  const tt = clamp(t, 0, tEnd);
  const s = v0 * tt - (a * tt * tt) / 2;
  return { s, v: v0 - a * tt, tEnd, p: pathAt(s) };
}

// --------------------------------------------------------------------------- materials
function turfTex() {
  const R = rng(7);
  return canvasTex(
    256,
    1024,
    (g, w, h) => {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? "#3fae4a" : "#4bbd55";
        g.fillRect(0, (i * h) / 16, w, h / 16);
      }
      for (let i = 0; i < 9000; i++) {
        const a = (R() - 0.5) * 0.18;
        g.fillStyle = a > 0 ? `rgba(255,255,220,${a})` : `rgba(0,30,0,${-a})`;
        g.fillRect(R() * w, R() * h, 1, 2 + R() * 2);
      }
    },
    { repeat: [1, 1] },
  );
}
const stoneMat = new THREE.MeshStandardMaterial({ map: noiseTex(256, 128, "#b9ad98", 0.3, { repeat: [3, 1], seed: 4, dots: 1.2 }), roughness: 0.85 });
const capMat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.6 });
const glow = (c, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });

function wall(len, h = 0.2, t = 0.2) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(t, h, len, 2, 0.03), stoneMat);
  body.position.y = h / 2;
  body.castShadow = body.receiveShadow = true;
  const cap = new THREE.Mesh(new RoundedBoxGeometry(t + 0.04, 0.04, len + 0.02, 2, 0.015), capMat);
  cap.position.y = h + 0.01;
  cap.castShadow = true;
  g.add(body, cap);
  return g;
}

// a row of party bulbs between two points, sagging a little
function bulbs(a, b, n, colours) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.045, 10, 8);
  const mats = colours.map((c) => glow(c, 3));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const p = a.clone().lerp(b, k);
    p.y -= Math.sin(k * Math.PI) * 0.35;
    pts.push(p);
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.position.copy(p);
    g.add(m);
  }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a1a1a }));
  g.add(line);
  return g;
}

function lampPost(x, z, scene) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.0, 10), new THREE.MeshStandardMaterial({ color: 0x1d2433, metalness: 0.6, roughness: 0.4 }));
  pole.position.y = 1.5;
  pole.castShadow = true;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), glow(0xffe2a8, 4));
  lamp.position.y = 3.1;
  g.add(pole, lamp);
  g.position.set(x, 0, z);
  const light = new THREE.PointLight(0xffd59a, 7, 9, 1.6);
  light.position.set(x, 2.9, z);
  scene.add(g, light);
  return g;
}

// --------------------------------------------------------------------------- props
function windmill() {
  const g = new THREE.Group();
  // a wall across the fairway with a doorway at the centre (0.7 m wide, 0.42 m high)
  const door = 0.36;
  const side = HALF - door;
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new RoundedBoxGeometry(side, 0.62, 0.5, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.7 }));
    w.position.set(s * (door + side / 2), 0.31, 0);
    w.castShadow = w.receiveShadow = true;
    g.add(w);
  }
  const lintel = new THREE.Mesh(new RoundedBoxGeometry(door * 2 + 0.1, 0.18, 0.5, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.7 }));
  lintel.position.set(0, 0.53, 0);
  g.add(lintel);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(door * 2, 0.44), new THREE.MeshBasicMaterial({ color: 0xffc56b, transparent: true, opacity: 0.45 }));
  doorGlow.position.set(0, 0.22, 0.26);
  doorGlow.rotation.y = Math.PI;
  g.add(doorGlow);
  // the tower and sails, a little smaller than life so they never fill the overhead view
  const top = new THREE.Group();
  top.scale.setScalar(0.72);
  g.add(top);
  // the tower: red and white planks
  const planks = canvasTex(256, 256, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#e9e1cf" : "#cf3a3a";
      c.fillRect((i * w) / 8, 0, w / 8, h);
    }
    c.fillStyle = "rgba(0,0,0,.18)";
    for (let i = 0; i < 8; i++) c.fillRect((i * w) / 8, 0, 2, h);
  });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 2.6, 8, 1), new THREE.MeshStandardMaterial({ map: planks, roughness: 0.75 }));
  tower.position.set(0, 1.9, 0.9);
  tower.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.8 }));
  roof.position.set(0, 3.7, 0.9);
  roof.castShadow = true;
  top.add(tower, roof);
  for (const [x, y] of [
    [-0.3, 2.3],
    [0.3, 2.3],
    [0, 1.5],
  ]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), glow(0xffcf7a, 2.5));
    win.position.set(x, y, 0.9 - 0.82);
    win.rotation.y = Math.PI;
    top.add(win);
  }
  // the sails turn on a hub in front of the tower and sweep the doorway
  const hub = new THREE.Group();
  hub.position.set(0, 2.25, -0.05);
  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd7b25a, metalness: 0.7, roughness: 0.3 }));
  hub.add(hubCap);
  const lattice = canvasTex(64, 256, (c, w, h) => {
    c.fillStyle = "#f4ead2";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#8a6a44";
    c.lineWidth = 4;
    for (let i = 0; i <= 8; i++) {
      c.beginPath();
      c.moveTo(0, (i * h) / 8);
      c.lineTo(w, (i * h) / 8);
      c.stroke();
    }
    c.strokeRect(2, 2, w - 4, h - 4);
  });
  const sailMat = new THREE.MeshStandardMaterial({ map: lattice, side: THREE.DoubleSide, roughness: 0.8 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.95, 0.06), armMat);
    spar.position.y = 1.0;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 1.55), sailMat);
    sail.position.set(0.2, 1.15, 0);
    sail.castShadow = true;
    arm.add(spar, sail);
    for (let j = 0; j < 4; j++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), glow(0xfff1c4, 3));
      b.position.set(0.4, 0.5 + j * 0.42, -0.02);
      arm.add(b);
    }
    arm.rotation.z = (i * Math.PI) / 2;
    hub.add(arm);
  }
  top.add(hub);
  g.hub = hub;
  return g;
}

function castle() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: noiseTex(256, 256, "#c7c3bb", 0.28, { repeat: [2, 1], seed: 9, dots: 1.4 }), roughness: 0.9 });
  const gate = 0.46;
  const side = HALF + 0.4 - gate;
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(side, 0.95, 0.45), mat);
    w.position.set(s * (gate + side / 2), 0.475, 0);
    w.castShadow = w.receiveShadow = true;
    g.add(w);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.45), mat);
      m.position.set(s * (gate + 0.12 + i * (side / 4)), 1.03, 0);
      m.castShadow = true;
      g.add(m);
    }
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(gate * 2 + 0.1, 0.38, 0.45), mat);
  arch.position.set(0, 0.76, 0);
  g.add(arch);
  const portcullis = new THREE.Mesh(
    new THREE.PlaneGeometry(gate * 2, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: 0.6, roughness: 0.5 }),
  );
  portcullis.position.set(0, 0.47, -0.23);
  portcullis.rotation.y = Math.PI;
  g.add(portcullis);
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 2.0, 16), mat);
    t.position.set(s * (HALF + 0.55), 1.0, 0);
    t.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.9, 16), new THREE.MeshStandardMaterial({ color: 0x2f5fd0, roughness: 0.5 }));
    roof.position.set(s * (HALF + 0.55), 2.45, 0);
    roof.castShadow = true;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.3), glow(0xffbf5a, 2.6));
    win.position.set(s * (HALF + 0.55), 1.3, -0.51);
    win.rotation.y = Math.PI;
    const torch = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glow(0xff9a3a, 5));
    torch.position.set(s * (gate + 0.15), 0.62, -0.26);
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshStandardMaterial({ color: s > 0 ? 0xf2c75c : 0xd8314c, side: THREE.DoubleSide }));
    pen.position.set(s * (HALF + 0.55) + 0.17, 3.05, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5), new THREE.MeshStandardMaterial({ color: 0x333333 }));
    pole.position.set(s * (HALF + 0.55), 3.05, 0);
    g.add(t, roof, win, torch, pen, pole);
  }
  const light = new THREE.PointLight(0xffa04a, 3, 3.5, 1.5);
  light.position.set(0, 0.8, -0.6);
  g.add(light);
  return g;
}

// a striped pipe tunnel (on the neighbouring holes)
export function tunnel(colA, colB) {
  const tex = canvasTex(256, 32, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? colA : colB;
      c.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 24, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.1 }));
  m.rotation.z = Math.PI / 2;
  m.rotation.y = Math.PI / 2;
  m.castShadow = true;
  const g = new THREE.Group();
  g.add(m);
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 24, Math.PI), glow(0xfff0c0, 1.6));
    rim.position.z = s * 0.8;
    g.add(rim);
  }
  return g;
}

function tree(R) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: 0x4a3425 }));
  trunk.position.y = 0.4;
  g.add(trunk);
  const leaf = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.3 + R() * 0.05, 0.45, 0.2 + R() * 0.07), roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 - i * 0.1, 1), leaf);
    b.position.set((R() - 0.5) * 0.3, 1.0 + i * 0.38, (R() - 0.5) * 0.3);
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

// a plain neighbouring hole: felt, walls, a prop
function sideHole(x, z, len, rot, prop) {
  const g = new THREE.Group();
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(2.6, len), new THREE.MeshStandardMaterial({ color: 0x3e9f4b, roughness: 0.95 }));
  felt.rotation.x = -Math.PI / 2;
  felt.receiveShadow = true;
  g.add(felt);
  for (const s of [-1, 1]) {
    const w = wall(len, 0.18);
    w.position.x = s * 1.4;
    g.add(w);
  }
  if (prop) g.add(prop);
  g.position.set(x, 0.002, z);
  g.rotation.y = rot;
  return g;
}

// --------------------------------------------------------------------------- the course
export function buildCourse(scene, renderer, { hole = 3 } = {}) {
  // one evening light in every shot: the sun just above the horizon behind the course, a warm low key with long
  // shadows, a dusky violet sky fill, the lamps and bulbs already on
  scene.background = new THREE.Color(0x2b2f62);
  scene.fog = new THREE.Fog(0x6a4a74, 20, 60);
  scene.add(skyDome({ top: "#26326e", mid: "#a8648c", horizon: "#ffad62", sunDir: new THREE.Vector3(-0.5, 0.06, 1), sunColor: "#ffcf8a", sunSize: 0.03 }));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x4a3a6a);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), new THREE.MeshBasicMaterial({ color: 0xffd7a0 }));
  strip.position.set(0, 4, 8);
  strip.lookAt(0, 0, 0);
  envScene.add(strip);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;

  scene.add(new THREE.HemisphereLight(0x9a8ac8, 0x2a2a1c, 0.75));
  const sun = new THREE.DirectionalLight(0xffa25a, 1.9);
  sun.position.set(-6, 7, 22);
  sun.target.position.set(0, 0, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 13, bottom: -13, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  // the grounds: dark lawn with paths
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: noiseTex(512, 512, "#2e5a2c", 0.3, { repeat: [24, 24], seed: 2 }), roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.01, 10);
  lawn.receiveShadow = true;
  scene.add(lawn);
  const pathMat = new THREE.MeshStandardMaterial({ map: noiseTex(256, 256, "#c9b48e", 0.25, { repeat: [2, 12], seed: 6 }), roughness: 0.95 });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 40), pathMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(s * (HALF + 1.15), -0.004, 9);
    p.receiveShadow = true;
    scene.add(p);
  }

  // this hole: felt and walls
  const turf = turfTex();
  turf.repeat.set(1, 1);
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 20), new THREE.MeshStandardMaterial({ map: turf, roughness: 0.95 }));
  felt.rotation.x = -Math.PI / 2;
  felt.position.set(0, 0, 9);
  felt.receiveShadow = true;
  scene.add(felt);
  for (const s of [-1, 1]) {
    const w = wall(20.4, 0.2);
    w.position.set(s * (HALF - 0.1 + 0.1), 0, 9);
    scene.add(w);
  }
  const back = wall(HALF * 2 + 0.4, 0.2);
  back.rotation.y = Math.PI / 2;
  back.position.set(0, 0, 19.1);
  const front = back.clone();
  front.position.z = -1.1;
  scene.add(back, front);
  // tee mat
  const tee = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.02, 0.6, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x1f6f3a, roughness: 0.9 }));
  tee.position.set(TEE.x, 0.01, TEE.z);
  tee.receiveShadow = true;
  scene.add(tee);
  // bunker
  const sand = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), new THREE.MeshStandardMaterial({ map: noiseTex(128, 128, "#e6cf98", 0.3, { seed: 5, dots: 1.5 }), roughness: 1 }));
  sand.rotation.x = -Math.PI / 2;
  sand.scale.set(1.1, 0.7, 1);
  sand.position.set(-0.85, 0.004, 16.4);
  scene.add(sand);
  // a dome hill after the gate
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: turf, roughness: 0.95 }));
  dome.scale.set(0.9, 0.12, 0.9);
  dome.position.set(-0.9, 0, 12.2);
  dome.receiveShadow = true;
  scene.add(dome);

  // the cup and its flag
  const cupRim = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.135, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  cupRim.rotation.x = -Math.PI / 2;
  cupRim.position.set(CUP.x, 0.003, CUP.z);
  const cupHole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, side: THREE.BackSide }));
  cupHole.position.set(CUP.x, -0.1, CUP.z);
  const cupFloor = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  cupFloor.rotation.x = -Math.PI / 2;
  cupFloor.position.set(CUP.x, 0.002, CUP.z);
  scene.add(cupRim, cupHole, cupFloor);
  const pinTex = canvasTex(16, 128, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#d8314c" : "#ffffff";
      c.fillRect(0, (i * h) / 8, w, h / 8);
    }
  });
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5), new THREE.MeshStandardMaterial({ map: pinTex, roughness: 0.4 }));
  pin.position.set(CUP.x, 0.75, CUP.z + 0.02);
  pin.castShadow = true;
  scene.add(pin);
  const flagTex = canvasTex(128, 80, (c, w, h) => {
    c.fillStyle = "#f2c75c";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1a1408";
    c.font = "900 56px Archivo, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(hole), w / 2, h / 2 + 3);
  });
  const fl = flag(flagTex, 0.55, 0.36, 14);
  fl.position.set(CUP.x + 0.02, 1.32, CUP.z + 0.02);
  fl.rotation.y = Math.PI;
  scene.add(fl);

  // props
  const mill = windmill();
  mill.position.set(0, 0, 9.25);
  scene.add(mill);
  const cas = castle();
  cas.position.set(0, 0, 14.5);
  scene.add(cas);

  // neighbouring holes with tunnels, a pond and a pirate barrel
  const t1 = tunnel("#2fb6ff", "#ffffff");
  t1.position.set(0, 0, 3);
  scene.add(sideHole(-4.7, 7, 14, 0, t1));
  const t2 = tunnel("#ff5c93", "#ffe36b");
  t2.position.set(0, 0, -2);
  scene.add(sideHole(4.7, 10, 14, 0, t2));
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), new THREE.MeshStandardMaterial({ color: 0x1e74c8, roughness: 0.08, metalness: 0.3, emissive: 0x0a2a5a, emissiveIntensity: 0.6 }));
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-4.6, 0.005, 17.5);
  scene.add(pond);
  const t3 = tunnel("#4cc24a", "#ffffff");
  t3.position.set(4.6, 0, 18.5);
  t3.rotation.y = Math.PI / 2;
  scene.add(t3);

  // lamps, bulbs and trees
  for (const z of [-0.5, 6, 12.5, 19]) for (const s of [-1, 1]) lampPost(s * (HALF + 0.55), z, scene);
  const cols = [0xffd26a, 0xff6a8a, 0x6ad7ff, 0x8aff8a];
  for (const z of [-0.5, 6, 12.5]) {
    scene.add(bulbs(new THREE.Vector3(-(HALF + 0.55), 2.85, z), new THREE.Vector3(-(HALF + 0.55), 2.85, z + 6.5), 12, cols));
    scene.add(bulbs(new THREE.Vector3(HALF + 0.55, 2.85, z), new THREE.Vector3(HALF + 0.55, 2.85, z + 6.5), 12, cols));
  }
  const R = rng(11);
  for (let i = 0; i < 40; i++) {
    const t = tree(R);
    const s = R() < 0.5 ? -1 : 1;
    t.position.set(s * (7.5 + R() * 9), 0, -4 + R() * 30);
    t.scale.setScalar(1.3 + R() * 1.4);
    scene.add(t);
  }
  for (let i = 0; i < 10; i++) {
    const t = tree(R);
    t.position.set(-8 + R() * 16, 0, 22 + R() * 6);
    t.scale.setScalar(1.6 + R() * 1.5);
    scene.add(t);
  }
  return { mill, flag: fl, pin, sun };
}

// the ball, the putter and the aim marks
export function buildBall() {
  const dimple = canvasTex(128, 64, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    const R = rng(3);
    for (let i = 0; i < 220; i++) {
      c.fillStyle = `rgba(150,160,180,${0.18 + R() * 0.1})`;
      c.beginPath();
      c.arc(R() * w, R() * h, 1.6, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#f2c75c";
    c.fillRect(0, h / 2 - 3, w, 6);
  });
  const mat = new THREE.MeshPhysicalMaterial({ map: dimple, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 20), mat);
  ball.castShadow = true;
  ball.mat = mat;
  // a soft halo so the ball reads from overhead
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(BALL_R * 1.5, BALL_R * 2.6, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  return { ball, halo };
}

export function buildPutter() {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.07, 0.07, 3, 0.02), new THREE.MeshStandardMaterial({ color: 0xd7b25a, metalness: 0.85, roughness: 0.25 }));
  head.position.y = 0.04;
  head.castShadow = true;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.0), new THREE.MeshStandardMaterial({ color: 0xcfd6e0, metalness: 0.9, roughness: 0.2 }));
  shaft.position.set(0.1, 0.5, -0.16);
  shaft.rotation.x = -0.32;
  shaft.rotation.z = -0.2;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.28), new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.8 }));
  grip.position.set(0.19, 0.93, -0.3);
  grip.rotation.copy(shaft.rotation);
  g.add(head, shaft, grip);
  return g;
}

// the aim preview: dashes on the felt from the ball to the first bounce, and a ring where it bounces
export function aimMarks(from, to) {
  const g = new THREE.Group();
  const d = to.clone().sub(from);
  const len = d.length();
  const n = Math.floor(len / 0.22);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
  for (let i = 1; i < n; i++) {
    const p = from.clone().addScaledVector(d, i / n);
    const dash = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), mat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(p.x, 0.006, p.z);
    g.add(dash);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.14, 32), new THREE.MeshBasicMaterial({ color: 0xf2c75c, transparent: true, opacity: 0.95, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(to.x, 0.008, to.z);
  g.add(ring);
  g.ring = ring;
  g.len = len;
  return g;
}

export { lerp };

// the chip's arc: dots in the air on the flight, faint shadow dots under them, a gold ring where it lands
export function chipArc(from, to, apex = 0.9) {
  const g = new THREE.Group();
  const n = 16;
  const air = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.95, depthWrite: false });
  const shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const p = from.clone().lerp(to, k);
    const y = BALL_R + 4 * apex * k * (1 - k);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), air);
    dot.position.set(p.x, y, p.z);
    g.add(dot);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), shade);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(p.x + y * 0.25, 0.005, p.z - y * 0.4);
    g.add(sh);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.18, 32), new THREE.MeshBasicMaterial({ color: 0xf2c75c, transparent: true, opacity: 0.95, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(to.x, 0.008, to.z);
  g.add(ring);
  g.ring = ring;
  return g;
}
