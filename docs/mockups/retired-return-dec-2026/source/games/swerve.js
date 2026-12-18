// Swerve (swerve): 3D deep-space run through a rock field. Gallery scene only.
import * as THREE from "three";
import { canvasTex, glowSprite, std, phys, gesture, pill, rng } from "../kit.js";

const TEAL = "#2fe0c8";
const GOLD = "#f2c75c";

const game = {
  id: "swerve",
  name: "Swerve",
  family: "action",
  familyName: "Action",
  exposure: 1.0,
  envIntensity: 0.5,
  oneLine:
    "A deep-space run in 3D. Your gold chevron flies into a rock field: shoot teal-veined rocks to open a path, big rocks split in two, dodge the iron ones you can’t break, and every near miss charges the Lance, a shot that clears a whole line.",
  motif:
    '<path d="M12 2.5L21 19.5L12 14.8L3 19.5Z"/><path d="M17.6 3.2A2.4 2.4 0 1 0 22.4 3.2A2.4 2.4 0 1 0 17.6 3.2Z"/><path d="M1.6 9.4A1.7 1.7 0 1 0 5 9.4A1.7 1.7 0 1 0 1.6 9.4Z"/>',
  round2:
    "Polish only: the near miss now shows its gold band round the iron, the charge flowing down into the meter and the Lance’s line dotted through the rocks it will clear. Rocks keep clear of the ship’s lane, the loss is a readable roll inside a breaking shield, and Expert’s storm is real weather.",
  extraFrames: { wingold: "04b" },
  extraTitles: { wingold: "Win finish, gold edge" },
  captions: {
    start:
      "The ship at the mouth of the field. The coach shows both controls: drag anywhere to steer, Fire to shoot. The charge meter waits empty.",
    play1:
      "Bolts crack a big teal rock: it splits into two smaller ones drifting apart, and the shards it spills are there to fly through.",
    play2:
      "The wing grazes the gold near-miss band round an iron rock: sparks, +1 charge flowing down into the meter, which fills. Fire turns into Lance, and its line is dotted through the rocks it will clear.",
    win: "Out of the field into open space, shards streaming into the ship, the planet lit gold. In-world win under the family edge (Action red).",
    wingold:
      "The same win under a gold edge, for Joe to compare: gold for every win, red for every loss.",
    loss: "The last shield breaks on iron: the bubble shatters in red, the ship rolls away nose down with its engines dead and a smoke trail. In-world loss under a red edge.",
    reveal:
      "Reveal B: 177, Supercharged, with Breakdown at full size; the last open space as the stage, pills for shards, near misses and Lance breaks.",
    easy: "Easy: a sparse field, few iron rocks, wide gaps; bolts lock onto the rock under the sight ring.",
    normal: "Normal: big rocks split, iron rocks to dodge, near misses charge the Lance.",
    hard: "Hard: rocks spin in linked clusters and the field narrows into a canyon walled with iron.",
    expert:
      "Expert: rocks drift across your line (arrows show their path), a debris storm of dust banks and blowing grit hides the far field, the near-miss band is thinner.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 108 : 96),
};

// ---- helpers ----
function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function rockGeo(seed, detail = 3, rough = 0.28) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const r = rng(seed);
  const dirs = [];
  for (let i = 0; i < 7; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    dirs.push([v, 1.5 + r() * 3.5, r() * 6, 0.2 + r() * 0.8]);
  }
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let d = 0;
    for (const [dir, f, ph, a] of dirs) d += Math.sin(v.dot(dir) * f + ph) * a;
    d = d / 3 + (hash3(Math.round(v.x * 9), Math.round(v.y * 9), Math.round(v.z * 9)) - 0.5) * 0.18;
    const s = 1 + d * rough;
    v.multiplyScalar(s);
    v.y *= 0.82 + (seed % 3) * 0.06;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function veinTex(seed) {
  const r = rng(seed);
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    for (let k = 0; k < 9; k++) {
      let x = r() * w;
      let y = r() * h;
      const pts = [[x, y]];
      for (let s = 0; s < 14; s++) {
        x += (r() - 0.5) * 70;
        y += (r() - 0.5) * 50;
        pts.push([x, y]);
      }
      for (const [lw, col] of [
        [9, "rgba(40,220,200,0.18)"],
        [4, "rgba(70,240,215,0.55)"],
        [1.6, "rgba(200,255,245,0.95)"],
      ]) {
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.beginPath();
        pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
        g.stroke();
      }
    }
  });
}
function rockSkin(seed) {
  const r = rng(seed);
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#3a3640";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const c = 30 + r() * 50;
      g.fillStyle = `rgba(${c + 8},${c},${c + 12},${0.25 + r() * 0.4})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 1 + r() * 6, 0, 6.3);
      g.fill();
    }
  });
}

function nebulaTex() {
  const r = rng(91);
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = "#03040a";
    g.fillRect(0, 0, w, h);
    const blob = (x, y, rad, col, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, col.replace("A", a));
      gr.addColorStop(1, col.replace("A", 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    };
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const cols = [
        "rgba(120,60,200,A)",
        "rgba(40,170,190,A)",
        "rgba(200,70,140,A)",
        "rgba(60,80,200,A)",
      ];
      blob(
        w * (0.15 + r() * 0.75),
        h * (0.2 + r() * 0.55),
        120 + r() * 300,
        cols[i % 4],
        0.08 + r() * 0.12,
      );
    }
    // dust lanes
    g.globalCompositeOperation = "source-over";
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(3,4,10,${0.06 + r() * 0.1})`;
      g.beginPath();
      g.ellipse(
        r() * w,
        h * (0.3 + r() * 0.4),
        60 + r() * 220,
        10 + r() * 30,
        r() * 0.6 - 0.3,
        0,
        6.3,
      );
      g.fill();
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.7})`;
      g.fillRect(r() * w, r() * h, 1, 1);
    }
  });
}

function planetTex() {
  const r = rng(5);
  return canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#3b2a6a");
    gr.addColorStop(0.5, "#8a5a9a");
    gr.addColorStop(1, "#2a2050");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${200 + r() * 55},${150 + r() * 80},${160 + r() * 60},${0.05 + r() * 0.12})`;
      g.fillRect(0, r() * h, w, 2 + r() * 10);
    }
  });
}

