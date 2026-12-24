/**
 * Roofbound's lava cave, the frames for the mockups (Dec 2026): drawn by the repo's own three.js engine (createHost,
 * projection.ts's camera, the .glb loader) from the Blender models of lava.py and outside.py, along a course the built game deals
 * (course.json; the moments are in shots.json). A picture, not game code: nothing in src/ reads it.
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, Group, ShaderChunk, NoToneMapping, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DataTexture, DirectionalLight, DodecahedronGeometry, DoubleSide, Fog, HalfFloatType, HemisphereLight, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, OrthographicCamera, Plane, PlaneGeometry, PMREMGenerator, PointLight, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget, type Material,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createHost } from "@/lib/three/host";
import { loadProps, type PropSet } from "@/lib/three/loader";
import { cameraMatrices, type Vec3 } from "@/lib/three/projection";
import { lamp, runner } from "./runner3d";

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
  streak: number; mask?: boolean; tail?: number; trail?: Vec3[];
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

const DANGER = "#FF4A12"; // red heat: the light of everything that hurts
/** Obsidian: black glass whose every edge is red-hot, hotter to the tip and at the foot. Edges never fall under a pixel and a half, so a far row still reads. */
const obsidian = (m: MeshStandardMaterial) => {
  m.onBeforeCompile = (g) => {
    g.fragmentShader = g.fragmentShader
      .replace("#include <color_fragment>", `diffuseColor.rgb = vec3(0.012, 0.009, 0.013) * (0.4 + vColor.r);`)
      .replace("#include <emissivemap_fragment>", `
        float wide = fwidth(vColor.g), up = clamp(vColor.b, 0.0, 1.0);
        float d = vColor.g / clamp(2.1 * wide, 0.22 + 0.20 * up, 0.80);
        float core = 1.0 - smoothstep(0.30, 0.75, d), bleed = 1.0 - smoothstep(0.30, 2.1, d);
        float tip = smoothstep(0.58, 0.97, up);
        vec3 red = vec3(0.62, 0.012, 0.0), orange = vec3(0.92, 0.135, 0.0), yellow = vec3(1.02, 0.33, 0.012);
        vec3 blade = mix(mix(red, orange, smoothstep(0.05, 0.55, up)), yellow, smoothstep(0.62, 0.98, up));
        totalEmissiveRadiance += blade * max(core, tip * 0.80) + red * 0.34 * bleed * (0.35 + 0.65 * up);`);
  };
  m.customProgramCacheKey = () => "obsidian";
  return m;
};

const CRUST: [number, number[]][] = [[0, [16, 9, 10]], [0.45, [30, 15, 14]], [0.68, [58, 18, 10]], [0.86, [122, 34, 10]], [1, [176, 66, 18]]]; // the rivers, skinned over: scenery
const BURN: [number, number[]][] = [[0, [214, 26, 2]], [0.28, [255, 62, 4]], [0.50, [255, 122, 12]], [0.70, [255, 190, 48]], [0.88, [255, 236, 140]], [1, [255, 252, 220]]]; // open melt: it kills
/** Molten rock: slow folds of bright melt between darker skins, drawn out along the flow. */
function lavaTexture(stops: [number, number[]][] = CRUST) {
  const W = 512, hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const noise = (x: number, y: number, p: number) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a: number) => ((a % p) + p) % p;
    return (hash(m(i), m(j)) * (1 - u) + hash(m(i + 1), m(j)) * u) * (1 - v) + (hash(m(i), m(j + 1)) * (1 - u) + hash(m(i + 1), m(j + 1)) * u) * v;
  };
  const fbm = (x: number, y: number, p: number) => 0.52 * noise(x, y, p) + 0.27 * noise(2 * x, 2 * y, 2 * p) + 0.14 * noise(4 * x, 4 * y, 4 * p) + 0.07 * noise(8 * x, 8 * y, 8 * p);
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


