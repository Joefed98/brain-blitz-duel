/**
 * Iron Wall's signed look in 3D (bastionRev 8, River Valley; the December 2026 looks build; display only, never read by the
 * sim). The mockup's own tanks and gun, cut down for a phone (scripts/three-art/action_models.py), live under its light and
 * paint: a tank turns through every angle of a bend, throws its real shadow, and the gun follows the aim without a step.
 *
 * What is hit is what is drawn. The sim's targets are rectangles on the screen (valleyRects), so each part is stood on its own
 * rectangle and stretched to fill it at whatever angle it faces: its silhouette meets the rectangle's edges, never passes them.
 * Where the parts go comes from today's painter itself (castField): it draws the frame with the models left out, and this
 * canvas underneath fills the gaps. The field and the two shields never move under a camera that never moves, so they are
 * the mockup's own rendered pictures; everything that burns, flies or reads is on the 2D layer over them.
 */
import {
  AmbientLight, BackSide, type BufferGeometry, CanvasTexture, Color, DirectionalLight, EquirectangularReflectionMapping, EqualStencilFunc, Group, HemisphereLight, IncrementStencilOp,
  type Material, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial,
  SRGBColorSpace, Texture, Vector3, type WebGLProgramParametersWithUniforms,
} from "three";
import { BASTION_BREACH, BASTION_GUN, BASTION_KIT } from "@/lib/arcade/bastionField.data";
import { type CastPiece, castField, type FieldCast, FIELD_GUN, fieldArtReady, fieldImage } from "@/lib/arcade/bastionField.renderer";
import { VALLEY_H, VALLEY_W, type ValleyState } from "@/lib/arcade/bastionValley";
import { drawValley } from "@/lib/arcade/bastionValley.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import type { ThreeHost } from "../host";
import { loadProps, type PropSet } from "../loader";
import { cameraMatrices } from "../projection";
import type { ThreeView } from "../view";
import { BASTIONVALLEY_3D_URL } from "./bastionValley3d.data";

const W = VALLEY_W, H = VALLEY_H, RAD = Math.PI / 180;
/** The mockup's low sun, from the left and a little behind the player. */
const SUN = new Vector3(-0.8, 0.5, 0.06).normalize();
SUN.set(-0.8, 0.5, 0.06);
const KINDS = ["scout", "medium", "heavy"] as const;
/** Where each turret's ring sits on its hull, the model's metres. */
const RING: readonly (readonly [number, number, number])[] = [[0, 0.93, -0.12], [0, 1.52, 0.1], [0, 2.02, -0.32]];
const NONE: readonly [number, number, number] = [0, 0, 0];
/** The tank tipped to the eye, and its turret turned to the player's side with its gun up a little (the mockup's). */
const PITCH = 5 * RAD, TURRET = 13 * RAD, LIFT = 4 * RAD;
/** Degrees a hull is turned for how far side-on the sim says it stands. */
const yawOf = (side: number): number => {
  const s = Math.min(200, Math.abs(side)) / 50, i = Math.min(3, Math.floor(s)), a = [0, 5, 10, 16, 22];
  return Math.sign(side) * (a[i]! + (a[i + 1]! - a[i]!) * (s - i)) * RAD;
};

/* ----------------------------------------------------------------- paint */

interface PaintSpec {
  paint: string;
  /** Where the white marking goes (a tank's kind), or none. */
  mark: number;
  camouflage: boolean;
  gun?: boolean;
  /** Bare steel: tracks, wheels and rails. */
  steel?: boolean;
}
interface PaintUniforms {
  uFrame: { value: Matrix4 };
  uTop: { value: number };
  uFlash: { value: number };
  uBurnt: { value: number };
}
const MARK = ["step(abs(vT.x),.15)*step(.585,vT.y)", "step(1.60,vT.y)*step(vT.y,1.98)", "step(abs(abs(vT.x)-.81),.23)*step(1.40,vT.y)"];
/** The mockup's finishing curve, in display colour. */
const GRADE = "#include <colorspace_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*gl_FragColor.rgb*(3.-2.*gl_FragColor.rgb),.18)*1.09;";