function chevronShip() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.25);
  s.lineTo(0.95, -0.62);
  s.lineTo(0.62, -0.7);
  s.lineTo(0, -0.18);
  s.lineTo(-0.62, -0.7);
  s.lineTo(-0.95, -0.62);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  geo.center();
  const ship = new THREE.Group();
  const hull = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: "#f4cc6a",
      metalness: 1,
      roughness: 0.34,
      emissive: "#4a3208",
      emissiveIntensity: 0.6,
    }),
  );
  hull.rotation.x = -Math.PI / 2; // shape's +Y becomes -Z (nose forward)
  hull.castShadow = true;
  ship.add(hull);
  // dark spine inlay and canopy
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.2), std("#1b1408", 0.4, 0.6));
  spine.position.set(0, 0.13, -0.15);
  ship.add(spine);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    phys("#0b1830", { roughness: 0.05, metalness: 0.2, clearcoat: 1, transmission: 0 }),
  );
  canopy.scale.set(0.9, 0.55, 1.6);
  canopy.position.set(0, 0.12, -0.2);
  ship.add(canopy);
  // engines
  const engines = [];
  for (const sx of [-0.42, 0.42]) {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.12, 0.2, 16),
      std("#2a2a30", 0.3, 0.9),
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(sx, 0.02, 0.62);
    ship.add(nozzle);
    const core = glowSprite("#ffe7a8", 0.55, 1);
    core.position.set(sx, 0.02, 0.78);
    const halo = glowSprite("#3fe8ff", 1.3, 0.55);
    halo.position.set(sx, 0.02, 0.9);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.8, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#8ff6ff",
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(sx, 0.02, 1.1);
    ship.add(core, halo, flame);
    engines.push({ core, halo, flame });
  }
  // wing-tip lights
  for (const sx of [-1, 1]) {
    const l = glowSprite(sx < 0 ? "#ff5a6a" : "#5aff9a", 0.22, 0.9);
    l.position.set(sx * 0.93, 0.05, 0.55);
    ship.add(l);
  }
  ship.scale.setScalar(0.72);
  return { ship, engines, hull };
}

