/**
 * Roofbound's lava cave, the frames for the mockups (Dec 2026): drawn by the repo's own three.js engine (createHost,
 * projection.ts's camera, the .glb loader) from the Blender models of lava.py and outside.py, along a course the built game deals
 * (course.json; the moments are in shots.json). A picture, not game code: nothing in src/ reads it.
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DataTexture, DirectionalLight, DodecahedronGeometry, DoubleSide, Fog, FrontSide, Group, HalfFloatType, HemisphereLight,
  LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NoToneMapping, NormalBlending, OrthographicCamera, Plane, PlaneGeometry, PMREMGenerator, PointLight,
  RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget, type Material, type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createHost } from "@/lib/three/host";
import { loadProps, type PropSet } from "@/lib/three/loader";
import { cameraMatrices, type Vec3 } from "@/lib/three/projection";

const H = 2.8, LEN = 11, TICK = ((9 / 60) * 0.5 * H) / 1.6;
/** A dealt stretch, in ticks from the runner: the wall (0 floor, 1 right, 2 ceiling, 3 left) and its kind, as flipCave.ts has them. */
interface Span { w: number; a: number; b: number; k: number; gold?: boolean; broken?: boolean }
/** One crossing: the tick he leaves, its length, the face he leaves, and the quarter turns to the next (1 right, -1 left, 2 over). */
type Crossing = [number, number, number, number];
export interface Shot {
  w: number; h: number; ratio: number;
  /** The stretch of the dealt course (cave-<course>.glb) and the tick of the run this frame shows. */
  course: string; tick: number;
  cross?: Crossing[]; side?: number;
  /** His pose (captain-<pose>.glb), size, and any turn of his own. */
  pose: string; scale: number; turn?: [number, number, number]; at?: Vec3;
  /** The camera behind him: height over the face he runs on, distance back; or a free one (eye, target). */
  camUp: number; camBack: number; centre: number; fov: number; eye?: Vec3; target?: Vec3; roll?: number;
  /** His light trail, 0 to 1, and how many ticks of it show. */
  streak: number; tail?: number; trail?: Vec3[];
  /** The tick of the cave's mouth; how far the stone has come down over it (0 to 1); dust at its foot; which side we watch from. */
  mouth?: number; door?: number; dust?: number; view?: "in" | "front" | "out";
  /** Sparks where he struck. */
  hit?: number;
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
const cel = (sh: string, ba: string, li: string, o: { rim?: number; glint?: number; hi?: number; two?: boolean; sky?: boolean; sun?: boolean } = {}) => {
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
      // the place on him: in the cave a hot edge from the rivers and warm shade from below; outside, sunlight and sky
      ${o.sun ? "c = mix(c, c * 1.1 + vec3(0.02, 0.045, 0.09), smoothstep(0.2, -0.6, d));" : "c = mix(c, c * vec3(1.05, 0.72, 0.62) + vec3(0.10, 0.018, 0.0), smoothstep(0.1, -0.7, normal.y) * 0.75);"}
      c = mix(c, ${o.sun ? "vec3(1.0, 0.95, 0.80)" : "vec3(1.0, 0.36, 0.07)"}, smoothstep(${o.two || o.rim === 0.4 ? "0.62, 0.74" : "0.46, 0.60"}, rf) * smoothstep(0.15, 0.55, ${o.sun ? "normal.y * 0.6 - normal.x * 0.7" : "abs(normal.x) - normal.y * 0.35"}) * ${(o.rim ?? 0.6).toFixed(2)});
      outgoingLight = c;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return m;
};
const CAP: Record<string, (sun: boolean) => Material> = {
  under: (n) => cel("#0A0C10", "#1B1F26", "#363D48", { rim: 0.8, sun: n }),
  plate: (n) => cel("#12151B", "#303641", "#7C899B", { glint: 0.8, rim: 0.95, sun: n }),
  plate2: (n) => cel("#0A0B0E", "#1B1E24", "#444B56", { rim: 0.7, sun: n }),
  glove: (n) => cel("#090A0D", "#191C21", "#363C45", { rim: 0.8, sun: n }),
  shell: (n) => cel("#10131A", "#2A2F39", "#7C8A9E", { glint: 0.95, hi: 0.86, rim: 0.9, sun: n }),
  cloth: (n) => cel("#0B0C0F", "#24272C", "#3B4048", { rim: 0.8, sun: n }),
  armour: (n) => cel("#0A0C0F", "#20242B", "#6B7684", { glint: 0.8, rim: 0.95, sun: n }),
  heavy: (n) => cel("#101318", "#2D333C", "#8794A4", { glint: 0.8, rim: 0.95, sun: n }),
  seal: (n) => cel("#1A1F26", "#38404A", "#76828F", { rim: 0.8, sun: n }),
  dark: (n) => cel("#07080A", "#121418", "#282C34", { sun: n }),
  gold: (n) => cel("#D07F12", "#FFBE2E", "#FFE58C", { glint: 0.8, rim: 0.4, sun: n }),
  cape: (n) => cel("#CF7510", "#FFB521", "#FFD560", { rim: 0, two: true, hi: 0.95, sun: n }),
  capein: (n) => cel("#DD8E17", "#F0A622", "#FFCB55", { rim: 0, two: true, hi: 0.97, sun: n }),
  emblem: (n) => cel("#09090B", "#151619", "#33353B", { rim: 0, two: true, hi: 0.97, sun: n }),
  visor: () => new MeshBasicMaterial({ color: "#6CF3FF", toneMapped: false, fog: false }),
  bolt: () => new MeshBasicMaterial({ color: "#FFE98E", toneMapped: false, fog: false }),
};
const PARTS: [string, string][] = [["cloth", "cloth"], ["armour", "armour"], ["heavy", "heavy"], ["vent", "dark"], ["shellhelm", "armour"], ["neckseal", "seal"], ["breather", "seal"], ["under", "under"], ["shoe", "glove"], ["plate", "plate"], ["ridge", "plate2"], ["rimvisor", "dark"], ["rimear", "plate2"], ["rib", "plate2"], ["gorget", "plate2"], ["trim", "gold"], ["inset", "dark"], ["pouch", "plate2"], ["glove", "glove"], ["vent", "dark"],
  ["helmet", "shell"], ["earlight", "visor"], ["visor", "visor"], ["bolt", "bolt"], ["sole", "dark"], ["capebolt", "emblem"], ["capein", "capein"], ["cape", "cape"], ["collar", "cape"]];
const partMat = (n: string) => PARTS.find(([p]) => n.startsWith(p))?.[1] ?? "gold";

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
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export async function shoot(canvas: HTMLCanvasElement, s: Shot, base: string): Promise<void> {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => {})!;
  const { scene, renderer, camera } = host;
  const course = (await (await fetch(`${base}/cave-${s.course}.json`)).json()) as { haz: Span[]; patches: Span[] };
  const cave: PropSet = await loadProps(`${base}/cave-${s.course}.glb`);
  const cap: PropSet = await loadProps(`${base}/captain-${s.pose}.glb`);
  const outside: PropSet | null = s.mouth !== undefined ? await loadProps(`${base}/outside.glb`) : null;
  const view = s.view ?? "in", open = 1 - (s.door ?? 0), glow = glowTex();
  const zAt = (tick: number) => -(tick - s.tick) * TICK;
  const zm = s.mouth !== undefined ? zAt(s.mouth) : -1e3;

