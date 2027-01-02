// @ts-nocheck
// Made by gen2.ts from src/lib/three/games/curling3dHall.ts. Not app code.
/**
 * Curl Champ's signed arena, live (curlRev 7, December 2026; display only, never read by the sim or the server): the
 * long blue hall, the ice with its reflection, the crowd, the hero who slides out with the stone and sweeps ahead of
 * it, and the finish. Ported from the signed mockup's own scene code and Blender models (branch claude/sports-mockups-a,
 * docs/design/mockups-dec-2026/claude/sports/source-a/), the models cut down for phones by scripts/three-art/curling/live.py.
 *
 * Metres, as curling3dLayout.ts: the sim's +x is scene −x, z runs from the near hog line to the far tee (28.35). The
 * cameras are the 2D view's own (curlingView.ts, curlingHall.renderer.ts), so both views show the same picture.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  EquirectangularReflectionMapping,
  FloatType,
  Fog,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  NoToneMapping,
  Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  RingGeometry,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type IUniform,
  type Material,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CanvasSize } from "@/lib/arcade/engine";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import {
  BUTTON_R,
  CU,
  CURL_AIM,
  CURL_OPP_SHOW,
  CURL_SLIDE,
  CURL_START_MAX,
  CURL_TRAVEL,
  EIGHT_FOOT_R,
  FOUR_FOOT_R,
  HOG_FAR,
  HOG_NEAR,
  HOUSE_R,
  SHEET_HALF_W,
  TEAM_MINE,
  curlRedIntent,
  curlRedPath,
  curlStonesFor,
  type CurlingState,
} from "@/lib/arcade/curling";
import { CURL_PRESENT } from "@/lib/arcade/curling.renderer";
import { FLECKS, GHOST_R, GUIDE, ringColour, STOP_R } from "@/lib/arcade/curlingGuide.renderer";
import { curlEndView, curlFinishSweep, curlGuideWay, curlHallFrame, curlHeldSeen, curlNextTurn, curlSlid, curlStoneTurn } from "@/lib/arcade/curlingHall.renderer";
import { CURL_RAIL_Z } from "@/lib/arcade/curlingView";
import type { GameLook } from "@/lib/arcade/skins/look";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { applyToThreeCamera, createHost, type ThreeHost } from "@/lib/three/host";
import { liteMaterials } from "@/lib/three/lighting";
import { loadProps, type Prop, type PropSet } from "@/lib/three/loader";
import { cameraMatrices, mul, project, type CameraMatrices, type Mat4 } from "@/lib/three/projection";
import type { ThreeView } from "@/lib/three/view";
import { CURL3D_STONE_R, CURL3D_TEE } from "@/lib/three/games/curling3dLayout";
import { CURLING_3D_URL } from "@/lib/three/games/curling3d.data";
import { wornStone, wornStoneReady } from "@/lib/three/games/skins3dWorn";
import { glacierStone, isGlacier } from "@/lib/three/games/skins3d";
import { Glows, glowTexture, rng, shafts, type Owned } from "@/lib/three/games/sportsLiveKit";

const CROWD_URL = "/3d/curling/crowd.webp";
const ENV_URL = "/3d/curling/arena-env.rgbe";
const TEE = CURL3D_TEE;
const SW = SHEET_HALF_W / 100;
/** The mockup's far tee is 13 m up its own sheet. */
const OFF = TEE - 13;
/** Where the hero's hand is on the stone, and where his broom meets the ice (metres in his own frame, from the mockup). */
const HANDLE = [0.17821, 1.03269] as const;
const BROOM = [-0.41963, 0.79981] as const;
const BROOM_AT = [0.14, 0.86, 0.3] as const;
const GOLD = "#ffbe32"; // design-lint-ignore: 3D game art
const RED = "#ff2338"; // design-lint-ignore: 3D game art
const BLUE = "#1fa8ff"; // design-lint-ignore: 3D game art

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** A point across (m, the screen's right), along (m from the near hog line) and up. */
const at = (x: number, z: number, h = 0) => new Vector3(-x, h, z);
const mx = (simX: number) => simX / 100;
const mz = (simY: number) => (HOG_NEAR - simY) / 100;


/** curlRev 9's frost: white over the ice, flecked, with a clear edge where it starts and stops. */
function frostTexture(own: Owned): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(255,255,255,0.66)";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(64,128,206,0.55)";
  for (const [x, y, r] of FLECKS) g.fillRect((x + 1) * 256, y * 250, r * 6, r * 5);
  g.fillStyle = "rgba(38,104,190,0.8)";
  g.fillRect(0, 0, 512, 5);
  g.fillRect(0, 251, 512, 5);
  const t = new CanvasTexture(c);
  t.colorSpace = "srgb";
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  own.push(t);
  return t;
}

/* ---------------------------------- what is fetched ---------------------------------- */

export interface CurlArenaKit {
  props: PropSet;
  crowd: Texture;
  env: Uint8Array;
}
let kit: Promise<CurlArenaKit> | null = null;
export function loadCurlArena(): Promise<CurlArenaKit> {
  if (!kit) {
    kit = Promise.all([
      loadProps(CURLING_3D_URL),
      new TextureLoader().loadAsync(CROWD_URL),
      fetch(ENV_URL).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("arena light")))),
    ]).then(([props, crowd, env]) => ({ props, crowd, env: new Uint8Array(env) }));
    kit.catch(() => (kit = null));
  }
  return kit;
}

/** The mockup's rendered hall as the light that falls on everything (128 × 64, shared-exponent). */
function arenaLight(host: ThreeHost, bytes: Uint8Array, owned: Owned): Texture {
  const w = 128;
  const h = 64;
  const px = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const o = ((h - 1 - y) * w + x) * 4;
      const e = 2 ** (bytes[i + 3]! - 136);
      px[o] = bytes[i]! * e;
      px[o + 1] = bytes[i + 1]! * e;
      px[o + 2] = bytes[i + 2]! * e;
      px[o + 3] = 1;
    }
  const t = new DataTexture(px, w, h, RGBAFormat, FloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  const p = new PMREMGenerator(host.renderer);
  const rt = p.fromEquirectangular(t);
  t.dispose();
  p.dispose();
  owned.push(rt);
  return rt.texture;
}

/* ---------------------------------- light ---------------------------------- */

