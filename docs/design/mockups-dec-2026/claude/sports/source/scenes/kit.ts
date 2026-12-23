/**
 * Shared parts of the Sports mockup scenes (part B). Pictures only: never imported by the app.
 *
 * Every picture is one frame of the app's own 3D engine: `createHost` from src/lib/three/host.ts (its renderer, tone
 * mapping and shadow map, the full tier a phone's GPU draws), a camera from src/lib/three/projection.ts, and Blender
 * models read with three's GLTFLoader, as src/lib/three/loader.ts does. No post-processing passes: glow, haze and light
 * shafts are sprites and additive meshes, as today's sports views draw them.
 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createHost, type ThreeHost } from "../../../../../../../src/lib/three/host";

export { T };
export interface Size {
  w: number;
  h: number;
}
export interface Shot {
  name: string;
  run: (c: Ctx) => void | Promise<void>;
}
export interface Ctx {
  host: ThreeHost;
  scene: T.Scene;
  size: Size;
  /** Aims the camera: eye, target, vertical field of view (degrees), roll (degrees). */
  cam(eye: V3, at: V3, fov: number, roll?: number): T.PerspectiveCamera;
  hud: HTMLElement;
}
export type V3 = [number, number, number];

const loader = new GLTFLoader();
const cache = new Map<string, Promise<T.Group>>();
export async function glb(name: string): Promise<T.Group> {
  let p = cache.get(name);
  if (!p) {
    p = loader.loadAsync(`models/${name}.glb`).then((g) => {
      g.scene.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh) return;
        m.castShadow = m.receiveShadow = true;
      });
      return g.scene;
    });
    cache.set(name, p);
  }
  const src = await p;
  const c = src.clone(true);
  c.traverse((o) => {
    const m = o as T.Mesh;
    if (m.isMesh) m.material = (m.material as T.Material).clone();
  });
  return c;
}

/** Runs `fn` on every material called `name` under `o`. */
export function dressMat(
  o: T.Object3D,
  name: string,
  fn: (m: T.MeshPhysicalMaterial, mesh: T.Mesh) => void | T.Material,
): void {
  o.traverse((x) => {
    const m = x as T.Mesh;
    if (!m.isMesh) return;
    const mt = m.material as T.MeshPhysicalMaterial;
    if (mt.name.split(".")[0] !== name) return;
    const r = fn(mt, m);
    if (r) m.material = r;
  });
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tex(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  o: { linear?: boolean; repeat?: [number, number]; mirror?: boolean } = {},
): T.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = o.linear ? T.NoColorSpace : T.SRGBColorSpace;
  t.anisotropy = 16;
  if (o.repeat) {
    t.wrapS = t.wrapT = o.mirror ? T.MirroredRepeatWrapping : T.RepeatWrapping;
    t.repeat.set(...o.repeat);
  }
  return t;
}

export function mat(
  color: string,
  rough = 0.6,
  metal = 0,
  extra: Partial<T.MeshPhysicalMaterialParameters> = {},
): T.MeshPhysicalMaterial {
  return new T.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...extra });
}

export function mesh(
  g: T.BufferGeometry,
  m: T.Material | T.Material[],
  at?: V3,
  o: { cast?: boolean; recv?: boolean } = {},
): T.Mesh {
  const x = new T.Mesh(g, m);
  if (at) x.position.set(...at);
  x.castShadow = o.cast ?? true;
  x.receiveShadow = o.recv ?? true;
  return x;
}

/** A box, cylinder or tube between two points. */
export function rod(a: V3, b: V3, r: number, m: T.Material, seg = 10, r2 = r): T.Mesh {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b);
  const d = B.clone().sub(A);
  const x = mesh(new T.CylinderGeometry(r2, r, d.length(), seg), m);
  x.position.copy(A).add(B).multiplyScalar(0.5);
  x.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return x;
}

let glowT: T.CanvasTexture | null = null;
export function glowTex(): T.CanvasTexture {
  return (glowT ??= tex(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      r.addColorStop(t, `rgba(255,255,255,${Math.pow(1 - t, 2.6).toFixed(4)})`);
    }
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  }));
}
export function glow(color: string, size: number, op = 1, at?: V3, depth = true): T.Sprite {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex(),
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: op,
      depthWrite: false,
      depthTest: depth,
      fog: false,
    }),
  );
  s.scale.set(size, size, 1);
  if (at) s.position.set(...at);
  return s;
}

