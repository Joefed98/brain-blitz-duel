/**
 * Orbit's signed look in 3D (orbitRev 20 on, the race to the sun; the December 2026 looks build; display only, never read by
 * the sim). The mockup's own craft, cut down for a phone (scripts/three-art/action_models.py), its worlds under its own
 * surface and air shaders (planets.js), its asteroids and its sun, on the signed camera.
 *
 * Where each stands and how big it is come from today's painter itself (castOrbitSun): it draws the frame with the models
 * left out, and this canvas underneath fills the gaps. So a world, a rock and the craft are the size the sim meets them at,
 * and what is light (rings, the river, the exhaust, glows) stays on the 2D layer over them.
 */
import {
  type BufferAttribute, type BufferGeometry, CanvasTexture, Color, CustomBlending, DirectionalLight, Euler, Float32BufferAttribute, HemisphereLight, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, LinearSRGBColorSpace, type Material, Matrix4, Mesh, MeshLambertMaterial,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, OneMinusSrcColorFactor, PlaneGeometry, PMREMGenerator, Quaternion, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Texture, Vector3, BackSide, DoubleSide,
} from "three";
import { LOOKS, orbitArtReady, orbitImage, ORDER, type World } from "@/lib/arcade/orbitArt.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import type { OrbitRaceState } from "@/lib/arcade/orbitRace";
import { castOrbitSun, CRAFT_UNITS, type SunCast, type SunPiece } from "@/lib/arcade/orbitSun.renderer";
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import type { ThreeHost } from "../host";
import { loadProps, type PropSet } from "../loader";
import type { ThreeView } from "../view";
import { ORBITSUN_3D_URL } from "./orbitSun3d.data";

/** The mockup's sun and its play camera's pitch, seen from straight on: its world turned to the eye once and for all. */
const PITCH = 0.73;
const TILT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), PITCH);
const seen = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).normalize().applyQuaternion(TILT);
const KEY = seen(0.62, 0.78, 0.26);
const UP = new Vector3(0, 1, 0);
/** The scene's depth, in picture px, and what each piece takes of it: enough that nothing reaches into the next one's, and
 *  no more, so the craft's thin plates keep apart. A rock's neighbours are rocks. */
const FAR = 16000;
const FRONT = 400;
const deep = (p: Readonly<SunPiece>): number => (p.is === "world" ? p.r * 2.4 : p.is === "rock" ? 2 : p.is === "craft" ? p.px * 1.6 : 1);

/* ---------------------------------------------------------------- worlds */