/** Light lying in the ice along a path: solid down its middle, soft at its edges. */
class Ribbon {
  readonly mesh: Mesh;
  private readonly pos: BufferAttribute;
  private readonly ink: BufferAttribute;
  constructor(private readonly max: number, owned: Owned, order: number, additive = false) {
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(max * 12), 3).setUsage(DynamicDrawUsage);
    this.ink = new BufferAttribute(new Float32Array(max * 16), 4).setUsage(DynamicDrawUsage);
    g.setAttribute("position", this.pos);
    g.setAttribute("color", this.ink);
    const ix: number[] = [];
    for (let i = 0; i < max - 1; i++)
      for (let j = 0; j < 3; j++) {
        const o = i * 4 + j;
        ix.push(o, o + 1, o + 4, o + 1, o + 5, o + 4);
      }
    g.setIndex(ix);
    const m = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: DoubleSide, ...(additive ? { blending: AdditiveBlending } : {}) });
    owned.push(g, m);
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
  }
  /** `pts` across and along (m); `alpha` for a point's share of the way (0 to 1). */
  set(pts: readonly (readonly [number, number])[], half: number, c: Color, alpha: (t: number, i: number) => number, soft = 1.9, h = 0.005): void {
    const n = Math.min(this.max, pts.length);
    this.mesh.visible = n > 1;
    if (n < 2) return;
    let len = 0;
    const run = [0];
    for (let i = 1; i < n; i++) run.push((len += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])));
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(n - 1, i + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const sx = ((b[1] - a[1]) / l) * half;
      const sz = (-(b[0] - a[0]) / l) * half;
      const k = alpha(run[i]! / (len || 1), i);
      for (let j = 0; j < 4; j++) {
        const q = [-soft, -1, 1, soft][j]!;
        this.pos.setXYZ(i * 4 + j, -(pts[i]![0] + sx * q), h, pts[i]![1] + sz * q);
        this.ink.setXYZW(i * 4 + j, c.r, c.g, c.b, j === 0 || j === 3 ? 0 : k);
      }
    }
    this.pos.needsUpdate = this.ink.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, (n - 1) * 18);
  }
  off(): void {
    this.mesh.visible = false;
  }
}

/* ---------------------------------- the ice ---------------------------------- */

interface Ice {
  mesh: Mesh;
  mirror: Mirror | null;
}

const lin = (hex: string) => {
  const c = new Color(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};

/** The sheet, its house and lines worked out a pixel at a time, so they stay sharp at any distance. */
function buildIce(host: ThreeHost, env: Texture, rot: number, owned: Owned): Ice {
  // Marks worked into the ice by the stones before.
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080"; // design-lint-ignore: 3D game art (a plain grey the shader reads as "no mark")
  g.fillRect(0, 0, 256, 512);
  const R = rng(5);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = i % 3 ? `rgba(255,255,255,${0.08 + R() * 0.2})` : `rgba(60,110,170,${0.08 + R() * 0.14})`;
    const y = R() * 512;
    const h = 40 + R() * 200;
    const x = R() * 256;
    const w = 0.6 + R() * 1.6;
    g.fillRect(x, y, w, h);
    g.fillRect(x, y - 512, w, h);
  }
  const marks = new CanvasTexture(c);
  marks.colorSpace = NoColorSpace;
  marks.wrapS = marks.wrapT = RepeatWrapping;
  marks.anisotropy = 4;
  const m = new MeshStandardMaterial({ color: "#d4deea", roughness: 0.3, metalness: 0, envMap: env, envMapIntensity: 0.1 }); // design-lint-ignore: 3D game art (the ice)
  m.envMapRotation.set(0, rot, 0);
  const mirror = host.software ? null : new Mirror(owned);
  m.onBeforeCompile = (s) => {
    s.uniforms["uMarks"] = { value: marks };
    if (mirror) Object.assign(s.uniforms, mirror.u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vI;uniform mat4 mMir;varying vec4 vMir;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvec4 wI=modelMatrix*vec4(position,1.);vI=vec2(-wI.x,wI.z);${mirror ? "vMir=mMir*wI;" : "vMir=vec4(0.);"}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vI;uniform sampler2D uMarks;varying vec4 vMir;${mirror ? "uniform sampler2D tMir;uniform vec3 kMir;" : ""}
float disc(vec2 p,float r,float w){return 1.-smoothstep(r-w,r+w,length(p));}
float band(float d,float h,float w){return (1.-smoothstep(h-w,h+w,abs(d)))*min(1.,h/max(w,1e-5));}
vec3 house(vec3 c,vec2 p){vec2 q=fwidth(p);float w=max(q.x,q.y)*.6+1e-5;
 c=mix(c,${lin("#1d5fd6")},disc(p,${(HOUSE_R / 100).toFixed(3)},w));
 c=mix(c,${lin("#f4fafe")},disc(p,${(EIGHT_FOOT_R / 100).toFixed(3)},w));
 c=mix(c,${lin("#e0243a")},disc(p,${(FOUR_FOOT_R / 100).toFixed(3)},w));
 c=mix(c,${lin("#f4fafe")},disc(p,${(BUTTON_R / 100).toFixed(3)},w));return c;}`,
      )
      .replace(
        "#include <map_fragment>",
        `{vec2 q=fwidth(vI)*.6+1e-5;float e=abs(vI.x)/${SW.toFixed(3)};
 vec3 ic=mix(${lin("#eaf5fd")},${lin("#c3dcf1")},e*e);
 ic*=1.+(texture2D(uMarks,vI*vec2(.42,.085)).r-.502)*.55;
 ic=house(ic,vI-vec2(0.,${TEE.toFixed(3)}));ic=house(ic,vI-vec2(0.,${(TEE - 34.75).toFixed(3)}));
 vec3 ink=${lin("#142850")},rd=${lin("#e0243a")};
 ic=mix(ic,ink,.75*band(vI.y-${TEE.toFixed(3)},.014,q.y));
 ic=mix(ic,ink,.45*band(vI.y-${(TEE + HOUSE_R / 100).toFixed(3)},.011,q.y));
 ic=mix(ic,rd,band(vI.y-${mz(HOG_FAR).toFixed(3)},.055,q.y));
 ic=mix(ic,rd,band(vI.y,.055,q.y));
 ic=mix(ic,ink,.65*band(vI.x,.013,q.x));
 ic*=mix(1.,.72,smoothstep(.94,1.,e));
 diffuseColor.rgb*=ic;}`,
      );
    if (mirror)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `{vec2 q=vMir.xy/vMir.w;float fr=kMir.z+(1.-kMir.z)*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);vec3 R=textureLod(tMir,q,kMir.y).rgb*.6+textureLod(tMir,q+vec2(0.,.004),kMir.y+1.).rgb*.4;outgoingLight+=R*fr*kMir.x;}
#include <opaque_fragment>`,
      );
  };
  const g2 = new PlaneGeometry(2 * SW, 42.2);
  g2.rotateX(-Math.PI / 2);
  const mesh = new Mesh(g2, m);
  mesh.position.set(0, 0, OFF + (17.2 - 25) / 2);
  mesh.receiveShadow = !host.software;
  owned.push(marks, m, g2);
  return { mesh, mirror };
}

