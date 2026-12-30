/**
 * Shared parts of the signed Sports scenes (looks build, December 2026; display only, never read by a sim): the
 * mockups' own kit (docs/mockups on claude/sports-mockups-b: scenes/kit.ts and crowd.ts), cut down for a phone. Painted
 * textures, soft contact patches, reflections, a sky, a crowd of cards photographed from low-triangle figures, banks of
 * floodlights, and a ball's wake.
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CustomBlending, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Group, HalfFloatType, HemisphereLight, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, PMREMGenerator, Points, Scene, ShaderMaterial, SphereGeometry, Sprite,
  SpriteMaterial, Vector2, Vector3, WebGLRenderTarget, type Material, type Object3D, type Texture, type WebGLRenderer,
} from "three";
import type { PropSet } from "../loader";
import { rigPaint, type V3 } from "./athleteRig";
import { canvasTex, rng } from "./sports3dKit";

export { canvasTex, rng };

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Value noise in canvas space, for skies, grass and wear. */
export function noise2(seed: number): (x: number, y: number) => number {
  const r = rng(seed);
  const P = new Float32Array(65536).map(() => r());
  const h = (i: number, j: number) => P[((i & 255) << 8) | (j & 255)]!;
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  };
}
export function fbm(n: (x: number, y: number) => number, x: number, y: number, o = 4): number {
  let s = 0, a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * n(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    a *= 0.5;
  }
  return s;
}
/** Paints per pixel: fn returns [r, g, b] or [r, g, b, a] in 0…255. */
export function paint(w: number, h: number, fn: (x: number, y: number) => readonly number[], o: Parameters<typeof canvasTex>[3] = {}): CanvasTexture {
  return canvasTex(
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

/** One geometry from several: their positions and normals, and their vertex colours or their uvs. */
export function merge(gs: readonly BufferGeometry[], colour = false): BufferGeometry {
  if (gs.length === 1) return gs[0]!;
  const keys = ["position", "normal", colour ? "color" : "uv"] as const;
  const out: Record<string, number[]> = {}, I: number[] = [];
  for (const k of keys) out[k] = [];
  let n = 0;
  for (const g of gs) {
    for (const k of keys) {
      const a = g.getAttribute(k).array;
      for (let i = 0; i < a.length; i++) out[k]!.push(a[i]!);
    }
    const c = g.getAttribute("position").count;
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + n);
    else for (let i = 0; i < c; i++) I.push(i + n);
    n += c;
    g.dispose();
  }
  const g = new BufferGeometry();
  for (const k of keys) g.setAttribute(k, new Float32BufferAttribute(out[k]!, k === "uv" ? 2 : 3));
  g.setIndex(I);
  return g;
}
/** Vertex colours from each point's place. */
export function painted(g: BufferGeometry, f: (x: number, y: number, z: number) => readonly number[]): BufferGeometry {
  const P = g.getAttribute("position"), C: number[] = [];
  for (let i = 0; i < P.count; i++) C.push(...f(P.getX(i), P.getY(i), P.getZ(i)));
  g.setAttribute("color", new Float32BufferAttribute(C, 3));
  return g;
}

export function mat(color: string, rough = 0.6, metal = 0, env = 1): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: env });
}
/** A plain bright colour the lights don't touch; `k` lifts it past white for a lamp. */
export function lit(color: string, k = 1): MeshBasicMaterial {
  return new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), fog: false });
}
export function mesh(g: BufferGeometry, m: Material, at?: V3, cast = false, recv = false): Mesh {
  const x = new Mesh(g, m);
  if (at) x.position.set(at[0], at[1], at[2]);
  x.castShadow = cast;
  x.receiveShadow = recv;
  return x;
}
/** A round bar between two points. */
export function rod(a: V3, b: V3, r: number, m: Material, seg = 8, cast = false): Mesh {
  const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A);
  const x = mesh(new CylinderGeometry(r, r, d.length(), seg), m, undefined, cast);
  x.position.copy(A).add(B).multiplyScalar(0.5);
  x.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  return x;
}