/**
 * Roofbound's pieces for the 2D canvas, rendered from the mockup's own models, materials and lights (lava3d.ts above): each face
 * of the cave as a tile seen the way the runner's camera sees it, the dealt surfaces, single rows of spikes, the crystals, and
 * the Captain's poses.
 */
interface Bake { p: string; w: number; h: number; side?: number; pose?: string; k?: number; i?: number; ratio?: number; turn?: [number, number, number]; pass?: "colour" | "alpha"; scale?: number }
export async function bake(canvas: HTMLCanvasElement, o: Bake, base: string): Promise<void> {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => {})!;
  const { scene, renderer, camera } = host;
  const cave = await loadProps(`${base}/cave-choice.glb`), roof = await loadProps(`${base}/roof.glb`);
  renderer.toneMappingExposure = 1;
  const root = new Group(), side = o.side ?? 0, up = new Vector3(0, 0, 1);
  scene.add(root);
  root.rotation.z = (-side * Math.PI) / 2;
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  root.add(new HemisphereLight("#8C9CC8", "#8A5A48", 0.70));
  const key = new DirectionalLight("#E4E8FF", 2.1), roll = o.p === "face" ? 0 : side;
  key.position.set(-5, 11, 13).applyAxisAngle(up, (roll * Math.PI) / 2);
  key.target.position.set(0, -1, -6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 0.1, far: 80 });
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  root.add(key, key.target);
  const bounce = new DirectionalLight("#D89078", 0.70);
  bounce.position.set(0, -10, 7);
  root.add(bounce);
  const deep = new DirectionalLight("#BFE2FF", 0.9);
  deep.position.set(0, 0.5, -20);
  root.add(deep);
  const lava = lavaTexture(), burn = lavaTexture(BURN);
  const melt = (rx: number, ry: number, k = 1, of = lava) => {
    const t = of.clone();
    t.repeat.set(rx, ry); t.needsUpdate = true;
    return new MeshBasicMaterial({ map: t, color: new Color(k, k, k), toneMapped: false });
  };
  const put = (from: PropSet, name: string, mat: Material, m: Matrix4, cast = false) => {
    const mesh = new Mesh(from.get(name)!.geometry, mat);
    mesh.applyMatrix4(m); mesh.castShadow = cast; mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const rock = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, envMapIntensity: 0.8 });
  const cooled = new MeshStandardMaterial({ vertexColors: true, color: "#8A8488", roughness: 0.85, metalness: 0, envMapIntensity: 0.6 });
  const heap = new MeshStandardMaterial({ vertexColors: true, color: "#8C8688", roughness: 0.95, flatShading: true, side: DoubleSide });
  const dull = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.45 });
  const mats: Record<number, Material> = {
    1: lit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2, flatShading: true }), 0.62),
    2: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.26),
    3: lit(new MeshStandardMaterial({ vertexColors: true, color: "#B4ACA4", roughness: 0.9 }), 0.09),
    4: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.55, envMapIntensity: 2.6 }), 0.50),
    5: lit(new MeshStandardMaterial({ vertexColors: true, color: "#A89A80", roughness: 0.4, metalness: 0.4, envMapIntensity: 0.9 }), 0.12),
  };
  const eye = new Vector3(0, -H + 4.45, 11.8);
  /** A flat picture: `row` gives clip x, y and z as weights of the world's x, y, z and 1. */
  const flat = (at: Vector3, rx: number[], ry: number[], rz: number[]) => {
    camera.position.copy(at); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const row = (r: number[]) => [r[0]!, r[1]!, r[2]!, r[3]! + r[0]! * at.x + r[1]! * at.y + r[2]! * at.z];
    camera.projectionMatrix.set(...(row(rx) as [number, number, number, number]), ...(row(ry) as [number, number, number, number]), ...(row(rz) as [number, number, number, number]), 0, 0, 0, 1);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  let alpha = false;
  // The flat pictures keep the shine he would see: every point is lit as if looked at from the play camera, `o.k` units off.
  const seen = (up: number) => { const v = new Vector3(0, up, o.k ?? 14).normalize(); (ShaderChunk as unknown as Record<string, string>).lights_fragment_begin = ShaderChunk.lights_fragment_begin.replace("vec3( 0, 0, 1 )", `vec3( 0.0, ${v.y.toFixed(4)}, ${v.z.toFixed(4)} )`); };
  if (o.p === "lava") {
    const m = new Mesh(new PlaneGeometry(2, 2), melt(1, 1, 1, burn));
    root.add(m);
    flat(new Vector3(0, 0, 5), [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, -0.1, 0]);
  } else if (o.p === "face") {
    seen(side === 0 ? 4.45 : side === 2 ? -1.15 : 0.6);
    // One face over its whole repeat (22 units), laid flat along the way he sees it.
    const lake = new Mesh(new PlaneGeometry(2 * H + 0.4, 88), melt(1.75, 24, 1.25));
    lake.geometry.rotateX(-Math.PI / 2); lake.position.set(0, -H - 0.17, -11); root.add(lake);
    for (const s of [1, 2, 3]) {
      const back = new Mesh(new PlaneGeometry(2 * H, 88), melt(1.75, 24, s === 2 ? 0.55 : 0.9));
      back.geometry.rotateX(-Math.PI / 2);
      back.applyMatrix4(sideTurn(s).multiply(new Matrix4().makeTranslation(0, -H - 0.13, -11)));
      root.add(back);
    }
    const turned = new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -LEN);
    for (let i = -2; i < 4; i++) {
      const z = -i * LEN, odd = ((i % 2) + 2) % 2, f = odd ? turned : new Matrix4();
      put(cave, "floor", cooled, sideMatrix(0, z).multiply(f));
      put(roof, odd ? "wallB" : "wallA", dull, sideMatrix(1, z).multiply(f));
      put(roof, odd ? "wallA" : "wallB", dull, sideMatrix(3, z).multiply(f));
      put(roof, "roof", rock, sideMatrix(2, z).multiply(f));
      for (const [n, sx, sy] of [["bank", 1, -1], ["bank", -1, -1], ["crown", 1, 1], ["crown", -1, 1]] as const)
        put(roof, n, n === "crown" ? rock : heap, new Matrix4().makeTranslation(sx * (H + 0.05), sy * (H + 0.05), z).multiply(new Matrix4().makeScale(-sx, -sy, 1)));
    }
    for (let i = -4; i < 12; i++) for (const sx of [-1, 1]) {
      const l = new PointLight("#FF7A3A", 3.5, 7, 1.8);
      l.position.set(sx * (H - 0.40), -H + 0.55, -i * 5.5 + 2.75);
      if (l.position.z < 16 && l.position.z > -36) root.add(l);
    }
    if (o.i) for (let i = -2; i < 9; i++) for (const sx of [-1, 1]) { // the cold crystals in the roof's corners, their light on the stone round them
      const l = new PointLight("#3FA0FF", o.i, 6, 1.5);
      l.position.set(sx * (H - 1.1), H - 1.0, -i * 3.6 - (sx > 0 ? 1.8 : 0));
      root.add(l);
    }
    renderer.localClippingEnabled = true; // the face itself and what stands at its foot
    root.traverse((q) => { const m = (q as Mesh).material as Material | undefined; if (m) m.clippingPlanes = [new Plane(new Vector3(0, -1, 0), -H + 0.8)]; });
    const k = 3;
    flat(new Vector3(0, -H + (side === 0 ? 4.45 : side === 2 ? 1.15 : 2.8), 14), [1 / H, 0, 0, 0], [0, k / 11, -1 / 11, (k * H) / 11 - 1], [0, -0.12, 0, -0.2]);
  } else if (o.p === "patch") {
    // A dealt surface (pads.glb): crystal, rough, crumbling, gold, and gold once landed on.
    seen(4.45);
    const pads = await loadProps(`${base}/pads.glb`), n = o.i!, L = pads.get(`pad${n}`)!;
    L.geometry.computeBoundingBox();
    const bed = new Mesh(new PlaneGeometry(2 * H - 0.35, 12), new MeshStandardMaterial({ color: n === 4 ? "#6A3A00" : n === 1 ? "#06206A" : n === 3 ? "#0C0605" : "#0E1013", roughness: 1 }));
    bed.geometry.rotateX(-Math.PI / 2); bed.position.set(0, -H + 0.18, -5.5); root.add(bed);
    put(pads, `pad${n}`, mats[n]!, new Matrix4().makeTranslation(0, -H + 0.12, 0));
    if (n === 1 || n === 4) for (const z of [-2, -6, -10]) { const l = new PointLight(n === 4 ? "#FFC24A" : "#3FA8FF", n === 4 ? 14 : 8, 7, 1.6); l.position.set(0, -H + 1.2, z); root.add(l); }
    flat(new Vector3(0, -H + 4.45, 14), [1 / (H - 0.2), 0, 0, 0], [0, 3 / 5.5, -1 / 5.5, (3 * (H - 0.3)) / 5.5 - 1], [0, -0.12, 0, -0.2]);
  } else if (o.p === "row") {
    // One row of the dealt spikes, seen from a little above its foot; `i` picks which row of the long bed.
    alpha = true;
    const spikeMat = obsidian(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, envMapIntensity: 0.35, side: DoubleSide, flatShading: true }));
    const g = roof.get("spikes12")!.geometry.clone(), at = g.getAttribute("position"), ix = g.getIndex()!, keep: number[] = [], z0 = -0.56 * (o.i! + 0.5);
    for (let t = 0; t < ix.count; t += 3) {
      const v = [0, 1, 2].map((q) => ix.getX(t + q)), low = v.reduce((a, q) => a + at.getZ(q) / 3, 0);
      if (Math.abs(low - z0) < 0.29) keep.push(...v);
    }
    g.setIndex(keep);
    const m = new Mesh(g, spikeMat);
    m.position.set(0, -H + 0.10, 0);
    root.add(m);
    const s = 0.24, hh = 0.80; // 1.6 units tall, its foot 0.1 up
    flat(new Vector3(0, -H + 4.45, 11.8), [1 / H, 0, 0, 0], [0, 1 / hh, -s / hh, (H - 0.1) / hh + (s * z0) / hh - 0.875], [0, 0, -0.2, -0.3]);
  } else if (o.p === "sill") {
    alpha = true;
    put(roof, "sill_spikes3", new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, envMapIntensity: 1 }), new Matrix4().makeTranslation(0, -H + 0.10, 0));
    const s = 0.24, hh = 0.25;
    flat(new Vector3(0, -H + 4.45, 11.8), [1 / H, 0, 0, 0], [0, 1 / hh, -s / hh, (H - 0.1) / hh - 0.4], [0, 0, -0.2, -0.3]);
  } else if (o.p === "cluster") {
    alpha = true;
    const m = lit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2, flatShading: true }), 0.55);
    put(cave, `cluster${o.i}`, m, new Matrix4());
    const l = new PointLight("#3FA0FF", 9, 5, 1.6); l.position.set(0.4, 1.4, 1.2); root.add(l);
    flat(new Vector3(0, 0.4, 14), [1 / 0.6, 0, 0, 0], [0, 1 / 0.6, 0, -0.85], [0, 0, -0.2, 0]);
  } else if (o.p === "him") {
    alpha = true;
    const cap = await loadProps(`${base}/captain-${o.pose}.glb`), sc = o.scale ?? 0.92, feet = new Vector3(0, -H + 0.12, 0);
    const him = runner(cap, { at: feet, quarter: 0, scale: sc, turn: o.turn, grounded: false });
    him.traverse((q) => { if ((q as { isSprite?: boolean }).isSprite) q.visible = false; });
    root.add(him);
    for (const [x, z, n, r] of [[-2.1, 0.6, 7, 4.2], [2.1, 0.6, 7, 4.2], [-1.6, -2.2, 7, 6], [1.6, -2.2, 7, 6]] as const) root.add(lamp(z > 0 ? "#FF7A24" : "#FF9A48", n, r, feet.clone().add(new Vector3(x, z > 0 ? 0.55 : 0.5, z))));
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) { const l = new PointLight("#FF7A3A", 3.5, 7, 1.8); l.position.set(sx * (H - 0.4), -H + 0.55, 1.6 - i * 5.2); root.add(l); }
    // The play camera's own lens on a window round him: 2.8 units across at his feet, from 0.35 under them.
    const near = 0.1, far = 60, d = eye.z, e = eye.y, hw = 1.4, lo = -H + 0.12 - 0.35 - e, hi = lo + 2.8;
    camera.position.copy(eye); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(true);
    camera.projectionMatrix.makePerspective((-hw * near) / d, (hw * near) / d, (hi * near) / d, (lo * near) / d, near, far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  canvas.width = o.w; canvas.height = o.h;
  renderer.setPixelRatio(1); renderer.setSize(o.w, o.h, false);
  renderer.setClearColor(0x000000, 0);
  scene.background = null;
  const rt = new WebGLRenderTarget(o.w, o.h, { samples: 4, type: HalfFloatType });
  camera.matrixAutoUpdate = false;
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, camera);
  const q = new Scene();
  q.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { t: { value: rt.texture } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", depthTest: false, depthWrite: false,
    fragmentShader: o.pass === "alpha" ? "varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = vec4(vec3(clamp(texture2D(t, v).a, 0.0, 1.0)), 1.0); }"
      : `varying vec2 v; uniform sampler2D t; void main(){ vec4 k = texture2D(t, v); gl_FragColor = vec4(${alpha ? "k.rgb / max(k.a, 0.02)" : "k.rgb"}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  })));
  if (o.pass === "alpha") renderer.toneMapping = NoToneMapping;
  renderer.setRenderTarget(null);
  renderer.render(q, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
}
export async function shoot(canvas: HTMLCanvasElement, s: Shot, base: string): Promise<void> {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => {})!;
  const { scene, renderer, camera } = host;
  const course = (await (await fetch(`${base}/cave-${s.course}.json`)).json()) as { haz: Span[]; patches: Span[] };
  course.haz = []; course.patches = [];
  const cave: PropSet = await loadProps(`${base}/cave-${s.course}.glb`);
  const roof: PropSet = await loadProps(`${base}/roof.glb`); // solid blocks, cut and finished as the floor's are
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
  scene.add(new HemisphereLight("#8C9CC8", "#8A5A48", 0.70));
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
  const bounce = new DirectionalLight("#D89078", 0.70); // the lake's light coming up: it shows the roof's stone
  bounce.position.set(0, -10, 7);
  scene.add(bounce);
  const deep = new DirectionalLight(outside ? "#FFF0D6" : "#BFE2FF", outside ? 0.5 + 2.4 * open : 0.9);
  deep.position.set(0, 0.5, -20);
  scene.add(deep);
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) {
    const l = new PointLight("#FF7A3A", i === 0 ? 4 : 3.5, 7, 1.8);
    l.position.set(sx * (H - 0.40), -H + 0.55, 1.6 - i * 5.2);
    if (l.position.z > zm) scene.add(l);
  }

  const rock = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, envMapIntensity: 0.8 });
  const cooled = new MeshStandardMaterial({ vertexColors: true, color: "#8A8488", roughness: 0.85, metalness: 0, envMapIntensity: 0.6 }); // cooled stone: dark, so open melt beside it blazes
  const heap = new MeshStandardMaterial({ vertexColors: true, color: "#8C8688", roughness: 0.95, flatShading: true, side: DoubleSide });
  const dull = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.45 }); // the walls: no shine, no light of their own
  const mats: Record<number, Material> = {
    1: lit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2, flatShading: true }), 0.62),
    2: lit(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.26),
    3: lit(new MeshStandardMaterial({ vertexColors: true, color: "#B4ACA4", roughness: 0.9 }), 0.09),
  };
  const spikeMat = obsidian(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, envMapIntensity: 0.35, side: DoubleSide, fog: false, flatShading: true }));
  spikeMat.transparent = true; // drawn after the shafts of light, so gold never washes over them
  const sillMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, envMapIntensity: 1.0 });
  const goldMat = lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.55, envMapIntensity: 2.6 }), 0.50);
  const goldWon = lit(new MeshStandardMaterial({ vertexColors: true, color: "#A89A80", roughness: 0.4, metalness: 0.4, envMapIntensity: 0.9 }), 0.12); // the same gold once he stands on it: it has done its calling
  const kerbMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const clusterMat = lit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2, flatShading: true }), 0.55);
  const lava = lavaTexture(), burn = lavaTexture(BURN);
  const melt = (rx: number, ry: number, k = 1, of = lava) => {
    const t = of.clone();
    t.repeat.set(rx, ry);
    t.offset.set(rx * 0.37, ry * 0.21 + s.tick * 0.0021);
    t.needsUpdate = true;
    return new MeshBasicMaterial({ map: t, color: new Color(k, k, k), toneMapped: false, fog: of === lava });
  };

  const put = (name: string, mat: Material, m: Matrix4, cast = false): Mesh => {
    const p = roof.get(name) ?? cave.get(name);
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

  // The cave: a causeway of slabs over a lake of lava, its skin cooled dark; plain stone walls and roof, so only what hurts burns.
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
    put("floor", cooled, sideMatrix(0, z).multiply(f));
    put(odd ? "wallB" : "wallA", dull, sideMatrix(1, z).multiply(f));
    put(odd ? "wallA" : "wallB", dull, sideMatrix(3, z).multiply(f));
    put("roof", rock, sideMatrix(2, z).multiply(f));
    // boulders: low banks in the rivers at the foot of each wall, great blocks where the walls meet the roof
    for (const [n, sx, sy] of [["bank", 1, -1], ["bank", -1, -1], ["crown", 1, 1], ["crown", -1, 1]] as const)
      put(n, n === "crown" ? rock : heap, new Matrix4().makeTranslation(sx * (H + 0.05), sy * (H + 0.05), z).multiply(new Matrix4().makeScale(-sx, -sy, 1)));
  }
  for (let i = 0; i < 16; i++) for (const sx of [-1, 1]) if (2.5 - i * 2.4 > zm + 1) halo(new Vector3(sx * (H - 0.42), -H + 0.10, 2.5 - i * 2.4), 2.2, 1.2, "#FF5A1A", 0.045);

  // The course, as dealt.
  const near = view === "in" ? 2.2 : 30;
  for (const h of course.haz) {
    const z = zAt(h.a), L = (h.b - h.a) * TICK;
    if (z - L > near) continue;
    if (!h.k && view === "in" && z - L > 0.4 && ((Math.round(now.q) % 4) + 4) % 4 === h.w) continue; // a row he has cleared on his own wall sinks away, so it never hides him
    if (h.k) {
      const pl = new Mesh(new PlaneGeometry(2 * H - 0.3, L), melt(1.5, L / 3.6, 1.15, burn));
      (pl.material as Material).userData.kills = true;
      pl.geometry.rotateX(-Math.PI / 2);
      pl.applyMatrix4(sideMatrix(h.w, 0).multiply(new Matrix4().makeTranslation(0, 0.10, z - L / 2)));
      scene.add(pl);
      const l = new PointLight(DANGER, 14, 6, 1.7);
      l.position.set(0, -H + 1.1, z - L / 2).applyMatrix4(sideTurn(h.w));
      scene.add(l);
      halo(new Vector3(0, -H + 0.3, z - 0.4).applyMatrix4(sideTurn(h.w)), h.w % 2 ? 2.4 : 7.5, h.w % 2 ? 7.5 : 2.4, DANGER, 0.16);
      continue;
    }
    const rows = Math.max(2, Math.round(L / 0.56));
    const m = sideMatrix(h.w, z);
    put(`spikes${rows}`, spikeMat, m.clone().multiply(new Matrix4().makeTranslation(0, 0.10, 0)), true).renderOrder = 1.6;
    put(`sill_spikes${rows}`, sillMat, m.clone().multiply(new Matrix4().makeTranslation(0, 0.10, 0)), true);
    const bed = new Mesh(new PlaneGeometry(2 * H - 0.75, rows * 0.56), melt(1.4, rows * 0.16, 0.9, burn)); // the melt they broke out of, seen between them
    bed.geometry.rotateX(-Math.PI / 2);
    bed.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, 0.16, -rows * 0.28)));
    scene.add(bed);
    for (let q = 0; q < rows; q += 3) halo(new Vector3(0, -H + 0.35, z - 0.1 - q * 0.56).applyMatrix4(sideTurn(h.w)), h.w % 2 ? 2.2 : 6, h.w % 2 ? 6 : 2.2, DANGER, 0.035);
  }
  // A stretch he is already on, or that has slid by overhead, no longer calls to him: its light goes out.
  const under = (w: number, z: number) => z > 0 && ((((Math.round(now.q) - w) % 4) + 4) % 4) === 0; // the face he stands on, once he is on that stretch
  const past = (w: number, z: number) => z > 1.2 && Math.abs(Math.round(w - now.q)) % 2 === 0;
  course.patches.forEach((p, i) => {
    const L = (p.b - p.a) * TICK, z0 = zAt(p.a);
    if (z0 - L > (view === "in" ? 9 : 30)) return;
    if (p.gold && past(p.w, z0) && Math.abs(Math.round(p.w - now.q)) % 4 === 2) return;
    const m = sideMatrix(p.w, z0).multiply(new Matrix4().makeTranslation(0, 0.12, 0));
    const bed = new Mesh(new PlaneGeometry(2 * H - 0.35, L - 0.1), new MeshStandardMaterial({ color: p.gold ? "#6A3A00" : p.k === 1 ? "#06206A" : p.k === 3 ? "#0C0605" : "#0E1013", roughness: 1 }));
    bed.geometry.rotateX(-Math.PI / 2);
    bed.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, 0.06, -L / 2)));
    scene.add(bed);
    put(`patch${i}`, p.gold ? (under(p.w, z0) ? goldWon : goldMat) : mats[p.k]!, m);
    const mid = z0 - L / 2;
    if (p.gold && mid < -5.6) for (const [k, o] of [[4.6, 0.26], [2.2, 0.36]] as const) halo(new Vector3(0, -H + 0.7, mid).applyMatrix4(sideTurn(p.w)), p.w % 2 ? k * 0.6 : k, p.w % 2 ? k : k * 0.6, "#FFC02E", o * ease(-5.6, -8.4, mid));
    put(`kerb${i}`, p.gold ? (under(p.w, z0) ? goldWon : goldMat) : kerbMat, m, true);
    if (p.k === 1 || p.gold) {
      const l = new PointLight(p.gold ? "#FFC24A" : "#3FA8FF", p.gold ? (under(p.w, z0) ? 5 : 30) : 14, 7, 1.6);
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
    if (z - L > near || past(w, z) || under(w, z)) return;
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
  for (const p of course.patches) if (p.gold) rails(p.w, p.a, p.b, "#FFD43A", "#FFB21E", 0.12, 1.5, 0.08);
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
  for (let i = 0; i < 0; i++) {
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
      const l = new PointLight("#FFB884", 36, 14, 1.4); // lava light on the carved face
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

  // The runner stands in the world itself: the same lights, the same air, his weight on the stone.
  const him = view === "in" ? scene : day, feet = s.at ? new Vector3(...s.at) : foot(s.tick, 0, (now.air < 0.02 ? -0.01 : 0.04) - now.air * (now.from >= 0 ? 1.05 : 0.35) * s.scale);
  him.add(runner(cap, { at: feet, quarter: s.at ? 0 : now.q, scale: s.scale, turn: s.turn, grounded: now.air < 0.02 && s.pose !== "CELEBRATE" && s.pose !== "TUMBLE", sun: view !== "in" }));
  if (view === "in") {
    const by = (x: number, y: number, z: number) => new Vector3(x, y, 0).applyAxisAngle(upq, (now.q * Math.PI) / 2).add(feet).setZ(feet.z + z);
    him.add(lamp("#FF7A24", 7, 4.2, by(-2.1, 0.55, 0.6)), lamp("#FF7A24", 7, 4.2, by(2.1, 0.55, 0.6)), lamp("#FF9A48", 7, 6, by(-1.6, 0.5, -2.2)), lamp("#FF9A48", 7, 6, by(1.6, 0.5, -2.2)));
    const ice = course.patches.filter((p) => p.k === 1 && zAt(p.a) > -14 && zAt(p.b) < 2).map((p) => ({ w: p.w, z: Math.min(-0.4, (zAt(p.a) + Math.max(zAt(p.b), -14)) / 2) }))[0];
    if (ice) him.add(lamp("#58B4FF", 26, 9, new Vector3(0, -H + 1.4, Math.max(ice.z, -2.6)).applyMatrix4(sideTurn(ice.w))));
  }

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
      return sum.divideScalar(k).setZ((view === "in" && now.air < 0.05 ? 0.62 : 0.10) + v * T * TICK); // from just behind his heels, so the boots and their shadow stay clear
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
        px.set([255, 255, 255, Math.round(255 * Math.max(0, Math.pow(1 - u, soft) - 0.02) * Math.min(1, Math.max(0, v - 0.07) * 9) * (1 - 0.35 * v))], (j * 128 + i) * 4);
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
      const q = i / 90, sp = new Sprite(new SpriteMaterial({ map: glow, color: "#0AA6FF", transparent: true, opacity: 0.085 * s.streak * Math.min(1, Math.max(0, q - 0.05) * 6), depthWrite: false, fog: false, toneMapped: false }));
      sp.position.copy(path(q, 0)); sp.scale.setScalar((0.55 + 1.15 * Math.min(1, q * 3)) * (s.scale / 1.4)); sp.renderOrder = 2;
      home.add(sp);
    }
    const wide = s.scale / 1.4; // as wide as he is
    for (const off of [-0.17, 0.17]) {
      ribbon(0.20 * wide, "#19D8FF", 0.95, 1.3, off * wide);
      ribbon(0.07 * wide, "#F2FEFF", 1.0, 0.8, off * wide);
    }
  }
  if (s.hit) { // hot stone struck off the spike
    const p = foot(s.tick, 0, 0.9).setZ(-0.7), n = new Vector3(0, 1, 0).applyAxisAngle(upq, (now.q * Math.PI) / 2);
    halo(p, 3.4, 3.4, "#FF7A24", 0.65, scene, true, -1);
    halo(p, 1.3, 1.3, "#FFF0C0", 0.9, scene, true, -1);
    for (let i = 0; i < 46; i++) {
      const d = new Vector3(rnd() - 0.5, rnd() - 0.5, (rnd() - 0.3) * 0.6).normalize().add(n.clone().multiplyScalar(0.5)).normalize();
      ember(p.clone().addScaledVector(d, 0.5 + Math.pow(rnd(), 0.8) * 2.0), 0.016 + rnd() * 0.022, d.clone().negate(), scene);
    }
  }

  if (s.mask) { // the glance test: what kills in white, all else in black
    const kills = new Set<unknown>([spikeMat]), white = new MeshBasicMaterial({ color: "#fff", fog: false, toneMapped: false, side: DoubleSide }), black = new MeshBasicMaterial({ color: "#000", fog: false, side: DoubleSide });
    scene.background = new Color("#000");
    scene.traverse((o) => { const m = o as Mesh; if ((o as { isSprite?: boolean }).isSprite) o.visible = false; else if (m.isMesh) { const k = kills.has(m.material) || (m.material as Material).userData.kills; if (!k && (m.material as Material).transparent) o.visible = false; else m.material = k ? white : black; } });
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
}


(window as unknown as { bake: typeof bake; shoot: typeof shoot }).bake = bake;
(window as unknown as { shoot: typeof shoot }).shoot = shoot;