let shadeT: T.CanvasTexture | null = null;
function shadeTex(): T.CanvasTexture {
  return (shadeT ??= tex(
    128,
    128,
    (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0; i <= 16; i++) {
        const v = Math.round(255 * Math.pow(1 - i / 16, 1.7));
        r.addColorStop(i / 16, `rgb(${v},${v},${v})`);
      }
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    },
    { linear: true },
  ));
}
/** A soft dark contact patch under something standing on the ground. */
export function contact(at: V3, w: number, d: number, op = 0.5, yaw = 0): T.Mesh {
  const m = new T.Mesh(
    new T.PlaneGeometry(1.35, 1.35),
    new T.MeshBasicMaterial({
      alphaMap: shadeTex(),
      color: "#000",
      transparent: true,
      opacity: op,
      depthWrite: false,
      fog: false,
    }),
  );
  m.rotation.set(-Math.PI / 2, 0, yaw);
  m.scale.set(w, d, 1);
  m.position.set(...at);
  m.renderOrder = 1;
  return m;
}

/** An environment for reflections and soft fill: a vertical gradient with bright panels, prefiltered once. */
export function envFrom(
  host: ThreeHost,
  top: string,
  mid: string,
  low: string,
  panels: { dir: V3; size: number; color: string; power: number }[],
  k = 1,
): void {
  const s = new T.Scene();
  const g = new T.SphereGeometry(50, 48, 32);
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      a: { value: new T.Color(top) },
      b: { value: new T.Color(mid) },
      c: { value: new T.Color(low) },
    },
    vertexShader:
      "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader:
      "uniform vec3 a,b,c; varying vec3 p; void main(){ float y=p.y; vec3 q=y>0.? mix(b,a,pow(clamp(y,0.,1.),.6)) : mix(b,c,pow(clamp(-y*3.,0.,1.),.7)); gl_FragColor=vec4(q,1.); }",
  });
  s.add(new T.Mesh(g, m));
  for (const p of panels) {
    const q = new T.Mesh(
      new T.CircleGeometry(p.size, 24),
      new T.MeshBasicMaterial({
        color: new T.Color(p.color).multiplyScalar(p.power),
        side: T.DoubleSide,
      }),
    );
    q.position.copy(new T.Vector3(...p.dir).normalize().multiplyScalar(40));
    q.lookAt(0, 0, 0);
    s.add(q);
  }
  const pm = new T.PMREMGenerator(host.renderer);
  host.scene.environment = pm.fromScene(s, 0.02).texture;
  host.scene.environmentIntensity = k;
  pm.dispose();
}

/** A key light with a soft shadow over a square of `half` metres round `at`. */
export function sun(
  scene: T.Scene,
  color: string,
  power: number,
  from: V3,
  at: V3,
  half: number,
  o: { map?: number; radius?: number; far?: number; bias?: number; nb?: number } = {},
): T.DirectionalLight {
  const l = new T.DirectionalLight(color, power);
  l.position.set(at[0] + from[0], at[1] + from[1], at[2] + from[2]);
  l.target.position.set(...at);
  l.castShadow = true;
  const c = l.shadow.camera;
  c.left = c.bottom = -half;
  c.right = c.top = half;
  c.near = 0.5;
  c.far = o.far ?? new T.Vector3(...from).length() * 2.2;
  l.shadow.mapSize.set(o.map ?? 4096, o.map ?? 4096);
  l.shadow.radius = o.radius ?? 3;
  l.shadow.bias = o.bias ?? -0.0003;
  l.shadow.normalBias = o.nb ?? 0.02;
  scene.add(l, l.target);
  return l;
}

