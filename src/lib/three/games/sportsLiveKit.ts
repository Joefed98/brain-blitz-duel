/**
 * Small parts the signed sports views share (curling3dHall.ts, homerun3dPark.ts; display only): a seeded stream, a soft
 * glow, every glow in one draw, and shafts of light.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type IUniform,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** What a view made and must give back. */
export type Owned = { dispose(): void }[];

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

/** A soft round glow, 0 to 1 in its red. */
export function glowTexture(owned: Owned): Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const r = Math.hypot(x - 63.5, y - 63.5) / 63.5;
      const v = r >= 1 ? 0 : Math.pow(1 - r, 2.2) * 0.72 + Math.exp(-r * r * 38) * 0.28;
      const i = (y * 128 + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * v);
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const made = new CanvasTexture(c);
  made.colorSpace = NoColorSpace;
  owned.push(made);
  return made;
}

/** Every flood's glow in one draw: cards that face the camera, each with its own place, size, colour and brightness. */
export class Glows {
  readonly mesh: Mesh;
  private readonly at: InstancedBufferAttribute;
  private readonly ink: InstancedBufferAttribute;
  n = 0;
  constructor(max: number, map: Texture, owned: Owned) {
    const g = new InstancedBufferGeometry();
    const q = new PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute("position", q.getAttribute("position"));
    g.setAttribute("uv", q.getAttribute("uv"));
    this.at = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage);
    this.ink = new InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage);
    g.setAttribute("iAt", this.at);
    g.setAttribute("iInk", this.ink);
    const m = new ShaderMaterial({
      uniforms: { map: { value: map } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader:
        "attribute vec4 iAt;attribute vec3 iInk;varying vec2 v;varying vec3 c;void main(){v=uv;c=iInk;vec4 p=viewMatrix*vec4(iAt.xyz,1.);p.xy+=position.xy*iAt.w;gl_Position=projectionMatrix*p;}",
      fragmentShader: "uniform sampler2D map;varying vec2 v;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(map,v).r,1.);\n#include <colorspace_fragment>\n}",
    });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    owned.push(g, m, q);
  }
  begin(): void {
    this.n = 0;
  }
  add(p: Vector3, size: number, c: Color, k: number): void {
    if (k <= 0.004) return;
    const i = this.n++;
    this.at.setXYZW(i, p.x, p.y, p.z, size);
    this.ink.setXYZ(i, c.r * k, c.g * k, c.b * k);
  }
  end(): void {
    (this.mesh.geometry as InstancedBufferGeometry).instanceCount = this.n;
    this.at.needsUpdate = this.ink.needsUpdate = true;
    this.mesh.visible = this.n > 0;
  }
}

/** Soft cones of light, one draw a set. */
export function shafts(list: readonly { a: Vector3; b: Vector3; r0: number; r1: number; near?: number }[], colour: string, pow: number, owned: Owned): { mesh: Mesh; k: IUniform<number>; hold: IUniform<number> } {
  const parts = list.map(({ a, b, r0, r1, near = 0 }) => {
    const L = a.distanceTo(b);
    const g = new CylinderGeometry(r0, r1, L, 20, 1, true);
    const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), a.clone().sub(b).normalize()), new Vector3(1, 1, 1));
    g.applyMatrix4(m);
    g.setAttribute("near", new BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(near), 1));
    return g;
  });
  const g = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  const k = { value: 1 };
  const hold = { value: 1 };
  const m = new ShaderMaterial({
    uniforms: { c: { value: new Color(colour) }, o: k, hold, p: { value: pow } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    vertexShader:
      "attribute float near;uniform float hold;varying vec2 v;varying vec3 n,e;varying float s;void main(){v=uv;s=mix(1.,hold,near);vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}",
    fragmentShader:
      "uniform vec3 c;uniform float o,p;varying vec2 v;varying vec3 n,e;varying float s;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),p);gl_FragColor=vec4(c*f*o*s*v.y*v.y,1.);\n#include <colorspace_fragment>\n}",
  });
  owned.push(g, m);
  const mesh = new Mesh(g, m);
  mesh.renderOrder = 19;
  mesh.frustumCulled = false;
  return { mesh, k, hold };
}

