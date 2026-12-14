/**
 * The 3D engine's model loader (14 Dec 2026; display only): one GLTFLoader, each .glb fetched once per visit. The
 * pipeline (scripts/three-art) writes KHR_mesh_quantization and WebP textures, which GLTFLoader reads natively, so no
 * decoder (Draco, meshopt) is ever downloaded. Props are the file's top-level meshes, by name.
 */
import { Float32BufferAttribute, type BufferGeometry, type Material, type Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface Prop {
  geometry: BufferGeometry;
  material: Material | Material[];
}

export type PropSet = ReadonlyMap<string, Prop>;

let loader: GLTFLoader | null = null;
const loads = new Map<string, Promise<PropSet>>();

/** The props in a .glb (cached by URL); rejects when the file can't be fetched or parsed. */
export function loadProps(url: string): Promise<PropSet> {
  let p = loads.get(url);
  if (!p) {
    loader ??= new GLTFLoader();
    p = loader.loadAsync(url).then((gltf) => {
      const out = new Map<string, Prop>();
      gltf.scene.traverse((o) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh) return;
        // A node carries the quantization's scale; bake it into the geometry so each prop is in its own unit frame.
        mesh.updateMatrixWorld(true);
        const geometry = toFloat(mesh.geometry.clone());
        geometry.applyMatrix4(mesh.matrixWorld);
        geometry.computeBoundingBox();
        out.set(mesh.name || mesh.geometry.name, { geometry, material: mesh.material });
      });
      return out;
    });
    p.catch(() => loads.delete(url));
    loads.set(url, p);
  }
  return p;
}

/**
 * Quantized attributes (normalized int16 / int8 / uint16) to float, once at load: a transform applied to a normalized
 * attribute would clamp at 1, and the props are small, so floats cost little and keep every later use simple.
 */
function toFloat(g: BufferGeometry): BufferGeometry {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name);
    if (a.array instanceof Float32Array) continue;
    const out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(name, new Float32BufferAttribute(out, a.itemSize));
  }
  return g;
}