/** A big sky dome from a painted canvas (u right round, v from the horizon's underside up). */
export function dome(scene: T.Scene, t: T.Texture, r = 900, yaw = 0): T.Mesh {
  const m = new T.Mesh(
    new T.SphereGeometry(r, 64, 32),
    new T.MeshBasicMaterial({
      map: t,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  m.rotation.y = yaw;
  m.renderOrder = -10;
  scene.add(m);
  return m;
}

/** Value noise in canvas space, for skies, grass and wear. */
export function noise2(seed: number): (x: number, y: number) => number {
  const r = rng(seed),
    P = new Float32Array(65536).map(() => r());
  const h = (i: number, j: number) => P[((i & 255) << 8) | (j & 255)]!;
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    const a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return (
      (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) +
      (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b
    );
  };
}
export function fbm(n: (x: number, y: number) => number, x: number, y: number, o = 5): number {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * n(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    a *= 0.5;
  }
  return s;
}
/** Paints per pixel: fn returns [r,g,b] or [r,g,b,a] in 0…255. */
export function paint(
  w: number,
  h: number,
  fn: (x: number, y: number) => number[],
  o: Parameters<typeof tex>[3] = {},
): T.CanvasTexture {
  return tex(
    w,
    h,
    (g) => {
      const im = g.createImageData(w, h);
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          const c = fn(x, y);
          im.data[i] = c[0]!;
          im.data[i + 1] = c[1]!;
          im.data[i + 2] = c[2]!;
          im.data[i + 3] = c[3] ?? 255;
        }
      g.putImageData(im, 0, 0);
    },
    o,
  );
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const rgb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
export const mixc = (a: number[], b: number[], t: number) => [
  lerp(a[0]!, b[0]!, t),
  lerp(a[1]!, b[1]!, t),
  lerp(a[2]!, b[2]!, t),
];

export function deg(x: number): number {
  return (x * Math.PI) / 180;
}

/** Places a model: position, yaw (degrees), scale. */
export function put(scene: T.Object3D, o: T.Object3D, at: V3, yaw = 0, s = 1): T.Object3D {
  o.position.set(...at);
  o.rotation.y = deg(yaw);
  o.scale.setScalar(s);
  scene.add(o);
  return o;
}

export function makeCtx(canvas: HTMLCanvasElement, hud: HTMLElement, size: Size): Ctx {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => console.error("context lost"))!;
  const cam = (eye: V3, at: V3, fov: number, roll = 0) => {
    const c = host.camera;
    c.matrixAutoUpdate = true;
    c.matrixWorldAutoUpdate = true;
    c.fov = fov;
    c.aspect = size.w / size.h;
    c.near = 0.05;
    c.far = 2000;
    c.up.set(0, 1, 0);
    c.position.set(...eye);
    c.lookAt(...at);
    if (roll) c.rotateZ(deg(roll));
    c.updateMatrixWorld(true);
    c.updateProjectionMatrix();
    // hand the engine the finished matrices, exactly as a view does
    host.setCamera({
      proj: c.projectionMatrix.toArray(),
      view: c.matrixWorldInverse.toArray(),
    } as never);
    return c;
  };
  return { host, scene: host.scene, size, cam, hud };
}

/** Screen position (CSS px in the play area) of a scene point. */
export function screen(c: Ctx, p: V3): [number, number] {
  const v = new T.Vector3(...p).project(c.host.camera);
  return [((v.x + 1) / 2) * c.size.w, ((1 - v.y) / 2) * c.size.h];
}

/** Captain Joulz's armour (blender/soldier.py): black plate over black cloth, polished gold, a lit visor, a cloth cape. */
export function soldier(o: T.Object3D): T.Object3D {
  const set = (n: string, f: (k: T.MeshPhysicalMaterial) => void) => dressMat(o, `cj_${n}`, f);
  for (const n of ["armour", "shell"])
    set(n, (k) => {
      k.color.setRGB(1.2, 1.08, 0.94); // a true black: the sky's blue is not to turn it navy
      k.metalness = 0.12;
      k.roughness = 0.32;
      k.clearcoat = 0.8;
      k.clearcoatRoughness = 0.18;
    });
  for (const n of ["cloth", "glove", "seal"])
    set(n, (k) => {
      k.color.setRGB(1.35, 1.27, 1.16); // enough light in the black for the muscle under it to read
      k.sheen = 0.35;
      k.sheenColor = new T.Color("#8d93a0");
      k.sheenRoughness = 0.5;
    });
  for (const n of ["gold", "bolt"])
    set(n, (k) => {
      k.metalness = 0.35;
      k.roughness = 0.3;
      k.clearcoat = 0.6;
    });
  set("visor", (k) => {
    k.emissive = new T.Color("#0fb9e6");
    k.emissiveIntensity = 0.35;
    k.metalness = 0;
    k.roughness = 0.08;
    k.clearcoat = 1;
  });
  for (const n of ["cape", "capein", "emblem"])
    set(n, (k) => {
      k.metalness = 0;
      k.roughness = 0.6;
      k.sheen = 0.4;
      k.side = T.DoubleSide;
    });
  return o;
}