/** The mockup's paint over its baked colour: olive drab with its patches and one white marking, a warm rim of light. */
function painted(map: Texture | null, s: PaintSpec, lite: boolean): { material: Material; u: PaintUniforms } {
  const u: PaintUniforms = { uFrame: { value: new Matrix4() }, uTop: { value: 1e6 }, uFlash: { value: 0 }, uBurnt: { value: -1e6 } };
  const material = lite ? new MeshLambertMaterial({ map }) : new MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.05 });
  const own = { uPaint: { value: new Color(s.paint) }, uP0: { value: new Color("#6b753c") }, uP1: { value: new Color("#3f4a2c") }, uP2: { value: new Color("#6e5234") } }; // design-lint-ignore: 3D game art (tank paint)
  material.customProgramCacheKey = () => `bastion8-${s.mark}-${s.camouflage}-${!!s.gun}-${!!s.steel}-${lite}`;
  material.onBeforeCompile = (h: WebGLProgramParametersWithUniforms) => {
    Object.assign(h.uniforms, own, u);
    h.vertexShader = h.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vT, vTn; varying float vWy; uniform mat4 uFrame;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=(uFrame*vec4(position,1.)).xyz; vTn=mat3(uFrame)*normal; vWy=(modelMatrix*vec4(position,1.)).y;");
    h.fragmentShader = h.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vT, vTn; varying float vWy; uniform vec3 uPaint,uP0,uP1,uP2; uniform float uTop,uFlash,uBurnt;")
      .replace("#include <map_fragment>", `if(vWy>uTop) discard;\n#include <map_fragment>
 { vec3 o=diffuseColor.rgb; ${s.gun ? "vec3 c=o;" : s.steel ? "vec3 c=vec3(.105,.096,.080);" : "vec3 c=uPaint*o.g*1.7+vec3(.030,.031,.036)*(1.-min(1.,o.g*2.1)); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.82);"} diffuseColor.rgb=c; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
 ${s.camouflage ? `{ const float S=1.7; vec2 p=vT.xz*vec2(1.,.8)+vec2(0.,vT.y*.7); float a=sin(p.x*1.55+sin(p.y*1.2+S)*1.3+S*2.1)+sin(p.y*1.35-p.x*.7+S*3.7), b=sin(p.x*1.3-sin(p.y*1.1+S*1.7)*1.4+S*5.3)+sin(p.y*1.5+p.x*.9+S*.9); float fa=fwidth(a), fb=fwidth(b);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uP1/uP0,smoothstep(.45-fa,.45+fa,a)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uP2/uP0,smoothstep(.75-fb,.75+fb,b));
  float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.89,.72),${MARK[s.mark]}*smoothstep(.02,.045,lum)); }` : ""}
 if(vWy<uBurnt) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.013,.006),.72);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 ${s.gun ? "" : "{ float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6), tp=smoothstep(.55,1.,normalize(vTn).y); totalEmissiveRadiance+=vec3(1.,.80,.50)*(fr*.34+tp*.055); }"} totalEmissiveRadiance+=diffuseColor.rgb*uFlash*1.6;`)
      .replace("#include <colorspace_fragment>", GRADE);
  };
  return { material, u };
}
/** The one thin dark line round a tank, `px` world px wide. */
const ink = (px: number) => new ShaderMaterial({
  side: BackSide,
  transparent: true,
  uniforms: { p: { value: px }, a: { value: 1 }, top: { value: 1e6 } },
  vertexShader: `uniform float p; varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; vec4 q=projectionMatrix*viewMatrix*w; vec3 n=normalMatrix*normal; q.xy+=normalize(n.xy+1e-5)*p*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*q.w; q.z+=.0004*q.w; gl_Position=q; }`,
  fragmentShader: "uniform float a,top; varying float y; void main(){ if(y>top+.8) discard; gl_FragColor=vec4(.10,.105,.14,a); }",
});

const NOTHING = new MeshBasicMaterial({ visible: false });

/* ---------------------------------------------------------------- shapes */

interface Fit {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z: number;
}
const p3 = new Vector3();
/** A part's outline at an angle; `deck`: its top is where the body is still half as wide as it is at its widest (what stands up
 *  off a deck would be outside the hull's own rectangle). */