const V = `varying vec3 vN; varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
/** planets.js's surface: terrain light, clouds, sea glint, molten seams and the night side. */
const SURFACE = `uniform sampler2D mC,mN,mE,mK; uniform vec3 uL,uAir,uAmb,uLit,uAxis; uniform float uSea,uGloss,uCl,uHot,uK,uDim;
varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main(){
  vec3 N0=normalize(vN), V=vec3(0.,0.,1.), L=uL;
  vec3 E=normalize(cross(uAxis,N0)), Nn=normalize(cross(N0,E)); vec3 n=texture2D(mN,vU).xyz*2.-1.; n.xy*=uK; vec3 N=normalize(E*n.x+Nn*n.y+N0*n.z);
  vec3 col=texture2D(mC,vU).rgb; float nl0=dot(N0,L), nl=dot(N,L);
  float day=smoothstep(-.12,.28,nl0); float lit=max(nl,0.)*smoothstep(-.10,.12,nl0);
  float k=0.; if(uCl>.5){ k=texture2D(mK,vU+vec2(.02,0.)).r; float ks=texture2D(mK,vU+vec2(.02,0.)+vec2(dot(E,L),dot(Nn,L))*.012).r; lit*=1.-.55*ks*(1.-k); }
  float sea=uSea*smoothstep(.02,.16,col.b-max(col.r,col.g*.82));
  vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),mix(38.,90.,sea))*(sea*1.3+uGloss*.35)*day;
  vec3 warm=mix(vec3(1.,.62,.38),vec3(1.),smoothstep(0.,.45,nl0));
  vec3 c=col*uLit*warm*lit*1.85+col*uAmb+sp*uLit*(1.-k);
  if(uCl>.5) c=mix(c,vec3(1.)*(uLit*warm*(max(nl0,0.)*1.45+.03)+uAmb),k*.92);
  if(uHot>.5) c+=texture2D(mE,vU).rgb*2.1*(1.-.35*day);
  float nv=max(dot(N0,V),0.); float rim=pow(1.-nv,2.6); c=mix(c,uAir*(.15+1.25*smoothstep(-.25,.7,nl0))*uLit,rim*.85*smoothstep(-.35,.35,nl0));
  float night=pow(1.-nv,4.)*(1.-smoothstep(-.35,.35,nl0)); c+=uAir*night*.10;
  gl_FragColor=vec4(c*uDim,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Its air: a thin shell of light round the edge, strongest towards the sun. */
const AIR = `uniform vec3 uL,uC,uAir; uniform float uR,uH,uDim; varying vec3 vP;
void main(){ vec3 r=vec3((vP-uC).xy,0.); float d=length(r)/uR; float nl=dot(normalize(r),uL); float e=exp(-max(d-1.,0.)/uH*3.2)*step(.985,d); float edge=1.-smoothstep(.75,1.,(d-1.)/(uH*2.2)); float a=e*edge*(smoothstep(-.55,.75,nl)*1.15+.05)*uDim;
  gl_FragColor=vec4(mix(uAir,vec3(1.),.25*smoothstep(.2,1.,nl)*e)*a,a);
  #include <colorspace_fragment>
}`;

const COLOUR_ROW = 256, RELIEF_ROW = 128, CLOUDS = 7, HEAT = 8;
/** One world's strip out of a sheet, as a map that wraps round it. */
function strip(sheet: "worlds" | "relief", row: number, colour: boolean): Texture {
  const h = sheet === "worlds" ? COLOUR_ROW : RELIEF_ROW, c = document.createElement("canvas");
  c.width = h * 2;
  c.height = h;
  c.getContext("2d")!.drawImage(orbitImage(sheet)!, 0, row * h, h * 2, h, 0, 0, h * 2, h);
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = colour ? SRGBColorSpace : LinearSRGBColorSpace;
  return t;
}

class Globe {
  private readonly spin = new Quaternion();
  readonly body: Mesh<SphereGeometry, ShaderMaterial>;
  readonly air: Mesh<SphereGeometry, ShaderMaterial>;
  used = false;
  constructor(readonly world: World, maps: (w: World) => Record<"mC" | "mN" | "mE" | "mK", { value: Texture | null }>, ball: SphereGeometry, shell: SphereGeometry) {
    const look = LOOKS[world], air = { value: new Color().setRGB(look.air[0] / 255, look.air[1] / 255, look.air[2] / 255, SRGBColorSpace) }, dim = { value: 1 };
    this.body = new Mesh(ball, new ShaderMaterial({
      vertexShader: V, fragmentShader: SURFACE,
      uniforms: { ...maps(world), uL: { value: KEY }, uAir: air, uAmb: { value: new Color("#0c1430") }, uLit: { value: new Vector3(1.12, 1.03, 0.94) }, uAxis: { value: new Vector3(0, 1, 0) }, uSea: { value: look.sea ?? 0 }, uGloss: { value: look.gloss ?? 0 }, uCl: { value: look.sea ?? 0 }, uHot: { value: look.hot ?? 0 }, uK: { value: look.bump * 2.2 }, uDim: dim }, // design-lint-ignore: 3D game art (night light)
    }));
    this.air = new Mesh(shell, new ShaderMaterial({
      vertexShader: V, fragmentShader: AIR, transparent: true, depthWrite: false, side: BackSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
      uniforms: { uL: { value: KEY }, uC: { value: new Vector3() }, uAir: air, uR: { value: 1 }, uH: { value: look.h }, uDim: dim },
    }));
    for (const m of [this.body, this.air]) m.frustumCulled = false;
  }
  put(p: Extract<SunPiece, { is: "world" }>, z: number): void {
    const axis = this.body.material.uniforms["uAxis"]!.value as Vector3;
    axis.set(0.35 - p.lean * 0.3, 0.9, 0.2).normalize().applyQuaternion(TILT);
    this.body.quaternion.setFromUnitVectors(UP, axis).multiply(this.spin.setFromAxisAngle(UP, p.turn));
    this.body.position.set(p.x, -p.y, z);
    this.body.scale.setScalar(p.r);
    this.air.position.copy(this.body.position);
    this.air.scale.setScalar(p.r * (1 + LOOKS[this.world].h * 2.4));
    (this.air.material.uniforms["uC"]!.value as Vector3).copy(this.body.position);
    this.air.material.uniforms["uR"]!.value = p.r;
    this.air.material.uniforms["uDim"]!.value = p.dim;
    this.air.renderOrder = 1000 + z / FAR;
    this.body.visible = this.air.visible = this.used = true;
    this.air.visible = p.r > 3;
  }
  dispose(): void {
    this.body.material.dispose();
    this.air.material.dispose();
  }
}

/* ----------------------------------------------------------------- rocks */

/** The mockup's three asteroids: a ball pushed in and out by the same kind of noise, its hollows darker. */
function rockShapes(): BufferGeometry[] {
  const h = (x: number, y: number, z: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const noise = (x: number, y: number, z: number) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v: number) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z);
    let sum = 0;
    for (let i = 0; i < 8; i++) sum += h(X + (i & 1), Y + ((i >> 1) & 1), Z + (i >> 2)) * (i & 1 ? u : 1 - u) * ((i >> 1) & 1 ? v : 1 - v) * (i >> 2 ? w : 1 - w);
    return sum - 0.5;
  };
  return [0, 1, 2].map((k) => {
    const g = new IcosahedronGeometry(1, 4), P = g.getAttribute("position"), C = new Float32Array(P.count * 3), v = new Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).normalize();
      const a = noise(v.x * 1.7 + k * 9 + 3, v.y * 1.7 + 7, v.z * 1.7 + 5), b = noise(v.x * 4.6 + k * 5 + 19, v.y * 4.6 + 5, v.z * 4.6 + 31), d = Math.min(1, 0.9 + a * 0.5 + b * 0.24), s = 0.3 + b * 0.36 + a * 0.14;
      P.setXYZ(i, v.x * d, v.y * d * 0.86, v.z * d * 0.94);
      C.set([s * 0.98, s * 0.66, s * 0.44], i * 3);
    }
    g.setAttribute("color", new Float32BufferAttribute(C, 3));
    g.deleteAttribute("uv");
    g.computeVertexNormals();
    return g;
  });
}
const MOST_ROCKS = 220;

