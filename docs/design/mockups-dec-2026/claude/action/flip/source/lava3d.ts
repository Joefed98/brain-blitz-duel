/**
 * Roofbound's lava cave, the round 2 mockup's frame (Dec 2026): drawn by the repo's own three.js engine (createHost,
 * projection.ts's camera, the .glb loader) from the Blender models of lava.py, along a course the built game deals
 * (mid-play.json). A picture, not game code: nothing in src/ reads it.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight, DoubleSide, Fog, FrontSide, Group, HalfFloatType, HemisphereLight,
  LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NoToneMapping, OrthographicCamera, PlaneGeometry, PMREMGenerator, PointLight,
  RepeatWrapping, Scene, ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderTarget, type Material, type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createHost } from "@/lib/three/host";
import { loadProps, type PropSet } from "@/lib/three/loader";
import { cameraMatrices, type Vec3 } from "@/lib/three/projection";

const H = 2.8, LEN = 11, TICK = ((9 / 60) * 0.5 * H) / 1.6;
/** A dealt stretch, in ticks from the runner: the wall (0 floor, 1 right, 2 ceiling, 3 left) and its kind, as flipCave.ts has them. */
interface Span { w: number; a: number; b: number; k: number; gold?: boolean; broken?: boolean }
export interface Shot {
  w: number; h: number; ratio: number;
  captain: string;
  course: { haz: Span[]; patches: Span[] };
  camUp: number; camBack: number; centre: number; fov: number; scale: number;
  streak: number;
  /** The wall he last ran on. */
  from: number;
}

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const glowTex = () => canvasTex(256, 256, (x) => {
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.55)"); g.addColorStop(0.6, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
});

/** A painted colour that also gives off some of its own light. */
const lit = (m: MeshStandardMaterial, own: number) => {
  m.onBeforeCompile = (g) => { g.fragmentShader = g.fragmentShader.replace("#include <emissivemap_fragment>", `totalEmissiveRadiance += vColor.rgb * ${own.toFixed(2)};`); };
  m.customProgramCacheKey = () => `lit${own}`;
  return m;
};

