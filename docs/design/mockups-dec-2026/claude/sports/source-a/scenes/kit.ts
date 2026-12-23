import * as T from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { createHost, applyToThreeCamera, type ThreeHost } from "@/lib/three/host";
import {
  cameraMatrices,
  project,
  type CameraPose,
  type CameraMatrices,
} from "@/lib/three/projection";
import { loadProps, type PropSet } from "@/lib/three/loader";
export { T };
export const D = Math.PI / 180;
/** Blender (x right, y away, z up) → scene. */
export const b = (x: number, y: number, z: number) => new T.Vector3(x, z, -y);
export type V3 = [number, number, number];
export interface Ctx {
  host: ThreeHost;
  scene: T.Scene;
  W: number;
  H: number;
  small: boolean;
  hud: HTMLElement;
  cam: CameraMatrices;
  pose: CameraPose;
  q: URLSearchParams;
  mirrors: Mirror[];
  after: (() => void)[];
  faders: (() => void)[];
  setPose(p: CameraPose): void;
  render(): void;
  at(v: T.Vector3): { x: number; y: number };
}
export async function open(
  cv: HTMLCanvasElement,
  W: number,
  H: number,
  dpr: number,
  hud: HTMLElement,
): Promise<Ctx> {
  const host = createHost(cv, () => console.error("lost"))!;
  host.renderer.setPixelRatio(dpr);
  host.renderer.shadowMap.enabled = true;
  const ctx = {
    host,
    scene: host.scene,
    W,
    H,
    small: H < 700,
    hud,
    mirrors: [],
    after: [],
    faders: [],
  } as unknown as Ctx;
  ctx.setPose = (p: CameraPose) => {
    ctx.pose = { up: [0, 1, 0], near: 0.02, far: 200, ...p };
    ctx.cam = cameraMatrices(ctx.pose, W, H);
    host.setCamera(ctx.cam);
  };
  ctx.at = (v: T.Vector3) => project(ctx.cam, [v.x, v.y, v.z]);
  ctx.render = () => {
    for (const f of ctx.faders) f();
    for (const m of ctx.mirrors) m.update(ctx, dpr);
    host.setCamera(ctx.cam);
    host.render(W, H, dpr);
    for (const f of ctx.after) f();
  };
  return ctx;
}
/** Camera from Blender-frame points. */
export const pose = (
  eye: V3,
  at: V3,
  fovY: number,
  extra: Partial<CameraPose> = {},
): CameraPose => ({
  eye: [eye[0], eye[2], -eye[1]],
  target: [at[0], at[2], -at[1]],
  fovY,
  ...extra,
});
const tl = new T.TextureLoader();
export async function tex(
  url: string,
  o: { srgb?: boolean; repeat?: [number, number]; flip?: boolean } = {},
) {
  const t = await tl.loadAsync("/" + url);
  t.colorSpace = o.srgb === false ? T.NoColorSpace : T.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.flip === false) t.flipY = false;
  if (o.repeat) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(...o.repeat);
  }
  return t;
}
export async function env(ctx: Ctx, name: string, intensity = 1, rotY = 0) {
  const t = await new EXRLoader().loadAsync(`/${name}-env.exr`);
  t.mapping = T.EquirectangularReflectionMapping;
  const p = new T.PMREMGenerator(ctx.host.renderer);
  const e = p.fromEquirectangular(t).texture;
  ctx.scene.environment = e;
  ctx.scene.environmentIntensity = intensity;
  // Blender's panorama looks along +y with +x to the right; three's equirect centre looks along +x… turned to match.
  ctx.scene.environmentRotation.set(0, rotY + (Math.PI / 2) * 1, 0);
  ctx.scene.backgroundRotation.copy(ctx.scene.environmentRotation);
  return { pm: e, eq: t };
}
export async function props(name: string): Promise<PropSet> {
  return loadProps(`/${name}.glb`);
}
/** Scales one material's reflections (three only honours envMapIntensity on a material's own envMap). */
export function dim(ctx: Ctx, m: T.Material, k: number) {
  const s = m as T.MeshStandardMaterial;
  s.envMap = ctx.scene.environment;
  s.envMapRotation.copy(ctx.scene.environmentRotation);
  s.envMapIntensity = k;
  s.needsUpdate = true;
  return s;
}
/** Baked light on a static mesh: the irradiance map lights the diffuse, the probe only reflects; `dyn` scales live lights on it. */
export function baked(
  m: T.Material,
  lm: T.Texture,
  o: { k?: number; dyn?: number; occ?: number; gain?: T.IUniform; tint?: T.IUniform } = {},
) {
  const s = m as T.MeshStandardMaterial;
  s.lightMap = lm;
  s.lightMapIntensity = (o.k ?? 4) * Math.PI;
  const u = {
    dyn: { value: o.dyn ?? 1 },
    occ: { value: s.metalness > 0.5 ? -1 : (o.occ ?? 0.22) },
    gain: o.gain ?? { value: 1 },
    tint: o.tint ?? { value: new T.Color(1, 1, 1) },
    fl: { value: (s.userData.floor as number) ?? 0 },
  };
  const prev = s.onBeforeCompile;
  s.onBeforeCompile = (sh, r) => {
    prev?.call(s, sh, r);
    sh.uniforms.uDyn = u.dyn;
    sh.uniforms.uOcc = u.occ;
    sh.uniforms.uGain = u.gain;
    sh.uniforms.uTint = u.tint;
    sh.uniforms.uFloor = u.fl;
    sh.fragmentShader =
      "uniform float uDyn,uOcc,uGain,uFloor;uniform vec3 uTint;\n" +
      sh.fragmentShader
        .replace(
          "#include <lights_fragment_maps>",
          T.ShaderChunk.lights_fragment_maps
            .replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/, "")
            .replace(
              "irradiance += lightMapIrradiance;",
              "lightMapIrradiance=max(lightMapIrradiance,vec3(uFloor))*uGain*uTint;irradiance += lightMapIrradiance;",
            ) +
            `
      { float lo=uOcc<0.?1.:smoothstep(0.,uOcc,dot(lightMapTexel.rgb,vec3(.33))*${(o.k ?? 4).toFixed(1)}); radiance*=mix(.25,1.,lo);
      #ifdef USE_CLEARCOAT
        clearcoatRadiance*=mix(.25,1.,lo);
      #endif
      }`,
        )
        .replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\nreflectedLight.directDiffuse*=uDyn;reflectedLight.directSpecular*=uDyn;",
        );
  };
  s.customProgramCacheKey = () => "bk" + (o.k ?? 4) + (prev ? "p" : "") + (s.userData.mir ?? "");
  s.needsUpdate = true;
  return u;
}
/** Puts a lightmapped .glb's props in the scene; returns them by name. */
export async function stage(
  ctx: Ctx,
  name: string,
  o: {
    lm?: string | null;
    k?: number;
    dyn?: number;
    occ?: number;
    gain?: T.IUniform;
    tint?: T.IUniform;
    fix?: (m: T.MeshStandardMaterial, node: string) => T.Material | void;
  } = {},
) {
  const ps = await props(name);
  const lm = o.lm === null ? null : await tex((o.lm ?? name) + "-lm.png", { flip: false });
  if (lm) {
    lm.channel = 1;
    lm.generateMipmaps = true;
  }
  const out = new Map<string, T.Mesh>();
  const done = new Map<T.Material, T.Material>();
  for (const [n, p] of ps) {
    const conv = (m: T.Material) => {
      let r = done.get(m);
      if (!r) {
        const c = m as T.MeshStandardMaterial;
        if (c.map) {
          c.map.anisotropy = 8;
        }
        r = (o.fix?.(c, n) as T.Material) || c;
        if (c.envMapIntensity !== 1 && !c.envMap)
          dim(ctx, r!, c.envMapIntensity * ctx.scene.environmentIntensity);
        if (
          lm &&
          p.geometry.getAttribute("uv1") &&
          (r as T.MeshStandardMaterial).isMeshStandardMaterial
        )
          baked(r, lm, o);
        done.set(m, r);
      }
      return r;
    };
    const mesh = new T.Mesh(
      p.geometry,
      Array.isArray(p.material) ? p.material.map(conv) : conv(p.material),
    );
    mesh.name = n;
    ctx.scene.add(mesh);
    out.set(n, mesh);
  }
  return out;
}
/** Movable props (own geometry frames), not added to the scene. */
export async function kitOf(name: string) {
  const ps = await props(name);
  return (n: string) => {
    const p = ps.get(n);
    if (!p) throw new Error("no prop " + n + " in " + [...ps.keys()]);
    const m = new T.Mesh(p.geometry, p.material);
    m.castShadow = true;
    m.name = n;
    return m;
  };
}
/* ---------------------------------------------------------------- light effects */
const cv = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d")!);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
export const canvas = cv;
let gl: T.Texture | null = null;
export const glowTex = () =>
  (gl ??= cv(
    256,
    256,
    (g) => {
      const im = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          const r = Math.hypot(x - 127.5, y - 127.5) / 127.5;
          const v = r >= 1 ? 0 : Math.pow(1 - r, 2.2) * 0.72 + Math.exp(-r * r * 38) * 0.28;
          const i = (y * 256 + x) * 4;
          im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * v);
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    },
    false,
  ));