/* ----------------------------------------------------------------- craft */

/** What the craft's bare metal reflects (orb.js): a dark sky, one side lit, the sun's hot spot and two coloured edges. */
function shine(host: ThreeHost): Texture | null {
  if (!host.renderer) return null;
  const sky = new Scene(), ball = new SphereGeometry(10, 48, 32), paint = new ShaderMaterial({
    side: BackSide,
    uniforms: { k: { value: new Vector3(0.62, 0.78, 0.26).normalize() } },
    vertexShader: "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 d; uniform vec3 k; void main(){ vec3 n=normalize(d); float s=dot(n,k); float e=smoothstep(-.42,.16,n.x+.10*n.y); vec3 c=mix(vec3(.030,.042,.10),vec3(1.05,1.12,1.25),e); c+=vec3(1.,.95,.86)*(smoothstep(.70,.84,s)*1.5+smoothstep(.93,.975,s)*7.); c+=vec3(.20,.38,.95)*smoothstep(.80,.93,dot(n,normalize(vec3(-.95,.18,.2))))*.9; c+=vec3(1.,.62,.30)*smoothstep(.80,.95,dot(n,normalize(vec3(.1,.1,-1.))))*1.6; gl_FragColor=vec4(c,1.); }",
  });
  sky.add(new Mesh(ball, paint));
  const pm = new PMREMGenerator(host.renderer), env = pm.fromScene(sky, 0.01).texture;
  pm.dispose();
  ball.dispose();
  paint.dispose();
  return env;
}
/** The craft with its one dark edge, and its own paint so it can fade. */
class Craft {
  private readonly forward = new Vector3();
  private readonly side = new Vector3();
  private readonly top = new Vector3();
  private readonly tilt = new Matrix4().makeRotationFromQuaternion(TILT);
  private readonly basis = new Matrix4();
  private readonly place = new Matrix4();
  readonly mesh: Mesh<BufferGeometry, Material[]>;
  readonly line: Mesh<BufferGeometry, ShaderMaterial>;
  used = false;
  constructor(props: PropSet, env: Texture | null, lite: boolean) {
    const prop = props.get("craft")!, list = Array.isArray(prop.material) ? prop.material : [prop.material];
    const paints = list.map((m) => {
      const from = m as MeshPhysicalMaterial;
      if (lite) return new MeshLambertMaterial({ color: from.color.clone().lerp(new Color(1, 1, 1), 0.12), emissive: from.emissive, side: DoubleSide });
      const own = from.clone();
      own.envMap = env;
      own.envMapRotation.setFromQuaternion(TILT);
      // Its nozzle's fire is already as bright as a screen goes.
      if (from.name === "hot") own.emissiveIntensity = 2;
      else if (from.metalness > 0.6) own.color.multiplyScalar(0.92);
      return own;
    });
    this.mesh = new Mesh(prop.geometry, paints);
    this.line = new Mesh(prop.geometry, new ShaderMaterial({
      side: BackSide, transparent: true, uniforms: { w: { value: 0 }, b: { value: 0 }, a: { value: 1 } },
      vertexShader: "uniform float w,b; void main(){ vec4 q=modelMatrix*vec4(position,1.); vec3 n=mat3(modelMatrix)*normal; q.xy+=normalize(n.xy+1e-5)*w; q.z-=b; gl_Position=projectionMatrix*viewMatrix*q; }",
      fragmentShader: "uniform float a; void main(){ gl_FragColor=vec4(.03,.034,.09,a); }",
    }));
    for (const m of [this.line, this.mesh]) {
      m.matrixAutoUpdate = false;
      m.frustumCulled = false;
    }
  }
  put(p: Extract<SunPiece, { is: "craft" }>, z: number): void {
    const f = this.forward.set(Math.sin(p.heading), 0.08, -Math.cos(p.heading)).normalize();
    const side = this.side.crossVectors(f, UP).normalize();
    const top = this.top.crossVectors(side, f).multiplyScalar(Math.cos(p.bank)).addScaledVector(side, Math.sin(p.bank));
    const k = p.px / CRAFT_UNITS;
    const m = this.basis.makeBasis(side.crossVectors(f, top), f, top).setPosition(f.x * -0.23, 0, f.z * -0.23);
    m.premultiply(this.tilt).premultiply(this.place.makeScale(k, k, k).setPosition(p.x, -p.y, z));
    this.mesh.matrix.copy(m);
    this.line.matrix.copy(m);
    this.line.material.uniforms["w"]!.value = Math.min(1.1, p.px * 0.022);
    this.line.material.uniforms["b"]!.value = p.px * 0.14;
    this.line.material.uniforms["a"]!.value = p.alpha;
    for (const q of this.mesh.material) {
      // It is lit up, as its picture is on the 2D canvas, so its bare metal reads against the dark and the sun.
      if (q instanceof MeshStandardMaterial) q.envMapIntensity = p.px < 40 ? 2.5 : 1.6;
      q.transparent = p.alpha < 1;
      q.opacity = p.alpha;
    }
    this.mesh.renderOrder = 2001 + z / FAR;
    this.line.renderOrder = 2000.5 + z / FAR;
    this.mesh.visible = this.line.visible = this.used = true;
  }
  dispose(): void {
    for (const q of this.mesh.material) q.dispose();
    this.line.material.dispose();
  }
}

