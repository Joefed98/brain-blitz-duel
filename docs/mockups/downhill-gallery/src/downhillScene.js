// The Downhill gallery's mountain: a floodlit night piste falling away at the sim's slope (0.3 m a metre), today's
// orange fences, slalom gates and gold flags in the sim's sizes (Normal: 5 m gates, 15 m apart, swung 3–7 m off the
// middle), pines, lamp poles with pools of light, layered moonlit ridges, and Captain Joulz on skis as a jointed figure
// with poses for carving, tucking and the pole push. Units are metres; s is the distance down the course (world z = −s).
import { THREE, canvasTex, rng, softDotTex, clamp, lerp, smooth, particles } from "./kit.js";

export const SLOPE = 0.3;
export const PISTE_HALF = 9.75; // 390 px at 20 px a metre
export const GATE_W = 5;
export const GATES = 24;
export const GATE_SP = 15;
export const FIRST_GATE = 18;
export const FINISH_S = FIRST_GATE + (GATES - 1) * GATE_SP + 16;

export const P = (x, s, h = 0) => new THREE.Vector3(x, -SLOPE * s + h, -s);

// The course: gate centres alternating left and right by a seeded swing, gold flags off the line between gates.
const R = rng(1207);
export const GATE_LIST = [];
for (let i = 0; i < GATES; i++) {
  const side = i % 2 ? 1 : -1;
  GATE_LIST.push({ i, s: FIRST_GATE + i * GATE_SP, x: side * (3 + R() * 3.2), colour: i % 2 ? "blue" : "red" });
}
export const GOLD_LIST = [];
for (const k of [1, 3, 5, 8, 10, 13, 15, 17, 19, 21]) {
  const a = GATE_LIST[k];
  const b = GATE_LIST[k + 1];
  GOLD_LIST.push({ k, s: (a.s + b.s) / 2, x: (a.x + b.x) / 2 + (R() < 0.5 ? -1 : 1) * (1.6 + R() * 1.2) });
}

// The skier's line: through each gate's centre, a smooth S between (Catmull-Rom on the gate centres).
const LINE = [{ s: -30, x: 0 }, { s: 0, x: 0 }, ...GATE_LIST.map((g) => ({ s: g.s, x: g.x * 0.62 })), { s: FINISH_S, x: 0 }, { s: FINISH_S + 60, x: 0 }];
export function lineX(s) {
  let i = 1;
  while (i < LINE.length - 2 && LINE[i + 1].s < s) i++;
  const p0 = LINE[i - 1];
  const p1 = LINE[i];
  const p2 = LINE[i + 1];
  const p3 = LINE[Math.min(LINE.length - 1, i + 2)];
  const k = clamp((s - p1.s) / (p2.s - p1.s), 0, 1);
  const k2 = k * k;
  const k3 = k2 * k;
  return 0.5 * (2 * p1.x + (-p0.x + p2.x) * k + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * k2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * k3);
}
// heading (radians, + to the right) and carve (−1…1) from the line's slope and bend
export function lineHeading(s) {
  return Math.atan2(lineX(s + 0.5) - lineX(s - 0.5), 1);
}
export function lineCarve(s) {
  return clamp((lineHeading(s + 2.5) - lineHeading(s - 2.5)) * 2.4, -1, 1);
}

