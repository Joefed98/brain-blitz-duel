// The Downhill gallery's mountain (round 3, golden hour): the piste falling away at the sim's slope (0.3 m a metre),
// groomed corduroy snow that sparkles in the low sun, slalom gates (two poles and a cloth panel a side) and gold flags in
// the sim's sizes (Normal: 5 m gates, 15 m apart, swung 3-7 m off the middle), orange safety netting, rows of
// snow-laden pines and a lit mountain range (both rendered in Blender, blender/downhill_world.py) fading into haze,
// spectators and a lit arch at the finish, and Captain Joulz on skis as a jointed figure (lit suit, gold rim light)
// with poses for carving, tucking and the pole push. Units are metres; s is the distance down the course (z = -s).
import { THREE, canvasTex, loadTex, rng, softDotTex, clamp, lerp, smooth, particles } from "./kit.js";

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


// ---------------------------------------------------------------- round 3: the light
// Golden hour: the sun low on the left (the same direction the Blender renders use, blender/downhill_world.py), a
// cool sky fill, warm haze between the ranges and the forest rows. Floodlights are on for the evening race.
export const SUN_DIR = new THREE.Vector3(-0.967, 0.191, 0.17).normalize();
export const HAZE = 0xc9b6bd;

// Groomed snow: corduroy ridges down the hill (a colour map and a matching normal map, so the low sun rakes them),
// the groomer's 3 m bands, wind-pressed patches and fine grain.
function corduroyMaps(seed) {
  const r = rng(seed);
  const W = 512, H = 512;
  const height = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ridge = 0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * 14 + Math.sin(y / 37) * 0.15);
      height[y * W + x] = ridge * 0.7;
    }
  // grain and a few wind-pressed smears
  for (let i = 0; i < 1200; i++) {
    const x = (r() * W) | 0, y = (r() * H) | 0;
    height[y * W + x] += (r() - 0.5) * 0.4;
  }
  const colour = canvasTex(W, H, (g) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const band = Math.floor((x / W) * 2) % 2 ? 3 : -2;
        const h = height[y * W + x];
        const v = 226 + band + h * 10;
        const i = (y * W + x) * 4;
        img.data[i] = v - 6;
        img.data[i + 1] = v - 1;
        img.data[i + 2] = Math.min(255, v + 12);
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 0; i++) {
      g.fillStyle = `rgba(160,175,215,${0.03 + r() * 0.04})`;
      g.beginPath();
      g.ellipse(r() * W, r() * H, 20 + r() * 60, 8 + r() * 30, r(), 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: [3, 60] });
  const normal = canvasTex(W, H, (g) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const hx = height[y * W + ((x + 1) % W)] - height[y * W + ((x + W - 1) % W)];
        const hy = height[((y + 1) % H) * W + x] - height[((y + H - 1) % H) * W + x];
        const n = new THREE.Vector3(-hx * 2.2, -hy * 2.2, 1).normalize();
        const i = (y * W + x) * 4;
        img.data[i] = (n.x * 0.5 + 0.5) * 255;
        img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
        img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  }, { repeat: [3, 60], srgb: false });
  return { colour, normal };
}

// Snow that sparkles in the low sun: each 4 cm cell has a random ice facet; a facet that mirrors the sun into the
// camera glints (bright enough for the bloom to catch).
export function sparkleSnow(mat, { density = 0.995, power = 5 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSun = { value: SUN_DIR };
    sh.uniforms.uSpark = { value: power };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; uniform vec3 uSun; uniform float uSpark;\nfloat hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }")
      .replace(
        "#include <dithering_fragment>",
        `{
          vec3 cell = floor(vWP * 26.0);
          float a = hh(cell), b = hh(cell + 17.3), c = hh(cell + 41.1);
          float dist = length(cameraPosition - vWP);
          if (a > ${density.toFixed(4)} && dist < 46.0) {
            vec3 fn = normalize(vec3(b - 0.5, 0.55, c - 0.5));
            vec3 V = normalize(cameraPosition - vWP);
            float g = pow(max(dot(reflect(-uSun, fn), V), 0.0), 26.0);
            vec2 f = fract(vWP.xz * 26.0) - 0.5;
            float dotk = smoothstep(0.22, 0.0, length(f));
            gl_FragColor.rgb += vec3(1.0, 0.93, 0.8) * g * dotk * uSpark * (1.0 - dist / 46.0);
          }
        }
        #include <dithering_fragment>`,
      );
  };
  return mat;
}

function netTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,92,40,0.95)";
    g.lineWidth = 2;
    for (let x = -h; x < w + h; x += 16) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + h, h);
      g.moveTo(x + h, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    // the padded top band and the bottom skirt
    g.fillStyle = "#e8401f";
    g.fillRect(0, 0, w, 12);
    g.fillStyle = "#ffffff";
    for (let x = 0; x < w; x += 64) g.fillRect(x + 6, 3, 30, 6);
    g.fillStyle = "rgba(230,60,30,0.85)";
    g.fillRect(0, h - 10, w, 10);
  }, { repeat: [60, 1] });
}

// ---------------------------------------------------------------- the mountain
export function buildMountain(scene, { finishLights = true } = {}) {
  scene.background = new THREE.Color(0x6d86b8);
  scene.fog = new THREE.Fog(HAZE, 60, 260);
  const world = {};

  // sky: deep blue overhead to a warm band behind the range, the low sun's glow at the upper left
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uSunSky: { value: new THREE.Vector3(-0.21, -0.1, -0.97).normalize() }, uDim: { value: 1 } },
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 vD; uniform vec3 uSunSky; uniform float uDim;
        void main(){
          float y = vD.y;
          vec3 hor = vec3(1.0, 0.58, 0.36);
          vec3 mid = vec3(0.42, 0.44, 0.7);
          vec3 top = vec3(0.07, 0.15, 0.38);
          vec3 c = mix(hor, mid, smoothstep(-0.3, -0.12, y));
          c = mix(c, top, smoothstep(-0.12, 0.14, y));
          float d = max(dot(vD, uSunSky), 0.0);
          c += vec3(1.0, 0.6, 0.3) * (pow(d, 12.0) * 0.55 + pow(d, 80.0) * 0.8);
          c = mix(c, vec3(1.0, 0.92, 0.74) * 2.4, smoothstep(0.99935, 0.99965, d));
          gl_FragColor = vec4(c * uDim, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  world.sky = sky;

  // the lit range (rendered in Blender), drawn without fog and carried with the camera
  const ridges = new THREE.Group();
  const rangeTex = loadTex("assets/dh-range.png");
  const dist = 720;
  // the range sits just above where the far piste meets the sky (the slope's 16.7 degrees below level): its foot at
  // 18.5 degrees down, its peaks near level
  const rh = 250;
  const rw = rh * 4;
  const rBase = -Math.tan((18.5 * Math.PI) / 180) * dist;
  const range = new THREE.Mesh(
    new THREE.PlaneGeometry(rw, rh),
    new THREE.MeshBasicMaterial({ map: rangeTex, transparent: true, fog: false, depthWrite: false, color: 0xffffff }),
  );
  range.position.set(0, rBase + rh / 2, -dist);
  range.renderOrder = -9;
  ridges.add(range);
  // a warm haze band where the range meets the forest
  const hazeBand = new THREE.Mesh(
    new THREE.PlaneGeometry(rw * 1.2, 120),
    new THREE.MeshBasicMaterial({
      map: canvasTex(8, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(255,255,255,0)");
        gr.addColorStop(0.55, "rgba(255,255,255,0.85)");
        gr.addColorStop(1, "rgba(255,255,255,1)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }),
      color: HAZE,
      transparent: true,
      fog: false,
      depthWrite: false,
    }),
  );
  hazeBand.position.set(0, rBase + 22, -dist + 2);
  hazeBand.renderOrder = -8;
  ridges.add(hazeBand);
  scene.add(ridges);
  world.ridges = ridges;
  world.range = range;

  // light: the low sun from the left (shadows long to the right), the sky's cool fill, a warm bounce near him
  scene.add(new THREE.HemisphereLight(0x9fb4e8, 0x8a6f68, 0.85));
  const sun = new THREE.DirectionalLight(0xffb27a, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -16;
  sc.right = 16;
  sc.top = 18;
  sc.bottom = -18;
  sc.near = 1;
  sc.far = 120;
  sun.shadow.bias = -0.0025;
  sun.shadow.normalBias = 0.05;
  sun.shadow.intensity = 0.7;
  scene.add(sun, sun.target);
  world.moon = sun; // the page places it each frame (kept name)
  world.sun = sun;
  const warm = new THREE.PointLight(0xffc890, 12, 22, 1.6);
  scene.add(warm);
  world.warm = warm;

  // the ground: off-piste powder (soft drifts), the groomed piste on top with corduroy, both sparkling
  const ground = (w, len, mat, lift) => {
    const geo = new THREE.PlaneGeometry(w, len, 40, 160);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const R = rng(lift < 0 ? 51 : 52);
    const bumps = Array.from({ length: 30 }, () => [R() * 2 - 1, R(), 0.5 + R() * 1.5]);
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) - len / 2 + 60;
      const x = p.getX(i);
      let y = SLOPE * z + lift;
      if (lift < 0 && Math.abs(x) > PISTE_HALF + 0.5) {
        // drifts off the piste, rising a little to the sides
        const far = Math.abs(x) - PISTE_HALF;
        y += Math.min(far, 30) * 0.06 + Math.sin(x * 0.3 + z * 0.05) * 0.35 + Math.sin(z * 0.11 - x * 0.07) * 0.5;
      }
      p.setZ(i, z);
      p.setY(i, y);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const cord = corduroyMaps(6);
  ground(260, FINISH_S + 320, sparkleSnow(new THREE.MeshStandardMaterial({ map: snowTex(false, 5), roughness: 0.82, color: 0xf2f4ff })), -0.02);
  const pisteMat = sparkleSnow(new THREE.MeshStandardMaterial({ map: cord.colour, normalMap: cord.normal, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.8, color: 0xffffff }), { density: 0.994, power: 6 });
  ground(PISTE_HALF * 2 + 1, FINISH_S + 320, pisteMat, 0.0);
  world.pisteMat = pisteMat;

  // faint tracks of earlier skiers on the piste, long S-bends (decals)
  const oldTrack = new THREE.MeshBasicMaterial({ color: 0x8796bf, transparent: true, opacity: 0.18, depthWrite: false });
  const R0 = rng(71);
  for (let k = 0; k < 7; k++) {
    const x0 = (R0() * 2 - 1) * 6, amp = 1 + R0() * 3, per = 18 + R0() * 16, ph = R0() * 6;
    const pts = [];
    for (let s = -20; s < FINISH_S + 20; s += 1) pts.push([x0 + Math.sin(s / per + ph) * amp, s]);
    for (const off of [-0.13, 0.13]) scene.add(ribbon(pts, off, 0.07, oldTrack, 0.015));
  }

  // floodlights on poles (on for the evening race), their warm pools on the snow
  const poolMat = new THREE.MeshBasicMaterial({ map: softDotTex(), color: 0xffc77a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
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
      glow.scale.set(4, 4, 1);
      glow.position.copy(head.position);
      scene.add(glow);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), poolMat.clone());
      pool.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
      pool.position.copy(P(x - side * 6.5, s + (side > 0 ? 17 : 0), 0.04));
      scene.add(pool);
      world.lamps.push({ s: s + (side > 0 ? 17 : 0), head, glow, pool });
    }
  }

  // safety netting along each edge: orange A-net on poles with a padded top band, sagging a little between poles
  const nMat = new THREE.MeshStandardMaterial({ map: netTex(), transparent: true, side: THREE.DoubleSide, alphaTest: 0.08, roughness: 0.8 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0xd9dde8, roughness: 0.4, metalness: 0.5 });
  const NH = 2.1;
  for (const side of [-1, 1]) {
    const len = FINISH_S + 120;
    const geo = new THREE.PlaneGeometry(len, NH, 480, 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i) + len / 2 - 40;
      const hgt = p.getY(i) + NH / 2;
      const ph = ((s % 6) + 6) % 6;
      const sag = Math.sin((ph / 6) * Math.PI) * 0.12 * (hgt / NH);
      const v = P(side * (PISTE_HALF + 0.6 + sag), s, hgt - sag * 0.6);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, nMat);
    m.castShadow = false; // the mesh would print a dotted lattice right across the piste under the low sun
    scene.add(m);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, NH + 0.2, 6), postMat, Math.ceil(len / 6));
    const d = new THREE.Object3D();
    let n = 0;
    for (let s = -40; s < FINISH_S + 80; s += 6) {
      d.position.copy(P(side * (PISTE_HALF + 0.6), s, (NH + 0.2) / 2));
      d.updateMatrix();
      posts.setMatrixAt(n++, d.matrix);
    }
    posts.count = n;
    posts.castShadow = false; // a post every 6 m would stripe the piste under the low sun
    scene.add(posts);
  }

  // forest: rows of snow-laden pines (Blender sprites) close along the netting, thinning and hazing out up the sides
  // and down the valley; each a camera-facing card on the slope
  const RT = rng(77);
  const pineTex = [0, 1, 2, 3].map((i) => loadTex(`assets/dh-pine-${i}.png`));
  const spots = [[], [], [], []];
  const addTree = (x, s, k) => spots[(RT() * 4) | 0].push([x, s, k]);
  for (let s = -40; s < FINISH_S + 300; s += 1.15) {
    for (const side of [-1, 1]) {
      if (RT() < 0.18) continue;
      addTree(side * (PISTE_HALF + 3.0 + RT() * 3.5), s + RT(), 0.85 + RT() * 0.5);
      if (RT() < 0.8) addTree(side * (PISTE_HALF + 7 + Math.pow(RT(), 1.3) * 60), s + RT() * 1.2, 0.8 + RT() * 0.7);
      if (RT() < 0.6) addTree(side * (PISTE_HALF + 30 + RT() * 90), s + RT() * 1.2, 0.9 + RT() * 0.8);
    }
  }
  // the valley below the finish: the forest the course runs down into
  for (let i = 0; i < 1400; i++) addTree((RT() * 2 - 1) * 140, FINISH_S + 40 + RT() * 260, 0.9 + RT() * 0.8);
  const card = new THREE.PlaneGeometry(5.2, 10.4);
  card.translate(0, 5.0, 0);
  const dd = new THREE.Object3D();
  world.pines = [];
  spots.forEach((list, ti) => {
    const mat = new THREE.MeshStandardMaterial({ map: pineTex[ti], alphaTest: 0.45, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x000000 });
    mat.onBeforeCompile = (sh) => {
      // the sprite carries its own Blender lighting: take it as it is, the scene light only warms it a little
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <opaque_fragment>",
        "outgoingLight = diffuseColor.rgb * 0.92 + outgoingLight * 0.25;\n#include <opaque_fragment>",
      );
    };
    const im = new THREE.InstancedMesh(card, mat, list.length);
    list.forEach(([x, s, k], i) => {
      const lift = Math.abs(x) > PISTE_HALF + 0.5 ? Math.min(Math.abs(x) - PISTE_HALF, 30) * 0.06 : 0;
      dd.position.copy(P(x, s, lift - 0.3));
      dd.scale.set(k * (RT() < 0.5 ? -1 : 1), k, k);
      dd.rotation.set(0, 0, 0);
      dd.updateMatrix();
      im.setMatrixAt(i, dd.matrix);
    });
    im.castShadow = false; // flat cards cast edge-on slivers under a side sun, so the trees cast none
    im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: pineTex[ti], alphaTest: 0.45 });
    scene.add(im);
    world.pines.push(im);
  });

  world.gates = GATE_LIST.map((g) => buildGate(scene, g));
  world.golds = GOLD_LIST.map((f) => buildGoldFlag(scene, f));
  world.finish = buildFinish(scene, finishLights);
  world.crowd = buildCrowd(scene);
  return world;
}

