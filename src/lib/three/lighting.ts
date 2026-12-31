/**
 * Lighting presets for 3D arcade views (14 Dec 2026; display only). Each adds a soft environment (three.js's
 * RoomEnvironment through PMREM, for reflections on brass, glass and lacquer) and a few direct lights to a scene.
 * Directions are in scene space (y up, −z the top of the screen), so "upper left" means the lamp is above the board's
 * top-left corner, as in the 2D art's screen-fixed lamp.
 */
import { AmbientLight, Color, DirectionalLight, HemisphereLight, MeshLambertMaterial, PMREMGenerator, type Material, type Mesh, type MeshStandardMaterial, type Scene, type Texture, type WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type LightingPreset = "lamp" | "studio" | "sunset" | "night";

interface PresetSpec {
  env: number;
  key: { colour: string; intensity: number; dir: [number, number, number] };
  fill: { sky: string; ground: string; intensity: number };
  ambient: number;
}

export const LIGHTING: Readonly<Record<LightingPreset, PresetSpec>> = {
  /** A warm desk lamp over the upper left (Tilt's walnut table). */
  lamp: { env: 0.4, key: { colour: "#FFE2B8", intensity: 1.6, dir: [-0.45, 1, -0.55] }, fill: { sky: "#FFF1DC", ground: "#2B1A10", intensity: 0.5 }, ambient: 0.08 }, // design-lint-ignore: 3D game art (light colours, never page chrome)
  /** Even, neutral light (sports courts, tables). */
  studio: { env: 0.8, key: { colour: "#FFFFFF", intensity: 1.8, dir: [-0.3, 1, -0.4] }, fill: { sky: "#FFFFFF", ground: "#30343C", intensity: 0.7 }, ambient: 0.1 }, // design-lint-ignore: 3D game art (light colours, never page chrome)
  /** Low, warm sun from the side (racing, golf). */
  sunset: { env: 0.5, key: { colour: "#FFB070", intensity: 2.6, dir: [-0.9, 0.45, -0.3] }, fill: { sky: "#7A8CC8", ground: "#3A2418", intensity: 0.45 }, ambient: 0.06 }, // design-lint-ignore: 3D game art (light colours, never page chrome)
  /** Cool moonlight with dark ground (space, night games). */
  night: { env: 0.3, key: { colour: "#BFD4FF", intensity: 1.2, dir: [0.3, 1, -0.5] }, fill: { sky: "#283A66", ground: "#05060A", intensity: 0.35 }, ambient: 0.05 }, // design-lint-ignore: 3D game art (light colours, never page chrome)
};

/** Filter the room once. The caller owns the resulting map. */
export function roomMap(renderer: WebGLRenderer) {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    return pmrem.fromScene(room, 0.04);
  } finally {
    room.dispose();
    pmrem.dispose();
  }
}

/** Adds the preset to `scene`. Cleanup also owns the environment, including a supplied map. */
export function applyLighting(
  renderer: WebGLRenderer,
  scene: Scene,
  preset: LightingPreset,
  span = 1000,
  shadow?: { centre: [number, number, number]; half: number; mapSize?: number; radius?: number },
  env: Texture = roomMap(renderer).texture,
): () => void {
  const spec = LIGHTING[preset];
  scene.environment = env;
  scene.environmentIntensity = spec.env;
  const key = new DirectionalLight(new Color(spec.key.colour), spec.key.intensity);
  key.position.set(spec.key.dir[0] * span, spec.key.dir[1] * span, spec.key.dir[2] * span);
  if (shadow && renderer.shadowMap.enabled) {
    // Soft shadows from the key light over a square of `half` round `centre` (the renderer's PCF soft map).
    key.target.position.set(...shadow.centre);
    key.position.add(key.target.position);
    key.castShadow = true;
    const cam = key.shadow.camera;
    cam.left = -shadow.half;
    cam.right = shadow.half;
    cam.top = shadow.half;
    cam.bottom = -shadow.half;
    cam.near = span * 0.5;
    cam.far = span * 1.8;
    key.shadow.mapSize.set(shadow.mapSize ?? 2048, shadow.mapSize ?? 2048);
    key.shadow.radius = shadow.radius ?? 4;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.4;
    key.target.updateMatrixWorld();
  }
  const fill = new HemisphereLight(new Color(spec.fill.sky), new Color(spec.fill.ground), spec.fill.intensity);
  const amb = new AmbientLight(0xffffff, spec.ambient);
  scene.add(key, key.target, fill, amb);
  return () => {
    scene.remove(key, key.target, fill, amb);
    key.shadow.map?.dispose();
    key.dispose();
    fill.dispose();
    amb.dispose();
    scene.environment = null;
    env.dispose();
  };
}

/** Places the key light relative to a target point (views whose scene is not at the origin). */
export function aimKeyLight(scene: Scene, target: [number, number, number]): void {
  scene.traverse((o) => {
    if (o instanceof DirectionalLight) {
      o.target.position.set(target[0], target[1], target[2]);
      o.position.add(o.target.position);
      o.target.updateMatrixWorld();
    }
  });
}

/**
 * The light tier (software GL only, host.ts `software`): every lit (standard / physical) material in `root` becomes a
 * Lambert one with the same colour, texture, transparency and stencil, a fraction of the per-pixel cost. Call once the
 * scene is built and again for anything added later; a material already converted is left alone.
 */
export function liteMaterials(root: { traverse(fn: (o: unknown) => void): void }): void {
  const done = new WeakMap<Material, Material>();
  const conv = (m: Material): Material => {
    const x = m as MeshStandardMaterial & { isMeshStandardMaterial?: boolean };
    if (!x.isMeshStandardMaterial) return m;
    let l = done.get(m);
    if (!l) {
      const lam = new MeshLambertMaterial({ color: x.color, map: x.map, transparent: x.transparent, opacity: x.opacity, depthWrite: x.depthWrite, side: x.side });
      lam.stencilWrite = x.stencilWrite;
      lam.stencilRef = x.stencilRef;
      lam.stencilFunc = x.stencilFunc;
      lam.stencilZPass = x.stencilZPass;
      lam.userData["liteOf"] = m.uuid;
      done.set(m, lam);
      l = lam;
    }
    return l;
  };
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || mesh.userData["lite"]) return;
    mesh.userData["lite"] = 1;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
  });
}