function outline(g: BufferGeometry, turn: Matrix4, deck: boolean): Fit {
  const P = g.getAttribute("position"), f: Fit = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z: 0 }, pts = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    p3.fromBufferAttribute(P, i).applyMatrix4(turn);
    pts[i * 2] = p3.x;
    pts[i * 2 + 1] = p3.y;
    f.x0 = Math.min(f.x0, p3.x);
    f.x1 = Math.max(f.x1, p3.x);
    f.y0 = Math.min(f.y0, p3.y);
    f.y1 = Math.max(f.y1, p3.y);
    f.z = Math.max(f.z, Math.abs(p3.z));
  }
  if (deck) {
    const N = 48, lo = new Float32Array(N).fill(1e9), hi = new Float32Array(N).fill(-1e9), I = g.index;
    const row = (y: number) => Math.min(N - 1, Math.floor(((y - f.y0) / (f.y1 - f.y0 || 1)) * N));
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3)
      for (let e = 0; e < 3; e++) {
        const a = I ? I.getX(i + e) : i + e, b = I ? I.getX(i + ((e + 1) % 3)) : i + ((e + 1) % 3);
        const ax = pts[a * 2]!, ay = pts[a * 2 + 1]!, bx = pts[b * 2]!, by = pts[b * 2 + 1]!, r0 = row(ay), r1 = row(by), m = Math.abs(r1 - r0) + 1;
        for (let k = 0; k <= m; k++) {
          const u = k / m, x = ax + (bx - ax) * u, r = row(ay + (by - ay) * u);
          lo[r] = Math.min(lo[r]!, x);
          hi[r] = Math.max(hi[r]!, x);
        }
      }
    let r = N - 1;
    while (r > N / 2 && hi[r]! - lo[r]! < (f.x1 - f.x0) * 0.5) r--;
    f.y1 = f.y0 + ((r + 1) / N) * (f.y1 - f.y0);
  }
  return f;
}

type Look = "live" | "gone" | "wreck";
/** One tank's part (or a whole wreck), with its own paint so it can fade, flash and burn alone. */
export class Part {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly shade: Group | null;
  private readonly fits = new Map<number, Fit>();
  private readonly paints: { material: Material; u: PaintUniforms }[] = [];
  private readonly lines: ShaderMaterial[] = [];
  private readonly dark = new MeshBasicMaterial({ color: "#181008", transparent: true, opacity: 0.4, depthWrite: false, stencilWrite: true, stencilRef: 0, stencilFunc: EqualStencilFunc, stencilZPass: IncrementStencilOp }); // design-lint-ignore: 3D game art (a tank's shadow)
  private readonly sets: { geometry: BufferGeometry; turn: (yaw: number) => Matrix4 }[];
  used = false;