async function setup(ctx) {
  const { scene } = ctx;
  scene.background = new THREE.Color("#03040a");
  scene.fog = new THREE.FogExp2("#05060f", 0.012);

  // backdrop: nebula plane, stars, planet
  const neb = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshBasicMaterial({ map: nebulaTex(), fog: false, depthWrite: false }),
  );
  neb.position.set(0, 60, -420);
  scene.add(neb);
  const sr = rng(12);
  const starPos = [];
  for (let i = 0; i < 2400; i++) {
    const v = new THREE.Vector3(sr() - 0.5, sr() * 0.9 - 0.2, -sr() * 0.8 - 0.2)
      .normalize()
      .multiplyScalar(380);
    starPos.push(v.x, v.y, v.z);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    sg,
    new THREE.PointsMaterial({
      color: "#dfe8ff",
      size: 1.4,
      sizeAttenuation: false,
      fog: false,
      transparent: true,
      opacity: 0.85,
    }),
  );
  scene.add(stars);

  const planet = new THREE.Group();
  planet.position.set(-48, 34, -260);
  const pm = new THREE.Mesh(
    new THREE.SphereGeometry(26, 64, 32),
    new THREE.MeshStandardMaterial({ map: planetTex(), roughness: 0.9, fog: false }),
  );
  pm.rotation.z = 0.35;
  planet.add(pm);
  const ringTex = canvasTex(512, 16, (g, w) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "rgba(255,220,200,0)");
    gr.addColorStop(0.2, "rgba(255,210,190,0.55)");
    gr.addColorStop(0.45, "rgba(200,170,220,0.2)");
    gr.addColorStop(0.6, "rgba(255,230,210,0.6)");
    gr.addColorStop(1, "rgba(255,220,200,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, 16);
  });
  const rg = new THREE.RingGeometry(34, 58, 96, 1);
  const uv = rg.attributes.uv;
  const pos = rg.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const d = Math.hypot(pos.getX(i), pos.getY(i));
    uv.setXY(i, (d - 34) / 24, 0.5);
  }
  const ring = new THREE.Mesh(
    rg,
    new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      side: THREE.DoubleSide,
      fog: false,
      depthWrite: false,
    }),
  );
  ring.rotation.set(1.25, 0.15, 0.35);
  planet.add(ring);
  scene.add(planet);
  const planetGlow = glowSprite("#ffcf7a", 130, 0);
  planetGlow.material.fog = false;
  planetGlow.position.copy(planet.position).add(new THREE.Vector3(0, 0, 10));
  scene.add(planetGlow);

  // lights: a hard sun from upper right, cool fill
  const sun = new THREE.DirectionalLight("#fff1dc", 3.2);
  sun.position.set(30, 40, 10);
  scene.add(sun);
  const pmSun = new THREE.DirectionalLight("#ffe0c0", 1.6);
  pmSun.position.set(60, 20, -200);
  pmSun.target = pm;
  scene.add(pmSun);
  scene.add(new THREE.HemisphereLight("#6a7cff", "#120a1c", 0.5));
  const rimL = new THREE.DirectionalLight("#7a5cff", 1.4);
  rimL.position.set(-20, -5, -30);
  scene.add(rimL);

  // the ship
  const { ship, engines, hull } = chevronShip();
  scene.add(ship);
  const shipLight = new THREE.PointLight("#8ff6ff", 6, 6, 2);
  shipLight.position.set(0, 0.2, 1.2);
  ship.add(shipLight);

  // rock materials and geometries
  const veins = [veinTex(3), veinTex(17), veinTex(29)];
  const skins = [rockSkin(4), rockSkin(8)];
  const rockMats = veins.map(
    (v, i) =>
      new THREE.MeshStandardMaterial({
        color: "#8a8494",
        map: skins[i % 2],
        roughness: 0.92,
        metalness: 0.05,
        emissive: TEAL,
        emissiveMap: v,
        emissiveIntensity: 1.7,
        flatShading: true,
      }),
  );
  const ironMat = new THREE.MeshStandardMaterial({
    color: "#4a5262",
    roughness: 0.32,
    metalness: 0.95,
    flatShading: true,
  });
  const geos = [rockGeo(1), rockGeo(2), rockGeo(3), rockGeo(4), rockGeo(5)];
  const ironGeos = [rockGeo(11, 2, 0.18), rockGeo(12, 2, 0.2), rockGeo(13, 2, 0.16)];

  const field = new THREE.Group();
  scene.add(field);

  // reusable effect pools
  const fx = new THREE.Group();
  scene.add(fx);

  const shardGeo = new THREE.OctahedronGeometry(0.13, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: "#bffcf2",
    emissive: TEAL,
    emissiveIntensity: 2.2,
    metalness: 0.2,
    roughness: 0.15,
    toneMapped: false,
  });

  // motion streaks
  const sp = [];
  const r = rng(77);
  for (let i = 0; i < 160; i++) {
    const x = (r() - 0.5) * 26;
    const y = (r() - 0.5) * 14;
    const z = -r() * 70;
    sp.push(x, y, z, x, y, z + 1.4 + r() * 2.2);
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  const streaks = new THREE.LineSegments(
    streakGeo,
    new THREE.LineBasicMaterial({ color: "#a9c6ff", transparent: true, opacity: 0.32 }),
  );
  scene.add(streaks);

  // debris storm (expert)
  const dp = [];
  const dr = rng(55);
  for (let i = 0; i < 1800; i++) dp.push((dr() - 0.5) * 50, (dr() - 0.5) * 24, -20 - dr() * 90);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3));
  const storm = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      color: "#ffcf9e",
      size: 3.4,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.85,
    }),
  );
  storm.visible = false;
  scene.add(storm);
  // wind-blown grit streaking across the near field (expert)
  const gp = [];
  const gr = rng(56);
  for (let i = 0; i < 520; i++) {
    const x = (gr() - 0.5) * 30;
    const y = (gr() - 0.5) * 14;
    const z = -4 - gr() * 46;
    const l = 0.5 + gr() * 1.1;
    gp.push(x, y, z, x - l, y - l * 0.18, z + l * 0.6);
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
  const grit = new THREE.LineSegments(
    gg,
    new THREE.LineBasicMaterial({ color: "#ffc28a", transparent: true, opacity: 0.55 }),
  );
  grit.visible = false;
  scene.add(grit);
  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 120),
    new THREE.MeshBasicMaterial({
      color: "#3a2c34",
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  haze.position.set(0, 0, -45);
  scene.add(haze);

  return {
    ship,
    engines,
    hull,
    field,
    fx,
    rockMats,
    ironMat,
    geos,
    ironGeos,
    shardGeo,
    shardMat,
    streaks,
    storm,
    grit,
    haze,
    planetGlow,
    sun,
    neb,
  };
}

// ---- field building ----
function clear(g) {
  while (g.children.length) {
    const c = g.children.pop();
    if (c.isMesh && c.userData.own) c.geometry.dispose();
  }
}
function addRock(w, o) {
  const m = new THREE.Mesh(
    o.iron ? w.ironGeos[o.g % 3] : w.geos[o.g % 5],
    o.iron ? w.ironMat : w.rockMats[o.g % 3],
  );
  m.position.set(o.x, o.y, o.z);
  m.scale.setScalar(o.s);
  m.rotation.set(o.rx ?? o.g, o.ry ?? o.g * 1.7, o.rz ?? o.g * 0.6);
  w.field.add(m);
  return m;
}
/** A seeded background field ahead of the ship. density: rocks per 10 units of depth. */
function baseField(
  w,
  {
    seed = 4,
    density = 7,
    iron = 0.22,
    zFrom = -14,
    zTo = -110,
    gap = 2.2,
    canyon = false,
    t = 0,
    speed = 0,
    lane = 3.2,
  },
) {
  const r = rng(seed);
  const out = [];
  const n = Math.round(((zFrom - zTo) / 10) * density);
  for (let i = 0; i < n; i++) {
    const z = zFrom - r() * (zFrom - zTo) + t * speed;
    let x = (r() - 0.5) * 34;
    const y = (r() - 0.5) * 14;
    if (Math.abs(x) < gap && Math.abs(y) < 2.2) x += Math.sign(x || 1) * gap * 1.5;
    const big = r() < 0.3;
    const o = { x, y, z, s: big ? 1.6 + r() * 1.6 : 0.5 + r() * 0.9, g: i, iron: r() < iron };
    if (z > 4 || z < -130) continue;
    // keep the ship's lane clear near the camera, so no rock hides it
    if (z > -18 && Math.abs(o.y) < 3.2 && Math.abs(o.x) < lane + o.s * 1.3)
      o.x = Math.sign(o.x || 1) * (lane + o.s * 1.3);
    out.push(addRock(w, o));
  }
  if (canyon) {
    for (let i = 0; i < 26; i++) {
      for (const sx of [-1, 1]) {
        addRock(w, {
          x: sx * (5.2 + r() * 1.5),
          y: (r() - 0.5) * 7,
          z: -6 - i * 4 + t * speed,
          s: 2.2 + r() * 1.4,
          g: i + 3,
          iron: true,
        });
        addRock(w, {
          x: sx * (7.5 + r() * 3),
          y: (r() - 0.5) * 10,
          z: -8 - i * 4 + t * speed,
          s: 2.6 + r() * 1.6,
          g: i + 7,
          iron: true,
        });
      }
    }
  }
  return out;
}

function bolt(w, from, len = 1.3, colour = "#ffd977") {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, len, 8),
    new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }),
  );
  m.userData.own = true;
  m.rotation.x = Math.PI / 2;
  m.position.copy(from);
  w.fx.add(m);
  const gl = glowSprite(colour, 0.9, 0.8);
  gl.position.copy(from);
  w.fx.add(gl);
  const head = glowSprite("#ffffff", 0.35, 1);
  head.position.copy(from).add(new THREE.Vector3(0, 0, -len / 2));
  w.fx.add(head);
}
function burst(w, at, size = 1, colour = "#9ffcef", n = 18, seed = 1) {
  const r = rng(seed);
  const c = glowSprite("#ffffff", 1.6 * size, 0.9);
  c.position.copy(at);
  w.fx.add(c);
  const h = glowSprite(colour, 4 * size, 0.6);
  h.position.copy(at);
  w.fx.add(h);
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    const s = glowSprite(i % 3 ? colour : "#ffd977", 0.25 + r() * 0.35, 0.9);
    s.position.copy(at).addScaledVector(d, size * (0.6 + r() * 1.6));
    w.fx.add(s);
  }
}
function shards(w, at, n, spread, seed = 2) {
  const r = rng(seed);
  const list = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(w.shardGeo, w.shardMat);
    m.position.set(
      at.x + (r() - 0.5) * spread,
      at.y + (r() - 0.5) * spread * 0.6,
      at.z + (r() - 0.5) * spread,
    );
    m.rotation.set(r() * 6, r() * 6, r() * 6);
    w.fx.add(m);
    const g = glowSprite(TEAL, 0.55, 0.6);
    g.position.copy(m.position);
    w.fx.add(g);
    list.push(m);
  }
  return list;
}
function sparksArc(w, from, to, n = 16, seed = 5) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const p = from.clone().lerp(to, k);
    p.y += Math.sin(k * Math.PI) * 0.25 + (r() - 0.5) * 0.12;
    const s = glowSprite(i % 2 ? "#ffd977" : "#ffffff", 0.18 + r() * 0.25, 0.95);
    s.position.copy(p);
    w.fx.add(s);
  }
}
function lance(w, from, len = 60) {
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, len, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: "#5ff2ff",
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  outer.userData.own = true;
  outer.rotation.x = Math.PI / 2;
  outer.position.copy(from).add(new THREE.Vector3(0, 0, -len / 2));
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, len, 16),
    new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
  );
  inner.userData.own = true;
  inner.rotation.x = Math.PI / 2;
  inner.position.copy(outer.position);
  const mid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, len, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: "#ffe28a",
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  mid.userData.own = true;
  mid.rotation.x = Math.PI / 2;
  mid.position.copy(outer.position);
  w.fx.add(outer, mid, inner);
  const flare = glowSprite("#bff8ff", 3.5, 1);
  flare.position.copy(from);
  w.fx.add(flare);
}