// ---------------------------------------------------------------- textures
function snowTex(groomed, seed) {
  const r = rng(seed);
  return canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = groomed ? "#c9d4ec" : "#aab7d6";
      g.fillRect(0, 0, w, h);
      if (groomed) {
        // corduroy: fine ridges down the hill
        for (let x = 0; x < w; x += 4) {
          g.fillStyle = `rgba(120,140,180,${0.05 + r() * 0.05})`;
          g.fillRect(x, 0, 1.5, h);
        }
        // the groomer's 3 m bands, faintly brighter and darker in turn
        for (let b = 0; b < 4; b++) {
          g.fillStyle = b % 2 ? "rgba(255,255,255,0.10)" : "rgba(90,110,160,0.05)";
          g.fillRect((b * w) / 4, 0, w / 4, h);
        }
      } else {
        for (let i = 0; i < 900; i++) {
          g.fillStyle = `rgba(110,130,175,${r() * 0.08})`;
          g.beginPath();
          g.ellipse(r() * w, r() * h, 6 + r() * 26, 3 + r() * 10, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      // sparkle
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`;
        g.fillRect(r() * w, r() * h, 1, 1);
      }
    },
    { repeat: groomed ? [1, 60] : [10, 60] },
  );
}

function fenceTex() {
  return canvasTex(
    256,
    64,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "#ff7a1a";
      g.lineWidth = 3;
      for (let x = -h; x < w + h; x += 14) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + h, h);
        g.moveTo(x + h, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      g.fillStyle = "#ff8a2a";
      g.fillRect(0, 0, w, 6);
      g.fillRect(0, h - 4, w, 4);
    },
    { repeat: [80, 1] },
  );
}

function numberTex(n, colour) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = colour === "red" ? "#e5303f" : "#2563eb";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(0, 0, w, 14);
    g.fillStyle = "#fff";
    g.font = "900 70px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), w / 2, h / 2 + 6);
  });
}

function ridgeTex(seed, top, bottom, rough) {
  const r = rng(seed);
  return canvasTex(2048, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top);
    gr.addColorStop(1, bottom);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, h);
    let y = h * (0.35 + r() * 0.3);
    for (let x = 0; x <= w; x += 16) {
      y = clamp(y + (r() - 0.5) * rough, h * 0.08, h * 0.8);
      g.lineTo(x, y);
    }
    g.lineTo(w, h);
    g.closePath();
    g.fill();
    // moonlit snow on the upper slopes
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(200,215,245,${0.025 + r() * 0.04})`;
      g.beginPath();
      const x = r() * w;
      g.moveTo(x, h * 0.1);
      g.lineTo(x + 30 + r() * 60, h * 0.6);
      g.lineTo(x - 10, h * 0.6);
      g.fill();
    }
  });
}