// A flat ribbon on the snow along points [x, s] (left/right of the line by off), for ski tracks.
export function ribbon(pts, off, w, mat, lift = 0.02) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(pts.length * 6);
  const idx = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, s] = pts[i];
    const [x2, s2] = pts[Math.min(pts.length - 1, i + 1)];
    const [x0, s0] = pts[Math.max(0, i - 1)];
    const dx = x2 - x0, ds = s2 - s0 || 1;
    const L = Math.hypot(dx, ds);
    const nx = ds / L;
    const a = P(x + nx * (off - w / 2), s, lift);
    const b = P(x + nx * (off + w / 2), s, lift);
    pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    if (i < pts.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

// Fresh ski tracks behind him: two grooves (a dark carved line with a lit lip), rebuilt each frame from his path.
export function skiTracks(scene) {
  const groove = new THREE.MeshBasicMaterial({ color: 0x7486b8, transparent: true, opacity: 0.55, depthWrite: false });
  const lip = new THREE.MeshBasicMaterial({ color: 0xffe9cf, transparent: true, opacity: 0.55, depthWrite: false });
  let meshes = [];
  return {
    update(pts) {
      for (const m of meshes) {
        scene.remove(m);
        m.geometry.dispose();
      }
      meshes = [];
      if (pts.length < 2) return;
      for (const off of [-0.13, 0.13]) {
        meshes.push(ribbon(pts, off, 0.075, groove, 0.022), ribbon(pts, off - 0.06, 0.03, lip, 0.024));
      }
      for (const m of meshes) scene.add(m);
    },
  };
}

// Spectators near the finish: rows behind the netting on both sides, in winter jackets and hats, some with flags
function buildCrowd(scene) {
  const R = rng(88);
  const body = new THREE.CapsuleGeometry(0.24, 0.62, 4, 8);
  const headG = new THREE.SphereGeometry(0.15, 10, 8);
  const hatG = new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const N = 300; // round 5: the crowd carries on down the run-out past the arch
  const jackets = [0xd8314c, 0x2f6fe0, 0xf2c75c, 0x1f2433, 0xf4f4f4, 0x22a06b, 0xff7a1a, 0x7b4ad8];
  const mats = { body: new THREE.MeshStandardMaterial({ roughness: 0.7 }), head: new THREE.MeshStandardMaterial({ color: 0xe6b99a, roughness: 0.6 }), hat: new THREE.MeshStandardMaterial({ roughness: 0.8 }) };
  const ib = new THREE.InstancedMesh(body, mats.body, N);
  const ih = new THREE.InstancedMesh(headG, mats.head, N);
  const it = new THREE.InstancedMesh(hatG, mats.hat, N);
  const d = new THREE.Object3D();
  const col = new THREE.Color();
  const flags = new THREE.Group();
  let n = 0;
  for (let s = FINISH_S - 46; s < FINISH_S + 34 && n < N; s += 0.62) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3 && n < N; row++) {
        if (R() < 0.3) continue;
        const x = side * (PISTE_HALF + 1.3 + row * 0.85 + R() * 0.3);
        const lift = row * 0.45;
        const h = 0.92 + R() * 0.18;
        const base = P(x, s + R() * 0.4, lift);
        d.position.copy(base).add(new THREE.Vector3(0, 0.55 * h, 0));
        d.scale.set(1, h, 1);
        d.rotation.set(0, side * 0.5 + (R() - 0.5) * 0.6, 0);
        d.updateMatrix();
        ib.setMatrixAt(n, d.matrix);
        ib.setColorAt(n, col.setHex(jackets[(R() * jackets.length) | 0]));
        d.position.copy(base).add(new THREE.Vector3(0, 1.22 * h, 0));
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        ih.setMatrixAt(n, d.matrix);
        d.position.y += 0.03;
        d.updateMatrix();
        it.setMatrixAt(n, d.matrix);
        it.setColorAt(n, col.setHex(jackets[(R() * jackets.length) | 0]));
        if (R() < 0.12) {
          const f = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: [0xd8314c, 0xf2c75c, 0x2f6fe0][(R() * 3) | 0], side: THREE.DoubleSide }));
          f.position.copy(base).add(new THREE.Vector3(side * -0.3, 2.0 * h, 0));
          f.rotation.y = Math.PI / 2 + (R() - 0.5);
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 4), mats.head);
          st.position.copy(base).add(new THREE.Vector3(side * -0.3 - 0.35 * Math.cos(f.rotation.y), 1.75 * h, 0));
          flags.add(f, st);
        }
        n++;
      }
    }
  }
  ib.count = ih.count = it.count = n;
  ib.castShadow = true;
  scene.add(ib, ih, it, flags);
  return { ib, flags };
}