/** The 2D master's own drawing, live: its three tones a material, a crisp shadow, a hard glint, a rim light (cel.py). */
const cel = (sh: string, ba: string, li: string, o: { rim?: number; glint?: number; hi?: number; two?: boolean; sky?: boolean } = {}) => {
  const m = new MeshLambertMaterial({ color: "#ffffff", side: o.two ? DoubleSide : FrontSide, toneMapped: false, fog: false });
  m.onBeforeCompile = (g) => {
    Object.assign(g.uniforms, { cS: { value: new Color(sh) }, cB: { value: new Color(ba) }, cL: { value: new Color(li) } });
    g.fragmentShader = "uniform vec3 cS, cB, cL;\n" + g.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 L = normalize(vec3(-0.60, 0.66, 0.46)), V = normalize(vViewPosition);
      float d = dot(normal, L), s = 1.0;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow q = directionalLightShadows[0];
        s = receiveShadow ? smoothstep(0.35, 0.65, getShadow(directionalShadowMap[0], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[0])) : 1.0;
      #endif
      float lit = smoothstep(0.10, 0.15, d) * s;
      vec3 c = mix(cS, cB, lit) * (0.86 + 0.18 * clamp(d, -0.4, 1.0) + 0.03 * normal.y);
      c = mix(c, cL, smoothstep(${(o.hi ?? 0.84).toFixed(2)}, ${((o.hi ?? 0.84) + 0.025).toFixed(3)}, d) * s * 0.9);
      ${o.sky ? "c = mix(c, vec3(0.10, 0.26, 0.72), smoothstep(-0.25, -0.75, normal.y) * 0.6);" : ""}
      float gl = dot(normal, normalize(L + V));
      c = mix(c, vec3(1.0, 0.95, 0.88), smoothstep(0.984, 0.990, gl) * s * ${(o.glint ?? 0).toFixed(2)});
      float rf = 1.0 - clamp(dot(V, normal), 0.0, 1.0);
      // the cave on him: a hot edge from the rivers on both sides, the shade warmed from below
      c = mix(c, c * vec3(1.05, 0.72, 0.62) + vec3(0.10, 0.018, 0.0), smoothstep(0.1, -0.7, normal.y) * 0.75);
      c = mix(c, vec3(1.0, 0.36, 0.07), smoothstep(0.62, 0.74, rf) * smoothstep(0.15, 0.55, abs(normal.x) - normal.y * 0.35) * ${(o.rim ?? 0.6).toFixed(2)});
      outgoingLight = c;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return m;
};
const CAP: Record<string, () => Material> = {
  navy: () => cel("#0D1840", "#1C3478", "#3259B4"),
  steel: () => cel("#1D3678", "#3560B8", "#6FA0EE", { glint: 0.6 }),
  shell: () => cel("#0D1840", "#1C3478", "#3A66C6", { glint: 0.95, hi: 0.86, sky: true }),
  gold: () => cel("#D07F12", "#FFBE2E", "#FFE58C", { glint: 0.8, rim: 0.4 }),
  cape: () => cel("#CF7510", "#FFB521", "#FFD560", { rim: 0, two: true, hi: 0.95 }),
  capein: () => cel("#93430A", "#C9690F", "#EC9422", { rim: 0, two: true, hi: 0.97 }),
  emblem: () => cel("#0F1B47", "#1C3580", "#2E54B4", { rim: 0, two: true, hi: 0.97 }),
  visor: () => new MeshBasicMaterial({ color: "#2BE4FF", toneMapped: false }),
  dark: () => cel("#0A1230", "#152350", "#2A3F7C"),
};
const PARTS: [string, string][] = [["suit", "navy"], ["captrim", "gold"], ["cap", "steel"], ["knee", "steel"], ["helmet", "shell"], ["earlight", "visor"], ["visor", "visor"], ["sole", "dark"], ["capebolt", "emblem"], ["capein", "capein"], ["cape", "cape"], ["collar", "cape"]];
const partMat = (n: string) => (n.startsWith("cape") || !n.startsWith("cap") ? PARTS.find(([p]) => n.startsWith(p) && !(p === "cap" && n.startsWith("cape")))?.[1] : n.startsWith("captrim") ? "gold" : "steel") ?? "gold";

/** Molten rock: slow folds of bright melt between darker skins, drawn out along the flow. */
function lavaTexture() {
  const W = 512, hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const noise = (x: number, y: number, p: number) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a: number) => ((a % p) + p) % p;
    return (hash(m(i), m(j)) * (1 - u) + hash(m(i + 1), m(j)) * u) * (1 - v) + (hash(m(i), m(j + 1)) * (1 - u) + hash(m(i + 1), m(j + 1)) * u) * v;
  };
  const fbm = (x: number, y: number, p: number) => 0.52 * noise(x, y, p) + 0.27 * noise(2 * x, 2 * y, 2 * p) + 0.14 * noise(4 * x, 4 * y, 4 * p) + 0.07 * noise(8 * x, 8 * y, 8 * p);
  const stops: [number, number[]][] = [[0, [96, 12, 4]], [0.30, [190, 30, 4]], [0.52, [255, 84, 8]], [0.74, [255, 158, 30]], [0.90, [255, 222, 110]], [1, [255, 250, 205]]];
  const px = new Uint8Array(W * W * 4);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = (i / W) * 6, y = (j / W) * 6, a = fbm(x, y, 6), b = fbm(x + 2.7 + 1.6 * a, y + 5.1 + 1.6 * a, 6);
    const v = Math.min(1, Math.max(0, 1 - Math.abs(2 * b - 1) * 1.9)) * 0.72 + a * 0.36;
    let k = 0;
    while (k < stops.length - 2 && v > stops[k + 1]![0]) k++;
    const [t0, c0] = stops[k]!, [t1, c1] = stops[k + 1]!, t = Math.min(1, Math.max(0, (v - t0) / (t1 - t0)));
    px.set([0, 1, 2].map((q) => c0[q]! + (c1[q]! - c0[q]!) * t).concat(255), (j * W + i) * 4);
  }
  const t = new DataTexture(px, W, W);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const sideTurn = (side: number) => new Matrix4().makeRotationZ((side * Math.PI) / 2);