export function glow(p: T.Vector3, size: number, col: T.ColorRepresentation, op = 1, depth = true) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex(),
      color: col,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: depth,
      transparent: true,
      opacity: op,
      toneMapped: false,
    }),
  );
  s.position.copy(p);
  s.scale.set(size, size, 1);
  s.renderOrder = 20;
  return s;
}
/** A flat pool of light (or shade) lying on a surface. */
export function pool(
  p: T.Vector3,
  size: number,
  col: T.ColorRepresentation,
  op = 1,
  n = new T.Vector3(0, 1, 0),
  sy = size,
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(size, sy),
    new T.MeshBasicMaterial({
      map: glowTex(),
      color: col,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: op,
      toneMapped: false,
    }),
  );
  m.position.copy(p).addScaledVector(n, 0.002);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  m.renderOrder = 8;
  return m;
}
let sh: T.Texture | null = null;
export const shadeTex = () =>
  (sh ??= cv(128, 128, (g) => {
    const im = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const r = Math.hypot(x - 63.5, y - 63.5) / 63.5;
        const v = r >= 1 ? 0 : Math.pow(1 - r * r, 2);
        const i = (y * 128 + x) * 4;
        im.data[i + 3] = Math.round(255 * v);
      }
    g.putImageData(im, 0, 0);
  }));
