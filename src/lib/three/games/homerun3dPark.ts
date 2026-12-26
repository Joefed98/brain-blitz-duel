/**
 * Home Run's signed night park, live (homerunRev 9, December 2026; display only, never read by the sim or the server):
 * the cut turf and the clay, the two decks of the crowd, the board, the city, the lit gaps, and the mockup's own batter,
 * pitcher, fielders and runners. Ported from the signed mockup's scene code and Blender models (branch
 * claude/sports-mockups-b-dec22, docs/design/mockups-dec-2026/claude/sports/source/), the models cut down for phones by
 * scripts/three-art/homerun/live.py.
 *
 * What is where, and the camera, are the 2D view's own (homerunPark.renderer.ts: homerunParkPlay, homerunParkCam), so
 * both views show the same moment through the same lens; the light over the picture (the swing's streak, the lamps'
 * blooms, the round's end) is that file's too, laid on top by `overlay`. Metres: the plate at the origin, x toward first
 * base, −z toward centre field.
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Fog,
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
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type IUniform,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CanvasSize } from "@/lib/arcade/engine";
import type { HomerunState } from "@/lib/arcade/homerun";
import { hr7GapRuns, hr7View } from "@/lib/arcade/homerun.renderer";
import { hr5Fence } from "@/lib/arcade/homerunInnings";
import {
  HOMERUN_PARK_BOARD_Z,
  HOMERUN_PARK_DIR,
  HOMERUN_PARK_EYE,
  HOMERUN_PARK_ZONE,
  homerunParkAt,
  homerunParkBoardFace,
  homerunParkBoardY,
  homerunParkDusk,
  homerunParkOverlay,
  homerunParkPlay,
  homerunParkPt,
  homerunParkStage,
  homerunParkView,
  type ParkBall,
  type ParkFigure,
  type ParkPlay,
} from "@/lib/arcade/homerunPark.renderer";
import { createHost, type ThreeHost } from "../host";
import { loadProps, type Prop, type PropSet } from "../loader";
import { cameraMatrices, mul } from "../projection";
import type { ThreeView } from "../view";
import { HOMERUN_3D_URL } from "./homerun3d.data";
import { Glows, glowTexture, rng, shafts, type Owned } from "./sportsLiveKit";

type V3 = readonly [number, number, number];
/** The middle of the outfield's curve, its wall's radius, and the mound (the mockup's park). */
const C0: V3 = [0, 0, -17];
const RF = 37;
const MOUND = -14.2;
const FOG = "#15224a"; // design-lint-ignore: 3D game art (the night air)
/** How far round from centre field the stands are built: past the widest screen's edge. */
const ARC = 1.3;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const list = (m: Material | Material[]) => (Array.isArray(m) ? m : [m]);
const lin = (r: number, g: number, b: number) => {
  const c = new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};