// ---------------------------------------------------------------- the mountain
export function buildMountain(scene, { finishLights = true } = {}) {
  scene.background = new THREE.Color(0x0a1230);
  scene.fog = new THREE.Fog(0x0d1634, 30, 120);
  const world = {};

  // sky: deep navy to a moonlit band at the horizon, stars, the moon's glow
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 vD;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){
          float y = vD.y;
          vec3 c = mix(vec3(0.012,0.018,0.05), vec3(0.0008,0.0012,0.005), smoothstep(-0.02, 0.35, y));
          vec3 moon = normalize(vec3(-0.06, -0.075, -1.0));
          float d = max(dot(vD, moon), 0.0);
          c += vec3(0.05,0.065,0.12) * (pow(d, 60.0) * 0.6 + pow(d, 10.0) * 0.12);
          c = mix(c, vec3(1.0,0.97,0.86), smoothstep(0.99905, 0.9993, d));
          vec2 q = floor(vD.xz / max(0.2, vD.y + 0.4) * 260.0);
          float s = step(0.992, h(q)) * smoothstep(-0.1, -0.02, y);
          c += vec3(s) * 1.6;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  world.sky = sky;

  // ridges: three layers, far to near, drawn without fog and carried with the camera
  const ridges = new THREE.Group();
  const layers = [
    [11, "#3d4f86", "#1c2a58", 26, 820, 215],
    [12, "#2a3a6e", "#141f48", 30, 700, 155],
    [13, "#1a284f", "#0c1533", 34, 600, 100],
  ];
  for (const [seed, a, b, rough, dist, lift] of layers) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(dist * 2.6, dist * 0.6),
      new THREE.MeshBasicMaterial({ map: ridgeTex(seed, a, b, rough), transparent: true, fog: false, depthWrite: false }),
    );
    m.position.set(0, -dist * 0.56 + lift, -dist);
    m.renderOrder = -9;
    ridges.add(m);
  }
  scene.add(ridges);
  world.ridges = ridges;

  // light: moon from ahead and above, a cool sky fill, warm floodlight pools (decals) along the piste
  scene.add(new THREE.HemisphereLight(0x8094d0, 0x232c52, 0.7));
  const moon = new THREE.DirectionalLight(0xc8d6ff, 0.9);
  moon.position.set(6, 22, -14);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  const sc = moon.shadow.camera;
  sc.left = -10;
  sc.right = 10;
  sc.top = 12;
  sc.bottom = -12;
  sc.near = 1;
  sc.far = 80;
  moon.shadow.bias = -0.0008;
  scene.add(moon, moon.target);
  world.moon = moon;
  const warm = new THREE.PointLight(0xffd59a, 30, 26, 1.4);
  scene.add(warm);
  world.warm = warm;

  // the ground: off-piste powder, the groomed piste on top
  const ground = (w, len, tex, lift) => {
    const geo = new THREE.PlaneGeometry(w, len, 4, 120);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) - len / 2 + 60;
      p.setZ(i, z);
      p.setY(i, SLOPE * z + lift);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 }));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  ground(220, FINISH_S + 260, snowTex(false, 5), -0.02);
  ground(PISTE_HALF * 2 + 1, FINISH_S + 260, snowTex(true, 6), 0.0);

  // floodlight pools on the snow (additive, warm) and the lamps on their poles
  const poolMat = new THREE.MeshBasicMaterial({ map: softDotTex(), color: 0xffc77a, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a3146, roughness: 0.6, metalness: 0.4 });
  const glowMat = new THREE.SpriteMaterial({ map: softDotTex(), color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 });
  world.lamps = [];
  for (let s = 8; s < FINISH_S + 80; s += 34) {
    for (const side of [-1, 1]) {
      const x = side * (PISTE_HALF + 3.2);
      const base = P(x, s + (side > 0 ? 17 : 0));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 11, 8), poleMat);
      pole.position.copy(base).add(new THREE.Vector3(0, 5.5, 0));
      pole.castShadow = true;
      scene.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.5), lampHeadMat);
      head.position.copy(base).add(new THREE.Vector3(-side * 0.5, 11, 0));
      scene.add(head);
      const glow = new THREE.Sprite(glowMat.clone());
      glow.scale.set(5, 5, 1);
      glow.position.copy(head.position);
      scene.add(glow);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), poolMat.clone());
      pool.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
      pool.position.copy(P(x - side * 6.5, s + (side > 0 ? 17 : 0), 0.04));
      scene.add(pool);
      world.lamps.push({ s: s + (side > 0 ? 17 : 0), head, glow, pool });
    }
  }

  // fences: orange net between posts, along each edge of the piste
  const fMat = new THREE.MeshBasicMaterial({ map: fenceTex(), transparent: true, side: THREE.DoubleSide, alphaTest: 0.05 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x31384c, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const len = FINISH_S + 120;
    const geo = new THREE.PlaneGeometry(len, 1.1, 120, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i) + len / 2 - 40;
      const hgt = p.getY(i) + 0.55;
      const v = P(side * (PISTE_HALF + 0.4), s, hgt);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    const m = new THREE.Mesh(geo, fMat);
    scene.add(m);
    for (let s = -40; s < FINISH_S + 80; s += 4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 5), postMat);
      post.position.copy(P(side * (PISTE_HALF + 0.4), s, 0.62));
      scene.add(post);
    }
  }

  // pines: instanced cones with snow on their tiers
  const RT = rng(77);
  const spots = [];
  for (let s = -40; s < FINISH_S + 240; s += 1.4) {
    for (const side of [-1, 1]) {
      if (RT() < 0.42) continue;
      const x = side * (PISTE_HALF + 4.2 + Math.pow(RT(), 1.6) * 42);
      spots.push([x, s + RT() * 1.4, 0.7 + RT() * 0.9]);
    }
  }
  const tiers = [
    [0, 2.1, 3.4, 0x1c3a2c],
    [1.9, 1.6, 2.8, 0x21452f],
    [3.4, 1.05, 2.2, 0x275236],
  ];
  const dummy = new THREE.Object3D();
  for (const [y0, rad, ht, col] of tiers) {
    const cone = new THREE.InstancedMesh(new THREE.ConeGeometry(rad, ht, 9), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }), spots.length);
    const cap = new THREE.InstancedMesh(new THREE.ConeGeometry(rad * 0.82, ht * 0.32, 9), new THREE.MeshStandardMaterial({ color: 0xeef3ff, roughness: 0.7 }), spots.length);
    spots.forEach(([x, s, k], i) => {
      dummy.position.copy(P(x, s, (y0 + 0.7 + ht / 2) * k));
      dummy.scale.setScalar(k);
      dummy.rotation.set(0, RT() * 6, 0);
      dummy.updateMatrix();
      cone.setMatrixAt(i, dummy.matrix);
      dummy.position.y += ht * 0.36 * k;
      dummy.updateMatrix();
      cap.setMatrixAt(i, dummy.matrix);
    });
    cone.castShadow = true;
    scene.add(cone, cap);
  }
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x3b2a20 }), spots.length);
  spots.forEach(([x, s, k], i) => {
    dummy.position.copy(P(x, s, 0.7 * k));
    dummy.scale.setScalar(k);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunk);

  // gates: two poles with panels facing the gate's middle, a dashed pass line on the snow
  world.gates = GATE_LIST.map((g) => buildGate(scene, g));
  world.golds = GOLD_LIST.map((f) => buildGoldFlag(scene, f));
  world.finish = buildFinish(scene, finishLights);
  return world;
}