/* ---------------------------------------------------------------- lights */

const MOST_LIGHTS = 320;
/** Light added on, in the painter's own falloffs (orbitArt.renderer.ts glowOf; orbitFinish.renderer.ts for the win's front). */
function lights(): InstancedMesh<PlaneGeometry, ShaderMaterial> {
  const g = new PlaneGeometry(2, 2);
  g.setAttribute("tint", new InstancedBufferAttribute(new Float32Array(MOST_LIGHTS * 4), 4));
  g.setAttribute("shape", new InstancedBufferAttribute(new Float32Array(MOST_LIGHTS), 1));
  const m = new InstancedMesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: "attribute vec4 tint; attribute float shape; varying vec4 vT; varying float vS; varying vec2 vQ; void main(){ vT=tint; vS=shape; vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec4 vT; varying float vS; varying vec2 vQ;
void main(){ float r=length(vQ), a; if(r>1.) discard;
  if(vS<.5) a=r<.16?mix(1.,.66,r/.16):r<.36?mix(.66,.3,(r-.16)/.2):r<.62?mix(.3,.09,(r-.36)/.26):mix(.09,0.,(r-.62)/.38);
  else if(vS<1.5) a=1.;
  else if(vS>2.5){ float t=clamp((1.-r)/.5,0.,1.); a=t*t*(3.-2.*t); }
  else { float t=clamp((r-.375)/.625,0.,1.); a=t<.72?t/.72:1.-(t-.72)/.28; }
  gl_FragColor=vT*a; }`,
  }), MOST_LIGHTS);
  m.frustumCulled = false;
  m.renderOrder = 3000;
  m.count = 0;
  return m;
}

/* ----------------------------------------------------------------- scene */

/** The sky, or the sun's disc: behind every piece. */
const flat = (sheet: "sky" | "wide" | "sun", order: number): Mesh<PlaneGeometry, MeshBasicMaterial> => {
  const t = new Texture(orbitImage(sheet)!);
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: t, transparent: sheet === "sun", depthTest: sheet === "sun", depthWrite: false, toneMapped: false }));
  m.renderOrder = order;
  m.frustumCulled = false;
  return m;
};

export class OrbitSunView implements ThreeView<OrbitRaceState> {
  private readonly globes: Globe[] = [];
  private readonly crafts: Craft[] = [];
  private readonly ball: SphereGeometry;
  private readonly shell = new SphereGeometry(1, 40, 28);
  private readonly rocks: InstancedMesh[];
  private readonly maps = new Map<string, Texture>();
  private readonly env: Texture | null;
  private readonly sky: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly sun: Mesh<PlaneGeometry, MeshBasicMaterial>;
  /** The sun's light on the sky round it, laid on as the 2D canvas lays it (screen). */
  private readonly halo = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor }));
  private readonly lights = lights();
  /** The sky again over the stage's foot, clear to solid. */
  private readonly foot = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, vertexColors: true, depthTest: false, depthWrite: false, toneMapped: false }));
  private ratio = 1;

  constructor(private readonly host: ThreeHost, private readonly props: PropSet) {
    const s = host.scene, lite = host.software;
    this.ball = new SphereGeometry(1, lite ? 32 : 64, lite ? 20 : 40);
    this.env = lite ? null : shine(host);
    if (host.renderer) host.renderer.setClearColor("#04030F", 1); // design-lint-ignore: 3D game art (deep space)
    s.add(new HemisphereLight("#8aa8ff", "#33305c", 1.5)); // design-lint-ignore: 3D game art (light)
    for (const [colour, power, at] of [["#fff0d8", 2.7, KEY], ["#ffa860", 2.4, seen(0, 0.022, -1)]] as const) { // design-lint-ignore: 3D game art (light)
      const l = new DirectionalLight(colour, power);
      l.position.copy(at).multiplyScalar(500);
      s.add(l);
    }
    const Rock = lite ? MeshLambertMaterial : MeshStandardMaterial;
    this.rocks = rockShapes().map((g) => {
      const m = new InstancedMesh(g, new Rock({ vertexColors: true, ...(lite ? {} : { roughness: 0.92 }) }), MOST_ROCKS);
      m.count = 0;
      m.frustumCulled = false;
      s.add(m);
      return m;
    });
    this.sky = flat("sky", -20);
    this.sun = flat("sun", -10);
    this.halo.renderOrder = -15;
    this.halo.frustumCulled = false;
    this.foot.geometry.setAttribute("color", new Float32BufferAttribute([1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1], 4));
    this.foot.renderOrder = 4000;
    this.foot.frustumCulled = false;
    s.add(this.sky, this.halo, this.sun, this.lights, this.foot);
  }

  private map(id: string, sheet: "worlds" | "relief", row: number, colour: boolean): { value: Texture | null } {
    if (!this.maps.has(id)) {
      const texture = strip(sheet, row, colour);
      // The small globes still use mipmaps. Avoid extra angular samples on CPU WebGL.
      if (this.host.software) texture.anisotropy = 1;
      this.maps.set(id, texture);
    }
    return { value: this.maps.get(id)! };
  }
  private readonly mapsOf = (w: World) => {
    const row = ORDER.indexOf(w), look = LOOKS[w];
    return { mC: this.map(`c${w}`, "worlds", row, true), mN: this.map(`n${w}`, "relief", row, false), mE: look.hot ? this.map("heat", "relief", HEAT, true) : { value: null }, mK: look.sea ? this.map("clouds", "relief", CLOUDS, false) : { value: null } };
  };

  private readonly instance = new Matrix4();
  private readonly rotation = new Euler();
  private readonly scale = new Matrix4();
  private readonly lightColors = new Map<string, number[]>();

  /** Everything the painter left out, stood where it said. */
  private stage(list: SunCast): void {
    for (const g of this.globes) g.used = false;
    for (const c of this.crafts) c.used = false;
    let lit = 0, at = 20 - FAR;
    const counts = [0, 0, 0], tint = this.lights.geometry.getAttribute("tint") as InstancedBufferAttribute, shape = this.lights.geometry.getAttribute("shape") as InstancedBufferAttribute, m = this.instance, e = this.rotation;
    for (const p of list.pieces) {
      const room = deep(p), z = Math.min(FRONT / 2, at + room / 2);
      at += room;
      if (p.is === "world") {
        let g = this.globes.find((q) => !q.used && q.world === p.world);
        if (!g) {
          this.globes.push((g = new Globe(p.world, this.mapsOf, this.ball, this.shell)));
          this.host.scene.add(g.body, g.air);
        }
        g.put(p, z);
      } else if (p.is === "rock") {
        const n = Math.floor(p.h * 8), kind = n % 3, i = counts[kind]!;
        if (i >= MOST_ROCKS) continue;
        // The mockup's own eight ways up, turning over slowly.
        e.set(n * 1.3 + PITCH + p.spin * (0.3 + p.h * 0.5), n * 2.1 + p.spin * 0.4, n * 0.7);
        m.makeRotationFromEuler(e).premultiply(this.scale.makeScale(p.r, p.r, p.r)).setPosition(p.x, -p.y, z);
        this.rocks[kind]!.setMatrixAt(i, m);
        counts[kind] = i + 1;
      } else if (p.is === "light") {
        if (lit >= MOST_LIGHTS) continue;
        let rgb = this.lightColors.get(p.rgb);
        if (!rgb) {
          rgb = p.rgb.split(",").map((v) => Number(v) / 255);
          if (this.lightColors.size < 64) this.lightColors.set(p.rgb, rgb);
        }
        tint.setXYZW(lit, rgb[0]! * p.a, rgb[1]! * p.a, rgb[2]! * p.a, p.shape === "shade" ? p.a : 0);
        shape.setX(lit, p.shape === "round" ? 1 : p.shape === "front" ? 2 : p.shape === "flare" ? 3 : 0);
        this.lights.setMatrixAt(lit++, m.makeScale(p.rx, p.ry, 1).setPosition(p.x, -p.y, z));
      } else {
        let c = this.crafts.find((q) => !q.used);
        if (!c) {
          this.crafts.push((c = new Craft(this.props, this.env, this.host.software)));
          this.host.scene.add(c.line, c.mesh);
        }
        c.put(p, z);
      }
    }
    for (const g of this.globes) if (!g.used) g.body.visible = g.air.visible = false;
    for (const c of this.crafts) if (!c.used) c.mesh.visible = c.line.visible = false;
    this.rocks.forEach((r, k) => {
      r.count = counts[k]!;
      r.visible = r.count > 0;
      if (r.visible) r.instanceMatrix.needsUpdate = true;
    });
    this.sun.visible = list.sun !== null;
    this.lights.count = lit;
    this.lights.visible = lit > 0;
    if (lit) this.lights.instanceMatrix.needsUpdate = tint.needsUpdate = shape.needsUpdate = true;
    this.halo.visible = Boolean(list.sun?.halo);
    if (list.sun?.halo) {
      const m = this.halo.material, { x, y, R, halo, light } = list.sun;
      if (m.map?.image !== halo) {
        m.map?.dispose();
        m.map = new CanvasTexture(halo);
        m.map.colorSpace = SRGBColorSpace;
        m.map.premultiplyAlpha = true;
        m.needsUpdate = true;
      }
      m.color.setScalar(Math.min(1, light) ** 2.2);
      this.halo.position.set(x, -y, -FAR);
      this.halo.scale.set(R * 2, R * 2, 1);
    }
    if (list.sun) {
      const { x, y, r, light } = list.sun, d = r * 2.04, k = 1 - (1 - light) * 0.68;
      this.sun.position.set(x, -y, -FAR);
      this.sun.scale.set(d, d, 1);
      this.sun.material.color.setRGB(k, k, k, SRGBColorSpace);
    }
  }

  draw(_state: Readonly<OrbitRaceState>, _size: CanvasSize, ratio: number): void {
    leave3dIfSlow(this.host);
    this.ratio = ratio;
  }

  /** The 2D layer and the models under it are one frame, so they are drawn together. */
  overlay(ctx: CanvasRenderingContext2D, state: Readonly<OrbitRaceState>, size: CanvasSize): void {
    const list = castOrbitSun(ctx, state as OrbitRaceState, size), { k, left, cut } = list.fit, { foot } = list;
    this.stage(list);
    // Picture px, y down, to the canvas: the painter's own fit.
    const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as unknown as Parameters<ThreeHost["setCamera"]>[0]["view"];
    const proj = [(2 * k) / size.width, 0, 0, 0, 0, (2 * k) / size.height, 0, 0, 0, 0, -2 / (FAR + FRONT + 40), 0, (2 * k * left) / size.width - 1, 1 + (2 * k * cut) / size.height, 1 - (2 * (FAR + 20)) / (FAR + FRONT + 40), 1] as unknown as typeof id;
    this.host.setCamera({ view: id, proj, viewProj: proj, invViewProj: proj, width: size.width, height: size.height, pose: null as never });
    const wide = this.host.renderer ? left > 125 || size.height / k + cut > 920 || Number(this.host.renderer.domElement.dataset["bleedL"] ?? 0) / k + left > 125 : false;
    const sheet = (wide && orbitImage("wide")) || orbitImage("sky")!, own = this.sky.material.map!;
    if (own.image !== sheet) {
      own.dispose();
      own.image = sheet;
      own.needsUpdate = true;
    }
    const [ox, per] = sheet === orbitImage("sky") ? [-125, 1.5] : [-900, 0.7], w = sheet.width / per, h = sheet.height / per;
    this.sky.position.set(ox + w / 2, 60 - h / 2, -FAR);
    this.sky.scale.set(w, h, 1);
    // The page's own sky carries on under the stage, so the worlds go into it softly.
    const low = cut + size.height / k, uv = this.foot.geometry.getAttribute("uv") as BufferAttribute, up = (y: number) => 1 - (y + 60) / h;
    for (let i = 0; i < 4; i++) uv.setY(i, up(i < 2 ? low - foot : low));
    uv.needsUpdate = true;
    this.foot.material.map = own;
    this.foot.position.set(ox + w / 2, foot / 2 - low, 0);
    this.foot.scale.set(w, foot, 1);
    this.host.render(size.width, size.height, this.ratio);
  }

  dispose(): void {
    for (const q of [...this.globes, ...this.crafts]) q.dispose();
    for (const t of this.maps.values()) t.dispose();
    for (const r of this.rocks) {
      r.geometry.dispose();
      (r.material as Material).dispose();
      r.dispose();
    }
    for (const m of [this.sky, this.halo, this.sun]) {
      m.material.map?.dispose();
      m.material.dispose();
      m.geometry.dispose();
    }
    this.foot.geometry.dispose();
    this.foot.material.dispose();
    this.lights.geometry.dispose();
    this.lights.material.dispose();
    this.lights.dispose();
    this.ball.dispose();
    this.shell.dispose();
    this.env?.dispose();
    // The craft's shape is the loader's, kept for the visit.
    this.host.scene.clear();
    this.host.dispose();
  }
}

export async function createOrbitSunView(host: ThreeHost): Promise<OrbitSunView> {
  const [props] = await Promise.all([loadProps(ORBITSUN_3D_URL), orbitArtReady()]);
  if (!orbitImage("sky") || !orbitImage("worlds") || !orbitImage("relief") || !orbitImage("sun")) throw new Error("no sky");
  return new OrbitSunView(host, props);
}
