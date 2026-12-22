/** What the two 3D mockups share: the repo's own engine (host, lighting, projection, loader) set to a camera fitted to the screen. */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { createHost, type ThreeHost } from "@/lib/three/host";
import { loadProps, type PropSet } from "@/lib/three/loader";
import {
  cameraMatrices,
  project,
  type CameraMatrices,
  type CameraPose,
  type Vec3,
} from "@/lib/three/projection";

export type { PropSet };
export { loadProps };

export function host(canvas: HTMLCanvasElement): ThreeHost {
  const h = createHost(canvas, () => undefined);
  if (!h) throw new Error("WebGL did not start");
  return h;
}

/** A camera leaned `lean`° back from straight down, near enough that `span` (at y = 0, its near edge) fills the width, the point `mid` at `at` px down. */
export function fitCamera(o: {
  w: number;
  h: number;
  lean: number;
  fov: number;
  mid: Vec3;
  at: number;
  corners: Vec3[];
  margin: number;
}): CameraMatrices {
  const a = (o.lean * Math.PI) / 180;
  const make = (d: number, down: number): CameraMatrices => {
    const pose: CameraPose = {
      eye: [o.mid[0], o.mid[1] + Math.cos(a) * d, o.mid[2] + Math.sin(a) * d],
      target: o.mid,
      fovY: o.fov,
      near: d * 0.1,
      far: d * 5,
      centreDown: down,
    };
    return cameraMatrices(pose, o.w, o.h);
  };
  let lo = 1,
    hi = 4000;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2,
      cam = make(m, o.at / o.h);
    const wide = Math.max(...o.corners.map((p) => Math.abs(project(cam, p).x - o.w / 2)));
    if (wide > o.w / 2 - o.margin) lo = m;
    else hi = m;
  }
  return make(hi, o.at / o.h);
}

/** A prop as a mesh, its materials copied so each can be coloured on its own. */
export function prop(
  set: PropSet,
  name: string,
  paint: Record<string, (m: MeshPhysicalMaterial) => void> = {},
): Mesh {
  const p = set.get(name);
  if (!p) throw new Error(`no model ${name}`);
  const copy = (m: Material) => {
    const c = new MeshPhysicalMaterial();
    MeshStandardMaterial.prototype.copy.call(c, m as MeshStandardMaterial);
    const phys = m as MeshPhysicalMaterial;
    if (phys.clearcoat) {
      c.clearcoat = phys.clearcoat;
      c.clearcoatRoughness = 0.08;
    }
    c.name = m.name;
    paint[m.name]?.(c);
    return c;
  };
  const mesh = new Mesh(
    p.geometry,
    Array.isArray(p.material) ? p.material.map(copy) : copy(p.material),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export const tint =
  (hex: string, glow = 0) =>
  (m: MeshPhysicalMaterial) => {
    m.color = new Color(hex);
    m.emissive = new Color(hex);
    m.emissiveIntensity = glow;
  };

export function box(
  w: number,
  h: number,
  d: number,
  mat: Material,
  x: number,
  y: number,
  z: number,
): Mesh {
  const m = new Mesh(new BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export async function picture(url: string, repeat?: [number, number]): Promise<Texture> {
  const t = await new TextureLoader().loadAsync(url);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
export function painted(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const e = document.createElement("canvas");
  e.width = w;
  e.height = h;
  draw(e.getContext("2d")!);
  const t = new CanvasTexture(e);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Where a point of an object (its own frame) lands on the screen. */
export function at(cam: CameraMatrices, o: Object3D, p: Vec3): { x: number; y: number } {
  o.updateWorldMatrix(true, false);
  const e = o.matrixWorld.elements,
    q: Vec3 = [
      e[0]! * p[0] + e[4]! * p[1] + e[8]! * p[2] + e[12]!,
      e[1]! * p[0] + e[5]! * p[1] + e[9]! * p[2] + e[13]!,
      e[2]! * p[0] + e[6]! * p[1] + e[10]! * p[2] + e[14]!,
    ];
  return project(cam, q);
}
export { Group };