function buildGate(scene, g) {
  // a proper slalom gate: on each side a pair of poles with a cloth panel stretched between them, the gate's number
  // printed on it, the inner pole the turning pole
  const grp = new THREE.Group();
  const col = g.colour === "red" ? 0xe5303f : 0x2563eb;
  const poleMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.1 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fb, roughness: 0.4 });
  const tex = numberTex(g.i + 1, g.colour);
  const panelMat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.75, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 });
  for (const side of [-1, 1]) {
    const inner = g.x + (side * GATE_W) / 2;
    const outer = inner + side * 0.78;
    for (const x of [inner, outer]) {
      const base = P(x, g.s);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 1.85, 8), poleMat);
      pole.position.copy(base).add(new THREE.Vector3(0, 0.92, 0));
      pole.castShadow = true;
      grp.add(pole);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8), whiteMat);
      tip.position.copy(base).add(new THREE.Vector3(0, 1.75, 0));
      grp.add(tip);
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8), whiteMat);
      hinge.position.copy(base).add(new THREE.Vector3(0, 0.06, 0));
      grp.add(hinge);
    }
    // the panel: cloth between the poles with a small billow
    const pg = new THREE.PlaneGeometry(0.74, 0.62, 8, 4);
    const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const u = pp.getX(i) / 0.74 + 0.5;
      pp.setZ(i, Math.sin(u * Math.PI) * 0.06 * (0.6 + 0.4 * Math.sin(g.i + u * 3)));
    }
    pg.computeVertexNormals();
    const panel = new THREE.Mesh(pg, panelMat);
    panel.position.copy(P((inner + outer) / 2, g.s, 1.38));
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
  // the lit finish arch: a tall black arch with a gold LED strip along its face, the chequered FINISH banner and
  // its row of bulbs across the middle (where they were), the timing board hung above, a warm glow on the snow
  const grp = new THREE.Group();
  const base = P(0, FINISH_S);
  const AH = 9.2;
  const AW = PISTE_HALF + 0.5;
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI * (i / 24);
      return base.clone().add(new THREE.Vector3(-Math.cos(a) * AW, Math.sin(a) * AH, 0));
    }),
  );
  const archMat = new THREE.MeshStandardMaterial({ color: 0x141a2c, roughness: 0.35, metalness: 0.5 });
  const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.55, 14, false), archMat);
  arch.castShadow = true;
  grp.add(arch);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const led = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.09, 8, false), ledMat);
  led.position.z += 0.5;
  grp.add(led);
  const led2 = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.06, 8, false), ledMat);
  led2.position.z -= 0.5;
  grp.add(led2);
  // glow sprites along the strip
  const glowMat = new THREE.SpriteMaterial({ map: softDotTex(), color: 0xffc560, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 });
  for (let i = 0; i <= 16; i++) {
    const sp = new THREE.Sprite(glowMat);
    sp.position.copy(curve.getPoint(i / 16)).add(new THREE.Vector3(0, 0, 0.6));
    sp.scale.set(2.4, 2.4, 1);
    grp.add(sp);
  }
  // feet: weighted blocks with the gold band
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.5), archMat);
    foot.position.copy(base).add(new THREE.Vector3(side * AW, 0.35, 0));
    grp.add(foot);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 1.52), ledMat);
    band.position.copy(base).add(new THREE.Vector3(side * AW, 0.62, 0));
    grp.add(band);
  }
  const bannerTex = chequer();
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(PISTE_HALF * 2 - 0.2, 1.6), new THREE.MeshStandardMaterial({ map: bannerTex, emissive: 0xffffff, emissiveMap: bannerTex, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  banner.position.copy(base).add(new THREE.Vector3(0, 5.0, 0));
  grp.add(banner);
  // round 5: the same banner facing down the hill, so it reads the right way round from below the arch
  banner.material.side = THREE.FrontSide;
  const bannerBack = banner.clone();
  bannerBack.rotation.y = Math.PI;
  bannerBack.position.z -= 0.04;
  grp.add(bannerBack);
  // cables from the arch to the banner's corners
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x0b0e18 });
  for (const side of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.6, 4), cableMat);
    c.position.copy(base).add(new THREE.Vector3(side * (PISTE_HALF - 1.6), 7.0, 0));
    grp.add(c);
  }
  // a row of bulbs under the banner: white while racing, gold on a win
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  const bulbs = [];
  for (let i = 0; i < 20; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
    b.position.copy(base).add(new THREE.Vector3(-PISTE_HALF + 0.9 + i * ((PISTE_HALF * 2 - 1.8) / 19), 4.08, 0.05));
    grp.add(b);
    bulbs.push(b);
  }
  // the finish line on the snow and the warm pool of light under the arch
  const line = new THREE.Mesh(new THREE.PlaneGeometry(PISTE_HALF * 2, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(256, 16, (g, w, h) => {
    for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? "#151a2a" : "#f4f4f4";
      g.fillRect((i * w) / 32, (j * h) / 2, w / 32, h / 2);
    }
  }) }));
  line.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
  line.position.copy(base).add(new THREE.Vector3(0, 0.03, 0));
  grp.add(line);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(PISTE_HALF * 2.4, 12), new THREE.MeshBasicMaterial({ map: softDotTex(), color: 0xffb860, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
  pool.position.copy(base).add(new THREE.Vector3(0, 0.05, 0));
  grp.add(pool);
  const archLight = new THREE.PointLight(0xffc070, lights ? 40 : 0, 26, 1.5);
  archLight.position.copy(base).add(new THREE.Vector3(0, 6, 1));
  grp.add(archLight);
  // the timing board hung from the arch above the banner: a canvas the page writes to
  const board = document.createElement("canvas");
  board.width = 512;
  board.height = 192;
  const boardTex = new THREE.CanvasTexture(board);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardMesh.position.copy(base).add(new THREE.Vector3(0, 7.0, 0.1));
  grp.add(boardMesh);
  const boardBack = boardMesh.clone();
  boardBack.rotation.y = Math.PI;
  boardBack.position.z = boardMesh.position.z - 0.2;
  grp.add(boardBack);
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
  grp.userData = { bulbs, bulbMat, setBoard, banner, ledMat, glowMat, archLight, pool };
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
  // round 5: the win, both arms up in a V with the poles raised
  victory: {
    hip: V(0, 0.94, 0.04), chest: V(0, 1.33, -0.02), neck: V(0, 1.5, -0.03), head: V(0, 1.66, -0.02),
    lHip: V(-0.12, 0.92, 0.04), lKnee: V(-0.14, 0.53, -0.1), lAnk: V(-0.13, 0.12, 0),
    rHip: V(0.12, 0.92, 0.04), rKnee: V(0.14, 0.53, -0.1), rAnk: V(0.13, 0.12, 0),
    lSh: V(-0.21, 1.43, -0.02), lEl: V(-0.4, 1.68, -0.04), lHand: V(-0.56, 1.95, -0.05), lBasket: V(-1.0, 3.02, 0.1),
    rSh: V(0.21, 1.43, -0.02), rEl: V(0.4, 1.68, -0.04), rHand: V(0.56, 1.95, -0.05), rBasket: V(1.0, 3.02, 0.1),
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

// The gold rim light on his suit: a fresnel edge glow in gold, strongest where the surface turns away from the camera
// (his outline), so he reads cleanly against the snow in any light.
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

export function buildCaptain() {
  const root = new THREE.Group(); // placed on the snow, turned to the heading
  const body = new THREE.Group(); // leans with the carve
  root.add(body);
  const black = rimLight(new THREE.MeshPhysicalMaterial({ color: 0x10131c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.6, sheenColor: 0x6a7aa8 }), 0xffc45a, 2.6);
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
  const capeMat = rimLight(new THREE.MeshPhysicalMaterial({ color: 0xf0bd52, emissive: 0x3a2200, metalness: 0.3, roughness: 0.38, sheen: 1, sheenColor: 0xfff0b0, side: THREE.DoubleSide }), 0xffd27a, 1.2);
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
export function sprayFx(scene, { count = 220, seed = 9 } = {}) {
  const N = count;
  // warm-white: the spray catches the low sun
  const pts = particles(N, { color: 0xfff0dc, size: 0.6, opacity: 0.9 });
  scene.add(pts);
  const R2 = rng(seed);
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