// ---- chrome ----
function meter(fill, ready) {
  let s = "";
  for (let i = 0; i < 5; i++) {
    const on = i < fill;
    s += `<rect x="${i * 21}" y="0" width="18" height="12" rx="3" fill="${on ? (ready ? "#F2C75C" : TEAL) : "#1E2640"}"/>`;
  }
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px">
    <svg width="102" height="12" viewBox="0 0 102 12">${s}</svg>
    <span class="hint" style="white-space:nowrap">${ready ? `<b style="color:var(--jz-gold)">Lance ready</b>` : `Near misses <b>${fill}</b> of 5`}</span></div>`;
}
function controls({ fill = 0, ready = false, over = false, tall }) {
  const steer = `<div style="display:flex;align-items:center;gap:8px;min-height:44px">
    <svg width="38" height="38" viewBox="0 0 38 38"><circle cx="19" cy="19" r="17" fill="rgba(238,242,255,0.08)" stroke="#8F9BBF" stroke-width="1.5"/><circle cx="19" cy="19" r="6" fill="#EEF2FF"/><path d="M5 19 l5 -4 v8z M33 19 l-5 -4 v8z M19 5 l-4 5 h8z M19 33 l-4 -5 h8z" fill="#B5C6DD"/></svg>
    <span class="hint" style="text-align:left;line-height:16px"><b>Drag</b><br/>to steer</span></div>`;
  const fire = over
    ? `<div class="btn" data-control style="min-width:92px;min-height:${tall ? 60 : 54}px;color:var(--jz-text-3)">Round over</div>`
    : ready
      ? `<div class="btn gold big" data-control style="min-width:92px;min-height:${tall ? 60 : 54}px">Lance</div>`
      : `<div class="btn big round" data-control style="min-width:${tall ? 64 : 58}px;min-height:${tall ? 64 : 58}px;padding:0;box-shadow:inset 0 0 0 2px #FF4D4D,0 4px 0 #121829">Fire</div>`;
  return `<div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px">${steer}${meter(fill, ready)}${fire}</div>`;
}
function shields(n) {
  let s = "";
  for (let i = 0; i < 3; i++)
    s += `<svg width="12" height="13" viewBox="0 0 12 13"><path d="M6 0.5 L11.5 2.5 V6.5 C11.5 9.5 9 11.5 6 12.5 C3 11.5 0.5 9.5 0.5 6.5 V2.5Z" fill="${i < n ? "#22E4FF" : "#1E2640"}"/></svg>`;
  return s;
}