  // Where he is at a tick: the face (in quarter turns), his boots, how far through the air.
  const stateAt = (t: number) => {
    let side = s.side ?? 0;
    for (const [t0, dur, from, turn] of s.cross ?? []) {
      if (t < t0) return { q: from, x: 0, y: -H, air: 0, from };
      const touch = dur <= 10 ? 2 : 4, a = Math.max(0, Math.min(1, (t - t0 - touch) / (dur - 2 * touch)));
      if (t < t0 + dur) {
        if (Math.abs(turn) === 2) return { q: from + turn * ease(0, 1, a), x: Math.sign(turn) * 1.1 * a * (1 - a) * 4 * 0.5, y: -H + 2 * H * a, air: 4 * a * (1 - a), from };
        return { q: from + turn * ease(0, 1, a), x: 0, y: -(H - 0.95 * 4 * a * (1 - a)), air: 4 * a * (1 - a), from: -1 };
      }
      side = from + turn;
    }
    return { q: side, x: 0, y: -H, air: 0, from: side };
  };
  /** His boots in the tunnel's own axes; `off` steps sideways, `up` lifts off the face. */
  const foot = (t: number, off = 0, up = 0) => {
    const k = stateAt(t), th = (k.q * Math.PI) / 2;
    const p = k.from >= 0 ? new Vector3(k.x, k.y, 0).applyAxisAngle(new Vector3(0, 0, 1), (k.from * Math.PI) / 2) : new Vector3(0, k.y, 0).applyAxisAngle(new Vector3(0, 0, 1), th);
    return p.add(new Vector3(off, up, 0).applyAxisAngle(new Vector3(0, 0, 1), th));
  };
  const now = stateAt(s.tick), lag = stateAt(s.tick - (now.air > 0 && now.from >= 0 ? 0.45 : 1.2));
  const roll = s.roll ?? (lag.q * Math.PI) / 2;
  const eyeV = s.eye ? new Vector3(...s.eye) : new Vector3(0, -H + s.camUp, 0).applyAxisAngle(new Vector3(0, 0, 1), roll).setZ(s.camBack);

  const AIR = new Color("#38202E");
  if (!outside) scene.background = AIR;
  scene.fog = new Fog(outside ? "#5A2A14" : AIR, 13, outside ? 90 : 66);
  renderer.toneMappingExposure = 1.0;
  renderer.localClippingEnabled = true;