function buildGate(scene, g) {
  const grp = new THREE.Group();
  const col = g.colour === "red" ? 0xe5303f : 0x2563eb;
  const poleMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fb, roughness: 0.4 });
  const tex = numberTex(g.i + 1, g.colour);
  const panelMat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 });
  for (const side of [-1, 1]) {
    const x = g.x + (side * GATE_W) / 2;
    const base = P(x, g.s);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 8), poleMat);
    pole.position.copy(base).add(new THREE.Vector3(0, 0.95, 0));
    pole.castShadow = true;
    grp.add(pole);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.25, 8), whiteMat);
    tip.position.copy(base).add(new THREE.Vector3(0, 1.8, 0));
    grp.add(tip);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.6), panelMat);
    panel.position.copy(base).add(new THREE.Vector3(-side * 0.4, 1.45, 0));
    panel.castShadow = true;
    grp.add(panel);
  }
  // pass line: dashes across the gate
  const dashMat = new THREE.MeshBasicMaterial({ color: 0x9fb0d6, transparent: true, opacity: 0.85 });
  const dashes = [];
  for (let k = 0; k < 7; k++) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.09), dashMat);
    d.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
    d.position.copy(P(g.x - GATE_W / 2 + 0.45 + k * ((GATE_W - 0.9) / 6), g.s, 0.03));
    grp.add(d);
    dashes.push(d);
  }
  grp.userData = { dashMat, g };
  scene.add(grp);
  return grp;
}

function buildGoldFlag(scene, f) {
  const grp = new THREE.Group();
  const base = P(f.x, f.s);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0xd8d8de, metalness: 0.6, roughness: 0.3 }));
  pole.position.copy(base).add(new THREE.Vector3(0, 0.8, 0));
  grp.add(pole);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.75, -0.22);
  shape.lineTo(0, -0.46);
  shape.closePath();
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xf2c75c, emissive: 0x7a5200, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide });
  const flg = new THREE.Mesh(new THREE.ShapeGeometry(shape), flagMat);
  flg.position.copy(base).add(new THREE.Vector3(0, 1.58, 0));
  grp.add(flg);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: softDotTex(), color: 0xffcc55, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
  glow.position.copy(base).add(new THREE.Vector3(0, 0.05, 0));
  grp.add(glow);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTex(), color: 0xffd36a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(1.6, 1.6, 1);
  halo.position.copy(base).add(new THREE.Vector3(0.3, 1.4, 0));
  grp.add(halo);
  grp.userData = { flg, f, flagMat, halo, glow };
  scene.add(grp);
  return grp;
}

function chequer() {
  return canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = "#0b0e18";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#0b0e18" : "#f4f4f4";
        g.fillRect((i * w) / 32, j * 14, w / 32, 14);
        g.fillRect((i * w) / 32, h - 28 + j * 14, w / 32, 14);
      }
    g.fillStyle = "#f2c75c";
    g.font = "900 46px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("FINISH", w / 2, h / 2 + 2);
  });
}

