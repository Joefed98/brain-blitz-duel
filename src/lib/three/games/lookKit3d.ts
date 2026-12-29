/**
 * Sports part A's 3D views share this (Flightpath, Swish, Ringer, Puck Rush; Dec 2026; display only, never read by a sim):
 * the signed mock-ups' own scene code (branch claude/sports-mockups-a, scenes/kit.ts) on the app's engine. The room is lit
 * by its baked light, reflects its own small panorama, and glows with soft lights laid over it; a glossy floor mirrors the
 * still room once. Every camera is the 2D look's own, so a thing is drawn, and a touch lands, at the same place either way.
 *
 * Scene frame (three.js, y up): the mock-ups' (x right, y away, z up) is (x, z, −y).
 */
import {
  AdditiveBlending, AlwaysDepth, CanvasTexture, Color, CustomBlending, CylinderGeometry, DataTexture, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NoToneMapping, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator, Quaternion, RepeatWrapping,
  ShaderChunk, ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderTarget,
  type BufferGeometry, type ColorRepresentation, type IUniform, type Material, type MeshPhysicalMaterialParameters, type MeshStandardMaterial, type Object3D, type Scene, type WebGLRenderer,
} from "three";
import { applyToThreeCamera, type ThreeHost } from "../host";
import { loadProps, type PropSet } from "../loader";
import { cameraMatrices, invert, mul, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";

export const DEG = Math.PI / 180;
/** The mock-ups' frame (x right, y away, z up) → the scene's. */
export const b = (x: number, y: number, z: number) => new Vector3(x, z, -y);

/* ------------------------------------------------------------------ loading */

const loader = new TextureLoader();
const pictures = new Map<string, Promise<Texture>>();
/** A picture, fetched once a visit; each view clones what it changes. */
export function picture(url: string): Promise<Texture> {
  let p = pictures.get(url);
  if (!p) {
    p = loader.loadAsync(url);
    p.catch(() => pictures.delete(url));
    pictures.set(url, p);
  }
  return p;
}

/** What a view is built from: its models, and its pictures by name (none in a check with no page). */
export interface LookParts {
  props: PropSet;
  pictures: Readonly<Record<string, Texture>>;
}
export async function loadLook(data: Readonly<Record<string, string>> & { models: string }): Promise<LookParts> {
  const names = Object.keys(data).filter((k) => k !== "models");
  const [props, ...pics] = await Promise.all([loadProps(data.models), ...names.map((n) => picture(data[n]!))]);
  return { props: props!, pictures: Object.fromEntries(names.map((n, i) => [n, pics[i]!])) };
}

/** A camera made for a W × H picture, laid on a canvas with that picture's corner at (x, y) and `k` px to one of its px. */
export function framed(cam: CameraMatrices, f: { x: number; y: number; k: number }, size: { width: number; height: number }): CameraMatrices {
  const [w, h] = [size.width, size.height];
  const [pw, ph] = [cam.width * f.k, cam.height * f.k];
  const m = new Float64Array(16);
  m[0] = pw / w;
  m[12] = (2 * f.x + pw) / w - 1;
  m[5] = ph / h;
  m[13] = 1 - (2 * f.y + ph) / h;
  m[10] = m[15] = 1;
  const proj = mul(m, cam.proj);
  const viewProj = mul(proj, cam.view);
  return { ...cam, proj, viewProj, invViewProj: invert(viewProj), width: w, height: h };
}

/* ------------------------------------------------------------------ the kit */

/** Everything one view makes, so it can all be freed together. */
export class LookKit {
  readonly owned: { dispose(): void }[] = [];
  /** Run when the camera moves (the neon's halos turn to it). */
  readonly turners: ((eye: Vector3) => void)[] = [];
  private glowMap: Texture | null = null;

  constructor(
    readonly host: ThreeHost,
    readonly parts: LookParts,
  ) {}
  get scene(): Scene {
    return this.host.scene;
  }
  get renderer(): WebGLRenderer | null {
    return this.host.renderer ?? null;
  }
  own<T extends { dispose(): void }>(x: T): T {
    this.owned.push(x);
    return x;
  }
  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.owned.length = 0;
  }

  /** The room's own reflections: the packed panorama, times what it was divided by, times the mock-up's strength. */
  panorama(tex: Texture | undefined, scale: number, strength: number): void {
    if (!tex || !this.renderer) return;
    const t = this.own(tex.clone());
    t.mapping = EquirectangularReflectionMapping;
    t.colorSpace = SRGBColorSpace;
    const pm = new PMREMGenerator(this.renderer);
    this.scene.environment = this.own(pm.fromEquirectangular(t)).texture;
    pm.dispose();
    this.scene.environmentIntensity = strength * scale;
    this.scene.environmentRotation.set(0, Math.PI / 2, 0);
  }
  /** One material's own share of the reflections (three.js honours it only on a material that names the panorama itself). */
  dim<M extends Material>(m: M, k: number): M {
    const s = m as unknown as MeshStandardMaterial;
    s.envMap = this.scene.environment;
    s.envMapRotation.copy(this.scene.environmentRotation);
    s.envMapIntensity = k * this.scene.environmentIntensity;
    s.needsUpdate = true;
    return m;
  }
  /** A picture as a colour map. */
  map(tex: Texture | undefined, o: { flip?: boolean; repeat?: boolean } = {}): Texture | null {
    if (!tex) return null;
    const t = this.own(tex.clone());
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    t.flipY = o.flip ?? true;
    if (o.repeat) t.wrapS = t.wrapT = RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }
  /** A picture drawn here (null with no page). */
  canvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): Texture | null {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) return null;
    paint(g);
    const t = this.own(new CanvasTexture(c));
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  std(color: ColorRepresentation, roughness = 0.5, metalness = 0, x: MeshPhysicalMaterialParameters = {}): MeshPhysicalMaterial {
    return this.own(new MeshPhysicalMaterial({ color, roughness, metalness, ...x }));
  }
  lit(color: ColorRepresentation, k = 1): MeshBasicMaterial {
    const m = this.own(new MeshBasicMaterial({ color, toneMapped: false }));
    m.color.multiplyScalar(k);
    return m;
  }
  mesh(geo: BufferGeometry, mat: Material | Material[]): Mesh {
    return new Mesh(this.own(geo), mat);
  }
  /** A model's own copy: its geometry shared, its materials this view's (`change` alters each, by name). */
  prop(name: string, change?: (m: MeshPhysicalMaterial, name: string) => Material | void): Mesh {
    const p = this.parts.props.get(name);
    if (!p) throw new Error(`no model ${name}`);
    const one = (m: Material) => {
      const c = this.own(m.clone()) as MeshPhysicalMaterial;
      return change?.(c, m.name) ?? c;
    };
    const mesh = new Mesh(p.geometry, Array.isArray(p.material) ? p.material.map(one) : one(p.material));
    mesh.name = name;
    return mesh;
  }

  /**
   * Baked light on a still model (its own coordinates): the picture lights it, the panorama only reflects, less where the
   * bake is dark; `live` scales the scene's few real lights on it. As the mock-ups' own material.
   */
  baked(m: Material, light: Texture, o: BakeOptions = {}): Material {
    const s = m as MeshStandardMaterial;
    s.lightMap = light;
    s.lightMapIntensity = 4 * Math.PI;
    const u = {
      uLive: { value: o.live ?? 1 },
      uDark: { value: s.metalness > 0.5 ? -1 : (o.dark ?? 0.22) },
      uGain: o.gain ?? { value: 1 },
      uTint: o.tint ?? { value: new Color(1, 1, 1) },
      uFloor: { value: o.floor ?? 0 },
    };
    const prev = s.onBeforeCompile;
    s.onBeforeCompile = (sh, r) => {
      prev?.call(s, sh, r);
      Object.assign(sh.uniforms, u);
      sh.fragmentShader =
        "uniform float uLive,uDark,uGain,uFloor;uniform vec3 uTint;\n" +
        sh.fragmentShader
          .replace(
            "#include <lights_fragment_maps>",
            ShaderChunk.lights_fragment_maps
              .replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/, "")
              .replace("irradiance += lightMapIrradiance;", "lightMapIrradiance=max(lightMapIrradiance,vec3(uFloor))*uGain*uTint;irradiance += lightMapIrradiance;") +
              `
        { float lo=uDark<0.?1.:smoothstep(0.,uDark,dot(lightMapTexel.rgb,vec3(.33))*4.); radiance*=mix(.25,1.,lo);
        #ifdef USE_CLEARCOAT
          clearcoatRadiance*=mix(.25,1.,lo);
        #endif
        }`,
          )
          .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directDiffuse*=uLive;reflectedLight.directSpecular*=uLive;");
    };
    const key = s.customProgramCacheKey.bind(s);
    s.customProgramCacheKey = () => `${key()}baked`;
    s.needsUpdate = true;
    return s;
  }
  /** A baked light picture, on the models' second coordinates. */
  light(tex: Texture | undefined): Texture | null {
    if (!tex) return null;
    const t = this.own(tex.clone());
    t.colorSpace = SRGBColorSpace;
    t.flipY = false;
    t.channel = 1;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }

  /* ---------------------------------------------------------------- soft lights */

  /** A round soft light, made of numbers so it needs no page. */
  softMap(): Texture {
    if (this.glowMap) return this.glowMap;
    const n = 128;
    const d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const r = Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / ((n - 1) / 2);
        const v = Math.round(255 * (r >= 1 ? 0 : Math.pow(1 - r, 2.2) * 0.72 + Math.exp(-r * r * 38) * 0.28));
        d.set([v, v, v, 255], (y * n + x) * 4);
      }
    const t = this.own(new DataTexture(d, n, n));
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return (this.glowMap = t);
  }
  /** A light that faces you. */
  glow(at: Vector3, size: number, color: ColorRepresentation, opacity = 1, depthTest = true): Sprite {
    const m = this.own(new SpriteMaterial({ map: this.softMap(), color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, depthTest, toneMapped: false }));
    const s = new Sprite(m);
    s.position.copy(at);
    s.scale.set(size, size, 1);
    s.renderOrder = 20;
    return s;
  }
  /** A pool of light lying on a surface that faces `n`. */
  pool(at: Vector3, size: number, color: ColorRepresentation, opacity = 1, n = new Vector3(0, 1, 0), deep = size): Mesh {
    const m = this.mesh(new PlaneGeometry(size, deep), this.own(new MeshBasicMaterial({ map: this.softMap(), color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false })));
    m.position.copy(at).addScaledVector(n, 0.002);
    m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n);
    m.renderOrder = 8;
    return m;
  }
  private readonly falls = new Map<string, Texture>();
  /** The 2D looks' own falloffs (lightAt, shadeAt), as a share of the light: what a canvas would lay down, laid the same. */
  private fall(knee: number, at: number): Texture {
    const key = `${knee}:${at}`;
    const have = this.falls.get(key);
    if (have) return have;
    const n = 64;
    const d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const r = Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / ((n - 1) / 2);
        d.fill(Math.round(255 * (r >= 1 ? 0 : r < knee ? 1 - ((1 - at) * r) / knee : (at * (1 - r)) / (1 - knee))), (y * n + x) * 4, (y * n + x) * 4 + 4);
      }
    const t = this.own(new DataTexture(d, n, n));
    t.magFilter = t.minFilter = LinearFilter;
    t.needsUpdate = true;
    this.falls.set(key, t);
    return t;
  }
  /** `lightAt` in the scene: a sprite two radii wide (set its scale), drawn over what it lights. */
  spot(color: ColorRepresentation, opacity = 1, depthTest = false): Sprite {
    const s = new Sprite(this.own(new SpriteMaterial({ alphaMap: this.fall(0.35, 0.42), color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, depthTest, toneMapped: false })));
    s.renderOrder = 20;
    return s;
  }
  /** `shadeAt` in the scene: a flat sheet facing +z whose scale is its radius, laid under a thing. */
  shade(r: number, color: ColorRepresentation, opacity: number): Mesh {
    const m = this.mesh(new PlaneGeometry(2, 2), this.own(new MeshBasicMaterial({ alphaMap: this.fall(0.55, 0.55), color, transparent: true, opacity, depthWrite: false, depthTest: false, toneMapped: false })));
    m.scale.set(r, r, 1);
    m.renderOrder = 5;
    return m;
  }
  /** A neon tube's halo: a soft capsule of light along a–c that turns to the camera. */
  halo(a: Vector3, c: Vector3, w: number, color: ColorRepresentation, opacity = 1): Mesh {
    const L = a.distanceTo(c);
    const m = this.own(
      new ShaderMaterial({
        uniforms: { c: { value: new Color(color) }, o: { value: opacity }, r: { value: w / (L + 2 * w) } },
        transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform vec3 c;uniform float o,r;varying vec2 v;void main(){float x=max(0.,max(r-v.x,v.x-(1.-r)))/r;float y=abs(v.y-.5)*2.;float d=length(vec2(x,y));float a=d>=1.?0.:pow(1.-d,2.4)*.8+exp(-d*d*60.)*.2;gl_FragColor=vec4(c*a*o,1.);
#include <colorspace_fragment>
}`,
      }),
    );
    const me = this.mesh(new PlaneGeometry(1, 1), m);
    me.renderOrder = 20;
    me.frustumCulled = false;
    me.matrixAutoUpdate = false;
    const mid = a.clone().add(c).multiplyScalar(0.5);
    this.turners.push((eye) => {
      const x = c.clone().sub(a).normalize();
      const y = new Vector3().crossVectors(eye.clone().sub(mid), x).normalize();
      const z = new Vector3().crossVectors(x, y);
      me.matrix.makeBasis(x.multiplyScalar(L + 2 * w), y.multiplyScalar(2 * w), z).setPosition(mid);
      me.matrixWorldNeedsUpdate = true;
    });
    return me;
  }
  /** A tube between two points. */
  rod(a: Vector3, c: Vector3, r: number, mat: Material, sides = 10): Mesh {
    const m = this.mesh(new CylinderGeometry(r, r, a.distanceTo(c), sides), mat);
    m.position.copy(a).add(c).multiplyScalar(0.5);
    m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), c.clone().sub(a).normalize()));
    return m;
  }

  /** The camera for this frame; the halos turn only when it has moved. */
  private lastEye: Vector3 | null = null;
  look(cam: CameraMatrices, eye: Vec3): boolean {
    this.host.setCamera(cam);
    const e = new Vector3(...eye);
    if (this.lastEye?.equals(e)) return false;
    this.lastEye = e;
    for (const t of this.turners) t(e);
    return true;
  }
}

/* ------------------------------------------------------------------ the 2D look's own drawing, inside the 3D picture */

type Size = { width: number; height: number };
/** From this place on a card is drawn after everything, the see-through things too; before it, among the solid ones. */
const LAST = 50;
/** How a card meets what is drawn: laid over it, added to it (light), or as it stands with its own depth (cut at half). */
type CardWay = "lay" | "add" | "cut";
/**
 * A picture placed by its corners on the screen (css px of the world box), at any depth in the scene. It goes through the
 * camera like everything else, so it stays put where the stage lets the canvas bleed past the box.
 */
export class ScreenCard {
  readonly mesh: Mesh;
  private readonly at = new Vector4();
  private readonly to = new Vector4();
  private readonly back: Matrix4 = new Matrix4();
  readonly map: IUniform<Texture | null> = { value: null };
  constructor(private readonly kit: LookKit, way: CardWay, order: number, depthTest: boolean) {
    const m = kit.own(
      new ShaderMaterial({
        uniforms: { at: { value: this.at }, to: { value: this.to }, back: { value: this.back }, z: { value: 0 }, map: this.map },
        // drawn among the solid things, in the order given, so what stands in the room can be laid over it
        transparent: order >= LAST, depthTest: depthTest || way === "cut", depthWrite: way === "cut", toneMapped: false,
        ...(way === "cut" ? { depthFunc: AlwaysDepth } : {}),
        blending: CustomBlending, blendSrc: OneFactor, blendDst: way === "add" ? OneFactor : OneMinusSrcAlphaFactor,
        vertexShader: "uniform vec4 at,to;uniform mat4 back;uniform float z;varying vec2 v;void main(){v=uv;vec2 p=at.xy+position.x*at.zw+position.y*to.xy;gl_Position=projectionMatrix*(back*vec4(p,z,1.));}",
        fragmentShader: `uniform sampler2D map;varying vec2 v;void main(){vec4 c=texture2D(map,v);${way === "cut" ? "if(c.a<.5)discard;" : ""}gl_FragColor=c;}`,
      }),
    );
    this.mesh = kit.mesh(new PlaneGeometry(2, 2), m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
    kit.scene.add(this.mesh);
  }
  /** Its middle, half its way across and half its way up the picture (css px), at the depth of a point `far` from the eye along the view. */
  place(size: Size, c: { x: number; y: number }, across: { x: number; y: number }, up: { x: number; y: number }, far?: number): void {
    const { camera } = this.kit.host;
    const [w, h] = [size.width / 2, size.height / 2];
    this.at.set(c.x / w - 1, 1 - c.y / h, across.x / w, -across.y / h);
    this.to.set(up.x / w, -up.y / h, 0, 0);
    this.back.copy(camera.projectionMatrix).invert();
    const e = camera.projectionMatrix.elements;
    (this.mesh.material as ShaderMaterial).uniforms["z"]!.value = far === undefined ? 0 : (-far * e[10]! + e[14]!) / far;
    this.mesh.visible = !!this.map.value;
  }
}

/**
 * A layer of the 2D look painted over the whole picture at half size: soft shades laid on the room under what stands in it,
 * or light added over everything. (On the page's own clear canvas above, light would veil what it lights: there is nothing
 * under it to add to.)
 */
export class PaintLayer {
  private readonly card: ScreenCard;
  private g: CanvasRenderingContext2D | null = null;
  private tex: CanvasTexture | null = null;
  constructor(private readonly kit: LookKit, private readonly way: "lay" | "add", order: number) {
    this.card = new ScreenCard(kit, way, order, false);
  }
  /** `paint` draws in css px; false says there was nothing to draw. */
  lay(size: Size, paint: (g: CanvasRenderingContext2D) => boolean | void): void {
    this.card.mesh.visible = false;
    if (typeof document === "undefined") return;
    const [w, h] = [Math.ceil(size.width / 2), Math.ceil(size.height / 2)];
    if (!this.g || this.g.canvas.width !== w || this.g.canvas.height !== h) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      this.g = c.getContext("2d");
      this.tex?.dispose();
      this.tex = this.kit.own(new CanvasTexture(c));
      this.tex.generateMipmaps = false;
      this.tex.minFilter = this.tex.magFilter = LinearFilter;
      this.tex.premultiplyAlpha = this.way === "lay";
      this.card.map.value = this.tex;
    }
    const g = this.g;
    if (!g || !this.tex) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    if (this.way === "add") {
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, h);
    }
    g.setTransform(w / size.width, 0, 0, h / size.height, 0, 0);
    if (paint(g) === false) return;
    this.tex.needsUpdate = true;
    this.card.place(size, { x: size.width / 2, y: size.height / 2 }, { x: size.width / 2, y: 0 }, { x: 0, y: -size.height / 2 });
  }
}

export interface BakeOptions {
  live?: number;
  dark?: number;
  gain?: IUniform;
  tint?: IUniform;
  floor?: number;
}

/* ------------------------------------------------------------------ a glossy floor's reflection of the still room */

/** The room mirrored at height `y`, drawn once for a camera and kept: only what stands still is in it. */
export class StillMirror {
  private readonly rt: WebGLRenderTarget;
  private readonly at = new Matrix4();
  private readonly cam = new PerspectiveCamera();
  private readonly u: Record<string, IUniform>;
  constructor(
    private readonly y: number,
    o: { strength: number; blur: number; fresnel: number },
  ) {
    this.rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, samples: 2 });
    this.u = { tMir: { value: this.rt.texture }, mMir: { value: this.at }, kMir: { value: new Vector3(o.strength, o.blur, o.fresnel) } };
  }
  /** Adds the reflection to the floor's own material. */
  on(m: MeshStandardMaterial): void {
    const prev = m.onBeforeCompile;
    const key = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s, r) => {
      prev?.call(m, s, r);
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 mMir;varying vec4 vMir;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMir=mMir*modelMatrix*vec4(position,1.);");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tMir;uniform vec3 kMir;varying vec4 vMir;")
        .replace(
          "#include <opaque_fragment>",
          `{vec2 q=vMir.xy/vMir.w;float fr=kMir.z+(1.-kMir.z)*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);vec3 R=textureLod(tMir,q,kMir.y).rgb*.4+textureLod(tMir,q,kMir.y*.5).rgb*.3+textureLod(tMir,q+vec2(0.,.004),kMir.y+1.).rgb*.3;outgoingLight+=R*fr*kMir.x;}
#include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => `${key()}mirror`;
    m.needsUpdate = true;
  }
  /** Draws the mirrored room for this camera, `hide` left out. */
  update(host: ThreeHost, pose: CameraPose, w: number, h: number, ratio: number, hide: readonly Object3D[]): void {
    const flip = (v: Vec3, dir = false): Vec3 => [v[0], dir ? -v[1] : 2 * this.y - v[1], v[2]];
    const c = cameraMatrices({ ...pose, eye: flip(pose.eye), target: flip(pose.target), up: flip(pose.up ?? [0, 1, 0], true) }, w, h);
    applyToThreeCamera(this.cam, c);
    this.at.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(new Matrix4().fromArray(c.viewProj as unknown as number[]));
    this.rt.setSize(Math.max(4, Math.round((w * ratio) / 2)), Math.max(4, Math.round((h * ratio) / 2)));
    const r = host.renderer;
    const was = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    const [planes, tone] = [r.clippingPlanes, r.toneMapping];
    r.clippingPlanes = [new Plane(new Vector3(0, 1, 0), -this.y + 0.0005)];
    r.toneMapping = NoToneMapping;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(host.scene, this.cam);
    r.setRenderTarget(null);
    r.clippingPlanes = planes;
    r.toneMapping = tone;
    hide.forEach((o, i) => (o.visible = was[i]!));
  }
  dispose(): void {
    this.rt.dispose();
  }
}

/* ------------------------------------------------------------------ light and shade lying on a flat floor */

export interface FloorSpot {
  x: number;
  y: number;
  r: number;
  /** 0–255, as the 2D looks write it; null: shade. */
  rgb: readonly [number, number, number] | null;
  a: number;
  /** A ring this wide (scene units) in place of a round pool. */
  ring?: number;
}
const SPOTS = 12;
/**
 * Pools, shades and rings on a flat floor (table or lane, w × h about its middle), all in one flat sheet the pieces stand
 * on: the 2D looks' own falloffs, so both views read the same.
 */
export class FloorLights {
  readonly mesh: Mesh;
  private readonly spots = Array.from({ length: SPOTS }, () => ({ at: new Vector3(), col: new Color(), k: new Vector2() }));
  private readonly count: IUniform<number> = { value: 0 };
  constructor(kit: LookKit, w: number, h: number, lift = 0.0015) {
    const m = kit.own(
      new ShaderMaterial({
        uniforms: { n: this.count, at: { value: this.spots.map((s) => s.at) }, col: { value: this.spots.map((s) => s.col) }, k: { value: this.spots.map((s) => s.k) } },
        transparent: true, depthWrite: false, toneMapped: false, premultipliedAlpha: true,
        blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
        vertexShader: "varying vec2 v;void main(){v=vec2(position.x,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform int n;uniform vec3 at[${SPOTS}];uniform vec3 col[${SPOTS}];uniform vec2 k[${SPOTS}];varying vec2 v;
void main(){vec3 c=vec3(0.);float s=0.;for(int i=0;i<${SPOTS};i++){if(i>=n)break;float d=length(v-at[i].xy);
if(k[i].x>0.){float e=abs(d-at[i].z)/k[i].x;c+=col[i]*(exp(-e*e*5.)*.85+.3*exp(-e*e*.8)+.14*exp(-e*e*.18));}
else{float q=d/at[i].z;if(q<1.){float f=1.-q;if(k[i].y<0.)s=1.-(1.-s)*(1.+k[i].y*f);else c+=col[i]*k[i].y*(q<.35?mix(1.,.42,q/.35):.42*(1.-q)/.65);}}}
gl_FragColor=vec4(c,s);}`,
      }),
    );
    this.mesh = kit.mesh(new PlaneGeometry(w, h), m);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = lift;
    this.mesh.renderOrder = 5;
  }
  set(list: readonly FloorSpot[]): void {
    let n = 0;
    for (const f of list) {
      if (f.a <= 0.004 || f.r <= 0 || n >= SPOTS) continue;
      const s = this.spots[n++]!;
      s.at.set(f.x, f.y, f.r);
      if (f.ring) s.col.setRGB((f.rgb![0] / 255) * f.a, (f.rgb![1] / 255) * f.a, (f.rgb![2] / 255) * f.a);
      else if (f.rgb) s.col.setRGB(f.rgb[0] / 255, f.rgb[1] / 255, f.rgb[2] / 255);
      s.k.set(f.ring ?? 0, f.rgb ? f.a : -f.a);
    }
    this.count.value = n;
    this.mesh.visible = n > 0;
  }
}