/** Paints a canvas and keeps it as a texture. */
function painted(w: number, h: number, owned: Owned, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  owned.push(t);
  return t;
}
/** One colour on every vertex, so parts of many colours are one draw. */
function dyed(g: BufferGeometry, colour: string, k = 1): BufferGeometry {
  const c = new Color(colour).multiplyScalar(k);
  const n = g.getAttribute("position").count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new BufferAttribute(a, 3));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
}
const at = (g: BufferGeometry, x: number, y: number, z: number, turn = 0) => {
  if (turn) g.rotateY(turn);
  return g.translate(x, y, z);
};
/** A bar from a to b. */
function bar(a: V3, b: V3, r: number, sides: number): BufferGeometry {
  const A = new Vector3(...a);
  const d = new Vector3(...b).sub(A);
  const L = d.length();
  const g = new CylinderGeometry(r, r, L, sides);
  g.applyMatrix4(new Matrix4().compose(A.clone().add(new Vector3(...b)).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()), new Vector3(1, 1, 1)));
  return g;
}
/** A band round the outfield's middle, from one radius and height to another. */
function hoop(r0: number, y0: number, r1: number, y1: number): BufferGeometry {
  const N = 96;
  const p: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = -ARC + (2 * ARC * i) / N;
    p.push(Math.sin(a) * r0, y0, C0[2] - Math.cos(a) * r0, Math.sin(a) * r1, y1, C0[2] - Math.cos(a) * r1);
    uv.push(a * r0, 0, a * r0, 1);
    const q = i * 2;
    if (i < N) ix.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/* ---------------------------------- the ground ---------------------------------- */

/** Smooth noise, 0 to 1, for the turf and the clay (repeats every 256). */
function noiseTexture(owned: Owned): DataTexture {
  const R = rng(3);
  const d = new Uint8Array(256 * 256).map(() => Math.floor(R() * 256));
  const t = new DataTexture(d, 256, 256, RedFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = NoColorSpace;
  t.needsUpdate = true;
  owned.push(t);
  return t;
}
/** The field worked out a pixel at a time from where it lies: the check cut in the turf, the clay, the warning track. */
function groundMaterial(noise: Texture, soft: boolean, owned: Owned): Material {
  // Software GL has no reflected sky: a little of its blue is laid on, so the ground keeps the same colours.
  const m = soft ? new MeshLambertMaterial({ emissive: "#203048" }) : new MeshStandardMaterial({ roughness: 0.94, envMapIntensity: 0.35 }); // design-lint-ignore: 3D game art (the sky on the ground)
  m.onBeforeCompile = (s) => {
    s.uniforms["uNoise"] = { value: noise };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vG;uniform sampler2D uNoise;
float n1(vec2 p){return texture2D(uNoise,p/256.).r;}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n1(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}`,
      )
      .replace(
        "#include <map_fragment>",
        `{vec2 p=vG;float w=max(fwidth(p.x),fwidth(p.y));
 vec2 c=vec2(p.x+p.y+200.,p.x-p.y+200.)/5.;vec2 cw=fwidth(c)+.012;vec2 f=fract(c);
 vec2 s=smoothstep(vec2(0.),cw,f)*(1.-smoothstep(1.-cw,vec2(1.),f));vec2 o=mod(floor(c),2.);
 vec2 e=mix(vec2(.5),o,s);float chk=(e.x+e.y)*.5;
 float big=fb(p*1.7)-.47,fine=n1(p*17.8)-.5;
 float near=smoothstep(.03,.006,w);
 vec3 turf=mix(${lin(30, 84, 34)},${lin(52, 118, 46)},chk)*pow(max(.2,1.+big*.3+fine*.2),2.2);
 float edge=n1(p*7.3)*.16;
 float dm=length(p-vec2(0.,${(MOUND - 2).toFixed(2)}));
 float on=step(abs(p.x),-p.y*1.06+1.6);
 vec2 q=vec2(p.x-p.y,-p.x-p.y)*.70711;
 vec2 iq=smoothstep(vec2(1.6-w),vec2(1.6+w),q)*(1.-smoothstep(vec2(16.4-w),vec2(16.4+w),q));
 float d=on*(1.-iq.x*iq.y)*(1.-smoothstep(21.4+edge,21.6+edge,dm));
 d=max(d,1.-smoothstep(4.2+edge,4.35+edge,length(p-vec2(0.,.2))));
 d=max(d,1.-smoothstep(2.7+edge,2.85+edge,length(p-vec2(0.,${MOUND.toFixed(2)}))));
 d=max(d,smoothstep(${(RF - 4.2).toFixed(2)}+edge,${(RF - 4).toFixed(2)}+edge,length(p-vec2(0.,${C0[2].toFixed(2)}))));
 float k=1.+(fb(p*3.)-.47)*.34+fine*.16+near*((fb(p*33.)-.47)*.24+(n1(p*63.)-.5)*.16);
 k*=1.+near*.03*sin(p.x*12.6+n1(p*11.)*5.);
 vec3 clay=${lin(144, 80, 52)}*pow(max(.2,k),2.2);
 diffuseColor.rgb*=mix(turf,clay,d);}`,
      );
  };
  owned.push(m);
  return m;
}

/* ---------------------------------- the crowd ---------------------------------- */

const CW = 1.5;
const CH = 2.3;
const COATS = ["#1b3f9c", "#e9edf6", "#22418f", "#152a66", "#d8a63c", "#2f6bd8", "#b52b3c", "#4a5574"]; // design-lint-ignore: 3D game art (the crowd)
const SKIN = ["#8a5a3c", "#e2b190", "#c98f68", "#5b3a28", "#f0c5a4", "#b57b55"]; // design-lint-ignore: 3D game art (the crowd)
const HAIR = ["#1a1310", "#4a2f1c", "#22201f", "#8a6236", "#2b1c14"]; // design-lint-ignore: 3D game art (the crowd)

/** The four supporters in eight coats, photographed once into one picture. */
function crowdCards(host: ThreeHost, props: PropSet, owned: Owned): Texture {
  const px = 88;
  const py = 135;
  const rt = new WebGLRenderTarget(px * 4, py * COATS.length, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, samples: host.software ? 0 : 4 });
  rt.texture.anisotropy = 4;
  const s = new Scene();
  s.add(new HemisphereLight("#cfe0ff", "#1a2236", 1.25)); // design-lint-ignore: 3D game art (light)
  const k = new DirectionalLight("#ffffff", 2.5);
  k.position.set(1, 5, 5);
  s.add(k);
  const cam = new OrthographicCamera(-CW / 2, CW / 2, CH, 0, 0.1, 20);
  cam.position.set(0, 0, 8);
  const r = host.renderer;
  const auto = r.autoClear;
  const tone = r.toneMapping;
  const shadows = r.shadowMap.enabled;
  const col = r.getClearColor(new Color());
  const al = r.getClearAlpha();
  r.setRenderTarget(rt);
  r.setClearColor(0x000000, 0);
  r.autoClear = false;
  r.toneMapping = NoToneMapping;
  r.shadowMap.enabled = false;
  r.clear();
  const R = rng(5);
  const made: Material[] = [];
  COATS.forEach((coat, w) => {
    for (let p = 0; p < 4; p++) {
      const fan = props.get(`fan${p}`)!;
      const wear: Record<string, string> = { fan_shirt: coat, fan_pants: "#1b2233", fan_skin: SKIN[Math.floor(R() * SKIN.length)]!, fan_hair: HAIR[Math.floor(R() * HAIR.length)]! }; // design-lint-ignore: 3D game art (the crowd)
      const mats = list(fan.material).map((m) => new MeshLambertMaterial({ color: wear[m.name] ?? "#1b2233" })); // design-lint-ignore: 3D game art (the crowd)
      made.push(...mats);
      const q = new Mesh(fan.geometry, mats);
      q.rotation.y = (R() - 0.5) * 0.5;
      s.add(q);
      rt.viewport.set(p * px, w * py, px, py);
      rt.scissor.set(p * px, w * py, px, py);
      rt.scissorTest = true;
      r.setRenderTarget(rt);
      r.render(s, cam);
      s.remove(q);
    }
  });
  r.setRenderTarget(null);
  r.setClearColor(col, al);
  r.autoClear = auto;
  r.toneMapping = tone;
  r.shadowMap.enabled = shadows;
  for (const m of made) m.dispose();
  owned.push(rt);
  return rt.texture;
}

interface Seat {
  p: V3;
  lit: number;
}
/** One deck: its steps, and the people on them. */
function deck(o: { r0: number; y0: number; rows: number; rise: number; tread: number; lit: (row: number) => number; seed: number }, steps: BufferGeometry[]): Seat[] {
  const R = rng(o.seed);
  const out: Seat[] = [];
  for (let r = 0; r < o.rows; r++) {
    const ra = o.r0 + r * o.tread;
    const y = o.y0 + r * o.rise;
    steps.push(dyed(hoop(ra, y, ra + o.tread, y), "#1a2440"), dyed(hoop(ra + o.tread, y, ra + o.tread, y + o.rise), "#0c1226")); // design-lint-ignore: 3D game art (the stands)
    const n = Math.floor((2 * ARC * ra) / 0.56);
    for (let i = 0; i < n; i++) {
      const a = -ARC + (2 * ARC * (i + 0.5 + (R() - 0.5) * 0.3)) / n;
      // An aisle every eight metres, and here and there an empty seat.
      if (Math.abs((((a * o.r0) / 8 + 100.5) % 1) - 0.5) < 0.05 || R() > 0.96) continue;
      const q = ra + o.tread * 0.45;
      out.push({ p: [Math.sin(a) * q, y, C0[2] - Math.cos(a) * q], lit: o.lit(r) * (0.86 + R() * 0.2) });
    }
  }
  return out;
}

interface Crowd {
  mesh: Mesh;
  u: { uUp: IUniform<number>; uDown: IUniform<number>; uT: IUniform<number> };
}
function buildCrowd(map: Texture, seats: Seat[], owned: Owned): Crowd {
  const E = new Vector3(...HOMERUN_PARK_EYE);
  const far = (q: Seat) => Math.hypot(q.p[0] - E.x, q.p[1] - E.y, q.p[2] - E.z);
  seats.sort((a, b) => far(b) - far(a));
  const R = rng(4);
  const g = new InstancedBufferGeometry();
  const q = new PlaneGeometry(CW, CH).translate(0, CH / 2, 0);
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  g.setAttribute("uv", q.getAttribute("uv"));
  const pos = new Float32Array(seats.length * 4);
  const cell = new Float32Array(seats.length * 4);
  const pose = new Float32Array(seats.length * 4);
  const pick = (mix: readonly number[]) => {
    let u = R();
    let p = 0;
    while (p < 3 && u > mix[p]!) u -= mix[p++]!;
    return p;
  };
  seats.forEach((s, i) => {
    pos.set([...s.p, 0.94 + R() * 0.12], i * 4);
    cell.set([Math.floor(R() * COATS.length), s.lit * (0.8 + R() * 0.3), R() < 0.5 ? -1 : 1, R()], i * 4);
    // How they watch, how they take a win, and how they take a loss.
    pose.set([pick([0.12, 0.5, 0.14, 0.24]), pick([0.54, 0.12, 0.32, 0.02]), pick([0.02, 0.24, 0.02, 0.72]), R()], i * 4);
  });
  g.setAttribute("A", new InstancedBufferAttribute(pos, 4));
  g.setAttribute("B", new InstancedBufferAttribute(cell, 4));
  g.setAttribute("C", new InstancedBufferAttribute(pose, 4));
  g.instanceCount = seats.length;
  const u = { map: { value: map }, eye: { value: E }, fc: { value: new Color(FOG) }, uUp: { value: 0 }, uDown: { value: 0 }, uT: { value: 0 } };
  const m = new ShaderMaterial({
    uniforms: u,
    // Half of them are turned round (B.z), so both faces are drawn.
    side: DoubleSide,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: `attribute vec4 A,B,C;uniform vec3 eye;uniform float uUp,uDown,uT;varying vec2 v;varying float l,d;
void main(){float up=step(C.w,uUp),dn=step(C.w,uDown);float row=mix(mix(C.x,C.y,up),C.z,dn);
 vec2 t=normalize(eye.xz-A.xz);vec3 p=A.xyz+vec3(t.y,0.,-t.x)*position.x*B.z*A.w+vec3(0.,position.y*A.w+up*abs(sin(uT*5.+C.w*40.))*.1,0.);
 v=vec2(uv.x+row,uv.y+B.x)/vec2(4.,${COATS.length}.);l=B.y;vec4 q=viewMatrix*vec4(p,1.);d=-q.z;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform sampler2D map;uniform vec3 fc;varying vec2 v;varying float l,d;
void main(){vec4 t=texture2D(map,v);if(t.a<.02)discard;vec3 k=mix(t.rgb*l,fc*t.a,smoothstep(34.,130.,d)*.6);gl_FragColor=vec4(k,t.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  owned.push(g, m, q);
  return { mesh, u };
}

/* ---------------------------------- the people ---------------------------------- */

const POSES: Readonly<Record<ParkFigure, { prop: string; yaw: number; team: "bat" | "pit" | "fld" | "run" }>> = {
  "bat-stance": { prop: "batter_stance", yaw: 90, team: "bat" },
  "bat-load": { prop: "batter_load", yaw: 90, team: "bat" },
  "bat-drop": { prop: "batter_drop", yaw: 90, team: "bat" },
  "bat-swing": { prop: "batter_swing", yaw: 90, team: "bat" },
  "bat-low": { prop: "batter_low", yaw: 90, team: "bat" },
  "bat-wrap": { prop: "batter_wrap", yaw: 90, team: "bat" },
  "bat-follow": { prop: "batter_follow", yaw: 90, team: "bat" },
  "pit-set": { prop: "pitcher_set", yaw: 0, team: "pit" },
  "pit-lift": { prop: "pitcher_lift", yaw: 0, team: "pit" },
  "pit-stride": { prop: "pitcher_stride", yaw: 0, team: "pit" },
  "pit-throw": { prop: "pitcher_throw", yaw: 0, team: "pit" },
  "pit-low": { prop: "pitcher_low", yaw: 0, team: "pit" },
  "pit-after": { prop: "pitcher_after", yaw: 0, team: "pit" },
  "fld-ready": { prop: "fielder_ready", yaw: 0, team: "fld" },
  "fld-run0": { prop: "fielder_run0", yaw: -80, team: "fld" },
  "fld-run1": { prop: "fielder_run1", yaw: -80, team: "fld" },
  "fld-hold": { prop: "fielder_hold", yaw: 0, team: "fld" },
  "fld-leap": { prop: "fielder_leap", yaw: -8, team: "fld" },
  "run-0": { prop: "runner0", yaw: -70, team: "run" },
  "run-1": { prop: "runner1", yaw: -70, team: "run" },
  "run-stand": { prop: "runner_stand", yaw: 0, team: "run" },
};
const BATTER_AT: V3 = [-0.98, 0, 0.12];

/** A shirt's picture (the mockup's kits.ts): the front on its left half, the back with the number on its right. */
function shirt(k: { shirt: string; trim: string; num: string; bolt?: string; buttons?: boolean }, w: number, owned: Owned): Texture {
  const h = (w * 700) / 2048;
  const t = painted(w, Math.round(h), owned, (g) => {
    g.scale(w / 2048, w / 2048);
    const S = 1024 / 1.24;
    const X = (x: number, back: boolean) => (x + 0.62) * S + (back ? 1024 : 0);
    const Y = (y: number) => (1 - (y - 0.78) / 0.84) * 700;
    g.fillStyle = k.shirt;
    g.fillRect(0, 0, 2048, 700);
    for (const back of [false, true]) {
      g.fillStyle = k.trim;
      for (const s of [-1, 1]) g.fillRect(X(s * 0.36, back) - (s < 0 ? 0.02 * S : 0), Y(1.6), 0.02 * S, 700);
      g.strokeStyle = k.trim;
      g.lineWidth = 7;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(X(s * 0.07, back), Y(1.56));
        g.quadraticCurveTo(X(s * 0.17, back), Y(1.42), X(s * 0.185, back), Y(1));
        g.stroke();
      }
    }
    if (k.buttons) {
      g.fillStyle = "rgba(0,0,0,.28)";
      g.fillRect(X(0, false) - 2, Y(1.52), 3, 700);
      g.fillStyle = k.trim;
      for (let y = 1.42; y > 0.9; y -= 0.085) {
        g.beginPath();
        g.arc(X(0, false), Y(y), 5, 0, 7);
        g.fill();
      }
    }
    if (k.bolt) {
      const s = 0.21 * S;
      g.fillStyle = k.bolt;
      g.beginPath();
      for (const [a, b] of [[0.18, -0.5], [-0.3, 0.06], [-0.02, 0.06], [-0.2, 0.5], [0.32, -0.12], [0.05, -0.12], [0.3, -0.5]] as const) g.lineTo(X(0.1, false) + a * s, Y(1.33) + b * s);
      g.closePath();
      g.fill();
    }
    g.fillStyle = k.trim;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 ${0.27 * S}px Archivo, sans-serif`;
    g.fillText(k.num, X(0, true), Y(1.23));
    if (!k.bolt) {
      g.font = `800 ${0.1 * S}px Archivo, sans-serif`;
      g.fillText(k.num, X(0.085, false), Y(1.33));
    }
  });
  t.flipY = false;
  return t;
}

/* ---------------------------------- a ball's trail ---------------------------------- */

const TRAIL = 24;
/** Soft light behind a ball: slimmer than the ball at the ball, thin and clear at its tail, always broad side on. */
class Trail {
  readonly mesh: Mesh;
  private readonly pos = new BufferAttribute(new Float32Array(TRAIL * 6), 3).setUsage(DynamicDrawUsage);
  private readonly ink = new BufferAttribute(new Float32Array(TRAIL * 8), 4).setUsage(DynamicDrawUsage);
  constructor(owned: Owned) {
    const g = new BufferGeometry();
    g.setAttribute("position", this.pos);
    g.setAttribute("color", this.ink);
    const ix: number[] = [];
    for (let i = 0; i < TRAIL - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    const m = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: DoubleSide });
    owned.push(g, m);
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    this.mesh.visible = false;
  }
  set(t: ParkBall["trails"][number], size: (p: V3, px: number) => number): void {
    const n = Math.min(TRAIL, t.pts.length);
    const c = new Color().setRGB(...(t.rgb.split(",").map((v) => Number(v) / 255) as [number, number, number]), SRGBColorSpace);
    const e = new Vector3(...HOMERUN_PARK_EYE);
    const q = t.pts.map((p) => new Vector3(...p.at));
    const side = new Vector3();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const p = q[i]!;
      side.copy(q[Math.min(n - 1, i + 1)]!).sub(q[Math.max(0, i - 1)]!);
      side.cross(e.clone().sub(p)).normalize().multiplyScalar(size(t.pts[i]!.at, t.pts[i]!.r) * (0.18 + 0.44 * u));
      this.pos.setXYZ(i * 2, p.x + side.x, p.y + side.y, p.z + side.z);
      this.pos.setXYZ(i * 2 + 1, p.x - side.x, p.y - side.y, p.z - side.z);
      for (const j of [0, 1]) this.ink.setXYZW(i * 2 + j, c.r, c.g, c.b, t.a * (0.12 + 0.88 * u));
    }
    this.pos.needsUpdate = this.ink.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, (n - 1) * 6);
    this.mesh.visible = true;
  }
}

/* ---------------------------------- the view ---------------------------------- */

export class HomerunPark implements ThreeView<HomerunState> {
  private readonly owned: Owned = [];
  private readonly crowd: Crowd;
  private readonly glows: Glows;
  private readonly light: ReturnType<typeof shafts>;
  private readonly lamps: Vector3[] = [];
  private readonly board: { mesh: Object3D; face: CanvasTexture; key: string };
  private readonly gaps: { mesh: Mesh; key: string };
  private readonly zone: Mesh;
  private readonly dusk: Mesh;
  private readonly wear: Readonly<Record<"bat" | "pit" | "fld" | "run", Readonly<Record<string, Material>>>>;
  private readonly people: Mesh[] = [];
  private readonly batter: Mesh;
  private readonly shades: InstancedMesh;
  private readonly balls: Mesh[] = [];
  private readonly trails: Trail[] = [];
  private readonly fit = { key: "", frames: 0, w: 1, h: 1, ox: 0, oy: 0 };

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement, private readonly props: PropSet) {
    const { scene } = host;
    const own = this.owned;
    const soft = host.software;
    const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]): Material => {
      const m = soft ? new MeshLambertMaterial({ color: o!.color ?? "#ffffff", map: o!.map ?? null, vertexColors: o!.vertexColors ?? false, side: o!.side ?? 0 }) : new MeshStandardMaterial(o);
      own.push(m);
      return m;
    };
    const add = (g: BufferGeometry, m: Material, order = 0): Mesh => {
      own.push(g);
      const q = new Mesh(g, m);
      q.renderOrder = order;
      scene.add(q);
      return q;
    };
    scene.fog = new Fog(FOG, 45, 190);
    this.sky(add);
    this.lightUp(scene, own, soft);

    // The ground, and what lies on it.
    const noise = noiseTexture(own);
    const ground = groundMaterial(noise, soft, own);
    const field = add(new PlaneGeometry(92, 92).rotateX(-Math.PI / 2).translate(0, 0, C0[2]), ground);
    const mound = add(new SphereGeometry(2.7, 48, 12, 0, 6.3, 0, 0.42).translate(0, -2.47, MOUND), ground);
    field.receiveShadow = mound.receiveShadow = mound.castShadow = !soft;
    const lines: BufferGeometry[] = [];
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.09) => {
      const g = new PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), w).rotateX(-Math.PI / 2).rotateY(-Math.atan2(z1 - z0, x1 - x0));
      lines.push(g.translate((x0 + x1) / 2, 0.007, (z0 + z1) / 2));
    };
    for (const d of [-1, 1]) {
      line(d * 1.6, -1.6, d * 29, -29, 0.12);
      const [a, b] = [d * 0.42, d * 1.68];
      line(a, -1, b, -1);
      line(a, 1, b, 1);
      line(a, -1, a, 1);
      line(b, -1, b, 1);
    }
    const chalk = std({ color: "#eef1f3", roughness: 0.9 }); // design-lint-ignore: 3D game art (chalk)
    chalk.polygonOffset = true;
    chalk.polygonOffsetFactor = chalk.polygonOffsetUnits = -3;
    add(mergeGeometries(lines)!, chalk).receiveShadow = !soft;
    const plate = new BufferGeometry();
    {
      // The plate: five sides, its point toward the catcher.
      const rim = [[-0.25, -0.23], [0.25, -0.23], [0.25, 0], [0, 0.25], [-0.25, 0]] as const;
      const p: number[] = [];
      for (let i = 1; i < 4; i++) for (const j of [0, i + 1, i]) p.push(rim[j]![0], 0.032, rim[j]![1]);
      rim.forEach(([x, z], i) => {
        const [x1, z1] = rim[(i + 1) % 5]!;
        p.push(x, 0.032, z, x1, 0.032, z1, x, 0, z, x1, 0.032, z1, x1, 0, z1, x, 0, z);
      });
      plate.setAttribute("position", new Float32BufferAttribute(p, 3));
      plate.computeVertexNormals();
      plate.setAttribute("uv", new Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
    }
    const bags = [plate, at(new BoxGeometry(0.61, 0.05, 0.15).toNonIndexed(), 0, 0.25, MOUND)];
    for (const [x, z] of [[12.4, -12.4], [0, -24.8], [-12.4, -12.4]] as const) bags.push(at(new BoxGeometry(0.5, 0.1, 0.5).toNonIndexed(), x, 0.05, z, Math.PI / 4));
    add(mergeGeometries(bags)!, std({ color: "#f4f6fa", roughness: 0.5, side: DoubleSide })).receiveShadow = !soft; // design-lint-ignore: 3D game art (the bags)

    // The wall and the stands.
    const pad = painted(48, 128, own, (g) => {
      const q = g.createLinearGradient(0, 0, 0, 128);
      q.addColorStop(0, "#1b4d49"); // design-lint-ignore: 3D game art (the wall)
      q.addColorStop(1, "#0f322f"); // design-lint-ignore: 3D game art (the wall)
      g.fillStyle = q;
      g.fillRect(0, 0, 48, 128);
      g.fillStyle = "rgba(0,0,0,.35)";
      g.fillRect(0, 0, 2, 128);
    });
    pad.wrapS = RepeatWrapping;
    pad.repeat.set(1 / 2.72, 1);
    add(hoop(RF, 0, RF, 2.7), std({ map: pad, roughness: 0.6, side: DoubleSide }));
    const built: BufferGeometry[] = [dyed(hoop(RF + 0.2, 0, RF + 1.4, 2.4), "#0b1226"), dyed(hoop(RF + 11, 8.2, RF + 11, 9.6), "#0f1a3a"), dyed(hoop(RF + 11, 8.2, RF + 14, 7.8), "#0b1226"), dyed(hoop(RF + 18.9, 14.9, RF + 19, 16.4), "#0f1a3a")]; // design-lint-ignore: 3D game art (the stands)
    const seats = [
      ...deck({ r0: RF + 1.4, y0: 2.4, rows: 11, rise: 0.5, tread: 0.84, lit: (r) => 0.62 + 0.34 * Math.exp(-r / 14), seed: 2 }, built),
      ...deck({ r0: RF + 11.6, y0: 9.4, rows: 9, rise: 0.62, tread: 0.8, lit: (r) => 0.6 + 0.2 * Math.exp(-r / 8), seed: 5 }, built),
    ];
    const steel = "#33415f"; // design-lint-ignore: 3D game art (steel)
    for (const a of [-0.62, 0.62]) {
      const r = RF + 22;
      const x = Math.sin(a) * r;
      const z = C0[2] - Math.cos(a) * r;
      const [co, si] = [Math.cos(a), Math.sin(a)];
      for (const d of [-0.9, 0.9]) built.push(dyed(bar([x + d * co, 6, z + d * si], [x + d * 0.7 * co, 25, z + d * 0.7 * si], 0.2, 8), steel));
      for (let q = 12; q < 23; q += 2.6) built.push(dyed(bar([x - 0.8 * co, q, z - 0.8 * si], [x + 0.8 * co, q + 2.4, z + 0.8 * si], 0.09, 6), steel));
      this.lamps.push(new Vector3(x, 25, z));
    }
    add(mergeGeometries(built)!, std({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4, side: DoubleSide }));
    for (const g of built) g.dispose();
    const rails = [dyed(hoop(RF - 0.06, 2.68, RF + 0.2, 2.74), "#ffd27a", 1.25), dyed(hoop(RF + 10.97, 9.52, RF + 10.97, 9.62), "#35cfff", 1.2), dyed(hoop(RF + 10.97, 8.18, RF + 10.97, 8.28), "#35cfff", 1.2)]; // design-lint-ignore: 3D game art (the stands' lights)
    const lit = new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide });
    own.push(lit);
    add(mergeGeometries(rails)!, lit);
    this.crowd = buildCrowd(crowdCards(host, props, own), seats, own);
    scene.add(this.crowd.mesh);

    // The floods: their lamps, their bloom and the lit air under them.
    const glow = glowTexture(own);
    this.glows = new Glows(24, glow, own);
    this.light = shafts(
      this.lamps.map((q) => ({ a: q.clone(), b: q.clone().add(new Vector3(0, 0, C0[2]).sub(q).normalize().multiplyScalar(60)), r0: 3.7, r1: 9.6 })),
      "#a8c4ff", // design-lint-ignore: 3D game art (light)
      1.6,
      own,
    );
    this.light.k.value = 0.16;
    scene.add(this.light.mesh, this.glows.mesh);
    const bank = painted(280, 160, own, (g) => {
      g.fillStyle = "#0c1120"; // design-lint-ignore: 3D game art (lamps)
      g.fillRect(0, 0, 280, 160);
      for (let i = 0; i < 28; i++) {
        const [x, y] = [20 + (i % 7) * 40, 20 + Math.floor(i / 7) * 40];
        const q = g.createRadialGradient(x, y, 1, x, y, 19);
        for (const [s, c] of [[0, "#ffffff"], [0.55, "#f4f8ff"], [0.82, "#a9bfe6"], [1, "#1b2540"]] as const) q.addColorStop(s, c); // design-lint-ignore: 3D game art (lamps)
        g.fillStyle = q;
        g.beginPath();
        g.arc(x, y, 19, 0, 7);
        g.fill();
      }
    });
    const lampM = new MeshBasicMaterial({ map: bank, color: new Color("#eaf2ff").multiplyScalar(2.2), fog: false }); // design-lint-ignore: 3D game art (lamps)
    own.push(lampM);
    for (const q of this.lamps) {
      const m = add(new PlaneGeometry(7.6, 4.5), lampM);
      m.position.copy(q);
      m.lookAt(0, 0, C0[2]);
    }

    this.board = this.buildBoard(add, std, own);
    const gapM = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false, toneMapped: false });
    gapM.polygonOffset = true;
    gapM.polygonOffsetFactor = gapM.polygonOffsetUnits = -4;
    own.push(gapM);
    this.gaps = { mesh: new Mesh(new BufferGeometry(), gapM), key: "" };
    this.gaps.mesh.renderOrder = 1;
    this.gaps.mesh.frustumCulled = false;
    scene.add(this.gaps.mesh);

    // The strike zone's four corners.
    const corners: BufferGeometry[] = [];
    const { hw, hh, y: zy } = HOMERUN_PARK_ZONE;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) corners.push(new BoxGeometry(0.11, 0.009, 0.009).translate(sx * (hw - 0.055), zy + sy * hh, 0), new BoxGeometry(0.009, 0.11, 0.009).translate(sx * hw, zy + sy * (hh - 0.055), 0));
    const zoneM = new MeshBasicMaterial({ color: "#dfe9ff", transparent: true, fog: false, toneMapped: false }); // design-lint-ignore: 3D game art (the strike zone)
    own.push(zoneM);
    this.zone = add(mergeGeometries(corners)!, zoneM, 5);

    // The two teams.
    const skin = (list(props.get("batter_stance")!.material).find((m) => m.name === "skin") as MeshStandardMaterial).map;
    const team = (num: string, home: boolean, w: number) => {
      const map = home ? shirt({ shirt: "#16296b", trim: "#e3b04b", num, bolt: "#ecb947" }, w, own) : shirt({ shirt: "#eef1f6", trim: "#b3192f", num, buttons: true }, w, own); // design-lint-ignore: 3D game art (the teams' shirts)
      return {
        shirt: std({ map, vertexColors: true, roughness: 0.72 }),
        skin: std({ map: skin, vertexColors: true, roughness: 0.52, envMapIntensity: 0.9 }),
        matt: std({ vertexColors: true, roughness: 0.72 }),
        shiny: std({ vertexColors: true, roughness: 0.24, metalness: 0.05 }),
      };
    };
    const small = soft ? 512 : 1024;
    this.wear = { bat: team("12", true, small), pit: team("21", false, small), fld: team("8", false, 512), run: team("5", true, 512) };
    this.batter = this.person(scene);
    for (let i = 0; i < 14; i++) this.people.push(this.person(scene));
    const shadeM = new MeshBasicMaterial({ alphaMap: glow, color: "#04060c", transparent: true, opacity: 0.8, depthWrite: false, fog: false, toneMapped: false }); // design-lint-ignore: 3D game art (shade)
    const shadeG = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.shades = new InstancedMesh(shadeG, shadeM, 16);
    this.shades.renderOrder = 1;
    this.shades.frustumCulled = false;
    own.push(shadeM, shadeG, this.shades);
    scene.add(this.shades);

    const seams = seamTexture(own);
    const ballM = std({ map: seams, roughness: 0.5 });
    for (let i = 0; i < 2; i++) {
      const b = add(new SphereGeometry(1, 28, 18), ballM, 8);
      b.visible = false;
      this.balls.push(b);
    }
    for (let i = 0; i < 4; i++) {
      const t = new Trail(own);
      this.trails.push(t);
      scene.add(t.mesh);
    }

    // A loss's dusk, over the whole picture.
    const duskM = new ShaderMaterial({
      uniforms: { k: { value: 0 }, box: { value: new Vector2() }, view: { value: new Vector3() } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform float k;uniform vec2 box;uniform vec3 view;varying vec2 v;
void main(){vec2 p=vec2(v.x*box.x-(box.x-390.)*.5,(1.-v.y)*box.y);float h=view.x;
 float r=clamp((length(p-vec2(202.8,h*.56))-h*.16)/(h*.46),0.,1.);
 float s=1.-clamp((p.y-(view.y-60.))/72.,0.,1.);
 float a=1.-(1.-.3*k)*(1.-.56*k*r)*(1.-.24*k*s);gl_FragColor=vec4(.0235,.0353,.102,a);}`,
    });
    this.dusk = add(new PlaneGeometry(2, 2), duskM, 100);
    this.dusk.frustumCulled = false;
    own.push(duskM);
  }

  /** The night over the ground, and the city's lit towers beyond the stands (the mockup's own, tower for tower). */
  private sky(add: (g: BufferGeometry, m: Material, order?: number) => Mesh): void {
    const own = this.owned;
    const noise = (() => {
      const R = rng(3);
      const P = new Float32Array(65536).map(() => R());
      const h = (i: number, j: number) => P[((i & 255) << 8) | (j & 255)]!;
      const n = (x: number, y: number) => {
        const [i, j] = [Math.floor(x), Math.floor(y)];
        const a = (x - i) ** 2 * (3 - 2 * (x - i));
        const b = (y - j) ** 2 * (3 - 2 * (y - j));
        return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
      };
      return (x: number, y: number) => {
        let s = 0;
        for (let i = 0, a = 0.5; i < 5; i++, a /= 2) {
          s += a * n(x, y);
          x = x * 2.03 + 17.1;
          y = y * 2.03 + 9.7;
        }
        return s;
      };
    })();
    const night = painted(256, 128, own, (g) => {
      const im = g.createImageData(256, 128);
      for (let y = 0; y < 128; y++)
        for (let x = 0; x < 256; x++) {
          const h = clamp01((0.5 - y / 128) * 2);
          const q = Math.exp(-h * 4.2);
          const m = smooth(0.4, 0.72, noise((x * 4) / 80, (y * 4) / 30)) * 0.8 * Math.exp(-h * 1.5);
          im.data.set([6 + 40 * q + 30 * m, 10 + 46 * q + 38 * m, 30 + 88 * q + 58 * m, 255], (y * 256 + x) * 4);
        }
      g.putImageData(im, 0, 0);
    });
    const skyM = new MeshBasicMaterial({ map: night, side: BackSide, fog: false, depthWrite: false, toneMapped: false });
    own.push(skyM);
    add(new SphereGeometry(180, 48, 24), skyM, -10).frustumCulled = false;

    const R = rng(21);
    const towers: BufferGeometry[] = [];
    const city = painted(640, 640, own, (g) => {
      for (const [z, k, col] of [[-150, 1.5, "#1d2f63"], [-118, 1.1, "#15234e"]] as const) // design-lint-ignore: 3D game art (the city)
        for (let x = -84; x < 84; x += 6 + R() * 5) {
          const w = 5 + R() * 6;
          const h = (16 + R() * 26) * k * 0.72;
          const n = towers.length;
          const [cx, cy] = [(n % 10) * 64, Math.floor(n / 10) * 128];
          g.globalAlpha = 1;
          g.fillStyle = col;
          g.fillRect(cx, cy, 64, 128);
          for (let j = 3; j < 126; j += 6)
            for (let i = 4; i < 60; i += 7)
              if (R() < 0.36) {
                g.fillStyle = R() < 0.75 ? "#ffd99a" : "#bfe0ff"; // design-lint-ignore: 3D game art (lit windows)
                g.globalAlpha = 0.35 + R() * 0.6;
                g.fillRect(cx + i, cy + j, 4, 3);
              }
          const t = new PlaneGeometry(w, h).translate(x, h / 2 + 6, z);
          const uv = t.getAttribute("uv");
          for (let i = 0; i < 4; i++) uv.setXY(i, (cx + 0.5 + uv.getX(i) * 63) / 640, 1 - (cy + 0.5 + (1 - uv.getY(i)) * 127) / 640);
          towers.push(t);
        }
    });
    const cityM = new MeshBasicMaterial({ map: city, color: "#cfd6e6", fog: false }); // design-lint-ignore: 3D game art (the city)
    own.push(cityM);
    add(mergeGeometries(towers)!, cityM, -5);
    for (const t of towers) t.dispose();
  }

  private lightUp(scene: Scene, own: Owned, soft: boolean): void {
    // What everything reflects: the night sky, the clay under it, and three banks of floods.
    const s = new Scene();
    const ball = new SphereGeometry(50, 32, 20);
    const skyM = new ShaderMaterial({
      side: BackSide,
      uniforms: { a: { value: new Color("#24386e") }, b: { value: new Color("#34508c") }, c: { value: new Color("#5a3a24") } }, // design-lint-ignore: 3D game art (light)
      vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform vec3 a,b,c;varying vec3 p;void main(){float y=p.y;gl_FragColor=vec4(y>0.?mix(b,a,pow(clamp(y,0.,1.),.6)):mix(b,c,pow(clamp(-y*3.,0.,1.),.7)),1.);}",
    });
    s.add(new Mesh(ball, skyM));
    const made: { dispose(): void }[] = [ball, skyM];
    for (const [x, y, z, size, colour, power] of [[-0.8, 0.8, -0.7, 7, "#f2f6ff", 13], [0.8, 0.8, -0.7, 7, "#f2f6ff", 13], [0.4, 0.8, 1, 9, "#fff4e2", 9]] as const) { // design-lint-ignore: 3D game art (light)
      const g = new CircleGeometry(size, 24);
      const m = new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power), side: DoubleSide });
      const q = new Mesh(g, m);
      q.position.set(x, y, z).normalize().multiplyScalar(40);
      q.lookAt(0, 0, 0);
      s.add(q);
      made.push(g, m);
    }
    const pm = new PMREMGenerator(this.host.renderer);
    const tone = this.host.renderer.toneMapping;
    this.host.renderer.toneMapping = NoToneMapping;
    const rt = pm.fromScene(s, 0.02);
    this.host.renderer.toneMapping = tone;
    pm.dispose();
    for (const m of made) m.dispose();
    own.push(rt);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.6;

    const sun = new DirectionalLight("#f5f8ff", 2.6); // design-lint-ignore: 3D game art (light)
    sun.position.set(-14.2, 22, 5);
    sun.target.position.set(-0.2, 0, -5);
    if (!soft) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1536, 1536);
      Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.radius = 1.2;
      sun.shadow.bias = -0.0003;
      sun.shadow.normalBias = 0.02;
    }
    const fill = new DirectionalLight("#e8f0ff", 1.3); // design-lint-ignore: 3D game art (light)
    fill.position.set(15.8, 22, 1);
    fill.target.position.set(-0.2, 0, -5);
    const rim = new DirectionalLight("#a9c8ff", 2.2); // design-lint-ignore: 3D game art (light)
    rim.position.set(4, 14, -24);
    scene.add(sun, sun.target, fill, fill.target, rim);
    if (soft) scene.add(new HemisphereLight("#8fa8e0", "#5a3a24", 1.1)); // design-lint-ignore: 3D game art (light)
  }

  private buildBoard(add: (g: BufferGeometry, m: Material, order?: number) => Mesh, std: (o: { color: string; roughness: number; metalness?: number }) => Material, own: Owned): HomerunPark["board"] {
    const face = painted(1024, 400, own, () => {});
    const faceM = new MeshBasicMaterial({ map: face, fog: false, toneMapped: false });
    own.push(faceM);
    const mesh = add(new PlaneGeometry(17.4, 6.8).translate(0, 0, 0.02), faceM);
    const body = add(mergeGeometries([new BoxGeometry(17.4, 6.8, 1).translate(0, 0, -0.55), new BoxGeometry(0.6, 12, 0.6).translate(-6, -8.6, -0.9), new BoxGeometry(0.6, 12, 0.6).translate(6, -8.6, -0.9)])!, std({ color: "#2c3a60", roughness: 0.45, metalness: 0.7 })); // design-lint-ignore: 3D game art (steel)
    mesh.add(body);
    mesh.position.z = HOMERUN_PARK_BOARD_Z;
    return { mesh, face, key: "" };
  }

  private person(scene: Scene): Mesh {
    const m = new Mesh(new BufferGeometry());
    m.visible = false;
    m.castShadow = m.receiveShadow = !this.host.software;
    scene.add(m);
    return m;
  }
  private readonly suits = new Map<string, Material[]>();
  private pose(m: Mesh, name: ParkFigure, p: V3, flip: boolean): void {
    const { prop, yaw, team } = POSES[name];
    const q: Prop | undefined = this.props.get(prop);
    m.visible = !!q;
    if (!q) return;
    let mats = this.suits.get(name);
    if (!mats) this.suits.set(name, (mats = list(q.material).map((x) => this.wear[team][x.name] ?? this.wear[team]["matt"]!)));
    m.geometry = q.geometry;
    m.material = mats;
    m.position.set(p[0], p[1], p[2]);
    // A fielder waiting looks in at the plate.
    m.rotation.y = name === "fld-ready" ? Math.atan2(-p[0], -p[2]) : ((flip ? -yaw : yaw) * Math.PI) / 180;
  }

  private setGaps(v: ParkPlay["gaps"]): void {
    const runs = hr7GapRuns(v.fielders);
    const hot = runs.findIndex(([lo, hi]) => v.hot !== null && v.hot >= lo && v.hot <= hi);
    const key = `${runs.join("/")}:${hot}`;
    (this.gaps.mesh.material as MeshBasicMaterial).color.setScalar(v.a);
    if (key === this.gaps.key) return;
    this.gaps.key = key;
    const p: number[] = [];
    const c: number[] = [];
    const ix: number[] = [];
    const N = 12;
    const M = 12;
    const cool = new Color("#28d7f0"); // design-lint-ignore: 3D game art (a lit gap)
    runs.forEach(([lo, hi], r) => {
      const o = p.length / 3;
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * 2 - 1;
          const u = j / M;
          const sp = hi + ((lo - hi) * i) / N;
          p.push(...homerunParkAt(sp, 112 + u * (hr5Fence(sp) - 112), 0.02));
          const k = Math.pow(1 - t * t, 0.55) * smooth(0, 0.35, u) * (0.34 + 0.6 * u) * (r === hot ? 1.7 : 1);
          c.push(cool.r * k, cool.g * k, cool.b * k);
          if (i < N && j < M) {
            const q = o + j * (N + 1) + i;
            ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1);
          }
        }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setAttribute("color", new Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    this.gaps.mesh.geometry.dispose();
    this.gaps.mesh.geometry = g;
  }

  /** The canvas's own size and the world box's place in it (it fills the play area; the stage writes data-box). */
  private fitCanvas(size: CanvasSize): HomerunPark["fit"] {
    const f = this.fit;
    const c = this.canvas;
    const fills = "threeFill" in c.dataset;
    if (fills && c.style.width !== "100%") {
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
    f.w = (fills && c.clientWidth) || size.width;
    f.h = (fills && c.clientHeight) || size.height;
    const [ox, oy] = box.split(",").map(Number);
    f.ox = ox || 0;
    f.oy = oy || 0;
    return f;
  }

  draw(state: Readonly<HomerunState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const s = state as HomerunState;
    const scale = size.width / 390;
    hr7View.h = size.height / scale;
    // The strip the world stops above, with the ground carried on through it (as the 2D view draws it).
    const f = this.fitCanvas(size);
    homerunParkStage.foot = Math.max(0, f.h - f.oy - size.height) / scale;
    const cam = homerunParkView();
    const v = homerunParkPlay(s, cam, nowMs);
    const win = v.end?.outcome.result === "win";
    const lost = v.end?.outcome.result === "loss" ? homerunParkDusk(v.ms, v.still) : 0;
    /** A size on the screen (view px) at a place in the park, in metres. */
    const metres = (p: V3, px: number) => px / homerunParkPt(cam, p).k;

    // The supporters rise behind a drive as it carries out of the infield.
    // Use the visible flight, never the eventual result of a pitch.
    const drive = v.balls.find((ball) => ball.at[1] > 2.5 && ball.at[2] < -4);
    const rise = !v.end && drive ? smooth(4, 24, -drive.at[2]) * smooth(2.5, 5, drive.at[1]) : 0;
    this.crowd.u.uUp.value = win ? smooth(0, 700, v.ms) : 0.62 * rise;
    this.crowd.u.uDown.value = lost;
    this.crowd.u.uT.value = v.still ? 0.3 : nowMs / 1000;
    this.glows.begin();
    const cool = new Color("#eaf2ff"); // design-lint-ignore: 3D game art (light)
    const blue = new Color("#9fc0ff"); // design-lint-ignore: 3D game art (light)
    for (const q of this.lamps) {
      this.glows.add(q, 12, cool, 0.5);
      this.glows.add(q, 30, blue, 0.26);
    }
    this.glows.end();

    // The board: its face is painted afresh only when a lamp changes.
    this.board.mesh.position.y = homerunParkBoardY(cam);
    const bs = `${v.board.b}${v.board.s}${v.board.o}:${v.board.bases}:${v.board.runs}`;
    if (bs !== this.board.key) {
      this.board.key = bs;
      const c = this.board.face.image as HTMLCanvasElement;
      const g = c.getContext("2d")!;
      const k = 1024 / 17.4;
      g.clearRect(0, 0, c.width, c.height);
      homerunParkBoardFace(g, (x, y) => ({ x: (x + 8.7) * k, y: (3.4 - y) * k, k }), v.board);
      this.board.face.needsUpdate = true;
    }

    this.setGaps(v.gaps);
    this.zone.visible = v.zone !== null;
    (this.zone.material as MeshBasicMaterial).opacity = v.zone ? 0.85 : 0.6;

    // The people, and the shade each stands in.
    this.pose(this.batter, v.batter.pose, BATTER_AT, false);
    const M = new Matrix4();
    const Q = new Quaternion();
    let n = 0;
    const shade = (p: V3, w: number) => this.shades.setMatrixAt(n++, M.compose(new Vector3(p[0], (p[1] || 0) + 0.012, p[2]), Q, new Vector3(w, 1, w)));
    shade(BATTER_AT, 1.7);
    this.people.forEach((m, i) => {
      const p = v.people[i];
      if (!p) return void (m.visible = false);
      this.pose(m, p.name, p.p, p.flip);
      if (p.name === "fld-leap") shade([p.p[0], 0, p.p[2]], 1.75);
      else shade(p.p, 1.6);
    });
    this.shades.count = n;
    this.shades.instanceMatrix.needsUpdate = true;

    // The balls.
    let t = 0;
    const RIGHT = new Vector3().setFromMatrixColumn(this.host.camera.matrixWorld, 0);
    const UP = new Vector3().setFromMatrixColumn(this.host.camera.matrixWorld, 1);
    this.balls.forEach((m, i) => {
      const b = v.balls[i];
      m.visible = !!b && b.r > 0;
      if (!b) return;
      for (const q of b.trails) this.trails[t++]?.set(q, metres);
      const k = metres(b.at, 1);
      m.position.set(...b.at).addScaledVector(RIGHT, b.dx * k).addScaledVector(UP, -b.dy * k);
      m.scale.setScalar(b.r * k);
      m.rotation.set(0.4 + b.spin * 0.7, 0.6, 0.2 + b.spin);
    });
    for (; t < this.trails.length; t++) this.trails[t]!.mesh.visible = false;

    /* -- the picture -- */
    const h = cam.h;
    const c = cameraMatrices(
      { eye: [...HOMERUN_PARK_EYE], target: [0, 1, 2].map((i) => HOMERUN_PARK_EYE[i]! + HOMERUN_PARK_DIR[i]!) as [number, number, number], up: [0, 1, 0], fovY: (2 * Math.atan(h / 2 / cam.f) * 180) / Math.PI, near: 0.3, far: 320 },
      size.width,
      h * scale,
    );
    // The world box's own pixels, with the park carried on round it to the play area's edges.
    const [bw, bh] = [size.width, h * scale];
    const full = new Float64Array(16);
    full[0] = bw / f.w;
    full[12] = (2 * (f.ox + (cam.cx - 195) * scale) + bw) / f.w - 1;
    full[5] = bh / f.h;
    full[13] = 1 - (2 * (f.oy + (cam.cy - h / 2) * scale) + bh) / f.h;
    full[10] = full[15] = 1;
    this.dusk.visible = lost > 0;
    if (lost > 0) {
      const u = (this.dusk.material as ShaderMaterial).uniforms;
      u["k"]!.value = lost;
      (u["box"]!.value as Vector2).set(f.w / scale, f.h / scale);
      (u["view"]!.value as Vector3).set(h, homerunParkPt(cam, [0, 2.7, -54]).y, 0);
    }
    this.host.setCamera({ ...c, proj: mul(full, c.proj), viewProj: mul(full, c.viewProj) });
    this.host.render(f.w, f.h, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<HomerunState>, size: CanvasSize): void {
    homerunParkOverlay(ctx, state as HomerunState, size);
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.gaps.mesh.geometry.dispose();
    this.host.scene.environment = null;
    this.host.dispose();
  }
}

/** The ball's red stitching, worked out on the sphere. */
function seamTexture(owned: Owned): Texture {
  const seam: Vector3[] = [];
  for (let i = 0; i < 200; i++) {
    const t = (i / 200) * Math.PI * 2;
    const a = 0.44;
    seam.push(new Vector3((1 - a) * Math.cos(t) + a * Math.cos(3 * t), (1 - a) * Math.sin(t) - a * Math.sin(3 * t), 2 * Math.sqrt(a * (1 - a)) * Math.cos(2 * t)).normalize());
  }
  return painted(192, 96, owned, (g) => {
    const im = g.createImageData(192, 96);
    const q = new Vector3();
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 192; x++) {
        const u = (x / 192) * Math.PI * 2;
        const w = (y / 96) * Math.PI;
        q.set(-Math.cos(u) * Math.sin(w), Math.cos(w), Math.sin(u) * Math.sin(w));
        let d = -1;
        let k = 0;
        seam.forEach((p, i) => {
          const e = p.dot(q);
          if (e > d) {
            d = e;
            k = i;
          }
        });
        const a = Math.acos(Math.min(1, d));
        const s = a < 0.04 ? 0.75 : a < 0.14 && k % 5 < 2 ? 0.9 : 0;
        im.data.set([248 - 43 * s, 246 - 214 * s, 240 - 196 * s, 255], (y * 192 + x) * 4);
      }
    g.putImageData(im, 0, 0);
  });
}

export function loadHomerunPark(): Promise<PropSet> {
  return loadProps(HOMERUN_3D_URL);
}
/** The view on its canvas, or null where WebGL won't start. */
export async function createHomerunPark(canvas: HTMLCanvasElement, onLost: () => void): Promise<ThreeView<HomerunState> | null> {
  const props = await loadHomerunPark();
  const host = createHost(canvas, onLost);
  return host ? new HomerunPark(host, canvas, props) : null;
}