async function pose(ctx, w, frame, t) {
  const { camera } = ctx;
  const tall = ctx.tall;
  const W = ctx.W;
  const H = ctx.H;
  camera.fov = tall ? 60 : 56;
  camera.position.set(0, 2.1, 5.4);
  camera.lookAt(0, 0.35, -14);
  camera.updateProjectionMatrix();

  clear(w.field);
  clear(w.fx);
  w.ship.visible = true;
  w.ship.position.set(0, 0, 0);
  w.ship.rotation.set(0, 0, 0);
  w.ship.scale.setScalar(0.72);
  w.storm.visible = false;
  w.grit.visible = false;
  ctx.scene.fog.color.set("#05060f");
  ctx.scene.fog.density = 0.012;
  w.haze.material.color.set("#3a2c34");
  w.haze.material.opacity = 0;
  w.haze.position.z = -45;
  w.planetGlow.material.opacity = 0;
  w.streaks.material.opacity = 0.32;
  w.engines.forEach((e) => {
    e.core.material.opacity = 1;
    e.halo.material.opacity = 0.55;
    e.flame.visible = true;
  });
  ctx.renderer.toneMappingExposure = game.exposure;
  w.hull.material.emissiveIntensity = 0.6;

  const lv = ["easy", "normal", "hard", "expert"].includes(frame) ? frame : "normal";
  const tag = (v, html, cls = "", dx = 0, dy = 0) => {
    const p = ctx.project(v);
    return `<div class="tag3d" style="left:${p.x + dx}px;top:${p.y + dy}px">${pill(html, cls)}</div>`;
  };
  const hud = (sh, shardsN) =>
    `<div class="hud" style="left:10px;top:10px">${pill(`Shields ${shields(sh)}`)}</div><div class="hud" style="right:10px;top:10px">${pill(`<svg width="10" height="12" viewBox="0 0 10 12"><path d="M5 0 L10 6 L5 12 L0 6Z" fill="${TEAL}"/></svg> Shards <b>${shardsN}</b>`)}</div>`;
  const out = { header: { score: 0, frac: 0.9 } };
  const nose = (s = w.ship) => s.position.clone().add(new THREE.Vector3(0, 0.05, -1.0));

  if (frame === "start") {
    baseField(w, { seed: 4, density: 6 });
    addRock(w, { x: -2.6, y: 0.4, z: -12, s: 2.2, g: 2 });
    addRock(w, { x: 3.1, y: -0.3, z: -16, s: 1.8, g: 6, iron: true });
    addRock(w, { x: 0.4, y: 0.8, z: -24, s: 2.6, g: 1 });
    const g = gesture(
      [
        [W * 0.5, H * 0.64],
        [W * 0.22, H * 0.64],
      ],
      {},
    );
    const g2 = gesture(
      [
        [W * 0.5, H * 0.64],
        [W * 0.78, H * 0.64],
      ],
      {},
    );
    out.world =
      hud(3, 0) +
      g +
      g2 +
      `<div class="coach" style="left:50%;transform:translateX(-50%);top:${H * 0.38}px;width:${Math.min(310, W - 40)}px">Drag anywhere to steer<small>Tap Fire to break teal rocks. Iron won’t break: go round it. Near misses charge the Lance.</small></div>`;
    out.controls = controls({ fill: 0, tall });
    out.header = { score: 0, frac: 1 };
  } else if (frame === "play1" || ["easy", "normal", "hard", "expert"].includes(frame)) {
    const opts = {
      easy: { seed: 9, density: 3.2, iron: 0.08, gap: 3 },
      normal: { seed: 4, density: 6, iron: 0.22 },
      hard: { seed: 21, density: 5, iron: 0.35, canyon: true },
      expert: { seed: 33, density: 8, iron: 0.3 },
    }[lv];
    baseField(w, opts);
    w.ship.position.set(-0.5, 0, 0);
    w.ship.rotation.z = 0.18;
    // the big rock splitting ahead
    const at = new THREE.Vector3(-0.6, 0.35, -11);
    addRock(w, { x: at.x - 1.05, y: at.y + 0.2, z: at.z - 0.2, s: 1.05, g: 3, rx: 0.4, ry: 1.2 });
    addRock(w, { x: at.x + 1.1, y: at.y - 0.15, z: at.z + 0.3, s: 0.95, g: 4, rx: 2.2, ry: 0.3 });
    burst(w, at, 1.1, "#7ffcea", 22, 3);
    shards(w, at, 7, 2.4, 9);
    bolt(w, nose().add(new THREE.Vector3(0, 0, -1.8)));
    bolt(w, nose().add(new THREE.Vector3(0, 0.03, -5.5)));
    let extra = "";
    if (lv === "easy") {
      // lock-on sight ring on the next rock
      addRock(w, { x: 1.8, y: 0.3, z: -19, s: 1.7, g: 2 });
      const p = ctx.project(new THREE.Vector3(1.8, 0.3, -19));
      extra += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><circle cx="${p.x}" cy="${p.y}" r="30" fill="none" stroke="#F2C75C" stroke-width="3" stroke-dasharray="10 8"/><path d="M${p.x - 40} ${p.y} h12 M${p.x + 28} ${p.y} h12 M${p.x} ${p.y - 40} v12 M${p.x} ${p.y + 28} v12" stroke="#F2C75C" stroke-width="3" stroke-linecap="round"/></svg>`;
      extra += tag(new THREE.Vector3(1.8, 2.3, -19), `<span class="gd">Locked</span>`);
    }
    if (lv === "hard") {
      // a linked spinning cluster
      const c = new THREE.Vector3(1.6, 0.6, -20);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        addRock(w, {
          x: c.x + Math.cos(a) * 1.9,
          y: c.y + Math.sin(a) * 1.3,
          z: c.z,
          s: 0.9,
          g: k + 2,
          iron: k === 1,
        });
      }
      const p = ctx.project(c);
      extra += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><ellipse cx="${p.x}" cy="${p.y}" rx="${W * 0.16}" ry="${W * 0.1}" fill="none" stroke="#FF8A5A" stroke-width="3" stroke-dasharray="4 8"/><path d="M${p.x + W * 0.16} ${p.y} l-6 -10 M${p.x + W * 0.16} ${p.y} l7 -9" stroke="#FF8A5A" stroke-width="3" stroke-linecap="round"/></svg>`;
      extra += tag(
        c.clone().add(new THREE.Vector3(0, 3.0, 0)),
        `<span style="color:#ff9a6a">Spinning cluster</span>`,
      );
      extra += tag(
        new THREE.Vector3(-5.6, 3.2, -16),
        `<span style="color:#ff9a6a">Iron canyon</span>`,
      );
    }
    if (lv === "expert") {
      w.storm.visible = true;
      w.grit.visible = true;
      ctx.scene.fog.color.set("#2a1c1a");
      ctx.scene.fog.density = 0.034;
      w.haze.material.color.set("#5a3a2c");
      w.haze.material.opacity = 0.78;
      w.haze.position.z = -30;
      // drifting dust banks: the storm reads as weather, not a filter
      const dr = rng(57);
      for (let i = 0; i < 12; i++) {
        const d = glowSprite(i % 3 ? "#c98a5c" : "#ffcf9e", 9 + dr() * 8, 0.16 + dr() * 0.1);
        d.position.set((dr() - 0.5) * 26, (dr() - 0.3) * 10, -24 - dr() * 26);
        w.fx.add(d);
      }
      const d0 = new THREE.Vector3(4.8, 0.6, -15);
      addRock(w, { x: d0.x, y: d0.y, z: d0.z, s: 1.5, g: 1 });
      const p0 = ctx.project(d0);
      const p1 = ctx.project(new THREE.Vector3(-1.5, 0.3, -15));
      extra += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${p0.x - 24} ${p0.y} L${p1.x} ${p1.y}" stroke="#FF8A5A" stroke-width="3" stroke-dasharray="6 7" stroke-linecap="round"/><path d="M${p1.x} ${p1.y} l11 -8 M${p1.x} ${p1.y} l11 8" stroke="#FF8A5A" stroke-width="3" stroke-linecap="round"/></svg>`;
      extra += tag(
        d0.clone().add(new THREE.Vector3(0, 2.1, 0)),
        `<span style="color:#ff9a6a">Drifting</span>`,
      );
      extra += tag(
        new THREE.Vector3(-3, 6.5, -40),
        `<span style="color:#ff9a6a">Debris storm</span>`,
      );
    }
    out.world =
      hud(3, 23) +
      tag(at.clone().add(new THREE.Vector3(0, 2.1, 0)), `<span class="cy">Split</span>`) +
      extra;
    out.controls = controls({ fill: 2, tall });
    out.header = { score: 62, frac: 0.62 };
  } else if (frame === "play2") {
    baseField(w, { seed: 4, density: 6, zFrom: -16 });
    w.ship.position.set(0.5, -0.1, 0);
    w.ship.rotation.z = -0.5;
    const iron = new THREE.Vector3(-1.05, 0.05, -1.7);
    addRock(w, { x: iron.x, y: iron.y, z: iron.z, s: 0.66, g: 1, iron: true });
    addRock(w, { x: -4.2, y: 1.4, z: -7, s: 1.5, g: 4, iron: true });
    // the near-miss band round the iron: a thin gold ring the wing grazes
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.66 * 1.32, 0.018, 8, 96),
      new THREE.MeshBasicMaterial({
        color: "#ffd977",
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    band.userData.own = true;
    band.position.copy(iron);
    w.fx.add(band);
    const halo = glowSprite("#ffd977", 2.6, 0.18);
    halo.position.copy(iron);
    w.fx.add(halo);
    const wing = w.ship.position.clone().add(new THREE.Vector3(-0.58, 0.12, 0.05));
    sparksArc(
      w,
      wing.clone().add(new THREE.Vector3(0, 0, 0.6)),
      wing.clone().add(new THREE.Vector3(-0.05, 0.05, -1.4)),
      20,
      6,
    );
    const flash = glowSprite("#fff2c0", 1.2, 0.9);
    flash.position.copy(wing);
    w.fx.add(flash);
    // the Lance's line, dotted straight ahead through the rocks it will clear
    const line = [];
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Vector3(0.5 + (k % 2 ? 0.35 : -0.3), 0.05, -9 - k * 6);
      line.push(p);
      addRock(w, { x: p.x, y: p.y, z: p.z, s: 1.0 + (k % 2) * 0.3, g: k + 2 });
    }
    const n0 = nose();
    for (let k = 0; k < 34; k++) {
      const d = glowSprite(GOLD, 0.2 + (k < 4 ? 0.06 : 0), 0.85 - k * 0.018);
      d.position.copy(n0).add(new THREE.Vector3(0, 0.05, -1 - k * 0.85));
      w.fx.add(d);
    }
    const pw = ctx.project(wing);
    const mx = W / 2;
    const ctrlTop = H;
    out.world =
      hud(3, 41) +
      `<svg class="gesture" style="left:0;top:0" width="1" height="1"><defs><linearGradient id="chg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE28A"/><stop offset="1" stop-color="#F2C75C"/></linearGradient></defs><path d="M${pw.x} ${pw.y + 14} C ${pw.x - 30} ${pw.y + 90}, ${mx - 50} ${ctrlTop - 70}, ${mx} ${ctrlTop - 6}" fill="none" stroke="url(#chg)" stroke-width="3.5" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M${mx - 9} ${ctrlTop - 16} L${mx} ${ctrlTop - 4} L${mx + 9} ${ctrlTop - 16}" fill="none" stroke="#F2C75C" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>` +
      tag(
        iron.clone().add(new THREE.Vector3(-0.1, 1.15, 0)),
        `Near miss <b class="gd">+1 charge</b>`,
      ) +
      tag(
        line[2].clone().add(new THREE.Vector3(0, 1.9, 0)),
        `<b class="gd">Lance ready</b> clears this line`,
      );
    out.controls = controls({ fill: 5, ready: true, tall });
    out.header = { score: 118, frac: 0.4 };
  } else if (frame === "win" || frame === "wingold") {
    // open space beyond the field; the last rocks behind, shards streaming in
    baseField(w, { seed: 4, density: 1.6, zFrom: -40, zTo: -120 });
    for (let k = 0; k < 6; k++)
      addRock(w, { x: (k % 2 ? -1 : 1) * (5 + k), y: (k % 3) - 1, z: 1 - k * 1.5, s: 1.5, g: k });
    w.ship.position.set(0, 0.2, 0);
    w.ship.rotation.z = 0.05;
    const r = rng(8);
    for (let i = 0; i < 26; i++) {
      const k = i / 26;
      const a = k * Math.PI * 5;
      const p = new THREE.Vector3(
        Math.cos(a) * (0.6 + k * 4),
        0.4 + Math.sin(a) * (0.4 + k * 2),
        -1 - k * 12,
      );
      const m = new THREE.Mesh(w.shardGeo, w.shardMat);
      m.position.copy(p);
      m.rotation.set(r() * 6, r() * 6, 0);
      w.fx.add(m);
      const g = glowSprite(TEAL, 0.5, 0.7);
      g.position.copy(p);
      w.fx.add(g);
    }
    w.planetGlow.material.opacity = 0.55;
    w.hull.material.emissiveIntensity = 1.2;
    ctx.renderer.toneMappingExposure = 1.15;
    out.edge = frame;
    out.world =
      hud(3, 64) +
      `<div class="finish win" style="top:${H * 0.3}px"><div class="big">Clean run!</div><div class="small">Through the field without a scratch</div></div>`;
    out.controls = controls({ fill: 3, over: true, tall });
    out.header = { score: 193, frac: 0.02, seconds: 0 };
  } else if (frame === "loss") {
    baseField(w, { seed: 6, density: 7, iron: 0.4 });
    // the iron the ship clipped, off to the right so the ship stays in view
    const iron = new THREE.Vector3(1.7, 0.45, -2.6);
    addRock(w, { x: iron.x, y: iron.y, z: iron.z, s: 1.05, g: 2, iron: true });
    // the ship knocked into a slow roll, nose dipping, engines dead
    w.ship.position.set(-0.45, -0.05, -0.4);
    w.ship.rotation.set(0.42, 0.22, 0.62);
    w.engines.forEach((e) => {
      e.core.material.opacity = 0.2;
      e.halo.material.opacity = 0.08;
      e.flame.visible = false;
    });
    w.hull.material.emissiveIntensity = 0.25;
    // impact on the iron's face, the shield bubble breaking in red shards
    const hit = new THREE.Vector3(0.55, 0.25, -1.4);
    burst(w, hit, 0.7, "#ff8a5a", 24, 4);
    const r = rng(3);
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI * 2;
      const e = (r() - 0.5) * 1.2;
      const rad = 1.05 + r() * 0.7;
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.07 + r() * 0.07, 6),
        new THREE.MeshBasicMaterial({
          color: i % 3 ? "#ff5a5a" : "#22E4FF",
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      m.userData.own = true;
      m.position
        .copy(w.ship.position)
        .add(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad * 0.7 + e * 0.3, e));
      m.rotation.set(r() * 6, r() * 6, r() * 6);
      w.fx.add(m);
    }
    // hull fragments and a smoke trail behind the ship
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(
        new THREE.TetrahedronGeometry(0.06 + r() * 0.05),
        std("#d9a94e", 0.3, 1),
      );
      m.userData.own = true;
      m.position.set(0.1 + r() * 1.2, -0.2 + r() * 0.9, -1.2 + r() * 1.2);
      m.rotation.set(r() * 6, r() * 6, r() * 6);
      w.fx.add(m);
    }
    for (let i = 0; i < 9; i++) {
      const sm = glowSprite(i % 2 ? "#6a5a6a" : "#ff8a5a", 0.5 + i * 0.12, 0.35 - i * 0.03);
      sm.position
        .copy(w.ship.position)
        .add(new THREE.Vector3(-0.1 - i * 0.12, 0.05 + i * 0.05, 0.4 + i * 0.35));
      w.fx.add(sm);
    }
    w.streaks.material.opacity = 0.06;
    ctx.renderer.toneMappingExposure = 0.7;
    out.edge = "loss";
    out.world =
      hud(0, 37) +
      tag(
        iron.clone().add(new THREE.Vector3(0, 1.6, 0)),
        `<span style="color:#ff8a8a">Iron: last shield</span>`,
      ) +
      `<div class="finish loss" style="top:${H * 0.24}px"><div class="big">Hull breached</div><div class="small">Shields gone at 41 s</div></div>`;
    out.controls = controls({ fill: 1, over: true, tall });
    out.header = { score: 88, frac: 0.3, seconds: 19 };
  } else if (frame === "reveal") {
    baseField(w, { seed: 4, density: 1.4, zFrom: -40, zTo: -120 });
    for (let k = 0; k < 5; k++)
      addRock(w, { x: (k % 2 ? -1 : 1) * (5.5 + k), y: (k % 3) - 1, z: -2 - k * 2, s: 1.6, g: k });
    w.ship.position.set(0, 1.0, -3);
    w.ship.rotation.z = -0.12;
    w.planetGlow.material.opacity = 0.4;
    camera.position.set(0.8, 2.6, 3.4);
    camera.lookAt(0, 0.5, -10);
    out.world = `<div class="hud" style="left:12px;bottom:${tall ? 84 : 70}px">${pill(`<b>58</b> shards`)}${pill(`<b>17</b> near misses`)}${pill(`<b>9</b> Lance breaks`)}</div>`;
    out.reveal = {
      score: 177,
      line: "1 hit, 58 shards",
      outcome: "Supercharged",
      sub: "Practice, Normal",
    };
  } else if (frame === "clip") {
    // 0–1.8 s: fire, a big rock splits. 2–3.6 s: weave, near miss past iron fills the meter.
    // 4.2–5.4 s: Lance clears a line. 5.6–8 s: fly through, shards stream in.
    const speed = 9;
    baseField(w, { seed: 4, density: 6, zFrom: -14, zTo: -150, t, speed });
    const steer =
      t < 2
        ? -0.4
        : t < 3.6
          ? -0.4 + Math.sin(((t - 2) / 1.6) * Math.PI) * 1.4
          : t < 6
            ? 0.2
            : 0.2 - (t - 6) * 0.15;
    const steerV =
      t < 2 ? 0 : t < 3.6 ? Math.cos(((t - 2) / 1.6) * Math.PI) * 0.9 : t < 6 ? 0 : -0.15;
    w.ship.position.set(steer, Math.sin(t * 2.1) * 0.08, 0);
    w.ship.rotation.z = -steerV * 0.55;
    let html = "";
    let fill = 2;
    let ready = false;
    let score = 62;
    let shardsN = 23;
    // split rock
    const big = new THREE.Vector3(-0.5, 0.35, -24 + t * speed);
    if (t < 1.6) {
      addRock(w, { x: big.x, y: big.y, z: big.z, s: 1.6, g: 2, rx: t * 0.4 });
      for (let b = 0; b < 3; b++) {
        const tt = t - 0.25 - b * 0.32;
        if (tt > 0 && tt < 0.6) bolt(w, nose().add(new THREE.Vector3(0, 0, -tt * 30)));
      }
    } else if (t < 4.2) {
      const k = t - 1.6;
      addRock(w, {
        x: big.x - 1 - k * 1.3,
        y: big.y + 0.2 + k * 0.3,
        z: big.z,
        s: 1.0,
        g: 3,
        rx: k,
      });
      addRock(w, {
        x: big.x + 1 + k * 1.5,
        y: big.y - 0.1 - k * 0.2,
        z: big.z,
        s: 0.9,
        g: 4,
        ry: k,
      });
      if (k < 0.45) burst(w, big, 1.1 * (1 - k), "#7ffcea", 18, 3);
      if (big.z < -0.5) {
        shards(w, big, 6, 2.2, 9);
      }
      if (k < 1.4)
        html += tag(big.clone().add(new THREE.Vector3(0, 2, 0)), `<span class="cy">Split</span>`);
      score = 70;
      shardsN = big.z > -0.5 ? 29 : 23;
    }
    // iron for the near miss, passing the ship at t ≈ 3.0
    const iron = new THREE.Vector3(1.9, 0.1, -27 + t * speed);
    if (iron.z < 6)
      addRock(w, { x: iron.x, y: iron.y, z: iron.z, s: 1.05, g: 1, iron: true, rx: t * 0.3 });
    if (t > 2.75 && t < 3.4) {
      const wing = w.ship.position.clone().add(new THREE.Vector3(0.55, 0.1, 0.1));
      sparksArc(
        w,
        wing.clone().add(new THREE.Vector3(0, 0, 0.6)),
        wing.clone().add(new THREE.Vector3(0.05, 0.05, -1.2)),
        14,
        Math.floor(t * 10),
      );
      html += tag(
        w.ship.position.clone().add(new THREE.Vector3(-0.4, 1.3, 0)),
        `Near miss <b class="gd">+2</b>`,
      );
    }
    if (t > 2.95) {
      fill = 5;
      ready = true;
      score = 78;
      shardsN = 29;
    }
    // the Lance clears a line of rocks
    const line = [];
    for (let k = 0; k < 5; k++)
      line.push(
        new THREE.Vector3(0.2 + (k % 2 ? 0.4 : -0.3), 0.2, -14 - k * 7 + Math.max(0, t - 3.6) * 2),
      );
    if (t < 4.4)
      for (const [k, p] of line.entries()) addRock(w, { x: p.x, y: p.y, z: p.z, s: 1.4, g: k + 1 });
    if (t >= 4.4 && t < 5.4) {
      lance(w, nose());
      for (const [k, p] of line.entries())
        if ((t - 4.4) * 9 > k) burst(w, p, 1.1, "#9ffcef", 10, k + 2);
      for (const [k, p] of line.entries())
        if ((t - 4.4) * 9 <= k) addRock(w, { x: p.x, y: p.y, z: p.z, s: 1.4, g: k + 1 });
      html += tag(new THREE.Vector3(0, 3.2, -18), `Lance <b class="gd">5 broken</b>`);
      fill = 0;
      ready = false;
      score = 96;
    }
    if (t >= 5.4) {
      fill = 0;
      ready = false;
      score = 96 + Math.floor((t - 5.4) * 6);
      shardsN = 29 + Math.floor((t - 5.4) * 5);
      const r = rng(4);
      for (let i = 0; i < 14; i++) {
        const k = (i / 14 + (t - 5.4) * 0.6) % 1;
        const p = new THREE.Vector3(
          (r() - 0.5) * 6 * (1 - k),
          0.3 + (r() - 0.5) * 2 * (1 - k),
          -2 - (1 - k) * 22,
        );
        const m = new THREE.Mesh(w.shardGeo, w.shardMat);
        m.position.copy(p);
        m.rotation.set(t * 3 + i, t * 2, 0);
        w.fx.add(m);
        const g = glowSprite(TEAL, 0.5, 0.6);
        g.position.copy(p);
        w.fx.add(g);
      }
    }
    // bolts after the split too
    if (t > 5.6 && t < 7.6) {
      const tt = (t - 5.6) % 0.5;
      bolt(w, nose().add(new THREE.Vector3(0, 0, -tt * 30)));
    }
    // motion: shift the streaks
    w.streaks.position.z = (t * speed * 1.6) % 20;
    if (t < 0.9) {
      const g = gesture(
        [
          [W * 0.5, H * 0.82],
          [W * (0.5 - 0.15 * Math.min(1, t / 0.9)), H * 0.82],
        ],
        {},
      );
      html += g;
    }
    out.world = hud(3, shardsN) + html;
    out.controls = controls({ fill, ready, tall: ctx.tall });
    out.header = { score, frac: 0.62 - t * 0.012 };
  }
  if (["easy", "normal", "hard", "expert"].includes(frame))
    out.header.sub = `Practice, ${ctx.level}`;
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;