/** The ice's reflection: the hall, the crowd, the stones and the hero drawn once more from under it, small and soft. */
class Mirror {
  readonly hide: Object3D[] = [];
  readonly u: { tMir: IUniform; mMir: IUniform<Matrix4>; kMir: IUniform<Vector3> };
  private readonly rt: WebGLRenderTarget;
  private readonly cam = new PerspectiveCamera();
  private readonly plane = [new Plane(new Vector3(0, 1, 0), 0.0005)];
  constructor(owned: Owned) {
    this.rt = new WebGLRenderTarget(256, 512, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
    this.u = { tMir: { value: this.rt.texture }, mMir: { value: new Matrix4() }, kMir: { value: new Vector3(0.5, 1, 0.16) } };
    owned.push(this.rt);
  }
  update(host: ThreeHost, pose: CameraMatrices["pose"], size: CanvasSize, full: Mat4, w: number, h: number): void {
    const rw = Math.max(64, Math.round(w * 0.75));
    const rh = Math.max(64, Math.round(h * 0.75));
    if (this.rt.width !== rw || this.rt.height !== rh) this.rt.setSize(rw, rh);
    const under = (v: readonly number[]): [number, number, number] => [v[0]!, -v[1]!, v[2]!];
    const c = cameraMatrices({ ...pose, eye: under(pose.eye), target: under(pose.target), up: [0, -1, 0] }, size.width, size.height);
    const proj = mul(full, c.proj);
    const viewProj = mul(full, c.viewProj);
    applyToThreeCamera(this.cam, { ...c, proj, viewProj });
    this.u.mMir.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(new Matrix4().fromArray(viewProj));
    const r = host.renderer;
    const seen = this.hide.map((o) => o.visible);
    for (const o of this.hide) o.visible = false;
    const tone = r.toneMapping;
    const planes = r.clippingPlanes;
    const auto = r.shadowMap.autoUpdate;
    r.toneMapping = NoToneMapping;
    r.clippingPlanes = this.plane;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(host.scene, this.cam);
    r.setRenderTarget(null);
    r.toneMapping = tone;
    r.clippingPlanes = planes;
    r.shadowMap.autoUpdate = auto;
    this.hide.forEach((o, i) => (o.visible = seen[i]!));
  }
}

/* ---------------------------------- the crowd ---------------------------------- */

/** The crowd's cards (scripts/three-art/crowd-cards.ts): 8 coats across; sitting, clapping, up, each facing you and turned. */
const CARD = { w: 1.2, h: 2.304, cols: 8, rows: 6 } as const;

interface Crowd {
  mesh: Mesh;
  u: { uUp: IUniform<number>; uT: IUniform<number>; uLift: IUniform<number>; uSoft: IUniform<number>; uFog: IUniform<Color>; uNear: IUniform<Vector2> };
}

function buildCrowd(map: Texture, owned: Owned): Crowd {
  map.colorSpace = NoColorSpace;
  map.premultiplyAlpha = true;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const R = rng(11);
  const seats: { x: number; z: number; h: number; side: number }[] = [];
  for (let i = 0; i < 9; i++) for (let x = -11; x <= 11; x += 0.56) seats.push({ x: x + (i % 2) * 0.28 + (R() - 0.5) * 0.1, z: 17.2 + 3.12 + i * 0.92 + OFF, h: 0.95 + i * 0.52, side: 0 });
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      for (let y = -22; y <= 19; y += 0.58) seats.push({ x: s * (2.35 + 3.32 + i * 0.92), z: y + (i % 2) * 0.29 + (R() - 0.5) * 0.1 + OFF, h: 0.95 + i * 0.52, side: s });
  // Far to near, so each card's soft edge lies over the ones behind it.
  const far = (q: (typeof seats)[number]) => Math.hypot(q.x, q.z + 6, q.h - 2);
  seats.sort((a, b) => far(b) - far(a));
  const g = new InstancedBufferGeometry();
  const q = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  const pos = new Float32Array(seats.length * 4);
  const cell = new Float32Array(seats.length * 4);
  seats.forEach((s, i) => {
    const r = R();
    const turned = s.side ? 1 : 0;
    const sits = r < 0.62;
    pos.set([-s.x, s.h - (sits ? 0.02 : 0), s.z, R()], i * 4);
    // Coat; the pose they watch in; the pose for a win; which way they are turned and how tall.
    cell.set([Math.floor(R() * CARD.cols), (sits ? 0 : r < 0.88 ? 2 : 4) + turned, (R() < 0.75 ? 4 : 2) + turned, (s.side > 0 ? -1 : 1) * (0.96 + R() * 0.09)], i * 4);
  });
  g.setAttribute("iPos", new InstancedBufferAttribute(pos, 4));
  g.setAttribute("iCell", new InstancedBufferAttribute(cell, 4));
  g.instanceCount = seats.length;
  const u = { map: { value: map }, uUp: { value: 0 }, uT: { value: 0 }, uLift: { value: 0.86 }, uSoft: { value: 0 }, uFog: { value: new Color("#152a5e") }, uNear: { value: new Vector2(16, 44) } }; // design-lint-ignore: 3D game art (the hall's haze)
  const m = new ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 iPos,iCell;uniform float uUp,uT;varying vec2 v;varying float d;
void main(){float on=step(iPos.w,uUp);float row=mix(iCell.y,iCell.z,on);vec3 p=iPos.xyz;p.y+=on*abs(sin(uT*5.+iPos.w*40.))*.08;
 vec2 t=normalize(cameraPosition.xz-p.xz);float k=abs(iCell.w);
 p+=vec3(t.y,0.,-t.x)*position.x*${CARD.w.toFixed(3)}*k;p.y+=position.y*${CARD.h.toFixed(3)}*k;
 v=vec2((iCell.x+position.x*sign(iCell.w)+.5)/${CARD.cols}.,1.-(row+1.-position.y)/${CARD.rows}.);
 vec4 q=viewMatrix*vec4(p,1.);d=-q.z;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform sampler2D map;uniform float uLift,uSoft;uniform vec3 uFog;uniform vec2 uNear;varying vec2 v;varying float d;
void main(){vec4 t=texture2D(map,v,uSoft);if(t.a<.02)discard;vec3 c=pow(t.rgb/t.a,vec3(2.2))*uLift;
 c=mix(c,uFog,smoothstep(uNear.x,uNear.y,d));gl_FragColor=vec4(c,min(1.,t.a));
#include <colorspace_fragment>
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  owned.push(g, m, q);
  return { mesh, u };
}

/* ---------------------------------- the hero and the stones ---------------------------------- */

const list = (m: Material | Material[]) => (Array.isArray(m) ? m : [m]);

/** One of the hero's poses, able to fade as one solid figure (his depth is drawn first, then his colours). */
class Pose {
  readonly group = new Group();
  private readonly body: Mesh;
  private readonly depth: Mesh;
  private readonly mats: Material[];
  constructor(prop: Prop, place: (m: Object3D) => void, shadow: boolean) {
    this.mats = list(prop.material).map((m) => m.clone());
    this.body = new Mesh(prop.geometry, this.mats);
    this.body.castShadow = this.body.receiveShadow = shadow;
    this.depth = new Mesh(prop.geometry, new MeshBasicMaterial({ colorWrite: false }));
    this.depth.material = this.mats.map(() => this.depth.material as Material);
    this.depth.renderOrder = 9;
    this.body.renderOrder = 10;
    for (const m of [this.body, this.depth]) place(m);
    // The models look up the sheet in the mockup's frame, which is turned half round from this one.
    this.group.rotation.y = Math.PI;
    this.group.add(this.depth, this.body);
    this.group.visible = false;
  }
  show(x: number, z: number, k: number): void {
    this.group.visible = k > 0.01;
    if (!this.group.visible) return;
    this.group.position.set(-x, 0, z);
    const see = k < 0.995;
    this.depth.visible = see;
    for (const m of this.mats) {
      if (m.transparent !== see) {
        m.transparent = see;
        m.needsUpdate = true;
      }
      m.opacity = see ? k : 1;
    }
    this.body.castShadow = this.body.receiveShadow && k > 0.5;
  }
  hide(): void {
    this.group.visible = false;
  }
  dispose(): void {
    for (const m of [...this.mats, ...list(this.depth.material)]) m.dispose();
  }
}

const STONES = 20;

/* ---------------------------------- the view ---------------------------------- */

export class CurlArena implements ThreeView<CurlingState> {
  private readonly owned: Owned = [];
  private readonly ice: Ice;
  /** The player's own stones (skins3dWorn.ts; Glacier's are skins3d.ts), built when they first have them on. */
  private readonly wornStones = new Map<string, { body: InstancedMesh; cap: InstancedMesh }>();
  private wearing: string | null = null;
  private stone!: { geometry: BufferGeometry; body: BufferGeometry; cap: BufferGeometry; mats: Material[] };
  private readonly crowd: Crowd;
  private readonly glows: Glows;
  private readonly hazy: ReturnType<typeof shafts>;
  private readonly won: ReturnType<typeof shafts>;
  private readonly wonCool: ReturnType<typeof shafts>;
  private readonly key = new DirectionalLight("#fff6e6", 2.1); // design-lint-ignore: 3D game art (light)
  private readonly rim = new DirectionalLight("#8fc0ff", 1.5); // design-lint-ignore: 3D game art (light)
  private readonly fog: Fog;
  private readonly body: InstancedMesh;
  private readonly cap: InstancedMesh;
  private readonly shades: InstancedMesh;
  private readonly ghost: Mesh;
  private readonly slide: Pose;
  private readonly release: Pose;
  private readonly sweep: Pose;
  private readonly flat = new Group();
  private readonly red: Ribbon;
  private readonly rail: Ribbon;
  private readonly trail: Ribbon;
  private readonly threads: Ribbon[];
  private readonly dots: InstancedMesh;
  private readonly rings: { start: Mesh; ends: [Mesh, Mesh]; target: Mesh; home: Mesh[] };
  private readonly pools: { start: Mesh; broom: Mesh; house: Mesh };
  private readonly guide: { wish: Mesh; gold: readonly [Mesh, Mesh]; stop: readonly [Mesh, Mesh]; lit: readonly [Mesh, Mesh]; frost: Mesh[] };
  private readonly dusk: Mesh;
  private readonly floods: Vector3[] = [];
  private readonly fit = { key: "", frames: 0, w: 1, h: 1, ox: 0, oy: 0 };

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement, art: CurlArenaKit) {
    const { scene } = host;
    const soft = host.software;
    const own = this.owned;
    const prop = (n: string): Prop => {
      const p = art.props.get(n);
      if (!p) throw new Error(`Curl Champ's arena has no ${n}`);
      return p;
    };
    // The mockup's probe looks along its own sheet: a quarter turn, and the half turn between the two frames.
    const rot = Math.PI * 1.5;
    const env = arenaLight(host, art.env, own);
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    scene.environmentRotation.set(0, rot, 0);
    this.fog = new Fog("#152a5e", 16, 44); // design-lint-ignore: 3D game art (the hall's haze)
    scene.fog = this.fog;
    scene.background = new Color("#152a5e"); // design-lint-ignore: 3D game art (the hall's haze)

    // The hall.
    const plain = (m: Material): Material => {
      const s = m.clone() as MeshStandardMaterial;
      if (s.name === "brd") s.color.set("#a9bde4"); // design-lint-ignore: 3D game art (the boards)
      if (s.name === "edge") s.emissiveIntensity = 1.4;
      if (s.name === "goldl") s.emissiveIntensity = 1.2;
      if (!soft) {
        own.push(s);
        return s;
      }
      const l = new MeshLambertMaterial({ color: s.color, map: s.map, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity, vertexColors: s.vertexColors, side: s.side });
      l.name = s.name;
      s.dispose();
      own.push(l);
      return l;
    };
    const placed = (m: Object3D) => {
      m.rotation.y = Math.PI;
      m.position.z = OFF;
      m.scale.x = SW / 2.35;
    };
    const h = prop("hall");
    const hall = new Mesh(h.geometry, list(h.material).map(plain));
    const b = prop("bulbs");
    const lit = new MeshBasicMaterial({ color: new Color("#ffffff").multiplyScalar(1.2), toneMapped: false, fog: false });
    const bulbs = new Mesh(b.geometry, lit);
    placed(hall);
    placed(bulbs);
    const wallMap = (() => {
      const c = document.createElement("canvas");
      c.width = 4;
      c.height = 256;
      const g = c.getContext("2d")!;
      const q = g.createLinearGradient(0, 0, 0, 256);
      q.addColorStop(0, "#0a1440"); // design-lint-ignore: 3D game art (the hall)
      q.addColorStop(0.5, "#1f3f92"); // design-lint-ignore: 3D game art (the hall)
      q.addColorStop(1, "#122558"); // design-lint-ignore: 3D game art (the hall)
      g.fillStyle = q;
      g.fillRect(0, 0, 4, 256);
      return new CanvasTexture(c);
    })();
    wallMap.colorSpace = "srgb";
    const wall = new Mesh(new PlaneGeometry(90, 40), new MeshBasicMaterial({ map: wallMap, fog: false, toneMapped: false, side: DoubleSide }));
    wall.position.set(0, 9, 34 + OFF);
    const floor = new Mesh(new PlaneGeometry(40, 80).rotateX(-Math.PI / 2), soft ? new MeshLambertMaterial({ color: "#26386e" }) : new MeshStandardMaterial({ color: "#16244e", roughness: 0.7 })); // design-lint-ignore: 3D game art (the hall's floor)
    floor.position.set(0, -0.012, OFF - 7);
    own.push(lit, wallMap, wall.geometry, wall.material as Material, floor.geometry, floor.material as Material);
    scene.add(hall, bulbs, wall, floor);

    this.ice = buildIce(host, env, rot, own);
    scene.add(this.ice.mesh);
    this.crowd = buildCrowd(art.crowd, own);
    scene.add(this.crowd.mesh);

    // The light: floods along the trusses, and the haze they cut through.
    scene.add(new HemisphereLight("#cfe0ff", "#3a5ba8", 0.95)); // design-lint-ignore: 3D game art (light)
    if (!soft) {
      this.key.castShadow = true;
      this.key.shadow.mapSize.set(1024, 1024);
      Object.assign(this.key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5, near: 0.5, far: 14 });
      this.key.shadow.radius = 4;
      this.key.shadow.bias = -0.0005;
      this.key.shadow.normalBias = 0.012;
    }
    scene.add(this.key, this.key.target, this.rim, this.rim.target);
    const glow = glowTexture(own);
    this.glows = new Glows(64, glow, own);
    for (let i = 0; i < 8; i++) for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) this.floods.push(at(x, -17.13 + i * 5 + OFF, 6.17));
    this.hazy = shafts(
      this.floods.filter((_, i) => i % 2 === 0).map((q) => ({ a: q, b: at(-q.x * 1.25, q.z - 2, 0.4), r0: 0.17, r1: 0.95, near: q.z < 15 + OFF ? 1 : 0 })),
      "#9cc4ff", // design-lint-ignore: 3D game art (light)
      1.3,
      own,
    );
    const over = this.floods.filter((q) => q.z > 7 + OFF);
    const beam = (q: Vector3) => ({ a: q, b: at(-q.x * 0.12, TEE, 0.6), r0: 0.17, r1: 0.55 });
    this.won = shafts(over.filter((_, i) => i % 5 !== 1).map(beam), "#ffd48a", 1.3, own); // design-lint-ignore: 3D game art (light)
    this.wonCool = shafts(over.filter((_, i) => i % 5 === 1).map(beam), "#7fd0ff", 1.3, own); // design-lint-ignore: 3D game art (light)
    scene.add(this.hazy.mesh, this.won.mesh, this.wonCool.mesh, this.glows.mesh);

    // The stones: the granite, its band and its bolt in one draw a part, the handles in their team's colour.
    const st = prop("stone");
    const mats = list(st.material);
    const only = (keep: (name: string) => boolean) => {
      const g = st.geometry.clone();
      g.clearGroups();
      for (const q of st.geometry.groups) if (keep(mats[q.materialIndex ?? 0]!.name)) g.addGroup(q.start, q.count, q.materialIndex);
      own.push(g);
      return g;
    };
    const stoneMats = mats.map(plain);
    this.body = new InstancedMesh(only((n) => n !== "cap"), stoneMats, STONES);
    this.cap = new InstancedMesh(only((n) => n === "cap"), stoneMats, STONES);
    this.stone = { geometry: st.geometry, body: this.body.geometry, cap: this.cap.geometry, mats };
    const c = new Color();
    for (let i = 0; i < STONES; i++) this.cap.setColorAt(i, c);
    for (const q of [this.body, this.cap]) {
      q.castShadow = q.receiveShadow = !soft;
      q.frustumCulled = false;
      scene.add(q);
    }
    const ghostMat = new MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.3 });
    this.ghost = new Mesh(st.geometry, mats.map(() => ghostMat));
    this.ghost.scale.setScalar(CURL3D_STONE_R);
    this.ghost.rotation.y = 0.3;
    this.ghost.renderOrder = 8;
    own.push(ghostMat, this.body, this.cap);
    scene.add(this.ghost);

    const heroProp = (n: string): Prop => {
      const p = prop(n);
      const dyed = p.geometry.hasAttribute("color");
      return {
        geometry: p.geometry,
        material: list(p.material).map((m) => {
          const q = plain(m) as MeshStandardMaterial;
          q.vertexColors = dyed;
          return q;
        }),
      };
    };
    const hand = (m: Object3D) => m.position.set(-HANDLE[0], 0, HANDLE[1] + 0.02);
    this.slide = new Pose(heroProp("slide"), hand, !soft);
    this.release = new Pose(heroProp("release"), hand, !soft);
    this.sweep = new Pose(
      heroProp("sweep"),
      (m) => {
        const [x, y, r] = BROOM_AT;
        const co = Math.cos(r);
        const si = Math.sin(r);
        m.rotation.y = r;
        m.position.set(x - (BROOM[0] * co - BROOM[1] * si), 0, -(y - (BROOM[0] * si + BROOM[1] * co)));
      },
      !soft,
    );
    own.push(this.slide, this.release, this.sweep);
    scene.add(this.slide.group, this.release.group, this.sweep.group);

    // What lies on the ice.
    const basic = (colour: string, opacity = 1) => {
      const m = new MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false });
      own.push(m);
      return m;
    };
    const flatMesh = (g: BufferGeometry, m: Material, order: number, y: number): Mesh => {
      g.rotateX(-Math.PI / 2);
      own.push(g);
      const q = new Mesh(g, m);
      q.renderOrder = order;
      q.position.y = y;
      this.flat.add(q);
      return q;
    };
    const pool = (w: number, d: number, colour: string) => {
      const m = basic(colour);
      m.map = glow;
      m.blending = AdditiveBlending;
      return flatMesh(new PlaneGeometry(w, d), m, 5, 0.004);
    };
    this.red = new Ribbon(96, own, 6);
    this.rail = new Ribbon(4, own, 6);
    this.trail = new Ribbon(120, own, 4);
    this.threads = [0, 1, 2].map(() => new Ribbon(120, own, 6));
    this.flat.add(this.red.mesh, this.rail.mesh, this.trail.mesh, ...this.threads.map((t) => t.mesh));
    const shadeMat = basic("#0a1a40", 1); // design-lint-ignore: 3D game art (shade)
    shadeMat.alphaMap = glow;
    const shadeG = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    own.push(shadeG);
    this.shades = new InstancedMesh(shadeG, shadeMat, STONES + 1);
    this.shades.renderOrder = 3;
    this.shades.frustumCulled = false;
    own.push(this.shades);
    const dotG = new CircleGeometry(0.028, 16).rotateX(-Math.PI / 2);
    own.push(dotG);
    this.dots = new InstancedMesh(dotG, basic("#ffffff", 0.85), 80);
    this.dots.renderOrder = 6;
    this.dots.frustumCulled = false;
    own.push(this.dots);
    this.flat.add(this.shades, this.dots);
    const blue = basic(BLUE);
    const white = basic("#ffffff");
    const home = [0, 1].map((i) => {
      const m = basic("#5cd6ff"); // design-lint-ignore: 3D game art (light)
      m.blending = AdditiveBlending;
      return flatMesh(new RingGeometry(0.965, 1, 96), m, 6, 0.004 + i * 0.0005);
    });
    this.rings = {
      start: flatMesh(new RingGeometry(0.155, 0.2, 64), white, 7, 0.0045),
      ends: [flatMesh(new CircleGeometry(0.06, 32), blue, 6, 0.0045), flatMesh(new CircleGeometry(0.06, 32), blue, 6, 0.0045)],
      target: flatMesh(new RingGeometry(0.15, 0.2, 72), basic(GOLD), 7, 0.0045),
      home,
    };
    // curlRev 9's guide: the ghost of the next stone, the rings (each with a dark edge) and the frost.
    const goldMat = new MeshStandardMaterial({ color: GUIDE.gold, emissive: GUIDE.gold, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, roughness: 0.3 });
    const wish = new Mesh(st.geometry, mats.map(() => goldMat));
    wish.scale.setScalar(CURL3D_STONE_R);
    wish.renderOrder = 8;
    wish.visible = false;
    own.push(goldMat);
    scene.add(wish);
    const edged = (r: number, wide: number, colour: string) => {
      const ink = flatMesh(new RingGeometry(r - wide / 2 - 0.016, r + wide / 2 + 0.016, 72), basic(GUIDE.ink, 0.85), 7, 0.0046);
      const face = flatMesh(new RingGeometry(r - wide / 2, r + wide / 2, 72), basic(colour), 8, 0.0052);
      return [ink, face] as const;
    };
    const frostMap = frostTexture(own);
    this.guide = {
      wish,
      gold: edged(GHOST_R / 100, 0.05, GUIDE.gold),
      stop: edged(STOP_R / 100, 0.07, GUIDE.white),
      lit: edged(CURL3D_STONE_R + 0.08, 0.06, GUIDE.red),
      frost: [0, 1, 2].map(() => {
        const m = basic("#ffffff");
        m.map = frostMap;
        return flatMesh(new PlaneGeometry(4.6, 1), m, 2, 0.0022);
      }),
    };
    this.pools = { start: pool(0.76, 0.76, "#7fd0ff"), broom: pool(1.15, 0.8, "#d6efff"), house: pool(5.2, 5.2, "#ffd48a") }; // design-lint-ignore: 3D game art (light)
    scene.add(this.flat);

    const duskMat = new ShaderMaterial({
      uniforms: { at: { value: new Vector4(0.5, 0.5, 1, 1) }, k: { value: 0 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: "uniform vec4 at;uniform float k;varying vec2 v;void main(){float r=length((v-at.xy)*at.zw);float a=r<.42?mix(0.,.3,max(0.,r)/.42):mix(.3,.68,min(1.,(r-.42)/.58));gl_FragColor=vec4(.055,.078,.188,a*k);}",
    });
    const quad = new PlaneGeometry(2, 2);
    this.dusk = new Mesh(quad, duskMat);
    this.dusk.frustumCulled = false;
    this.dusk.renderOrder = 100;
    own.push(duskMat, quad);
    scene.add(this.dusk);
    this.ice.mirror?.hide.push(this.ice.mesh, this.flat, this.dusk, this.hazy.mesh, floor, this.ghost, this.guide.wish);
  }

  /** The canvas's own size and the world box's place in it (it fills the play area; the stage writes data-box). */
  private fitCanvas(size: CanvasSize): CurlArena["fit"] {
    const f = this.fit;
    const c = this.canvas;
    if ("threeFill" in c.dataset && c.style.width !== "100%") {
      // The stage's side bleed is for a canvas in the world box: this one is full width already.
      c.dataset["bleedL"] = c.dataset["bleedR"] = "0";
      c.style.left = "0px";
      c.style.width = "100%";
      c.style.borderRadius = "0";
    }
    const box = c.dataset["box"] ?? "";
    const key = `${size.width}x${size.height}:${box}:${c.dataset["fillAt"] ?? ""}`;
    if (key === f.key && f.frames++ < 60) return f;
    f.key = key;
    f.frames = 0;
    const fills = "threeFill" in c.dataset;
    f.w = (fills && c.clientWidth) || size.width;
    f.h = (fills && c.clientHeight) || size.height;
    const [ox, oy] = box.split(",").map(Number);
    f.ox = ox || 0;
    f.oy = oy || 0;
    return f;
  }

  draw(state: Readonly<CurlingState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const s = state as CurlingState;
    const aim = CURL_PRESENT.aim;
    const fr = curlHallFrame(s, aim, nowMs, roundEndNow("curling"));
    const { end, endMs } = fr;
    const { swing, pose } = fr.v.hall!;
    const ease = fr.v.hall!.ease * swing;
    const shot = fr.v.shot;
    const still = reducedMotion();
    const soft = this.host.software;
    const win = end?.outcome.result === "win";
    const lost = end?.outcome.result === "loss" ? smooth(0, 900, endMs) : 0;
    const up = win ? smooth(0, 500, endMs) : 0;
    const on = s.over ? curlEndView(s) : null;
    const startX = aim?.startX ?? 0;
    const last = s.theirs + s.thrown - 1;
    const running = s.phase === CURL_TRAVEL && s.active >= 0 && s.team[s.active] === TEAM_MINE && s.live[s.active] ? s.active : on === "throw" ? last : -1;
    const held = curlHeldSeen(s, aim, fr.v);
    const wait = on === "aim" ? { x: startX, y: HOG_NEAR - CURL_RAIL_Z * 100 } : null;
    const run = running >= 0 ? { x: s.x[running]! / CU, y: s.y[running]! / CU } : null;
    const sweep = s.over && run ? curlFinishSweep(run, endMs) : run;
    const hero = held ?? sweep ?? wait;
    const t = running >= 0 && !s.over ? s.travelTicks : 1e6;

    /* -- the light and the hall -- */
    const inHall = shot === "throw" ? swing : 0;
    const z0 = hero ? Math.min(TEE + 1, mz(hero.y)) : TEE;
    const focus = shot === "throw" ? lerp(TEE - 0.4, z0, swing) : TEE - 0.4;
    this.key.position.copy(at(-2.2, focus - 1.6, 7));
    this.key.target.position.copy(at(0, focus + 0.6));
    this.rim.position.copy(at(2.5, focus + 7, 4.5));
    this.rim.target.position.copy(at(0, focus));
    this.key.target.updateMatrixWorld();
    this.rim.target.updateMatrixWorld();
    this.fog.near = lerp(16, 34, inHall);
    this.fog.far = lerp(44, 84, inHall);
    const cu = this.crowd.u;
    cu.uNear.value.set(this.fog.near, this.fog.far);
    // Behind the stone and the house the crowd is far out of focus, the win included (signed).
    const far = shot === "throw" ? ease : 0;
    cu.uLift.value = lerp(lerp(1.5, 0.5, far), lerp(0.95, 0.55, far), up);
    cu.uSoft.value = lerp(3.4 * far, lerp(0.4, 3.2, far), up);
    cu.uUp.value = up * 0.96;
    cu.uT.value = still ? 0.3 : nowMs / 1000;
    // Over the house the camera is up among the near floods, so those are out until it comes down.
    this.hazy.hold.value = inHall;
    this.hazy.k.value = lerp(0.13, 0.05, inHall) * (1 - 0.7 * up);
    const beams = up * lerp(1, 0.3, smooth(900, 2300, endMs));
    this.won.k.value = this.wonCool.k.value = 0.1 * beams;
    this.won.mesh.visible = this.wonCool.mesh.visible = beams > 0.01;
    this.glows.begin();
    const cool = new Color("#dfeaff"); // design-lint-ignore: 3D game art (light)
    const warm = new Color("#ffd48a"); // design-lint-ignore: 3D game art (light)
    for (const q of this.floods) {
      const far = q.z >= 15 + OFF;
      this.glows.add(q, 0.95 + 0.9 * beams, up ? cool.clone().lerp(warm, 0.8 * up) : cool, 0.85 * (far ? 1 : inHall));
    }

    /* -- the stones -- */
    const M = new Matrix4();
    const Q = new Quaternion();
    const UP = new Vector3(0, 1, 0);
    const S = new Vector3(CURL3D_STONE_R, CURL3D_STONE_R, CURL3D_STONE_R);
    const gold = new Color("#ffb21c"); // design-lint-ignore: 3D game art (the handles)
    const crimson = new Color("#e8182c"); // design-lint-ignore: 3D game art (the handles)
    let n = 0;
    // The stones as they were dealt, and the player's own in their skin when they have one on.
    const own = this.wearing ? this.wornStones.get(this.wearing) : undefined;
    let plainN = 0;
    let ownN = 0;
    const put = (x: number, y: number, mine: boolean, turn: number) => {
      if (n >= STONES) return;
      const p = at(mx(x), mz(y));
      const skinned = own && mine ? own : null;
      const body = skinned ? skinned.body : this.body;
      const cap = skinned ? skinned.cap : this.cap;
      const i = skinned ? ownN++ : plainN++;
      body.setMatrixAt(i, M.compose(p, Q.setFromAxisAngle(UP, Math.PI - turn), S));
      cap.setMatrixAt(i, M);
      // Glacier's handle takes the side's colour as the game's own does; the other sets' handles are their skin's.
      if (!skinned || isGlacier(this.wearing)) cap.setColorAt(i, mine ? gold : crimson);
      this.shades.setMatrixAt(n, M.compose(p.setY(0.001), Q.identity(), new Vector3(CURL3D_STONE_R * 4.4, 1, CURL3D_STONE_R * 4.4)));
      n++;
    };
    for (let i = 0; i < s.x.length; i++) if (s.live[i]) put(s.x[i]! / CU, s.y[i]! / CU, s.team[i] === TEAM_MINE, curlStoneTurn(s, i));
    const aiming = s.phase === CURL_AIM && !s.over && !!aim;
    const setting = aiming && shot === "aim";
    if (setting) put(startX, HOG_NEAR - CURL_RAIL_Z * 100, !s.rivalTurn, curlNextTurn(s, aim, nowMs, null));
    if (held) put(held.x, held.y, !s.rivalTurn, curlNextTurn(s, aim, nowMs, curlSlid(held.y)));
    if (wait) put(wait.x, wait.y, true, curlNextTurn(s, aim, nowMs, 0));
    let m = n;
    if (soft && hero && shot === "throw") this.shades.setMatrixAt(m++, M.compose(at(mx(hero.x) - 0.25, mz(hero.y) - (held ? 0.9 : -0.5), 0.0012), Q.identity(), new Vector3(1.7, 1, 1.5)));
    this.body.count = this.cap.count = plainN;
    for (const q of this.wornStones.values()) {
      const n = q === own ? ownN : 0;
      q.body.count = q.cap.count = n;
      q.body.visible = q.cap.visible = n > 0;
      q.body.instanceMatrix.needsUpdate = q.cap.instanceMatrix.needsUpdate = true;
      if (q.cap.instanceColor) q.cap.instanceColor.needsUpdate = true;
    }
    this.shades.count = m;
    this.body.instanceMatrix.needsUpdate = this.cap.instanceMatrix.needsUpdate = this.shades.instanceMatrix.needsUpdate = true;
    this.cap.instanceColor!.needsUpdate = true;

    /* -- the hero -- */
    this.slide.hide();
    this.release.hide();
    this.sweep.hide();
    let brush = 0;
    if (held) this.slide.show(mx(held.x), mz(held.y), 1);
    if (run && sweep && shot === "throw") {
      if (t < 40) this.release.show(mx(run.x), mz(run.y) - (t * t * 0.11) / 100, 1 - smooth(6, 40, t));
      if (t > 10) {
        const come = 1 - smooth(10, 54, t);
        brush = 1 - come;
        this.sweep.show(mx(sweep.x) + 2.5 * come + (come > 0 ? 0 : fr.broom / 100), mz(sweep.y), smooth(10, 26, t));
      }
    }
    if (wait) {
      brush = smooth(120, 700, endMs);
      this.sweep.show(mx(wait.x), mz(wait.y), brush);
    }

    /* -- curlRev 9's guide -- */
    const nine = s.rev >= 9;
    const g9 = nine && !s.over && aim?.guide && aim.aids9 ? aim.guide : null;
    const lay = (q: Mesh, x: number, y: number) => {
      q.position.x = -mx(x);
      q.position.z = mz(y);
    };
    const showRing = (pair: readonly [Mesh, Mesh], p: { x: number; y: number } | null, colour?: string, k = 1) => {
      for (const q of pair) {
        q.visible = !!p;
        if (!p) continue;
        lay(q, p.x, p.y);
        q.scale.set(k, 1, k);
      }
      if (p && colour) (pair[1].material as MeshBasicMaterial).color.set(colour);
    };
    const mine = s.phase === CURL_AIM || s.phase === CURL_TRAVEL;
    const G = this.guide;
    showRing(G.gold, g9 && mine && !(s as any).noGhost ? g9.ghost : null, (s as any).rivalTurn ? RED : GUIDE.gold);
    showRing(G.stop, g9?.look?.live && mine && (g9.push || !aiming) ? g9.look : null, g9 ? ringColour(g9.tone) : undefined);
    const red9 = g9 && aiming && g9.lit >= 0 && s.live[g9.lit] ? { x: s.x[g9.lit]! / CU, y: s.y[g9.lit]! / CU } : null;
    showRing(G.lit, red9, undefined, still ? 1 : 1 + 0.07 * Math.sin(nowMs / 190));
    G.wish.visible = !!g9 && aiming && !(s as any).rivalTurn;
    if (G.wish.visible) G.wish.position.copy(at(mx(g9!.ghost.x), mz(g9!.ghost.y)));
    const icy = nine && !s.over && (mine || s.phase === CURL_SLIDE) ? (s.frost?.[Math.min(curlStonesFor(s.rev) - 1, s.thrown - (s.phase === CURL_TRAVEL ? 1 : 0))] ?? []) : [];
    G.frost.forEach((q, i) => {
      const f = icy[i];
      q.visible = !!f;
      if (!f) return;
      q.position.z = (mz(f[0]) + mz(f[1])) / 2;
      q.scale.z = (f[0] - f[1]) / 100;
    });

    /* -- light on the ice -- */
    const showsRed = s.over || (nine && s.phase !== CURL_OPP_SHOW) ? null : s.phase === CURL_AIM || s.phase === CURL_SLIDE ? curlRedIntent(s) : s.phase === CURL_TRAVEL && s.travelTicks < 40 ? curlRedIntent(s) : s.phase === CURL_OPP_SHOW ? curlRedPath(s) : null;
    const redK = s.phase === CURL_TRAVEL ? 1 - s.travelTicks / 40 : 1;
    this.ghost.visible = false;
    if (showsRed && showsRed.length > 1) {
      const drawn = s.phase === CURL_OPP_SHOW ? Math.min(1, ((s.redShow ?? 0) + 1) / 30) : 1;
      const all = showsRed.slice(0, Math.max(2, Math.round(showsRed.length * drawn)));
      const step = Math.max(1, Math.ceil(all.length / 90));
      const pts = all.filter((_, i) => i % step === 0 || i === all.length - 1).map((p) => [mx(p.x), mz(p.y)] as const);
      // It comes up out of the ice a little way on, so it never starts at the hero's feet.
      const from = shot === "throw" ? pose.eye.z + 9 : -99;
      this.red.set(pts, 0.065, new Color(RED), (_, i) => redK * 0.92 * smooth(from, from + 7, pts[i]![1]));
      if (drawn >= 1) {
        const e = all.at(-1)!;
        this.ghost.visible = true;
        this.ghost.position.copy(at(mx(e.x), mz(e.y)));
        const gm = (this.ghost.material as MeshStandardMaterial[])[0]!;
        gm.opacity = 0.55 * redK;
      }
    } else this.red.off();
    const letGo = !!held || (!!run && !s.over && s.travelTicks < 60);
    const lineZ = setting ? CURL_RAIL_Z : 0;
    const edge = CURL_START_MAX / 100;
    if (setting || letGo) this.rail.set([[-edge, lineZ], [0, lineZ], [edge, lineZ]], setting ? 0.0225 : 0.03, new Color(s.rivalTurn ? RED : BLUE), () => 1, 2.6);
    else this.rail.off();
    const r = this.rings;
    r.ends.forEach((q, i) => {
      q.visible = setting || letGo;
      q.position.x = i ? edge : -edge;
      q.position.z = lineZ;
    });
    r.start.visible = this.pools.start.visible = setting;
    for (const q of [r.start, this.pools.start]) {
      q.position.x = -mx(startX);
      q.position.z = lineZ;
    }
    r.target.visible = aiming && !nine;
    if (aiming) {
      r.target.position.x = -mx(aim!.broomX);
      r.target.position.z = mz(aim!.broomY);
    }
    let d = 0;
    const path9 = nine && aiming && g9 ? curlGuideWay(s, aim!) : null;
    (this.dots.material as MeshBasicMaterial).color.set(nine ? GUIDE.gold : "#ffffff");
    const shownPath = nine ? path9 : setting ? aim!.path : null;
    if (shownPath) {
      let gone = 0;
      let due = 0.3;
      const path = shownPath;
      for (let i = 1; i < path.length && d < 80; i++) {
        gone += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y) / 100;
        if (gone < due) continue;
        due = gone + 0.34;
        const k = nine ? 2.1 : 1 - (0.6 * i) / path.length;
        this.dots.setMatrixAt(d++, M.compose(at(mx(path[i]!.x), mz(path[i]!.y), 0.0045), Q.identity(), new Vector3(k, 1, k)));
      }
    }
    this.dots.count = d;
    this.dots.visible = d > 0;
    this.dots.instanceMatrix.needsUpdate = true;
    // The ice behind the stone, polished where it was brushed.
    const way = run && shot === "throw" ? [...fr.way.filter((p) => p.y > run.y), { x: run.x, y: run.y, w: 0.5 }] : wait ? [{ x: wait.x, y: wait.y + 900, w: 0.5 }, { ...wait, w: 0.5 }] : [];
    if (way.length > 1) {
      const skip = Math.max(1, Math.ceil(way.length / 110));
      const some = way.filter((_, i) => i % skip === 0 || i === way.length - 1);
      const k = wait ? brush : 1;
      this.trail.set(some.map((p) => [mx(p.x), mz(p.y)] as const), 0.07, new Color(1, 1, 1), (_, i) => k * (0.2 + 0.34 * some[i]!.w) * (1 - 0.4 * lost), 3, 0.002);
    } else this.trail.off();
    this.pools.broom.visible = brush > 0.02;
    if (hero && brush > 0.02) {
      this.pools.broom.position.x = -(mx(hero.x) + 0.1 + fr.broom / 200);
      this.pools.broom.position.z = mz(hero.y) + 0.86;
      (this.pools.broom.material as MeshBasicMaterial).opacity = brush * (0.4 + 0.45 * clamp01(s.sweep / 100));
    }

    /* -- the finish -- */
    this.pools.house.visible = up > 0;
    if (up > 0) {
      this.pools.house.position.z = TEE;
      (this.pools.house.material as MeshBasicMaterial).opacity = up * lerp(0.42, 0.2, smooth(1100, 2600, endMs));
    }
    r.home.forEach((q, i) => {
      const k = win ? clamp01((endMs - 200 - i * 320) / 1900) : 0;
      q.visible = k > 0 && k < 1;
      q.position.z = TEE;
      const size0 = 0.4 + 3.3 * (1 - (1 - k) ** 2);
      q.scale.set(size0, 1, size0);
      (q.material as MeshBasicMaterial).opacity = (i ? 0.45 : 1) * (1 - k) ** 1.2;
    });
    const threads = win && run && way.length > 1 ? smooth(150, 500, endMs) * lerp(0.95, 0.4, smooth(1200, 2600, endMs)) : 0;
    this.threads.forEach((q, i) => {
      if (!threads) return q.off();
      const skip = Math.max(1, Math.ceil(way.length / 110));
      const some = way.filter((_, j) => j % skip === 0 || j === way.length - 1);
      const e = (i - 1) * 0.07;
      q.set(some.map((p) => [mx(p.x) + e * Math.min(1, (p.y - run!.y) / 120), mz(p.y)] as const), 0.006, new Color(1, 1, 1), () => threads * (e ? 0.75 : 1), 1.6, 0.0055);
    });
    this.glows.end();

    /* -- the picture -- */
    const f = this.fitCanvas(size);
    const cam = cameraMatrices({ eye: [-pose.eye.x, pose.eye.h, pose.eye.z], target: [-pose.at.x, pose.at.h, pose.at.z], up: [0, 1, 0], fovY: pose.fovY, near: 0.08, far: 140 }, size.width, size.height);
    // The world box's own pixels, with the hall carried on round it to the play area's edges.
    const full = new Float64Array(16);
    full[0] = size.width / f.w;
    full[12] = (2 * f.ox + size.width) / f.w - 1;
    full[5] = size.height / f.h;
    full[13] = 1 - (2 * f.oy + size.height) / f.h;
    full[10] = full[15] = 1;
    const u = (this.dusk.material as ShaderMaterial).uniforms;
    this.dusk.visible = lost > 0;
    if (lost > 0) {
      const spot = run && shot !== "throw" ? null : (run ?? wait);
      const c = spot ? project(cam, at(mx(spot.x) + 0.24, mz(spot.y)).toArray()) : project(cam, at(0, TEE).toArray());
      const y = spot ? Math.max(c.y, (330 * size.height) / 720) : c.y;
      const R = (330 * size.width) / 390;
      (u["at"]!.value as Vector4).set((f.ox + c.x) / f.w, 1 - (f.oy + y) / f.h, f.w / R, f.h / R);
      u["k"]!.value = lost;
    }
    if (this.ice.mirror) {
      this.ice.mirror.u.kMir.value.set(lerp(0.62, 0.42, inHall), 1.2, 0.16);
      this.ice.mirror.update(this.host, cam.pose, size, full, f.w, f.h);
    }
    this.host.setCamera({ ...cam, proj: mul(full, cam.proj), viewProj: mul(full, cam.viewProj) });
    this.host.render(f.w, f.h, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<CurlingState>, size: CanvasSize): void {
    CURL_PRESENT.overlay?.(ctx, state as CurlingState, size);
  }

  /** The player's own stones: the same stone to the vertex; the other side's keep theirs. */
  setLook(look: GameLook): void {
    const icy = isGlacier(look.skin);
    this.wearing = icy || wornStoneReady(look.skin) ? look.skin : null;
    if (!this.wearing || this.wornStones.has(this.wearing)) return;
    const { body, cap, mats } = this.stone;
    const soft = this.host.software;
    let set: { body: InstancedMesh; cap: InstancedMesh };
    if (icy) {
      const made = glacierStone(body, mats, this.owned);
      set = { body: new InstancedMesh(made.geometry, made.body, STONES), cap: new InstancedMesh(cap, mats.map(() => made.handle), STONES) };
    } else {
      const made = wornStone(this.wearing, body, cap, mats, soft, this.owned);
      set = { body: new InstancedMesh(made.geometry, made.body, STONES), cap: new InstancedMesh(made.cap, mats.map(() => made.handle), STONES) };
    }
    for (const q of [set.body, set.cap]) {
      q.castShadow = q.receiveShadow = !soft;
      q.frustumCulled = false;
      this.host.scene.add(q);
      this.owned.push(q);
      if (icy && soft) liteMaterials(q);
    }
    this.wornStones.set(this.wearing, set);
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.host.scene.environment = null;
    this.host.dispose();
  }
}

/** The view on its canvas, or null where WebGL won't start. */
export async function createCurlArena(canvas: HTMLCanvasElement, onLost: () => void): Promise<ThreeView<CurlingState> | null> {
  const art = await loadCurlArena();
  const host = createHost(canvas, onLost);
  return host ? new CurlArena(host, canvas, art) : null;
}