export function shade(p: T.Vector3, size: number, op = 0.6, n = new T.Vector3(0, 1, 0), sy = size) {
  const m = new T.Mesh(
    new T.PlaneGeometry(size, sy),
    new T.MeshBasicMaterial({
      map: shadeTex(),
      color: 0,
      depthWrite: false,
      transparent: true,
      opacity: op,
    }),
  );
  m.position.copy(p).addScaledVector(n, 0.0015);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  m.renderOrder = 6;
  return m;
}
/** A neon line's halo: a camera-facing capsule of soft light along a–b. */
export function halo(
  ctx: Ctx,
  a: T.Vector3,
  bb: T.Vector3,
  w: number,
  col: T.ColorRepresentation,
  op = 1,
) {
  const L = a.distanceTo(bb);
  const g = new T.PlaneGeometry(1, 1);
  const m = new T.ShaderMaterial({
    uniforms: {
      c: { value: new T.Color(col) },
      o: { value: op },
      r: { value: new T.Vector2(w / (L + 2 * w), 1) },
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}",
    fragmentShader: `uniform vec3 c;uniform float o;uniform vec2 r;varying vec2 v;void main(){float x=max(0.,max(r.x-v.x,v.x-(1.-r.x)))/r.x;float y=abs(v.y-.5)*2.;float d=length(vec2(x,y));float a=d>=1.?0.:pow(1.-d,2.4)*.8+exp(-d*d*60.)*.2;gl_FragColor=vec4(c*a*o,1.);
   #include <colorspace_fragment>
   }`,
  });
  const me = new T.Mesh(g, m);
  me.renderOrder = 20;
  me.frustumCulled = false;
  ctx.faders.push(() => {
    const e = new T.Vector3(...(ctx.pose.eye as V3));
    const mid = a.clone().add(bb).multiplyScalar(0.5);
    const x = bb.clone().sub(a).normalize();
    const y = new T.Vector3().crossVectors(e.clone().sub(mid), x).normalize();
    const z = new T.Vector3().crossVectors(x, y);
    me.matrixAutoUpdate = false;
    me.matrix.makeBasis(x.multiplyScalar(L + 2 * w), y.multiplyScalar(2 * w), z).setPosition(mid);
  });
  return me;
}
/** A light shaft: a soft cone from a to b. */
export function shaft(
  a: T.Vector3,
  bb: T.Vector3,
  r0: number,
  r1: number,
  col: T.ColorRepresentation,
  op: number,
  pow = 1.6,
) {
  const L = a.distanceTo(bb);
  const g = new T.CylinderGeometry(r0, r1, L, 48, 1, true);
  const m = new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(col) }, o: { value: op }, p: { value: pow } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader:
      "varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}",
    fragmentShader: `uniform vec3 c;uniform float o,p;varying vec2 v;varying vec3 n,e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),p);gl_FragColor=vec4(c*f*o*v.y*v.y,1.);
   #include <colorspace_fragment>
   }`,
  });
  const me = new T.Mesh(g, m);
  me.position.copy(a).add(bb).multiplyScalar(0.5);
  me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.clone().sub(bb).normalize());
  me.renderOrder = 19;
  return me;
}
/* ---------------------------------------------------------------- a glossy floor's reflection */
export class Mirror {
  rt: T.WebGLRenderTarget;
  mat = new T.Matrix4();
  u: { tMir: T.IUniform; mMir: T.IUniform; kMir: T.IUniform };
  cam = new T.PerspectiveCamera();
  hide: T.Object3D[] = [];
  constructor(
    ctx: Ctx,
    public y: number,
    o: { strength?: number; blur?: number; scale?: number; fres?: number } = {},
  ) {
    const s = o.scale ?? 1;
    const dpr = ctx.host.renderer.getPixelRatio();
    this.rt = new T.WebGLRenderTarget(
      Math.round(ctx.W * dpr * s * 0.5),
      Math.round(ctx.H * dpr * s * 0.5),
      {
        type: T.HalfFloatType,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
        samples: 4,
      },
    );
    this.u = {
      tMir: { value: this.rt.texture },
      mMir: { value: this.mat },
      kMir: { value: new T.Vector3(o.strength ?? 0.5, o.blur ?? 2, o.fres ?? 0.15) },
    };
    ctx.mirrors.push(this);
  }
  /** Adds the reflection to a floor's material (its own env reflection off). */
  on(m: T.MeshStandardMaterial) {
    const prev = m.onBeforeCompile;
    const key = m.customProgramCacheKey?.bind(m);
    m.userData.mir = "m";
    m.onBeforeCompile = (s, r) => {
      prev?.call(m, s, r);
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 mMir;varying vec4 vMir;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvMir=mMir*modelMatrix*vec4(position,1.);",
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform sampler2D tMir;uniform vec3 kMir;varying vec4 vMir;",
        )
        .replace(
          "#include <opaque_fragment>",
          `{vec2 q=vMir.xy/vMir.w;float fr=kMir.z+(1.-kMir.z)*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);vec3 R=textureLod(tMir,q,kMir.y).rgb*.4+textureLod(tMir,q,kMir.y*.5).rgb*.3+textureLod(tMir,q+vec2(0.,.004),kMir.y+1.).rgb*.3;outgoingLight+=R*fr*kMir.x;}
     #include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => (key ? key() : "") + "mir";
    m.needsUpdate = true;
  }
  update(ctx: Ctx, _d: number) {
    const f = (v: readonly number[], dir = false): V3 => [
      v[0]!,
      dir ? -v[1]! : 2 * this.y - v[1]!,
      v[2]!,
    ];
    const p = ctx.pose;
    const c = cameraMatrices(
      { ...p, eye: f(p.eye), target: f(p.target), up: f(p.up!, true) },
      ctx.W,
      ctx.H,
    );
    applyToThreeCamera(this.cam, c);
    this.mat
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(new T.Matrix4().fromArray(c.viewProj as unknown as number[]));
    const r = ctx.host.renderer;
    const vis = this.hide.map((h) => h.visible);
    this.hide.forEach((h) => (h.visible = false));
    const cp = r.clippingPlanes;
    r.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), -this.y + 0.0005)];
    const tm = r.toneMapping;
    r.toneMapping = T.NoToneMapping;
    const sa = r.shadowMap.autoUpdate;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(ctx.scene, this.cam);
    r.setRenderTarget(null);
    r.clippingPlanes = cp;
    r.toneMapping = tm;
    r.shadowMap.autoUpdate = sa;
    this.hide.forEach((h, i) => (h.visible = vis[i]!));
  }
}
export const std = (
  c: T.ColorRepresentation,
  rough = 0.5,
  metal = 0,
  x: T.MeshPhysicalMaterialParameters = {},
) => new T.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal, ...x });
export const lit = (c: T.ColorRepresentation, k = 1) => {
  const m = new T.MeshBasicMaterial({ color: c, toneMapped: false });
  m.color.multiplyScalar(k);
  return m;
};
export const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** The path something has just travelled over a flat surface: a tapering ribbon of light. Points are Blender x,y,z. */
export function streak(c: Ctx, pts: V3[], w: number, col: string, op: number, n?: T.Vector3) {
  const nn = n ?? new T.Vector3(0, 1, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = b(...pts[i]!),
      e = b(...pts[i + 1]!);
    const d = e.clone().sub(a);
    const L = d.length();
    d.normalize();
    const m = new T.Mesh(
      new T.PlaneGeometry(w * 2, L),
      new T.ShaderMaterial({
        uniforms: { c: { value: new T.Color(col) }, o: { value: op } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform vec3 c;uniform float o;varying vec2 v;void main(){float x=abs(v.x-.5)*2.;float a=pow(max(0.,1.-x),1.6)*pow(v.y,1.5)*o;gl_FragColor=vec4(c*a,1.);
   #include <colorspace_fragment>
   }`,
      }),
    );
    m.matrixAutoUpdate = false;
    const x = new T.Vector3().crossVectors(d, nn).normalize();
    m.matrix
      .makeBasis(x, d, nn)
      .setPosition(a.clone().add(e).multiplyScalar(0.5).addScaledVector(nn, 0.003));
    m.renderOrder = 9;
    c.scene.add(m);
  }
}