  // Light: the lava's, from the rivers and the far chamber (or the day at the mouth); a cool key from behind keeps the rock's shape.
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  scene.add(new HemisphereLight("#8C9CC8", "#C8703A", 0.75));
  const upq = new Vector3(0, 0, 1);
  const key = new DirectionalLight("#E4E8FF", 2.1);
  key.position.set(-5, 11, 13).applyAxisAngle(upq, view === "in" ? roll : 0);
  key.target.position.set(0, -1, -6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.1, far: 60 });
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const deep = new DirectionalLight(outside ? "#FFF0D6" : "#BFE2FF", outside ? 0.5 + 2.4 * open : 0.9);
  deep.position.set(0, 0.5, -20);
  scene.add(deep);
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) {
    const l = new PointLight("#FF7A2A", i === 0 ? 7 : 10, 8, 1.8);
    l.position.set(sx * (H - 0.40), -H + 0.55, 1.6 - i * 5.2);
    if (l.position.z > zm) scene.add(l);
  }

  const rock = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, envMapIntensity: 0.8 });
  const heap = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: DoubleSide });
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
    2: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.26),
    3: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.20),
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
    t.offset.set(rx * 0.37, ry * 0.21 + s.tick * 0.0021);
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
  const halo = (p: Vector3, w: number, h: number, col: string, op: number, to: Scene = scene, add = true, order = 0) => {
    const sp = new Sprite(new SpriteMaterial({ map: glow, color: col, blending: add ? AdditiveBlending : NormalBlending, transparent: true, opacity: op, depthWrite: false, fog: false }));
    sp.position.copy(p);
    sp.scale.set(w, h, 1);
    sp.renderOrder = order;
    to.add(sp);
    return sp;
  };

  // The cave: a causeway of slabs over a lake of lava, walls and roof of basalt lit from inside its cracks.
  const lake = new Mesh(new PlaneGeometry(2 * H + 0.4, 110), melt(1.7, 29, 1.25));
  lake.geometry.rotateX(-Math.PI / 2);
  lake.position.set(0, -H - 0.17, -30);
  scene.add(lake);
  for (const side of [1, 2, 3]) {
    const back = new Mesh(new PlaneGeometry(2 * H, 110), melt(1.7, 29, side === 2 ? 0.55 : 0.9));
    back.geometry.rotateX(-Math.PI / 2);
    back.applyMatrix4(sideTurn(side).multiply(new Matrix4().makeTranslation(0, -H - 0.13, -30)));
    scene.add(back);
  }
  const turned = new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -LEN);
  const slide = ((((s.tick - 999) * TICK) % (2 * LEN)) + 2 * LEN) % (2 * LEN);
  for (let i = -1; i < 9; i++) {
    const z = LEN - 1.5 + slide - i * LEN, odd = (i + 2) % 2, f = odd ? turned : new Matrix4();
    if (z < zm || z - LEN > 24) continue;
    put("floor", rock, sideMatrix(0, z).multiply(f));
    put(odd ? "wallB" : "wallA", veined, sideMatrix(1, z).multiply(f));
    put(odd ? "wallA" : "wallB", veined, sideMatrix(3, z).multiply(f));
    put("roof", veined, sideMatrix(2, z).multiply(f));
    // boulders: low banks in the rivers at the foot of each wall, great blocks where the walls meet the roof
    for (const [n, sx, sy] of [["bank", 1, -1], ["bank", -1, -1], ["crown", 1, 1], ["crown", -1, 1]] as const)
      put(n, heap, new Matrix4().makeTranslation(sx * (H + 0.05), sy * (H + 0.05), z).multiply(new Matrix4().makeScale(-sx, -sy, 1)));
  }
  for (let i = 0; i < 16; i++) for (const sx of [-1, 1]) if (2.5 - i * 2.4 > zm + 1) halo(new Vector3(sx * (H - 0.42), -H + 0.10, 2.5 - i * 2.4), 2.2, 1.2, "#FF6A1A", 0.13);

  // The course, as dealt.
  const near = view === "in" ? 2.2 : 30;
  for (const h of course.haz) {
    const z = zAt(h.a), L = (h.b - h.a) * TICK;
    if (z - L > near) continue;
    if (h.k) {
      const pl = new Mesh(new PlaneGeometry(2 * H - 0.3, L), melt(1.5, L / 3.6, 1.55));
      pl.geometry.rotateX(-Math.PI / 2);
      pl.applyMatrix4(sideMatrix(h.w, 0).multiply(new Matrix4().makeTranslation(0, 0.10, z - L / 2)));
      scene.add(pl);
      const l = new PointLight("#FF7A2A", 22, 8, 1.7);
      l.position.set(0, -H + 1.1, z - L / 2).applyMatrix4(sideTurn(h.w));
      scene.add(l);
      halo(new Vector3(0, -H + 0.3, z - 0.4).applyMatrix4(sideTurn(h.w)), h.w % 2 ? 2.4 : 7.5, h.w % 2 ? 7.5 : 2.4, "#FF6A1E", 0.22);
      continue;
    }
    const rows = Math.max(2, Math.round(L / 0.56));
    const m = sideMatrix(h.w, z);
    put(`spikes${rows}`, spikeMat, m.clone().multiply(new Matrix4().makeTranslation(0, 0.10, 0)), true);
    put(`sill_spikes${rows}`, sillMat, m.clone().multiply(new Matrix4().makeTranslation(0, 0.10, 0)), true);
    for (let q = 0; q < rows; q += 3) halo(new Vector3(0, -H + 0.35, z - 0.1 - q * 0.56).applyMatrix4(sideTurn(h.w)), h.w % 2 ? 2.2 : 6, h.w % 2 ? 6 : 2.2, "#FF0A2C", 0.07);
  }
  course.patches.forEach((p, i) => {
    const L = (p.b - p.a) * TICK, z0 = zAt(p.a);
    if (z0 - L > (view === "in" ? 9 : 30)) return;
    const m = sideMatrix(p.w, z0).multiply(new Matrix4().makeTranslation(0, 0.12, 0));
    const bed = new Mesh(new PlaneGeometry(2 * H - 0.35, L - 0.1), new MeshStandardMaterial({ color: p.gold ? "#6A3A00" : p.k === 1 ? "#06206A" : p.k === 3 ? "#0C0605" : "#0E1013", roughness: 1 }));
    bed.geometry.rotateX(-Math.PI / 2);
    bed.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, 0.06, -L / 2)));
    scene.add(bed);
    put(`patch${i}`, p.gold ? goldMat : mats[p.k]!, m);
    const mid = z0 - L / 2;
    if (p.gold && mid < -5.6) for (const [k, o] of [[4.6, 0.55], [2.2, 0.6]] as const) halo(new Vector3(0, -H + 0.7, mid).applyMatrix4(sideTurn(p.w)), p.w % 2 ? k * 0.6 : k, p.w % 2 ? k : k * 0.6, "#FFC02E", o * ease(-5.6, -8.4, mid));
    put(`kerb${i}`, p.gold ? goldMat : kerbMat, m, true);
    if (p.k === 1 || p.gold) {
      const l = new PointLight(p.gold ? "#FFC24A" : "#3FA8FF", p.gold ? 30 : 14, 7, 1.6);
      l.position.set(0, -H + 1.2, mid).applyMatrix4(sideTurn(p.w));
      scene.add(l);
    }
  });
  // Which way through: at each row the faces left open are lit cool, the harder and richer one gold.
  const beam = canvasTex(8, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.45, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,1)");
    x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  });
  const rails = (w: number, a: number, b: number, col: string, wash: string, op: number, tall: number, shaft: number) => {
    const z = zAt(a), L = (b - a) * TICK;
    if (z - L > near) return;
    const m = sideMatrix(w, 0), bar = new MeshBasicMaterial({ color: col, fog: false, toneMapped: false });
    for (const [x, zz, wd, ln] of [[-H + 0.34, z - L / 2, 0.06, L], [H - 0.34, z - L / 2, 0.06, L], [0, z, 2 * H - 0.62, 0.09], [0, z - L, 2 * H - 0.62, 0.09]] as const) {
      const g = new BoxGeometry(wd, 0.06, ln), b_ = new Mesh(g, bar);
      b_.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(x, 0.46, zz)));
      scene.add(b_);
    }
    const pl = new Mesh(new PlaneGeometry(2 * H - 0.6, L), new MeshBasicMaterial({ color: wash, transparent: true, opacity: op, blending: AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: DoubleSide }));
    pl.geometry.rotateX(-Math.PI / 2);
    pl.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, 0.50, z - L / 2)));
    scene.add(pl);
    // the light standing out of the opening, past the tips of the spikes beside it
    for (let i = 0; i < 7; i++) {
      const s_ = new Mesh(new PlaneGeometry(2 * H - 0.7, tall), new MeshBasicMaterial({ map: beam, color: col, transparent: true, opacity: shaft, depthWrite: false, fog: false, toneMapped: false, side: DoubleSide }));
      s_.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, 0.4 + tall / 2, z - 0.1 - ((L - 0.2) * i) / 6)));
      s_.renderOrder = 1;
      scene.add(s_);
    }
    const l = new PointLight(wash, 16, 6, 1.6);
    l.position.set(0, -H + 1.3, z - L / 2).applyMatrix4(sideTurn(w));
    scene.add(l);
    halo(new Vector3(0, -H + 0.5, z - L / 2).applyMatrix4(sideTurn(w)), w % 2 ? 2.2 : 5.6, w % 2 ? 5.6 : 2.2, wash, 0.30);
  };
  for (const [a, b] of new Map(course.haz.map((h) => [`${h.a}`, [h.a, Math.max(...course.haz.filter((q) => q.a === h.a).map((q) => q.b))] as const])).values()) {
    const shut = course.haz.filter((h) => h.a <= a && h.b >= b).length;
    if (course.haz.some((h) => h.a < a && h.b > a)) continue; // the far row of a gold way
    for (let w = 0; w < 4; w++) if (shut < 4 && !course.haz.some((h) => h.w === w && h.a < b && h.b > a)) rails(w, course.patches.find((p) => p.w === w && p.k === 1 && p.a < b && p.b > a)?.a ?? a, b, "#E4F8FF", "#7CCBFF", course.patches.some((p) => p.w === w && p.k === 1 && p.a < b && p.b > a) ? 0.05 : course.patches.some((p) => p.w === w && p.k === 3 && p.a < b && p.b > a) ? 0.04 : 0.16, 0.9, 0.05);
  }
  for (const p of course.patches) if (p.gold) rails(p.w, p.a, p.b, "#FFD43A", "#FFB21E", 0.16, 1.7, 0.17);
  // The crumbling rock comes apart: grit shaken loose, dust along the cracks.
  let gs = 5;
  const gr = () => ((gs = (gs * 16807) % 2147483647) / 2147483647);
  const chips = ["#C9AC7E", "#9A8060", "#6B543C"].map((color) => new MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  for (const p of course.patches) {
    if (p.k !== 3) continue;
    const z0 = zAt(p.a), z1 = Math.max(zAt(p.b), -26);
    if (z1 > 4) continue;
    for (let i = 0; i < 130; i++) {
      const z = Math.min(z0, 3.4) + (z1 - Math.min(z0, 3.4)) * gr(), up = 0.3 + Math.pow(gr(), 1.7) * 1.5, r = 0.014 + Math.pow(gr(), 2.4) * 0.052;
      const q = new Vector3((gr() - 0.5) * 2 * (H - 0.4), -H + up, z).applyMatrix4(sideTurn(p.w)); // off the rock, and down
      const c = new Mesh(new DodecahedronGeometry(r, 0), chips[i % 3]!);
      c.position.copy(q); c.rotation.set(gr() * 6, gr() * 6, gr() * 6); c.scale.set(1.3, 0.5 + gr() * 0.5, 1);
      c.castShadow = true;
      scene.add(c);
      if (i % 3 === 0) halo(q.clone().multiplyScalar(1.0), 0.5 + gr() * 0.9, 0.35 + gr() * 0.5, "#CDB088", 0.13, scene, false, 1);
    }
  }
  // Cold crystals growing in the roof's corners, as the built cave has them.
  const shift = (((s.tick - 999) * TICK) % 33 + 33) % 33;
  for (const [n, x, y, z0, rz, k] of [["cluster6", -H + 0.75, H - 0.95, -2.2, -2.2, 1.05], ["cluster5", H - 0.3, H - 0.85, -12.6, 2.2, 1.0], ["cluster7", -H + 0.35, H - 0.6, -22, -2.3, 1.1], ["cluster6", H - 0.6, H - 0.85, -33, 2.2, 1.05]] as const) {
    let z = z0 + shift;
    if (z > 1.5) z -= 33;
    if (z < zm + 2) continue;
    put(n, clusterMat, new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationZ(rz)).multiply(new Matrix4().makeScale(k, k, k)));
    const l = new PointLight("#3FA0FF", 9, 5, 1.6);
    l.position.set(x * 0.72, y * 0.72, z + 0.3);
    scene.add(l);
    halo(new Vector3(x, y, z), 2.6, 2.6, "#2F8CFF", 0.22);
  }
  // The end of the run: a far chamber of light, or the cave's mouth.
  if (!outside) for (const [k, o, c] of [[26, 0.42, "#5FA8FF"], [12, 0.62, "#A8DAFF"], [6.5, 0.9, "#F2FBFF"]] as const) halo(new Vector3(0, 0, -47), k, k, c, o);

  if (view === "front") { // looking back in: the cave's own glow at the far end
    const end = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({ color: "#FF8A2A", fog: false, toneMapped: false }));
    end.position.set(0, 0, 24);
    end.rotation.y = Math.PI;
    scene.add(end);
    for (const [k, o, c] of [[14, 0.7, "#FF7A1E"], [6, 0.7, "#FFD28A"]] as const) halo(new Vector3(0, 0, 22), k, k, c, o);
  }

  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Embers rising from the rivers, drawn out by his speed.
  const vp = new Vector3(0, 0, -30);
  const ember = (p: Vector3, r: number, d: Vector3, to: Scene = scene) => {
    const hot = rnd(), sd = d.clone().cross(new Vector3(0, 0, 1)).normalize().multiplyScalar(r * 0.55);
    const g = new BufferGeometry(), tail = p.clone().addScaledVector(d, r * (10 + rnd() * 14));
    g.setAttribute("position", new BufferAttribute(new Float32Array([...p.clone().add(sd).toArray(), ...p.clone().sub(sd).toArray(), ...tail.toArray()]), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array([1, 0.62, 0.18, 1, 0.62, 0.18, 0.30, 0.03, 0]), 3));
    to.add(new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false, toneMapped: false, blending: AdditiveBlending, transparent: true, depthWrite: false })));
    halo(p, r * 16, r * 16, "#FF6A14", 0.45, to);
    halo(p, r * 5, r * 5, hot > 0.5 ? "#FFF0B0" : "#FFB850", 1, to);
  };
  const me = foot(s.tick);
  for (let i = 0; i < 150; i++) {
    const z = 3.6 - Math.pow(rnd(), 0.8) * 26, sx = rnd() < 0.5 ? -1 : 1;
    const p = new Vector3(sx * (H - 0.2 - Math.pow(rnd(), 1.6) * 2.6), -H + 0.3 + Math.pow(rnd(), 1.3) * 4.9, z);
    if (z < zm + 0.5 || (z > -1 && Math.hypot(p.x - me.x * 0.5, p.y - me.y * 0.5) < 1.5)) continue;
    ember(p, 0.010 + Math.pow(rnd(), 2) * 0.020, p.clone().sub(vp).normalize().add(new Vector3(0, -0.35, 0)).normalize());
  }

  // Outside: a road through meadow and pines to a valley of mountains, in full sun.
  const day = new Scene(), sky = new Scene();
  const sunDir = new Vector3(-0.55, 0.62, view === "front" ? -0.55 : 0.42).normalize();
  if (outside) {
    const haze = (m: MeshStandardMaterial, k: number) => {
      m.onBeforeCompile = (g) => { g.fragmentShader = g.fragmentShader.replace("#include <opaque_fragment>", `float hz = 1.0 - exp(-max(0.0, length(vViewPosition) - 25.0) * ${k.toFixed(5)}); outgoingLight = mix(outgoingLight, vec3(0.62, 0.80, 1.0), clamp(hz, 0.0, 0.86));\n#include <opaque_fragment>`); };
      m.customProgramCacheKey = () => `haze${k}`;
      return m;
    };
    const land = haze(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.0042), crisp = haze(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), 0.0036);
    const farM = haze(new MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: DoubleSide }), 0.0030);
    const at = (name: string, mat: Material, m: Matrix4) => {
      const me = new Mesh(outside.get(name)!.geometry, mat);
      me.applyMatrix4(m);
      me.castShadow = me.receiveShadow = true;
      day.add(me);
      return me;
    };
    const T = new Matrix4().makeTranslation(0, -H, zm);
    at("ground", land, T);
    at("paving", land, T);
    for (const n of ["rangeA", "rangeB"]) at(n, farM, T).castShadow = false;
    const road = (y: number) => (y < 12 ? 0 : 7.5 * Math.sin((y - 12) / 17) * Math.max(0, Math.min(1.6, (y - 12) / 26)));
    const n3 = (x: number, y: number) => 3.2 + 1.2 * Math.sin(x * 0.11 + y * 0.07) + 0.8 * Math.sin(y * 0.13 - x * 0.05);
    const gz = (x: number, y: number) => { const d = Math.abs(x - road(y)); return -26 * ease(20, 120, y) + ease(3.5, 26, d) * n3(x, y) * (1 - 0.6 * ease(26, 90, y)); };
    for (let i = 0; i < 330; i++) {
      const y = 3 + Math.pow(rnd(), 1.25) * 120, sx = rnd() < 0.5 ? -1 : 1, d = 4.6 + 8 * ease(17, 24, y) + Math.pow(rnd(), 1.5) * (22 + y * 0.6), x = road(y) + sx * d, k = 0.75 + rnd() * 0.9;
      if (y < 9 && d < 7) continue;
      at(`pine${i % 3}`, crisp, T.clone().multiply(new Matrix4().makeTranslation(x, gz(x, y) - 0.4, -y)).multiply(new Matrix4().makeRotationY(rnd() * 6)).multiply(new Matrix4().makeScale(k, k * (0.95 + rnd() * 0.3), k)));
    }
    for (const [x, y, k] of [[-4.4, 3, 1.1], [4.8, 6, 1.3], [-4.6, 13, 1], [5.5, 18, 1.4], [-3.6, 27, 0.8]] as const) at("scree", crisp, T.clone().multiply(new Matrix4().makeTranslation(x + road(y), gz(x + road(y), y), -y)).multiply(new Matrix4().makeRotationY(x)).multiply(new Matrix4().makeScale(k, k, k)));
    const blades = haze(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide, flatShading: true }), 0.004);
    for (let i = 0; i < 520; i++) {
      const y = 0.6 + Math.pow(rnd(), 1.1) * 44, sx = rnd() < 0.5 ? -1 : 1, x = road(y) + sx * (2.4 + Math.pow(rnd(), 1.4) * 11), k = 0.7 + rnd() * 0.7;
      at("tufts", blades, T.clone().multiply(new Matrix4().makeTranslation(x, gz(x, y), -y)).multiply(new Matrix4().makeRotationY(rnd() * 6)).multiply(new Matrix4().makeScale(k, k, k)));
    }
    if (view === "front") for (const [x, y, w, h] of [[-H - 5.2, 1, 9.6, 12], [H + 5.2, 1, 9.6, 12], [0, H + 3.4, 12, 6]] as const) {
      const b = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: "#1E1512" }));
      b.position.set(x, y, zm + 0.5);
      b.rotation.y = Math.PI;
      day.add(b);
    }
    if (view !== "in") at("cliff", haze(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0.003), new Matrix4().makeTranslation(0, -H, zm + 0.4).multiply(new Matrix4().makeRotationY(Math.PI)).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
    const water = new Mesh(new PlaneGeometry(260, 90), haze(new MeshStandardMaterial({ color: "#4FA6E6", roughness: 0.25 }), 0.003));
    water.geometry.rotateX(-Math.PI / 2);
    water.position.set(0, -H - 24.6, zm - 140);
    day.add(water);
    day.environment = scene.environment;
    day.environmentIntensity = 0.30;
    day.add(new HemisphereLight("#A9D2FF", "#87985A", 1.35));
    const sun = new DirectionalLight("#FFEFCB", 3.4);
    const mid = s.at ? new Vector3(...s.at) : new Vector3(0, -H, zm - 14);
    sun.position.copy(mid).addScaledVector(sunDir, 60);
    sun.target.position.copy(mid);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 });
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.radius = 3;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    day.add(sun, sun.target);
    const dome = new Mesh(new SphereGeometry(600, 48, 32), new ShaderMaterial({
      side: BackSide, depthWrite: false, toneMapped: false, uniforms: { sun: { value: sunDir } },
      vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }",
      fragmentShader: `varying vec3 d; uniform vec3 sun;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 6; i++) { a += w * n2(p); p = p * 2.03 + 7.1; w *= 0.5; } return a; }
        void main(){
          vec3 v = normalize(d); float y = max(v.y, 0.0);
          vec3 c = mix(vec3(0.70, 0.88, 1.0), vec3(0.20, 0.53, 0.96), smoothstep(0.0, 0.22, y));
          c = mix(c, vec3(0.07, 0.30, 0.78), smoothstep(0.18, 0.75, y));
          vec2 p = vec2(${view === "front" ? "atan(v.x, v.z)" : "atan(v.x, -v.z)"} * 3.2, v.y * 9.0);
          float f = fb(p + 3.0), g = fb(p + vec2(0.10, -0.16) + 3.0);
          float m = smoothstep(0.44, 0.58, f) * smoothstep(0.03, 0.12, v.y) * smoothstep(0.85, 0.35, v.y);
          vec3 cl = mix(vec3(0.72, 0.82, 0.96), vec3(1.0, 0.99, 0.96), smoothstep(-0.05, 0.09, f - g + 0.02));
          c = mix(c, cl, m * 0.95);
          c += vec3(1.0, 0.92, 0.72) * pow(max(dot(v, sun), 0.0), 24.0) * 0.35;
          gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
        }` }));
    dome.frustumCulled = false;
    sky.add(dome);
    // the day at the mouth, and the stone that shuts it
    if (view === "in") {
      if (open > 0.02) for (const [k, o] of [[8.5, 0.32], [5.2, 0.20]] as const) halo(new Vector3(0, -H * (1 - open), zm + 1.2), k, k * open, "#FFF3D8", o * open);
      const pool = halo(new Vector3(0, -H + 0.1, zm + 4), 6, 2.0, "#FFEBC4", 0.55 * open);
      pool.renderOrder = 1;
    }
    if (s.door) {
      const dm = new Mesh(outside.get("door")!.geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
      dm.applyMatrix4(new Matrix4().makeTranslation(0, 2 * H * open, zm + 0.75).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
      dm.castShadow = dm.receiveShadow = true;
      scene.add(dm);
      const l = new PointLight("#FFB884", 60, 14, 1.4); // lava light on the carved face
      l.position.set(0, -0.6, zm + 4.2);
      scene.add(l);
      if (s.door >= 1) { // the day still shows as a thread round it
        for (const [x, y, w, h] of [[-H + 0.02, 0, 0.05, 5.4], [H - 0.02, 0, 0.05, 5.4], [0, H - 0.03, 5.4, 0.05]] as const) {
          const t = new Mesh(new PlaneGeometry(w * 1.6, h * 1.0), new MeshBasicMaterial({ color: "#FFF6E0", toneMapped: false, fog: false }));
          t.position.set(x, y, zm + 1.42);
          scene.add(t);
          halo(new Vector3(x, y, zm + 1.5), w < 1 ? 0.9 : 6, h < 1 ? 0.9 : 6, "#FFEBC0", 0.9);
        }
        for (const [x, k] of [[-1.9, 1.1], [1.6, 1.3], [0.2, 0.9]] as const) {
          const m = new Mesh(outside.get("rubble")!.geometry, heap);
          m.position.set(x, -H + 0.1, zm + 1.9); m.scale.setScalar(k); m.rotation.y = x;
          m.castShadow = m.receiveShadow = true;
          scene.add(m);
        }
      }
    }
    if (s.dust) for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI, r = Math.pow(rnd(), 0.7), k = (0.7 + rnd() * 1.6) * s.dust;
      halo(new Vector3(Math.cos(a) * 3.0 * r * (0.7 + 0.5 * s.dust), -H + 0.2 + Math.sin(a) * 1.9 * r * s.dust, zm + 1.7 + rnd() * 3.2 * s.dust), k * 1.6, k, rnd() < 0.5 ? "#C99A72" : "#8E6450", 0.20, scene, false, 2);
    }
  }
  const cut = [new Plane(new Vector3(0, 0, 1), -(zm - 0.2))];
  if (outside) scene.traverse((o) => { const m = (o as Mesh).material as Material | undefined; if (m && !(o as { isSprite?: boolean }).isSprite) m.clippingPlanes = cut; });

  // The runner. In the world's pass he only casts his shadow; he is drawn over the haze afterwards, so the hot air never bends him.
  const front = new Scene(), sunlit = view !== "in";
  const run = new Group(), shadow = new Group();
  const capMats = Object.fromEntries(Object.entries(CAP).map(([k, f]) => [k, f(sunlit)]));
  const inkMat = new MeshBasicMaterial({ color: "#050405", side: BackSide, fog: false, toneMapped: false });
  inkMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.0085;").replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z += 0.0009 * gl_Position.w;"); };
  const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const [n, p] of cap) {
    const me = new Mesh(p.geometry, capMats[partMat(n)]!);
    me.castShadow = me.receiveShadow = true;
    run.add(me);
    const sh = new Mesh(p.geometry, ghost);
    sh.castShadow = true;
    shadow.add(sh);
    if (!/^cape|earlight|^bolt|^visor|^trim/.test(n)) {
      run.add(new Mesh(p.geometry, inkMat));
    }
    if (n === "visor" || n === "bolt") { // the light they give
      p.geometry.computeBoundingBox();
      const c = p.geometry.boundingBox!.getCenter(new Vector3());
      for (const [k, o] of n === "visor" ? [[0.95, 0.75], [0.45, 0.7]] as const : [[0.85, 0.65], [0.40, 0.7]] as const) {
        const sp = new Sprite(new SpriteMaterial({ map: glow, color: n === "visor" ? "#22D6FF" : "#FFB21E", blending: AdditiveBlending, transparent: true, opacity: o, depthWrite: false, fog: false, toneMapped: false }));
        sp.position.copy(c).add(new Vector3(0.10, 0, 0));
        sp.scale.setScalar(k);
        sp.renderOrder = 5;
        run.add(sp);
      }
    }
  }
  for (const g of [run, shadow]) {
    const outer = new Group(), [pitch, yaw, tilt] = s.turn ?? [0, 0, 0];
    g.rotation.y = Math.PI / 2;
    const hip = new Group(); // his own turn, about his middle
    hip.position.y = 1.0 * s.scale;
    g.position.y = -1.0 * s.scale;
    g.scale.setScalar(s.scale);
    hip.rotation.set((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, (tilt * Math.PI) / 180, "YXZ");
    hip.add(g);
    outer.add(hip);
    if (s.at) outer.position.set(...s.at);
    else { outer.position.copy(foot(s.tick, 0, 0.04 - now.air * (now.from >= 0 ? 1.05 : 0.35) * s.scale)); outer.rotation.z = (now.q * Math.PI) / 2; }
    (g === run ? front : view === "in" ? scene : day).add(outer as Object3D);
  }
  const key2 = new DirectionalLight("#FFFFFF", 1);
  const kp = s.at ? new Vector3(...s.at) : foot(s.tick);
  key2.position.set(-5, 9, 9).applyAxisAngle(upq, roll).add(kp);
  if (view === "front") key2.position.set(-5, 9, -9).add(kp);
  key2.target.position.copy(kp);
  key2.castShadow = true;
  Object.assign(key2.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 40 });
  key2.shadow.mapSize.set(2048, 2048);
  key2.shadow.bias = -0.001;
  key2.shadow.normalBias = 0.02;
  front.add(key2, key2.target);

  // The clean streak: the light he leaves along the very way he came.
  if (s.streak > 0) {
    const N = 170, T = s.tail ?? 46, home = view === "in" ? scene : day;
    const curve = s.trail ? new CatmullRomCurve3(s.trail.map((p) => new Vector3(...p))) : null;
    const path = (q: number, off: number) => {
      if (curve) { const p = curve.getPoint(Math.min(1, Math.max(0, q))); p.x += off; return p; }
      const v = Math.max(0, q), t = s.tick - v * T, lift = now.air > 0.05 ? 0.09 + 0.25 * Math.exp(-v * 9) : 0.09;
      const w = Math.min(11, 0.2 + v * T * 1.9), sum = new Vector3(); // an easy line: the corners of the path rounded
      let k = 0;
      for (let i = -6; i <= 6; i++) { const g = Math.exp(-(i * i) / 22); sum.addScaledVector(foot(Math.min(s.tick, t + (i / 6) * w), off, lift), g); k += g; }
      return sum.divideScalar(k).setZ(0.10 + v * T * TICK);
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
      m.frustumCulled = false;
      home.add(m);
    };
    for (let i = 0; i <= 90; i++) {
      const q = i / 90, sp = new Sprite(new SpriteMaterial({ map: glow, color: "#0AA6FF", transparent: true, opacity: 0.085 * s.streak * Math.min(1, 0.25 + q * 4), depthWrite: false, fog: false, toneMapped: false }));
      sp.position.copy(path(q, 0)); sp.scale.setScalar(0.55 + 1.15 * Math.min(1, q * 3)); sp.renderOrder = 2;
      home.add(sp);
    }
    for (const off of [-0.17, 0.17]) {
      ribbon(0.20, "#19D8FF", 0.95, 1.3, off);
      ribbon(0.07, "#F2FEFF", 1.0, 0.8, off);
    }
  }
  if (s.hit) { // hot stone struck off the spike
    const p = foot(s.tick, 0, 0.9).setZ(-0.7), n = new Vector3(0, 1, 0).applyAxisAngle(upq, (now.q * Math.PI) / 2);
    halo(p, 3.4, 3.4, "#FF7A24", 0.65, front, true, -1);
    halo(p, 1.3, 1.3, "#FFF0C0", 0.9, front, true, -1);
    for (let i = 0; i < 46; i++) {
      const d = new Vector3(rnd() - 0.5, rnd() - 0.5, (rnd() - 0.3) * 0.6).normalize().add(n.clone().multiplyScalar(0.5)).normalize();
      ember(p.clone().addScaledVector(d, 0.5 + Math.pow(rnd(), 0.8) * 2.0), 0.016 + rnd() * 0.022, d.clone().negate(), scene);
    }
  }

  const target: Vec3 = s.target ?? [eyeV.x, eyeV.y, eyeV.z - 1];
  const up = new Vector3(0, 1, 0).applyAxisAngle(upq, s.eye ? (s.roll ?? 0) : roll);
  host.setCamera(cameraMatrices({ eye: eyeV.toArray() as Vec3, target, up: up.toArray() as Vec3, fovY: s.fov, near: 0.1, far: 900, centreDown: s.centre }, s.w, s.h));
  host.render(s.w, s.h, s.ratio); // sizes the canvas and compiles; then again into a buffer, for the heat

  // Heat: the air shivers above the rivers and at the far end; bright melt blooms a little.
  const W = canvas.width, Hh = canvas.height;
  const rt = new WebGLRenderTarget(W, Hh, { samples: 4, type: HalfFloatType });
  const half = new WebGLRenderTarget(W >> 2, Hh >> 2, { type: HalfFloatType });
  const blur = new WebGLRenderTarget(W >> 2, Hh >> 2, { type: HalfFloatType });
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.autoClear = false;
  const passes = !outside ? [scene] : view === "in" ? [sky, day, scene] : view === "front" ? [sky, scene, day] : [sky, day];
  for (const p of passes) { renderer.clearDepth(); renderer.render(p, camera); }
  renderer.autoClear = true;
  const quad = (fs: string, u: Record<string, unknown>, to: WebGLRenderTarget | null) => {
    const q = new Scene();
    q.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying vec2 v;\n" + fs, depthTest: false, depthWrite: false, toneMapped: to === null })));
    renderer.setRenderTarget(to);
    renderer.render(q, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  };
  quad(`uniform sampler2D t; void main(){ vec3 c = min(texture2D(t, v).rgb, vec3(2.2)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.75, 1.5, l), 1.0); }`, { t: rt.texture }, half);
  const g1 = (ax: string) => `uniform sampler2D t; uniform float px; void main(){ vec3 c = vec3(0.0); float w = 0.0; for (int i = -24; i <= 24; i++) { float k = exp(-float(i * i) / 160.0); c += texture2D(t, v + ${ax} * float(i) * px).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.0); }`;
  quad(g1("vec2(1.0, 0.0)"), { t: half.texture, px: 1 / (W >> 2) }, blur);
  quad(g1("vec2(0.0, 1.0)"), { t: blur.texture, px: 1 / (Hh >> 2) }, half);
  const farP = new Vector3(0, 0, -47).project(camera), asp = s.h / s.w;
  quad(`uniform sampler2D t, b; uniform vec2 c; uniform float asp, th, amt, bl;
    void main(){
      vec2 e = (v - c) * vec2(1.0, asp), d = mat2(cos(th), sin(th), -sin(th), cos(th)) * e;
      float river = smoothstep(0.16, 0.02, abs(abs(d.x) - 0.72 * max(0.0, -d.y))) * smoothstep(0.05, -0.15, d.y);
      float hot = max(smoothstep(0.30, 0.05, length(d)) * 0.85, river * 0.9) * amt;
      vec2 o = vec2(sin(v.y * asp * 95.0 + sin(v.x * 23.0) * 1.7) + 0.6 * sin(v.y * asp * 163.0 + v.x * 31.0), 0.45 * sin(v.x * 70.0 + v.y * asp * 60.0)) * 0.0011 * hot;
      vec3 k = texture2D(t, v + o).rgb + texture2D(b, v).rgb * bl;
      gl_FragColor = vec4(k, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { t: rt.texture, b: half.texture, c: new Vector2(farP.x / 2 + 0.5, farP.y / 2 + 0.5), asp, th: roll, amt: outside ? (view === "in" ? 0.45 : 0) : 1, bl: view === "in" ? 0.45 : 0.16 }, null);
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.toneMapping = NoToneMapping;
  renderer.render(front, camera);
}

(window as unknown as { shoot: typeof shoot }).shoot = shoot;