  constructor(props: PropSet, readonly kind: number, readonly what: "hull" | "turret" | "wreck", look: Look, lite: boolean) {
    const name = KINDS[kind]!, ring = RING[kind]!, gone = look !== "live";
    const parts = what === "wreck" ? (["hull", "turret"] as const) : ([what] as const);
    this.sets = [];
    this.shade = what === "turret" ? null : new Group();
    for (const part of parts) {
      const prop = props.get(`${name}_${part}`)!, base = new Matrix4().makeTranslation(...(part === "turret" ? ring : NONE));
      const T = part === "turret" ? { yaw: (gone ? (what === "wreck" ? 40 : 12) : 13) * RAD, lift: (gone ? (what === "wreck" ? -10 : 2) : 4) * RAD, roll: gone ? (what === "wreck" ? 0.16 : 0.07) : 0 } : null;
      const turn = (yaw: number) => {
        const side = yaw < 0 ? -1 : 1, m = new Matrix4().makeRotationX(PITCH);
        if (!T) return m.multiply(new Matrix4().makeRotationY(yaw)).multiply(base);
        return m.multiply(new Matrix4().makeRotationY(yaw)).multiply(base).multiply(new Matrix4().makeRotationY(side * T.yaw - yaw)).multiply(new Matrix4().makeRotationX(-T.lift)).multiply(new Matrix4().makeRotationZ(side * T.roll));
      };
      this.sets.push({ geometry: prop.geometry, turn });
      const mats = (Array.isArray(prop.material) ? prop.material : [prop.material]).map((m) => {
        if (m.name === "lamp" || m.name === "lens") {
          const lamp = m.name === "lamp";
          return new MeshBasicMaterial({ color: gone ? "#1a1817" : lamp ? "#fff2d2" : "#17384c", transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); // design-lint-ignore: 3D game art (a tank's lamp and glass)
        }
        const q = painted((m as MeshStandardMaterial).map, { paint: gone ? (part === "hull" ? "#4a3f40" : "#584b4a") : part === "hull" ? "#6b753c" : "#82894c", mark: kind, camouflage: !gone && m.name !== "steel", steel: m.name === "steel" }, lite); // design-lint-ignore: 3D game art (tank paint)
        q.u.uFrame.value.copy(base);
        q.material.transparent = true;
        this.paints.push(q);
        return q.material;
      });
      const mesh = new Mesh(prop.geometry, Array.isArray(prop.material) ? mats : mats[0]!), line = ink(0.8), edge = new Mesh(prop.geometry, Array.isArray(prop.material) ? prop.material.map((m) => (m.name === "steel" ? NOTHING : line)) : line);
      this.lines.push(line);
      for (const o of [edge, mesh]) {
        o.matrixAutoUpdate = false;
        o.frustumCulled = false;
        this.body.add(o);
      }
      if (this.shade) {
        const s = new Mesh(prop.geometry, this.dark);
        s.matrixAutoUpdate = false;
        s.frustumCulled = false;
        this.shade.add(s);
      }
    }
    for (const g of [this.body, this.shade]) if (g) {
      g.matrixAutoUpdate = false;
      this.group.add(g);
    }
  }

  private fit(yaw: number): Fit {
    const key = Math.round(yaw / RAD);
    let f = this.fits.get(key);
    if (!f) {
      for (const s of this.sets) {
        const q = outline(s.geometry, s.turn(key * RAD || (Object.is(yaw, -0) || yaw < 0 ? -1e-6 : 0)), this.what === "hull");
        f = f ? { x0: Math.min(f.x0, q.x0), x1: Math.max(f.x1, q.x1), y0: Math.min(f.y0, q.y0), y1: Math.max(f.y1, q.y1), z: Math.max(f.z, q.z) } : q;
      }
      this.fits.set(key, f!);
    }
    return f!;
  }

  /** Stands the part on its rectangle, `order` places in front of the first. */
  place(p: CastPiece, order: number): void {
    const yaw = p.side ? yawOf(p.side) : 0, lean = yaw || (p.side < 0 ? -1e-6 : 0), f = this.fit(lean), edge = 0.8;
    // Its rectangle's own frame (y down), then the model fitted into it.
    const m = p.m, k = Math.hypot(m.a, m.b) || 1, w = Math.max(1, p.w - (2 * edge) / k), h = Math.max(1, p.h - (2 * edge) / k), sx = w / (f.x1 - f.x0), sy = h / (f.y1 - f.y0), sz = Math.min(sx, 22 / Math.max(0.5, f.z)), e = edge / k;
    const flat = new Matrix4().set(m.a, m.c, 0, m.e, -m.b, -m.d, 0, H - m.f, 0, 0, 1, 0, 0, 0, 0, 1);
    const into = new Matrix4().set(sx, 0, 0, e - f.x0 * sx, 0, -sy, 0, e + f.y1 * sy, 0, 0, sz, order * 50 - 2400, 0, 0, 0, 1);
    const top = H - m.f - (m.b * w) / 2;
    this.body.matrix.multiplyMatrices(flat, into);
    this.sets.forEach((s, i) => {
      const t = s.turn(lean);
      for (let n = 0; n < 2; n++) (this.body.children[i * 2 + n] as Mesh).matrix.copy(t);
      if (this.shade) (this.shade.children[i] as Mesh).matrix.copy(t);
    });
    if (this.shade) {
      // The sun's shadow on level ground: every height thrown along the ground to the right and towards the eye.
      const g = new Matrix4().set(1, 0.42, 0, 0, 0, 0, -0.2, -0.02, 0, 0, 0, 0, 0, 0, 0, 1), low = new Matrix4().makeTranslation(0, f.y0, 0), under = new Matrix4().copy(into);
      under.elements[14] = order * 50 - 2424;
      this.shade.matrix.multiplyMatrices(flat, under).multiply(low).multiply(g).multiply(new Matrix4().makeTranslation(0, -f.y0, 0));
      this.shade.visible = p.alpha > 0.2;
      this.dark.opacity = 0.4 * p.alpha;
    }
    for (const q of this.paints) {
      q.u.uFlash.value = p.flash;
      q.u.uTop.value = this.what === "hull" ? top + 0.2 : 1e6;
      q.u.uBurnt.value = p.burnt < 1 ? top - p.burnt * p.h * k : -1e6;
      q.material.opacity = p.alpha;
    }
    for (const l of this.lines) {
      l.uniforms["a"]!.value = p.alpha;
      l.uniforms["top"]!.value = this.what === "hull" ? top : 1e6;
    }
    this.group.visible = this.used = true;
    this.group.traverse((o) => (o.renderOrder = order));
    if (this.shade) this.shade.children.forEach((o) => (o.renderOrder = order - 0.5));
    (this.body.children as Mesh[]).forEach((o, i) => (o.renderOrder = order + (i % 2 ? 0.2 : 0.1)));
  }
  dispose(): void {
    for (const q of this.paints) q.material.dispose();
    for (const l of this.lines) l.dispose();
    this.dark.dispose();
  }
}

/* ----------------------------------------------------------------- scene */

/** A picture's piece on a flat card, in world px. */
class Card {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  constructor(img: HTMLImageElement, crop: readonly number[], order: number, solid = false) {
    const t = new Texture(img);
    t.colorSpace = SRGBColorSpace;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    const g = new PlaneGeometry(1, 1).translate(0.5, -0.5, 0), uv = g.getAttribute("uv"), [x, y, w, h] = crop as [number, number, number, number], W0 = img.naturalWidth, H0 = img.naturalHeight;
    for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / W0, 1 - (y + (1 - uv.getY(i)) * h) / H0);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ map: t, transparent: !solid, depthTest: false, depthWrite: false, toneMapped: false }));
    this.mesh.renderOrder = order;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.frustumCulled = false;
  }
  put(m: DOMMatrix, x: number, y: number, w: number, h: number): void {
    this.mesh.matrix.set(m.a * w, -m.c * h, 0, m.a * x + m.c * y + m.e, -m.b * w, m.d * h, 0, H - (m.b * x + m.d * y + m.f), 0, 0, 1, 0, 0, 0, 0, 1);
    this.mesh.visible = true;
  }
  dispose(): void {
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
    this.mesh.geometry.dispose();
  }
}