const sideMatrix = (side: number, z: number) => sideTurn(side).multiply(new Matrix4().makeTranslation(0, -H, z));

export async function shoot(canvas: HTMLCanvasElement, s: Shot, base: string): Promise<void> {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => {})!;
  const { scene, renderer, camera } = host;
  const cave: PropSet = await loadProps(`${base}/lava.glb`);
  const cap: PropSet = await loadProps(`${base}/captain-${s.captain}.glb`);
  const glow = glowTex();
  const AIR = new Color("#7A2608");
  scene.background = AIR;
  scene.fog = new Fog(AIR, 13, 66);
  renderer.toneMappingExposure = 1.0;

  // Light: the lava's, from the rivers and the far chamber; a cool, dim key from behind so the rock keeps its shape.
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  scene.add(new HemisphereLight("#8C9CC8", "#C8703A", 0.75));
  const key = new DirectionalLight("#E4E8FF", 2.1);
  key.position.set(-5, 11, 13);
  key.target.position.set(0, -1, -6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.1, far: 60 });
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const deep = new DirectionalLight("#FF9A50", 0.9); // the far chamber's glow, along the run towards us
  deep.position.set(0, 0.5, -20);
  scene.add(deep);
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) {
    const l = new PointLight("#FF7A2A", i === 0 ? 7 : 10, 8, 1.8);
    l.position.set(sx * (H - 0.40), -H + 0.55, 1.6 - i * 5.2);
    scene.add(l);
  }

  const rock = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, envMapIntensity: 0.8 });
  const flat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.80, flatShading: true });
  // Basalt lit from inside: along wandering veins the joints between the blocks run with lava.
  const veined = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, envMapIntensity: 0.8 });
  veined.onBeforeCompile = (g) => {
    g.vertexShader = "varying vec3 vL;\n" + g.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;");
    g.fragmentShader = "varying vec3 vL;\n" + g.fragmentShader.replace("#include <emissivemap_fragment>", `
      float vein = min(abs(vL.x - 1.3 * sin(vL.z * 0.5712 * 2.0 + 0.8)), abs(vL.x + 0.9 - 1.5 * sin(vL.z * 0.5712 + 2.2)));
      float hot = smoothstep(0.20, -0.02, vL.y) * smoothstep(0.62, 0.10, vein);
      totalEmissiveRadiance += mix(vec3(0.85, 0.10, 0.01), vec3(1.6, 0.78, 0.16), smoothstep(0.35, 0.95, hot)) * hot * 1.5;`);
  };
  veined.customProgramCacheKey = () => "veined";
  const mats: Record<number, Material> = {
    1: lit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2, flatShading: true }), 0.62),
    2: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.12),
    3: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 0.10),
  };
  const spikeMat = lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.1, envMapIntensity: 1.6, side: DoubleSide }), 0.70);
  const sillMat = lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 0.45);
  const goldMat = lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.55, envMapIntensity: 2.6 }), 0.50);
  const kerbMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const clusterMat = lit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2, flatShading: true }), 0.55);
  const lava = lavaTexture();
  const melt = (rx: number, ry: number, k = 1) => {
    const t = lava.clone();
    t.repeat.set(rx, ry);
    t.offset.set(rx * 0.37, ry * 0.21);
    t.needsUpdate = true;
    return new MeshBasicMaterial({ map: t, color: new Color(k, k, k), toneMapped: false });
  };

  const put = (name: string, mat: Material, m: Matrix4, cast = false): Mesh => {
    const p = cave.get(name);
    if (!p) throw new Error(`no ${name}`);
    const mesh = new Mesh(p.geometry, mat);
    mesh.applyMatrix4(m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const halo = (p: Vector3, w: number, h: number, col: string, op: number) => {
    const sp = new Sprite(new SpriteMaterial({ map: glow, color: col, blending: AdditiveBlending, transparent: true, opacity: op, depthWrite: false, fog: false }));
    sp.position.copy(p);
    sp.scale.set(w, h, 1);
    scene.add(sp);
  };

  // The cave: a causeway of slabs over a lake of lava, walls and roof of basalt lit from inside its cracks.
  const lake = new Mesh(new PlaneGeometry(2 * H + 0.4, 90), melt(1.7, 24, 1.25));
  lake.geometry.rotateX(-Math.PI / 2);
  lake.position.set(0, -H - 0.17, -38);
  scene.add(lake);
  for (const side of [1, 2, 3]) {
    const back = new Mesh(new PlaneGeometry(2 * H, 90), melt(1.7, 24, side === 2 ? 0.55 : 0.9));
    back.geometry.rotateX(-Math.PI / 2);
    back.applyMatrix4(sideTurn(side).multiply(new Matrix4().makeTranslation(0, -H - 0.13, -38)));
    scene.add(back);
  }
  const turned = new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -LEN);
  for (let i = 0; i < 7; i++) {
    const z = LEN - 1.5 - i * LEN, f = i % 2 ? turned : new Matrix4();
    put("floor", rock, sideMatrix(0, z).multiply(f));
    put(i % 2 ? "wallB" : "wallA", veined, sideMatrix(1, z).multiply(f));
    put(i % 2 ? "wallA" : "wallB", veined, sideMatrix(3, z).multiply(f));
    put("roof", veined, sideMatrix(2, z).multiply(f));
    // boulders: low banks in the rivers at the foot of each wall, great blocks where the walls meet the roof
    const corner = (sx: number, sy: number) => new Matrix4().makeTranslation(sx * (H + 0.05), sy * (H + 0.05), z).multiply(new Matrix4().makeScale(-sx, -sy, 1));
    put("bank", flat, corner(1, -1)).material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: DoubleSide });
    put("bank", flat, corner(-1, -1)).material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: DoubleSide });
    put("crown", flat, corner(1, 1)).material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: DoubleSide });
    put("crown", flat, corner(-1, 1)).material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: DoubleSide });
  }
  // the rivers' own light on the air above them
  for (let i = 0; i < 16; i++) for (const sx of [-1, 1]) halo(new Vector3(sx * (H - 0.42), -H + 0.10, 2.5 - i * 2.4), 2.2, 1.2, "#FF6A1A", 0.13);

  // The course, as dealt.
  for (const h of s.course.haz) {
    const z = -h.a * TICK, L = (h.b - h.a) * TICK;
    if (h.k) {
      const pl = new Mesh(new PlaneGeometry(2 * H - 0.3, L), melt(1.5, L / 3.6, 1.55));
      pl.geometry.rotateX(-Math.PI / 2);
      pl.applyMatrix4(sideMatrix(h.w, 0).multiply(new Matrix4().makeTranslation(0, 0.10, z - L / 2)));
      scene.add(pl);
      const l = new PointLight("#FF7A2A", 22, 8, 1.7);
      l.position.set(0, -H + 1.1, z - L / 2).applyMatrix4(sideTurn(h.w));
      scene.add(l);
      halo(new Vector3(0, -H + 0.3, z - 0.4).applyMatrix4(sideTurn(h.w)), 7.5, 2.4, "#FF6A1E", 0.22);
      continue;
    }
    const rows = Math.max(2, Math.round(L / 0.56));
    const m = sideMatrix(h.w, z);
    put(`spikes${rows}`, spikeMat, m.clone().multiply(new Matrix4().makeTranslation(0, 0.10, 0)), true);
    put(`sill_spikes${rows}`, sillMat, m.clone().multiply(new Matrix4().makeTranslation(0, 0.10, 0)), true);
    for (let q = 0; q < rows; q += 3) halo(new Vector3(0, -H + 0.35, z - 0.1 - q * 0.56).applyMatrix4(sideTurn(h.w)), h.w % 2 ? 2.2 : 6, h.w % 2 ? 6 : 2.2, "#FF4A14", 0.05);
  }
  s.course.patches.forEach((p, i) => {
    const m = sideMatrix(p.w, -p.a * TICK).multiply(new Matrix4().makeTranslation(0, 0.12, 0));
    const L = (p.b - p.a) * TICK;
    const bed = new Mesh(new PlaneGeometry(2 * H - 0.35, L - 0.1), p.k === 3 ? melt(1.4, L / 4, 0.8) : new MeshStandardMaterial({ color: p.gold ? "#6A3A00" : p.k === 1 ? "#06206A" : "#1E1718", roughness: 1 }));
    bed.geometry.rotateX(-Math.PI / 2);
    bed.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, 0.06, -L / 2)));
    scene.add(bed);
    put(`patch${i}`, p.gold ? goldMat : mats[p.k]!, m);
    if (p.gold) for (const [k, o] of [[4.6, 0.55], [2.2, 0.6]] as const) halo(new Vector3(0, -H + 0.7, -((p.a + p.b) / 2) * TICK).applyMatrix4(sideTurn(p.w)), k * 0.6, k, "#FFC02E", o);
    put(`kerb${i}`, p.gold ? goldMat : kerbMat, m, true);
    if (p.k === 1) {
      const l = new PointLight(p.gold ? "#FFC24A" : "#3FA8FF", p.gold ? 34 : 14, 7, 1.6);
      l.position.set(0, -H + 1.2, -((p.a + p.b) / 2) * TICK).applyMatrix4(sideTurn(p.w));
      scene.add(l);
    }
  });
  // Cold crystals growing in the roof's corners, as the built cave has them.
  for (const [n, x, y, z, rz, k] of [["cluster6", -H + 0.75, H - 0.95, -2.2, -2.2, 1.05], ["cluster5", H - 0.3, H - 0.85, -12.6, 2.2, 1.0], ["cluster7", -H + 0.35, H - 0.6, -22, -2.3, 1.1]] as const) {
    put(n, clusterMat, new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationZ(rz)).multiply(new Matrix4().makeScale(k, k, k)));
    const l = new PointLight("#3FA0FF", 9, 5, 1.6);
    l.position.set(x * 0.72, y * 0.72, z + 0.3);
    scene.add(l);
    halo(new Vector3(x, y, z), 2.6, 2.6, "#2F8CFF", 0.22);
  }
  // The far chamber: a lake of light at the end of the run.
  for (const [k, o, c] of [[30, 0.60, "#FF6A14"], [13, 0.70, "#FFA638"], [6, 0.6, "#FFF0B8"]] as const) halo(new Vector3(0, 0, -47), k, k, c, o);

  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Embers rising from the rivers, drawn out by his speed.
  const vp = new Vector3(0, 0, -30);
  const embers = new Group();
  for (let i = 0; i < 150; i++) {
    const z = 3.6 - Math.pow(rnd(), 0.8) * 26, sx = rnd() < 0.5 ? -1 : 1;
    const p = new Vector3(sx * (H - 0.2 - Math.pow(rnd(), 1.6) * 2.6), -H + 0.3 + Math.pow(rnd(), 1.3) * 4.9, z);
    if (z > -1 && Math.abs(p.x) < 1.35) continue;
    // a glowing speck, and the thin tail its rise and his speed draw behind it
    const r = 0.010 + Math.pow(rnd(), 2) * 0.020, hot = rnd();
    const d = p.clone().sub(vp).normalize().add(new Vector3(0, -0.35, 0)).normalize(), sd = d.clone().cross(new Vector3(0, 0, 1)).normalize().multiplyScalar(r * 0.55);
    const g = new BufferGeometry(), tail = p.clone().addScaledVector(d, r * (10 + rnd() * 14));
    g.setAttribute("position", new BufferAttribute(new Float32Array([...p.clone().add(sd).toArray(), ...p.clone().sub(sd).toArray(), ...tail.toArray()]), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array([1, 0.62, 0.18, 1, 0.62, 0.18, 0.30, 0.03, 0]), 3));
    embers.add(new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false, toneMapped: false, blending: AdditiveBlending, transparent: true, depthWrite: false })));
    halo(p, r * 16, r * 16, "#FF6A14", 0.45);
    halo(p, r * 5, r * 5, hot > 0.5 ? "#FFF0B0" : "#FFB850", 1);
  }
  scene.add(embers);

  // The runner (round 1's Captain stands in until the new sheet has Joe's yes). In the cave's pass he only casts his
  // shadow; he is drawn over the haze afterwards, so the hot air never bends him.
  const front = new Scene();
  const run = new Group();
  const capMats = Object.fromEntries(Object.entries(CAP).map(([k, f]) => [k, f()]));
  const inkMat = new MeshBasicMaterial({ color: "#12060A", side: BackSide, fog: false, toneMapped: false });
  inkMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.0085;").replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z += 0.0009 * gl_Position.w;"); };
  const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const shadow = new Group();
  for (const [n, p] of cap) {
    const me = new Mesh(p.geometry, capMats[partMat(n)]!);
    me.castShadow = me.receiveShadow = true;
    run.add(me);
    const sh = new Mesh(p.geometry, ghost);
    sh.castShadow = true;
    shadow.add(sh);
    if (!/^cape|earlight/.test(n)) {
      p.geometry.computeVertexNormals();
      run.add(new Mesh(p.geometry, inkMat));
    }
  }
  for (const g of [run, shadow]) {
    g.rotation.y = Math.PI / 2;
    g.scale.setScalar(s.scale);
    g.position.set(0, -H + 0.04, 0);
  }
  scene.add(shadow as Object3D);
  front.add(run as Object3D);
  const key2 = key.clone();
  key2.shadow = key.shadow.clone();
  key2.target = key.target.clone();
  front.add(key2, key2.target);

  // The clean streak: the light he leaves along the way he came (down off the left wall, then the floor).
  if (s.streak > 0) {
    const N = 140, eyeV = new Vector3(0, -H + s.camUp, s.camBack);
    const path = (q: number, off: number) => {
      // off his boots, along the floor, then up in one sweep to the wall he came from
      const zz = 0.10 + q * 4.2, e0 = Math.max(0, Math.min(1, (zz - 0.35) / 2.9)), e = e0 * e0 * (3 - 2 * e0);
      return new Vector3(off * (1 - e) + (s.from === 1 ? 1 : -1) * e * (H - 0.35), -H + 0.09 + Math.pow(e, 1.35) * (H + 0.1) + off * e * 0.6, zz);
    };
    const ribbon = (wd: number, col: string, op: number, soft: number, off: number) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const q = i / N, c = path(q, off), t = path(q + 0.004, off).sub(path(q - 0.004, off)).normalize();
        const sd = t.cross(eyeV.clone().sub(c).normalize()).normalize().multiplyScalar(wd * Math.min(1, 0.12 + q * 3.2));
        pos.push(c.x - sd.x, c.y - sd.y, c.z - sd.z, c.x + sd.x, c.y + sd.y, c.z + sd.z);
        uv.push(0, q, 1, q);
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      const px = new Uint8Array(128 * 256 * 4);
      for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) {
        const u = Math.abs(i / 127 - 0.5) * 2, v = j / 255;
        px.set([255, 255, 255, Math.round(255 * Math.max(0, Math.pow(1 - u, soft) - 0.02) * Math.min(1, v * 14) * (1 - 0.35 * v))], (j * 128 + i) * 4);
      }
      const t = new DataTexture(px, 128, 256);
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      const m = new Mesh(g, new MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: op * s.streak, depthWrite: false, depthTest: true, side: DoubleSide, fog: false, toneMapped: false }));
      m.renderOrder = 3;
      scene.add(m);
    };
    // its soft halo: many faint lights along the way, so it never folds over itself in the turn
    for (let i = 0; i <= 90; i++) {
      const q = i / 90, sp = new Sprite(new SpriteMaterial({ map: glow, color: "#0AA6FF", transparent: true, opacity: 0.085 * s.streak * Math.min(1, 0.25 + q * 4), depthWrite: false, fog: false, toneMapped: false }));
      sp.position.copy(path(q, 0)); sp.scale.setScalar(0.55 + 1.15 * Math.min(1, q * 3)); sp.renderOrder = 2;
      scene.add(sp);
    }
    for (const off of [-0.17, 0.17]) {
      ribbon(0.20, "#19D8FF", 0.95, 1.3, off);
      ribbon(0.07, "#F2FEFF", 1.0, 0.8, off);
    }
  }

  const eye: Vec3 = [0, -H + s.camUp, s.camBack];
  host.setCamera(cameraMatrices({ eye, target: [0, eye[1], eye[2] - 1], up: [0, 1, 0], fovY: s.fov, near: 0.1, far: 200, centreDown: s.centre }, s.w, s.h));
  host.render(s.w, s.h, s.ratio); // sizes the canvas and compiles; then again into a buffer, for the heat

  // Heat: the air shivers above the rivers and at the far end; bright melt blooms a little.
  const W = canvas.width, Hh = canvas.height;
  const rt = new WebGLRenderTarget(W, Hh, { samples: 4, type: HalfFloatType });
  const half = new WebGLRenderTarget(W >> 2, Hh >> 2, { type: HalfFloatType });
  const blur = new WebGLRenderTarget(W >> 2, Hh >> 2, { type: HalfFloatType });
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  const quad = (fs: string, u: Record<string, unknown>, to: WebGLRenderTarget | null) => {
    const q = new Scene();
    q.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying vec2 v;\n" + fs, depthTest: false, depthWrite: false, toneMapped: to === null })));
    renderer.setRenderTarget(to);
    renderer.render(q, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  };
  quad(`uniform sampler2D t; void main(){ vec3 c = texture2D(t, v).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.75, 1.5, l), 1.0); }`, { t: rt.texture }, half);
  const g1 = (ax: string) => `uniform sampler2D t; uniform float px; void main(){ vec3 c = vec3(0.0); float w = 0.0; for (int i = -24; i <= 24; i++) { float k = exp(-float(i * i) / 160.0); c += texture2D(t, v + ${ax} * float(i) * px).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.0); }`;
  quad(g1("vec2(1.0, 0.0)"), { t: half.texture, px: 1 / (W >> 2) }, blur);
  quad(g1("vec2(0.0, 1.0)"), { t: blur.texture, px: 1 / (Hh >> 2) }, half);
  const far = new Vector3(0, 0, -47).project(camera), asp = s.h / s.w;
  quad(`uniform sampler2D t, b; uniform vec2 c; uniform float asp;
    void main(){
      vec2 d = (v - c) * vec2(1.0, asp);
      float river = smoothstep(0.16, 0.02, abs(abs(d.x) - 0.72 * max(0.0, -d.y))) * smoothstep(0.05, -0.15, d.y);
      float hot = max(smoothstep(0.30, 0.05, length(d)) * 0.85, river * 0.9);
      vec2 o = vec2(sin(v.y * asp * 95.0 + sin(v.x * 23.0) * 1.7) + 0.6 * sin(v.y * asp * 163.0 + v.x * 31.0), 0.45 * sin(v.x * 70.0 + v.y * asp * 60.0)) * 0.0021 * hot;
      vec3 k = texture2D(t, v + o).rgb + texture2D(b, v).rgb * 0.45;
      gl_FragColor = vec4(k, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { t: rt.texture, b: half.texture, c: [far.x / 2 + 0.5, far.y / 2 + 0.5], asp }, null);
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.toneMapping = NoToneMapping;
  renderer.render(front, camera);
}

(window as unknown as { shoot: typeof shoot }).shoot = shoot;