function buildFinish(scene, lights) {
  const grp = new THREE.Group();
  const base = P(0, FINISH_S);
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a2140, roughness: 0.5, metalness: 0.3 });
  for (const side of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.2, 0.7), towerMat);
    t.position.copy(base).add(new THREE.Vector3(side * (PISTE_HALF - 0.2), 2.6, 0));
    t.castShadow = true;
    grp.add(t);
  }
  const bannerTex = chequer();
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(PISTE_HALF * 2 + 0.6, 1.6), new THREE.MeshStandardMaterial({ map: bannerTex, emissive: 0xffffff, emissiveMap: bannerTex, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  banner.position.copy(base).add(new THREE.Vector3(0, 5.0, 0));
  grp.add(banner);
  // a row of bulbs under the banner: white while racing, gold on a win
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  const bulbs = [];
  for (let i = 0; i < 20; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
    b.position.copy(base).add(new THREE.Vector3(-PISTE_HALF + 0.5 + i * ((PISTE_HALF * 2 - 1) / 19), 4.08, 0.05));
    grp.add(b);
    bulbs.push(b);
  }
  // the finish line on the snow
  const line = new THREE.Mesh(new THREE.PlaneGeometry(PISTE_HALF * 2, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(256, 16, (g, w, h) => {
    for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? "#151a2a" : "#f4f4f4";
      g.fillRect((i * w) / 32, (j * h) / 2, w / 32, h / 2);
    }
  }) }));
  line.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
  line.position.copy(base).add(new THREE.Vector3(0, 0.03, 0));
  grp.add(line);
  // the timing board on the right tower: a canvas the page writes to
  const board = document.createElement("canvas");
  board.width = 512;
  board.height = 192;
  const boardTex = new THREE.CanvasTexture(board);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardMesh.position.copy(base).add(new THREE.Vector3(PISTE_HALF - 2.6, 6.6, 0.1));
  grp.add(boardMesh);
  const setBoard = (top, big, col = "#f2c75c") => {
    const g = board.getContext("2d");
    g.fillStyle = "#070a14";
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = "#2f4a94";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 506, 186);
    g.fillStyle = "#b5c6dd";
    g.font = "800 34px sans-serif";
    g.textAlign = "center";
    g.fillText(top, 256, 52);
    g.fillStyle = col;
    g.font = "900 92px sans-serif";
    g.fillText(big, 256, 160);
    boardTex.needsUpdate = true;
  };
  setBoard("CAPTAIN JOULZ", "0:00.0", "#eef2ff");
  grp.userData = { bulbs, bulbMat, setBoard, banner };
  scene.add(grp);
  return grp;
}

// ---------------------------------------------------------------- Captain Joulz on skis
// The figure faces −z (down the hill) with +x to his right. Poses are joint positions in metres from the point between
// the boots; carve leans the whole figure about the skis' line, tuck folds it, the pole push plants and drives.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const POSES = {
  stand: {
    hip: V(0, 0.92, 0.06), chest: V(0, 1.3, -0.08), neck: V(0, 1.47, -0.12), head: V(0, 1.62, -0.15),
    lHip: V(-0.12, 0.9, 0.06), lKnee: V(-0.13, 0.52, -0.14), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.9, 0.06), rKnee: V(0.13, 0.52, -0.14), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.41, -0.06), lEl: V(-0.33, 1.15, -0.2), lHand: V(-0.34, 1.0, -0.42), lBasket: V(-0.48, 0.05, 0.42),
    rSh: V(0.21, 1.41, -0.06), rEl: V(0.33, 1.15, -0.2), rHand: V(0.34, 1.0, -0.42), rBasket: V(0.48, 0.05, 0.42),
  },
  tuck: {
    hip: V(0, 0.64, 0.22), chest: V(0, 0.86, -0.18), neck: V(0, 0.96, -0.36), head: V(0, 1.03, -0.5),
    lHip: V(-0.12, 0.63, 0.22), lKnee: V(-0.13, 0.42, -0.24), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.63, 0.22), rKnee: V(0.13, 0.42, -0.24), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.2, 0.92, -0.26), lEl: V(-0.2, 0.74, -0.44), lHand: V(-0.1, 0.86, -0.62), lBasket: V(-0.32, 0.62, 0.95),
    rSh: V(0.2, 0.92, -0.26), rEl: V(0.2, 0.74, -0.44), rHand: V(0.1, 0.86, -0.62), rBasket: V(0.32, 0.62, 0.95),
  },
  plant: {
    hip: V(0, 0.95, 0.04), chest: V(0, 1.33, -0.14), neck: V(0, 1.48, -0.2), head: V(0, 1.62, -0.25),
    lHip: V(-0.12, 0.93, 0.04), lKnee: V(-0.13, 0.54, -0.12), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.93, 0.04), rKnee: V(0.13, 0.54, -0.12), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.43, -0.12), lEl: V(-0.35, 1.3, -0.4), lHand: V(-0.38, 1.22, -0.68), lBasket: V(-0.42, 0.0, -0.42),
    rSh: V(0.21, 1.43, -0.12), rEl: V(0.35, 1.3, -0.4), rHand: V(0.38, 1.22, -0.68), rBasket: V(0.42, 0.0, -0.42),
  },
  drive: {
    hip: V(0, 0.84, 0.1), chest: V(0, 1.12, -0.24), neck: V(0, 1.24, -0.38), head: V(0, 1.36, -0.48),
    lHip: V(-0.12, 0.83, 0.1), lKnee: V(-0.13, 0.48, -0.16), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.83, 0.1), rKnee: V(0.13, 0.48, -0.16), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.17, -0.26), lEl: V(-0.32, 0.98, 0.02), lHand: V(-0.36, 0.86, 0.36), lBasket: V(-0.46, 0.08, 1.15),
    rSh: V(0.21, 1.17, -0.26), rEl: V(0.32, 0.98, 0.02), rHand: V(0.36, 0.86, 0.36), rBasket: V(0.46, 0.08, 1.15),
  },
};
export const POSE_NAMES = Object.keys(POSES);