/** A lit outline round whole objects, `w` css px wide with a soft glow outside it: their silhouettes are drawn to a mask, then the mask's edge is lit on the finished frame. Up to two groups. */
export function outline(
  ctx: Ctx,
  groups: { obs: T.Object3D[]; col: string; w: number; glow: number }[],
) {
  const r = ctx.host.renderer,
    dpr = r.getPixelRatio(),
    W = Math.round(ctx.W * dpr),
    H = Math.round(ctx.H * dpr);
  const rt = new T.WebGLRenderTarget(W, H, { samples: 4 });
  const flat = (c: number) =>
    new T.MeshBasicMaterial({ color: c, toneMapped: false, fog: false, side: T.DoubleSide });
  const black = flat(0),
    inks = [flat(0xff0000), flat(0x00ff00)];
  const cam = new T.PerspectiveCamera();
  const g = groups.map((q) => ({
    c: new T.Color(q.col).convertLinearToSRGB(),
    w: q.w * dpr,
    k: q.glow,
  }));
  const none = { c: new T.Color(0), w: 0, k: 0 };
  const [a, e] = [g[0] ?? none, g[1] ?? none];
  const m = new T.ShaderMaterial({
    uniforms: {
      t: { value: rt.texture },
      px: { value: new T.Vector2(1 / W, 1 / H) },
      c0: { value: a.c },
      c1: { value: e.c },
      w: { value: new T.Vector2(a.w, e.w) },
      k: { value: new T.Vector2(a.k, e.k) },
      s: { value: dpr },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D t;uniform vec2 px,w,k;uniform vec3 c0,c1;uniform float s;varying vec2 v;
      void main(){vec2 here=texture2D(t,v).rg;vec2 line=vec2(0.),halo=vec2(0.);float R=max(w.x,w.y)+11.*s;
        for(int i=0;i<40;i++){float an=float(i)*.15708;vec2 d=vec2(cos(an),sin(an));for(int j=1;j<=14;j++){float q=R*float(j)/14.;vec2 m=texture2D(t,v+d*q*px).rg;line=max(line,m*(1.-smoothstep(w-.6*s,w+.6*s,vec2(q))));halo=max(halo,m*pow(1.-q/R,2.));}}
        line*=1.-here;halo*=(1.-here)*k;float A=max(max(line.x,line.y),max(halo.x,halo.y));vec3 c=line.x+halo.x>=line.y+halo.y?c0:c1;gl_FragColor=vec4(c,A);}`,
  });
  const qs = new T.Scene();
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  quad.frustumCulled = false;
  qs.add(quad);
  const of = (o: T.Object3D) =>
    groups.findIndex((q) =>
      q.obs.some((p) => {
        for (let x: T.Object3D | null = o; x; x = x.parent) if (x === p) return true;
        return false;
      }),
    );
  ctx.after.push(() => {
    applyToThreeCamera(cam, ctx.cam);
    const back: (() => void)[] = [];
    ctx.scene.traverse((o) => {
      const q = o as T.Mesh;
      if ((o as T.Sprite).isSprite) {
        const v = o.visible;
        o.visible = false;
        back.push(() => (o.visible = v));
        return;
      }
      if (!q.isMesh) return;
      const mm = q.material;
      const l = Array.isArray(mm) ? mm : [mm];
      const i = of(o);
      if (i < 0 && l.every((x) => x.transparent || !x.depthWrite)) {
        const v = o.visible;
        o.visible = false;
        back.push(() => (o.visible = v));
        return;
      }
      const ink = i < 0 ? black : inks[i]!;
      q.material = Array.isArray(mm) ? mm.map(() => ink) : ink;
      back.push(() => (q.material = mm));
    });
    const bg = ctx.scene.background,
      sa = r.shadowMap.autoUpdate,
      ac = r.autoClear,
      cc = r.getClearColor(new T.Color()),
      ca = r.getClearAlpha();
    ctx.scene.background = null;
    r.shadowMap.autoUpdate = false;
    r.setClearColor(0, 1);
    r.setRenderTarget(rt);
    r.clear();
    r.render(ctx.scene, cam);
    r.setRenderTarget(null);
    r.setClearColor(cc, ca);
    ctx.scene.background = bg;
    for (const f of back) f();
    r.autoClear = false;
    r.render(qs, cam);
    r.autoClear = ac;
    r.shadowMap.autoUpdate = sa;
  });
}

/** Depth of field for what lies behind the play: the `back` objects are drawn once, softened by `r` css px, and hung behind the rest. Anything in `back` is not drawn sharp. */
export function softBack(ctx: Ctx, back: () => T.Object3D[], r: number) {
  const g = ctx.host.renderer,
    dpr = g.getPixelRatio(),
    W = Math.round(ctx.W * dpr),
    H = Math.round(ctx.H * dpr);
  const rt = () => new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 });
  const [a, e] = [rt(), rt()];
  // two turns of a disc of samples, the second filling in the first: a lens's round, even blur
  const m = new T.ShaderMaterial({
    uniforms: { t: { value: null }, px: { value: new T.Vector2(1 / W, 1 / H) }, r: { value: 0 } },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D t;uniform vec2 px;uniform float r;varying vec2 v;
      void main(){vec3 s=vec3(0.);for(int i=0;i<48;i++){float f=(float(i)+.5)/48.;float a=float(i)*2.39996;s+=texture2D(t,clamp(v+vec2(cos(a),sin(a))*sqrt(f)*r*px,px,1.-px)).rgb;}gl_FragColor=vec4(s/48.,1.);}`,
  });
  const sc = new T.Scene(),
    q = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  q.frustumCulled = false;
  sc.add(q);
  const cam = new T.PerspectiveCamera();
  ctx.faders.push(() => {
    const list = back();
    for (const o of list) o.visible = true;
    ctx.scene.background = null;
    const keep = new Set<T.Object3D>();
    for (const o of list) o.traverse((x) => keep.add(x));
    const off: T.Object3D[] = [];
    // shadows are cast by everything, in both passes
    applyToThreeCamera(cam, ctx.cam);
    const tm = g.toneMapping;
    g.toneMapping = T.NoToneMapping;
    g.shadowMap.autoUpdate = true;
    g.setRenderTarget(a);
    g.clear();
    g.render(ctx.scene, cam);
    g.shadowMap.autoUpdate = false;
    ctx.scene.traverse((o) => {
      if (((o as T.Mesh).isMesh || (o as T.Sprite).isSprite) && !keep.has(o) && o.visible) {
        o.visible = false;
        off.push(o);
      }
    });
    g.setRenderTarget(a);
    g.clear();
    g.render(ctx.scene, cam);
    for (const [src, dst, k] of [
      [a, e, 1],
      [e, a, 0.34],
    ] as const) {
      m.uniforms["t"]!.value = src.texture;
      m.uniforms["r"]!.value = r * dpr * k;
      g.setRenderTarget(dst);
      g.render(sc, cam);
    }
    g.setRenderTarget(null);
    g.toneMapping = tm;
    for (const o of off) o.visible = true;
    for (const o of list) o.visible = false;
    ctx.scene.background = a.texture;
  });
}