/** The overcast sky the paint reflects (the mockup's). */
function weather(host: ThreeHost): Texture | null {
  if (!host.renderer || typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const g = c.getContext("2d")!, k = g.createLinearGradient(0, 0, 0, 64);
  for (const [u, q] of [[0, "#8b9196"], [0.42, "#c4c3bb"], [0.5, "#d8d3c6"], [0.53, "#6e6252"], [1, "#443a2e"]] as const) k.addColorStop(u, q); // design-lint-ignore: 3D game art (the sky's light)
  g.fillStyle = k;
  g.fillRect(0, 0, 128, 64);
  const t = new CanvasTexture(c);
  t.mapping = EquirectangularReflectionMapping;
  t.colorSpace = SRGBColorSpace;
  const p = new PMREMGenerator(host.renderer), env = p.fromEquirectangular(t).texture;
  t.dispose();
  p.dispose();
  return env;
}
const daylight = (root: Scene, i: number): DirectionalLight => {
  const l = new DirectionalLight("#ffeed8", i * 0.8); // design-lint-ignore: 3D game art (light)
  l.position.copy(SUN).multiplyScalar(30);
  root.add(l, l.target, new HemisphereLight("#c3c8cc", "#6e5c48", 0.95)); // design-lint-ignore: 3D game art (light)
  return l;
};

/** The mockup's camera on the gun, and where its picture lands in the world: the breech dial on the game's own. */
const NEAR_PITCH = (15.6 * Math.PI) / 180, PAGE = { w: 390, h: 792 }, DIAL = [203.5, 736] as const;
const nearPose = { eye: [0, 8.5, 0], target: [0, 8.5 - Math.sin(NEAR_PITCH) * 100, -Math.cos(NEAR_PITCH) * 100], up: [0, 1, 0], fovY: 63, near: 0.2, far: 60, centreDown: 0.575 } as const;
/** The gun's own frame in the scene: its breech at the origin, its barrel along y. */
const GUN_FRAME = new Matrix4().makeTranslation(0.02, 7.2, -1.62).multiply(new Matrix4().makeRotationX(-Math.PI / 2)).multiply(new Matrix4().makeRotationZ(7 * RAD)).multiply(new Matrix4().makeRotationX(-17 * RAD));
/** How far the gun was turned for each of its nine pictures, degrees; between them the barrel follows without a step. */
const swingOf = (off: number): number => {
  const G = BASTION_GUN;
  let i = 0;
  while (i < G.length - 2 && off > G[i + 1]![6]!) i++;
  const u = (off - G[i]![6]!) / (G[i + 1]![6]! - G[i]![6]!);
  return (8 - 3.75 * (i + u)) * RAD;
};

export class BastionValleyView implements ThreeView<ValleyState> {
  private readonly pool: Part[] = [];
  private readonly cards = new Map<string, Card>();
  private readonly near = new Scene();
  private readonly nearCam = new PerspectiveCamera();
  private readonly gun = new Group();
  private readonly heavy = new Group();
  private readonly gunPaint: Material[] = [];
  private env: Texture | null;
  private ratio = 1;

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement | null, private readonly props: PropSet) {
    const s = host.scene, lite = host.software;
    if (host.renderer) {
      host.renderer.toneMapping = NoToneMapping;
      host.renderer.autoClear = false;
    }
    this.env = lite ? null : weather(host);
    s.environment = this.near.environment = this.env;
    s.environmentIntensity = 0.55;
    this.near.environmentIntensity = 0.6;
    if (lite) for (const q of [s, this.near]) q.add(new AmbientLight("#b7b3a6", 0.8)); // design-lint-ignore: 3D game art (light)
    daylight(s, 3.45);
    const key = daylight(this.near, 3);
    key.position.set(-8, 14, 0.6);
    key.target.position.set(0, 7.5, -2.5);
    key.castShadow = !lite;
    Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 24 });
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 2;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    const gun = props.get("gun")!, q = painted((gun.material as MeshStandardMaterial).map, { paint: "#454d38", mark: 0, camouflage: false, gun: true }, lite); // design-lint-ignore: 3D game art (gun paint)
    const mesh = new Mesh(gun.geometry, q.material);
    mesh.castShadow = mesh.receiveShadow = true;
    this.gunPaint.push(q.material);
    this.gun.add(mesh);
    this.gun.matrixAutoUpdate = false;
    // The heavy tank that comes through the wall.
    this.heavy.visible = false;
    this.heavy.scale.setScalar(0.86);
    this.heavy.rotation.order = "YXZ";
    this.heavy.rotation.set(-0.1, -0.05, 0.03);
    this.heavy.position.set(0.32, 4.35, -8.7);
    for (const part of ["hull", "turret"] as const) {
      const prop = props.get(`heavy_${part}`)!, base = new Matrix4().makeTranslation(...(part === "turret" ? RING[2]! : NONE));
      const mats = (Array.isArray(prop.material) ? prop.material : [prop.material]).map((m) => {
        if (m.name === "lamp" || m.name === "lens") return new MeshBasicMaterial({ color: m.name === "lamp" ? "#fff2d2" : "#17384c" }); // design-lint-ignore: 3D game art (a tank's lamp and glass)
        const p = painted((m as MeshStandardMaterial).map, { paint: part === "hull" ? "#2f3a22" : "#374426", mark: 2, camouflage: false, steel: m.name === "steel" }, lite); // design-lint-ignore: 3D game art (tank paint)
        p.u.uFrame.value.copy(base);
        this.gunPaint.push(p.material);
        return p.material;
      });
      const m = new Mesh(prop.geometry, mats);
      m.matrixAutoUpdate = false;
      m.matrix.copy(base);
      m.castShadow = m.receiveShadow = true;
      this.heavy.add(m);
    }
    this.near.add(this.gun, this.heavy);
    const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as unknown as Parameters<ThreeHost["setCamera"]>[0]["view"];
    const proj = [2 / W, 0, 0, 0, 0, 2 / H, 0, 0, 0, 0, -1 / 2600, 0, -1, -1, 0, 1] as unknown as typeof id;
    host.setCamera({ view: id, proj, viewProj: proj, invViewProj: proj, width: W, height: H, pose: nearPose as never });
  }

  private card(name: string, sheet: "field" | "kit" | "breach", crop: readonly number[] | null, order: number, solid = false): Card | null {
    let c = this.cards.get(name);
    if (!c) {
      const img = fieldImage(sheet);
      if (!img) return null;
      c = new Card(img, crop ?? [0, 0, img.naturalWidth, img.naturalHeight], order, solid);
      this.cards.set(name, c);
      this.host.scene.add(c.mesh);
    }
    return c;
  }
  private part(kind: number, what: Part["what"], look: Look): Part {
    const key = `${kind}${what}${look}`;
    let p = this.pool.find((q) => !q.used && q.group.name === key);
    if (!p) {
      p = new Part(this.props, kind, what, look, this.host.software);
      p.group.name = key;
      this.pool.push(p);
      this.host.scene.add(p.group);
    }
    return p;
  }

  /** Everything the painter left out, stood where it said. */
  private stage(list: FieldCast): void {
    for (const p of this.pool) p.group.visible = p.used = false;
    for (const c of this.cards.values()) c.mesh.visible = false;
    if (list.field) this.card("field", "field", [0, 0, 1120, 1624], -10, true)?.put(list.field, -85, 0, 560, 812);
    list.pieces.slice(0, 48).forEach((p, i) => {
      if (p.name === "left" || p.name === "right") {
        this.card(p.name, "kit", BASTION_KIT[p.name]!, 200)?.put(p.m, 0, 0, p.w, p.h);
        return;
      }
      const t = p.name[0]!, kind = Number(p.name[1]), look: Look = t === "d" ? "gone" : t === "w" ? "wreck" : "live";
      this.part(kind, t === "h" ? "hull" : t === "w" ? "wreck" : "turret", look).place(p, i + 1);
    });
    if (list.breach !== null && list.field) {
      const h = BASTION_BREACH["heap"]!;
      this.card("heap", "breach", h.slice(0, 4), 400)?.put(list.field, h[4]!, h[5]!, h[2]! / 1.5, h[3]! / 1.5);
    }
  }

  /** The page the mockup drew its near view on, laid with its corner at `x0, y0` and `k` world px to one of its own. */
  private aimNear(x0: number, y0: number, k: number, bleed: readonly [number, number], width: number): void {
    const cam = cameraMatrices(nearPose as never, PAGE.w, PAGE.h);
    const P = new Matrix4().set((PAGE.w * k) / W, 0, 0, (2 * x0 + PAGE.w * k) / W - 1, 0, (PAGE.h * k) / H, 0, 1 - (2 * y0 + PAGE.h * k) / H, 0, 0, 1, 0, 0, 0, 0, 1).multiply(new Matrix4().fromArray(cam.proj as unknown as number[]));
    const [l, r] = bleed, full = width + l + r;
    if (l || r) P.premultiply(new Matrix4().set(width / full, 0, 0, (width + 2 * l) / full - 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
    const c = this.nearCam;
    c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false;
    c.projectionMatrix.copy(P);
    c.projectionMatrixInverse.copy(P).invert();
    c.matrixWorldInverse.fromArray(cam.view as unknown as number[]);
    c.matrixWorld.copy(c.matrixWorldInverse).invert();
  }

  private heavyBox: { x0: number; x1: number; y1: number } | null = null;
  /** The heavy tank's sides and foot on the mockup's page, in its own px. */
  private heavyAt(): { x0: number; x1: number; y1: number } {
    if (this.heavyBox) return this.heavyBox;
    const cam = cameraMatrices(nearPose as never, PAGE.w, PAGE.h), all = new Matrix4().fromArray(cam.proj as unknown as number[]).multiply(new Matrix4().fromArray(cam.view as unknown as number[])), v = new Vector3(), box = { x0: 1e9, x1: -1e9, y1: -1e9 };
    this.heavy.updateMatrixWorld(true);
    this.heavy.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const P = (o.geometry as BufferGeometry).getAttribute("position");
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(all);
        const x = (v.x / 2 + 0.5) * PAGE.w;
        box.x0 = Math.min(box.x0, x);
        box.x1 = Math.max(box.x1, x);
        box.y1 = Math.max(box.y1, (0.5 - v.y / 2) * PAGE.h);
      }
    });
    return (this.heavyBox = box);
  }

  draw(_state: Readonly<ValleyState>, _size: CanvasSize, ratio: number): void {
    leave3dIfSlow(this.host);
    this.ratio = ratio;
  }

  /** The 2D layer and the models under it are one frame, so they are drawn together. */
  overlay(ctx: CanvasRenderingContext2D, state: Readonly<ValleyState>, size: CanvasSize): void {
    ctx.scale(size.width / W, size.height / H);
    const list = castField(ctx, () => drawValley(ctx, state as ValleyState, { width: W, height: H }));
    this.stage(list);
    const r = this.host.renderer;
    if (r) r.clear();
    this.host.render(size.width, size.height, this.ratio);
    if (!r || this.host.lost) return;
    const data = this.canvas?.dataset, bleed = [Math.max(0, Math.round(Number(data?.["bleedL"] ?? 0) || 0)), Math.max(0, Math.round(Number(data?.["bleedR"] ?? 0) || 0))] as const;
    const f = list.field, [sx, sy] = f ? [f.e, f.f] : [0, 0];
    this.gun.visible = list.gun !== null;
    this.heavy.visible = list.breach !== null;
    if (list.gun) {
      const g = list.gun;
      this.gun.matrix.copy(GUN_FRAME).multiply(new Matrix4().makeRotationZ(swingOf(g.off))).multiply(GUN_FRAME.clone().invert());
      // Its breech dial is the game's own.
      const k = 0.78 * FIELD_GUN.k;
      this.aimNear(FIELD_GUN.x + sx - g.ux * g.recoil - DIAL[0] * k, FIELD_GUN.y + sy - g.uy * g.recoil - DIAL[1] * k, k, bleed, size.width);
      r.clearDepth();
      r.render(this.near, this.nearCam);
    }
    if (list.breach !== null) {
      // It comes up out of the breach as the wall goes, and stands over the heap: the size and place the mockup's page has it.
      const u = list.breach, heap = this.cards.get("heap")?.mesh, [, , w, h, tx, ty] = BASTION_BREACH["heavy"]! as [number, number, number, number, number, number];
      const at = this.heavyAt(), k = ((w / 1.5) * (0.74 + 0.26 * u)) / (at.x1 - at.x0);
      this.aimNear(sx + tx + w / 3 - ((at.x0 + at.x1) / 2) * k, sy + ty + h / 1.5 - (1 - u) * 26 - at.y1 * k, k, bleed, size.width);
      r.clearDepth();
      r.render(this.near, this.nearCam);
      if (heap?.visible) {
        const shown = this.host.scene.children.filter((o) => o.visible && o !== heap);
        for (const o of shown) o.visible = false;
        r.render(this.host.scene, this.host.camera);
        for (const o of shown) o.visible = true;
      }
    }
  }

  dispose(): void {
    for (const p of this.pool) p.dispose();
    for (const c of this.cards.values()) c.dispose();
    for (const m of this.gunPaint) m.dispose();
    this.env?.dispose();
    this.host.scene.environment = null;
    // The models are the loader's, kept for the visit: only what this view made is freed with the host.
    this.host.scene.clear();
    this.near.clear();
    this.host.dispose();
  }
}
export async function createValleyView(host: ThreeHost, canvas: HTMLCanvasElement | null): Promise<BastionValleyView> {
  const [props] = await Promise.all([loadProps(BASTIONVALLEY_3D_URL), fieldArtReady()]);
  if (!fieldImage("kit") || !fieldImage("field")) throw new Error("no field");
  return new BastionValleyView(host, canvas, props);
}