export function poseMix(weights) {
  const o = {};
  for (const k of Object.keys(POSES.stand)) o[k] = V(0, 0, 0);
  let tot = 0;
  for (const [name, w] of Object.entries(weights)) tot += w;
  for (const [name, w] of Object.entries(weights)) {
    if (!w) continue;
    for (const k of Object.keys(o)) o[k].addScaledVector(POSES[name][k], w / tot);
  }
  return o;
}

export function buildCaptain() {
  const root = new THREE.Group(); // placed on the snow, turned to the heading
  const body = new THREE.Group(); // leans with the carve
  root.add(body);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0d13, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b55a, metalness: 1, roughness: 0.26, emissive: 0x3a2400, emissiveIntensity: 0.4 });
  const visor = new THREE.MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.2 });
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true);
  const sph = new THREE.SphereGeometry(1, 16, 12);
  const up = V(0, 1, 0);
  const bones = [];
  const bone = (a, b, r, mat = black, pipe = true) => {
    const m = new THREE.Mesh(cyl, mat);
    m.castShadow = true;
    body.add(m);
    const p = pipe ? new THREE.Mesh(cyl, gold) : null;
    if (p) body.add(p);
    const ends = [a, b].map((k) => {
      const s = new THREE.Mesh(sph, mat);
      s.scale.setScalar(r);
      s.castShadow = true;
      body.add(s);
      return [k, s];
    });
    bones.push({ a, b, r, m, p, ends });
  };
  bone("hip", "chest", 0.15, black, false);
  bone("chest", "neck", 0.135, black, false);
  for (const s of ["l", "r"]) {
    bone(s + "Hip", s + "Knee", 0.075);
    bone(s + "Knee", s + "Ank", 0.064);
    bone(s + "Sh", s + "El", 0.056);
    bone(s + "El", s + "Hand", 0.05);
  }
  const knob = (r, mat) => {
    const m = new THREE.Mesh(sph, mat);
    m.scale.setScalar(r);
    m.castShadow = true;
    body.add(m);
    return m;
  };
  const gloves = { l: knob(0.065, gold), r: knob(0.065, gold) };
  const boots = { l: new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.32), gold), r: new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.32), gold) };
  body.add(boots.l, boots.r);
  // poles: a shaft from the glove to the basket
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xc9d3ea, metalness: 0.8, roughness: 0.25 });
  const poles = {};
  for (const s of ["l", "r"]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6), poleMat);
    const basket = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), gold);
    shaft.castShadow = true;
    body.add(shaft, basket);
    poles[s] = { shaft, basket };
  }
  // skis under the boots, tips turned up
  const skiMat = new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.35, metalness: 0.2 });
  const skiTop = new THREE.MeshStandardMaterial({ color: 0xf2c75c, metalness: 0.7, roughness: 0.3, emissive: 0x4a3000, emissiveIntensity: 0.5 });
  const skis = {};
  for (const s of ["l", "r"]) {
    const g = new THREE.Group();
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 1.75), skiMat);
    plank.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.038, 1.6), skiTop);
    const tipm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.22), skiMat);
    tipm.position.set(0, 0.05, -0.95);
    tipm.rotation.x = 0.5;
    g.add(plank, stripe, tipm);
    body.add(g);
    skis[s] = g;
  }
  // helmet, visor, gold crest and the bolt on the back
  const head = new THREE.Group();
  const helmet = new THREE.Mesh(sph, black);
  helmet.scale.set(0.13, 0.135, 0.14);
  helmet.castShadow = true;
  const vz = new THREE.Mesh(new THREE.SphereGeometry(0.134, 24, 10, Math.PI - 0.95, 1.9, 1.15, 0.55), visor);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.133, 0.016, 6, 24, Math.PI), gold);
  crest.rotation.y = Math.PI / 2;
  head.add(helmet, vz, crest);
  body.add(head);
  const boltShape = new THREE.Shape();
  [[0.02, 0.13], [-0.07, -0.01], [-0.005, -0.01], [-0.03, -0.13], [0.07, 0.03], [0.005, 0.03]].forEach(([x, y], i) => (i ? boltShape.lineTo(x, y) : boltShape.moveTo(x, y)));
  const bolt = new THREE.Mesh(new THREE.ShapeGeometry(boltShape), new THREE.MeshBasicMaterial({ color: 0xf6d27a, side: THREE.DoubleSide }));
  body.add(bolt);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 24), gold);
  body.add(belt);

  // the cape: a strip of cloth pinned across the shoulders that streams back and up with speed
  const CW = 0.5;
  const CL = 0.95;
  const capeGeo = new THREE.PlaneGeometry(1, 1, 8, 14);
  const capeMat = new THREE.MeshPhysicalMaterial({ color: 0xf0bd52, emissive: 0x3a2200, metalness: 0.3, roughness: 0.38, sheen: 1, sheenColor: 0xfff0b0, side: THREE.DoubleSide });
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.castShadow = true;
  cape.frustumCulled = false;
  body.add(cape);

  const tmp = V(0, 0, 0);
  const place = (m, a, b, r) => {
    const d = b.clone().sub(a);
    const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(r, len, r);
    m.quaternion.setFromUnitVectors(up, d.normalize());
  };
  root.pose = (J, { lean = 0, speed = 0.6, t = 0, skiSpread = 0.26, skiYaw = 0, plough = 0 } = {}) => {
    body.rotation.z = -lean * 0.42; // lean into the turn about the skis' line
    for (const bn of bones) {
      place(bn.m, J[bn.a], J[bn.b], bn.r);
      if (bn.p) {
        // gold piping down the outside of each limb
        const out = J[bn.a].x < 0 ? -1 : 1;
        place(bn.p, J[bn.a].clone().add(V(out * bn.r * 0.92, 0, 0)), J[bn.b].clone().add(V(out * bn.r * 0.85, 0, 0)), 0.012);
      }
      for (const [k, s] of bn.ends) s.position.copy(J[k]);
    }
    for (const s of ["l", "r"]) {
      gloves[s].position.copy(J[s + "Hand"]);
      boots[s].position.copy(J[s + "Ank"]).add(V(0, -0.02, -0.03));
      const ps = poles[s];
      place(ps.shaft, J[s + "Hand"], J[s + "Basket"], 0.02);
      ps.basket.position.copy(J[s + "Basket"]).lerp(J[s + "Hand"], 0.08);
      ps.basket.rotation.x = Math.PI / 2;
      const sk = skis[s];
      const side = s === "l" ? -1 : 1;
      sk.position.set(side * (skiSpread * 0.5 + plough * 0.5), 0.02, -0.08);
      sk.rotation.set(0, skiYaw + side * plough, 0);
    }
    head.position.copy(J.head);
    head.lookAt(J.head.clone().add(V(0, -0.15, -1)));
    head.rotateY(Math.PI);
    // the bolt and belt on the back
    const back = J.chest.clone().lerp(J.hip, 0.45);
    const fwd = J.neck.clone().sub(J.hip).normalize();
    bolt.position.copy(back).add(V(0, 0, 0.152));
    bolt.quaternion.setFromUnitVectors(V(0, 1, 0), fwd);
    belt.position.copy(J.hip).add(V(0, 0.03, 0));
    belt.quaternion.setFromUnitVectors(V(0, 0, 1), fwd);
    // cape: from the shoulders, back and up with speed, rippling
    const p = capeGeo.attributes.position;
    const uvA = capeGeo.attributes.uv;
    const sh = J.lSh.clone().lerp(J.rSh, 0.5).add(V(0, 0.02, 0.1));
    const lift = clamp(speed, 0, 1);
    const dir = V(0, -1 + lift * 0.86, 0.35 + lift * 1.05).normalize();
    for (let i = 0; i < p.count; i++) {
      const u = uvA.getX(i); // 0..1 across
      const v = 1 - uvA.getY(i); // 0..1 down the cape
      const w = CW * (0.85 + 0.5 * v);
      const ripple = Math.sin(v * 7 - t * 15 + u * 2) * 0.07 * v * (0.3 + lift) + Math.sin(u * 9 + t * 11) * 0.02 * v;
      tmp.copy(sh).add(V((u - 0.5) * w, 0, 0)).addScaledVector(dir, v * CL).add(V(0, ripple, ripple * 0.4 * -lift));
      p.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    p.needsUpdate = true;
    capeGeo.computeVertexNormals();
  };
  root.pose(POSES.stand);
  return root;
}