let softCache: CanvasTexture | null = null;
/** The mockups' softer glow (a longer fall-off than sports3dKit's). */
function softTex(): CanvasTexture {
  return (softCache ??= canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 16; i++) r.addColorStop(i / 16, `rgba(255,255,255,${Math.pow(1 - i / 16, 2.6).toFixed(4)})`); // design-lint-ignore: 3D game art (glow)
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }));
}
export function glow(color: string, size: number, op = 1, at?: V3, depth = true): Sprite {
  const s = new Sprite(new SpriteMaterial({ map: typeof document === "undefined" ? null : softTex(), color, blending: AdditiveBlending, transparent: true, opacity: op, depthWrite: false, depthTest: depth, fog: false }));
  s.scale.set(size, size, 1);
  if (at) s.position.set(at[0], at[1], at[2]);
  return s;
}

let shadeCache: CanvasTexture | null = null;
/** A soft dark contact patch under something standing on the ground. */
export function contact(op = 0.5): Mesh<PlaneGeometry, MeshBasicMaterial> {
  shadeCache ??= canvasTex(
    64,
    64,
    (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (let i = 0; i <= 12; i++) {
        const v = Math.round(255 * Math.pow(1 - i / 12, 1.7));
        r.addColorStop(i / 12, `rgb(${v},${v},${v})`); // design-lint-ignore: 3D game art (shadow)
      }
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    },
    { linear: true },
  );
  const m = new Mesh(new PlaneGeometry(1.35, 1.35), new MeshBasicMaterial({ alphaMap: shadeCache, color: "#000000", transparent: true, opacity: op, depthWrite: false, fog: false })); // design-lint-ignore: 3D game art (shadow)
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

export interface Panel {
  dir: V3;
  size: number;
  color: string;
  power: number;
}
/** Reflections and soft fill: a vertical gradient with bright panels, prefiltered once. Returns what frees it. */
export function envFrom(r: WebGLRenderer, scene: Scene, top: string, mid: string, low: string, panels: readonly Panel[], k = 1, size = 256): () => void {
  const s = new Scene();
  const m = new ShaderMaterial({
    side: BackSide,
    uniforms: { a: { value: new Color(top) }, b: { value: new Color(mid) }, c: { value: new Color(low) } },
    vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 a,b,c; varying vec3 p; void main(){ float y=p.y; vec3 q=y>0.? mix(b,a,pow(clamp(y,0.,1.),.6)) : mix(b,c,pow(clamp(-y*3.,0.,1.),.7)); gl_FragColor=vec4(q,1.); }",
  });
  s.add(new Mesh(new SphereGeometry(50, 32, 20), m));
  for (const p of panels) {
    const q = new Mesh(new CircleGeometry(p.size, 20), new MeshBasicMaterial({ color: new Color(p.color).multiplyScalar(p.power), side: DoubleSide }));
    q.position.copy(new Vector3(...p.dir).normalize().multiplyScalar(40));
    q.lookAt(0, 0, 0);
    s.add(q);
  }
  const pm = new PMREMGenerator(r);
  const target = pm.fromScene(s, 0.02, 0.1, 100, { size });
  pm.dispose();
  s.traverse((o) => {
    const x = o as Mesh;
    x.geometry?.dispose();
    (x.material as Material | undefined)?.dispose();
  });
  scene.environment = target.texture;
  scene.environmentIntensity = k;
  return () => {
    scene.environment = null;
    target.dispose();
  };
}

/** A key light, with a soft shadow over a square of `half` metres round its target when `half` is given. */
export function sun(scene: Scene, color: string, power: number, from: V3, at: V3, half = 0, map = 2048, radius = 3): DirectionalLight {
  const l = new DirectionalLight(color, power);
  l.userData["from"] = from;
  aimSun(l, at);
  if (half > 0) {
    l.castShadow = true;
    const c = l.shadow.camera;
    c.left = c.bottom = -half;
    c.right = c.top = half;
    c.near = 0.5;
    c.far = Math.hypot(...from) * 2.2;
    l.shadow.mapSize.set(map, map);
    l.shadow.radius = radius;
    l.shadow.bias = -0.0003;
    l.shadow.normalBias = 0.02;
  }
  scene.add(l, l.target);
  return l;
}
/** Moves a `sun`'s target (and the light with it). */
export function aimSun(l: DirectionalLight, at: V3): void {
  const f = l.userData["from"] as V3;
  l.position.set(at[0] + f[0], at[1] + f[1], at[2] + f[2]);
  l.target.position.set(at[0], at[1], at[2]);
  l.target.updateMatrixWorld();
}

/** A big sky from a painted canvas (u right round, v from the top down). */
export function dome(t: Texture, r = 380): Mesh {
  const m = new Mesh(new SphereGeometry(r, 40, 20), new MeshBasicMaterial({ map: t, side: BackSide, fog: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}
/** The mockups' night sky: deep blue over a lit city, thin cloud. */
export function nightSky(): CanvasTexture {
  const n = noise2(12);
  return paint(256, 128, (x, y) => {
    const v = 1 - y / 128, h = clamp((v - 0.5) * 2), cl = fbm(n, x / 22, y / 8.5, 4), q = Math.exp(-h * 5);
    const m = smooth(0.4, 0.72, cl) * 0.85 * Math.exp(-h * 1.6);
    return [4 + 26 * q + 26 * m, 8 + 42 * q + 36 * m, 22 + 84 * q + 58 * m];
  });
}

/* ---------------------------------------------------------------- the crowd */

export interface Way {
  shirt: string;
  pants?: string;
}
const CW = 1.5, CH = 2.3;
const SKIN = ["#8a5a3c", "#e2b190", "#c98f68", "#5b3a28", "#f0c5a4", "#b57b55"]; // design-lint-ignore: 3D game art (crowd)
const HAIR = ["#1a1310", "#4a2f1c", "#22201f", "#8a6236", "#2b1c14"]; // design-lint-ignore: 3D game art (crowd)
export interface Atlas {
  /** What holds the picture: the render target it was photographed into, or a painted canvas. */
  target: { texture: Texture; dispose(): void };
  poses: number;
  ways: number;
}
/** The four supporters (`fan0`…`fan3`) photographed once in every shirt. */
export function crowdAtlas(r: WebGLRenderer, props: PropSet, ways: readonly Way[], o: { key?: string; power?: number; amb?: number; from?: V3 } = {}): Atlas {
  const px = 112, py = 172, P = 4;
  const rt = new WebGLRenderTarget(px * P, py * ways.length, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, samples: 4 });
  rt.texture.anisotropy = 4;
  const s = new Scene();
  s.add(new HemisphereLight("#cfe0ff", "#1a2236", o.amb ?? 1.1)); // design-lint-ignore: 3D game art (lights)
  const k = new DirectionalLight(o.key ?? "#ffffff", o.power ?? 3); // design-lint-ignore: 3D game art (lights)
  k.position.set(...((o.from ?? [2, 5, 4]) as [number, number, number]));
  s.add(k);
  const keep = r.getRenderTarget(), auto = r.autoClear, tone = r.toneMapping, col = new Color(), al = r.getClearAlpha();
  r.getClearColor(col);
  const cam = new OrthographicCamera(-CW / 2, CW / 2, CH, 0, 0.1, 20);
  cam.position.set(0, 0, 8);
  r.setRenderTarget(rt);
  r.setClearColor(0x000000, 0);
  r.autoClear = false;
  r.clear();
  const R = rng(5);
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  rt.scissorTest = true;
  ways.forEach((W, w) => {
    for (let p = 0; p < P; p++) {
      const f = props.get(`fan${p}`);
      if (!f) continue;
      const c = [W.shirt, W.pants ?? "#1b2233", SKIN[Math.floor(R() * SKIN.length)]!, HAIR[Math.floor(R() * HAIR.length)]!]; // design-lint-ignore: 3D game art (crowd)
      const g = rigPaint(f.geometry, (i) => c[i] ?? null);
      const x = new Mesh(g, m);
      x.rotation.y = (R() - 0.5) * 0.5;
      s.add(x);
      rt.viewport.set(p * px, w * py, px, py);
      rt.scissor.set(p * px, w * py, px, py);
      r.setRenderTarget(rt);
      r.render(s, cam);
      s.remove(x);
      g.dispose();
    }
  });
  m.dispose();
  r.setRenderTarget(keep);
  r.setClearColor(col, al);
  r.autoClear = auto;
  r.toneMapping = tone;
  return { target: rt, poses: P, ways: ways.length };
}

export interface Fan {
  at: V3;
  s?: number;
  lit?: number;
  way?: number;
}
export type Crowd = Mesh<InstancedBufferGeometry, ShaderMaterial>;
/**
 * Cards for a list of supporters, each turned to the camera about its own upright, far to near. Uniforms a view moves:
 * `eye` (the camera), `up` (0…1: how far they have risen to their feet and bounce), `t` (seconds), `cap` (a line on the
 * drawing buffer, slope and height, that nobody's arms cross: the edge of a roof hung in front of them).
 */
export function crowd(a: Atlas, fans: Fan[], o: { eye: V3; seed?: number; fog?: { color: string; near: number; far: number; max: number }; mix?: readonly number[] }): Crowd {
  const R = rng(o.seed ?? 1);
  const E = new Vector3(...o.eye);
  const d = (f: Fan) => (f.at[0] - E.x) ** 2 + (f.at[2] - E.z) ** 2 + (f.at[1] - E.y) ** 2;
  fans.sort((p, q) => d(q) - d(p));
  const g = new InstancedBufferGeometry();
  const q = new PlaneGeometry(CW, CH);
  q.translate(0, CH / 2, 0);
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  g.setAttribute("uv", q.getAttribute("uv"));
  const n = fans.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  const mix = o.mix ?? [0.34, 0.28, 0.18, 0.2];
  fans.forEach((f, i) => {
    let u = R(), p = 0;
    while (p < 3 && u > mix[p]!) u -= mix[p++]!;
    A.set([f.at[0], f.at[1], f.at[2], (f.s ?? 1) * (0.94 + R() * 0.12)], i * 4);
    B.set([p, f.way ?? Math.floor(R() * a.ways), (f.lit ?? 1) * (0.8 + R() * 0.3), (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.5)], i * 4);
  });
  g.setAttribute("A", new InstancedBufferAttribute(A, 4));
  g.setAttribute("B", new InstancedBufferAttribute(B, 4));
  g.instanceCount = n;
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      map: { value: a.target.texture }, eye: { value: E }, N: { value: new Vector2(a.poses, a.ways) }, fc: { value: new Color(o.fog?.color ?? "#000000") }, // design-lint-ignore: 3D game art (haze)
      fr: { value: new Vector3(o.fog?.near ?? 0, o.fog?.far ?? 1, o.fog?.max ?? 0) }, up: { value: 0 }, hush: { value: 0 }, t: { value: 0 }, dim: { value: 1 }, cap: { value: new Vector2(0, 1e6) },
    },
    vertexShader: `attribute vec4 A,B; uniform vec3 eye; uniform vec2 N; uniform float up,t,hush; varying vec2 u; varying float l; varying float dd;
      void main(){ float s=sign(B.w), r=fract(abs(B.w)*7.31+A.x*.37); vec2 d=normalize(eye.xz-A.xz); vec3 rt=vec3(d.y,0.,-d.x);
      float pose=B.x; if(r<up*.8) pose=r<up*.5?0.:2.; if(r>1.-hush*.75) pose=3.;
      float hop=up*.17*abs(sin(t*(7.+r*2.)+r*20.));
      vec3 p=A.xyz+rt*position.x*s*A.w+vec3(0.,position.y*A.w+hop,0.);
      u=(uv+vec2(pose,B.y))/N; l=B.z*(1.+up*.18-hush*.35); vec4 v=viewMatrix*vec4(p,1.); dd=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 fc,fr; uniform float dim; uniform vec2 cap; varying vec2 u; varying float l; varying float dd;
      void main(){ if(gl_FragCoord.y>cap.y+cap.x*gl_FragCoord.x) discard; vec4 t=texture2D(map,u); if(t.a<.02) discard; vec3 k=t.rgb*l*dim; float f=smoothstep(fr.x,fr.y,dd)*fr.z; k=mix(k,fc*t.a,f); gl_FragColor=vec4(k,t.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const x = new Mesh(g, m);
  x.frustumCulled = false;
  x.renderOrder = 2;
  return x;
}

/** A bank of floodlights: a dark frame, bright lamps, their bloom and a soft shaft of lit air. */
export function floodbank(at: V3, look: V3, nx: number, ny: number, o: { pitch?: number; color?: string; bloom?: number; shaft?: boolean; len?: number; op?: number } = {}): Group {
  const g = new Group(), p = o.pitch ?? 0.9, col = o.color ?? "#eaf2ff"; // design-lint-ignore: 3D game art (floodlights)
  g.position.set(at[0], at[1], at[2]);
  g.lookAt(look[0], look[1], look[2]);
  g.add(mesh(new BoxGeometry(nx * p + 0.3, ny * p + 0.3, 0.25), mat("#11182a", 0.5, 0.7), [0, 0, -0.2])); // design-lint-ignore: 3D game art (floodlights)
  const t = canvasTex(64, 64, (x) => {
    const r = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, "#fff"); // design-lint-ignore: 3D game art (floodlights)
    r.addColorStop(0.55, "#f4f8ff"); // design-lint-ignore: 3D game art (floodlights)
    r.addColorStop(0.82, "#a9bfe6"); // design-lint-ignore: 3D game art (floodlights)
    r.addColorStop(1, "#1b2540"); // design-lint-ignore: 3D game art (floodlights)
    x.fillStyle = "#0c1120"; // design-lint-ignore: 3D game art (floodlights)
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = r;
    x.beginPath();
    x.arc(32, 32, 30, 0, 7);
    x.fill();
  });
  const lm = new InstancedMesh(new PlaneGeometry(p * 0.92, p * 0.92), new MeshBasicMaterial({ map: t, color: new Color(col).multiplyScalar(2.2), fog: false }), nx * ny);
  const M = new Matrix4();
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) lm.setMatrixAt(i + j * nx, M.makeTranslation((i - (nx - 1) / 2) * p, (j - (ny - 1) / 2) * p, 0));
  g.add(lm);
  const b = o.bloom ?? 1;
  for (const [s, op, c] of [[ny * p * 3.2, 0.5 * b, col], [ny * p * 8, 0.26 * b, "#9fc0ff"]] as const) { // design-lint-ignore: 3D game art (floodlights)
    const x = glow(c, 1, op, [0, 0, 0.4], false);
    x.scale.set(s * Math.max(1, nx / ny / 1.6), s, 1);
    g.add(x);
  }
  if (o.shaft) {
    const L = o.len ?? 40, w0 = nx * p * 0.5;
    const geo = new CylinderGeometry(w0, w0 * 2.6, L, 32, 1, true);
    geo.translate(0, -L / 2, 0);
    geo.rotateX(-Math.PI / 2);
    const x = new Mesh(geo, shaftMat("#a8c4ff", o.op ?? 0.1, "pow(u.y,1.7)")); // design-lint-ignore: 3D game art (floodlights)
    x.renderOrder = 6;
    g.add(x);
  }
  return g;
}
function shaftMat(c: string, a: number, fall: string): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: { c: { value: new Color(c) }, a: { value: a } },
    vertexShader: "varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
    fragmentShader: `uniform vec3 c; uniform float a; varying vec2 u; varying vec3 n,v; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),1.6); gl_FragColor=vec4(c*${fall}*e*a,1.); }`,
  });
}
/** A stage light's shaft through the night air, from a to b; its opacity is `material.uniforms.a`. */
export function beam(a: V3, b: V3, r0: number, r1: number, col: string, op: number): Mesh<CylinderGeometry, ShaderMaterial> {
  const A = new Vector3(...a), d = new Vector3(...b).sub(A), L = d.length();
  const g = new CylinderGeometry(r1, r0, L, 24, 1, true);
  g.translate(0, L / 2, 0);
  const x = new Mesh(g, shaftMat(col, op, "pow(1.-u.y,1.5)"));
  x.position.copy(A);
  x.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  x.renderOrder = 1;
  return x;
}

const PUFFS = 260;
/** Lit billows: tyre smoke, dust off a road, snow off an edge. `hard` makes them grains that fall instead. */
export class Puffs {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly pos = new Float32Array(PUFFS * 3);
  private readonly vel = new Float32Array(PUFFS * 3);
  private readonly look = new Float32Array(PUFFS * 3);
  private readonly born = new Float32Array(PUFFS).fill(-1e9);
  private readonly life = new Float32Array(PUFFS).fill(1);
  private readonly big = new Float32Array(PUFFS).fill(1);
  private next = 0;
  private due = 0;
  constructor(colour: string, private readonly px: () => number, private readonly o: { hard?: boolean; op?: number; snow?: boolean; round?: boolean } = {}) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.pos, 3));
    g.setAttribute("look", new BufferAttribute(this.look, 3));
    const n = noise2(23);
    const t = typeof document === "undefined" ? null : canvasTex(128, 128, (c) => {
      if (o.hard) {
        c.fillStyle = "#ffffff"; // design-lint-ignore: 3D game art (a grain of snow)
        c.beginPath();
        if (o.round) {
          c.arc(64, 64, 46, 0, 7);
          c.fill();
          return;
        }
        c.moveTo(64, 14);
        c.lineTo(112, 50);
        c.lineTo(92, 108);
        c.lineTo(30, 104);
        c.lineTo(14, 48);
        c.fill();
        return;
      }
      const d = c.createImageData(128, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        const X = x / 64 - 1, Y = y / 64 - 1, r = Math.hypot(X, Y), v = fbm(n, x / 18 + 9, y / 18 + 4, 5), a = Math.max(0, Math.min(1, (1 - r) * 1.7)) * smooth(0.22, 0.62, v + (1 - r) * 0.28);
        const l = Math.max(0, Math.min(1, 0.6 + (v - fbm(n, x / 18 + 9.5, y / 18 + 3.5, 5)) * 3.4 - Y * 0.3));
        d.data.set([lerp(o.snow ? 226 : 150, 255, l), lerp(o.snow ? 236 : 150, 255, l), lerp(o.snow ? 252 : 156, 255, l), a * 255], (y * 128 + x) * 4);
      }
      c.putImageData(d, 0, 0);
    });
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: NormalBlending,
      uniforms: { map: { value: t }, c: { value: new Color(colour) }, k: { value: 800 } },
      vertexShader: "attribute vec3 look; varying vec2 v; uniform float k; void main(){ v=look.yz; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(look.x*k*.62/-p.z,k*.3); gl_Position=projectionMatrix*p; }",
      fragmentShader: "uniform sampler2D map; uniform vec3 c; varying vec2 v; void main(){ vec2 q=gl_PointCoord-.5; float a=v.y; q=mat2(cos(a),-sin(a),sin(a),cos(a))*q+.5; vec4 t=texture2D(map,q); " + (o.round ? "gl_FragColor=vec4(c,t.a*v.x); }" : o.hard ? "gl_FragColor=vec4(c*mix(vec3(.66,.77,.95),vec3(1.),step(.38,fract(a*3.7))),t.a*v.x); }" : "gl_FragColor=vec4(c*t.rgb,t.a*v.x); }"),
    });
    this.points = new Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
  }
  clear(): void {
    this.born.fill(-1e9);
  }
  /** `rate` puffs a second at a point, over `dt` seconds. */
  emit(at: V3, vel: V3, rate: number, dt: number, now: number, o: { big?: number; life?: number; spread?: number } = {}): void {
    this.due += rate * dt;
    while (this.due >= 1) {
      this.due -= 1;
      const j = this.next, a = Math.sin((j + 1) * 12.9898) * 43758.5453, b = Math.sin((j + 1) * 78.233) * 12345.678, r = a - Math.floor(a) - 0.5, q = b - Math.floor(b) - 0.5, w = o.spread ?? 0.3;
      this.next = (j + 1) % PUFFS;
      this.pos.set([at[0] + r * w, at[1] + 0.1, at[2] + q * w], j * 3);
      this.vel.set([vel[0] + r * 1.6, vel[1] + 0.7 + Math.abs(q), vel[2] + q * 1.6], j * 3);
      this.born[j] = now;
      this.life[j] = (o.life ?? 1.1) * (0.8 + Math.abs(r) * 0.8);
      this.big[j] = (o.big ?? 1) * (0.8 + Math.abs(q));
    }
  }
  update(now: number, dt: number): void {
    let any = false;
    for (let j = 0; j < PUFFS; j++) {
      const t = (now - this.born[j]!) / this.life[j]!;
      if (t < 0 || t > 1) {
        this.look[j * 3 + 1] = 0;
        continue;
      }
      any = true;
      if (this.o.hard) this.vel[j * 3 + 1]! -= 9 * dt;
      for (let a = 0; a < 3; a++) this.pos[j * 3 + a]! += this.vel[j * 3 + a]! * dt;
      this.look[j * 3] = this.big[j]! * (this.o.hard ? 1 : 0.55 + 1.9 * t);
      this.look[j * 3 + 1] = Math.min(1, t * 8) * (this.o.hard ? Math.min(1, (1 - t) * 4) : (1 - t) ** 1.4 * (this.o.op ?? 0.62));
      this.look[j * 3 + 2] = j * 1.7 + t * 0.8;
    }
    this.points.visible = any;
    this.points.geometry.attributes["position"]!.needsUpdate = true;
    this.points.geometry.attributes["look"]!.needsUpdate = true;
    this.points.material.uniforms["k"]!.value = this.px();
  }
}

/** A soft white ribbon that thins behind something moving. `set` takes its way, newest first (none hides it). */
export class Wake {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly N: number;
  constructor(n = 40, private readonly width = 0.13, private readonly op = 0.42) {
    this.N = n;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array((n + 1) * 9), 3));
    g.setAttribute("color", new Float32BufferAttribute(new Float32Array((n + 1) * 9), 3));
    const ix: number[] = [];
    for (let i = 1; i <= n; i++) for (const j of [0, 1]) {
      const q = (i - 1) * 3 + j;
      ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
    }
    g.setIndex(ix);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide, fog: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }
  set(pts: readonly V3[], eye: V3, fade = 1): void {
    const on = pts.length > 1 && fade > 0;
    this.mesh.visible = on;
    if (!on) return;
    const p = this.mesh.geometry.getAttribute("position") as Float32BufferAttribute, c = this.mesh.geometry.getAttribute("color") as Float32BufferAttribute;
    const E = new Vector3(...eye), a = new Vector3(), b = new Vector3(), s = new Vector3();
    for (let i = 0; i <= this.N; i++) {
      const t = i / this.N, f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f));
      const P = pts[k]!, Q = pts[k + 1]!;
      a.set(lerp(P[0], Q[0], f - k), lerp(P[1], Q[1], f - k), lerp(P[2], Q[2], f - k));
      b.set(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]);
      s.copy(b).cross(E.clone().sub(a)).normalize().multiplyScalar(this.width * (1 - t * 0.75));
      p.setXYZ(i * 3, a.x + s.x, a.y + s.y, a.z + s.z);
      p.setXYZ(i * 3 + 1, a.x, a.y, a.z);
      p.setXYZ(i * 3 + 2, a.x - s.x, a.y - s.y, a.z - s.z);
      const e = Math.pow(1 - t, 1.5) * this.op * fade;
      c.setXYZ(i * 3 + 1, e, e, e * 1.08);
    }
    p.needsUpdate = c.needsUpdate = true;
  }
}

/** Every object a view adds is freed by its host; the textures it paints are freed here. */
export function freeTextures(root: Object3D): void {
  const seen = new Set<Texture>();
  root.traverse((o) => {
    const m = (o as Mesh).material as Material | Material[] | undefined;
    for (const x of Array.isArray(m) ? m : m ? [m] : [])
      for (const k of ["map", "alphaMap", "bumpMap", "emissiveMap", "roughnessMap"] as const) {
        const t = (x as unknown as Record<string, Texture | null | undefined>)[k];
        if (t && t !== softCache && t !== shadeCache) seen.add(t);
      }
  });
  for (const t of seen) t.dispose();
}