// ---------------------------------------------------------------- snow spray and speed streaks
export function sprayFx(scene) {
  const N = 160;
  const pts = particles(N, { color: 0xffffff, size: 0.55, opacity: 0.85 });
  scene.add(pts);
  const R2 = rng(9);
  const seeds = Array.from({ length: N }, () => [R2(), R2(), R2(), R2()]);
  // spray(t, origin(t'), amount(t')) — each particle lives 0.5 s, launched from the skis' tails sideways and up
  pts.update = (t, at) => {
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = seeds[i];
      const life = 0.5;
      const born = t - ((a * life + t) % life);
      const age = t - born;
      const src = at(born);
      if (!src || src.k <= 0.02) {
        pts.set(i, 0, -999, 0, 0, 0);
        continue;
      }
      const side = src.side;
      const v = 2.2 + 3.5 * b;
      const x = src.x + side * (v * age * src.k + 0.1) + (c - 0.5) * 0.4;
      const y = src.y + age * (2.4 + d * 1.6) - 6 * age * age + 0.05;
      const z = src.z + age * (1.2 + c * 2.6);
      pts.set(i, x, y, z, 0.18 + age * 1.6, (1 - age / life) * src.k);
    }
    pts.commit();
  };
  return pts;
}

export function streaksFx(scene) {
  const N = 40;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 6);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  scene.add(lines);
  const R3 = rng(31);
  const seeds = Array.from({ length: N }, () => [R3(), R3(), R3()]);
  lines.update = (camera, t, k) => {
    mat.opacity = 0.55 * k;
    const f = V(0, 0, -1).applyQuaternion(camera.quaternion);
    const r = V(1, 0, 0).applyQuaternion(camera.quaternion);
    const u = V(0, 1, 0).applyQuaternion(camera.quaternion);
    for (let i = 0; i < N; i++) {
      const [a, b, c] = seeds[i];
      const side = a < 0.5 ? -1 : 1;
      const phase = (t * 2.2 + c) % 1;
      const d = 9 - phase * 8.5;
      const p0 = camera.position.clone().addScaledVector(f, d).addScaledVector(r, side * (2.2 + b * 2.4) * (d / 6)).addScaledVector(u, (c - 0.6) * 3 * (d / 6));
      const p1 = p0.clone().addScaledVector(f, 1.4 + 1.4 * k);
      pos.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return lines;
}

// Confetti for the win: gold and white flakes bursting from the arch
export function confettiFx(scene) {
  const N = 220;
  const pts = particles(N, { color: 0xf2c75c, size: 0.25, opacity: 1 });
  scene.add(pts);
  const R4 = rng(41);
  const seeds = Array.from({ length: N }, () => [R4(), R4(), R4(), R4()]);
  pts.update = (t, origin) => {
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = seeds[i];
      const age = t;
      if (age <= 0) {
        pts.set(i, 0, -999, 0, 0, 0);
        continue;
      }
      const ang = a * Math.PI * 2;
      const sp = 3 + b * 6;
      const x = origin.x + Math.cos(ang) * sp * Math.min(age, 1.2) * 0.8 + Math.sin(age * 3 + c * 9) * 0.3;
      const y = origin.y + (4 + d * 5) * Math.min(age, 1.4) - 3.2 * age * age * 0.6;
      const z = origin.z + Math.sin(ang) * sp * Math.min(age, 1.2) * 0.5;
      pts.set(i, x, y, z, 0.5 + c * 0.6, clamp(1.6 - age * 0.35, 0, 1));
      if (i % 3 === 0) pts.tint(i, 0xffffff);
    }
    pts.commit();
  };
  return pts;
}
